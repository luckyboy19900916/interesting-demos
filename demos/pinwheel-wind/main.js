// 风来了 — a forest clearing in pixels; the wind moves the trees one leaf clump at a time.
// The idea of cutting a crown into clumps that step by whole pixels comes from SpriteCook's
// tutorial "Pixel art trees that move in the wind"; every picture here is drawn by this code.

const Q = new URLSearchParams(location.search);
const STILL = Q.has('still');

// ------------------------------------------------------------------ tiny pixel kit
const fl = Math.floor, rd = Math.round, PI = Math.PI;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
function hash(a, b, c) { let h = Math.imul(a | 0, 374761393) ^ Math.imul((b | 0) + 0x9e37, 668265263) ^ Math.imul((c | 0) + 0x7f4a, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const pack = (r, g, b) => (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
const C = h => { const [r, g, b] = hex(h); return pack(r, g, b); };
const mixC = (u, v, a) => pack(rd((u & 255) + ((v & 255) - (u & 255)) * a), rd(((u >> 8) & 255) + (((v >> 8) & 255) - ((u >> 8) & 255)) * a), rd(((u >> 16) & 255) + (((v >> 16) & 255) - ((u >> 16) & 255)) * a));
function FB(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); const im = x.createImageData(w, h); return { w, h, im, d: new Uint32Array(im.data.buffer) }; }
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const dith = (x, y) => .5 + (hash(x >> 1, y >> 1, 7) - .5) * .55 + (BAYER[(y & 3) * 4 + (x & 3)] - .5) * .25;
function vnoise(x, y, s) { const xi = fl(x), yi = fl(y), fx = x - xi, fy = y - yi, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return lerp(lerp(hash(xi, yi, s), hash(xi + 1, yi, s), ux), lerp(hash(xi, yi + 1, s), hash(xi + 1, yi + 1, s), ux), uy); }
// pick from a ramp with ordered dither: s in 0..1
function ramp(R, s, x, y) { const f = clamp(s, 0, .999) * (R.length - 1); const i = fl(f); return R[Math.min(R.length - 1, i + (f - i > dith(x, y) ? 1 : 0))]; }
const RAMP = a => a.map(C);

// ------------------------------------------------------------------ the world: 420 × 300, seen from above at a slant
const WW = 420, WH = 300;
const WARM = RAMP(['#1c2a1c', '#33401f', '#56602a', '#808430', '#a89c3a', '#cbb64c']);
const COOL = RAMP(['#122019', '#1a2e25', '#26412f', '#36563a', '#4e6c42', '#6a804c']);
const DEEP = RAMP(['#0c1814', '#11201a', '#182b21', '#203628', '#2b4430']);
const GRASS = RAMP(['#16302a', '#1e3e2c', '#2a4e2e', '#3c6430', '#527a34', '#6c9038', '#8aa640']);
const DIRT = RAMP(['#3e2c1c', '#5a4026', '#7a5a32', '#9a7840', '#b8964e']);
const BARK = RAMP(['#24160e', '#3a2414', '#56361e', '#74502c', '#8e6a3c']);
const STONE = RAMP(['#262c2a', '#3a4240', '#545e58', '#717a70', '#8e968a']);
const PINE = RAMP(['#14201a', '#1e3022', '#2c4428', '#3f5c2e', '#587636', '#7a9040', '#9aa848']);
const BIRCH = RAMP(['#5a5a52', '#9a988a', '#cfcbb8', '#ece6d0']);

// blob = union of round bumps; each pixel gets a normal from its nearest bump, so a crown reads as a heap of little cushions
function blob(bumps, R, opt = {}) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y, r] of bumps) { x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); }
  x0 = fl(x0) - 1; y0 = fl(y0) - 1; x1 = Math.ceil(x1) + 1; y1 = Math.ceil(y1) + 1;
  const w = x1 - x0, h = y1 - y0, S = { x: x0, y: y0, w, h, d: new Uint32Array(w * h) };
  const lx = -.55, ly = -.62, lz = .56, seed = opt.seed || 0, top = y0, H = h;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const px = x0 + i + .5, py = y0 + j + .5; let best = -1, bd = 9, bn = null;
    for (let k = 0; k < bumps.length; k++) {
      const [bx, by, br] = bumps[k], e = (bx + by * 7) | 0; const wob = 1 + (hash(fl(px * 2), fl(py * 2), seed + e) - .5) * .28;
      const d = Math.hypot(px - bx, py - by) / (br * wob); if (d < 1 && (bn === null || by > bn[1] || (by === bn[1] && d < bd))) { best = k; bd = d; bn = bumps[k]; }
    }
    if (best < 0) continue;
    const [bx, by, br] = bn, nx = (px - bx) / br, ny = (py - by) / br, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
    const dl = nx * lx + ny * ly + nz * lz;
    let s = dl * .72 + .3 + (dl > .8 ? .08 : 0);
    s += ((hash((i + x0) >> 1, (j + y0) >> 1, seed + 3) - .5) * .2 + (hash(i + x0, j + y0, seed + 4) - .5) * .08) * (opt.calm ? .6 : 1);   // leafy clusters
    s -= Math.pow(clamp((py - top) / H, 0, 1), 1.6) * (opt.ao ?? .3);      // the underside sits in shade
    if (bd > .88) s -= .26;                                                 // rim of each cushion goes dark
    S.d[j * w + i] = ramp(R, s + (opt.lift || 0), x0 + i, y0 + j);
  }
  const D = S.d, dark = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i; if (!D[k]) continue; if ((j < h - 1 && !D[k + w]) || (i < w - 1 && !D[k + 1] && j > h * .35) || (j < h - 2 && !D[k + 2 * w] && hash(i, j, seed) < .5)) dark.push(k); }
  for (const k of dark) D[k] = R[0];
  return S;
}
function bumpsAround(cx, cy, rx, ry, n, r, seed) {
  const B = [[cx, cy, Math.min(rx, ry) * .8]];
  for (let k = 0; k < n; k++) { const a = hash(k, 1, seed) * 2 * PI, q = Math.sqrt(hash(k, 2, seed)); B.push([cx + Math.cos(a) * rx * q * .8, cy + Math.sin(a) * ry * q * .8, r * (.7 + hash(k, 3, seed) * .5)]); }
  return B;
}
function stamp(O, S, dx, dy) { const ox = S.x + dx - VX, oy = S.y + dy - VY; for (let j = 0; j < S.h; j++) { const Y = oy + j; if (Y < 0 || Y >= O.h) continue; for (let i = 0; i < S.w; i++) { const v = S.d[j * S.w + i]; if (!v) continue; const X = ox + i; if (X >= 0 && X < O.w) O.d[Y * O.w + X] = v; } } }
function sprite(x, y, w, h) { return { x, y, w, h, d: new Uint32Array(w * h) }; }
function sp(S, x, y, c) { x = fl(x) - S.x; y = fl(y) - S.y; if (x >= 0 && y >= 0 && x < S.w && y < S.h) S.d[y * S.w + x] = c; }

// ------------------------------------------------------------------ ground: grass, the path, light and shade
const GROUND = FB(WW, WH);
const PATH = [[252, 304], [236, 272], [206, 248], [194, 222], [208, 196], [232, 172], [236, 146], [218, 122], [200, 102], [196, 80]];
function pathDist(x, y) {
  let best = 1e9, wAt = 0;
  for (let k = 0; k + 1 < PATH.length; k++) {
    const [ax, ay] = PATH[k], [bx, by] = PATH[k + 1], vx = bx - ax, vy = by - ay, t = clamp(((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy), 0, 1);
    const d = Math.hypot(x - ax - vx * t, y - ay - vy * t); if (d < best) { best = d; wAt = lerp(ay, by, t); }
  }
  return [best, lerp(5, 15, clamp((wAt - 80) / 220, 0, 1))];
}
const OAK = { x: 172, y: 214, cx: 170, cy: 124, r: 50 }, PINEP = { x: 270, y: 262 }, BIRCHP = { x: 246, y: 128 };
function paintGround() {
  const G = GROUND;
  for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) {
    // a sunny clearing in the middle, darker toward the woods
    const cl = 1 - clamp(Math.hypot((x - 214) / 120, (y - 210) / 110), 0, 1.3);
    let s = .2 + cl * .58 + (vnoise(x / 9, y / 6, 11) - .5) * .3 + (vnoise(x / 3, y / 2, 12) - .5) * .12;
    const shOak = Math.hypot((x - OAK.x + 6) / 62, (y - OAK.y + 8) / 24), shPine = Math.hypot((x - PINEP.x + 10) / 40, (y - PINEP.y + 4) / 14);
    if (shOak < 1) s -= .28 * (shOak < .7 ? 1 : .6); if (shPine < 1) s -= .24 * (shPine < .7 ? 1 : .6);
    let c = ramp(GRASS, s, x, y);
    const [d, w] = pathDist(x, y);
    if (d < w) { let ds = .6 + (vnoise(x / 4, y / 3, 13) - .5) * .3 - (d > w - 2 ? .28 : 0) + (cl - .5) * .35; if (hash(x >> 1, y >> 1, 14) < .05) ds -= .3; c = ramp(DIRT, ds, x, y); }
    else if (d < w + 1.5) c = ramp(GRASS, s - .35, x, y);
    G.d[y * WW + x] = c;
  }
  // grass blades: little upright strokes, lighter in the sun
  for (let i = 0; i < 1500; i++) {
    const x = fl(hash(i, 1, 21) * WW), y = fl(hash(i, 2, 21) * WH), [d, w] = pathDist(x, y); if (d < w + 2) continue;
    const cl = 1 - clamp(Math.hypot((x - 214) / 120, (y - 210) / 110), 0, 1), h = 2 + fl(hash(i, 3, 21) * 2), c = ramp(GRASS, .3 + cl * .55 + hash(i, 4, 21) * .15, x, y);
    for (let k = 0; k < h; k++) { const X = x + (k === h - 1 && hash(i, 5, 21) < .5 ? 1 : 0), Y = y - k; if (Y >= 0) G.d[Y * WW + X] = c; }
  }
}

// ------------------------------------------------------------------ things in the clearing, each a sprite with its own sway
const things = [];   // {S, x, y (base, for sorting), sway(t) -> [dx, dy]}
const CANOPY = [];   // the dark wood across the top
function wood() {
  for (let k = 0; k < 22; k++) {
    const cx = k * 21 - 10 + hash(k, 1, 31) * 10, cy = 18 + hash(k, 2, 31) * 34, r = 20 + hash(k, 3, 31) * 10;
    CANOPY.push({ S: blob(bumpsAround(cx, cy, r, r * .8, 9, r * .45, 40 + k), hash(k, 4, 31) < .35 ? COOL : DEEP, { seed: 40 + k, ao: .5, lift: -.05 }), ph: cx / 60 });
  }
  for (let k = 0; k < 16; k++) {           // a second, lower row with a few warm crowns catching light
    const cx = k * 28 + hash(k, 1, 33) * 12, cy = 62 + hash(k, 2, 33) * 16, r = 14 + hash(k, 3, 33) * 8, warm = hash(k, 4, 33) < .3;
    CANOPY.push({ S: blob(bumpsAround(cx, cy, r, r * .8, 7, r * .5, 60 + k), warm ? WARM : COOL, { seed: 60 + k, ao: .5, lift: warm ? -.18 : -.08 }), ph: cx / 60 });
  }
}
function oak() {
  const T = sprite(OAK.x - 40, OAK.cy - 20, 80, OAK.y - OAK.cy + 34);
  // trunk: smooth bark with a few grooves, flaring into roots at the foot
  for (let y = OAK.cy + 4; y <= OAK.y; y++) {
    const q = (y - OAK.cy - 4) / (OAK.y - OAK.cy - 4), half = 7 + q * 2 + Math.pow(Math.max(0, q - .68) / .32, 2) * 9;
    for (let x = -fl(half); x <= fl(half); x++) {
      const nx = x / half, gr = Math.sin((x + Math.sin(y * .12) * 2.2) * .85);
      const sh = .66 - nx * .42 - (gr > .72 ? .2 : 0) + (hash(x >> 1, y >> 1, 51) - .5) * .12 - (Math.abs(nx) > .85 ? .12 : 0);
      sp(T, OAK.x + x, y, ramp(BARK, sh, OAK.x + x, y));
    }
  }
  const stroke = (ax, ay, bx, by, w0, w1, lift = 0) => { const n = Math.ceil(Math.hypot(bx - ax, by - ay)); for (let k = 0; k <= n; k++) { const t = k / n, x = lerp(ax, bx, t), y = lerp(ay, by, t), w = lerp(w0, w1, t); for (let o = -w; o <= w; o += .5) { const X = rd(x + o), Y = rd(y); sp(T, X, Y, ramp(BARK, .56 - o / w * .3 + lift, X, Y)); } } };
  for (const [dx, ex, ey] of [[-12, -26, 7], [-7, -15, 9], [0, -1, 9], [7, 13, 8], [12, 25, 6]]) stroke(OAK.x + dx, OAK.y - 5, OAK.x + ex, OAK.y + ey, 3.2, .8);
  for (const [ax, ay, bx, by] of [[OAK.x - 3, OAK.cy + 22, OAK.x - 26, OAK.cy - 8], [OAK.x + 3, OAK.cy + 18, OAK.x + 24, OAK.cy - 6], [OAK.x, OAK.cy + 14, OAK.x + 2, OAK.cy - 16]]) stroke(ax, ay, bx, by, 3.6, 1.4, .04);
  things.push({ S: T, y: OAK.y, sway: () => [0, 0] });
  // crown: about fourteen clumps, warm on the sunny left, cool on the right
  const L = [];
  for (let k = 0; k < 15; k++) {
    const a = hash(k, 1, 52) * 2 * PI, q = Math.sqrt(hash(k, 2, 52)), cx = OAK.cx + Math.cos(a) * OAK.r * q * .78, cy = OAK.cy + Math.sin(a) * OAK.r * .72 * q * .78, r = 13 + hash(k, 3, 52) * 6;
    L.push([cx, cy, r, k]);
  }
  L.push([OAK.cx - 30, OAK.cy + 22, 12, 20], [OAK.cx + 32, OAK.cy + 20, 12, 21], [OAK.cx, OAK.cy - 34, 14, 22]);
  L.sort((a, b) => a[1] - b[1]);
  for (const [cx, cy, r, k] of L) {
    const warm = clamp(.75 - (cx - OAK.cx) / OAK.r * .8 - (cy - OAK.cy) / OAK.r * .3 + (hash(k, 4, 52) - .5) * .4, 0, 1);
    const R = warm > .5 ? WARM : COOL;
    const depth = (cy - (OAK.cy - OAK.r)) / (OAK.r * 2), S = blob(bumpsAround(cx, cy, r, r * .85, 5, r * .56, 70 + k), R, { seed: 70 + k, ao: .55, lift: (R === WARM ? -.05 : .04) - depth * .2, calm: 1 });
    const ph = (cx - 100) / 46 + hash(k, 5, 52) * .3;
    things.push({ S, y: OAK.y + 1 + cy * .001, sway: (t, g) => leafStep(t, g, ph, 1 + (1 - depth) * .6) });
  }
}
function pine(P = PINEP, top = 96, sc = 1, seed = 0) {
  const trunk = sprite(P.x - 10, top, 20, P.y - top + 6);
  for (let y = top + 20; y <= P.y + 4; y++) { const half = 2.5 + (y > P.y - 8 ? (y - P.y + 8) * .9 : 0); for (let x = -half; x <= half; x++) { if (y > P.y - 4 && Math.abs(x) > 3 && Math.sin(x * 1.7) < 0) continue; sp(trunk, P.x + x, y, ramp(BARK, .4 - x / half * .3 + (hash(x, y, 61) - .5) * .15, x, y)); } }
  things.push({ S: trunk, y: P.y, sway: () => [0, 0] });
  const tiers = 9;
  for (let k = 0; k < tiers; k++) {
    const q = k / (tiers - 1), y0 = top + q * (P.y - top - 42), w = (8 + q * 30) * sc * (.9 + hash(k + seed, 9, 64) * .2), h = (13 + q * 11) * sc, S = sprite(fl(P.x - w - 3), fl(y0 - 1), Math.ceil(2 * w + 7), Math.ceil(h + 8));
    for (let j = 0; j < S.h; j++) for (let i = 0; i < S.w; i++) {
      const x = S.x + i + .5 - P.x, y = S.y + j + .5 - y0, ax = Math.abs(x) / w;
      const half = w * (.42 + .58 * clamp(y / h, 0, 1)) + Math.sin(y * 1.7 + k) * .8;
      const tip = hash(fl((x + 40) / 3), k, 62), bottom = h + ax * ax * 4 - (tip < .45 ? 4.5 * (1 - tip / .45) : 0) - Math.abs(((x + 40) % 3) - 1.5) * 1.2;
      if (y < 0 || Math.abs(x) > half + 1 || y > bottom) continue;
      let s2 = .6 - x / w * .36 - y / h * .24 + (hash((S.x + i) >> 1, (S.y + j) >> 1, 63) - .5) * .24 + (hash(S.x + i, S.y + j, 65) - .5) * .1;
      if (y > bottom - 2.5) s2 -= .32;                      // the shaded underside
      if (Math.abs(x) > half - 1.5 && x < 0) s2 += .1;      // sunlit outer edge
      S.d[j * S.w + i] = ramp(PINE, s2, S.x + i, S.y + j);
    }
    things.push({ S, y: P.y + 1 + k * .01, sway: (t, g) => leafStep(t, g, (P.x - 100) / 46 + k * .08, .5 + (1 - q) * 1.2) });
  }
}
function tree(x, y, cx, cy, r, warmBias, seed) {
  const T = sprite(x - 20, cy, 40, y - cy + 10);
  for (let yy = cy + 6; yy <= y; yy++) { const q = (yy - cy) / (y - cy), half = 4 + Math.pow(Math.max(0, q - .7) / .3, 2) * 6; for (let i = -fl(half); i <= fl(half); i++) sp(T, x + i, yy, ramp(BARK, .55 - i / half * .4 + (hash(i >> 1, yy >> 1, seed) - .5) * .12, x + i, yy)); }
  things.push({ S: T, y, sway: () => [0, 0] });
  const L = []; for (let k = 0; k < 9; k++) { const a = hash(k, 1, seed) * 2 * PI, q = Math.sqrt(hash(k, 2, seed)); L.push([cx + Math.cos(a) * r * q * .75, cy + Math.sin(a) * r * .7 * q * .75, r * (.3 + hash(k, 3, seed) * .12), k]); }
  L.sort((a, b) => a[1] - b[1]);
  for (const [bx, by, br, k] of L) { const warm = clamp(warmBias - (bx - cx) / r * .7 + (hash(k, 4, seed) - .5) * .4, 0, 1), depth = (by - cy + r) / (2 * r);
    const S = blob(bumpsAround(bx, by, br, br * .85, 5, br * .56, seed + k), warm > .5 ? WARM : COOL, { seed: seed + k, ao: .55, lift: (warm > .5 ? -.06 : .02) - depth * .2, calm: 1 });
    things.push({ S, y: y + 1 + by * .001, sway: (t, g) => leafStep(t, g, (bx - 100) / 46, 1.1) }); }
}
function birch() {
  const B = BIRCHP, T = sprite(B.x - 4, 40, 8, B.y - 40 + 2);
  for (let y = 44; y <= B.y; y++) for (let x = -1; x <= 1; x++) { let c = ramp(BIRCH, .75 - x * .3 + (hash(x, y, 71) - .5) * .2, x, y); if (hash(fl(y / 2), 0, 72) < .22 && x <= 0) c = C('#2a2620'); sp(T, B.x + x, y, c); }
  things.push({ S: T, y: B.y, sway: () => [0, 0] });
  for (let k = 0; k < 6; k++) { const cx = B.x + (hash(k, 1, 73) - .5) * 22, cy = 44 + k * 10 + hash(k, 2, 73) * 6, r = 6 + hash(k, 3, 73) * 3; const S = blob(bumpsAround(cx, cy, r, r * .8, 5, r * .5, 90 + k), WARM, { seed: 90 + k, ao: .3, lift: .06 }); things.push({ S, y: B.y + .5, sway: (t, g) => leafStep(t, g, (cx - 100) / 46, 1.3) }); }
}
function bush(cx, cy, r, R, seed, lift = 0) { const S = blob(bumpsAround(cx, cy, r, r * .7, 9, r * .45, seed), R, { seed, ao: .55, lift }); things.push({ S, y: cy + r * .6, sway: (t, g) => leafStep(t, g, (cx - 100) / 46, .7) }); }
function rock(cx, cy, rx, ry, seed) {
  const S = blob(bumpsAround(cx, cy, rx, ry, 5, Math.min(rx, ry) * .7, seed), STONE, { seed, ao: .5 });
  for (let j = 0; j < S.h; j++) for (let i = 0; i < S.w; i++) { const v = S.d[j * S.w + i]; if (!v) continue; const y = S.y + j; if (y < cy + ry * .05 + (hash(i, seed, 81) - .5) * 5) S.d[j * S.w + i] = ramp(GRASS, .55 + (hash(S.x + i, y, 82) - .5) * .4, S.x + i, y); }
  things.push({ S, y: cy + ry, sway: () => [0, 0] });
}
function flowers(cx, cy, n, col, seed) {
  for (let k = 0; k < n; k++) {
    const x = rd(cx + (hash(k, 1, seed) - .5) * 26), y = rd(cy + (hash(k, 2, seed) - .5) * 14), S = sprite(x - 1, y - 4, 3, 5), c = C(col);
    sp(S, x, y, ramp(GRASS, .5, x, y)); sp(S, x, y - 1, ramp(GRASS, .6, x, y)); sp(S, x, y - 2, c); sp(S, x - 1, y - 2, c); sp(S, x + 1, y - 2, c); sp(S, x, y - 3, c); sp(S, x, y - 2, C('#f4e8a0'));
    things.push({ S, y, sway: (t, g) => leafStep(t, g, (x - 100) / 46 + hash(k, 3, seed), .8) });
  }
}

// one leaf clump's step: whole pixels only, the wave travels left to right
function leafStep(t, g, ph, amp) {
  const u = t * .9 - ph, a = Math.sin(u * 2 * PI) * .5 + .5, A = (.6 + g * 1.9) * amp;
  return [rd(a * A), rd(a * A) >= 2 ? -1 : 0];
}

// ------------------------------------------------------------------ the hedgehog and its pinwheel
const HOG = { x: 206, y: 238 };
function hog(t, spin) {
  const S = sprite(HOG.x - 16, HOG.y - 40, 34, 44), o = C('#140e0a'), X = HOG.x, Y = HOG.y;
  // body: a round brown cushion, spines bristling along the back
  for (let j = -16; j <= 0; j++) for (let i = -13; i <= 10; i++) {
    const nx = (i + 1.5) / 11.5, ny = (j + 7) / 8.5, e = nx * nx + ny * ny; if (e > 1) continue;
    sp(S, X + i, Y + j, ramp(BARK, .62 - nx * .22 - ny * .3 + (((i + j) & 1) ? .08 : -.06), X + i, Y + j));
  }
  for (let k = 0; k <= 16; k++) {
    const a = PI * (1.02 + k / 16 * .9), cx = X - 1.5 + Math.cos(a) * 11.5, cy = Y - 7 + Math.sin(a) * 8.5;
    for (let r = 0; r < 3; r++) sp(S, cx + Math.cos(a - .5) * r, cy + Math.sin(a - .5) * r, ramp(BARK, k & 1 ? .2 : .55, k, r));
  }
  // face: pale, nose to the right
  for (let j = -11; j <= 0; j++) for (let i = 2; i <= 13; i++) { const e = ((i - 7) / 5.6) ** 2 + ((j + 5) / 4.6) ** 2; if (e < 1) sp(S, X + i, Y + j, ramp(DIRT, 1.05 - e * .35 - (j + 5) * .03, X + i, Y + j)); }
  sp(S, X + 13, Y - 6, o); sp(S, X + 14, Y - 6, o); sp(S, X + 13, Y - 5, o);
  sp(S, X + 8, Y - 8, o); sp(S, X + 8, Y - 7, o); sp(S, X + 9, Y - 8, C('#f4f0e0')); sp(S, X + 9, Y - 4, C('#e09080')); sp(S, X + 10, Y - 4, C('#e09080'));
  sp(S, X + 4, Y - 11, ramp(DIRT, .6, 0, 0)); sp(S, X + 5, Y - 11, ramp(DIRT, .75, 1, 0));
  for (const fx of [-6, -5, 4, 5]) sp(S, X + fx, Y + 1, o);
  // paw up, holding the stick
  const px = X + 10, top = Y - 30;
  for (let y = top; y <= Y - 6; y++) sp(S, px, y, C(y & 1 ? '#a07a48' : '#8a6a40'));
  for (const [ix, iy] of [[6, -6], [7, -7], [8, -8], [9, -9], [9, -10], [10, -10]]) sp(S, X + ix, Y + iy, ramp(DIRT, .8, ix, iy));
  // pinwheel: four folded blades, red and cream
  const red = RAMP(['#8a2018', '#c8382a', '#e85a40']), wht = RAMP(['#b8ac90', '#e6dcc4', '#fbf4e2']);
  for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) {
    const r = Math.hypot(i, j); if (r < .6 || r > 8) continue;
    const th = ((Math.atan2(j, i) - spin) % (2 * PI) + 2 * PI) % (2 * PI), b = fl(th / (PI / 2)), u = (th % (PI / 2)) / (PI / 2);
    if (r > 7.6 * (1 - u * .62)) continue;
    sp(S, px + i, top + j, ramp(b & 1 ? wht : red, u > .66 ? .1 : .6 + (1 - r / 8) * .4, i, j));
  }
  sp(S, px, top, C('#f0c040'));
  // outline everything so the little one stands off the path
  const D = S.d, w = S.w, h = S.h, edge = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i; if (D[k]) continue; if ((i > 0 && D[k - 1]) || (i < w - 1 && D[k + 1]) || (j > 0 && D[k - w]) || (j < h - 1 && D[k + w])) edge.push(k); }
  for (const k of edge) D[k] = o;
  return S;
}

// ------------------------------------------------------------------ drifting specks of light
function specks(O, t, g) {
  for (let i = 0; i < 38; i++) {
    const x0 = hash(i, 1, 91) * WW, y0 = hash(i, 2, 91) * WH, x = (x0 + t * (3 + g * 26) + Math.sin(t * .7 + i) * 6) % WW, y = y0 + Math.sin(t * .5 + i * 1.7) * 5;
    const X = fl(x) - VX, Y = fl(y) - VY; if (X < 0 || Y < 0 || X >= O.w || Y >= O.h) continue;
    O.d[Y * O.w + X] = (i % 3) ? C('#e8d070') : C('#fff4b0');
  }
}

// ------------------------------------------------------------------ build and draw
paintGround(); wood(); oak(); pine(); birch();
// the edges of the clearing, seen when the phone is turned sideways
tree(56, 196, 54, 120, 34, .2, 300); tree(372, 170, 376, 98, 32, .5, 320); pine({ x: 92, y: 290 }, 150, .85, 7); pine({ x: 400, y: 296 }, 170, .8, 13);
bush(150, 288, 22, COOL, 101, .06); bush(30, 262, 18, COOL, 106, .02); bush(330, 252, 14, WARM, 107, -.04); bush(108, 226, 10, COOL, 108, .06); bush(320, 120, 12, COOL, 109, .02); bush(132, 270, 14, WARM, 102, -.02); bush(240, 190, 11, COOL, 103, .1); bush(186, 96, 12, COOL, 104, 0); bush(290, 286, 18, COOL, 105, .04);
rock(184, 254, 13, 8, 111); rock(318, 218, 10, 6, 113); rock(70, 252, 8, 5, 114); rock(242, 232, 7, 5, 112);
flowers(172, 230, 6, '#4a6ad8', 121); flowers(300, 240, 5, '#c84a34', 126); flowers(120, 250, 5, '#e0c040', 127); flowers(350, 200, 4, '#f0eee0', 128); flowers(238, 214, 5, '#e0c040', 122); flowers(222, 276, 5, '#c84a34', 123); flowers(182, 188, 4, '#f0eee0', 124); flowers(262, 160, 4, '#4a6ad8', 125);
things.sort((a, b) => a.y - b.y);

let O = null, VX = 0, VY = 0;
const cv = document.getElementById('c'), g2 = cv.getContext('2d');
function fit() {
  const a = innerWidth / innerHeight; let w, h;
  if (a < 1) { h = WH; w = clamp(rd(h * a), 120, WW); VX = rd(212 - w / 2); VY = 0; }
  else { w = 400; h = Math.min(WH, rd(w / a)); VX = rd(212 - w / 2); VY = clamp(58, 0, WH - h); }
  O = FB(w, h); cv.width = w; cv.height = h; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
}
fit(); addEventListener('resize', fit);

function gust(t) { const p = (t % 9) / 9; return p < .5 ? Math.sin(p / .5 * PI) ** 2 : 0; }
function draw(t) {
  const g = gust(t);
  for (let y = 0; y < O.h; y++) O.d.set(GROUND.d.subarray((y + VY) * WW + VX, (y + VY) * WW + VX + O.w), y * O.w);
  for (const c of CANOPY) { const [dx] = leafStep(t, g * .6, c.ph, .6); stamp(O, c.S, dx, 0); }
  const H = hog(t, t * (1.2 + g * 9));
  let hogDone = false;
  for (const th of things) { if (!hogDone && th.y > HOG.y) { stamp(O, H, 0, 0); hogDone = true; } const [dx, dy] = th.sway(t, g); stamp(O, th.S, dx, dy); }
  if (!hogDone) stamp(O, H, 0, 0);
  specks(O, t, g);
}
let t = 0, last = performance.now();
function frame(now) {
  t += Math.min(.1, (now - last) / 1000); last = now;
  // the clumps step at 8 per second, like hand-drawn frames
  draw(STILL ? 2.2 : fl(t * 8) / 8); g2.putImageData(O.im, 0, 0);
  window.__FRAME__ = (window.__FRAME__ || 0) + 1;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
