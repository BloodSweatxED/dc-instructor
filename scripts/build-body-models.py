"""Builds the regional 3D models behind the topic pictures (public/models/body-*.glb).

Bones, skin, and most organs come from BodyParts3D. Ligaments, nerves, and small
parts come from Live Anatomy Atlas, which adapts Z-Anatomy. The two share one
body, so they line up to about 1 mm once BodyParts3D is scaled (see `place`).

  pip install numpy trimesh fast-simplification networkx scipy shapely scikit-image DracoPy
  python scripts/build-body-models.py <BodyParts3D_data> <live-anatomy-atlas> [region ...]
  for f in public/models/body-*.glb; do npx gltfpack -cc -kn -km -vp 14 -i $f -o $f; done

  BodyParts3D_data   from https://github.com/Kevin-Mattheus-Moerman/BodyParts3D
  live-anatomy-atlas from https://github.com/musi27/live-anatomy-atlas

Units are millimetres. Axes: x to the patient's left, y up, z toward the front.
Limbs are built for the right side. The app mirrors them for the left.
"""
import re
import sys
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache
from pathlib import Path

import numpy as np
import trimesh
from scipy.ndimage import binary_closing, binary_fill_holes, gaussian_filter, gaussian_filter1d, label
from skimage.measure import marching_cubes

ROOT = Path(__file__).resolve().parent.parent
PARTS, ATLAS = Path(sys.argv[1]), Path(sys.argv[2])
ORDER = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth"]


@lru_cache(None)
def part_ids():
    rows = (line.rstrip("\n").split("\t") for line in open(PARTS / "parts_list_e.txt", encoding="utf8", errors="ignore"))
    found = {}
    for row in rows:
        if len(row) > 1 and (PARTS / "stl" / f"{row[0]}.stl").exists():
            found.setdefault(row[1], row[0])
    return found


def place(v):
    """BodyParts3D axes and size to the atlas's."""
    return np.c_[v[:, 0], v[:, 2], -v[:, 1]] * 1.0325473 + [-0.277, 13.666, -100.920]


def B(*names):
    """Parts of BodyParts3D, by name."""
    out = []
    for name in names:
        m = trimesh.load(PARTS / "stl" / f"{part_ids()[name]}.stl")
        # The axis change is a rotation, so faces keep their direction.
        out.append(trimesh.Trimesh(place(np.asarray(m.vertices)), m.faces, process=True))
    return trimesh.util.concatenate(out)


@lru_cache(None)
def atlas():
    found = {}
    for file in sorted((ATLAS / "public/models").glob("*/*.glb")):
        scene = trimesh.load(file)
        for node in scene.graph.nodes_geometry:
            matrix, geometry = scene.graph[node]
            m = scene.geometry[geometry]
            found[node.removeprefix("exp_")] = trimesh.Trimesh(trimesh.transform_points(m.vertices, matrix) * 1000, m.faces, process=True)
    return found


def A(*patterns, sides="r"):
    """Parts of the atlas. Each pattern must match a whole name, without its side."""
    out = []
    for pattern in patterns:
        hits = [m for n, m in atlas().items() if re.fullmatch(f"(?:{pattern})(?:\\.[{sides}])?", n)]
        assert hits, pattern
        out += hits
    return trimesh.util.concatenate(out)


def both(*names):
    return B(*[f"{s} {n}" for s in ("right", "left") for n in names])


def cut(m, x=None, y=None, z=None):
    """Keeps the faces inside a box."""
    c, keep = m.triangles_center, np.ones(len(m.faces), bool)
    for axis, span in enumerate((x, y, z)):
        if span:
            keep &= (c[:, axis] > span[0]) & (c[:, axis] < span[1])
    m = m.copy()
    m.update_faces(keep)
    m.remove_unreferenced_vertices()
    return m


def simple(m, faces):
    m = trimesh.Trimesh(m.vertices, m.faces, process=True)
    return m if len(m.faces) <= faces else m.simplify_quadric_decimation(face_count=faces)


def round_off(m, times=1):
    """The atlas is stored coarse. This rounds its corners."""
    for _ in range(times):
        try:
            m = m.subdivide_loop(iterations=1)
        except ValueError:  # not a clean surface
            m = m.subdivide()
            trimesh.smoothing.filter_taubin(m, iterations=6)
    return m


def slab(m, **box):
    """Cuts clean edges through the faces, so an outline ends in a straight line."""
    for axis, name in enumerate("xyz"):
        for end, value in enumerate(box.get(name) or ()):
            normal, origin = np.zeros(3), np.zeros(3)
            normal[axis], origin[axis] = (1, -1)[end], value
            m = m.slice_plane(origin, normal)
    return m


def trim(m, faces, **box):
    """Part of a long bone. It is trimmed after it is simplified, which frays open ends."""
    wide = {k: (a - 25, b + 25) for k, (a, b) in box.items()}
    return slab(simple(cut(m, **wide), faces), **box)


def skin(faces, near=None, fine=3, calm=1.0, arms=False, **box):
    """The body outline as one smooth shell. An outline, not a portrait."""
    m = cut(B("skin"), y=(box["y"][0] - 20, box["y"][1] + 20))
    points = trimesh.sample.sample_surface(m, int(m.area / fine**2 * 12), seed=1)[0]
    low = points.min(0) - [4 * fine, 0, 4 * fine]
    spot = np.floor((points - low) / fine).astype(int)
    solid = np.zeros(spot.max(0) + [5, 1, 5], bool)
    solid[tuple(spot.T)] = True
    for i in range(solid.shape[1]):  # one level of the body at a time
        solid[:, i] = binary_fill_holes(binary_closing(np.pad(solid[:, i], 3), iterations=2))[3:-3, 3:-3]
        if not arms:  # keep the trunk, or both legs
            pieces, count = label(solid[:, i])
            for n in range(1, count + 1):
                x = np.nonzero((pieces == n).any(1))[0] * fine + low[0]
                if abs(x.mean()) > 150:
                    solid[:, i][pieces == n] = False
    if near is not None:
        parts, _ = label(solid)
        at = np.argwhere(parts)
        solid = parts == parts[tuple(at[np.linalg.norm(at * fine + low - near, axis=1).argmin()])]
    v, f, _, _ = marching_cubes(gaussian_filter(solid.astype("f4"), calm * 6 / fine * 0.7, mode="nearest"), 0.5)
    m = trimesh.Trimesh(v * fine + low + fine / 2, f, process=True)
    if m.volume < 0:
        m.invert()
    # Flatten the groin.
    v = np.array(m.vertices)
    groin = (np.abs(v[:, 0]) < 75) & (v[:, 1] > 740) & (v[:, 1] < 905) & (v[:, 2] > -20)
    if groin.any():
        link = trimesh.smoothing.laplacian_calculation(m)
        for _ in range(400):
            v[groin] = (link @ v)[groin]
        m = trimesh.Trimesh(v, m.faces, process=False)
    return slab(simple(m, faces), **box)


def ribs(*skip):
    return [f"{s} {n} rib" for s in ("right", "left") for n in ORDER if (s, n) not in skip]


def spine(*spans):
    kinds = {"c": "cervical", "t": "thoracic", "l": "lumbar"}
    return [{"c1": "atlas", "c2": "axis"}.get(f"{k}{i}", f"{ORDER[i - 1]} {kinds[k]} vertebra") for k, a, b in spans for i in range(a, b + 1)]


FOOT = ["right talus", "right calcaneus", "navicular bone of right foot", "right cuboid bone",
        "right medial cuneiform bone", "right intermediate cuneiform bone", "right lateral cuneiform bone"]
toe = lambda i, end="foot": [n for n in part_ids() if re.fullmatch(rf"\w+ phalanx of right ({'big toe' if i == 1 else 'little toe' if i == 5 else f'{ORDER[i - 1]} toe'})", n)]
finger = lambda name: [n for n in part_ids() if re.fullmatch(rf"\w+ phalanx of right {name}", n)]
SKULL = ["frontal bone", "occipital bone", "right parietal bone", "left parietal bone", "right temporal bone", "left temporal bone",
         "sphenoid bone", "right zygomatic bone", "left zygomatic bone", "right maxilla", "left maxilla", "right nasal bone", "left nasal bone"]
LUNGS = [n for n in ("upper lobe of right lung", "middle lobe of lung", "lower lobe of right lung", "upper lobe of left lung", "lower lobe of left lung")]


def blob(center, size):
    """A plain rounded shape, for parts that neither library has."""
    m = trimesh.creation.icosphere(subdivisions=3)
    return trimesh.Trimesh(m.vertices * size + center, m.faces, process=False)


def pipe(points, radii, sides=20):
    """A round tube through some points."""
    points = np.array(points, float)
    along = np.linspace(0, len(points) - 1, 24)
    line = np.c_[[np.interp(along, range(len(points)), points[:, k]) for k in range(3)]].T
    line = gaussian_filter1d(line, 2, axis=0, mode="nearest")
    wide = np.interp(along, range(len(points)), radii)
    ahead = np.gradient(line, axis=0)
    ahead /= np.linalg.norm(ahead, axis=1)[:, None]
    u = np.cross(ahead, [0, 1, 0])
    u /= np.linalg.norm(u, axis=1)[:, None]
    w = np.cross(ahead, u)
    turn = np.linspace(0, 2 * np.pi, sides, endpoint=False)
    v = (line[:, None] + wide[:, None, None] * (np.cos(turn)[None, :, None] * u[:, None] + np.sin(turn)[None, :, None] * w[:, None])).reshape(-1, 3)
    i, j = np.meshgrid(range(23), range(sides), indexing="ij")
    a, b = i * sides + j, i * sides + (j + 1) % sides
    f = np.r_[np.c_[a.ravel(), b.ravel(), (a + sides).ravel()], np.c_[b.ravel(), (b + sides).ravel(), (a + sides).ravel()]]
    return trimesh.Trimesh(v, f, process=False)


def foot():
    y = (-20, 300)
    return {
        "tibia": trim(B("right tibia"), 5000, y=y), "fibula": trim(B("right fibula"), 3500, y=y),
        "heel": simple(B(*FOOT), 9000),
        "mid": simple(B(*[f"right {n} metatarsal bone" for n in ORDER[:4]]), 5000), "mt5": simple(B("right fifth metatarsal bone"), 2500),
        "toe1": simple(B(*toe(1)), 1800), "toes": simple(B(*[n for i in (2, 3, 4) for n in toe(i)]), 3000), "toe5": simple(B(*toe(5)), 1500),
        "front_strap": round_off(A("Anterior talofibular ligament"), 2), "low_strap": round_off(A("Calcaneofibular ligament"), 2),
        "straps": round_off(A("Posterior talofibular ligament", "Anterior tibiofibular ligament", "Posterior tibiofibular ligament", "Tibiocalcaneal ligament", "Tibionavicular ligament", "Posterior tibiotalar ligament")),
        "achilles": trim(B("right calcaneal tendon"), 2500, y=y),
        "skin": skin(9000, fine=2, calm=.5, x=(-400, -2), y=y),
    }


def knee():
    y = (250, 650)
    return {
        "femur": trim(B("right femur"), 6000, y=y), "tibia": trim(B("right tibia"), 5000, y=y),
        "fibula": trim(B("right fibula"), 2000, y=y), "kneecap": simple(B("right patella"), 1800),
        "acl": round_off(A("Anterior cruciate ligament"), 2), "pcl": simple(round_off(A("Posterior cruciate ligament"), 2), 1500),
        "inner": simple(round_off(A("Superficial part of tibial collateral ligament", "Deep part of tibial collateral ligament"), 2), 2500),
        "outer": round_off(A("Fibular collateral ligament"), 2),
        "pads": round_off(A("Medial meniscus", "Lateral meniscus"), 1), "tendon": round_off(A("Patellar ligament"), 1),
        "skin": skin(6000, fine=2.5, x=(-400, -2), y=y),
    }


def hand():
    middle = B(*finger("middle finger"))
    low = middle.bounds[0][1] - 15
    y = (low, low + 420)
    return {
        "radius": trim(B("right radius"), 4500, y=y), "ulna": trim(B("right ulna"), 3000, y=y),
        "wrist": simple(B("right lunate", "right capitate", "right hamate", "right trapezium", "right trapezoid", "right triquetral", "right pisiform"), 6000),
        "scaphoid": simple(B("right scaphoid"), 1200),
        "palm": simple(B(*[f"right {n} metacarpal bone" for n in ORDER[:5]]), 6000),
        **{k: simple(B(*finger(n)), 1800) for k, n in (("thumb", "thumb"), ("index", "index finger"), ("middle", "middle finger"), ("ring", "ring finger"), ("little", "little finger"))},
        "skin": skin(12000, near=middle.centroid, arms=True, fine=1.5, calm=.35, x=(-500, -120), y=y),
    }


def shoulder():
    box = dict(x=(-340, 60), y=(1120, 1560))
    return {
        "humerus": trim(B("right humerus"), 5000, **box), "scapula": simple(B("right scapula"), 6000), "clavicle": simple(B("right clavicle"), 2500),
        "ribs": trim(B(*ribs()[:12], "manubrium", "body of sternum", *spine(("c", 6, 7), ("t", 1, 8))), 14000, y=box["y"]),
        "cuff": simple(B("right supraspinatus"), 3000),
        "cuff_rest": simple(B("right infraspinatus muscle", "right subscapularis", "right teres minor"), 6000),
        "deltoid": simple(B("acromial part of right deltoid", "clavicular part of right deltoid", "spinal part of right deltoid"), 5000),
        "joint": round_off(A("Glenoid labrum"), 1), "strap": round_off(A("Acromioclavicular ligament", "Coraco-acromial ligament"), 1),
        "skin": skin(8000, arms=True, x=(-340, 90), y=(1120, 1600)),
    }


def back():
    leg = lambda s: B(*[n.replace("right", s) for n in ("right femur", "right tibia", "right fibula", *FOOT)])
    return {
        "spine": simple(B(*spine(("t", 9, 12), ("l", 1, 5))), 26000), "pelvis": simple(B("right hip bone", "left hip bone", "sacrum"), 12000),
        "discs": simple(B(*[f"intervertebral disk of {n} vertebra" for n in ("twelfth thoracic", "first lumbar", "second lumbar", "third lumbar", "fifth lumbar")]), 6000), "disc": simple(B("intervertebral disk of fourth lumbar vertebra"), 2500),
        "nerve": simple(round_off(A("Sciatic nerve", "Tibial nerve"), 1), 9000),
        "roots": trim(A("Cauda equina", "Spinal dura"), 5000, y=(860, 1130)),
        "muscle": trim(both("iliocostalis lumborum", "longissimus thoracis", "multifidus"), 10000, y=(860, 1260)),
        "legs": simple(trimesh.util.concatenate([leg("right"), leg("left")]), 16000),
        "skin": skin(14000, x=(-215, 215), y=(-20, 1285)),
    }


def neck():
    return {
        "skull": simple(B(*SKULL, "mandible"), 16000), "spine": simple(B(*spine(("c", 1, 7), ("t", 1, 4))), 20000),
        "discs": simple(B("intervertebral disk of axis", *[f"intervertebral disk of {n} cervical vertebra" for n in ORDER[2:7]]), 5000),
        "muscle": simple(both("sternocleidomastoid", "splenius capitis", "splenius cervicis", "levator scapulae"), 10000),
        "cape": simple(B("descending part of right trapezius", "descending part of left trapezius"), 4000),
        "ribs": trim(B(*ribs()[:4], *ribs()[12:16], "right clavicle", "left clavicle", "right scapula", "left scapula", "manubrium"), 12000, y=(1250, 1500)),
        "skin": skin(12000, x=(-260, 260), y=(1230, 1730)),
    }


def chest():
    broken = ("right", "seventh")
    cartilage = [n for n in part_ids() if re.fullmatch(r"(?:right|left) \w+ costal cartilage", n)]
    return {
        "ribs": simple(B(*ribs(broken)), 24000), "rib": simple(B("right seventh rib"), 2500),
        "breastbone": simple(B("manubrium", "body of sternum", "xiphoid process", *cartilage), 9000),
        "spine": simple(B(*spine(("c", 6, 7), ("t", 1, 12), ("l", 1, 2))), 16000),
        "heart": simple(B("wall of heart"), 9000), "vessels": round_off(A("Left coronary artery", "Right coronary artery", "Circumflex artery of heart", "Anterior interventricular.*"), 0),
        "aorta": simple(round_off(A("Ascending aorta", "Aortic arch", "Thoracic aorta", "Abdominal aorta", "Brachiocephalic trunk", "Left common carotid artery", "Right common carotid artery", "Left subclavian artery", "Right subclavian artery"), 1), 9000),
        "lungs": simple(B(*LUNGS), 12000),
        "airway": simple(B("trachea"), 3000), "tubes": simple(round_off(A(".*bronchus.*", sides="rl"), 1), 14000),
        "diaphragm": simple(B("diaphragm"), 4000), "food_tube": simple(B("esophagus"), 2500), "stomach": simple(B("stomach"), 3500),
        "skin": skin(10000, x=(-215, 215), y=(1000, 1560)),
    }


def head():
    y = (1390, 1740)
    ear = lambda *names: simple(A(*names), 5000)
    return {
        "skull": simple(B(*SKULL), 22000), "jaw": simple(B("mandible"), 5000), "neck": simple(cut(B(*spine(("c", 1, 7))), y=y), 12000),
        "brain": simple(A(".*(?:gyrus|gyri|lobule|sulcus|Insula|Precuneus|Cuneus|pole).*", sides="rl"), 30000),
        "stem": simple(B("cerebellum", "pons", "medulla oblongata"), 7000),
        "arteries": simple(round_off(A(".*(?:cerebral artery|temporal artery|meningeal artery|temporal branch).*", sides="rl"), 0), 14000),
        "muscle": simple(both("temporalis", "frontalis", "occipitalis", "splenius capitis", "sternocleidomastoid"), 11000),
        "nose": simple(A("Mucosa of nasal cavity"), 6000), "sinus": round_off(A("Sinus of frontal bone", "Sinus of sphenoid bone"), 1),
        "throat": simple(round_off(A("Nasopharynx", "Oropharynx", "Laryngopharynx"), 1), 6000), "palate": simple(round_off(A("Soft palate", "Uvula of palate"), 1), 2500),
        "tongue": round_off(A("Tongue"), 1), "flap": simple(round_off(A("Epiglottis"), 1), 1200),
        "windpipe": simple(cut(trimesh.util.concatenate([A("Thyroid cartilage", "Cricoid cartilage"), B("trachea")]), y=y), 4000),
        "food_tube": trim(B("esophagus"), 1500, y=y),
        "eardrum": ear("Tympanic membrane"), "ear_bones": ear("Malleus", "Incus", "Stapes"), "inner_ear": ear("Cochlea", "Vestibule"), "ear_tube": ear("Auditory tube"),
        "ear": simple(B("ear"), 5000), "carotids": simple(round_off(cut(A("Internal carotid artery", "Left common carotid artery", "Right common carotid artery", "Vertebral artery", sides="rl"), y=(1390, 1700)), 1), 5000),
        # Not in either library: the ear canal, the space behind the eardrum, and the tonsils.
        "canal": pipe([(-74, 1574, 3), (-64, 1577, 1), (-54, 1576, -1), (-44, 1577, -2)], [5.5, 4.2, 4, 4.6]),
        "middle_ear": blob((-39.5, 1579, -1.5), (4.5, 7.5, 5.5)),
        "tonsils": trimesh.util.concatenate([blob((x, 1533, 21), (4.5, 9, 6)) for x in (-15, 15)]),
        "balance": ear("Vestibulocochlear nerve \\(VIII\\)"), "eyes": simple(B("eyeball"), 3000),
        "skin": skin(16000, fine=2, calm=.4, x=(-150, 150), y=y),
    }


def gut():
    big = lambda *names: simple(round_off(A(*names), 1), 6000)
    return {
        "liver": simple(B("liver"), 6000), "gallbladder": simple(B("gallbladder"), 1500), "ducts": round_off(A("Cystic duct", "Bile duct", "Common hepatic duct", "Right hepatic duct", "Left hepatic duct"), 1),
        "food_tube": trim(B("esophagus"), 1200, y=(1130, 1400)), "stomach": simple(B("stomach"), 4500), "duodenum": simple(B("duodenum"), 2000), "pancreas": round_off(A("Pancreas"), 1),
        "small_bowel": simple(B("ileum", "jejunum"), 16000),
        "pouch": big("Caecum"), "rising": big("Ascending colon"), "across": big("Transverse colon"), "falling": big("Descending colon"), "bend": big("Sigmoid colon"), "end": big("Rectum", "Anal canal"),
        "appendix": simple(round_off(A("Vermiform appendix"), 2), 2000),
        "kidneys": simple(both("kidney"), 5000), "ureters": simple(both("ureter"), 3000), "bladder": simple(B("urinary bladder"), 2500),
        "pelvis": simple(B("right hip bone", "left hip bone", "sacrum"), 10000), "spine": simple(B(*spine(("t", 9, 12), ("l", 1, 5))), 12000),
        "ribs": trim(B(*ribs()), 12000, y=(1060, 1320)),
        "wall": simple(both("rectus abdominis", "external oblique"), 9000),
        "skin": skin(10000, x=(-215, 215), y=(780, 1285)),
    }


def leg():
    vein = simple(round_off(A("Posterior tibial veins", "Popliteal vein", "Femoral vein", "External iliac vein", "Common iliac vein"), 1), 9000)
    return {
        "bones": simple(B("right femur", "right tibia", "right fibula", "right patella", *FOOT, "right hip bone", *[f"right {n} metatarsal bone" for n in ORDER[:5]]), 18000),
        "calf": simple(B("lateral head of right gastrocnemius", "medial head of right gastrocnemius", "right soleus"), 6000),
        "vein": vein, "up_vein": simple(round_off(A("Inferior vena cava.*"), 1), 2500),
        "heart": simple(B("wall of heart"), 5000), "lungs": simple(B(*LUNGS), 8000),
        "skin": skin(16000, x=(-215, 215), y=(-20, 1520)),
    }


REGIONS = {f.__name__: f for f in (foot, knee, hand, shoulder, back, neck, chest, head, gut, leg)}


def build(name):
    scene, log = trimesh.Scene(), []
    for part, mesh in REGIONS[name]().items():
        assert len(mesh.faces), (name, part)
        log.append(f"  {part:12}{len(mesh.faces):7} faces  {mesh.bounds.round().astype(int).tolist()}")
        scene.add_geometry(trimesh.Trimesh(mesh.vertices, mesh.faces, process=False), node_name=part, geom_name=part)
    (ROOT / f"public/models/body-{name}.glb").write_bytes(scene.export(file_type="glb", include_normals=False))
    return "\n".join([name, *log])


if __name__ == "__main__":
    with ProcessPoolExecutor(4) as pool:
        for text in pool.map(build, sys.argv[3:] or REGIONS):
            print(text, flush=True)
