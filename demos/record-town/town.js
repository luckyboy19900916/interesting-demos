// The town on the record: houses in two quarters, a bridge between them, a boat, and water in the middle.
import * as THREE from 'three';
import { Heap, R, rnd, put, rod } from './paint.js';

/** A roof with turned-up corners, over a floor 2W by 2D. */
function roof(W, D, h, up) {
  const pos = []; const uv = []; const idx = []; const ridge = Math.max(0.02, W - D); const T = 8; const M = 6;
  const patch = (f) => { const b = pos.length / 3; for (let j = 0; j <= M + 1; j++) for (let i = 0; i <= T; i++) { const t = i / T * 2 - 1; const m = Math.min(1, j / M); const c = Math.abs(t); const out = 1 + 0.07 * m ** 4 * c ** 4; const X = (ridge + (W - ridge) * m) * out; const Z = Math.max(0.012, D * m) * out; const y = h * (1 - m) ** 1.45 + up * m ** 2.5 * c ** 3 - (j > M ? 0.045 : 0); const [x, z, len] = f(t, X, Z); pos.push(x, y, z); uv.push(t * len, m); if (i && j) { const k = b + j * (T + 1) + i; idx.push(k - T - 2, k - T - 1, k - 1, k - 1, k - T - 1, k); } } };
  patch((t, X, Z) => [t * X, Z, X]); patch((t, X, Z) => [-t * X, -Z, X]); patch((t, X, Z) => [X, -t * Z, Z]); patch((t, X, Z) => [-X, t * Z, Z]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); return g;
}
const TILE = [0x3f9aa0, 0x3a8c9c, 0x4a9fa4, 0x4f7f98, 0x5f8296]; const WOOD = [0x2a4152, 0x24394c, 0x304656];

export function town() {
  const h = new Heap(); const list = []; const box = (w, t, d) => new THREE.BoxGeometry(w, t, d);
  const pane = new THREE.PlaneGeometry(1, 1);
  /** One house: w wide, d deep, so many floors. */
  function house(a, r, w, d, floors, when) {
    const id = list.length; const x = Math.cos(a) * r; const z = Math.sin(a) * r; const ry = -a - Math.PI / 2 + R(-0.12, 0.12); h.at = [x, z, when, id]; const local = put(x, 0, z, 1, ry); const add = (g, c, m, k, l) => h.add(g, c, local.clone().multiply(m), k, l);
    const tile = TILE[Math.floor(rnd() * TILE.length)]; const wood = WOOD[Math.floor(rnd() * WOOD.length)]; let y = 0.05; add(box(w * 1.18, 0.1, d * 1.2), 0x33475a, put(0, 0.05, 0)); let W = w; let D = d;
    for (let f = 0; f < floors; f++) {
      const H = (f ? 0.40 : 0.52) * R(0.92, 1.08); add(box(W, H, D), wood, put(0, y + H / 2, 0), 2);
      for (const [sx, sz, turn, across] of [[0, 1, 0, W], [0, -1, Math.PI, W], [1, 0, Math.PI / 2, D], [-1, 0, -Math.PI / 2, D]]) { const n = across > 0.62 ? 2 : 1; for (let i = 0; i < n; i++) { const off = n === 1 ? 0 : (i - 0.5) * across * 0.5; const on = rnd() < (sz === 1 ? 0.75 : 0.5); if (!on && rnd() < 0.5) continue; add(pane, 0xffffff, put(sx * (W / 2 + 0.006) + (sz ? off * sz : 0), y + H * 0.50, sz * (D / 2 + 0.006) + (sx ? -off * sx : 0), [0.105, H * 0.62, 1], turn), 3, on ? R(0.75, 1.25) : 0.05); } }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(box(0.035, H, 0.035), 0x1c2c3a, put(sx * W / 2, y + H / 2, sz * D / 2)); y += H;
      const top = f === floors - 1; add(roof(W / 2 + 0.17, D / 2 + 0.17, top ? 0.36 + w * 0.12 : 0.22, 0.11), tile, put(0, y - 0.02, 0), 1); if (top) { const l = Math.max(0.1, W - D + 0.1); add(box(l, 0.05, 0.05), 0x2c5c68, put(0, y + 0.34 + w * 0.12, 0), 1); for (const s of [-1, 1]) add(box(0.05, 0.10, 0.06), 0x2c5c68, put(s * l / 2, y + 0.37 + w * 0.12, 0)); } else y += 0.11; W *= 0.80; D *= 0.80;
    }
    list.push({ id, a, r, floors, x, z, top: y + 0.4 });
  }
  const deg = Math.PI / 180; let k = 0;
  const quarter = (from, to, r, gap, pick, size) => { const n = Math.round((to - from) / gap); for (let i = 0; i <= n; i++) { const a = (from + (to - from) * i / n + R(-1.2, 1.2)) * deg; house(a, r + R(-0.06, 0.06), size * R(0.86, 1.1), size * R(0.78, 0.95), pick(i / n, i), 0.3 + (k++) * 0.07); } };
  quarter(118, 234, 3.60, 13.4, (u, i) => [1, 2, 2, 3, 2, 3, 2, 2, 1, 1][i % 10], 0.74); quarter(128, 226, 2.72, 19, (u, i) => [1, 1, 2, 1, 1, 1][i % 6], 0.62);
  quarter(274, 384, 3.60, 13.4, (u, i) => [1, 2, 3, 2, 3, 2, 2, 1, 1][i % 9], 0.74); quarter(286, 366, 2.72, 19, (u, i) => [1, 2, 1, 1, 1][i % 5], 0.62);
  h.at = [0, 0, 0, -1];

  // the bridge, over the gap at the back
  { const r = 3.02; const mid = 254.5 * deg; const L = 1.32; const M = put(Math.cos(mid) * r, 0, Math.sin(mid) * r, 1, -mid - Math.PI / 2); h.at = [Math.cos(mid) * r, Math.sin(mid) * r, 1.6, 39]; const rise = (t) => 0.62 * (1 - t * t); const under = (t) => Math.max(0, 0.44 * Math.sqrt(Math.max(0, 1 - (t / 0.82) ** 2))); const N = 22;
    for (const s of [-1, 1]) { const pos = []; const idx = []; const uv = []; for (let i = 0; i <= N; i++) { const t = i / N * 2 - 1; pos.push(t * L, under(t), s * 0.27, t * L, rise(t) + 0.06, s * 0.27); uv.push(t, 0, t, 1); if (i) { const b = i * 2; idx.push(b - 2, b, b - 1, b - 1, b, b + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 0, s); h.add(g, 0x2b4658, M);
      for (let i = 0; i < N; i++) { const t = (i + 0.5) / N * 2 - 1; if (Math.abs(t) > 0.8) continue; const t0 = i / N * 2 - 1; const t1 = (i + 1) / N * 2 - 1; h.add(rod([t0 * L, under(t0), s * 0.285], [t1 * L, under(t1), s * 0.285], 0.014, 0.014, 5), 0xffffff, M, 4, 1.5); }
      for (let i = 0; i <= 10; i++) { const t = i / 5 - 1; h.add(rod([t * L, rise(t) + 0.05, s * 0.27], [t * L, rise(t) + 0.26, s * 0.27], 0.018, 0.018, 5), 0x3a566a, M); if (i) { const q = (i - 1) / 5 - 1; h.add(rod([q * L, rise(q) + 0.23, s * 0.27], [t * L, rise(t) + 0.23, s * 0.27], 0.013, 0.013, 5), 0x3a566a, M); } } }
    { const pos = []; const idx = []; const uv = []; for (let i = 0; i <= N; i++) { const t = i / N * 2 - 1; pos.push(t * L, rise(t) + 0.06, -0.27, t * L, rise(t) + 0.06, 0.27); uv.push(t, 0, t, 1); if (i) { const b = i * 2; idx.push(b - 2, b - 1, b, b - 1, b + 1, b); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0); h.add(g, 0x3d5a6e, M); } h.at = [0, 0, 0, -1]; }
  return { mesh: h.mesh(), houses: list };
}

/** A covered boat. */
export function boat() {
  const h = new Heap(); const N = 14; const pos = []; const idx = []; for (let i = 0; i <= N; i++) { const t = i / N * 2 - 1; const w = 0.21 * Math.pow(Math.max(0, 1 - t * t), 0.6); const y = 0.10 + 0.15 * t ** 4; pos.push(t * 0.82, y, -w, t * 0.82, y, w, t * 0.70, 0, -w * 0.6, t * 0.70, 0, w * 0.6); if (i) { const b = i * 4; const a = b - 4; idx.push(a, b, a + 2, a + 2, b, b + 2, a + 1, a + 3, b + 1, b + 1, a + 3, b + 3, a, a + 1, b, b, a + 1, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); h.add(g, 0x3a5468);
  const hood = new THREE.CylinderGeometry(0.2, 0.2, 0.74, 12, 1, true, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateX(0); hood.rotateX(-Math.PI / 2); h.add(hood, 0x3f8fa0, put(0, 0.22, 0, [1, 0.8, 1]), 1); for (const s of [-1, 1]) { h.add(new THREE.BoxGeometry(0.6, 0.14, 0.01), 0x2a4152, put(0, 0.18, s * 0.185)); for (const x of [-0.12, 0.12]) h.add(new THREE.PlaneGeometry(1, 1), 0xffffff, put(x, 0.185, s * 0.195, [0.085, 0.10, 1], s > 0 ? 0 : Math.PI), 3, 1.3); }
  return h.mesh();
}
