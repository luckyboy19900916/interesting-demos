// What the town is made of: houses of one to six floors, a bridge, a boat.
import * as THREE from 'three';
import { Heap, thing, R, rnd, put, rod } from './paint.js';

/** A roof with turned-up corners, over a floor 2W by 2D. */
function roof(W, D, h, up) {
  const pos = []; const uv = []; const idx = []; const ridge = Math.max(0.02, W - D); const T = 8; const M = 6;
  const patch = (f) => { const b = pos.length / 3; for (let j = 0; j <= M + 1; j++) for (let i = 0; i <= T; i++) { const t = i / T * 2 - 1; const m = Math.min(1, j / M); const c = Math.abs(t); const out = 1 + 0.07 * m ** 4 * c ** 4; const X = (ridge + (W - ridge) * m) * out; const Z = Math.max(0.012, D * m) * out; const y = h * (1 - m) ** 1.45 + up * m ** 2.5 * c ** 3 - (j > M ? 0.045 : 0); const [x, z, len] = f(t, X, Z); pos.push(x, y, z); uv.push(t * len, m); if (i && j) { const k = b + j * (T + 1) + i; idx.push(k - T - 2, k - T - 1, k - 1, k - 1, k - T - 1, k); } } };
  patch((t, X, Z) => [t * X, Z, X]); patch((t, X, Z) => [-t * X, -Z, X]); patch((t, X, Z) => [X, -t * Z, Z]); patch((t, X, Z) => [-X, t * Z, Z]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); return g;
}
// low notes have teal roofs and high ones violet, the two colours of the ribbon
const TILE = [0x3f9aa0, 0x3f93aa, 0x4488b4, 0x557cb8, 0x6c72b8, 0x8668b4]; const WOOD = [0x2a4152, 0x24394c, 0x304656];
export const FLOORS = 6; const kinds = new Map();
/** The higher the house, the higher its note. */
export function house(floors, kind = 0) {
  const key = floors * 10 + kind; if (!kinds.has(key)) kinds.set(key, build(floors)); return thing(kinds.get(key).geometry);
}
export const heightOf = (floors) => 0.92 + (floors - 1) * 0.27;
export function reshape(mesh, floors, kind = 0) { const key = floors * 10 + kind; if (!kinds.has(key)) kinds.set(key, build(floors)); mesh.geometry = kinds.get(key).geometry; }
function build(floors) {
  const h = new Heap(); const box = (w, t, d) => new THREE.BoxGeometry(w, t, d); const pane = new THREE.PlaneGeometry(1, 1); const tile = TILE[floors - 1]; const wood = WOOD[Math.floor(rnd() * WOOD.length)]; const w = R(0.60, 0.66); const d = w * R(0.84, 0.94); let y = 0.05; h.add(box(w * 1.16, 0.1, d * 1.18), 0x33475a, put(0, 0.05, 0)); let W = w; let D = d;
  for (let f = 0; f < floors; f++) {
    const H = f ? 0.215 : 0.44; h.add(box(W, H, D), wood, put(0, y + H / 2, 0), 2);
    for (const [sx, sz, turn, across] of [[0, 1, 0, W], [0, -1, Math.PI, W], [1, 0, Math.PI / 2, D], [-1, 0, -Math.PI / 2, D]]) { const n = across > 0.5 && sz ? 2 : 1; for (let i = 0; i < n; i++) { const off = n === 1 ? 0 : (i - 0.5) * across * 0.5; const on = rnd() < (sz ? 0.8 : 0.5); if (!on && rnd() < 0.5) continue; h.add(pane, 0xffffff, put(sx * (W / 2 + 0.006) + (sz ? off * sz : 0), y + H * 0.50, sz * (D / 2 + 0.006) + (sx ? -off * sx : 0), [0.10, H * 0.64, 1], turn), 3, on ? R(0.8, 1.2) : 0.05); } }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) h.add(box(0.032, H, 0.032), 0x1c2c3a, put(sx * W / 2, y + H / 2, sz * D / 2)); y += H;
    const top = f === floors - 1; h.add(roof(W / 2 + 0.15, D / 2 + 0.15, top ? 0.40 : 0.16, 0.10), tile, put(0, y - 0.02, 0), 1); if (top) { const l = Math.max(0.08, W - D + 0.08); h.add(box(l, 0.05, 0.05), 0x2c5c68, put(0, y + 0.385, 0), 1); for (const s of [-1, 1]) h.add(box(0.045, 0.09, 0.05), 0x2c5c68, put(s * l / 2, y + 0.41, 0)); if (floors > 4) h.add(new THREE.ConeGeometry(0.03, 0.34, 8), 0x8fb4c8, put(0, y + 0.55, 0)); } else y += 0.055; W *= 0.88; D *= 0.88;
  }
  return { geometry: h.geometry() };
}
/** An arched bridge, along x, with a line of light under it. */
export function bridge() {
  const h = new Heap(); const M = new THREE.Matrix4(); const L = 0.92; const B = 0.22; const rise = (t) => 0.46 * (1 - t * t); const under = (t) => Math.max(0, 0.33 * Math.sqrt(Math.max(0, 1 - (t / 0.82) ** 2))); const N = 22; const strip = (pos, n) => { const idx = []; const uv = []; for (let i = 0; i <= N; i++) { uv.push(i / N, 0, i / N, 1); if (i) { const b = i * 2; idx.push(b - 2, b, b - 1, b - 1, b, b + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => n[i % 3]), 3)); g.setIndex(idx); return g; };
  for (const s of [-1, 1]) {
    const pos = []; for (let i = 0; i <= N; i++) { const t = i / N * 2 - 1; pos.push(t * L, under(t), s * B, t * L, rise(t) + 0.06, s * B); } h.add(strip(pos, [0, 0, s]), 0x2b4658, M);
    for (let i = 0; i < N; i++) { const t0 = i / N * 2 - 1; const t1 = (i + 1) / N * 2 - 1; if (Math.abs(t0 + t1) > 1.6) continue; h.add(rod([t0 * L, under(t0), s * (B + 0.012)], [t1 * L, under(t1), s * (B + 0.012)], 0.012, 0.012, 5), 0xffffff, M, 4, 1.5); }
    for (let i = 0; i <= 8; i++) { const t = i / 4 - 1; h.add(rod([t * L, rise(t) + 0.05, s * B], [t * L, rise(t) + 0.22, s * B], 0.015, 0.015, 5), 0x3a566a, M); if (i) { const q = (i - 1) / 4 - 1; h.add(rod([q * L, rise(q) + 0.20, s * B], [t * L, rise(t) + 0.20, s * B], 0.011, 0.011, 5), 0x3a566a, M); } }
  }
  const pos = []; for (let i = 0; i <= N; i++) { const t = i / N * 2 - 1; pos.push(t * L, rise(t) + 0.06, -B, t * L, rise(t) + 0.06, B); } h.add(strip(pos, [0, 1, 0]), 0x3d5a6e, M);
  return h.mesh();
}

/** A covered boat. */
export function boat() {
  const h = new Heap(); const N = 14; const pos = []; const idx = []; for (let i = 0; i <= N; i++) { const t = i / N * 2 - 1; const w = 0.21 * Math.pow(Math.max(0, 1 - t * t), 0.6); const y = 0.10 + 0.15 * t ** 4; pos.push(t * 0.82, y, -w, t * 0.82, y, w, t * 0.70, 0, -w * 0.6, t * 0.70, 0, w * 0.6); if (i) { const b = i * 4; const a = b - 4; idx.push(a, b, a + 2, a + 2, b, b + 2, a + 1, a + 3, b + 1, b + 1, a + 3, b + 3, a, a + 1, b, b, a + 1, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); h.add(g, 0x3a5468);
  const hood = new THREE.CylinderGeometry(0.2, 0.2, 0.74, 12, 1, true, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateX(0); hood.rotateX(-Math.PI / 2); h.add(hood, 0x3f8fa0, put(0, 0.22, 0, [1, 0.8, 1]), 1); for (const s of [-1, 1]) { h.add(new THREE.BoxGeometry(0.6, 0.14, 0.01), 0x2a4152, put(0, 0.18, s * 0.185)); for (const x of [-0.12, 0.12]) h.add(new THREE.PlaneGeometry(1, 1), 0xffffff, put(x, 0.185, s * 0.195, [0.085, 0.10, 1], s > 0 ? 0 : Math.PI), 3, 1.3); }
  return h.mesh();
}
