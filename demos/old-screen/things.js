// The old machine left in the grass, with a sprout on its screen; and the girl who found it, with her little watering can.
import * as THREE from 'three';
import { Kit, V, R, rnd, put, PLAIN, WOOD, GLOW, U } from './kit.js';
import { h } from './patch.js';

export const PC = { x: -0.62, z: -0.55, ry: 0.32, s: 1.45 };
const CREAM = 0xd8cfb4; const SHADE = 0xbcb298; const DARK = 0x3a3832;
/** The screen: a little picture drawn in big square dots. A pot with a sprout in it that can droop, grow and flower; rain over it, a sun over it, a heart, and a butterfly that is there until it flies out. */
export function screen() {
  const cv = document.createElement('canvas'); cv.width = 40; cv.height = 30; const g = cv.getContext('2d'); const tex = new THREE.CanvasTexture(cv); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.colorSpace = THREE.NoColorSpace; tex.generateMipmaps = false;
  const px = (c, x, y, w = 1, hh = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, hh); };
  /** o: { grow 0 to 1, droop 0 or 1, bloom 0 to 1, rain 0 or 1, sun 0 to 1, heart 0 or 1, fly: 0 sitting, 1 gone, boot 0 to 1, t } */
  const draw = (o = {}) => { const { grow = 0.2, droop = 0, bloom = 0, rain = 0, sun = 0, heart = 0, fly = 1, boot = 1, t = 0 } = o;
    if (boot < 0.5) { px('#05100f', 0, 0, 40, 30); const w = Math.round(40 * boot * 2); px('#c8fff0', 20 - w / 2, 14, w, 1 + Math.round(boot * 4)); tex.needsUpdate = true; return; }
    px(sun > 0 ? `rgb(${13 + sun * 30},${44 + sun * 26},${52 + sun * 8})` : '#0d2c34', 0, 0, 40, 30); g.fillStyle = sun > 0 ? '#2a5a4a' : '#123a42'; for (let y = 0; y < 30; y += 2) g.fillRect(0, y, 40, 1);
    if (sun > 0) { const y = Math.round(11 - sun * 6); px('#ffd860', 30, y - 2, 4, 6); px('#ffd860', 29, y - 1, 6, 4); px('#fff2a8', 31, y - 1, 2, 2); if (Math.floor(t * 3) % 2) { px('#ffd860', 31, y - 5, 2, 2); px('#ffd860', 31, y + 5, 2, 2); px('#ffd860', 26, y + 1 - 1, 2, 2); px('#ffd860', 36, y, 2, 2); } }
    px('#b8643a', 16, 23, 8, 5); px('#b8643a', 15, 22, 10, 2); px('#8a4428', 17, 27, 6, 1);
    const tall = Math.round(2 + grow * 14); const top = 22 - tall; const sway = droop ? 0 : Math.round(Math.sin(t * 2) * 0.6);
    px('#5ee07a', 19, top + (droop ? 2 : 0), 2, tall - (droop ? 2 : 0)); if (droop) { px('#5ee07a', 21, top + 1, 1, 2); px('#5ee07a', 22, top + 2, 1, 2); }
    const leaf = (y, s) => { if (droop) { px('#46c060', s < 0 ? 16 : 21, y + 1, 3, 1); px('#46c060', s < 0 ? 15 : 24, y + 2, 1, 1); return; } px('#7cf08c', s < 0 ? 15 + sway : 21 + sway, y, 4, 2); px('#46c060', s < 0 ? 16 + sway : 21 + sway, y + 1, 3, 1); };
    leaf(top + 2, -1); if (grow > 0.3) leaf(top + 5, 1); if (grow > 0.6) leaf(top + 8, -1); if (grow > 0.9) leaf(top + 11, 1);
    if (bloom > 0) { const y = top - 3; const k = bloom > 0.5; px('#ffd860', 18, y + 1, 4, 2); px('#ff8aa8', k ? 16 : 17, k ? y - 1 : y, 2, 2); px('#ff8aa8', k ? 22 : 21, k ? y - 1 : y, 2, 2); px('#ff8aa8', k ? 16 : 17, y + 3, 2, 2); px('#ff8aa8', k ? 22 : 21, y + 3, 2, 2); if (k) { px('#ff8aa8', 19, y - 2, 2, 2); px('#ff8aa8', 19, y + 4, 2, 1); } }
    if (rain) for (let i = 0; i < 7; i++) { const x = 12 + ((i * 7) % 17); const y = ((t * 26 + i * 9) % 22); px('#8ad8ff', x, y, 1, 2); }
    if (heart) { const y = top - 8; px('#ff7090', 15, y, 2, 2); px('#ff7090', 18, y, 2, 2); px('#ff7090', 15, y + 1, 5, 2); px('#ff7090', 16, y + 3, 3, 1); px('#ff7090', 17, y + 4, 1, 1); }
    if (fly < 1) { const f = Math.floor(t * 6) % 2; const x = 25 + Math.round(fly * 12); const y = top - 2 - Math.round(fly * 12); px('#7cf0e0', x - (f ? 2 : 1), y, f ? 2 : 1, 2); px('#7cf0e0', x + 1, y, f ? 2 : 1, 2); px('#ffffff', x, y, 1, 2); }
    if (Math.floor(t * 2) % 2 === 0) px('#5ee07a', 3, 3, 2, 3); tex.needsUpdate = true; };
  draw({ boot: 0 }); const mat = new THREE.ShaderMaterial({ uniforms: { uT: { value: tex }, uOn: { value: 1 } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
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
  return { group: g, moss: pts, screenAt: () => s.getWorldPosition(V()), button: V(0.21, 0.69, 0.23).applyMatrix4(g.matrixWorld), top: V(0, 1.16, -0.02).applyMatrix4(g.matrixWorld) };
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
  const g = new THREE.Group(); const body = k.mesh(); g.add(body); const tip = new THREE.Group(); tip.position.set(0.12, 0.57, 0.2); g.add(tip); const cm = can.mesh(); cm.rotation.y = -Math.PI / 2; tip.add(cm); g.userData = { body, can: cm, tip, spout: () => cm.localToWorld(V(0.17, 0.08, 0)) };
  return g;
}
/** A clump of flowers that can grow out of the ground and then open: stems and leaves, a closed bud on each, and a head on each that opens. Its root is at the origin. */
export function clump(n, petal, heart, seed = 1) {
  const g = new THREE.Group(); const k = new Kit(); const heads = []; let a0 = seed;
  for (let i = 0; i < n; i++) { const a = a0 + i * 2.4; const r = i ? 0.05 + 0.03 * (i % 2) : 0; const x = Math.cos(a) * r; const z = Math.sin(a) * r; const tall = 0.42 - i * 0.05 + (i % 2) * 0.03; const bend = V(x * 1.6, tall, z * 1.6 + 0.02);
    k.tube([V(x, 0, z), V(x * 1.3, tall * 0.5, z * 1.3), bend], [0.012, 0.01, 0.008], 0x4a8a34, PLAIN, 4);
    for (const s of [-1, 1]) k.add(new THREE.SphereGeometry(0.035, 6, 4), 0x5a9a3c, put(x + s * 0.04, tall * (0.25 + 0.1 * s), z, [1.4, 0.35, 0.7], a + s), PLAIN);
    k.add(new THREE.SphereGeometry(0.03, 6, 5), 0x6a9a3e, put(bend.x, bend.y, bend.z, [1, 1.3, 1]), PLAIN);
    const h = new Kit(); for (let p = 0; p < 6; p++) { const b = p / 6 * Math.PI * 2; h.add(new THREE.SphereGeometry(0.04, 6, 4), petal, put(Math.cos(b) * 0.045, 0, Math.sin(b) * 0.045, [1.3, 0.35, 0.8], -b), PLAIN); } h.add(new THREE.SphereGeometry(0.026, 6, 5), heart, put(0, 0.012, 0, [1, 0.6, 1]), PLAIN);
    const m = h.mesh(); m.position.copy(bend); m.rotation.x = 0.55; m.scale.setScalar(0.001); m.visible = false; g.add(m); heads.push(m); }
  const stems = k.mesh(); g.add(stems); g.userData = { stems, heads }; g.scale.set(0.001, 0.001, 0.001); return g;
}
/** Tiny flowers in the moss on top of the machine, as one mesh that rises out of it. */
export function mossFlowers(top) {
  const k = new Kit(); for (let i = 0; i < 34; i++) { const x = R(-0.38, 0.38); const z = R(-0.32, 0.28); const c = [0xfff4e0, 0xffe070, 0xffa0c0, 0xa0c8ff][i % 4]; k.add(new THREE.SphereGeometry(0.045, 6, 4), c, put(x, R(0.04, 0.08), z, [1, 0.55, 1]), PLAIN); k.add(new THREE.CylinderGeometry(0.004, 0.004, 0.05, 3), 0x4a8a34, put(x, 0.01, z), PLAIN); }
  const m = k.mesh(); m.position.copy(top); m.rotation.y = PC.ry; m.scale.set(1, 0.001, 1); m.visible = false; return m;
}
/** The butterfly that comes out of the screen: green and glowing like the screen's own dots, its two wings beating. */
export function butterfly() {
  const g = new THREE.Group(); const body = new Kit(); body.add(new THREE.CylinderGeometry(0.008, 0.006, 0.07, 5).rotateX(Math.PI / 2), 0x1a3a30, put(0, 0, 0), PLAIN); g.add(body.mesh());
  const wings = []; for (const s of [-1, 1]) { const w = new Kit(); const sh = new THREE.Shape(); sh.moveTo(0, 0.01); sh.lineTo(s * 0.09, 0.06); sh.lineTo(s * 0.1, 0.0); sh.lineTo(s * 0.07, -0.05); sh.lineTo(0, -0.02); w.add(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), 0x7cf0e0, put(0, 0, 0), GLOW, 1.8); const m = w.mesh(); g.add(m); wings.push(m); }
  g.userData = { wings }; return g;
}
void WOOD; void U;
