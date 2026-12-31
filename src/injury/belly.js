// The body around the kidneys and the womb: bones and skin, both see-through.
// +x is the patient's left, +y is up, +z is the front. Units are millimetres.
import * as THREE from 'three';
import { BONE, LOOKS } from './paint-looks.js';
import { GLASS, fadeTop } from './stage.js';

export const RED = new THREE.Color(0xf0281c);
export const vec = (p) => new THREE.Vector3(...p);
export const nudge = (still, dt, speed = 4) => (still ? 1 : 1 - Math.exp(-dt * speed));

// See-through material that keeps a clear outline. With `paint`, a look from
// paint.js, it is solid paint instead.
export function glass(color, opacity, paint) {
  const material = fadeTop(new THREE.MeshStandardMaterial({ color: paint?.color ?? color, opacity: paint ? 1 : opacity, roughness: 0.45, depthWrite: false }), 900, 901, { alpha: GLASS });
  material.userData.paint = paint;
  return material;
}

// Draw order: organs first, then bones over them, then skin over everything.
// Painted, the bones are solid, and so is the skin, with a window cut in it.
export function addBody({ parts, scene, painted }) {
  // The cut edges at the waist and thighs fade out.
  const ends = (low, high) => `diffuseColor.a *= smoothstep(${low.toFixed(1)}, ${high.toFixed(1)}, vRest.y);`;
  const glow = { uSore: { value: 0 } };
  const add = (geometry, order, material, depth, look) => {
    if (painted) { material.userData.paint = look; material.color.set(look.color); depth.userData.paint = { skip: !!look.lens }; }
    const front = new THREE.Mesh(geometry, depth);
    const mesh = new THREE.Mesh(geometry, material);
    front.renderOrder = order;
    mesh.renderOrder = order + 0.5;
    scene.add(front, mesh);
    return { material, mesh, set(opacity) { front.visible = mesh.visible = opacity > 0.01; material.opacity = opacity; } };
  };
  const depth = () => new THREE.MeshBasicMaterial({ colorWrite: false });
  const bones = add(parts.bones,
    10,
    fadeTop(new THREE.MeshStandardMaterial({ color: 0xdcc59b, roughness: 0.72 }), 150, 215),
    fadeTop(depth(), 150, 215), BONE);
  const opening = { at: new THREE.Vector3(2, -22, 15), r: new THREE.Vector2(112, 196), base: 0.3 };
  const skin = add(parts.skin,
    painted ? -1 : 20,
    fadeTop(new THREE.MeshStandardMaterial({ color: 0xd9a27e, roughness: 0.62 }), 110, 165, {
      uniforms: glow,
      head: 'uniform float uSore;',
      color: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.83, 0.07, 0.06), 0.8 * uSore * exp(-dot(vRest.xy - vec2(4.0, -95.0), vRest.xy - vec2(4.0, -95.0)) / 4200.0) * smoothstep(20.0, 60.0, vRest.z));',
      alpha: `${GLASS}\n${ends(-175, -120)}`,
    }),
    fadeTop(depth(), 110, 165), { ...LOOKS.skin, lens: opening });
  return {
    opening,
    skin: skin.mesh,
    set(now) {
      // With the skin gone, nothing is left to hide what is outside the window.
      opening.r.set(112, 196).multiplyScalar(1 + (now.full || 0) + 9 * (1 - THREE.MathUtils.smoothstep(now.skin, 0, 0.12)));
      bones.set(painted ? Math.min(1, now.bones / 0.35) : now.bones); skin.set(now.skin); glow.uSore.value = now.sore || 0;
    },
  };
}

// A soft ring that marks a spot at any distance.
export function makeHalo(color) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const fill = x.createRadialGradient(64, 64, 20, 64, 64, 62);
  fill.addColorStop(0, 'rgba(255,255,255,0)');
  fill.addColorStop(0.6, 'rgba(255,255,255,0.15)');
  fill.addColorStop(0.82, 'rgba(255,255,255,0.95)');
  fill.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = fill;
  x.fillRect(0, 0, 128, 128);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(c), color, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false,
  }));
  halo.renderOrder = 30;
  return {
    sprite: halo,
    set(amount, time, still, size = 0.05) {
      const beat = still ? 0.5 : 0.5 + 0.5 * Math.sin(time / 420);
      halo.visible = amount > 0.01;
      halo.material.opacity = amount * (0.55 + 0.45 * beat);
      halo.scale.setScalar(size * (0.9 + 0.25 * beat));
    },
  };
}

// Which side of the screen is the patient's right: 1 on the left, -1 when turned.
export const facing = (camera) => (camera.matrixWorld.elements[0] >= 0 ? 1 : -1);
