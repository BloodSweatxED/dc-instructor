"""Builds the 3D right ankle used by the "Show the injury" view.

Input:  STL files from https://github.com/Kevin-Mattheus-Moerman/BodyParts3D
Output: public/models/right-ankle.glb   bones, Achilles tendon, and skin
        src/injury/ankle-shapes.json    ligament strands and ice pack surface

  pip install numpy scipy trimesh fast-simplification networkx
  python scripts/build-ankle-model.py <path to assets/BodyParts3D_data/stl>
  npx @gltf-transform/cli@4 quantize public/models/right-ankle.glb public/models/right-ankle.glb

The bones and skin are scan-based. The dataset has no ankle ligaments, so the
deltoid is drawn here: strands run from the medial malleolus to the navicular,
the sustentaculum tali, and the back of the talus, pulled taut over the bones.

Units are millimetres. Axes: x to the patient's left (medial for a right foot),
y up, z toward the toes.
"""
import json
import sys
from pathlib import Path

import numpy as np
import trimesh
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter, maximum_filter

ROOT = Path(__file__).resolve().parent.parent
STL = Path(sys.argv[1])
CENTER = np.array([-75.0, 55.0, 62.0])  # middle of the ankle joint, new axes
TOP = 285  # crop height in the dataset's z

FOOT = """FMA24497 FMA24500 FMA24507 FMA24509 FMA24511 FMA24513 FMA24515 FMA24521
FMA24523 FMA24525 FMA24528 FMA45097 FMA43253 FMA32650 FMA32634 FMA32642 FMA32652
FMA32636 FMA32644 FMA32654 FMA32638 FMA32646 FMA32656 FMA32640 FMA230986 FMA32658""".split()


def load(part, keep=1.0, top=TOP):
    m = trimesh.load(STL / f"{part}.stl")
    m.update_faces(m.triangles_center[:, 2] < top)
    m.remove_unreferenced_vertices()
    return tidy(m, keep)


def tidy(m, keep):
    if keep < 1:
        m = m.simplify_quadric_decimation(face_count=int(len(m.faces) * keep))
    v = m.vertices
    return trimesh.Trimesh(np.c_[v[:, 0], v[:, 2], -v[:, 1]] - CENTER, m.faces, process=True)


def outer_skin():
    m = trimesh.load(STL / "FMA7163.stl")
    c = m.triangles_center
    m.update_faces((c[:, 2] < TOP) & (c[:, 0] < 0))
    m.remove_unreferenced_vertices()
    # The skin has an inner and an outer wall. The outer one reaches lowest.
    big = [p for p in m.split(only_watertight=False) if len(p.faces) > 5000]
    return tidy(min(big, key=lambda p: p.bounds[0][2]), 0.8)


def medial_surface(meshes, ys, zs):
    """Most medial x of the meshes at each (y, z) on a 1 mm grid."""
    pts = np.vstack([trimesh.sample.sample_surface(m, 250000, seed=1)[0] for m in meshes])
    grid = np.full((len(ys), len(zs)), -np.inf)
    i = np.round(pts[:, 1] - ys[0]).astype(int)
    j = np.round(pts[:, 2] - zs[0]).astype(int)
    ok = (i >= 0) & (i < len(ys)) & (j >= 0) & (j < len(zs))
    np.maximum.at(grid, (i[ok], j[ok]), pts[ok, 0])
    return grid


def taut(t, x):
    """Upper hull of x over t: a string pulled tight over the bone."""
    hull = []
    for p in zip(t, x):
        while len(hull) > 1:
            (ax, ay), (bx, by) = hull[-2:]
            if (by - ay) * (p[0] - ax) > (p[1] - ay) * (bx - ax):
                break
            hull.pop()
        hull.append(p)
    hx, hy = zip(*hull)
    return np.interp(t, hx, hy)


def strands(bones, n=30, steps=16):
    ys, zs = np.arange(-40, 41), np.arange(-40, 61)
    surf = maximum_filter(medial_surface(bones, ys, zs), 3)
    # (y up, z forward) in dataset millimetres, front edge to back edge.
    curve = lambda u, pts: PchipInterpolator(u, np.array(pts) - CENTER[1:])
    top = curve([0, .5, 1], [(75, 73), (67, 65), (71, 50)])
    end = curve([0, .3, .55, .8, 1], [(46, 95), (37, 82), (35, 63), (41, 48), (47, 40)])
    out, t = [], np.linspace(0, 1, steps)
    for u in np.linspace(0, 1, n):
        yz = top(u) * (1 - t)[:, None] + end(u) * t[:, None]
        i = np.clip(np.round(yz[:, 0] - ys[0]).astype(int), 0, len(ys) - 1)
        j = np.clip(np.round(yz[:, 1] - zs[0]).astype(int), 0, len(zs) - 1)
        x = surf[i, j]
        x = taut(t, np.where(np.isfinite(x), x, -100)) + 0.6
        out.append(np.c_[x, yz])
    out = np.array(out)
    out[..., 0] = gaussian_filter(out[..., 0], (1.2, 0.6), mode="nearest")
    return out


def pad(skin):
    """Inner ankle skin surface, softened, for the towel and ice pack."""
    ys, zs = np.arange(-60, 61), np.arange(-70, 71)
    g = medial_surface([skin], ys, zs)
    g = gaussian_filter(maximum_filter(np.where(np.isfinite(g), g, -10), 9), 5)
    pick = lambda a, lo, hi: (a >= lo) & (a <= hi)
    a, b = np.where(pick(ys, -42, 38))[0][::4], np.where(pick(zs, -46, 42))[0][::4]
    return {"y": ys[a].tolist(), "z": zs[b].tolist(), "x": g[np.ix_(a, b)].round(2).tolist()}


tibia, fibula, talus = (load(p, .6) for p in ("FMA24477", "FMA24480", "FMA24482"))
foot = {p: load(p, .45) for p in FOOT}
skin = outer_skin()

scene = trimesh.Scene()
parts = {
    "tibia": tibia,
    "fibula": fibula,
    "talus": talus,
    "foot": trimesh.util.concatenate(list(foot.values())),
    "achilles": load("FMA258847", .06, top=215),
    "skin": skin,
}
for name, mesh in parts.items():
    print(f"{name:9}{len(mesh.faces):7} faces")
    scene.add_geometry(trimesh.Trimesh(mesh.vertices, mesh.faces, process=False), node_name=name, geom_name=name)
(ROOT / "public/models/right-ankle.glb").write_bytes(scene.export(file_type="glb"))

lig = strands([tibia, talus, foot["FMA24497"], foot["FMA24500"]])
shapes = {"strands": lig.round(2).tolist(), "pad": pad(skin)}
(ROOT / "src/injury/ankle-shapes.json").write_text(json.dumps(shapes, separators=(",", ":")) + "\n")
print("strand length mm", np.linalg.norm(np.diff(lig, axis=1), axis=2).sum(1).round(0)[::6])
print("strand x range", lig[..., 0].min().round(1), lig[..., 0].max().round(1))
