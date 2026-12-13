// What people have built on the island: a little shrine, a smaller one, gates, stone lanterns, paper lanterns on the pond; and the fox who looks after it all.
import * as THREE from 'three';
import { Kit, V, put, PLAIN, WOOD, STONE, GLOW, ROOF, PAPER, FUR } from './kit.js';
import { h, POND, TOP } from './isle.js';

const DARK = 0x33241e; const RED = 0xc23a26; const CHAR = 0x2e2c2c;
/** A roof that sags and turns up at the corners, over a box `w` by `d`, its eaves at `y` in the frame `m`. */
function roof(k, m, w, d, y, rise, col = 0x3a3e44) {
  const X = w / 2 + 0.22; const Z = d / 2 + 0.26; const n = 12;
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(1, 1, n, 6); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2; const v = 0.5 - p.getY(i); p.setXYZ(i, u * X, y + rise * Math.pow(1 - v, 1.4) + 0.12 * Math.abs(u) ** 4 * (0.3 + v * 0.7), s * v * Z); } g.computeVertexNormals(); k.add(g, col, m, ROOF, Math.round(w * 11)); const e = []; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1; e.push(V(u * X, y - 0.012 + 0.12 * Math.abs(u) ** 4, s * Z).applyMatrix4(m)); } k.tube(e, e.map(() => 0.028), 0x24262a, WOOD, 5); }
  const r = []; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1; r.push(V(u * (X - 0.05), y + rise + 0.02 + 0.06 * Math.abs(u) ** 3, 0).applyMatrix4(m)); } k.tube(r, r.map(() => 0.05), 0x24262a, WOOD, 6);
}
/** A gate: two posts, a lintel turned up at its ends, and a tie beam under it. */
export function torii(k, x, y, z, s = 1, ry = 0, col = RED) {
  const m = put(x, y, z, s, ry); const M = (a) => m.clone().multiply(a); const H = 1.25; const W = 0.62;
  for (const e of [-1, 1]) { k.add(new THREE.CylinderGeometry(0.045, 0.055, H, 10), col, M(put(e * W, H / 2, 0, 1, 0, 0, e * 0.03)), WOOD); k.add(new THREE.CylinderGeometry(0.07, 0.07, 0.10, 10), 0x1e1a1a, M(put(e * W, 0.05, 0)), WOOD); }
  k.add(new THREE.BoxGeometry(W * 2 + 0.36, 0.07, 0.08), col, M(put(0, H * 0.80, 0)), WOOD);
  const top = []; for (let i = 0; i <= 10; i++) { const u = i / 10 * 2 - 1; top.push(V(u * (W + 0.32), H + 0.04 + 0.07 * u * u, 0).applyMatrix4(m)); } k.tube(top, top.map(() => 0.055 * s), col, WOOD, 6); const cap = top.map((p) => p.clone().add(V(0, 0.05 * s, 0))); k.tube(cap, cap.map(() => 0.04 * s), 0x1e1a1a, WOOD, 6);
  k.add(new THREE.BoxGeometry(0.05, H * 0.2, 0.06), col, M(put(0, H * 0.91, 0)), WOOD); k.add(new THREE.BoxGeometry(0.14, 0.13, 0.03), 0x1e1a1a, M(put(0, H * 0.91, 0.02)), WOOD);
}
/** A stone lantern, alight. */
export function lantern(k, x, z, s = 1, group = 0) {
  const y = h(x, z); const m = put(x, y, z, s); const M = (a) => m.clone().multiply(a); const GREY = 0x8e8c86;
  k.add(new THREE.CylinderGeometry(0.11, 0.13, 0.08, 6), GREY, M(put(0, 0.04, 0)), STONE); k.add(new THREE.CylinderGeometry(0.045, 0.06, 0.26, 8), GREY, M(put(0, 0.21, 0)), STONE); k.add(new THREE.CylinderGeometry(0.11, 0.07, 0.05, 6), GREY, M(put(0, 0.36, 0)), STONE);
  k.add(new THREE.BoxGeometry(0.13, 0.12, 0.13), 0xffc870, M(put(0, 0.45, 0)), GLOW, 1.6 + group * 10); for (const [a, b] of [[0.075, 0], [-0.075, 0], [0, 0.075], [0, -0.075]]) k.add(new THREE.BoxGeometry(a ? 0.02 : 0.15, 0.13, b ? 0.02 : 0.15), GREY, M(put(a, 0.45, b)), STONE);
  k.add(new THREE.ConeGeometry(0.17, 0.12, 6), 0x7e7c76, M(put(0, 0.57, 0)), STONE); k.add(new THREE.SphereGeometry(0.03, 8, 6), 0x7e7c76, M(put(0, 0.65, 0)), STONE);
}
export function shrine(k, x, z, ry = 0) {
  const y = TOP; const m = put(x, y, z, 1, ry); const M = (a) => m.clone().multiply(a); const W = 1.6; const D = 1.15; const H = 0.72; const F = 0.3;
  k.add(new THREE.BoxGeometry(W + 0.5, 0.22, D + 0.5), 0x8a8880, M(put(0, 0.08, 0)), STONE); k.add(new THREE.BoxGeometry(W + 0.24, 0.08, D + 0.3), 0x5a3a2a, M(put(0, F, 0.04)), WOOD);
  for (const sx of [-1, -0.33, 0.33, 1]) for (const sz of [-1, 1]) k.add(new THREE.BoxGeometry(0.07, H, 0.07), DARK, M(put(sx * W / 2, F + H / 2, sz * D / 2)), WOOD);
  k.add(new THREE.BoxGeometry(W, H, 0.04), 0x5a3e30, M(put(0, F + H / 2, -D / 2)), WOOD); for (const e of [-1, 1]) k.add(new THREE.BoxGeometry(0.04, H, D), 0x5a3e30, M(put(e * W / 2, F + H / 2, 0)), WOOD);
  for (let i = 0; i < 3; i++) k.add(new THREE.PlaneGeometry(W / 3 - 0.08, H * 0.72), 0xffe2b0, M(put((i - 1) * W / 3, F + H * 0.44, D / 2 + 0.005)), PAPER, 0.95);
  k.add(new THREE.BoxGeometry(W + 0.06, 0.06, 0.06), DARK, M(put(0, F + H - 0.03, D / 2 + 0.01)), WOOD); k.add(new THREE.BoxGeometry(W + 0.06, 0.05, 0.05), DARK, M(put(0, F + H * 0.84, D / 2 + 0.01)), WOOD);
  roof(k, m, W, D, F + H, 0.42);
  // a straw rope with paper zigzags across the front, and two lanterns under the eaves
  const rope = []; for (let i = 0; i <= 10; i++) { const u = i / 10 * 2 - 1; rope.push(V(u * W * 0.48, F + H * 0.9 - 0.06 * (1 - u * u), D / 2 + 0.12).applyMatrix4(m)); } k.tube(rope, rope.map(() => 0.03), 0xd8c088, PLAIN, 6); for (const u of [-0.6, -0.2, 0.2, 0.6]) k.add(new THREE.PlaneGeometry(0.06, 0.14), 0xfaf6ee, M(put(u * W * 0.48, F + H * 0.9 - 0.06 * (1 - u * u) - 0.1, D / 2 + 0.125)), PLAIN);
  for (const e of [-1, 1]) { k.add(new THREE.SphereGeometry(0.075, 10, 8), 0xffb060, M(put(e * (W / 2 + 0.05), F + H - 0.16, D / 2 + 0.18, [1, 1.3, 1])), GLOW, 81.5); k.add(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 8), 0x2a1c18, M(put(e * (W / 2 + 0.05), F + H - 0.05, D / 2 + 0.18)), WOOD); }
  // a box for coins, and steps up
  k.add(new THREE.BoxGeometry(0.42, 0.18, 0.22), 0x6a4430, M(put(0, F + 0.13, D / 2 + 0.32)), WOOD); for (let i = 0; i < 2; i++) k.add(new THREE.BoxGeometry(0.62, 0.1, 0.18), 0x8a8880, M(put(0, 0.12 + i * 0.1, D / 2 + 0.42 - i * 0.16)), STONE);
}
/** A small shrine on a stone, no bigger than a dog's kennel. */
export function hokora(k, x, z, ry = 0) { const y = h(x, z); const m = put(x, y, z, 1, ry); const M = (a) => m.clone().multiply(a); k.add(new THREE.BoxGeometry(0.7, 0.28, 0.6), 0x8a8880, M(put(0, 0.12, 0)), STONE); k.add(new THREE.BoxGeometry(0.46, 0.38, 0.36), 0x6a4430, M(put(0, 0.45, 0)), WOOD); k.add(new THREE.PlaneGeometry(0.3, 0.26), 0xffd8a0, M(put(0, 0.45, 0.185)), PAPER, 0.8); roof(k, m, 0.46, 0.36, 0.64, 0.2); }
/** Paper lanterns floating on the pond. */
export function floaters(k) { for (let i = 0; i < 6; i++) { const a = i * 1.3 + 0.4; const r = 0.35 + (i % 3) * 0.28; const x = POND.x - 0.2 + Math.cos(a) * r; const z = POND.z - 0.1 + Math.sin(a) * r * 0.7; k.add(new THREE.BoxGeometry(0.11, 0.09, 0.11), 0xffd088, put(x, POND.y + 0.045, z, 1, a), GLOW, 91.7); k.add(new THREE.BoxGeometry(0.15, 0.02, 0.15), 0x5a3a2a, put(x, POND.y + 0.005, z, 1, a), WOOD); } }
/** The fox. Sits on 0, looks along +z. */
export function fox() {
  const g = new THREE.Group(); const k = new Kit(); const sph = new THREE.SphereGeometry(1, 14, 10); const OR = 0xe07a30; const WH = 0xfaf2e6;
  k.add(sph, OR, put(0, 0.17, -0.02, [0.12, 0.17, 0.14], 0, -0.25), FUR); k.add(sph, WH, put(0, 0.20, 0.07, [0.075, 0.12, 0.06], 0, -0.25), FUR);
  for (const e of [-1, 1]) { k.add(new THREE.CylinderGeometry(0.022, 0.026, 0.16, 8), OR, put(e * 0.05, 0.08, 0.08), FUR); k.add(sph, 0x3a2420, put(e * 0.05, 0.01, 0.095, [0.03, 0.02, 0.04]), FUR); k.add(sph, OR, put(e * 0.08, 0.06, -0.06, [0.05, 0.06, 0.08]), FUR); }
  k.add(sph, OR, put(0, 0.37, 0.05, [0.105, 0.095, 0.1]), FUR); k.add(new THREE.ConeGeometry(0.05, 0.12, 10).rotateX(Math.PI / 2), WH, put(0, 0.345, 0.16), FUR); k.add(sph, 0x1a1210, put(0, 0.35, 0.225, 0.017), PLAIN);
  for (const e of [-1, 1]) { k.add(sph, WH, put(e * 0.052, 0.335, 0.10, [0.05, 0.04, 0.05]), FUR); k.add(new THREE.ConeGeometry(0.042, 0.12, 8), OR, put(e * 0.058, 0.47, 0.03, 1, 0, 0, -e * 0.25), FUR); k.add(new THREE.ConeGeometry(0.02, 0.05, 8), 0x2a1a14, put(e * 0.068, 0.515, 0.032, 1, 0, 0, -e * 0.25), FUR); k.add(sph, 0x1a1210, put(e * 0.042, 0.385, 0.135, [0.015, 0.018, 0.012]), PLAIN); k.add(sph, 0xffffff, put(e * 0.038, 0.392, 0.145, 0.005), PLAIN); }
  const tail = [V(0, 0.06, -0.13), V(0.10, 0.04, -0.20), V(0.20, 0.06, -0.10), V(0.22, 0.07, 0.04)]; k.tube(tail, [0.04, 0.075, 0.07, 0.04], OR, FUR, 9); k.add(sph, WH, put(0.225, 0.075, 0.06, 0.05), FUR);
  g.add(k.mesh()); return g;
}
/** The stone lanterns, from the one by the fox's seat up the path to the shrine; each has its own switch (1 to 7). */
export const LANTERNS = [[0.32, 1.65], [-0.85, 0.15], [0.32, -0.25], [-1.35, 2.3], [-0.25, 3.2], [0.02, -2.1], [-1.42, -2.15]];
export const flame = (i) => V(LANTERNS[i][0], h(LANTERNS[i][0], LANTERNS[i][1]) + 0.45, LANTERNS[i][1]);
export function buildings(k) {
  shrine(k, -0.72, -2.95, 0); hokora(k, 2.35, -1.9, -0.5);
  torii(k, 1.78, POND.y - 0.25, 1.32, 1.0, Math.PI / 2 + 0.12, RED); torii(k, -0.32, h(-0.32, 0.5), 0.5, 0.85, 0.08, CHAR); torii(k, -0.98, h(-0.98, 3.2), 3.2, 0.8, -0.35, CHAR); torii(k, -0.55, TOP, -1.85, 0.8, 0.2, CHAR);
  LANTERNS.forEach(([x, z], i) => lantern(k, x, z, 1, i + 1));
  for (const e of [-1, 1]) { const x = -0.72 + e * 1.25; const z = -2.25; const y = h(x, z); k.add(new THREE.CylinderGeometry(0.02, 0.02, 1.3, 6), 0x2a201c, put(x, y + 0.65, z), WOOD); k.add(new THREE.PlaneGeometry(0.2, 0.9), e < 0 ? 0xf2eee4 : 0x3a4a6a, put(x + 0.11, y + 0.75, z, 1, 0.3), PLAIN); k.add(new THREE.BoxGeometry(0.24, 0.02, 0.02), 0x2a201c, put(x + 0.11, y + 1.21, z, 1, 0.3), WOOD); }
}
