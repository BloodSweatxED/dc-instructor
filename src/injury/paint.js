// The painted style: the same 3D scene, finished like a plate in an anatomy
// book. Each part is shaded in warm paint, then the whole picture gets brush
// marks and ink lines. Plain three.js, no React.
//
// A scene says how a part should look in `material.userData.paint`:
//   wet, vessel, pores, grain  0 to 1: shine, small vessels, specks, fibres
//   fibre, axis                how fine the fibres are, and which way they run
//   fine                       thin part: no brush marks, or it would vanish
//   cut { n, d, color }        sliced by a plane, with a flat painted face
//   lens { at, r, base }       skin: a window that opens as the skin fades. `at`
//                              and `r` are vectors, so a scene can move it.
//                              `reach` is how far past `at` it cuts, in mm
//   behind { at, r }           only seen through that window
//   calm                       ink around the outside only
//   block                      flat sides: do not darken where it turns away
//   flat                       plain color, with no light or shade
//   skip                       not drawn at all in this style
import * as THREE from 'three';

export const PAPER = 0xf6efe0;
export const MARK = 0xb3202c; // rings and marks drawn on paper

const NOISE = `
  uniform highp sampler3D ptNoise;
  float ptN(vec3 p) { return texture(ptNoise, p / 32.0).r; }
  float ptF(vec3 p) { return 0.56 * ptN(p) + 0.29 * ptN(p * 2.03 + 7.1) + 0.15 * ptN(p * 4.1 + 3.7); }`;

const HEAD = `
  varying vec3 vPt;
  uniform int ptPass;
  uniform float ptReach, ptCalm, ptRound, ptId, ptWet, ptGrain, ptFibre, ptVessel, ptPores, ptFlat, ptHasCut, ptHasLens, ptLensBase, ptMid, ptUnit;
  uniform vec3 ptA, ptB, ptC, ptCutColor, ptLensAt;
  uniform vec4 ptCut;
  uniform vec2 ptLens;
  ${NOISE}`;

const START = `#include <clipping_planes_fragment>
  if (ptHasCut > 0.5 && dot(vPt, ptCut.xyz) > ptCut.w) discard;`;

// The window in the skin always faces the viewer, so it works from any side.
const WINDOW = `
  float ptRim = 0.0;
  if (ptHasLens > 1.5) {
    vec2 s = (-vViewPosition.xy * (-ptLensAt.z / vViewPosition.z) - ptLensAt.xy) / ptLens;
    if (length(s) > 0.94) discard;
  } else if (ptHasLens > 0.5) {
    float open = 1.0 - smoothstep(ptLensBase, 0.98, opacity);
    vec2 s = (-vViewPosition.xy * (-ptLensAt.z / vViewPosition.z) - ptLensAt.xy) / ptLens;
    float near = step(vViewPosition.z, -ptLensAt.z + ptReach) * step(0.03, open);
    float k = min(ptLens.x, ptLens.y);
    float d = length(s) + (ptN(vPt * 2.6 / k) - 0.5) * 0.2 + (ptN(vPt * 9.0 / k + 5.0) - 0.5) * 0.06 - open;
    if (near > 0.5 && d < 0.0) discard;
    ptRim = near * (1.0 - smoothstep(0.0, 0.075, d));
  }`;

const PAINT = `
  {
    vec3 N = normalize(normal);
    vec3 V = normalize(vViewPosition);
    float facing = clamp(dot(N, V), 0.0, 1.0);
    float cutFace = ptHasCut * float(!gl_FrontFacing);
    float ends = diffuseColor.a / max(opacity, 0.001);
    float solid = smoothstep(0.5, 0.68, opacity);
    float alpha = ptHasLens == 1.0 ? smoothstep(0.0, 0.16, opacity) * ends
      : mix(mix(opacity, 1.0, pow(1.0 - facing, 2.2) * 0.7) * smoothstep(0.1, 0.2, opacity), 1.0, solid) * ends;
    if (ptPass == 1) {
      if (ends < 0.5) discard;
      gl_FragColor = vec4(cutFace + ptCalm > 0.5 ? vec3(0.0) : vec3(N.xy, (length(vViewPosition) - ptMid) / ptUnit), ptId + 0.4 * cutFace * (1.0 - ptCalm));
    } else {
      vec3 base = pow(max(diffuseColor.rgb, 0.0), vec3(0.4545));
      if (ptHasLens == 1.0 && !gl_FrontFacing) base = vec3(0.86, 0.65, 0.56); // the far wall, seen through the window
      // Sick tissue is deep red, patchy, and full of small vessels.
      vec3 glow = totalEmissiveRadiance;
      float sore = smoothstep(0.0, 0.22, glow.r - 1.6 * max(glow.g, glow.b));
      if (sore > 0.0) base = mix(base, vec3(0.83, 0.25, 0.20) * (0.80 + 0.44 * ptF(vPt * 0.16)), sore * 0.72);
      if (ptVessel + sore > 0.0) {
        float warp = ptF(vPt * 0.09) * 3.0;
        float v1 = 1.0 - abs(2.0 * ptN(vPt * 0.13 + warp) - 1.0);
        float v2 = 1.0 - abs(2.0 * ptN(vPt * 0.31 + warp * 1.7 + 5.0) - 1.0);
        base = mix(base, vec3(0.62, 0.07, 0.09), clamp((pow(v1, 18.0) * 0.9 + pow(v2, 16.0) * 0.6) * (ptVessel + sore * 0.6), 0.0, 0.8));
      }
      if (ptGrain > 0.0) {
        vec3 g = vec3(dot(vPt, ptB), dot(vPt, ptC), dot(vPt, ptA) * 0.035) * ptFibre;
        base *= mix(1.0, 0.66 + 0.68 * ptF(g), ptGrain);
        base = mix(base, vec3(1.0, 0.96, 0.90), ptGrain * smoothstep(0.58, 0.78, ptF(g * 2.6 + 9.0)) * 0.42);
      }
      if (ptPores > 0.0) base *= 1.0 - ptPores * smoothstep(0.58, 0.8, ptF(vPt * 0.55)) * 0.3;

      vec3 L = normalize(vec3(-0.5, 0.62, 0.62));
      float stroke = ptF(vec3(dot(vPt, vec3(0.14, 0.31, 0.04)), dot(vPt, vec3(-0.28, 0.1, 0.29)), dot(vPt, vec3(0.07, -0.14, 0.28)))) - 0.5;
      float lit = dot(N, L) * 0.62 + 0.38 + stroke * 0.34;
      vec3 shade = base * mix(vec3(0.50, 0.33, 0.36), vec3(0.60, 0.50, 0.46), smoothstep(0.6, 0.95, base.b / max(base.r, 0.01)));
      vec3 c = mix(shade, base, smoothstep(0.02, 0.58, lit));
      float pale = smoothstep(0.3, 0.75, dot(base, vec3(0.3, 0.55, 0.15)));
      c = mix(c, mix(base, vec3(1.0, 0.975, 0.92), 0.1 + 0.5 * pale), smoothstep(0.66, 1.02, lit));
      c += vec3(0.10, 0.13, 0.20) * pow(1.0 - facing, 2.0) * (1.0 - smoothstep(0.1, 0.6, lit));
      float shine = max(dot(N, normalize(L + V)), 0.0);
      c = mix(c, vec3(1.0, 0.985, 0.96), clamp((smoothstep(0.35, 0.8, pow(shine, 70.0) + stroke * 0.35) + 0.25 * pow(shine, 14.0)) * ptWet, 0.0, 0.92));
      // Darker where a rounded part turns away.
      c = mix(c, base * 0.34, smoothstep(0.70, 0.98, 1.0 - facing) * 0.6 * ptRound);
      if (cutFace > 0.5) c = mix(ptCutColor * (0.90 + 0.22 * ptF(vPt * vec3(0.5, 0.5, 0.1))), vec3(0.83, 0.25, 0.20), sore * 0.5);
      // The cut edge of the skin: a thin pink line, then yellow fat.
      c = mix(c, mix(vec3(0.86, 0.45, 0.40), vec3(0.97, 0.86, 0.66), smoothstep(0.25, 0.7, ptRim)), 0.9 * step(0.12, ptRim));
      gl_FragColor = vec4(mix(c, base, ptFlat), alpha);
    }
  }`;

const FINISH = `
  varying vec2 vUv;
  uniform sampler2D tColor, tGuide;
  uniform vec2 uPx;
  uniform float uScale;
  uniform vec3 uPaper;
  ${NOISE}
  vec4 look(vec2 at) { vec4 t = texture2D(tColor, at); return vec4(t.rgb + uPaper * (1.0 - t.a), t.a); }
  void main() {
    vec2 p = vUv / uPx / uScale;
    vec2 wobble = (vec2(ptN(vec3(p * 0.018, 1.5)), ptN(vec3(p * 0.018, 8.5))) - 0.5) * 2.0 * uPx * uScale;
    vec4 first = look(vUv);
    vec3 plain = first.rgb;
    float paper = 1.0 + (ptF(vec3(p * 0.7, 2.5)) - 0.5) * 0.09 + (ptF(vec3(p * 0.006, 6.5)) - 0.5) * 0.05;
    float cover = first.a;
    for (int i = 0; i < 4; i++) cover = max(cover, look(vUv + vec2(i % 2, i / 2) * 6.4 * uScale * uPx - 3.2 * uScale * uPx).a);
    if (cover == 0.0) { gl_FragColor = vec4(uPaper * paper, 1.0); return; } // empty page
    vec4 here = texture2D(tGuide, vUv + wobble);
    float fine = step(512.0, here.a);
    // Brush marks: take the calmest patch of color next to each point.
    vec3 brushed = plain;
    float least = 1e9;
    cover = first.a;
    vec3 sums[12], squares[12];
    for (int i = 0; i < 12; i++) {
      vec2 way = vec2(cos(float(i) * 0.5236), sin(float(i) * 0.5236)) * uScale * uPx;
      vec4 s = look(vUv + way * 1.5), t = look(vUv + way * 3.2);
      sums[i] = s.rgb + t.rgb; squares[i] = s.rgb * s.rgb + t.rgb * t.rgb;
      cover = max(cover, max(s.a, t.a));
    }
    for (int k = 0; k < 12; k++) {
      int next = (k + 1) % 12;
      vec3 sum = (sums[k] + sums[next]) / 4.0;
      vec3 v = abs((squares[k] + squares[next]) / 4.0 - sum * sum);
      float rough = v.r + v.g + v.b;
      if (rough < least) { least = rough; brushed = sum; }
    }
    vec3 c = mix(plain, brushed, 0.8 * (1.0 - fine));
    // Ink: where the part, the depth, or the surface direction jumps.
    float wide = (0.55 + 0.75 * ptN(vec3(p * 0.012, 3.5))) * uScale * (1.0 - 0.45 * fine);
    // On a surface seen nearly edge-on, depth changes fast without any edge.
    float lean = max(0.2, sqrt(max(0.0, 1.0 - dot(here.rg, here.rg))));
    float line = 0.0;
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.7854;
      vec4 g = texture2D(tGuide, vUv + wobble + vec2(cos(a), sin(a)) * wide * uPx);
      line = max(line, step(0.25, abs(g.a - here.a)));
      line = max(line, smoothstep(0.05, 0.14, abs(g.b - here.b) * lean));
      line = max(line, 0.5 * smoothstep(0.75, 1.35, distance(g.rg, here.rg)));
    }
    // Thin parts get a light line, and an end that fades out gets none.
    line *= (0.6 + 0.5 * ptN(vec3(p * 0.03, 5.5))) * (1.0 - 0.5 * fine) * smoothstep(0.75, 1.0, cover);
    c = mix(c, c * vec3(0.30, 0.20, 0.18), clamp(line * 0.9, 0.0, 0.92));
    gl_FragColor = vec4(c * paper, 1.0);
  }`;

function noiseBlock() {
  // Always the same numbers, so a picture looks the same each time.
  let seed = 7;
  const data = new Uint8Array(32 ** 3).map(() => { seed = (seed * 48271) % 2147483647; return seed % 256; });
  const t = new THREE.Data3DTexture(data, 32, 32, 32);
  Object.assign(t, { format: THREE.RedFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping, unpackAlignment: 1, needsUpdate: true });
  return t;
}

// The long direction of a part, so its fibres run the right way.
function longWay(geometry) {
  const p = geometry.attributes.position;
  const v = new THREE.Vector3(); const mid = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) mid.add(v.fromBufferAttribute(p, i));
  mid.divideScalar(p.count);
  const m = new Float64Array(6);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).sub(mid);
    m[0] += v.x * v.x; m[1] += v.x * v.y; m[2] += v.x * v.z; m[3] += v.y * v.y; m[4] += v.y * v.z; m[5] += v.z * v.z;
  }
  const spread = new THREE.Matrix3().set(m[0], m[1], m[2], m[1], m[3], m[4], m[2], m[4], m[5]);
  const way = new THREE.Vector3(0.3, 0.8, 0.5);
  for (let k = 0; k < 40; k++) way.applyMatrix3(spread).normalize();
  return way;
}

const color3 = (c) => new THREE.Vector3((c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255);

export const canPaint = (renderer) => renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');

export function createPainter(renderer) {
  const shared = { ptNoise: { value: noiseBlock() }, ptPass: { value: 0 }, ptMid: { value: 500 }, ptUnit: { value: 60 } };
  const color = new THREE.WebGLRenderTarget(4, 4, { samples: 4 });
  const guide = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const finish = new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: FINISH, depthTest: false, depthWrite: false,
    uniforms: { ptNoise: shared.ptNoise, tColor: { value: color.texture }, tGuide: { value: guide.texture }, uPx: { value: new THREE.Vector2() }, uScale: { value: 1 }, uPaper: { value: color3(PAPER) } },
  });
  const page = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), finish);
  page.frustumCulled = false;
  const eye = new THREE.Camera();
  const none = new THREE.Color(0, 0, 0);

  const solids = []; // meshes that get ink lines
  const others = []; // rings, beads that glow, and hidden helpers
  const lenses = [];
  const done = new Set();
  let count = 1;

  function patch(material, mesh) {
    const look = material.userData.paint || {};
    const { cut, lens, behind } = look;
    const glass = lens || behind;
    const real = material.isMeshStandardMaterial;
    const way = look.axis ? new THREE.Vector3(...look.axis).normalize() : look.grain ? longWay(mesh.geometry) : new THREE.Vector3(0, 1, 0);
    const side = new THREE.Vector3(Math.abs(way.x) > 0.8 ? 0 : 1, Math.abs(way.x) > 0.8 ? 1 : 0, 0).cross(way).normalize();
    const uniforms = {
      ...shared,
      ptId: { value: (look.fine ? 512 : 0) + (look.id ?? count++) },
      ptWet: { value: look.wet ?? 0.3 }, ptGrain: { value: look.grain ?? 0 }, ptFibre: { value: look.fibre ?? 0.9 }, ptVessel: { value: look.vessel ?? 0 }, ptPores: { value: look.pores ?? 0 }, ptFlat: { value: look.flat ? 1 : 0 },
      ptA: { value: way }, ptB: { value: side }, ptC: { value: way.clone().cross(side) },
      ptHasCut: { value: cut ? 1 : 0 }, ptCut: { value: new THREE.Vector4(...(cut?.n || [0, 0, 1]), cut?.d ?? 0) }, ptCutColor: { value: color3(cut?.color ?? 0xeaa79c) },
      ptReach: { value: lens?.reach ?? 4 }, ptCalm: { value: look.calm ? 1 : 0 }, ptRound: { value: look.block ? 0 : 1 },
      ptHasLens: { value: lens ? 1 : behind ? 2 : 0 }, ptLensBase: { value: lens?.base ?? 0.3 }, ptLens: { value: glass?.r || new THREE.Vector2(1, 1) }, ptLensAt: { value: new THREE.Vector3() },
    };
    if (glass) lenses.push({ mesh, at: glass.at, to: uniforms.ptLensAt.value });
    if (cut || lens) material.side = THREE.DoubleSide;
    material.forceSinglePass = true; // two passes would hide which side faces us
    material.defines = { ...material.defines, PAINTED: '' };
    const before = material.onBeforeCompile;
    const key = material.customProgramCacheKey();
    material.customProgramCacheKey = () => `${key}|painted`;
    material.onBeforeCompile = (s, r) => {
      before.call(material, s, r);
      if (!real && material.colorWrite) {
        // Rings and marks: only bring their color to the screen's color space.
        s.fragmentShader = s.fragmentShader.replace('#include <colorspace_fragment>', 'gl_FragColor.rgb = pow(max(gl_FragColor.rgb, 0.0), vec3(0.4545));');
        return;
      }
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPt;').replace('#include <begin_vertex>', 'vPt = position;\n#include <begin_vertex>');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\n${HEAD}`)
        .replace('#include <clipping_planes_fragment>', START + (real ? WINDOW : ''))
        .replace('#include <dithering_fragment>', real ? PAINT : '');
    };
  }

  return {
    // Call once, when the scene is complete and before it is first drawn.
    dress(scene) {
      scene.traverse((o) => {
        if (!o.material) return;
        const { material } = o;
        const look = material.userData.paint || {};
        if (look.skip) { o.layers.set(1); return; }
        if (!done.has(material)) { patch(material, o); done.add(material); }
        (material.isMeshStandardMaterial && !look.quiet ? solids : others).push(o);
      });
    },

    // `focus` is how far away the middle of the picture is.
    render(scene, camera, focus) {
      scene.updateMatrixWorld();
      camera.updateMatrixWorld();
      shared.ptMid.value = focus;
      shared.ptUnit.value = focus * 0.1;
      for (const { mesh, at, to } of lenses) to.copy(at).applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse);

      const kept = [];
      const change = (o, k, v) => { kept.push([o, k, o[k]]); o[k] = v; };
      for (const { material } of solids) if (material.userData.paint?.lens || material.opacity > 0.5) change(material, 'depthWrite', true);

      shared.ptPass.value = 0;
      renderer.setRenderTarget(color);
      renderer.setClearColor(none, 0);
      renderer.render(scene, camera);

      shared.ptPass.value = 1;
      for (const o of others) change(o, 'visible', false);
      for (const o of solids) {
        if (o.material.opacity < 0.5 && !o.material.userData.paint?.lens) { change(o, 'visible', false); continue; }
        change(o.material, 'blending', THREE.NoBlending);
        change(o.material, 'depthWrite', true);
      }
      renderer.setRenderTarget(guide);
      renderer.render(scene, camera);
      for (const [o, k, v] of kept.reverse()) o[k] = v;

      renderer.setRenderTarget(null);
      renderer.render(page, eye);
    },

    resize() {
      const size = renderer.getDrawingBufferSize(new THREE.Vector2());
      color.setSize(size.x, size.y);
      guide.setSize(size.x, size.y);
      finish.uniforms.uPx.value.set(1 / size.x, 1 / size.y);
      finish.uniforms.uScale.value = renderer.getPixelRatio();
    },

    dispose() {
      color.dispose(); guide.dispose(); finish.dispose(); page.geometry.dispose(); shared.ptNoise.value.dispose();
    },
  };
}
