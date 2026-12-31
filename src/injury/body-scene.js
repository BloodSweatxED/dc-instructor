// One 3D scene for every topic. A topic says which body region it uses, which
// parts to show, and what is wrong with them. Plain three.js, no React.
// Units are millimetres. +x is the patient's left, +y is up, +z is the front.
import * as THREE from 'three';
import { RED, facing, makeHalo, vec } from './belly.js';
import { makeAirway } from './airway.js';
import { makeLigament } from './ligament.js';
import { MARK } from './paint.js';
import { BONE as BARE, LOOKS } from './paint-looks.js';
import straps from './outer-straps.json';
import { chase, createStage, smooth } from './stage.js';

/* ---------- parts ---------- */

// [color, draw order]. Inner parts are drawn first, so outer ones can be glass.
const BONE = [0xdcc59b, 10];
const MUSCLE = [0xb8635a, 12];
const STRAP = [0xe8f3fb, 11];
const GUT = [0xd99a86, 5];
const PARTS = {
  skin: [0xd9a27e, 20], ear: [0xd9a27e, 19],
  muscle: MUSCLE, cuff: [0xb8635a, 9], cuff_rest: [0xb8635a, 9], deltoid: MUSCLE, calf: MUSCLE, cape: [0xb8635a, 13], wall: MUSCLE, diaphragm: [0xb8635a, 4],
  achilles: STRAP, front_strap: STRAP, low_strap: STRAP, straps: STRAP, acl: STRAP, pcl: STRAP, inner: STRAP, outer: STRAP, tendon: STRAP, strap: STRAP, joint: STRAP,
  pads: [0xa9c9d6, 11], discs: [0xa9c9d6, 9], disc: [0xa9c9d6, 9],
  nerve: [0xf3d25e, 6], roots: [0xf3d25e, 6], balance: [0xf3d25e, 3],
  vein: [0x4f7fc4, 6], up_vein: [0x4f7fc4, 6], aorta: [0xc9463c, 4], vessels: [0xf0c04a, 4], arteries: [0xc9463c, 5], carotids: [0xc9463c, 5],
  heart: [0xb5483f, 3], lungs: [0xe3a7a0, 6], airway: [0xdfe9ee, 5], tubes: [0xdfe9ee, 5], windpipe: [0xdfe9ee, 6],
  brain: [0xe0aca0, 6], stem: [0xe0aca0, 6], eyes: [0xf2f2ee, 6],
  nose: [0xdf9d92, 6], sinus: [0xdf9d92, 6], throat: [0xdf9d92, 6], palate: [0xd98f86, 5], tongue: [0xc96f6a, 5], flap: [0xe6c9b5, 5], tonsils: [0xd98f86, 7],
  canal: [0xe6b79a, 5], eardrum: [0xf4ead8, 4], middle_ear: [0xe9d9c4, 3], ear_bones: [0xf4ead8, 2], inner_ear: [0x9fc3d9, 4], ear_tube: [0xe6b79a, 5],
  food_tube: [0xd98f86, 4], stomach: [0xdb8f7f, 5], duodenum: GUT, small_bowel: [0xe0a894, 6], liver: [0x9c4a3c, 7], gallbladder: [0x7fa650, 5], ducts: [0x7fa650, 4], pancreas: [0xe2bf86, 4],
  pouch: GUT, rising: GUT, across: GUT, falling: GUT, bend: GUT, end: GUT, appendix: GUT,
  kidneys: [0xa8503f, 4], ureters: [0xe2bf86, 4], bladder: [0xe2bf86, 5],
};
const style = (name) => PARTS[name] || BONE;

/* ---------- regions ---------- */

// `whole` is the first view. `open` lists the ends where the body is cut, which
// fade out. `limb` regions are built for the right side and mirrored for the left.
// `lens` is the painted style's window in the skin, and `arms` is which bit of
// the cut arms that style leaves out.
const ARMS = 'vRest.y > 1120.0 && abs(vRest.x) > 174.0';
export const REGIONS = {
  foot: { whole: { dir: [-1, 0.22, 0.75], at: [-92, 92, 10], r: 150 }, open: { yMax: 300 }, limb: true },
  knee: { whole: { dir: [-0.25, 0.1, 1], at: [-80, 440, -20], r: 170 }, open: { yMin: 250, yMax: 650 }, limb: true },
  hand: { whole: { dir: [0.15, 0.1, 1], at: [-275, 830, 20], r: 165 }, open: { yMax: 1100 }, limb: true },
  shoulder: { whole: { dir: [-0.35, 0.12, 1], at: [-120, 1360, 0], r: 200 }, open: { yMin: 1120, xMax: 90, yMax: 1600 }, limb: true },
  back: { whole: { dir: [-0.25, 0.12, -1], at: [0, 1050, -20], r: 240 }, open: { yMax: 1285 }, arms: ARMS },
  neck: { whole: { dir: [-0.75, 0.1, 1], at: [0, 1500, -10], r: 235 }, open: { yMin: 1230 } },
  chest: { whole: { dir: [0, 0.08, 1], at: [0, 1290, 0], r: 250 }, lens: { at: [0, 1300, 60], r: [128, 143] }, open: { yMin: 1000, yMax: 1560, xMin: -215, xMax: 215 } },
  head: { whole: { dir: [-0.8, 0.08, 1], at: [0, 1580, 0], r: 165 }, open: { yMin: 1390, xMin: -150, xMax: 150 } },
  gut: { whole: { dir: [0, 0.08, 1], at: [0, 1035, 20], r: 230 }, lens: { at: [4, 1062, 100], r: [112, 199] }, open: { yMin: 780, yMax: 1285 }, arms: ARMS },
  leg: { whole: { dir: [-0.25, 0.08, -1], at: [-60, 420, -20], r: 420 }, open: { yMax: 1520, xMin: -215, xMax: 215 }, limb: true },
};

/* ---------- the shared material ---------- */

const f = (n) => Number(n).toFixed(2);

// Every part can redden, swell, crack, shift, and fade, in one shader.
function dress(material, uniforms, open, glass, arms) {
  const fades = Object.entries(open).map(([end, at]) => {
    const axis = end[0];
    return end.endsWith('Max') ? `(1.0 - smoothstep(${f(at - 45)}, ${f(at - 4)}, vRest.${axis}))` : `smoothstep(${f(at + 4)}, ${f(at + 45)}, vRest.${axis})`;
  });
  material.customProgramCacheKey = () => `body${glass}${arms}${fades.join('')}`;
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    const head = `#include <common>
      varying vec3 vRest; varying float vNear;
      uniform vec3 uSpot, uCrackAt, uCrackDir, uCrackShift, uMove, uTint;
      uniform float uSpread, uLocal, uHurt, uSwell, uWave, uTime, uBeat, uCrack, uCrackR, uGap, uPale;`;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `${head}\nattribute vec3 rest;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vRest = rest;
        vec3 away = rest - uSpot;
        vNear = mix(1.0, exp(-dot(away, away) / (2.0 * uSpread * uSpread)), uLocal);
        transformed += normal * uSwell * vNear;
        transformed += normal * uWave * (sin(dot(rest, vec3(0.07, 0.11, 0.05)) - uTime * 2.6) - 0.2);
        transformed += uCrackShift * uCrack * step(0.0, dot(rest - uCrackAt, uCrackDir)) + uMove;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', head)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float fade = ${fades.join(' * ') || '1.0'};
        if (fade < 0.02) discard;
        ${arms ? `if (${arms}) discard;` : ''}
        if (uCrack > 0.01 && distance(vRest, uCrackAt) < uCrackR) {
          vec3 q = vRest - uCrackAt;
          float jag = sin(dot(q, vec3(0.9, 0.31, 0.7))) * 1.1 + sin(dot(q, vec3(-0.5, 0.2, 1.7))) * 0.7;
          float off = abs(dot(q, uCrackDir) + jag);
          if (off < uGap * uCrack) discard;
          diffuseColor.rgb = mix(vec3(0.42, 0.03, 0.03), diffuseColor.rgb, smoothstep(0.0, 1.8, off - uGap * uCrack));
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.62, 0.72), uPale);
        #ifndef PAINTED
        if (!gl_FrontFacing) diffuseColor.rgb *= vec3(0.62, 0.42, 0.4);
        #endif
        float sore = clamp(uHurt * vNear, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, uTint, sore * 0.88);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uTint * sore * (0.06 + 0.24 * uBeat);')
      .replace('#include <opaque_fragment>', `${glass ? `
        #ifndef PAINTED
        float edge = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.0);
        diffuseColor.a = mix(diffuseColor.a, 1.0, max(edge * 0.8 * smoothstep(0.0, 0.12, diffuseColor.a), sore * 0.45));
        #endif` : ''}
        diffuseColor.a *= fade;
        #include <opaque_fragment>`);
  };
  return material;
}

/* ---------- things we add ---------- */

// An irregular lump: a stone, a clot, stool, or a bulge.
function lump(size, rough = 0.12, seed = 1) {
  const g = new THREE.IcosahedronGeometry(1, 5);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 3.1 + seed) * Math.sin(v.y * 3.7 + seed * 2) + Math.sin(v.z * 4.3 + seed * 3) * 0.6;
    v.multiplyScalar(1 + rough * n);
    p.setXYZ(i, v.x * size[0], v.y * size[1], v.z * size[2]);
  }
  g.computeVertexNormals();
  return g;
}

// A cushion that drapes over the skin at `at`, seen from `dir`.
function drape(skin, at, dir, size, lift, thick, bumps) {
  const N = 26;
  const out = vec(dir).normalize();
  const u = new THREE.Vector3(0, 1, 0).cross(out).normalize();
  const w = out.clone().cross(u);
  const body = new THREE.Mesh(skin, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const ray = new THREE.Raycaster();
  const reach = 160;
  const from = new THREE.Vector3();
  let high = [];
  for (let i = 0; i <= N; i++) {
    for (let j = 0; j <= N; j++) {
      from.copy(vec(at)).addScaledVector(out, reach).addScaledVector(u, ((j / N) * 2 - 1) * size).addScaledVector(w, ((i / N) * 2 - 1) * size * 0.85);
      ray.set(from, out.clone().negate());
      const hit = ray.intersectObject(body)[0];
      high.push(hit ? reach - hit.distance : null);
    }
  }
  const low = Math.max(...high.filter((h) => h !== null)) - size * 0.9;
  high = high.map((h) => Math.max(h ?? low, low));
  for (let k = 0; k < 6; k++) {
    high = high.map((h, n) => {
      const i = Math.floor(n / (N + 1)); const j = n % (N + 1);
      const near = [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a <= N && b <= N).map(([a, b]) => high[a * (N + 1) + b]);
      return h * 0.4 + 0.6 * (near.reduce((a, b) => a + b) / near.length);
    });
  }
  const pos = []; const index = [];
  for (const face of [1, 0]) {
    for (let i = 0; i <= N; i++) {
      for (let j = 0; j <= N; j++) {
        const s = (i / N) * 2 - 1; const t = (j / N) * 2 - 1;
        const puff = Math.sqrt(Math.max(0, (1 - s ** 6) * (1 - t ** 6)));
        const bump = bumps * Math.abs(Math.sin(s * 7) * Math.sin(t * 7));
        const p = vec(at).addScaledVector(u, t * size * Math.sqrt(1 - 0.2 * s * s)).addScaledVector(w, s * size * 0.85 * Math.sqrt(1 - 0.2 * t * t))
          .addScaledVector(out, high[i * (N + 1) + j] + lift + face * puff * (thick + bump));
        pos.push(p.x, p.y, p.z);
      }
    }
  }
  const M = (N + 1) ** 2;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const a = i * (N + 1) + j; const b = a + 1; const c = a + N + 1; const d = c + 1;
      index.push(a, b, c, b, d, c, M + a, M + c, M + b, M + b, M + c, M + d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  body.material.dispose();
  return g;
}

// A splint, boot, or brace: the skin again, a little larger, between two points.
function makeWrap(skin, { from, to, r, color, soft }) {
  const g = skin.clone();
  const p = g.attributes.position; const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * 4, p.getY(i) + n.getY(i) * 4, p.getZ(i) + n.getZ(i) * 4);
  const a = vec(from); const along = vec(to).sub(a); const long = along.length();
  along.normalize();
  const material = new THREE.MeshStandardMaterial({ color, roughness: soft ? 0.95 : 0.6, transparent: true, side: THREE.DoubleSide });
  material.customProgramCacheKey = () => `wrap${[...from, ...to, r].join()}`;
  material.onBeforeCompile = (s) => {
    const v3 = (v) => `vec3(${v.toArray().map(f).join(', ')})`;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rest; varying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = rest;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <color_fragment>', `#include <color_fragment>
      vec3 q = vRest - ${v3(a)};
      float t = dot(q, ${v3(along)});
      float in1 = min(min(t, ${f(long)} - t), ${f(r)} - length(q - t * ${v3(along)}));
      if (in1 < 0.0) discard;
      float strap = min(abs(t - ${f(long * 0.18)}), min(abs(t - ${f(long * 0.5)}), abs(t - ${f(long * 0.82)})));
      diffuseColor.rgb = mix(vec3(0.75, 0.82, 0.88), diffuseColor.rgb, smoothstep(${f(long * 0.035)}, ${f(long * 0.045)}, strap));
      diffuseColor.rgb *= 0.35 + 0.65 * smoothstep(0.6, 2.0, in1);`);
  };
  return new THREE.Mesh(g, material);
}

/* ---------- the scene ---------- */

const HOLD = new THREE.Matrix4();
const GLOBALS = ['zoom', 'crack', 'plug', 'flow', 'move', 'sore', 'puff', 'ice', 'wrap', 'halo', 'wave', 'narrow', 'pale'];

// `look` for one screen, spread into one flat list of numbers to chase.
function flatten(base, { alpha = {}, hurt = {}, swell = {}, ...rest }) {
  const out = {};
  for (const [k, v] of Object.entries({ ...base, ...alpha })) out[`alpha ${k}`] = v;
  for (const [k, v] of Object.entries(hurt)) out[`hurt ${k}`] = v;
  for (const [k, v] of Object.entries(swell)) out[`swell ${k}`] = v;
  for (const k of GLOBALS) out[k] = rest[k] || 0;
  return out;
}

export async function createBody(host, { model, picture, side, still, style: look3, onTap, onMove }) {
  const { region, base, spot, spread = 26, local = [], crack = [], plugs = [], path, move, fixed = [], tubes = {}, ice, wrap, wavy = [], narrow = [], pale = [], tapR = 24, views = {}, dir, close = 60, tint, paint = {} } = picture;
  const { whole, open, limb, lens, arms } = REGIONS[region];
  const flip = side === 'left' ? -1 : 1;
  const at = vec(spot);
  const stage = await createStage(host, {
    model,
    views: { whole, close: { dir: dir || whole.dir, at: spot, r: close }, ...views },
    start: 'whole', still, flip, near: Math.min(180, close * 1.6), style: look3,
  });
  const { parts, scene, camera, painted } = stage;
  // A tube drawn along a line, in place of a part that has gaps in the model.
  for (const [name, { line, r }] of Object.entries(tubes)) {
    parts[name] = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line.map(vec)), 160, r, 14);
    parts[name].setAttribute('rest', parts[name].attributes.position);
  }
  // The outer ankle straps, strand by strand, in place of the model's short stubs.
  const bands = painted && region === 'foot' ? [['front_strap', straps.front], ['low_strap', straps.low]].map(([name, lines]) => {
    const band = makeLigament(lines, [-1, 0.16, 0.8]);
    parts[name] = band.mesh.geometry;
    parts[name].setAttribute('rest', parts[name].attributes.position);
    band.material.dispose();
    let last = -1;
    return { name, pull(hurt) { if (Math.abs(hurt - last) > 0.004) { last = hurt; band.update(HOLD, { hurt, tear: hurt * 0.4 }); } } };
  }) : [];
  for (const band of bands) band.pull(0);
  const airway = painted && paint.airway ? makeAirway() : null;
  if (airway) scene.add(airway.group);
  const body = new THREE.Group();
  body.scale.x = flip;
  scene.add(body);

  const shared = {
    uSpot: { value: at }, uSpread: { value: spread }, uTime: { value: 0 }, uBeat: { value: 0.5 }, uTint: { value: tint ? new THREE.Color(tint) : painted ? new THREE.Color(0xd23c2f) : RED.clone() },
  };
  // Painted skin is solid, with a window cut in it. The window moves with the view.
  const windows = { close: { at: at.clone().addScaledVector(vec(dir || whole.dir).normalize(), -(paint.deep || 0)).toArray(), r: [close * 0.84, close * 0.84] }, whole: lens, ...paint.windows };
  const windowFor = (view) => { const w = windows[view] || windows.whole || windows.close; return { at: vec(w.at), r: new THREE.Vector2(...w.r) }; };
  const window3 = windowFor('whole');
  let windowGoal = window3;
  const drawn = {};
  for (const [name, geometry] of Object.entries(parts)) {
    const [plain, usual] = style(name);
    const { color, ...look } = painted ? { ...(LOOKS[name] || BARE), ...paint.parts?.[name] } : { color: plain };
    if (painted && (name === 'skin' || name === 'ear')) look.lens = { ...window3, base: base[name], reach: name === 'ear' ? 1e4 : 4 };
    const order = look.lens ? 0 : usual; // painted skin is solid, so it goes first
    const { at: breakAt = [0, 0, 0], dir: along = [0, 1, 0], r: size = 1e4, gap = 1.3, shift } = crack.find((c) => c.part === name) || {};
    const own = {
      uLocal: { value: name === 'skin' || local.includes(name) ? 1 : 0 }, uHurt: { value: 0 }, uSwell: { value: 0 }, uWave: { value: 0 }, uPale: { value: 0 },
      uCrack: { value: 0 }, uCrackAt: { value: vec(breakAt) }, uCrackDir: { value: vec(along).normalize() }, uCrackR: { value: size }, uGap: { value: gap }, uCrackShift: { value: vec(shift || [0, 0, 0]) },
      uMove: { value: new THREE.Vector3() },
    };
    const uniforms = { ...shared, ...own };
    const side3 = name === 'skin' ? THREE.FrontSide : THREE.DoubleSide;
    const material = dress(new THREE.MeshStandardMaterial({ color, roughness: order === 10 ? 0.72 : 0.5, transparent: true, depthWrite: false, side: side3 }), uniforms, open, true, painted && name === 'skin' && arms);
    const depth = dress(new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, side: side3 }), uniforms, open, false);
    depth.onBeforeCompile = ((build) => (s) => { build(s); s.fragmentShader = s.fragmentShader.replace(/#include <emissivemap_fragment>[^\n]*\n[^\n]*/, ''); })(depth.onBeforeCompile);
    material.userData.paint = look;
    depth.userData.paint = { cut: look.cut, skip: !!look.lens || look.skip };
    const front = new THREE.Mesh(geometry, depth);
    const mesh = new THREE.Mesh(geometry, material);
    front.renderOrder = order;
    mesh.renderOrder = order + 0.5;
    front.frustumCulled = mesh.frustumCulled = false;
    front.visible = mesh.visible = false;
    // A leg can be mirrored, but the heart never moves to the other side.
    if (fixed.includes(name)) front.scale.x = mesh.scale.x = flip;
    body.add(front, mesh);
    geometry.computeBoundingBox();
    drawn[name] = { front, mesh, own, order, full: look.full === true ? base[name] : look.full || 1, middle: geometry.boundingBox.getCenter(new THREE.Vector3()) };
  }

  const lumps = plugs.map(({ at: p, size, color, rough, seed, order = 3.6, gloss }) => {
    const mesh = new THREE.Mesh(lump(size, rough, seed), new THREE.MeshStandardMaterial({ color, roughness: gloss ? 0.25 : 0.7 }));
    mesh.position.copy(vec(p));
    mesh.renderOrder = order;
    body.add(mesh);
    return mesh;
  });

  // Small beads that travel along a path: air, blood, or acid.
  let beads = null;
  if (path) {
    const curves = path.lines.map((line) => new THREE.CatmullRomCurve3(line.map(vec)));
    const count = path.count || 16;
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(path.size || 2.6, 14, 10), new THREE.MeshStandardMaterial({ color: path.color, roughness: 0.3, emissive: path.color, emissiveIntensity: 0.35, depthTest: !path.through, transparent: true }), count * curves.length);
    mesh.material.userData.paint = { wet: 0.6, fine: true, behind: path.through && window3 };
    mesh.renderOrder = path.through ? 25 : 2;
    mesh.frustumCulled = false;
    body.add(mesh);
    const m = new THREE.Matrix4(); const p = new THREE.Vector3(); const q = new THREE.Quaternion(); const s = new THREE.Vector3();
    beads = (amount, clock) => {
      mesh.visible = amount > 0.02;
      if (!mesh.visible) return;
      curves.forEach((curve, c) => {
        for (let i = 0; i < count; i++) {
          let t = (i / count + clock * (path.speed || 0.12)) % 1;
          if (path.swing) t = 0.5 - 0.5 * Math.cos(2 * Math.PI * (clock * 0.22)) > 0.5 ? t : 1 - t;
          curve.getPoint(t, p);
          const ends = smooth(0, 0.08, t) * (1 - smooth(0.92, 1, t));
          mesh.setMatrixAt(c * count + i, m.compose(p, q, s.setScalar(Math.max(0.001, amount * ends))));
        }
      });
      mesh.instanceMatrix.needsUpdate = true;
    };
  }

  const halo = makeHalo(painted ? MARK : 0xffd166);
  halo.sprite.position.copy(at);
  body.add(halo.sprite);

  let pack = null;
  if (ice && parts.skin) {
    const heat = ice.warm;
    pack = new THREE.Mesh(drape(parts.skin, ice.at || spot, ice.dir, ice.size || 34, 2, ice.thick || 8, heat ? 0 : 3),
      new THREE.MeshPhysicalMaterial({ color: heat ? 0xe0744a : 0x4cb8f5, roughness: heat ? 0.8 : 0.12, clearcoat: heat ? 0 : 1, transparent: true, side: THREE.DoubleSide }));
    pack.renderOrder = 22;
    body.add(pack);
  }
  const cover = wrap && parts.skin ? makeWrap(parts.skin, wrap) : null;
  if (cover) { cover.renderOrder = 21; body.add(cover); }

  /* state: `now` chases `goal` */
  const now = flatten({}, {});
  let goal = { ...now };
  let slow = false;
  let label = null;
  let clock = 0;

  function draw(dt, time) {
    clock = still ? 0.35 : clock + dt;
    chase(now, goal, (k) => (still ? 1 : 1 - Math.exp(-dt * (slow && !/^(alpha|ice|wrap|halo)/.test(k) ? 0.55 : 4))));
    const beat = still ? 0.5 : 0.5 + 0.5 * Math.sin(time / 420);
    const glide = still ? 1 : 1 - Math.exp(-dt * 3.5);
    window3.at.lerp(windowGoal.at, glide);
    window3.r.lerp(windowGoal.r, glide);
    shared.uTime.value = clock;
    shared.uBeat.value = beat;
    for (const [name, { front, mesh, own, order, full }] of Object.entries(drawn)) {
      const a = Math.min(1, (now[`alpha ${name}`] || 0) / full);
      front.visible = mesh.visible = a > 0.01;
      mesh.material.opacity = a;
      // A faint part is drawn later, so it never hides what is behind it.
      const later = a < 0.6 && order < 19 && order ? 4.2 : 0;
      front.renderOrder = order + later;
      mesh.renderOrder = order + later + 0.3;
      own.uHurt.value = name === 'skin' ? now.sore : now[`hurt ${name}`] || 0;
      const band = bands.find((b) => b.name === name);
      band?.pull(own.uHurt.value);
      own.uSwell.value = (name === 'skin' ? now.puff : band ? 0 : now[`swell ${name}`] || 0) - (narrow.includes(name) ? now.narrow : 0);
      own.uWave.value = wavy.includes(name) ? now.wave * 1.6 : 0;
      own.uPale.value = pale.includes(name) ? now.pale : 0;
      own.uCrack.value = crack.some((c) => c.part === name) ? now.crack : 0;
      if (move?.parts.includes(name)) own.uMove.value.copy(vec(move.by)).multiplyScalar(now.move);
    }
    for (const mesh of lumps) { mesh.visible = now.plug > 0.02; mesh.scale.setScalar(Math.max(0.01, now.plug)); }
    beads?.(now.flow, clock);
    if (airway) {
      // Always faces the viewer, in front of the lower lung.
      airway.set(Math.min(1, now.narrow / 1.5), now.zoom);
      airway.group.quaternion.copy(camera.quaternion);
      airway.group.position.set(43, -38, 130).applyQuaternion(camera.quaternion).add(at);
      airway.group.scale.setScalar(Math.max(0.01, now.zoom * 0.84));
    }
    halo.set(now.halo, time, still, 0.075);
    if (pack) { pack.visible = now.ice > 0.01; pack.material.opacity = now.ice * 0.8; }
    if (cover) { cover.visible = now.wrap > 0.01; cover.material.opacity = now.wrap; }
  }

  const tagAt = new THREE.Vector3();
  stage.run(draw, () => {
    if (!limb) onMove?.({ facing: Math.abs(camera.matrixWorld.elements[0]) < 0.6 ? 0 : facing(camera) });
    if (label) onMove?.(stage.toScreen(body, tagAt.copy(label)));
  });
  // A tap counts by how close it passes to the spot, so glass parts do not matter.
  stage.onTap(null, (_, ray) => onTap?.(ray.distanceToPoint(tagAt.copy(at).applyMatrix4(body.matrixWorld)) < tapR));

  return {
    show({ view, slow: gentle, tag, skinFrom, ...look }) {
      const next = flatten(base, { zoom: view === 'close' ? 1 : 0, ...look });
      for (const k of new Set([...Object.keys(now), ...Object.keys(next)])) { now[k] ??= 0; next[k] ??= 0; }
      goal = next;
      if (skinFrom !== undefined && !still) now['alpha skin'] = skinFrom;
      slow = !!gentle;
      label = tag ? (Array.isArray(tag.at) ? vec(tag.at) : drawn[tag.at]?.middle || (crack[0] ? vec(crack[0].at) : at)) : null;
      windowGoal = windowFor(view || 'whole');
      stage.go(view || 'whole');
    },
    dispose: stage.dispose,
  };
}
