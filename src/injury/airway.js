// One air tube, cut across and drawn large, beside the lungs. As `narrow` goes
// from 0 to 1 the muscle squeezes, the lining swells, and mucus fills the middle.
import * as THREE from 'three';
import { PAPER } from './paint.js';

const AROUND = 120;
const DEEP = 46;
const mix = (a, b, t) => a + (b - a) * t;
const ring = (r, folds, depth, turn) => (t) => r * (1 + depth * Math.cos(folds * t + turn) + depth * 0.45 * Math.sin((folds + 2) * t + turn * 2));
const between = (open, tight) => (t, k) => mix(open(t), tight(t), k);

const OUTER = between(ring(35, 3, 0.012, 1), ring(36.5, 3, 0.012, 1));
const MUSCLE = between(ring(31, 5, 0.015, 2), ring(28.5, 5, 0.03, 2));
const LINING = between(ring(26, 5, 0.03, 0.6), ring(13, 5, 0.17, 0.6));
const MUCUS = between(ring(25.4, 5, 0.03, 0.6), ring(6, 4, 0.22, 1.4));
// [share of the way from the outer edge to the inner one, depth]
const ROWS = [[0, -DEEP], [0, -3], [0, -0.8], [0.05, 0], [0.3, 0.9], [0.5, 1.1], [0.7, 0.9], [0.95, 0], [1, -0.8], [1, -3], [1, -DEEP * 0.35], [1, -DEEP * 0.7], [1, -DEEP]];

function layer(from, to, back, look) {
  const g = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(new Float32Array(ROWS.length * AROUND * 3), 3);
  g.setAttribute('position', pos);
  const index = [];
  for (let r = 0; r < ROWS.length - 1; r++) {
    for (let i = 0; i < AROUND; i++) {
      const a = r * AROUND + i; const b = r * AROUND + ((i + 1) % AROUND);
      index.push(a, b, a + AROUND, b, b + AROUND, a + AROUND);
    }
  }
  g.setIndex(index);
  const material = new THREE.MeshStandardMaterial({ color: look.color, side: THREE.DoubleSide, transparent: true });
  material.userData.paint = look;
  const mesh = new THREE.Mesh(g, material);
  mesh.frustumCulled = false;
  return {
    mesh, material,
    shape(k) {
      let n = 0;
      for (const [f, z] of ROWS) {
        for (let i = 0; i < AROUND; i++) {
          const t = (i / AROUND) * Math.PI * 2;
          const r = mix(from(t, k), to(t, k), f) * (1 - Math.max(0, -z) * 0.0035);
          pos.setXYZ(n++, Math.cos(t) * r, Math.sin(t) * r, z - back);
        }
      }
      pos.needsUpdate = true;
      g.computeVertexNormals();
    },
  };
}

export function makeAirway() {
  const muscle = layer(OUTER, MUSCLE, 0, { color: 0xc46a60, wet: 0.45, axis: [1, 0.15, 0], grain: 0.5, fibre: 0.9 });
  const lining = layer(MUSCLE, LINING, 1.4, { color: 0xf1b3a4, wet: 0.7, vessel: 0.25 });
  const mucus = layer(LINING, MUCUS, 4, { color: 0xe9d98a, wet: 1 });
  const flat = (geometry, color, z) => {
    const material = new THREE.MeshStandardMaterial({ color, transparent: true });
    material.userData.paint = { flat: true };
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.z = z;
    return mesh;
  };
  const tube = new THREE.Group();
  tube.rotation.set(0.24, 0.2, 0);
  tube.add(muscle.mesh, lining.mesh, mucus.mesh, flat(new THREE.CircleGeometry(27, 48), 0x4a1a22, -DEEP));
  const group = new THREE.Group();
  group.add(flat(new THREE.CircleGeometry(48, 72), PAPER, -DEEP - 14), tube);
  group.traverse((o) => { o.renderOrder = 26; }); // over the lungs and the air in them
  const sore = new THREE.Color(0.2, 0.01, 0.01);
  let last = -1;
  return {
    group,
    set(narrow, amount) {
      group.visible = amount > 0.02;
      if (!group.visible || Math.abs(narrow - last) < 0.002) return;
      last = narrow;
      for (const part of [muscle, lining, mucus]) part.shape(narrow);
      mucus.mesh.visible = narrow > 0.06;
      lining.material.emissive.copy(sore).multiplyScalar(narrow * 0.75);
    },
  };
}
