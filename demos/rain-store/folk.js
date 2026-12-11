// Who is up at this hour: a cat who minds the shop, and a small bear out in the rain.
import * as THREE from 'three';
import { Kit, put } from './kit.js';

const eyes = (k, y, z, gap, r, what, c = 0x2a2236) => { for (const s of [-1, 1]) { k.ball(s * gap, y, z, r, c, what, [0.85, 1.15, 0.5]); k.ball(s * gap + r * 0.28, y + r * 0.4, z + r * 0.42, r * 0.3, 0xffffff, what ? 1 : 2); } };
const cheeks = (k, y, z, gap, r, what) => { for (const s of [-1, 1]) k.ball(s * gap, y, z, r, 0xf29a8a, what, [1.2, 0.8, 0.4]); };
export function cat() {
  const k = new Kit(); const fur = 0xf2b56a; const w = 1; const g = new THREE.Group();
  k.cyl(0, 0, 0, 0.30, 0.62, 0x2f9a72, w, 0.21); k.ball(0, 0.60, 0, 0.215, 0x2f9a72, w, [1, 0.6, 0.9]); for (const s of [-1, 1]) k.rod([s * 0.2, 0.55, 0.02], [s * 0.30, 0.34, 0.2], 0.07, fur, w, 10); k.box(0, 0.12, 0.22, 0.3, 0.36, 0.04, 0xfdf7e8, w); k.box(0.08, 0.5, 0.2, 0.11, 0.07, 0.03, 0xf28a35, w);
  k.ball(0, 0.94, 0.02, 0.34, fur, w, [1.12, 0.94, 0.95]); for (const s of [-1, 1]) { k.add(new THREE.ConeGeometry(0.13, 0.24, 4), fur, put(s * 0.24, 1.24, 0, [1, 1, 0.6], Math.PI / 4 * 0, 0, -s * 0.35), w); k.add(new THREE.ConeGeometry(0.07, 0.14, 4), 0xf7a8a0, put(s * 0.235, 1.235, 0.06, [1, 1, 0.4], 0, 0, -s * 0.35), w); } k.ball(0, 0.84, 0.28, 0.15, 0xfdf3e0, w, [1.3, 0.75, 0.7]); k.ball(0, 0.89, 0.385, 0.035, 0xc85a5a, w, [1.3, 0.8, 0.7]); eyes(k, 0.97, 0.32, 0.16, 0.052, w); cheeks(k, 0.86, 0.29, 0.25, 0.055, w); for (const s of [-1, 0, 1]) k.rod([s * 0.09, 1.22, 0.16], [s * 0.07, 1.10, 0.29], 0.016, 0xc9803c, w, 5); k.add(new THREE.CylinderGeometry(0.2, 0.22, 0.10, 18), 0x2f9a72, put(0, 1.25, 0.02, 1, 0, -0.1), w); k.box(0, 1.2, 0.22, 0.26, 0.03, 0.16, 0x1f6b55, w);
  g.add(k.mesh()); return g;
}
export function bear() {
  const g = new THREE.Group(); const k = new Kit(); const S = 0.34; const coat = 0xf6c63c; const fur = 0xa5714c;
  for (const s of [-1, 1]) { k.cyl(s * 0.13, 0, 0.02, 0.095, 0.24, 0xe0503f, S, 0.085); k.ball(s * 0.13, 0.05, 0.08, 0.10, 0xe0503f, S, [0.9, 0.6, 1.2]); }
  k.cyl(0, 0.2, 0, 0.36, 0.52, coat, S, 0.2); k.box(0, 0.28, 0.30, 0.02, 0.36, 0.06, 0xd9a52c, S); for (const y of [0.36, 0.5]) k.ball(0.06, y, 0.285, 0.025, 0xfdf7e8, S);
  k.ball(0, 0.94, -0.03, 0.36, coat, S, [1.06, 1, 1]); for (const s of [-1, 1]) k.ball(s * 0.27, 1.21, -0.04, 0.12, coat, S); k.ball(0, 0.92, 0.10, 0.285, fur, S, [1.05, 0.95, 0.9]); k.ball(0, 0.84, 0.32, 0.13, 0xe8c49a, S, [1.15, 0.8, 0.7]); k.ball(0, 0.89, 0.41, 0.042, 0x2a2236, S, [1.25, 0.8, 0.7]); eyes(k, 0.99, 0.335, 0.13, 0.044, 0); cheeks(k, 0.87, 0.31, 0.2, 0.05, S);
  k.rod([0.22, 0.62, 0.06], [0.34, 0.74, 0.24], 0.075, coat, S, 10); k.ball(0.35, 0.77, 0.26, 0.075, fur, S); k.rod([-0.22, 0.62, 0.02], [-0.36, 0.42, 0.08], 0.075, coat, S, 10); k.ball(-0.37, 0.39, 0.09, 0.07, fur, S);
  g.add(k.mesh());
  // the umbrella: eight red and white pieces
  const u = new Kit(); u.rod([0, -0.75, 0], [0, 0.42, 0], 0.018, 0x5a4450); u.rod([0, 0.40, 0], [0, 0.52, 0], 0.02, 0x5a4450, 0, 6, 0.005); const n = 8; for (let i = 0; i < n; i++) { const pos = []; const idx = []; const M = 8; const T = 6; for (let j = 0; j <= M; j++) for (let t = 0; t <= T; t++) { const a = (i + t / T) / n * 6.2832; const v = j / M; const dip = 1 - 0.06 * Math.sin(t / T * Math.PI) * v * v; const r = 0.72 * Math.sin(v * 1.35) / Math.sin(1.35) * (1 - 0.03 * Math.sin(t / T * Math.PI)); pos.push(Math.cos(a) * r, 0.42 - 0.36 * (1 - Math.cos(v * 1.35)) / (1 - Math.cos(1.35)) / dip + 0.05 * Math.sin(t / T * Math.PI) * v ** 3, Math.sin(a) * r); if (j && t) { const b = j * (T + 1) + t; idx.push(b - T - 2, b - 1, b - T - 1, b - T - 1, b - 1, b); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); const nn = q.attributes.normal; for (let s = 0; s < nn.count; s++) if (nn.getY(s) < 0) nn.setXYZ(s, -nn.getX(s), -nn.getY(s), -nn.getZ(s)); u.add(q, i % 2 ? 0xfdf1dc : 0xe8483f, undefined, 0.22, null, false); }
  const top = u.mesh(); top.position.set(0.24, 1.46, 0.1); top.rotation.set(-0.10, 0.3, 0.10); g.add(top); g.userData.umbrella = top; return g;
}
