// The 3D ankle. Plain three.js, no React. Units are millimetres. The model is a
// right foot, and a left foot is its mirror image. For a right foot, +x is the
// inner side, +y is up, and +z points at the toes.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import shapes from './ankle-shapes.json';

const BG = 0x10222f;
const SPOT = new THREE.Vector3(24, -2, 2); // middle of the ligament
const PIVOT = new THREE.Vector3(-8, 0, -2); // the foot rolls around this
const ROLL = -27 * (Math.PI / 180); // past what is real, so it reads from across a bed

// Where the camera looks from (dir), at (at), and how much it must fit (r).
const VIEWS = {
  inside: { dir: [1, 0.22, 0.6], at: [0, 38, 44], r: 152 },
  front: { dir: [0.4, 0.16, 1], at: [-22, 26, 34], r: 142 },
  close: { dir: [1, 0.1, 0.34], at: [8, 8, 8], r: 74 },
  lifted: { dir: [1, 0.32, 0.5], at: [0, 24, -62], r: 160 },
  brace: { dir: [0.9, 0.28, 0.85], at: [0, 30, 44], r: 152 },
  whole: { dir: [0.75, 0.35, 1], at: [0, 34, 44], r: 152 },
  calf: { dir: [1, 0.15, -0.55], at: [0, 70, 0], r: 150 },
};
const REST = { skin: 1, hurt: 0, redness: 0, swell: 0, tear: 0, ice: 0, lift: 0, brace: 0, toes: 0, calf: 0, roll: 0 };

const smooth = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);

// Fades a part out toward the cut at the top of the leg, by its resting shape.
function fadeTop(material, from, to, extra = {}) {
  material.transparent = true;
  // Without its own key, three.js would reuse one part's shader for another.
  material.customProgramCacheKey = () => JSON.stringify([from, to, extra.color, extra.alpha]);
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, extra.uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec3 rest; varying vec3 vRest;\n${extra.vertexHead || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvRest = rest;\n${extra.vertex || ''}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vRest;\n${extra.head || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${extra.color || ''}`)
      .replace('#include <opaque_fragment>', `${extra.alpha || ''}
        diffuseColor.a *= 1.0 - smoothstep(${from.toFixed(1)}, ${to.toFixed(1)}, vRest.y);
        #include <opaque_fragment>`);
  };
  return material;
}

function plainGeometry(mesh) {
  // The file stores compact integers. Unpack them so they can be deformed.
  mesh.updateWorldMatrix(true, false);
  const from = mesh.geometry.attributes.position;
  const v = new THREE.Vector3();
  const xyz = new Float32Array(from.count * 3);
  for (let i = 0; i < from.count; i++) v.fromBufferAttribute(from, i).applyMatrix4(mesh.matrixWorld).toArray(xyz, i * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(xyz, 3));
  g.setAttribute('rest', new THREE.BufferAttribute(xyz.slice(), 3));
  g.setIndex(mesh.geometry.index);
  g.computeVertexNormals();
  return g;
}

/* ---------- ligament ---------- */

const SIDES = 6;
const ROWS = 11; // rings per half strand

function makeLigament() {
  const strands = shapes.strands.map((s) => new THREE.CatmullRomCurve3(s.map((p) => new THREE.Vector3(...p))));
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
          if (out.x < 0) out.negate();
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
  const middle = shapes.strands.flat().map((s) => new THREE.Vector3(...s));
  return { mesh, material, update, points: middle };
}

/* ---------- ice pack, towel, pillow ---------- */

function padHeight(y, z) {
  const { y: ys, z: zs, x } = shapes.pad;
  const locate = (list, v) => {
    const f = THREE.MathUtils.clamp((v - list[0]) / (list[1] - list[0]), 0, list.length - 1.001);
    return [Math.floor(f), f % 1];
  };
  const [i, a] = locate(ys, y);
  const [j, b] = locate(zs, z);
  return (x[i][j] * (1 - a) + x[i + 1][j] * a) * (1 - b) + (x[i][j + 1] * (1 - a) + x[i + 1][j + 1] * a) * b;
}

// A cushion that follows the inner ankle. `lift` is its distance from the skin.
function makePad({ high, wide, lift, thick, bumps = 0 }) {
  const N = 40;
  const pos = []; const uv = []; const index = [];
  for (const face of [1, 0]) {
    for (let i = 0; i <= N; i++) {
      for (let j = 0; j <= N; j++) {
        const s = (i / N) * 2 - 1; const t = (j / N) * 2 - 1;
        const y = SPOT.y + high * s * Math.sqrt(1 - 0.18 * t * t);
        const z = SPOT.z + wide * t * Math.sqrt(1 - 0.18 * s * s);
        const puff = Math.sqrt(Math.max(0, (1 - s ** 6) * (1 - t ** 6)));
        const lump = bumps * Math.abs(Math.sin(s * 7.5) * Math.sin(t * 7.5));
        pos.push(padHeight(y, z) + lift + face * puff * (thick + lump), y, z);
        uv.push(j / N, i / N);
      }
    }
  }
  const M = (N + 1) ** 2;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const a = i * (N + 1) + j; const b = a + 1; const c = a + N + 1; const d = c + 1;
      index.push(a, c, b, b, c, d, M + a, M + b, M + c, M + b, M + d, M + c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function towelTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#fbf6ea'; x.fillRect(0, 0, 128, 128);
  x.fillStyle = '#d9a441';
  for (const y of [8, 16, 108, 116]) x.fillRect(0, y, 128, 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makePillow() {
  const g = new THREE.SphereGeometry(1, 48, 32);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const box = (a) => Math.sign(a) * Math.abs(a) ** 0.45;
    const flat = 1 - 0.35 * (Math.abs(box(v.x)) ** 4 + Math.abs(box(v.z)) ** 4) / 2;
    p.setXYZ(i, box(v.x) * 84, v.y * 27 * flat, box(v.z) * 72);
  }
  g.computeVertexNormals();
  return g;
}

/* ---------- the scene ---------- */

export async function createAnkle(host, { model, side, still, onTap, onMove }) {
  const gltf = await new GLTFLoader().parseAsync(await model, '');
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearColor(BG);
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 10, 4000);
  scene.add(new THREE.HemisphereLight(0xe9f4ff, 0x33414d, 1.5));
  const key = new THREE.DirectionalLight(0xfff1dd, 2.6);
  const rim = new THREE.DirectionalLight(0x8fd0ff, 1.5);
  key.position.set(1, 1.5, 1.2);
  rim.position.set(-1, 0.6, -1);
  camera.add(key, rim); // the lit side always faces the patient
  scene.add(camera);

  const flip = side === 'left' ? -1 : 1;
  const mirror = new THREE.Group();
  mirror.scale.x = flip;
  const body = new THREE.Group();
  mirror.add(body);
  scene.add(mirror);

  /* bones */
  const parts = {};
  gltf.scene.traverse((o) => { if (o.isMesh) parts[o.name] = plainGeometry(o); });
  const bone = fadeTop(new THREE.MeshStandardMaterial({ color: 0xdcc59b, roughness: 0.72 }), 168, 218);
  const tendon = fadeTop(new THREE.MeshStandardMaterial({ color: 0xb98d84, roughness: 0.6 }), 90, 146);
  const talus = new THREE.Group();
  const foot = new THREE.Group();
  talus.add(new THREE.Mesh(parts.talus, bone));
  foot.add(new THREE.Mesh(parts.foot, bone));
  body.add(new THREE.Mesh(parts.tibia, bone), new THREE.Mesh(parts.fibula, bone), new THREE.Mesh(parts.achilles, tendon), talus, foot);

  const ligament = makeLigament();
  body.add(ligament.mesh);
  // The same strap drawn over the ice pack, so the patient can watch it calm down.
  const ghost = new THREE.Mesh(ligament.mesh.geometry, ligament.material.clone());
  Object.assign(ghost.material, { transparent: true, depthTest: false, depthWrite: false, side: THREE.FrontSide });
  ghost.frustumCulled = false;
  ghost.renderOrder = 9;
  body.add(ghost);

  /* skin: hidden bones show through, and marked areas can redden and swell */
  const skin = parts.skin;
  const restPos = skin.attributes.rest;
  const restNormal = skin.attributes.normal.clone();
  const count = restPos.count;
  const zones = new Float32Array(count * 3); // hurt spot, toes, calf
  const follow = new Float32Array(count); // how much each point moves with the foot
  const v = new THREE.Vector3(); const u = new THREE.Vector3(); const m = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    v.fromBufferAttribute(restPos, i);
    zones[i * 3] = Math.exp(-v.distanceToSquared(SPOT) / (2 * 29 ** 2));
    zones[i * 3 + 1] = smooth(96, 122, v.z);
    zones[i * 3 + 2] = smooth(78, 125, v.y) * (1 - smooth(-26, -2, v.z));
    follow[i] = 1 - smooth(-16, 26, v.y - 0.3 * Math.max(0, v.z));
  }
  skin.setAttribute('zone', new THREE.BufferAttribute(zones, 3));
  const tint = { uRed: { value: 0 }, uToes: { value: 0 }, uCalf: { value: 0 } };
  const skinMaterial = fadeTop(new THREE.MeshStandardMaterial({ color: 0xd9a27e, roughness: 0.62 }), 172, 222, {
    uniforms: tint,
    vertexHead: 'attribute vec3 zone; varying vec3 vZone;',
    vertex: 'vZone = zone;',
    head: 'varying vec3 vZone; uniform float uRed; uniform float uToes; uniform float uCalf;',
    color: `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.83, 0.07, 0.06), clamp(vZone.x * uRed * 0.85, 0.0, 0.85));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.10, 0.17, 0.55), vZone.y * uToes * 0.8);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.83, 0.07, 0.06), vZone.z * uCalf * 0.75);`,
    // Glassy skin: clear where it faces you, solid at the outline.
    alpha: `float edge = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.0);
      diffuseColor.a = mix(diffuseColor.a, 1.0, edge * 0.85);`,
  });
  const skinDepth = fadeTop(new THREE.MeshBasicMaterial({ colorWrite: false }), 172, 222);
  const depthMesh = new THREE.Mesh(skin, skinDepth);
  const skinMesh = new THREE.Mesh(skin, skinMaterial);
  depthMesh.renderOrder = 4;
  skinMesh.renderOrder = 5;
  for (const o of [depthMesh, skinMesh]) { o.frustumCulled = false; body.add(o); }

  /* brace: the skin again, a little larger, with the toes and heel left open */
  const braceGeometry = skin.clone();
  {
    const p = braceGeometry.attributes.position;
    for (let i = 0; i < count; i++) {
      v.fromBufferAttribute(restPos, i).addScaledVector(u.fromBufferAttribute(restNormal, i), 3.6);
      p.setXYZ(i, v.x, v.y, v.z);
    }
  }
  const braceMaterial = fadeTop(new THREE.MeshStandardMaterial({ color: 0x24507a, roughness: 0.85, side: THREE.DoubleSide }), 900, 901, {
    color: `
      float topEdge = 108.0 - vRest.y;
      float toeEdge = 62.0 - vRest.z;
      float heel = length(vRest.yz - vec2(-46.0, -74.0)) - 31.0;
      float edgeIn = min(min(topEdge, toeEdge), heel);
      if (edgeIn < 0.0) discard;
      float s1 = abs(dot(vRest.yz - vec2(8.0, 6.0), normalize(vec2(1.0, 0.95))));
      float s2 = abs(dot(vRest.yz - vec2(8.0, 6.0), normalize(vec2(1.0, -1.1))));
      float band = max(1.0 - smoothstep(8.5, 9.5, min(s1, s2)), 1.0 - smoothstep(9.0, 10.0, abs(vRest.y - 90.0)));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.72, 0.80, 0.86), band);
      diffuseColor.rgb = mix(vec3(0.02, 0.05, 0.09), diffuseColor.rgb, smoothstep(2.0, 3.2, edgeIn));`,
  });
  const brace = new THREE.Mesh(braceGeometry, braceMaterial);
  brace.renderOrder = 6;
  body.add(brace);

  /* ice, towel, pillow */
  const towel = new THREE.Mesh(makePad({ high: 37, wide: 42, lift: 6, thick: 2 }),
    new THREE.MeshStandardMaterial({ map: towelTexture(), roughness: 1, transparent: true }));
  const pack = new THREE.Mesh(makePad({ high: 28, wide: 32, lift: 9, thick: 9, bumps: 3.5 }),
    new THREE.MeshPhysicalMaterial({ color: 0x4cb8f5, roughness: 0.12, clearcoat: 1, transparent: true }));
  const pillow = new THREE.Mesh(makePillow(), new THREE.MeshStandardMaterial({ color: 0xaebfce, roughness: 0.95, transparent: true }));
  pillow.position.set(0, -78, -112);
  towel.renderOrder = 7;
  pack.renderOrder = 8;
  body.add(towel, pack);
  mirror.add(pillow);

  /* camera */
  const controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enablePan: false, enableDamping: !still, dampingFactor: 0.08, minDistance: 180, maxDistance: 1600, rotateSpeed: 0.8 });
  let flight = null;
  controls.addEventListener('start', () => { flight = null; });
  const place = (name) => {
    const { dir, at, r } = VIEWS[name];
    const target = new THREE.Vector3(at[0] * flip, at[1], at[2]);
    const half = Math.tan((camera.fov * Math.PI) / 360) * Math.min(1, camera.aspect);
    const position = new THREE.Vector3(dir[0] * flip, dir[1], dir[2]).normalize().multiplyScalar(r / half).add(target);
    return { target, position };
  };
  let view = 'inside';
  const go = (name, jump = false) => {
    view = name;
    const to = place(name);
    if (jump || still) {
      controls.target.copy(to.target); camera.position.copy(to.position); flight = null;
    } else {
      flight = { to, t: 0, from: { target: controls.target.clone(), position: camera.position.clone() } };
    }
  };

  /* state: `now` chases `goal` */
  const now = { ...REST };
  let goal = { ...REST };
  let pace = 4;
  let label = false;
  let roll = null; // null, 'play', or a number from the slider
  let rollClock = 0;
  let stale = true;

  const footMatrix = new THREE.Matrix4(); const talusMatrix = new THREE.Matrix4();
  const spin = new THREE.Quaternion(); const turn = new THREE.Euler();
  const one = new THREE.Vector3(1, 1, 1);
  const about = (matrix, amount) => {
    spin.setFromEuler(turn.set(0, amount * ROLL * 0.35, amount * ROLL));
    v.copy(PIVOT).negate().applyQuaternion(spin).add(PIVOT);
    return matrix.compose(v, spin, one);
  };

  function shape() {
    about(footMatrix, now.roll);
    about(talusMatrix, now.roll * 0.4);
    for (const [group, matrix] of [[foot, footMatrix], [talus, talusMatrix]]) {
      matrix.decompose(group.position, group.quaternion, group.scale);
    }
    ligament.update(footMatrix, { hurt: now.hurt, tear: now.tear });
    const p = skin.attributes.position;
    for (let i = 0; i < count; i++) {
      const puff = zones[i * 3] * now.swell * 9 + zones[i * 3 + 2] * now.calf * 9;
      v.fromBufferAttribute(restPos, i).addScaledVector(u.fromBufferAttribute(restNormal, i), puff);
      if (now.roll && follow[i]) v.lerp(m.copy(v).applyMatrix4(footMatrix), follow[i]);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    p.needsUpdate = true;
    skin.computeVertexNormals();
  }

  const calm = new THREE.Color(0xe8f3fb); const angry = new THREE.Color(0xf0281c); const color = new THREE.Color();
  const labelAt = new THREE.Vector3();
  let last = performance.now();
  let frame = 0;

  function draw(time) {
    frame = requestAnimationFrame(draw);
    const dt = Math.min(0.05, (time - last) / 1000);
    last = time;

    if (roll === 'play') {
      // Two slow rolls, a pause at the worst point, then rest.
      rollClock += dt;
      const c = rollClock / 3.4;
      goal.roll = c < 2 ? smooth(0.15, 0.5, c % 1) * (1 - smooth(0.72, 0.98, c % 1)) : 0;
      if (c >= 2) roll = null;
      onMove?.({ roll: goal.roll });
    }
    for (const k in now) {
      const d = goal[k] - now[k];
      if (!d) continue;
      const step = still ? 1 : 1 - Math.exp(-dt * (k === 'roll' ? 14 : (k === 'hurt' || k === 'swell') ? pace : 4));
      now[k] = Math.abs(d) < 0.002 ? goal[k] : now[k] + d * step;
      if (k !== 'skin' && k !== 'brace' && k !== 'lift' && k !== 'ice' && k !== 'toes') stale = true;
    }
    if (stale) { shape(); stale = false; }

    const strain = Math.max(now.hurt, now.roll * 0.85);
    const pulse = still ? 0.5 : 0.5 + 0.5 * Math.sin(time / 420);
    ligament.material.color.copy(color.lerpColors(calm, angry, Math.min(1, strain * 1.3)));
    ligament.material.emissive.copy(angry).multiplyScalar(strain * (0.1 + 0.28 * pulse * now.hurt));
    ghost.material.color.copy(ligament.material.color);
    ghost.material.emissive.copy(ligament.material.emissive);
    // Only from the inner side, where the pack is.
    ghost.material.opacity = 0.6 * now.ice * smooth(0.1, 0.4, v.copy(camera.position).sub(controls.target).normalize().x * flip);
    ghost.visible = ghost.material.opacity > 0.01;
    skinMaterial.opacity = now.skin;
    tint.uRed.value = Math.max(now.hurt * 0.7, now.redness);
    tint.uToes.value = now.toes;
    tint.uCalf.value = now.calf;
    for (const [mesh, amount, full] of [[brace, now.brace, 1], [towel, now.ice, 0.9], [pack, now.ice, 0.85], [pillow, now.lift, 1]]) {
      mesh.visible = amount > 0.01;
      mesh.material.opacity = amount * full;
    }
    pack.position.x = towel.position.x = (1 - now.ice) * 60;
    body.rotation.x = now.lift * -98 * (Math.PI / 180);

    if (flight) {
      flight.t = Math.min(1, flight.t + dt / 1.1);
      const e = smooth(0, 1, flight.t);
      controls.target.lerpVectors(flight.from.target, flight.to.target, e);
      camera.position.lerpVectors(flight.from.position, flight.to.position, e);
      if (flight.t === 1) flight = null;
    }
    controls.update();
    renderer.render(scene, camera);

    if (label) {
      labelAt.copy(SPOT).x += 4;
      body.localToWorld(labelAt).project(camera);
      onMove?.({ x: (labelAt.x + 1) / 2, y: (1 - labelAt.y) / 2 });
    }
  }

  const fit = () => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    go(view, true);
  };
  const resize = new ResizeObserver(fit);
  resize.observe(host);
  fit();
  frame = requestAnimationFrame(draw);

  /* taps, told apart from drags */
  const ray = new THREE.Raycaster();
  let down = null;
  const onDown = (e) => { down = [e.clientX, e.clientY]; };
  const onUp = (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return;
    const box = renderer.domElement.getBoundingClientRect();
    const point = new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2);
    ray.setFromCamera(point, camera);
    const hit = ray.intersectObject(skinMesh)[0];
    if (!hit) return;
    const local = body.worldToLocal(hit.point.clone());
    onTap?.(local.x > 5 && ligament.points.some((s) => s.distanceTo(local) < 20));
  };
  renderer.domElement.addEventListener('pointerdown', onDown);
  renderer.domElement.addEventListener('pointerup', onUp);

  return {
    // Moves the model to a new picture. See `look` in content.js.
    show({ view: name, skinFrom, slow, label: withLabel, roll: rolls, quiz, ...look }) {
      goal = { ...REST, ...look };
      if (skinFrom !== undefined && !still) now.skin = skinFrom;
      pace = slow ? 0.55 : 4;
      label = !!withLabel;
      roll = rolls ? (still ? 1 : 'play') : null;
      if (typeof roll === 'number') goal.roll = roll;
      rollClock = 0;
      go(name);
    },
    setRoll(value) { roll = value; goal.roll = value; },
    dispose() {
      cancelAnimationFrame(frame);
      resize.disconnect();
      controls.dispose();
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
