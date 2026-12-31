// Kidneys, ureters, bladder, and one stone, drawn at its reported size and place.
import * as THREE from 'three';
import { RED, addBody, facing, glass, makeHalo, nudge, vec } from './belly.js';
import { MARK } from './paint.js';
import { LOOKS } from './paint-looks.js';
import { chase, createStage, smooth } from './stage.js';
import { PLACES } from './stone-words.js';
import shapes from './belly-shapes.json';

const REST = { skin: 0.3, bones: 0.35, sore: 0, flow: 0, stone: 0, backed: 0, hurt: 0, hot: 0, full: 0 };
// How far down the ureter each spot is, from 0 (kidney) to 1 (bladder).
const DOWN = { upj: 0.02, upper_ureter: 0.2, mid_ureter: 0.5, lower_ureter: 0.8, uvj: 0.955 };
const SPOTS = { kidney_upper: 'upper', kidney_mid: 'mid', kidney_lower: 'lower', kidney_pelvis: 'pelvis' };
const TUBE = 2.1; // ureter radius, drawn a little wide so it shows from across a bed
const RINGS = 140;
const AROUND = 10;
const DROPS = 16;

// The ureter's center line, carried a little way into the bladder.
function ureterPoints(side) {
  const line = shapes.ureter[side].map(vec);
  return [...line, line.at(-1).clone().lerp(vec(shapes.spots.bladder), 0.25)];
}

// The way out: from a spot in the kidney, down the ureter, through the bladder.
function route(side, from) {
  const line = ureterPoints(side);
  const bladder = shapes.spots.bladder;
  const stops = [shapes.spots[side][from], ...(from === 'pelvis' ? [] : [shapes.spots[side].pelvis])].map(vec);
  const below = [[0, -4, 0], [0, -24, -24], [0, -44, -24]].map((d) => vec(bladder).add(vec(d)));
  const curve = new THREE.CatmullRomCurve3([...stops, ...line, ...below], false, 'centripetal');
  curve.arcLengthDivisions = 600;
  // Share of the whole way at the point nearest to p.
  const near = (p) => {
    let best = 0; let gap = Infinity;
    for (let i = 0; i <= 400; i++) {
      const d = curve.getPointAt(i / 400).distanceTo(p);
      if (d < gap) { gap = d; best = i / 400; }
    }
    return best;
  };
  return { curve, near, top: near(line[0]), door: near(line.at(-1)), end: near(vec(bladder)) };
}

// A see-through tube whose width can change along its length.
function makeUreter(side, look) {
  const curve = new THREE.CatmullRomCurve3(ureterPoints(side));
  const frames = curve.computeFrenetFrames(RINGS - 1, false);
  const centers = curve.getSpacedPoints(RINGS - 1);
  const g = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(new Float32Array(RINGS * AROUND * 3), 3);
  g.setAttribute('position', pos);
  g.setAttribute('rest', pos);
  const index = [];
  for (let r = 0; r < RINGS - 1; r++) {
    for (let k = 0; k < AROUND; k++) {
      const a = r * AROUND + k; const b = r * AROUND + ((k + 1) % AROUND);
      index.push(a, b, a + AROUND, b, b + AROUND, a + AROUND);
    }
  }
  g.setIndex(index);
  const mesh = new THREE.Mesh(g, glass(0xe39a86, 0.42, look));
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  const p = new THREE.Vector3();
  return {
    curve, mesh,
    shape(width) {
      for (let r = 0; r < RINGS; r++) {
        const w = width(r / (RINGS - 1));
        for (let k = 0; k < AROUND; k++) {
          const a = (k / AROUND) * Math.PI * 2;
          p.copy(centers[r]).addScaledVector(frames.normals[r], Math.cos(a) * w).addScaledVector(frames.binormals[r], Math.sin(a) * w);
          pos.setXYZ(r * AROUND + k, p.x, p.y, p.z);
        }
      }
      pos.needsUpdate = true;
      g.computeVertexNormals();
    },
  };
}

// Pushes a shape outward from its resting surface.
function puffer(geometry) {
  const rest = geometry.attributes.rest;
  const out = geometry.attributes.normal.clone();
  const pos = geometry.attributes.position;
  return (mm) => {
    for (let i = 0; i < rest.count; i++) {
      pos.setXYZ(i, rest.getX(i) + out.getX(i) * mm, rest.getY(i) + out.getY(i) * mm, rest.getZ(i) + out.getZ(i) * mm);
    }
    pos.needsUpdate = true;
  };
}

function makeStone(mm) {
  const g = new THREE.IcosahedronGeometry(mm / 2, 3);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = v.clone().normalize();
    const lump = Math.sin(n.x * 5 + 1) * Math.sin(n.y * 6 + 2) * Math.sin(n.z * 5) + 0.5 * Math.sin(n.x * 11) * Math.sin(n.y * 13) * Math.sin(n.z * 12);
    v.multiplyScalar(1 + 0.16 * lump);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  // Drawn over the tissue around it, so a small stone never gets lost.
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
    color: 0xf3e6c4, emissive: 0x6b5426, roughness: 0.75, flatShading: true, transparent: true, depthTest: false, depthWrite: false,
  }));
  mesh.renderOrder = 8;
  return mesh;
}

export async function createStone(host, { model, side, where, size, still, style, onTap, onMove }) {
  const mm = size || 4;
  const out = side === 'right' ? -1 : 1; // toward the hurt side
  const inKidney = PLACES[where] === 'kidney';
  const way = route(side, SPOTS[where] || 'pelvis');
  const ureterLine = new THREE.CatmullRomCurve3(ureterPoints(side));
  const spot = inKidney ? way.curve.getPointAt(0) : where === 'bladder' ? vec(shapes.spots.bladder).add(new THREE.Vector3(0, -8, 0)) : ureterLine.getPointAt(DOWN[where]);
  const from = where === 'bladder' ? way.end : inKidney ? 0 : way.near(spot);
  const kidney = vec(shapes.spots[side].pelvis).add(new THREE.Vector3(out * 8, 4, 0));
  const middle = spot.clone().add(kidney).multiplyScalar(0.5);

  const stage = await createStage(host, {
    model, still, style, start: 'belly', near: 90,
    views: {
      belly: { dir: [0, 0.04, 1], at: [4, -8, 0], r: 178 },
      stone: { dir: [out * 0.3, 0.16, 1], at: spot.toArray(), r: 26 + mm * 1.1 },
      kidney: { dir: [out * 0.2, 0.1, 1], at: kidney.toArray(), r: 78 },
      backup: { dir: [out * 0.22, 0.08, 1], at: middle.toArray(), r: Math.max(80, spot.distanceTo(kidney) / 2 + 52) },
      path: { dir: [out * 0.18, 0.06, 1], at: [out * 22, -22, 0], r: 158 },
      bladder: { dir: [0, 0.3, 1], at: shapes.spots.bladder, r: 74 },
    },
  });
  const { parts, scene, camera, painted } = stage;
  const paint = (look) => (painted ? look : undefined);
  const body = addBody(stage);

  /* organs: yellow is pee */
  const PEE = 0xf2c230;
  const sides = {};
  for (const s of ['right', 'left']) {
    // Painted, the kidney is sliced from side to side, so its inside shows.
    parts[`kidney_${s}`].computeBoundingBox();
    const slice = parts[`kidney_${s}`].boundingBox.getCenter(new THREE.Vector3()).z + 3;
    const cut = (color) => ({ n: [0, 0, 1], d: slice, color });
    const cups = new THREE.Mesh(parts[`cups_${s}`], new THREE.MeshStandardMaterial({ color: PEE, roughness: 0.35 }));
    cups.material.userData.paint = { wet: 0.6, fine: true };
    const inner = new THREE.Mesh(parts[`pyramids_${s}`], glass(0x9c352c, 0.5, paint({ color: 0xa2453a, wet: 0.4, fine: true, cut: cut(0xa2453a) })));
    const shell = new THREE.Mesh(parts[`kidney_${s}`], glass(0xc4584a, 0.36, paint({ ...LOOKS.kidneys, cut: cut(0xd9907f) })));
    inner.renderOrder = 2;
    shell.renderOrder = 3;
    const ureter = makeUreter(s, paint({ color: 0xe6a893, wet: 0.5, fine: true }));
    ureter.shape(() => TUBE);
    scene.add(cups, inner, shell, ureter.mesh);
    const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1.25, 10, 8), new THREE.MeshStandardMaterial({ color: PEE, emissive: 0x5a4300, roughness: 0.3 }), DROPS);
    if (painted) { Object.assign(drops.material, { depthTest: false, transparent: true }); drops.renderOrder = 7; }
    drops.material.userData.paint = { wet: 0.6, fine: true, behind: body.opening };
    drops.frustumCulled = false;
    scene.add(drops);
    sides[s] = { cups, inner, shell, ureter, drops, way: s === side ? way : route(s, 'pelvis') };
  }
  const hurt = sides[side];
  const swellCups = puffer(parts[`cups_${side}`]);
  const swellShell = puffer(parts[`kidney_${side}`]);

  const bladderHolder = new THREE.Group();
  const bladder = new THREE.Mesh(parts.bladder, glass(0xe9b53c, 0.5, paint(LOOKS.bladder)));
  bladder.renderOrder = 3;
  bladderHolder.position.copy(vec(shapes.spots.bladder));
  bladder.position.copy(bladderHolder.position).negate();
  bladderHolder.add(bladder);
  scene.add(bladderHolder);

  const stone = makeStone(mm);
  if (painted) stone.material.color.set(0x7d5528);
  stone.material.userData.paint = { pores: 1 };
  const halo = makeHalo(painted ? MARK : 0xffffff);
  scene.add(stone, halo.sprite);

  /* state: `now` chases `goal` */
  const now = { ...REST };
  let goal = { ...REST };
  let stale = true;
  let travel = null; // seconds since the stone set off, or null
  let label = null;
  const at = new THREE.Vector3().copy(spot);
  const anchors = { stone: at, kidney: vec(shapes.spots[side].mid), bladder: vec(shapes.spots.bladder) };
  const step = new THREE.Matrix4();
  const spin = new THREE.Quaternion();
  const size3 = new THREE.Vector3();
  const drop = new THREE.Vector3();

  // Where the stone sits along the ureter now, for the bulge around it.
  let seat = DOWN[where] ?? (where === 'bladder' ? 1.2 : -0.2);

  function shape() {
    const swell = now.backed;
    swellCups(swell * 3.4);
    swellShell(swell * 5);
    hurt.ureter.shape((t) => {
      const above = seat > -0.1 ? swell * (1 - smooth(seat - 0.02, seat + 0.012, t)) : 0;
      const bulge = now.stone * Math.max(0, mm / 2 + 0.5 - TUBE) * Math.exp(-(((t - seat) / (0.012 + mm * 0.0016)) ** 2));
      return TUBE + above * 2.6 + bulge;
    });
  }

  function flow(s, time) {
    const { drops, way: w } = sides[s];
    drops.visible = now.flow > 0.01;
    if (!drops.visible) return;
    // Pee stops above a stone that blocks the way.
    const stop = s === side && now.backed > 0.3 && travel === null && from < w.door ? Math.max(w.top + 0.02, from - 0.02) : w.end;
    for (let i = 0; i < DROPS; i++) {
      const u = ((still ? 0 : time / 11000) + i / DROPS) % 1;
      const t = w.top * 0.6 + u * (stop - w.top * 0.6);
      w.curve.getPointAt(Math.min(1, t), drop);
      const grow = now.flow * smooth(0, 0.05, u) * (1 - smooth(0.95, 1, u));
      drops.setMatrixAt(i, step.compose(drop, spin, size3.setScalar(Math.max(0.001, grow))));
    }
    drops.instanceMatrix.needsUpdate = true;
  }

  function draw(dt, time) {
    let shown = 1;
    if (travel !== null) {
      travel += dt;
      const c = still ? 0.35 : (travel % 10) / 10;
      const e = smooth(0.08, 0.86, c);
      const t = from + (1 - from) * e;
      way.curve.getPointAt(t, at);
      shown = smooth(0, 0.04, c) * (1 - smooth(0.86, 0.92, c));
      seat = (t - way.top) / (way.door - way.top);
      stale = true;
    }
    const moved = chase(now, goal, () => nudge(still, dt));
    if (moved.some((k) => ['backed', 'stone'].includes(k))) stale = true;
    if (stale) { shape(); stale = false; }

    const beat = still ? 0.5 : 0.5 + 0.5 * Math.sin(time / 420);
    const sore = Math.max(now.hurt * (0.25 + 0.3 * beat), now.hot * (0.5 + 0.4 * beat));
    for (const part of [hurt.shell, hurt.inner, hurt.ureter.mesh]) part.material.emissive.copy(RED).multiplyScalar(sore);
    bladder.material.emissive.copy(RED).multiplyScalar(now.full * (0.2 + 0.3 * beat));
    bladder.visible = now.skin < 0.97; // a solid belly hides it
    bladderHolder.scale.setScalar(1 + now.full * 0.45);
    stone.visible = now.stone * shown > 0.02;
    stone.position.copy(at);
    stone.scale.setScalar(Math.max(0.001, now.stone * shown));
    halo.sprite.position.copy(at);
    halo.set(now.stone * shown, time, still, painted ? 0.075 : 0.045);
    flow('right', time);
    flow('left', time);
    body.set(now);
  }

  stage.run(draw, () => {
    onMove?.({ facing: facing(camera), ...(label && stage.toScreen(scene, anchors[label])) });
  });
  // The stone is inside, so go by how close the line of sight passes to it.
  stage.onTap(body.skin, (_, ray) => onTap?.(ray.distanceToPoint(spot) < (inKidney ? 42 : 30)));

  return {
    // Moves the model to a new picture. See `look` in stone-words.js.
    show({ view, skinFrom, tag, travel: goes, ...look }) {
      goal = { ...REST, ...look };
      if (skinFrom !== undefined && !still) now.skin = skinFrom;
      label = tag?.at || null;
      travel = goes ? 0 : null;
      if (!goes) { at.copy(spot); seat = DOWN[where] ?? (where === 'bladder' ? 1.2 : -0.2); }
      stale = true;
      stage.go(view);
    },
    dispose: stage.dispose,
  };
}
