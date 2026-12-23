"""Builds the 3D belly used by the kidney stone and early pregnancy views.

Input:  VH_Female from https://github.com/hubmapconsortium/ccf-3d-reference-object-library
Output: public/models/belly.glb        bones, body outline, kidneys, bladder, womb
        src/injury/belly-shapes.json   center lines of the ureters and tubes, stone spots

  pip install numpy scipy trimesh fast-simplification networkx
  python scripts/build-belly-model.py <path to VH_Female>
  npx @gltf-transform/cli@4 quantize public/models/belly.glb public/models/belly.glb

Units are millimetres. Axes: x to the patient's left, y up, z toward the front.
"""
import json
import sys
from pathlib import Path

import numpy as np
import trimesh
from scipy.ndimage import gaussian_filter1d
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree

ROOT = Path(__file__).resolve().parent.parent
SOURCE = Path(sys.argv[1])
CENTER = np.array([-12.0, 150.0, -70.0])  # middle of the belly, in dataset millimetres


def organ(file, *names, skip=()):
    """The named parts of a file as one mesh. No names means every part."""
    scene = trimesh.load(SOURCE / file)
    found = []
    for node in scene.graph.nodes_geometry:
        if (names and not any(n in node for n in names)) or any(s in node for s in skip):
            continue
        matrix, geometry = scene.graph[node]
        m = scene.geometry[geometry].copy()
        m.apply_transform(matrix)
        found.append(trimesh.Trimesh(m.vertices * 1000 - CENTER, m.faces, process=True))
    assert found, (file, names)
    return trimesh.util.concatenate(found)


def simple(m, faces):
    m = trimesh.Trimesh(m.vertices, m.faces, process=True)
    return m if len(m.faces) <= faces else m.simplify_quadric_decimation(face_count=faces)


def walls(m):
    """Outer wall and inner wall of a hollow organ part."""
    return sorted(m.split(only_watertight=False), key=lambda p: -np.prod(p.extents + 0.1))


def thicker(m, mm):
    """Thin tubes are drawn a little wider, so they show from across a bed."""
    return trimesh.Trimesh(m.vertices + m.vertex_normals * mm, m.faces, process=False)


def body_outline():
    m = organ("v1.3/VH_F_skin.glb")
    y = m.triangles_center[:, 1]
    m.update_faces((y > -190) & (y < 180))
    m.remove_unreferenced_vertices()
    # The arms come away as separate pieces. Keep the piece in the middle.
    big = [p for p in m.split(only_watertight=False) if len(p.faces) > 3000]
    m = min(big, key=lambda p: abs(p.centroid[0]))
    m = simple(m, 6000)
    trimesh.smoothing.filter_taubin(m, iterations=60)  # an outline, not a portrait
    return m


def center_line(m, start, count):
    """Center of a tube, by walking the surface away from the point `start`."""
    v = m.vertices
    tree = cKDTree(v)
    pairs = tree.query_pairs(1.6, output_type="ndarray")
    far = np.linalg.norm(v[pairs[:, 0]] - v[pairs[:, 1]], axis=1)
    n = len(v)
    graph = coo_matrix((far + 1e-6, (pairs[:, 0], pairs[:, 1])), shape=(n, n)).tocsr()
    walk = dijkstra(graph, directed=False, indices=tree.query(start)[1])
    ok = np.isfinite(walk)
    print(f"  center line: {ok.mean():.0%} of points reached, {walk[ok].max():.0f} mm long")
    edges = np.linspace(0, walk[ok].max(), count * 2 + 1)
    line = np.array([v[ok & (walk >= a) & (walk <= b)].mean(0) for a, b in zip(edges, edges[1:]) if (ok & (walk >= a) & (walk <= b)).any()])
    line = gaussian_filter1d(line, 1.5, axis=0, mode="nearest")
    return line[np.linspace(0, len(line) - 1, count).round().astype(int)]


parts, shapes = {}, {}

parts["bones"] = trimesh.util.concatenate([
    simple(organ("v1.2/VH_F_Pelvis.glb", "compact", "sacrum", "coccyx"), 9000),
    simple(organ("v1.2/VH_F_Vertebrae.glb", "lumbar", "thoracic_vertebra_12", "thoracic_vertebra_11"), 9000),
])
parts["skin"] = body_outline()
bladder = organ("v1.2/VH_F_Urinary_Bladder.glb", "base", "dome", "neck")
parts["bladder"] = simple(trimesh.util.concatenate([walls(p)[0] for p in (
    organ("v1.2/VH_F_Urinary_Bladder.glb", n) for n in ("base", "dome", "neck"))]), 3000)

shapes["ureter"], shapes["spots"] = {}, {}
for side, name in (("R", "right"), ("L", "left")):
    kidney = f"v1.2/VH_F_Kidney_{side}.glb"
    tubes = f"v1.2/VH_F_Ureter_{side}.glb"
    parts[f"kidney_{name}"] = simple(walls(organ(kidney, "kidney_capsule"))[0], 3500)
    parts[f"pyramids_{name}"] = simple(organ(kidney, "renal_pyramid"), 3500)
    parts[f"cups_{name}"] = simple(organ(tubes, "renal_pelvis", "calyx"), 5000)
    ureter = organ(tubes, f"{name}_ureter")
    top = ureter.vertices[ureter.vertices[:, 1].argmax()]
    shapes["ureter"][name] = center_line(ureter, top, 48)
    cups = organ(tubes, "minor_calyx")
    y = cups.vertices[:, 1]
    third = np.quantile(y, [0, .22, .4, .6, .78, 1])
    spot = lambda a, b: cups.vertices[(y >= third[a]) & (y <= third[b])].mean(0)
    shapes["spots"][name] = {"upper": spot(4, 5), "mid": spot(2, 3), "lower": spot(0, 1),
                             "pelvis": organ(tubes, "renal_pelvis").centroid}
shapes["spots"]["bladder"] = bladder.bounds.mean(0)

womb = "v1.2/VH_F_Uterus.glb"
hollow = [walls(organ(womb, n)) for n in ("fundus", "body_of", "lower_uterine", "cervix")]
horns = organ(womb, "cornua")
parts["womb"] = simple(trimesh.util.concatenate([w[0] for w in hollow] + [horns]), 5000)
parts["cavity"] = simple(trimesh.util.concatenate([w[1] for w in hollow]), 1600)
shapes["tube"] = {}
for side, name in (("R", "right"), ("L", "left")):
    tube = organ(f"v1.2/VH_F_Fallopian_Tube_{side}.glb")
    parts[f"tube_{name}"] = thicker(simple(tube, 4000), 0.7)
    parts[f"ovary_{name}"] = organ(f"v1.2/VH_F_Ovary_{side}.glb")
    inner_end = tube.vertices[np.abs(tube.vertices[:, 0]).argmin()]
    shapes["tube"][name] = center_line(tube, inner_end, 40)

scene = trimesh.Scene()
for name, mesh in parts.items():
    print(f"{name:16}{len(mesh.faces):7} faces  {mesh.bounds.round().tolist()}")
    scene.add_geometry(trimesh.Trimesh(mesh.vertices, mesh.faces, process=False), node_name=name, geom_name=name)
(ROOT / "public/models/belly.glb").write_bytes(scene.export(file_type="glb"))
plain = lambda o: {k: plain(v) for k, v in o.items()} if isinstance(o, dict) else np.round(o, 1).tolist()
(ROOT / "src/injury/belly-shapes.json").write_text(json.dumps(plain(shapes), separators=(",", ":")) + "\n")
