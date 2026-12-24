// What every 3D picture shares: light, camera, turning by hand, and telling a
// tap from a drag. Plain three.js, no React. Units are millimetres, +y is up.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const BG = 0x10222f;

export const smooth = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);

// Fades a part out toward its cut upper edge, by its resting shape.
export function fadeTop(material, from, to, extra = {}) {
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

// Glassy: clear where it faces you, solid at the outline.
export const GLASS = `float edge = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.0);
      diffuseColor.a = mix(diffuseColor.a, 1.0, edge * 0.85);`;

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

// Moves each value in `now` toward `goal`. `rate(key)` is the share of the way
// to go this frame. Returns the keys that moved.
export function chase(now, goal, rate) {
  const moved = [];
  for (const k in now) {
    const d = goal[k] - now[k];
    if (!d) continue;
    now[k] = Math.abs(d) < 0.002 ? goal[k] : now[k] + d * rate(k);
    moved.push(k);
  }
  return moved;
}

// `views` says where the camera looks from (dir), at (at), and how much it must
// fit (r). `flip` is -1 when the picture is mirrored.
export async function createStage(host, { model, views, start, still, flip = 1, near = 180 }) {
  // The skin close-up is drawn from scratch and brings no model.
  const gltf = model && await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(await model, '');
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

  const parts = {};
  // gltfpack keeps the part's name one level up.
  gltf?.scene.traverse((o) => { if (o.isMesh) parts[/^mesh_\d+$/.test(o.name) ? o.parent.name : o.name] = plainGeometry(o); });

  const controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enablePan: false, enableDamping: !still, dampingFactor: 0.08, minDistance: near, maxDistance: 1600, rotateSpeed: 0.8 });
  let flight = null;
  controls.addEventListener('start', () => { flight = null; });
  const place = (name) => {
    const { dir, at, r } = views[name] || views[start];
    const target = new THREE.Vector3(at[0] * flip, at[1], at[2]);
    const half = Math.tan((camera.fov * Math.PI) / 360) * Math.min(1, camera.aspect);
    const position = new THREE.Vector3(dir[0] * flip, dir[1], dir[2]).normalize().multiplyScalar(r / half).add(target);
    return { target, position };
  };
  let view = start;
  const go = (name, jump = false) => {
    view = name;
    const to = place(name);
    if (jump || still) {
      controls.target.copy(to.target); camera.position.copy(to.position); flight = null;
    } else {
      flight = { to, t: 0, from: { target: controls.target.clone(), position: camera.position.clone() } };
    }
  };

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

  const point = new THREE.Vector3();
  let frame = 0;

  return {
    parts, scene, camera, controls, go,

    // `before` runs ahead of each picture, `after` once it is drawn.
    run(before, after) {
      let last = performance.now();
      const draw = (time) => {
        frame = requestAnimationFrame(draw);
        const dt = Math.min(0.05, (time - last) / 1000);
        last = time;
        before(dt, time);
        if (flight) {
          flight.t = Math.min(1, flight.t + dt / 1.1);
          const e = smooth(0, 1, flight.t);
          controls.target.lerpVectors(flight.from.target, flight.to.target, e);
          camera.position.lerpVectors(flight.from.position, flight.to.position, e);
          if (flight.t === 1) flight = null;
        }
        controls.update();
        renderer.render(scene, camera);
        after?.();
      };
      frame = requestAnimationFrame(draw);
    },

    // Where a point of `object` lands on screen, from 0 to 1.
    toScreen(object, at) {
      object.localToWorld(point.copy(at)).project(camera);
      return { x: (point.x + 1) / 2, y: (1 - point.y) / 2 };
    },

    // Calls `hit` with the point where a tap, not a drag, lands on `mesh`, and
    // the line of sight. With no mesh, every tap counts.
    onTap(mesh, hit) {
      const ray = new THREE.Raycaster();
      let down = null;
      const onDown = (e) => { down = [e.clientX, e.clientY]; };
      const onUp = (e) => {
        if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return;
        const box = renderer.domElement.getBoundingClientRect();
        ray.setFromCamera(new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), camera);
        const found = mesh ? ray.intersectObject(mesh)[0] : {};
        if (found) hit(found.point?.clone(), ray.ray);
      };
      renderer.domElement.addEventListener('pointerdown', onDown);
      renderer.domElement.addEventListener('pointerup', onUp);
    },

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
