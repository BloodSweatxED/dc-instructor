// A ligament drawn as many thin strands, so it can stretch, fray, and tear.
// `lines` holds one list of points per strand. `outward` faces away from the bone.
import * as THREE from 'three';
import { smooth } from './stage.js';

const SIDES = 6;
const ROWS = 11; // rings per half strand

export function makeLigament(lines, outward = [1, 0, 0]) {
  const way = new THREE.Vector3(...outward);
  const strands = lines.map((s) => new THREE.CatmullRomCurve3(s.map((p) => new THREE.Vector3(...p))));
  const count = strands.length * 2 * ROWS * SIDES;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const index = [];
  for (let h = 0; h < strands.length * 2; h++) {
    for (let r = 0; r < ROWS - 1; r++) {
      for (let k = 0; k < SIDES; k++) {
        const a = (h * ROWS + r) * SIDES + k;
        const b = (h * ROWS + r) * SIDES + ((k + 1) % SIDES);
        index.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
      }
    }
  }
  g.setIndex(index);
  const material = new THREE.MeshStandardMaterial({ roughness: 0.38, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(g, material);
  mesh.frustumCulled = false;

  // Fixed scatter, so tears look natural and do not change between frames.
  const chance = strands.map((_, i) => ((i * 0.618034 + 0.13) % 1));
  const p = new THREE.Vector3(); const q = new THREE.Vector3(); const w = new THREE.Vector3();
  const along = new THREE.Vector3(); const across = new THREE.Vector3(); const out = new THREE.Vector3();
  const pos = g.attributes.position;

  const at = (i, t, foot, target) => {
    strands[i].getPoint(t, target);
    q.copy(target).applyMatrix4(foot);
    return target.lerp(q, smooth(0.15, 0.85, t));
  };

  function update(foot, { hurt, tear }) {
    let n = 0;
    for (let i = 0; i < strands.length; i++) {
      const broken = smooth(chance[i] * 0.94, chance[i] * 0.94 + 0.06, tear);
      const middle = 0.42 + (chance[(i * 7) % strands.length] - 0.5) * 0.24;
      const gap = broken * (0.1 + chance[(i * 3) % strands.length] * 0.08);
      for (const half of [0, 1]) {
        const start = half ? middle + gap : 0;
        const end = half ? 1 : middle - gap;
        for (let r = 0; r < ROWS; r++) {
          const f = r / (ROWS - 1);
          const t = start + (end - start) * f;
          at(i, t, foot, p);
          at(i, Math.min(1, t + 0.02), foot, along).sub(at(i, Math.max(0, t - 0.02), foot, w)).normalize();
          at(Math.min(strands.length - 1, i + 1), t, foot, across).sub(at(Math.max(0, i - 1), t, foot, w));
          const spacing = across.length() / (i === 0 || i === strands.length - 1 ? 1 : 2);
          across.addScaledVector(along, -across.dot(along)).normalize();
          out.crossVectors(across, along).normalize();
          if (out.dot(way) < 0) out.negate();
          const toEnd = half ? 1 - f : f; // 1 at the torn end
          const fray = broken * toEnd ** 3;
          p.addScaledVector(out, fray * (2.5 + 4 * chance[(i * 5) % strands.length]) + hurt * 0.8);
          p.addScaledVector(across, fray * (chance[(i * 11) % strands.length] - 0.5) * 5);
          // Both ends sink into the bone.
          const root = smooth(0, 0.07, t) * (1 - smooth(0.93, 1, t));
          p.addScaledVector(out, (root - 1) * 2.2);
          const wide = Math.max(0.55, spacing * 0.62) * (1 + hurt * 0.12) * (1 - fray * 0.6);
          const thick = (1 + hurt * 0.9 + (i % 3) * 0.12) * (1 - fray * 0.5) * (0.4 + 0.6 * root);
          for (let k = 0; k < SIDES; k++) {
            const a = (k / SIDES) * Math.PI * 2;
            w.copy(p).addScaledVector(across, Math.cos(a) * wide).addScaledVector(out, Math.sin(a) * thick);
            pos.setXYZ(n++, w.x, w.y, w.z);
          }
        }
      }
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
  }
  const middle = lines.flat().map((s) => new THREE.Vector3(...s));
  return { mesh, material, update, points: middle };
}
