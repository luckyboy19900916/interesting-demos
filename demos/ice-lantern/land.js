// What stands in the ice: round islands of snow, bare trees, reeds, stones, firs.
import * as THREE from 'three';
import { Kit, U, LIGHT, PLAIN, SNOW, CAP, put, rnd, R, reseed } from './kit.js';
import { ICE } from './ice.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const isles = [];
/** How far it is, along a line from its middle, to the shore of an island. */
const shore = (o, a) => { const c = Math.abs(Math.cos(a)) / o.rx; const s = Math.abs(Math.sin(a)) / o.rz; return Math.pow(c ** 2.3 + s ** 2.3, -1 / 2.3) * (1 + o.wob * (Math.sin(2 * a + o.q) + 0.7 * Math.sin(3 * a + o.q * 2.3) + 0.35 * Math.sin(5 * a + o.q * 4.1))); };
export function isle(x, z, rx, rz, turn = 0, h = 0.17, wob = 0.05) { if (rx < 0.8) wob = Math.min(wob, 0.022); const o = { x, z, rx, rz, turn, h, wob, q: R(0, 6.28) }; isles.push(o); return o; }
/** How far this spot is outside the shore of an island; less than nothing is inside. */
export function off(o, x, z) { const dx = x - o.x; const dz = z - o.z; const c = Math.cos(o.turn); const s = Math.sin(o.turn); const X = dx * c - dz * s; const Z = dx * s + dz * c; return Math.hypot(X, Z) - shore(o, Math.atan2(Z, X)); }
const at = (o, a, r, y) => { const X = Math.cos(a) * r; const Z = Math.sin(a) * r; const c = Math.cos(o.turn); const s = Math.sin(o.turn); return V(o.x + X * c + Z * s, y, o.z - X * s + Z * c); };
/** A spot on an island: `a` round it, `t` from the middle (0) to the shore (1). */
export const on = (o, a, t) => at(o, a, shore(o, a) * t, t > 0.9 ? o.h * 0.6 : o.h * 1.03);

function snow(kit, o) {
  const n = Math.max(28, Math.round((o.rx + o.rz) * 22)); const prof = [[0, 0], [-0.035, 0.3], [-0.03, 0.62], [0.01, 0.86], [0.07, 0.98], [0.2, 1.02]]; const pos = []; const idx = []; const small = Math.min(o.rx, o.rz);
  for (const [d, y] of prof) for (let i = 0; i < n; i++) { const a = i / n * 6.2832; const r = shore(o, a); const p = at(o, a, Math.max(r - d * Math.min(1.6, small * 1.7), 0.02), y * o.h); pos.push(p.x, p.y, p.z); }
  pos.push(o.x, o.h * 1.06, o.z); const top = prof.length * n;
  for (let k = 0; k < prof.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; const a = k * n + i; const b = k * n + j; if (k < prof.length - 1) idx.push(a, a + n, b, b, a + n, b + n); else idx.push(a, top, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); kit.add(g, '#ffffff', undefined, SNOW);
}
/** The pale frozen rim on the ice, all round an island. */
function rims(list) {
  const pos = []; const al = []; const idx = []; for (const o of list) { const n = 56; const w = Math.min(0.55, 0.16 + Math.min(o.rx, o.rz) * 0.4); const b = pos.length / 3; for (let i = 0; i < n; i++) { const a = i / n * 6.2832; const r = shore(o, a); for (const [d, k] of [[-0.05, 1], [w * 0.4, 0.5], [w, 0]]) { const p = at(o, a, r + d, 0.003); pos.push(p.x, p.y, p.z); al.push(k); } } for (let i = 0; i < n; i++) { const j = (i + 1) % n; for (const e of [0, 1]) { const p = b + i * 3 + e; const q = b + j * 3 + e; idx.push(p, p + 1, q, q, p + 1, q + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(al, 1)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, uC: ICE.uC }, vertexShader: 'attribute float aA; varying float vA; varying vec3 vP; void main() { vA = aA; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: `varying float vA; varying vec3 vP; uniform vec3 uC; ${LIGHT} void main() { float b = texture2D(uTex, vP.xz * .4).r; float w = near(vP, vec3(0., 1., 0.), 0.); vec3 c = mix(uC * 1.15 + .06, vec3(.86, .62, .74), w * .6) * mix(.6, 1., shade(vP)); gl_FragColor = vec4(far(c, vP), vA * vA * smoothstep(.30, .62, b + vA * .12) * .62); }` })); m.frustumCulled = false; m.renderOrder = 1; return m;
}

/** A bare winter tree. */
function tree(kit, fine, x, y, z, tall, { lean = [0, 0], thick = 0.13, bark = '#6b4c50', twig = '#8e8890', deep = 4 } = {}) {
  const dark = new THREE.Color(bark); const pale = new THREE.Color(twig);
  const grow = (p, d, len, r, lv) => {
    const n = lv === 0 ? 8 : lv === 1 ? 5 : 3; const pts = [p.clone()]; const radii = [r]; const q = p.clone(); const dir = d.clone(); const kids = [];
    for (let i = 1; i <= n; i++) { dir.x += R(-0.16, 0.16) + (lv ? 0 : lean[0] * 0.05); dir.z += R(-0.16, 0.16) + (lv ? 0 : lean[1] * 0.05); dir.y += lv ? 0.07 : 0.03; dir.normalize(); q.addScaledVector(dir, len / n); pts.push(q.clone()); radii.push(r * (1 - 0.78 * i / n)); if (lv < deep && (lv || i > 2)) { const many = lv === 0 ? 2 : lv === 1 ? 2 : 1; for (let k = 0; k < many; k++) kids.push([q.clone(), dir.clone(), r * (1 - 0.78 * i / n), i / n]); } }
    (lv > 1 ? fine : kit).tube(pts, radii, '#' + dark.clone().lerp(pale, Math.min(1, lv / 3)).getHexString(), PLAIN, lv === 0 ? 6 : lv === 1 ? 4 : 3);
    for (const [kp, kd, kr, t] of kids) { const a = R(0, 6.28); const side = V(Math.cos(a), R(-0.1, 0.35), Math.sin(a)); const nd = kd.clone().multiplyScalar(R(0.5, 0.9)).add(side.multiplyScalar(R(0.5, 0.95))).normalize(); if (lv >= 2 && rnd() < 0.25) continue; grow(kp, nd, len * R(0.42, 0.62) * (1.1 - t * 0.45), Math.max(0.006, kr * 0.62), lv + 1); }
  };
  grow(V(x, y, z), V(lean[0], 1, lean[1]).normalize(), tall, thick, 0);
}
function reeds(kit, x, y, z, n, spread, tall, way = 0) { for (let i = 0; i < n; i++) { const a = R(0, 6.28); const r = Math.sqrt(rnd()) * spread; const c = ['#b98f7c', '#cfa78e', '#a27a6c', '#dcc0a8', '#93727a'][Math.floor(rnd() * 5)]; kit.blade(x + Math.cos(a) * r, y - 0.02, z + Math.sin(a) * r * 0.7, way + R(-1.5, 1.5), R(0.25, 0.95), tall * R(0.5, 1.15), R(0.028, 0.066), c); } }
function fir(kit, x, y, z, tall) { for (let k = 0; k < 9; k++) { const t = k / 9; const yy = y + tall * (0.12 + 0.86 * t); const r = tall * 0.30 * (1 - t) + 0.03; const n = Math.round(22 - t * 12); for (let i = 0; i < n; i++) { const a = i / n * 6.28 + R(-0.2, 0.2); kit.blade(x, yy + tall * 0.09, z, a, R(1.0, 1.35), r * R(0.75, 1.1) * 0.9, 0.11 * tall / 2.2, ['#1c3432', '#27453c', '#16282c'][Math.floor(rnd() * 3)]); } } kit.tube([V(x, y, z), V(x, y + tall * 0.9, z)], [0.05, 0.01], '#3a2a2c'); }
const ROCK = new THREE.IcosahedronGeometry(1, 2); { const p = ROCK.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); const y = p.getY(i); const z = p.getZ(i); const k = 1 + 0.10 * Math.sin(x * 4 + y * 3) + 0.08 * Math.sin(z * 5 - x * 2); p.setXYZ(i, x * k, y * k, z * k); } ROCK.computeVertexNormals(); }
const rock = (kit, p, s) => kit.add(ROCK, '#7a5563', put(p.x, p.y + s * 0.35, p.z, [s, s * R(0.72, 0.92), s * R(0.8, 1)], R(0, 6)), CAP);

export function land() {
  const g = new THREE.Group(); const k = new Kit(); const grass = new Kit(); const fine = new Kit(); reseed(23);
  const bank = isle(-2.5, -6.95, 2.5, 1.25, 0.12, 0.24, 0.07); isle(2.9, -7.0, 1.9, 1.0, -0.15, 0.24, 0.08); isle(0.5, -7.9, 1.5, 0.7, 0, 0.2); const A = isle(-2.75, -2.55, 1.55, 0.86, 0.12, 0.20); const B = isle(2.75, -2.2, 1.5, 0.78, -0.22, 0.20); const C = isle(2.75, 1.75, 1.05, 1.15, 0.2, 0.18, 0.07); const E = isle(-3.2, 3.5, 1.5, 1.25, 0.3, 0.22, 0.06);
  isle(-0.62, -2.9, 0.46, 0.25, 0.1, 0.13); isle(0.72, -3.85, 0.34, 0.2, -0.1, 0.11); isle(-1.35, -4.35, 0.5, 0.22, 0.3, 0.12); isle(-1.42, 1.35, 0.64, 0.28, 0.5, 0.13, 0.02); isle(-2.15, 0.1, 0.36, 0.25, -0.2, 0.12); isle(1.75, 0.05, 0.30, 0.19, 0.3, 0.11); isle(1.95, 3.6, 0.46, 0.28, 0.4, 0.13); isle(2.25, -4.6, 0.4, 0.2, 0, 0.11); isle(1.42, 2.75, 0.17, 0.12, 0, 0.09);
  // farther out, seen only on a wide screen
  for (const [x, z, rx, rz] of [[-6.4, -1.2, 1.7, 1.1], [-6.0, 2.2, 0.6, 0.4], [-7.6, 4.2, 1.9, 1.2], [-4.6, 0.6, 0.45, 0.28], [-4.4, -4.4, 0.7, 0.35], [6.2, -3.4, 1.6, 0.9], [5.2, 0.2, 0.6, 0.4], [7.6, 1.6, 1.8, 1.3], [5.0, 4.0, 1.2, 0.7], [4.5, -0.9, 0.3, 0.2], [-9.6, 1.2, 1.2, 0.9], [10, -1.5, 1.5, 1], [0.6, 8.6, 5.5, 1.6], [-1.0, 6.9, 0.4, 0.2]]) isle(x, z, rx, rz, R(-0.4, 0.4), 0.18);
  for (const o of isles) snow(k, o);
  for (const [o, a, t, s] of [[A, 0.4, 0.30, 0.24], [A, 1.3, 0.45, 0.13], [C, 2.9, 0.34, 0.30], [C, 2.1, 0.62, 0.17], [C, 4.2, 0.5, 0.21], [B, 2.6, 0.5, 0.15], [E, 5.6, 0.5, 0.26], [bank, 1.9, 0.75, 0.3]]) rock(k, on(o, a, t), s);
  const R_ = (o, a, t, n, s, tall) => { const p = on(o, a, t); reeds(grass, p.x, p.y, p.z, n, s, tall); };
  R_(A, 3.9, 0.45, 230, 0.6, 0.8); R_(A, 5.2, 0.6, 120, 0.4, 0.65); R_(B, 0.2, 0.35, 150, 0.6, 0.8); R_(B, 4.4, 0.4, 70, 0.4, 0.6); R_(C, 0.4, 0.4, 70, 0.4, 0.6); R_(E, 0.4, 0.62, 180, 0.55, 0.95); R_(E, 5.0, 0.6, 120, 0.5, 0.8);
  for (let i = 0; i < 13; i++) { const x = -4.6 + i * 0.78 + R(-0.2, 0.2); if (x > -0.7 && x < 1.2) continue; reeds(grass, x, 0.2, -6.2 + R(-0.35, 0.25), 130, 0.6, R(0.8, 1.2)); }
  for (const [x, z] of [[-6.6, -1], [6.3, -3.3], [7.6, 1.7], [-7.4, 4.1], [5.0, 4.1]]) reeds(grass, x, 0.15, z, 150, 0.8, 0.9);
  fir(grass, -3.7, 0.2, -6.4, 3.0); fir(grass, 3.9, 0.2, -6.2, 2.6); fir(grass, -6.6, 0.1, -2.0, 2.8); fir(grass, 7.4, 0.1, -3.8, 2.6); fir(grass, 1.2, 0.2, -7.0, 2.2);
  tree(k, fine, -2.55, 0.1, -4.75, 5.2, { lean: [0.35, 0.25], thick: 0.15 }); tree(k, fine, 2.75, 0.1, -5.15, 5.4, { lean: [-0.3, 0.2], thick: 0.14 }); tree(k, fine, 0.15, 0.1, -6.3, 5.0, { lean: [0.1, 0.1], thick: 0.12 }); tree(k, fine, -3.6, 0.1, -2.5, 4.6, { lean: [0.2, 0.1], thick: 0.13 }); tree(k, fine, 3.7, 0.1, -1.9, 4.4, { lean: [0.05, 0], thick: 0.13 });
  tree(k, fine, 3.05, 0, 6.1, 4.2, { lean: [-0.34, 0.05], thick: 0.085, bark: '#8a8690', twig: '#b9b6bd', deep: 3 }); tree(k, fine, -2.7, 0, 6.6, 2.6, { lean: [0.25, 0], thick: 0.06, bark: '#8a8690', twig: '#b9b6bd', deep: 3 });
  for (const [x, z, t] of [[-5.6, -3.4, 5.5], [-5.2, 1.6, 5.2], [6.4, -3.6, 5], [8, 1.5, 5], [-8, 3.8, 5]]) tree(k, fine, x, 0.1, z, t, { lean: [R(-0.2, 0.3), R(-0.1, 0.2)], thick: 0.13, deep: 3 });
  const stand = k.mesh(); const soft = grass.mesh(); const twigs = fine.mesh(); g.add(stand, soft, rims(isles), twigs); return { group: g, stand, soft, twigs };
}
