// The wood itself, as data: a square of forest that repeats for ever. Everything in it is a brush stroke:
// a position, a direction, a width, and which paint it was dipped in. The fog hides the repeat.
export const L = 72; // the square's side, in metres
export const SUN = (() => { const v = [-0.52, 0.36, -0.80]; const n = Math.hypot(...v); return v.map((c) => c / n); })();

let seed = 7;
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const R = (a, b) => a + (b - a) * rnd();
const pick = (a) => a[Math.floor(rnd() * a.length)];

// ---- the lie of the land: sines that fit the square -------------------------------------------------------------
export const HILLS = [[1, 2, 0.4, 0.42], [3, -1, 1.7, 0.26], [2, 4, 4.1, 0.15], [-5, 3, 2.2, 0.08]];
export const height = (x, z) => HILLS.reduce((s, [a, b, p, m]) => s + m * Math.sin((a * x + b * z) * 6.28318530718 / L + p), 0);

// ---- paints: for each kind, a row of colours in shade and a row in sun -----------------------------------------
export const KIND = {};
const PAINT = {
  ground: ['5e3230 66372f 55303a 6d3e36 512d3b 5f3535 744538 4b2a3a 5b3334 683a2e 4a2d3e 7a4a3a 2f4a38 633a38 85402f 583243', 'f2bb38 ee9a28 f6d253 e67f24 f0ad36 f8e07c e7a048 f1c443 df6420 f4c840 e8966a eda030 d64d1c f7d862 c6bc42 efb63a'],
  earth: ['583032 5d3434 52303a 60362f 583032 4f2d38 623b38 573234', 'dd9c3a e2a842 d88e34 e8b54c dc983c d28434 e4a646 de9e3e'],
  bark: ['2b1c28 372632 43303c 231825 4c3a48 312230 54434f 3c2b38', 'd98a62 eeb27c 8d6f7c f6d690 a48aa0 c87d5c 7c6880 e8a062'],
  birch: ['8f8aab a29dbd b4afcb 9a94b4 c0bbd4 8680a2 a9a3c2 b8b3ce', 'f3ead6 fbf4e2 e9dfd8 ded4dc f7eeda fff8e6 efe4d4 e4dade'],
  knot: ['1f1a24 2a222c 241d28 2f2732', '3a2f36 2c2430 443840 32282f'],
  gold: ['b98932 a97a2d c69a3c 9a6a2c d0a845 8f7434 bb8230 c7903a', 'f6dc5c f9e98a f2c646 fbf0a6 efb93e f5d24f f8e373 e9d75a'],
  amber: ['a8602b 98502a b9732f 8a4228 c2813a 7d5a30 a96a35 b0552a', 'f0a540 f6c25a e98a34 f3b24c fad37a e67a2e f1bb5a ecc04e'],
  rust: ['7c2f2a 8f3a2a 6b2730 a04a30 5d2a35 93402c 7a3a3a b05536', 'd9542f e8733a c93d2e f08f4a e0623a b8342f ea7f58 d2a04a'],
  olive: ['4e5a34 5d6a3a 44503a 6b7440 566038 3f4c36 767a44 60683a', 'c7cf52 dfe06a a9b84a ecea86 b7c24c d3d45c 98a848 e2d658'],
  grass: ['2f5a38 3d6a3c 25483a 52783f 33573a 6a4a34 1f4034 446238', 'dff06a f3ee62 b8dd55 fbf59a cfe65a f6da52 9fce52 eef08a'],
  twig: ['4a3540 5a4450 3d2c36 665060', 'a8745c 8c6660 c08a68 7c5c5c'],
  cape: ['0f1c52 13235f 182b70 0c1745 1b3180 101f5a 152869 0a143d', '2551b4 1f46a4 3b78d8 2a59be 5ea6ee 2450b0 88c4f6 3166c8'],
  cloth: ['2a1d22 33242a 241a20 3b2a2e', '5a4038 6b4c3e 4c363a 7a5844'],
  straw: ['a87a3c b5863f 936832 c29548', 'f2cf7a f8e09a e8bd62 fbeab2'],
  band: ['2c1d20 38262a 2c1d20 38262a', '5a3a34 4a3030 5a3a34 4a3030'],
  fox: ['a23a1c b0451f 8f3018 a83e1a', 'ee6a2c f5813a e2561f f79a50'],
  white: ['b9b2bc c6bfc6 ada6b2 cfc8cc', 'fff9ec fdf3e2 fffdf6 f6ecd9'],
  ink: ['1d1719 241c1e 171214 2a2022', '33282a 2c2224 3a2e30 2a2022'],
  duck: ['cf9a1e c08a18 d9a82c b8841c', 'ffe04a ffd62e fff08a ffcb24'],
  beak: ['c85a14 b84e10 d0661c c25412', 'ff9a2e ff8a1e ffac4a f9801a'],
  frog: ['3f7a2c 356c28 4a8630 2f6226', '8fd04a a4dc5a 7cc23e b6e66c'],
  cream: ['b4b08a c0bc96 a8a47e c8c49e', 'fbf6cf f6f0c0 fffbe0 f0e9b4'],
  blush: ['c8706a c8706a c8706a c8706a', 'f59a8e f59a8e f59a8e f59a8e'],
};
Object.keys(PAINT).forEach((k, i) => { KIND[k] = i; });
export const ROWS = Object.keys(PAINT).length * 2;
export const COLS = 16;
/** Which of the three lost colours a paint belongs to, as an alpha: 64 none of them, 128 red, 191 yellow, 255 green. */
function family([r, g, b]) {
  const hi = Math.max(r, g, b); const d = hi - Math.min(r, g, b); if (d < 46 || d / hi < 0.36) return 64;
  const h = hi === r ? ((g - b) / d + 6) % 6 * 60 : hi === g ? ((b - r) / d + 2) * 60 : ((r - g) / d + 4) * 60;
  return h < 25 || h > 320 ? 128 : h < 58 ? 191 : h < 170 ? 255 : 64;
}
/** RGB bytes, and the family in the alpha: row 2k = kind k in shade, row 2k+1 = in sun. */
export function paintbox() {
  const out = new Uint8Array(COLS * ROWS * 4);
  Object.values(PAINT).forEach((pair, k) => pair.forEach((line, s) => {
    const c = line.split(' ');
    for (let i = 0; i < COLS; i++) { const v = parseInt(c[i % c.length], 16); const rgb = [v >> 16, (v >> 8) & 255, v & 255]; out.set([...rgb, family(rgb)], ((k * 2 + s) * COLS + i) * 4); }
  }));
  return out;
}

// ---- strokes -----------------------------------------------------------------------------------------------------
/** A growing list of strokes, kept as flat numbers for the GPU. */
export class Strokes {
  constructor() { this.org = []; this.pos = []; this.axis = []; this.look = []; this.n = 0; }
  /** org: what it belongs to (x, z: wraps as one thing; y: base height). p: offset. a: half the stroke, as a vector.
   *  w: half width. light: 0..1 fixed, or -1 = ask the ground. sway: how far the wind moves it. brush: 0 long 1 leaf 2 dab 3 blade */
  add(org, p, a, w, kind, { light = -1, sway = 0, brush = 0, hue = rnd() } = {}) {
    this.org.push(...org, w); this.pos.push(...p, light); this.axis.push(...a, sway); this.look.push(hue, KIND[kind], brush, rnd()); this.n++;
  }
}

/** Where the trees stand: no two closer than `gap`, across the seam too. */
function scatter(count, gap, avoid = []) {
  const out = [];
  for (let tries = 0; out.length < count && tries < count * 60; tries++) {
    const x = rnd() * L; const z = rnd() * L;
    const near = (o, g) => { let dx = Math.abs(o.x - x); let dz = Math.abs(o.z - z); dx = Math.min(dx, L - dx); dz = Math.min(dz, L - dz); return dx * dx + dz * dz < g * g; };
    if (!out.some((o) => near(o, gap)) && !avoid.some((o) => near(o, o.gap))) out.push({ x, z });
  }
  return out;
}

export function plant(scale = 1) {
  const trees = scatter(430, 1.9, [{ x: 0, z: 0, gap: 5 }, { x: 71, z: 66, gap: 3.4 }, { x: 70.4, z: 61, gap: 2.8 }]);
  const wood = new Strokes(); const crown = new Strokes(); const floor = new Strokes(); const fine = new Strokes(); const tiny = new Strokes();
  for (const t of trees) {
    t.birch = rnd() < 0.2; t.r = t.birch ? R(0.06, 0.12) : (rnd() < 0.22 ? R(0.2, 0.32) : R(0.08, 0.17)); t.h = R(10, 15);
    t.lx = R(-0.07, 0.07); t.lz = R(-0.07, 0.07); t.y = height(t.x, t.z) - 0.15;
    const at = (h) => [t.lx * h, h, t.lz * h]; const org = [t.x, t.y, t.z];
    const rad = (h) => t.r * (1 + 0.5 * Math.exp(-h * 2.2)) * (1 - 0.45 * h / t.h);
    // bark: long dry strokes down the trunk; the sides stick out, which is what makes the edge ragged
    const n = Math.round((t.birch ? 24 : 24 + t.r * 130) * scale);
    for (let i = 0; i < n; i++) {
      const h = Math.pow(rnd(), 1.25) * t.h; const th = rnd() * 6.283; const c = at(h); const r = rad(h);
      const nx = Math.cos(th); const nz = Math.sin(th); const sun = nx * SUN[0] + nz * SUN[2];
      const len = t.birch ? R(0.2, 0.6) : R(0.3, 1.05);
      const light = Math.max(0, Math.min(1, sun > 0.2 ? R(0.2, 1.1) * sun + 0.2 : sun > -0.5 && rnd() < 0.3 ? R(0.5, 1) : R(-0.2, 0.2)));
      wood.add(org, [c[0] + nx * r * 0.97, h, c[2] + nz * r * 0.97], [t.lx * len, len, t.lz * len], R(0.35, 0.75) * Math.min(0.13, r * 0.6), t.birch ? 'birch' : 'bark', { light, brush: 0 });
    }
    if (t.birch) for (let i = 0; i < 12; i++) {
      const h = R(0.3, t.h * 0.7); const th = rnd() * 6.283; const r = rad(h); const l = R(0.04, 0.11);
      wood.add(org, [t.lx * h + Math.cos(th) * r, h, t.lz * h + Math.sin(th) * r], [-Math.sin(th) * l, R(-0.02, 0.02), Math.cos(th) * l], R(0.02, 0.05), 'knot', { light: 0.1, brush: 2 });
    }
    // crown: a few loose clouds of leaves on thin branches
    const base = t.birch ? pick(['gold', 'gold', 'olive']) : pick(['gold', 'amber', 'amber', 'rust', 'rust', 'olive', 'amber']);
    const other = pick(['gold', 'amber', 'rust', 'olive']);
    const clouds = 5 + Math.floor(rnd() * 3);
    for (let k = 0; k < clouds; k++) {
      const h = k === 0 ? t.h - 0.3 : k === 1 ? t.h - 1.6 : 3.0 + Math.pow(rnd(), 1.15) * (t.h - 3.0); const th = rnd() * 6.283; const far = k < 2 ? R(0.1, 0.7) : R(0.5, 2.5) * (1 - 0.35 * h / t.h);
      const cx = t.lx * h + Math.cos(th) * far; const cz = t.lz * h + Math.sin(th) * far; const cr = k < 2 ? R(1.1, 1.5) : R(0.65, 1.25);
      const from = at(Math.max(2.4, h - far * R(0.7, 1.3)));
      for (let i = 0; i < 2; i++) wood.add(org, [(from[0] + cx) / 2 + (i - 0.5) * 0.05, (from[1] + h) / 2, (from[2] + cz) / 2], [(cx - from[0]) / 2, (h - from[1]) / 2, (cz - from[2]) / 2], R(0.02, 0.045), 'twig', { light: R(0, 0.5), brush: 3 });
      const m = Math.round(58 * scale); const kind = rnd() < 0.72 ? base : other;
      for (let i = 0; i < m; i++) {
        const a = rnd() * 6.283; const u = R(-1, 1); const q = Math.cbrt(rnd()) * cr; const s = Math.sqrt(1 - u * u);
        const dx = Math.cos(a) * s * q * 1.25; const dy = u * q * 0.75; const dz = Math.sin(a) * s * q * 1.25;
        const facing = (dx * SUN[0] + dy * SUN[1] + dz * SUN[2]) / cr;
        const l = R(0.045, 0.115); const v = [R(-1, 1), R(-1, 0.6), R(-1, 1)]; const nn = Math.hypot(...v) || 1;
        crown.add(org, [cx + dx, h + dy, cz + dz], v.map((c) => c / nn * l), l * R(0.4, 0.62), kind, { light: Math.max(0, Math.min(1, 0.5 + facing * 0.75 + R(-0.3, 0.3))), sway: 0.05, brush: rnd() < 0.7 ? 1 : 2 });
      }
    }
  }
  // saplings: a handful of big bright leaves on a bent twig
  for (const s of scatter(210, 1.2, [{ x: 0, z: 0, gap: 3.2 }, { x: 0, z: 4, gap: 2.5 }])) {
    const y = height(s.x, s.z); const org = [s.x, y, s.z]; const tall = R(0.5, 1.5); const kind = pick(['gold', 'amber', 'rust', 'gold', 'olive', 'amber']); const lean = [R(-0.35, 0.35), R(-0.35, 0.35)];
    for (let i = 0; i < 4; i++) { const l = tall * R(0.35, 0.55); wood.add(org, [lean[0] * l, l, lean[1] * l], [lean[0] * l + R(-0.12, 0.12), l, lean[1] * l + R(-0.12, 0.12)], 0.011, 'twig', { light: R(0, 0.6), brush: 3 }); }
    for (let i = 0, m = 9 + Math.floor(rnd() * 15); i < m; i++) {
      const h = tall * R(0.35, 1.15); const a = rnd() * 6.283; const q = R(0.05, 0.5); const l = R(0.05, 0.10); const v = [R(-1, 1), R(-0.7, 0.9), R(-1, 1)]; const nn = Math.hypot(...v);
      crown.add(org, [lean[0] * h * 1.2 + Math.cos(a) * q, h, lean[1] * h * 1.2 + Math.sin(a) * q], v.map((c) => c / nn * l), l * R(0.42, 0.6), kind, { light: rnd() < 0.72 ? R(0.55, 1) : R(0, 0.4), sway: 0.03, brush: 1 });
    }
  }
  // tufts of grass, lime where the sun gets in
  for (const s of scatter(760, 0.5)) {
    const y = height(s.x, s.z); const org = [s.x, y, s.z]; const big = R(0.6, 1.3);
    for (let i = 0, m = 7 + Math.floor(rnd() * 8); i < m; i++) {
      const a = rnd() * 6.283; const t = R(0.25, 0.95); const l = R(0.09, 0.22) * big; const v = [Math.cos(a) * t, 1, Math.sin(a) * t]; const nn = Math.hypot(...v); const u = v.map((c) => c / nn * l); const q = R(0, 0.16);
      crown.add(org, [u[0] + Math.cos(a) * q, u[1], u[2] + Math.sin(a) * q], u, R(0.012, 0.034) * big, 'grass', { sway: 0.02, brush: 3 });
    }
  }
  // the floor: big strokes everywhere, small ones near the reader
  const lay = (list, n, side, l0, l1, kindOf) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.283; const l = R(l0, l1);
      list.add([rnd() * side, 0, rnd() * side], [0, R(0.0, 0.02), 0], [Math.cos(a) * l, R(-0.05, 0.16) * l, Math.sin(a) * l], l * R(0.2, 0.42), kindOf(), { brush: rnd() < 0.5 ? 0 : rnd() < 0.55 ? 2 : 1 });
    }
  };
  lay(floor, Math.round(46000 * scale), L, 0.17, 0.36, () => 'ground');
  lay(fine, Math.round(38000 * scale), 28, 0.075, 0.17, () => 'ground');
  lay(tiny, Math.round(19000 * scale), 12, 0.035, 0.085, () => 'ground');
  return { trees, wood, crown, floor, fine, tiny };
}

/** Light on the forest floor, seen from above: long patches of sun, cut by the shadow of every trunk. */
export function lightmap(trees, size = 1024) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const q = c.getContext('2d'); const k = size / L; const ang = Math.atan2(-SUN[2], -SUN[0]);
  q.fillStyle = '#000'; q.fillRect(0, 0, size, size);
  const wrap = (x, z, draw) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { q.save(); q.translate((x + i * L) * k, (z + j * L) * k); q.rotate(ang); q.scale(k, k); draw(); q.restore(); } };
  const patch = (n, colour, l0, l1, w0, w1) => {
    for (let i = 0; i < n; i++) {
      const x = rnd() * L; const z = rnd() * L; const len = R(l0, l1); const wide = R(w0, w1);
      const bits = Array.from({ length: 12 }, () => [R(-1, 1) * len * 0.7, R(-1, 1) * wide * 0.7, R(0.2, 0.5) * len, R(0.2, 0.6) * wide]);
      wrap(x, z, () => { q.fillStyle = colour; for (const [bx, by, bl, bw] of bits) { q.beginPath(); q.ellipse(bx, by, bl, bw, 0, 0, 6.3); q.fill(); } });
    }
  };
  patch(430, '#fff', 2.5, 7, 0.7, 1.9);
  patch(190, '#000', 1.2, 4.6, 0.25, 0.9);
  for (const t of trees) if (t.r > 0.1) wrap(t.x, t.z, () => {
    q.fillStyle = 'rgba(0,0,0,.92)'; q.beginPath(); q.moveTo(-0.2, -t.r * 1.5); q.lineTo(11, -t.r * 0.5); q.lineTo(11, t.r * 0.5); q.lineTo(-0.2, t.r * 1.5); q.fill();
  });
  return c;
}

/** Four brushes side by side: how much paint (alpha) and how thick it lies (grey). */
export function brushes() {
  const W = 256; const H = 128; const c = document.createElement('canvas'); c.width = W * 4; c.height = H; const q = c.getContext('2d');
  const hair = (n, x0, half, i, end, thick = 3) => {
    for (let k = 0; k < n; k++) {
      const v = -1 + 2 * (k + rnd()) / n; const [a, b] = end(v); const g = Math.round(R(88, 168));
      q.strokeStyle = `rgb(${g},${g},${g})`; q.lineWidth = thick * R(0.8, 1.5); q.beginPath(); q.moveTo(i * W + a, 64 + v * half); q.lineTo(i * W + b, 64 + v * half + R(-2, 2)); q.stroke();
    }
  };
  q.lineCap = 'butt';
  hair(46, 0, 50, 0, (v) => [R(4, 52) + 26 * v * v, 252 - Math.pow(rnd(), 1.4) * 110 - 24 * v * v], 2.3);
  hair(70, 0, 52, 1, (v) => { const s = Math.sqrt(Math.max(0, 1 - Math.abs(v) ** 1.5)); return [128 - 116 * s + R(-5, 5), 128 + 118 * s + R(-18, 6)]; });
  hair(54, 0, 54, 2, (v) => [R(8, 34) + 18 * v * v, 248 - Math.pow(rnd(), 1.4) * 60 - 22 * v * v], 2.9);
  hair(80, 0, 46, 3, (v) => [R(4, 12), 12 + 240 * Math.pow(1 - Math.abs(v), 0.75)]);
  return c;
}
