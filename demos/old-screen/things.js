// The old machine left in the grass, with a sprout on its screen; and the girl who found it, with her little watering can.
import * as THREE from 'three';
import { Kit, V, R, rnd, put, PLAIN, WOOD, U } from './kit.js';
import { h } from './patch.js';

export const PC = { x: -0.62, z: -0.55, ry: 0.32, s: 1.45 };
const CREAM = 0xd8cfb4; const SHADE = 0xbcb298; const DARK = 0x3a3832;
/** The screen: a little picture drawn in big square dots, a pot with a sprout in it that can grow. */
export function screen() {
  const cv = document.createElement('canvas'); cv.width = 40; cv.height = 30; const g = cv.getContext('2d'); const tex = new THREE.CanvasTexture(cv); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.colorSpace = THREE.NoColorSpace; tex.generateMipmaps = false;
  const draw = (grow = 0.2, bloom = 0, t = 0) => { g.fillStyle = '#0d2c34'; g.fillRect(0, 0, 40, 30); g.fillStyle = '#123a42'; for (let y = 0; y < 30; y += 2) g.fillRect(0, y, 40, 1);
    g.fillStyle = '#b8643a'; g.fillRect(16, 23, 8, 5); g.fillRect(15, 22, 10, 2); g.fillStyle = '#8a4428'; g.fillRect(17, 27, 6, 1);
    const tall = Math.round(2 + grow * 14); g.fillStyle = '#5ee07a'; g.fillRect(19, 22 - tall, 2, tall);
    const sway = Math.round(Math.sin(t * 2) * 0.6); const leaf = (y, s) => { g.fillStyle = '#7cf08c'; g.fillRect(s < 0 ? 15 + sway : 21 + sway, y, 4, 2); g.fillStyle = '#46c060'; g.fillRect(s < 0 ? 16 + sway : 21 + sway, y + 1, 3, 1); };
    leaf(22 - tall + 2, -1); if (grow > 0.3) leaf(22 - tall + 5, 1); if (grow > 0.6) leaf(22 - tall + 8, -1);
    if (bloom > 0) { const y = 22 - tall - 3; g.fillStyle = '#ffd860'; g.fillRect(18, y + 1, 4, 2); g.fillStyle = '#ff8aa8'; g.fillRect(17, y, 2, 2); g.fillRect(21, y, 2, 2); g.fillRect(17, y + 3, 2, 2); g.fillRect(21, y + 3, 2, 2); }
    g.fillStyle = '#5ee07a'; if (Math.floor(t * 2) % 2 === 0) g.fillRect(3, 3, 2, 3); tex.needsUpdate = true; };
  draw(); const mat = new THREE.ShaderMaterial({ uniforms: { uT: { value: tex }, uOn: { value: 1 } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 vU; uniform sampler2D uT; uniform float uOn; void main() { vec2 e = vU - .5; vec3 c = texture2D(uT, vU).rgb * 1.6; c *= 1. - dot(e, e) * 1.2; gl_FragColor = vec4(mix(vec3(.05, .07, .07), c, uOn), 1.); }' });
  return { mat, draw };
}
/** The machine: a cabinet with drawers, a box of drives, and a round-backed screen on top, all gone a little yellow. Returns the group and where moss may lie. */
export function machine(scr) {
  const k = new Kit(); const box = (x, y, z, w, hh, d, c, ry = 0) => k.box(x, y, z, w, hh, d, c, PLAIN, ry);
  box(0, 0.22, 0, 0.62, 0.42, 0.54, CREAM); for (const y of [0.13, 0.31]) { box(0, y, 0.272, 0.54, 0.14, 0.01, SHADE); box(0, y + 0.02, 0.28, 0.12, 0.025, 0.012, DARK); }
  box(0, 0.54, 0, 0.6, 0.22, 0.52, CREAM); box(-0.12, 0.57, 0.262, 0.24, 0.035, 0.01, DARK); box(-0.12, 0.51, 0.262, 0.24, 0.035, 0.01, DARK); box(0.19, 0.54, 0.262, 0.12, 0.12, 0.01, SHADE); box(0.19, 0.5, 0.27, 0.03, 0.02, 0.01, 0x9a3a2a);
  box(0, 0.9, -0.02, 0.58, 0.5, 0.46, CREAM); box(0, 0.88, -0.32, 0.42, 0.38, 0.2, SHADE); box(0, 0.9, 0.212, 0.5, 0.42, 0.02, SHADE);
  box(0.21, 0.69, 0.22, 0.06, 0.02, 0.02, 0x4a8a3a);
  const g = new THREE.Group(); g.add(k.mesh()); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.315), scr.mat); s.position.set(0, 0.91, 0.224); g.add(s);
  g.position.set(PC.x, h(PC.x, PC.z) - 0.02, PC.z); g.rotation.y = PC.ry; g.rotation.z = 0.025; g.scale.setScalar(PC.s); g.updateMatrixWorld();
  // moss on its top, and creepers hanging down its sides and back
  const pts = []; const P = V(); const N = V();
  for (let i = 0; i < 520; i++) { P.set(R(-0.29, 0.29), 1.155, R(-0.25, 0.21)); if (rnd() < 0.3 + (P.x + 0.29) * 0.4) { P.applyMatrix4(g.matrixWorld); pts.push([P.x, P.y + R(0, 0.03), P.z, 0, 1, 0, rnd() < 0.15]); } }
  for (let v = 0; v < 9; v++) { const side = v < 4 ? -1 : v < 7 ? 1 : 0; let x = side ? side * 0.3 : R(-0.25, 0.25); let z = side ? R(-0.2, 0.2) : -0.26; for (let y = 1.15; y > 0.1 + rnd() * 0.6; y -= 0.025) { x += side ? 0 : R(-0.01, 0.01); z += side ? R(-0.012, 0.012) : 0; P.set(x + (side ? side * 0.012 : 0), y, z + (side ? 0 : -0.012)); P.applyMatrix4(g.matrixWorld); N.set(side, 0.2, side ? 0 : -1).transformDirection(g.matrixWorld); pts.push([P.x, P.y, P.z, N.x, N.y, N.z, false]); if (rnd() < 0.4) pts.push([P.x + R(-0.03, 0.03), P.y, P.z + R(-0.03, 0.03), N.x, N.y, N.z, false]); } }
  return { group: g, moss: pts, screenAt: () => s.getWorldPosition(V()) };
}
/** The girl: short black hair, a white shirt with a red scarf, a navy skirt, and a yellow watering can. Her feet are at the origin and she faces +z. */
export function girl() {
  const k = new Kit(); const SKIN = 0xf2cdb0; const SHIRT = 0xece8dc; const NAVY = 0x283652; const HAIR = 0x221c1e;
  for (const s of [-1, 1]) { k.box(s * 0.055, 0.025, 0.02, 0.07, 0.05, 0.12, 0x4a2e22, PLAIN); k.add(new THREE.CylinderGeometry(0.034, 0.03, 0.14, 8), 0xf6f4ee, put(s * 0.055, 0.12, 0), PLAIN); k.add(new THREE.CylinderGeometry(0.036, 0.034, 0.22, 8), SKIN, put(s * 0.055, 0.29, 0), PLAIN); }
  k.add(new THREE.CylinderGeometry(0.1, 0.19, 0.22, 12), NAVY, put(0, 0.47, 0), PLAIN); k.add(new THREE.CylinderGeometry(0.105, 0.1, 0.24, 12), SHIRT, put(0, 0.68, 0, [1, 1, 0.82]), PLAIN);
  k.add(new THREE.ConeGeometry(0.05, 0.1, 4), 0xc8392e, put(0, 0.72, 0.085, 1, Math.PI / 4, Math.PI), PLAIN); k.add(new THREE.CylinderGeometry(0.11, 0.1, 0.04, 12), NAVY, put(0, 0.79, -0.01, [1, 1, 0.85]), PLAIN);
  // arms: the left hangs down, the right holds the can out in front
  k.tube([V(-0.12, 0.77, 0), V(-0.15, 0.66, 0.01), V(-0.15, 0.55, 0.03)], [0.034, 0.03, 0.028], SKIN, PLAIN, 6); k.add(new THREE.SphereGeometry(0.042, 8, 6), SHIRT, put(-0.12, 0.76, 0), PLAIN);
  k.tube([V(0.12, 0.77, 0), V(0.15, 0.68, 0.08), V(0.12, 0.62, 0.18)], [0.034, 0.03, 0.028], SKIN, PLAIN, 6); k.add(new THREE.SphereGeometry(0.042, 8, 6), SHIRT, put(0.12, 0.76, 0), PLAIN);
  // head and hair: a bob cut, with a fringe
  k.add(new THREE.SphereGeometry(0.13, 16, 12), SKIN, put(0, 0.93, 0.01), PLAIN); k.add(new THREE.SphereGeometry(0.142, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), HAIR, put(0, 0.945, -0.012, [1.02, 1.04, 1.04]), PLAIN); k.add(new THREE.SphereGeometry(0.143, 16, 12, Math.PI * 0.62, Math.PI * 0.76, 0, Math.PI * 0.62), HAIR, put(0, 0.945, -0.014, [1.02, 1.04, 1.04]), PLAIN);
  k.add(new THREE.CylinderGeometry(0.145, 0.152, 0.14, 16, 1, true, Math.PI * 0.32, Math.PI * 1.36), HAIR, put(0, 0.89, -0.012), PLAIN); k.box(0, 1.0, 0.11, 0.2, 0.05, 0.04, HAIR, PLAIN);
  for (const s of [-1, 1]) { k.add(new THREE.SphereGeometry(0.016, 6, 5), 0x1a1414, put(s * 0.05, 0.93, 0.125, [1, 1.3, 0.6]), PLAIN); k.add(new THREE.SphereGeometry(0.02, 6, 5), 0xf09a90, put(s * 0.075, 0.895, 0.115, [1, 0.6, 0.5]), PLAIN); }
  // the watering can
  const can = new Kit(); can.add(new THREE.CylinderGeometry(0.06, 0.065, 0.11, 12), 0xe8b432, put(0, 0, 0), PLAIN); can.tube([V(0.05, -0.02, 0), V(0.1, 0.02, 0), V(0.15, 0.06, 0)], [0.014, 0.012, 0.01], 0xe8b432, PLAIN, 6); can.add(new THREE.CylinderGeometry(0.022, 0.012, 0.025, 8), 0xd09a28, put(0.16, 0.07, 0, 1, 0, 0, -1.0), PLAIN); can.add(new THREE.TorusGeometry(0.045, 0.01, 6, 12, Math.PI), 0xd09a28, put(-0.01, 0.05, 0, 1, Math.PI / 2), PLAIN);
  const g = new THREE.Group(); const body = k.mesh(); g.add(body); const cm = can.mesh(); cm.position.set(0.12, 0.57, 0.2); cm.rotation.y = -Math.PI / 2; g.add(cm); g.userData = { body, can: cm };
  return g;
}
void WOOD; void U;
