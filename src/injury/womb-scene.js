// The womb, tubes, and ovaries, for a pregnancy that cannot be seen yet.
import * as THREE from 'three';
import { RED, addBody, facing, glass, makeHalo, nudge, vec } from './belly.js';
import { chase, createStage, smooth } from './stage.js';
import shapes from './belly-shapes.json';

const REST = { skin: 0.3, bones: 0.35, sore: 0, lift: 0, early: 0, ending: 0, outside: 0, hurt: 0, bleed: 0 };
// The womb tips forward in the body, so close views stand it up to show its shape.
const PIVOT = new THREE.Vector3(0, -112, 20);
const LIFT = -54 * (Math.PI / 180);
const NEST = new THREE.Vector3(3, -111.5, 25); // high in the hollow of the womb
const TUBE = shapes.tube.right.map(vec); // from the womb outward
const LUMP = TUBE[13]; // the wide part of the tube, where most of these grow
const GOLD = 0xffd56b;
const PALE = new THREE.Color(0xffd9cc);
const BLOOD = new THREE.Color(0xd0101c);

const lifted = (p) => p.clone().sub(PIVOT).applyAxisAngle(new THREE.Vector3(1, 0, 0), LIFT).add(PIVOT).toArray();

// A picture of a tiny pregnancy: a soft bright dot, never a baby.
function makeSeed(mm) {
  return new THREE.Mesh(new THREE.SphereGeometry(mm / 2, 24, 16), new THREE.MeshStandardMaterial({ color: GOLD, emissive: 0xb07a10, roughness: 0.35 }));
}

export async function createWomb(host, { model, still, onMove }) {
  const stage = await createStage(host, {
    model, still, start: 'belly', near: 90,
    views: {
      belly: { dir: [0, 0.04, 1], at: [4, -28, 0], r: 165 },
      womb: { dir: [0, 0.05, 1], at: lifted(new THREE.Vector3(0, -108, 18)), r: 70 },
      tube: { dir: [-0.12, 0.05, 1], at: lifted(new THREE.Vector3(-34, -102, 28)), r: 44 },
    },
  });
  const { parts, scene, camera } = stage;
  const body = addBody(stage);

  const organs = new THREE.Group();
  organs.position.copy(PIVOT);
  const inside = new THREE.Group();
  inside.position.copy(PIVOT).negate();
  organs.add(inside);
  scene.add(organs);

  const womb = new THREE.Mesh(parts.womb, glass(0xd9726c, 0.42));
  const cavity = new THREE.Mesh(parts.cavity, glass(PALE, 0.5));
  const tubes = ['right', 'left'].map((s) => new THREE.Mesh(parts[`tube_${s}`], glass(0xe88f88, 0.62)));
  const ovaries = ['right', 'left'].map((s) => new THREE.Mesh(parts[`ovary_${s}`], new THREE.MeshStandardMaterial({ color: 0xeddcc0, roughness: 0.6 })));
  cavity.renderOrder = 2;
  womb.renderOrder = 3;
  for (const t of tubes) t.renderOrder = 4;
  inside.add(womb, cavity, ...tubes, ...ovaries);

  // The right tube can swell around a pregnancy.
  const tube = parts.tube_right;
  const rest = tube.attributes.rest;
  const normal = tube.attributes.normal.clone();
  const near = new Float32Array(rest.count);
  const v = new THREE.Vector3();
  for (let i = 0; i < rest.count; i++) near[i] = Math.exp(-v.fromBufferAttribute(rest, i).distanceToSquared(LUMP) / (2 * 5.5 ** 2));
  function swell(amount) {
    const p = tube.attributes.position;
    for (let i = 0; i < rest.count; i++) {
      const d = near[i] * amount * 5;
      p.setXYZ(i, rest.getX(i) + normal.getX(i) * d, rest.getY(i) + normal.getY(i) * d, rest.getZ(i) + normal.getZ(i) * d);
    }
    p.needsUpdate = true;
    tube.computeVertexNormals();
  }

  const early = makeSeed(2.4);
  const outside = makeSeed(7);
  const traveler = makeSeed(3);
  outside.position.copy(LUMP);
  const halo = makeHalo(GOLD);
  inside.add(early, outside, traveler, halo.sprite);
  // From the wide part of the tube, into the womb.
  const path = new THREE.CatmullRomCurve3([...TUBE.slice(0, 24).reverse(), new THREE.Vector3(-14, -109.5, 27.5), NEST]);

  const now = { ...REST };
  let goal = { ...REST };
  let clock = 0; // seconds in this picture
  let journey = null; // seconds since the egg set off, or null
  let label = null;
  let stale = true;
  const anchors = { womb: new THREE.Vector3(4, -101, 34), early: NEST, outside: LUMP };
  const down = new THREE.Vector3(0, -122, 6);

  function draw(dt, time) {
    const moved = chase(now, goal, () => nudge(still, dt));
    if (moved.includes('outside')) stale = true;
    if (stale) { swell(now.outside); stale = false; }

    organs.rotation.x = now.lift * LIFT;
    const beat = still ? 0.5 : 0.5 + 0.5 * Math.sin(time / 420);
    // Seen in the whole body, the womb glows so it is easy to find.
    womb.material.emissive.set(0xd9726c).multiplyScalar(0.35 * (1 - now.lift) * (0.6 + 0.4 * beat));
    cavity.material.color.lerpColors(PALE, BLOOD, Math.max(now.bleed * (0.75 + 0.25 * beat), now.ending * 0.35));
    cavity.material.opacity = 0.5 + 0.35 * now.bleed;
    tubes[0].material.emissive.copy(RED).multiplyScalar(now.hurt * (0.3 + 0.4 * beat));

    // A pregnancy that is ending slips down and fades, over and over.
    clock += dt;
    const c = still ? 0.35 : (clock % 6) / 6;
    const slip = now.ending * smooth(0.25, 0.85, c);
    const here = Math.max(now.early, now.ending * (1 - smooth(0.5, 0.88, c)) * smooth(0, 0.06, c));
    early.position.lerpVectors(NEST, down, slip);
    early.visible = here > 0.02;
    early.scale.setScalar(Math.max(0.001, here));
    outside.visible = now.outside > 0.02;
    outside.scale.setScalar(Math.max(0.001, now.outside));

    traveler.visible = journey !== null;
    if (journey !== null) {
      journey += dt;
      const j = still ? 1 : Math.min(1, (journey % 9) / 6.5);
      path.getPointAt(smooth(0, 1, j), traveler.position);
    }
    const spot = journey !== null ? traveler : now.outside > now.early ? outside : early;
    halo.sprite.position.copy(spot.position);
    halo.set(journey !== null ? 1 : Math.max(here, now.outside), time, still, now.outside > 0.5 ? 0.085 : 0.05);
    body.set(now);
  }

  stage.run(draw, () => {
    onMove?.({ facing: facing(camera), ...(label && stage.toScreen(inside, anchors[label])) });
  });

  return {
    // Moves the model to a new picture. See `look` in pregnancy-words.js.
    show({ view, skinFrom, tag, journey: goes, ...look }) {
      goal = { ...REST, ...look };
      if (skinFrom !== undefined && !still) now.skin = skinFrom;
      label = tag?.at || null;
      journey = goes ? 0 : null;
      clock = 0;
      stage.go(view);
    },
    dispose: stage.dispose,
  };
}
