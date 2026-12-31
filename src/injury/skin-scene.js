// A block of skin, cut open so its layers show. Used for rashes, an abscess,
// and a stitched cut. Drawn from scratch, with no model file. Plain three.js.
import * as THREE from 'three';
import { makeHalo, vec } from './belly.js';
import { MARK } from './paint.js';
import { chase, createStage } from './stage.js';

const HALF = [50, 23, 30]; // half the block: wide, tall, deep. The skin's surface is y = 0.
const MANY = 24;
const POCKET = [0, -15, 30]; // the abscess, cut in half by the front face

const VIEWS = {
  whole: { dir: [0.35, 0.6, 1], at: [0, -17, 0], r: 66 },
  close: { dir: [0.2, 0.55, 1], at: [0, -8, 14], r: 42 },
  top: { dir: [0.15, 1, 0.55], at: [0, -4, 0], r: 58 },
};
// Bumps on the surface: [x, z, width, height]. Set once per kind of problem.
const spread = (n, wide, tall, gap) => {
  const out = [];
  for (let i = 0; out.length < n && i < 400; i++) {
    const x = ((i * 0.754877 + 0.31) % 1) * 84 - 42;
    const z = ((i * 0.569841 + 0.17) % 1) * 56 - 26;
    const w = wide * (0.7 + ((i * 0.381966) % 1) * 0.7);
    if (out.every(([a, b, r]) => Math.hypot(a - x, b - z) > (r + w) * gap)) out.push([x, z, w, tall]);
  }
  return out;
};
const KINDS = {
  hives: { bumps: spread(9, 8, 2.6, 1.05), power: 6 },
  rash: { bumps: spread(MANY, 2.6, 1.3, 1.3), power: 3 },
  abscess: { bumps: [[0, 26, 19, 9]], power: 2 },
  cut: { bumps: [[0, 0, 12, 1.4]], power: 4 },
};
const REST = { bumps: 0, sore: 0, pus: 0, drain: 0, packing: 0, open: 0, closed: 0, cover: 0, halo: 0, streak: 0 };

export async function createSkin(host, { picture, still, style, onTap, onMove }) {
  const { kind, closeWith = 'stitches' } = picture;
  const { bumps, power } = KINDS[kind];
  const spot = vec(picture.spot);
  const stage = await createStage(host, { model: null, views: VIEWS, start: 'whole', still, near: 70, style });
  const { scene, painted } = stage;
  const u = {
    uBumps: { value: Array.from({ length: MANY }, (_, i) => new THREE.Vector4(...(bumps[i] || [0, 0, 1, 0]))) },
    uRise: { value: 0 }, uSore: { value: 0 }, uPus: { value: 0 }, uDrain: { value: 0 }, uOpen: { value: 0 }, uStreak: { value: 0 }, uBeat: { value: 0.5 }, uLine: { value: kind === 'cut' ? 1 : 0 },
  };

  /* the block */
  const g = new THREE.BoxGeometry(HALF[0] * 2, HALF[1] * 2, HALF[2] * 2, 110, 24, 70);
  g.translate(0, -HALF[1], 0);
  const material = new THREE.MeshStandardMaterial({ roughness: 0.62 });
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    const head = `#include <common>
      uniform vec4 uBumps[${MANY}]; uniform float uRise, uSore, uPus, uDrain, uOpen, uStreak, uBeat, uLine;
      varying vec3 vP; varying float vHill;
      float hill(vec2 p) {
        float h = 0.0;
        for (int i = 0; i < ${MANY}; i++) {
          vec4 b = uBumps[i];
          if (b.w > 0.0) h = max(h, b.w * exp(-pow(distance(p, b.xy) / b.z, ${power.toFixed(1)})));
        }
        return h * uRise;
      }`;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', head)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        if (normal.y > 0.5) {
          float a = hill(position.xz);
          objectNormal = normalize(vec3(a - hill(position.xz + vec2(0.5, 0.0)), 0.5, a - hill(position.xz + vec2(0.0, 0.5))));
        }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vP = position; vHill = hill(position.xz);
        transformed.y += vHill * exp(position.y / 14.0);`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', head)
      .replace('#include <color_fragment>', `
        float x = vP.x - 1.2 * sin(vP.z * 0.22);
        if (uLine > 0.5 && vP.y > -22.0 && abs(x) < uOpen * 7.0 * (1.0 + vP.y / 22.0)) discard;
        float wave = 0.7 * sin(vP.x * 0.35) + 0.5 * sin(vP.z * 0.4 + vP.x * 0.2);
        // Fat: soft yellow lobes.
        vec2 c = vec2(vP.x + vP.z, vP.y) / 6.5; c.x += 0.5 * mod(floor(c.y), 2.0);
        float lobe = length(fract(c) - 0.5);
        vec3 fat = mix(vec3(0.96, 0.80, 0.42), vec3(0.80, 0.58, 0.24), smoothstep(0.34, 0.55, lobe));
        vec3 deep = mix(vec3(0.91, 0.64, 0.56), vec3(0.85, 0.53, 0.47), 0.5 + 0.5 * sin(vP.x * 1.7 + vP.y * 2.3 + vP.z));
        vec3 tone = mix(fat, deep, smoothstep(-16.5, -15.5, vP.y + wave));
        tone = mix(tone, vec3(0.80, 0.55, 0.41), smoothstep(-3.4, -2.8, vP.y + wave * 0.3));
        tone = mix(tone, vec3(0.85, 0.63, 0.49), smoothstep(-0.6, -0.3, vP.y));
        vec3 red = vec3(0.86, 0.10, 0.08);
        ${kind === 'hives' || kind === 'rash'
    ? 'tone = mix(tone, red, clamp(uSore * (smoothstep(0.15, 0.8, vHill / max(uRise, 0.01)) * 0.62 + 0.12) * smoothstep(-18.0, -4.0, vP.y), 0.0, 1.0));'
    : `float far = length((vP - vec3(${kind === 'abscess' ? '0.0, -6.0, 26.0' : 'vP.x - x, -4.0, vP.z'})) / vec3(1.0, 1.3, 1.0));
        tone = mix(tone, red, uSore * 0.72 * exp(-far * far / ${kind === 'abscess' ? '900.0' : '130.0'}));`}
        // A red line that runs away from the spot.
        tone = mix(tone, red, uStreak * 0.8 * step(-0.5, vP.y) * smoothstep(3.0, 1.0, abs(vP.x + 4.0 * sin(vP.z * 0.12))) * step(vP.z, 24.0));
        if (uPus > 0.01) {
          float size = 1.0 - 0.38 * uDrain;
          float e = length((vP - vec3(${POCKET.map((n) => n.toFixed(1)).join(', ')})) / (vec3(19.0, 11.0, 17.0) * size * uPus));
          vec3 pus = mix(vec3(0.97, 0.93, 0.66), vec3(0.62, 0.16, 0.14), uDrain);
          tone = mix(tone, vec3(0.70, 0.10, 0.09), 1.0 - smoothstep(1.12, 1.24, e));
          tone = mix(tone, pus, 1.0 - smoothstep(0.96, 1.02, e));
          if (vP.y > -14.0 && vP.z > 27.0) tone = mix(tone, vec3(0.45, 0.06, 0.06), uDrain * (1.0 - smoothstep(2.4, 3.2, abs(vP.x))));
        }
        if (uLine > 0.5 && uOpen < 0.35 && vP.y > -22.0) tone = mix(tone, vec3(0.62, 0.10, 0.09), (1.0 - smoothstep(0.35, 1.1, abs(x))) * 0.9);
        diffuseColor.rgb = tone;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.5, 0.03, 0.02) * uSore * uBeat * 0.16 * step(-3.0, vP.y);');
  };
  material.userData.paint = { wet: 0.2, pores: 0.08, block: true };
  const block = new THREE.Mesh(g, material);
  block.frustumCulled = false;
  scene.add(block);

  /* blood vessels in the cut face */
  const pipe = (points, r, color) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(vec)), 60, r, 10), new THREE.MeshStandardMaterial({ color, roughness: 0.4 }));
  const vessels = new THREE.Group();
  if (kind !== 'abscess') {
    vessels.add(
      pipe([[-50, -20, 30], [-30, -18.5, 30.4], [-10, -20.5, 30.4], [12, -18.5, 30.4], [32, -20, 30.4], [50, -19, 30]], 1.5, 0xc8372d),
      pipe([[-50, -24, 30], [-26, -23, 30.4], [0, -24.5, 30.4], [26, -23, 30.4], [50, -24, 30]], 1.6, 0x4f7fc4),
      ...[-34, -14, 24, 40].map((x, i) => pipe([[x, -19, 30.3], [x + 3, -13, 30.6], [x + (i % 2 ? 6 : -3), -7.5, 30.6], [x + 5, -5.5, 30.4]], 0.9, 0xc8372d)),
    );
    if (kind === 'cut') vessels.children.slice(0, 2).forEach((m) => { m.position.y = -6; });
  }
  scene.add(vessels);

  /* a cut, and what closes it */
  const wound = new THREE.Group();
  const walls = new THREE.BufferGeometry();
  {
    const pos = []; const index = [];
    for (let i = 0; i <= 60; i++) {
      const z = -30 + i; const w = 1.2 * Math.sin(z * 0.22);
      pos.push(w - 7, 0, z, w, -22, z, w + 7, 0, z);
      if (i < 60) { const a = i * 3; index.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4); }
    }
    walls.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    walls.setIndex(index);
    walls.computeVertexNormals();
  }
  const inside = new THREE.Mesh(walls, new THREE.MeshStandardMaterial({ color: 0xa3231d, roughness: 0.35, side: THREE.DoubleSide }));
  inside.frustumCulled = false;
  const closers = new THREE.Group();
  if (closeWith === 'glue') {
    const strip = new THREE.Mesh(new THREE.CapsuleGeometry(5, 48, 6, 16), new THREE.MeshPhysicalMaterial({ color: 0xbfe3ff, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.45 }));
    strip.rotation.x = Math.PI / 2;
    strip.scale.z = 0.22; strip.position.y = 0.6;
    closers.add(strip);
  } else {
    const metal = closeWith === 'staples';
    const look = new THREE.MeshStandardMaterial(metal ? { color: 0xc9d2d9, metalness: 0.75, roughness: 0.3 } : { color: 0x1f4fa8, roughness: 0.6 });
    for (let i = 0; i < 5; i++) {
      const z = -24 + i * 12;
      const loop = new THREE.Mesh(new THREE.TorusGeometry(6.5, metal ? 0.75 : 0.6, 8, 40), look);
      loop.position.set(1.2 * Math.sin(z * 0.22), -1.4, z);
      loop.scale.y = metal ? 0.42 : 0.55;
      closers.add(loop);
      if (!metal) {
        const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.9, 0.4, 30, 6), look);
        knot.position.set(loop.position.x + 3.4, 1.9, z);
        closers.add(knot);
      }
    }
  }
  if (kind === 'cut') wound.add(inside, closers);
  scene.add(wound);

  /* gauze left in a drained pocket, and a bandage */
  const strip = pipe([[1, 3, 30.5], [0, -4, 31], [-1, -9, 31], [-7, -13, 31.2], [2, -14.5, 31.6], [8, -13, 31.2], [2, -18, 31.4], [-6, -18, 31.2]], 1.3, 0xfaf7ee);
  strip.visible = false;
  const bandage = new THREE.Mesh(new THREE.BoxGeometry(46, 1.6, 44, 1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xf6efe0, roughness: 0.95, transparent: true }));
  bandage.position.set(0, 3.4, 3);
  scene.add(strip, bandage);

  const halo = makeHalo(painted ? MARK : 0xffd166);
  halo.sprite.position.copy(spot);
  scene.add(halo.sprite);

  const now = { ...REST };
  let goal = { ...REST };
  let slow = false;
  let label = null;
  function draw(dt, time) {
    chase(now, goal, (k) => (still ? 1 : 1 - Math.exp(-dt * (slow && k !== 'cover' && k !== 'halo' ? 0.6 : 3.5))));
    const beat = still ? 0.5 : 0.5 + 0.5 * Math.sin(time / 420);
    u.uRise.value = now.bumps * (1 + 0.05 * beat); u.uSore.value = now.sore; u.uPus.value = now.pus; u.uDrain.value = now.drain; u.uOpen.value = now.open; u.uStreak.value = now.streak; u.uBeat.value = beat;
    inside.scale.x = Math.max(0.001, now.open);
    inside.visible = now.open > 0.02;
    closers.visible = now.closed > 0.02;
    closers.position.y = (1 - now.closed) * 26;
    if (kind !== 'cut') vessels.children.slice(2).forEach((m) => { m.scale.z = 1 + now.bumps * 0.8; m.position.z = -30.4 * now.bumps * 0.8; });
    strip.visible = now.packing > 0.02;
    strip.scale.y = Math.max(0.01, now.packing);
    bandage.visible = now.cover > 0.01;
    bandage.material.opacity = now.cover;
    bandage.position.y = 3.4 + (1 - now.cover) * 22;
    halo.set(now.halo, time, still, 0.075);
  }
  const point = new THREE.Vector3();
  stage.run(draw, () => {
    onMove?.({ facing: 0 });
    if (label) onMove?.(stage.toScreen(block, point.copy(label)));
  });
  stage.onTap(null, (_, ray) => onTap?.(ray.distanceToPoint(spot) < (picture.tapR || 14)));

  return {
    show({ view, slow: gentle, tag, ...look }) {
      goal = { ...REST, ...look };
      slow = !!gentle;
      label = tag ? (Array.isArray(tag.at) ? vec(tag.at) : spot) : null;
      stage.go(view || 'whole');
    },
    dispose: stage.dispose,
  };
}
