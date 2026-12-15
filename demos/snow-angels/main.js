// 《雪地里长出了翅膀》 - a snowy night under a two-headed street lamp. Two friends lie in the snow; the child helps each of them sweep their arms and legs, asks the lamp to shine brighter, pulls them up by the hands, and then they look back: the snow has grown two pairs of wings. After a pixel picture made with Canvas, shown on X by @dmitri_builds; the drawing and the code here are our own.
import * as sound from './sound.js';

const q = new URLSearchParams(location.search); const $ = (id) => document.getElementById(id); const auto = q.has('auto'); const still = q.has('still');
const screen = $('c'); const sc = screen.getContext('2d'); const low = document.createElement('canvas'); const lc = low.getContext('2d');
const soft = (t) => t * t * (3 - 2 * t); const mix = (a, b, t) => a + (b - a) * t; const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; const R = (a, b) => a + Math.random() * (b - a);

// ---- the colours: one ramp from the dark blue night to the lamp's gold, and the clothes ------------------------------------------------------------------
const RAMP = ['0d1119', '141a24', '1b2230', '252a33', '3a3327', '5e4420', '8c621e', 'b88526', 'd9a334', 'edc45a', 'f6dc94'].map((h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4), 16)]);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47);
const KIDS = [
  { coat: [150, 46, 36], dark: [92, 26, 22], hat: [214, 196, 166], pom: [236, 222, 196], legs: [60, 40, 36], hand: [44, 28, 24] },
  { coat: [48, 66, 118], dark: [28, 38, 74], hat: [186, 82, 46], pom: [222, 128, 80], legs: [40, 40, 50], hand: [30, 28, 36] },
];

// ---- the place, in design units: a square about 300 across, like the picture it comes from ------------------------------------------------------------
const LAMP = { x: 148, y: 192 }; const TOP = { x: 153, y: 60 }; const GLOBES = [{ x: 136, y: 86 }, { x: 168, y: 77 }];
const SNOWMAN = { x: 80, y: 112 }; const REST = [{ x: 102, y: 190, a: -0.78, ra: 0.64, rl: 0.26 }, { x: 178, y: 206, a: -0.28, ra: 0.40, rl: 0.09 }]; const UP = [{ x: 84, y: 226 }, { x: 214, y: 238 }];
const PATHS = [[[300, 162], [262, 138], [222, 112], [196, 96], [178, 70]], [[70, 330], [100, 290], [128, 262], [156, 246], [196, 252]], [[118, 214], [130, 230], [148, 238], [170, 236]]];
/** How much of the lamp's light falls on a spot of ground. */
function light(x, y, k = 1) { const dx = x - 146; const dy = (y - 188) * 1.25; const pool = Math.exp(-(dx * dx + dy * dy) / (2 * 88 * 88)); const ex = x - 146; const ey = (y - 196) * 1.6; const near = Math.exp(-(ex * ex + ey * ey) / (2 * 40 * 40)); return clamp((pool * 1.0 + near * 0.08) * k, 0, 1.05); }
/** Light in the air under the globes, where falling snow glitters most. */
const beam = (x, y) => { let b = 0; for (const g of GLOBES) { const t = y - g.y; if (t < 0 || t > 115) continue; const r = 5 + t * 0.30; b += Math.exp(-((x - g.x - t * (g.x - 146) * -0.002) ** 2) / (2 * r * r)) * (1 - t / 115); } return b; };
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, y) { const i = Math.floor(x); const j = Math.floor(y); const fx = x - i; const fy = y - j; const u = fx * fx * (3 - 2 * fx); const v = fy * fy * (3 - 2 * fy); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); }
const segDist = (px, py, ax, ay, bx, by) => { const vx = bx - ax; const vy = by - ay; const t = clamp(((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy)); return Math.hypot(px - ax - vx * t, py - ay - vy * t); };

// ---- the view: which part of the place the screen shows, and how many pixels the picture has ---------------------------------------------------------------
let W = 1; let H = 1; let BW = 1; let BH = 1; let K = 1; let OX = 0; let OY = 0; let base = null; let lit = null; let frame = null;
const toB = (x, y) => [(x - OX) * K, (y - OY) * K]; const toCss = (x, y) => [(x - OX) * K * W / BW, (y - OY) * K * H / BH]; const fromCss = (x, y) => [x * BW / W / K + OX, y * BH / H / K + OY];
function size() {
  W = innerWidth; H = innerHeight; const dpr = Math.min(devicePixelRatio || 1, 3); screen.width = Math.round(W * dpr); screen.height = Math.round(H * dpr); screen.style.width = W + 'px'; screen.style.height = H + 'px';
  const px = Math.max(1.4, Math.min(W, H) / 250); BW = Math.round(W / px); BH = Math.round(H / px); low.width = BW; low.height = BH;
  if (W < H) { K = BW / 178; OX = 56; OY = 176 - BH / K / 2; } else { K = BH / 214; OY = 66; OX = 146 - BW / K / 2; }
  paint(); dirty = true; if (still) draw(0);
}
/** The still part of the picture, worked out once per size: snow with its grain, the lamp's pool of light, paths, parked cars, pines, bare branches and the lamp post. */
function paint() {
  seed = 7; base = new Uint8ClampedArray(BW * BH * 4); lit = new Float32Array(BW * BH); const idx = new Float32Array(BW * BH);
  for (let by = 0; by < BH; by++) for (let bx = 0; bx < BW; bx++) {
    const x = bx / K + OX; const y = by / K + OY; const L = light(x, y); let v = 0.11 + 0.05 * noise(x * 0.09, y * 0.09) + 0.03 * noise(x * 0.5, y * 0.5) + L * (0.68 + 0.12 * noise(x * 0.2 + 9, y * 0.2));
    for (const p of PATHS) { let d = 1e9; for (let i = 1; i < p.length; i++) d = Math.min(d, segDist(x, y, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1])); if (d < 5.5) v -= 0.06 * (1 - d / 5.5) * (0.6 + L); if (d < 4.5 && hash(Math.round(x / 3.2), Math.round(y / 3.2)) > 0.55) v -= 0.055 * (0.5 + L); if (d > 5.5 && d < 7) v += 0.05 * (0.4 + L); }
    { const k = (x - 196) * 0.62 - (y + 36) * 0.78; if (k > 0 && k < 5) v += 0.07; else if (k >= 5 && k < 7) v -= 0.06; }
    // drifts and hollows a little darker than the rest, far from the lamp the snow is blue
    v -= 0.04 * noise(x * 0.03 + 3, y * 0.03); idx[by * BW + bx] = v; lit[by * BW + bx] = L;
  }
  const at = (x, y) => { const [bx, by] = toB(x, y); return [Math.round(bx), Math.round(by)]; };
  const dot = (bx, by, v, r = 0) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const X = bx + i; const Y = by + j; if (X >= 0 && Y >= 0 && X < BW && Y < BH && i * i + j * j <= r * r + r) idx[Y * BW + X] = v; } };
  const line = (ax, ay, bx2, by2, v, w = 0, rise = 0) => { const [x0, y0] = at(ax, ay); const [x1, y1] = at(bx2, by2); const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= n; i++) { const t = i / n; dot(Math.round(mix(x0, x1, t)), Math.round(mix(y0, y1, t)), v + rise * light(mix(ax, bx2, t), mix(ay, by2, t)), Math.round(w * K)); } };
  // parked cars at the top left: dark bodies under a cap of snow
  for (const [cx, cy, a] of [[58, 24, -0.42], [14, 54, -0.42], [92, -8, -0.42]]) {
    const ca = Math.cos(a); const sa = Math.sin(a); const [bx0, by0] = at(cx - 30, cy - 30); const [bx1, by1] = at(cx + 30, cy + 30);
    for (let by = Math.max(0, by0); by < Math.min(BH, by1); by++) for (let bx = Math.max(0, bx0); bx < Math.min(BW, bx1); bx++) { const x = bx / K + OX - cx; const y = by / K + OY - cy; const u = x * ca + y * sa; const w = -x * sa + y * ca; const box = Math.max(Math.abs(u) - 21, Math.abs(w) - 9); if (box < 0) { const roof = Math.max(Math.abs(u) - 9, Math.abs(w) - 6.5); const glass = Math.max(Math.abs(u - 1) - 12, Math.abs(w) - 7.6); idx[by * BW + bx] = roof < 0 ? 0.30 + 0.05 * noise(x, y) : glass < 0 ? 0.07 : box > -1.6 ? 0.02 : 0.24 + 0.04 * noise(x * 0.7, y * 0.7) - (w > 5 ? 0.08 : 0); } }
  }
  // pines at the top right, seen from above: dark stars of branches with snow on them
  for (const [px, py, r] of [[236, 20, 26], [276, 44, 22], [300, 8, 28], [214, -14, 22], [326, 74, 24], [-26, -18, 26]]) {
    const [bx0, by0] = at(px - r, py - r); const [bx1, by1] = at(px + r, py + r);
    for (let by = Math.max(0, by0); by < Math.min(BH, by1); by++) for (let bx = Math.max(0, bx0); bx < Math.min(BW, bx1); bx++) { const x = bx / K + OX - px; const y = by / K + OY - py; const d = Math.hypot(x, y); const t = Math.atan2(y, x); const edge = r * (0.72 + 0.22 * Math.abs(Math.sin(t * 4.5 + px)) + 0.08 * noise(t * 6, px)); if (d < edge) idx[by * BW + bx] = (noise(x * 0.35 + px, y * 0.35) > 0.62 ? 0.20 : 0.05) + 0.03 * (1 - d / edge); }
  }
  // the lamp's shadow side of the post, and little bare trees
  const twig = (x, y, a, len, depth, v) => { if (depth === 0 || len < 2) return; const x2 = x + Math.cos(a) * len; const y2 = y + Math.sin(a) * len; line(x, y, x2, y2, v, depth > 3 ? 0.55 : 0, 0.12); twig(x2, y2, a - 0.42 - rnd() * 0.3, len * 0.68, depth - 1, v); twig(x2, y2, a + 0.38 + rnd() * 0.3, len * 0.66, depth - 1, v); if (rnd() > 0.5) twig(x2, y2, a + (rnd() - 0.5) * 0.4, len * 0.6, depth - 1, v); };
  twig(-6, 300, -0.95, 34, 6, 0.04); twig(-20, 262, -0.55, 26, 5, 0.04); twig(40, 330, -1.25, 30, 6, 0.04); twig(198, 66, -1.7, 9, 4, 0.10); twig(254, 100, -1.5, 10, 4, 0.10); twig(-14, 150, -0.3, 14, 4, 0.06); twig(312, 250, -2.6, 22, 5, 0.05);
  // the post: dark, with a lit edge on the side the globes are; two curved arms at the top
  line(LAMP.x, LAMP.y, TOP.x, TOP.y, 0.05, 1.4); line(LAMP.x + 1.3, LAMP.y, TOP.x + 1.3, TOP.y, 0.22, 0.4, 0.3); dot(...at(LAMP.x, LAMP.y + 1), 0.04, Math.round(2.2 * K));
  const arm = (gx, gy, s) => { let px = TOP.x; let py = TOP.y; for (let i = 1; i <= 10; i++) { const t = i / 10; const x = mix(TOP.x, gx, t); const y = mix(TOP.y, gy - 6, t) - Math.sin(t * Math.PI) * 6 * s; line(px, py, x, y, 0.12, 0.3); px = x; py = y; } line(px, py, gx, gy - 4, 0.12, 0.2); };
  arm(GLOBES[0].x, GLOBES[0].y, 1); arm(GLOBES[1].x, GLOBES[1].y, 0.6); dot(...at(TOP.x, TOP.y - 2), 0.14, Math.round(0.9 * K));
  for (let i = 0; i < BW * BH; i++) { const bx = i % BW; const by = (i / BW) | 0; const k = clamp(Math.round(idx[i] * 10 + BAYER[(by & 3) * 4 + (bx & 3)] * 0.8 + (hash(bx, by) - 0.5) * 0.35), 0, 10); const c = RAMP[k]; base[i * 4] = c[0]; base[i * 4 + 1] = c[1]; base[i * 4 + 2] = c[2]; base[i * 4 + 3] = 255; }
  // the post, solid: dark, with a warm edge on the lit side
  const solid = (ax, ay, bx2, by2, c, w) => { const [x0, y0] = at(ax, ay); const [x1, y1] = at(bx2, by2); const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= n; i++) for (let j = 0; j < w; j++) { const X = Math.round(mix(x0, x1, i / n)) + j; const Y = Math.round(mix(y0, y1, i / n)); if (X >= 0 && Y >= 0 && X < BW && Y < BH) base.set(c, (Y * BW + X) * 4); } };
  const pw = Math.max(2, Math.round(1.8 * K)); solid(LAMP.x - 0.6, LAMP.y, TOP.x - 0.6, TOP.y, [22, 26, 30, 255], pw); solid(LAMP.x - 0.6 + pw / K, LAMP.y, TOP.x - 0.6 + pw / K, TOP.y, [120, 92, 44, 255], 1);
  frame = new ImageData(BW, BH);
}

// ---- the two friends, the snowman, the wings they leave, and the falling snow --------------------------------------------------------------------------
const kids = REST.map((r, i) => ({ i, x: r.x, y: r.y, a: r.a, arms: r.ra, legs: r.rl, swing: 0, sweeps: 0, deep: 0, up: 0, walk: 0, bob: 0, glad: 0, face: 0 }));
const man = { wave: 0, glad: 0 }; let lampK = 1; let flare = 0; let wings = 0; let dirty = true; const masks = [null, null];
/** Where a kid's shoulder and hip are, and which way is “up the body”. */
const frameOf = (k) => { const ca = Math.cos(k.a); const sa = Math.sin(k.a); return { ux: sa, uy: -ca, wx: ca, wy: sa }; };
const ARM = 11; const LEG = 12.5; const SC = 1.3; // the friends are drawn a little bigger than in the picture, so small fingers find them
/** Distance from a point (body coordinates u along, w across) to a kid lying down; negative inside. Also which part it is. */
function lying(u, w, k) {
  let d = Math.hypot(Math.max(0, Math.abs(u - 1.5) - 6.5), w) - 5.2; let part = 0; // coat
  const head = Math.hypot(u - 13, w) - 4.3; if (head < d) { d = head; part = u > 13.4 ? 2 : 3; } // hat, face
  const pom = Math.hypot(u - 17.6, w) - 1.8; if (pom < d) { d = pom; part = 4; }
  for (const s of [-1, 1]) {
    const ax = Math.cos(k.arms * Math.PI); const ay = Math.sin(k.arms * Math.PI) * s; const ex = 6 - ax * ARM; const ey = 4 * s + ay * ARM; const dArm = segDist(u, w, 6, 4 * s, ex, ey) - 2.1; if (dArm < d) { d = dArm; part = 0; } const mit = Math.hypot(u - ex, w - ey) - 2.4; if (mit < d) { d = mit; part = 5; }
    const lx = Math.cos(k.legs * 1.2); const ly = Math.sin(k.legs * 1.2) * s; const fx = -5 - lx * LEG; const fy = 2.6 * s + ly * LEG; const dLeg = segDist(u, w, -5, 2.6 * s, fx, fy) - 2.5; if (dLeg < d) { d = dLeg; part = 6; } const boot = Math.hypot(u - fx, w - fy) - 2.7; if (boot < d) { d = boot; part = 5; }
  }
  return [d, part];
}
/** The hollow a kid leaves: the body, and a fan wherever the arms and legs have swept. */
function hollow(u, w) {
  let d = Math.hypot(Math.max(0, Math.abs(u - 2) - 8), w) - 6.4; d = Math.min(d, Math.hypot(u - 13.5, w) - 5.4);
  for (const s of [-1, 1]) {
    const pu = u - 6; const pw = (w - 4 * s) * s; const r = Math.hypot(pu, pw); const t = Math.atan2(pw, -pu) / Math.PI; const fan = Math.max(r - ARM - 2.6 - 2.2 * Math.abs(Math.sin(t * Math.PI * 4.5)), Math.max(0.10 - t, t - 0.95) * r * 2.4); d = Math.min(d, fan); // a scalloped edge, like feathers
    const qu = u + 5; const qw = (w - 2.6 * s) * s; const r2 = Math.hypot(qu, qw); const t2 = Math.atan2(qw, -qu); const leg = Math.max(r2 - LEG - 3.4, Math.max(0.0 - t2, t2 - 0.66) * r2 * 2.4); d = Math.min(d, leg);
  }
  return d;
}
/** Which pixels a kid's wings press down, and by how much; worked out again only while they are being swept. */
function mask(k) {
  const P = REST[k.i]; const f = frameOf(P); const [cx, cy] = toB(P.x, P.y); const R0 = Math.ceil(26 * SC * K); const out = [];
  for (let by = Math.max(0, Math.floor(cy - R0)); by < Math.min(BH, cy + R0); by++) for (let bx = Math.max(0, Math.floor(cx - R0)); bx < Math.min(BW, cx + R0); bx++) {
    const x = (bx + 0.5) / K + OX - P.x; const y = (by + 0.5) / K + OY - P.y; const u = (x * f.ux + y * f.uy) / SC; const w = (x * f.wx + y * f.wy) / SC; const d = hollow(u, w) * SC; if (d >= 2.2) continue;
    // light comes from the lamp: the edge of the hollow nearest the lamp is in shadow, the far edge catches the light, and pushed-up snow makes a bright ridge round it
    const lx = LAMP.x - P.x - x; const ly = LAMP.y - 30 - P.y - y; const l = Math.hypot(lx, ly) || 1; const sx = x + lx / l * 2.2; const sy = y + ly / l * 2.2; const ds = hollow((sx * f.ux + sy * f.uy) / SC, (sx * f.wx + sy * f.wy) / SC) * SC;
    let feather = 0; for (const sd of [-1, 1]) { const pu = u - 6; const pw = (w - 4 * sd) * sd; const r = Math.hypot(pu, pw); const t = Math.atan2(pw, -pu) / Math.PI; if (pw > 0 && r > 6 && t > 0.12 && t < 0.93 && Math.abs(Math.sin(t * Math.PI * 4.5)) < 0.16) feather = 1; }
    out.push(by * BW + bx, d < 0 ? (ds > 0 ? 0.42 : feather ? 0.92 : d > -1.6 ? 0.78 : 0.62) : d < 1.1 ? 1.30 : 1.12);
  }
  return out;
}
const flakes = []; function snowfall(n) { for (let i = 0; i < n; i++) flakes.push({ x: Math.random(), y: Math.random(), v: R(0.022, 0.06), s: R(0, 6.28), big: Math.random() < 0.16, gold: 0 }); }
snowfall(still ? 900 : 760);
const put = (i, r, g, b) => { frame.data[i] = r; frame.data[i + 1] = g; frame.data[i + 2] = b; };
const add = (i, r, g, b, a) => { const d = frame.data; d[i] = Math.min(255, d[i] + r * a); d[i + 1] = Math.min(255, d[i + 1] + g * a); d[i + 2] = Math.min(255, d[i + 2] + b * a); };
/** Draw something by its distance function over a box of pixels: `fn(x, y)` (design units, relative to the box centre) returns [distance, colour] or null. */
function shape(cx, cy, r, fn) { const [bx0, by0] = toB(cx - r, cy - r); const [bx1, by1] = toB(cx + r, cy + r); for (let by = Math.max(0, Math.floor(by0)); by < Math.min(BH, by1); by++) for (let bx = Math.max(0, Math.floor(bx0)); bx < Math.min(BW, bx1); bx++) { const c = fn((bx + 0.5) / K + OX - cx, (by + 0.5) / K + OY - cy); if (c) put((by * BW + bx) * 4, c[0], c[1], c[2]); } }
/** Clothes under the lamp: warmer and brighter the nearer it is; a darker edge all round so they read at a glance. */
const tint = (c, L, edge) => { const k = (0.26 + 0.62 * Math.min(1, L) * lampK) * (edge ? 0.6 : 1); return [c[0] * k * 1.16, c[1] * k * 0.98, c[2] * k * 0.72]; };
function drawKid(k) {
  const L = light(k.x, k.y); const P = KIDS[k.i];
  if (k.up < 0.5) {
    const f = frameOf(k);
    { const lx = LAMP.x - k.x; const ly = LAMP.y - 40 - k.y; const l = Math.hypot(lx, ly); const ox = -lx / l * 1.8; const oy = -ly / l * 1.8; const [bx0, by0] = toB(k.x - 30, k.y - 30); const [bx1, by1] = toB(k.x + 30, k.y + 30); for (let by = Math.max(0, Math.floor(by0)); by < Math.min(BH, by1); by++) for (let bx = Math.max(0, Math.floor(bx0)); bx < Math.min(BW, bx1); bx++) { const x = (bx + 0.5) / K + OX - k.x - ox; const y = (by + 0.5) / K + OY - k.y - oy; const [d] = lying((x * f.ux + y * f.uy) / SC, (x * f.wx + y * f.wy) / SC, k); if (d < 0.6) { const i = (by * BW + bx) * 4; frame.data[i] *= 0.55; frame.data[i + 1] *= 0.55; frame.data[i + 2] *= 0.62; } } } const lift = soft(clamp(k.up * 2)); // sitting up: the body shortens towards the feet
    shape(k.x, k.y, 24 * SC, (x, y) => { const u = (x * f.ux + y * f.uy) / SC / (1 - lift * 0.35) + lift * 4; const w = (x * f.wx + y * f.wy) / SC; const [d0, part] = lying(u, w, k); const d = d0 * SC; if (d > 0) return null; const edge = d > -0.9; const c = part === 2 || part === 4 ? (part === 4 ? P.pom : P.hat) : part === 3 ? [226, 178, 140] : part === 5 ? P.hand : part === 6 ? P.legs : (w > 2.2 && part === 0 ? P.coat.map((v) => v * 1.18) : P.coat); return tint(c, L, edge && part !== 3); });
  } else {
    // standing, seen from above and in front: a little round shadow, boots, coat, a face under the hat
    const b = Math.abs(Math.sin(k.bob)) * 1.4; const t = soft(clamp((k.up - 0.5) * 2));
    shape(k.x, k.y - 8 * SC, 18 * SC, (X, Y) => {
      const x = X / SC; const y = Y / SC; const sh = Math.hypot(x / 1.6, (y - 8) * 1.1) - 4.6; const feet = Math.min(Math.hypot(x - 2.2, y - 7) - 1.9, Math.hypot(x + 2.2, y - 7) - 1.9); const coat = Math.hypot(Math.max(0, Math.abs(x) - 2.6), Math.max(0, Math.abs(y + 0.5 + b) - 4.2)) - 2.3; const head = Math.hypot(x, y + 8.2 + b) - 3.4; const hat = Math.hypot(x, y + 9.6 + b) - 3.5; const pom = Math.hypot(x, y + 13.2 + b) - 1.3;
      const armL = segDist(x, y + b, -4.8, -2.5, -6.2 - k.glad * 2, 2 - k.glad * 7) - 1.6; const armR = segDist(x, y + b, 4.8, -2.5, 6.2 + k.glad * 2, 2 - k.glad * 7) - 1.6;
      if (pom < 0) return tint(P.pom, L, pom > -0.6); if (hat < 0 && y + 9.6 + b < 0.8) return tint(P.hat, L, hat > -0.7); if (head < 0) return tint([226, 178, 140], L, head > -0.6);
      if (Math.min(coat, armL, armR) < 0) return tint(Math.min(armL, armR) < coat ? P.coat.map((v) => v * 0.9) : P.coat, L, Math.min(coat, armL, armR) > -0.8); if (feet < 0) return tint(P.hand, L, false);
      if (sh < 0 && t > 0) return null; return null;
    });
  }
}
function drawMan() {
  const L = light(SNOWMAN.x, SNOWMAN.y) + 0.12; const w = Math.sin(man.wave * 9) * 0.5 * clamp(man.wave);
  shape(SNOWMAN.x, SNOWMAN.y - 6, 18, (x, y) => {
    const body = Math.hypot(x, (y - 4) * 1.05) - 5.6; const head = Math.hypot(x, y + 4.5) - 3.8; const hat = Math.hypot(x / 1.2, y + 8.2) - 2.6; const nose = segDist(x, y, 0.8, -4.4, 3.4, -4.0) - 0.6; const scarf = Math.abs(y + 0.9) < 1.1 && Math.abs(x) < 4.2;
    const a1 = segDist(x, y, -5, 1, -11, -3 + w * 6) - 0.55; const a2 = segDist(x, y, 5, 1, 11, -3 - w * 6) - 0.55; const eye = Math.hypot(Math.abs(x) - 1.3, y + 5.2) - 0.6;
    if (hat < 0 && y < -7.2) return tint([168, 50, 40], L, hat > -0.5); if (nose < 0) return tint([226, 120, 40], L, false); if (eye < 0 && head < 0) return [30, 26, 30]; if (scarf && body < 1) return tint([176, 52, 42], L, false);
    if (head < 0 || body < 0) { const e = Math.min(head, body) > -0.8; return tint(man.glad > 0 && Math.min(head, body) < -2 ? [255, 246, 222] : [236, 230, 214], L, e); } if (Math.min(a1, a2) < 0) return [52, 36, 28]; return null;
  });
}
function draw(dt) {
  if (!frame) return; const d = frame.data; d.set(base);
  // the wings: pressed-down snow, a ridge round the edge; at the end they glow
  for (const k of kids) { if (k.deep <= 0.01) continue; if (!masks[k.i] || dirty) masks[k.i] = mask(k); const m = masks[k.i]; for (let j = 0; j < m.length; j += 2) { const i = m[j] * 4; const f = mix(1, m[j + 1], k.deep); d[i] *= f; d[i + 1] *= f; d[i + 2] *= f * (f < 1 ? 1.04 : 1); if (wings > 0) { if (m[j + 1] < 1) add(i, 255, 214, 130, wings * (0.13 + 0.05 * Math.sin(time * 2.2))); else if (m[j + 1] > 1.2 && hash(m[j], Math.floor(time * 3)) > 0.93) add(i, 255, 246, 210, wings * 0.9); } } }
  dirty = false;
  // the lamp's glow in the air under each globe, flickering a little
  const k = lampK * (1 + flare * 0.5) * (0.97 + 0.03 * Math.sin(time * 13) * Math.sin(time * 3.1));
  for (const g of GLOBES) { const [gx, gy] = toB(g.x, g.y); const R0 = 18 * K * (1 + flare * 0.4); for (let by = Math.max(0, Math.floor(gy - R0)); by < Math.min(BH, gy + R0); by++) for (let bx = Math.max(0, Math.floor(gx - R0)); bx < Math.min(BW, gx + R0); bx++) { const r = Math.hypot(bx - gx, by - gy) / K; const i = (by * BW + bx) * 4; if (r < 6.2) { const c = r < 4 ? [255, 250, 222] : [252, 222, 128]; put(i, c[0], c[1], c[2]); } else add(i, 255, 196, 84, k * 0.50 * Math.exp(-((r - 6) ** 2) / 40)); } }
  drawMan(); for (const kid of kids) drawKid(kid);
  // falling snow: barely there in the dark, glittering in the lamp's light
  for (const f of flakes) {
    f.y += f.v * dt * (wings > 0 ? 0.6 : 1); f.x += Math.sin(time * 0.8 + f.s) * 0.0009 + 0.0004 * dt; if (f.y > 1) { f.y -= 1; f.x = Math.random(); } if (f.x > 1) f.x -= 1;
    const bx = Math.floor(f.x * BW); const by = Math.floor(f.y * BH); const i = by * BW + bx; const fx = f.x * BW / K + OX; const fy = f.y * BH / K + OY; const L = (lit[i] * 0.8 + beam(fx, fy) * 0.9) * lampK * (1 + flare); const a = 0.08 + L * 1.05 + f.gold; if (a < 0.16 && !f.big) continue;
    const c = f.gold > 0 ? [255, 214, 120] : [255, 236, 186]; add(i * 4, c[0], c[1], c[2], a); if (f.big && bx + 1 < BW) add((i + 1) * 4, c[0], c[1], c[2], a * 0.8); f.gold = Math.max(0, f.gold - dt * 0.12);
  }
  // sparks: wings shaking off light, laughter, a lamp flaring
  for (let j = sparks.length - 1; j >= 0; j--) { const s = sparks[j]; s.t += dt; if (s.t > s.life) { sparks.splice(j, 1); continue; } s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 4 * dt; const [bx, by] = toB(s.x, s.y); if (bx < 0 || by < 0 || bx >= BW - 1 || by >= BH - 1) continue; const a = 1 - s.t / s.life; const i = (Math.floor(by) * BW + Math.floor(bx)) * 4; add(i, ...s.c, a); if (s.heart) { add(i + 4, ...s.c, a); add(i - 4, ...s.c, a * 0.8); add(i + BW * 4, ...s.c, a * 0.9); } }
  lc.putImageData(frame, 0, 0); sc.imageSmoothingEnabled = false; sc.drawImage(low, 0, 0, screen.width, screen.height);
}
const sparks = []; const spark = (x, y, n, c = [255, 220, 130], v = 18, heart = false) => { for (let i = 0; i < n; i++) { const a = R(0, 6.28); sparks.push({ x, y, vx: Math.cos(a) * v * R(0.3, 1), vy: Math.sin(a) * v * R(0.3, 1) - v * 0.6, t: 0, life: R(0.7, 1.5), c, heart }); } };

// ---- the story, a piece at a time ----------------------------------------------------------------------------------------------------------------------
const line = $('say'); let hush = 0; function say(text, s = 0) { line.textContent = text; line.classList.add('on'); hush = s; } const quiet = () => { line.classList.remove('on'); hush = 0; };
let time = 0; let goal = null; let patience = 0; let wait = 0.5; let over = false; let runs = 0; let tale = null; let rest = null;
function* press(at, w = 0.9) { goal = at; patience = 0; wait = w; yield () => !goal; sound.pop(); }
function* tween(T, f) { let t = 0; let was = time; while (t < 1) { t = Math.min(1, t + (time - was) / T); was = time; f(t); yield 0.001; } }
function* sweep(k, n = 3) { k.swing = 0; for (let s = 0; s < n; s++) { sound.swish(k.i, s); yield* tween(0.95, (t) => { // arms from level, up over the head, down to the sides and back; legs open and close
    const r = REST[k.i]; const up = Math.sin(t * Math.PI * 2); k.arms = r.ra + (up > 0 ? (0.88 - r.ra) : (r.ra - 0.14)) * up; k.legs = r.rl + (0.50 - r.rl) * (0.5 - 0.5 * Math.cos(t * Math.PI * 2)); k.deep = Math.min(1, k.deep + 0.012); dirty = true; }); } k.deep = 1; dirty = true; }
function* rise(k, to) { const a = { x: k.x, y: k.y }; sound.giggle(k.i); yield* tween(0.7, (t) => { k.up = t * 0.5; }); k.up = 0.5; yield* tween(1.6, (t) => { k.up = 0.5 + t * 0.5; k.x = mix(a.x, to.x, soft(t)); k.y = mix(a.y, to.y, soft(t)); k.bob = t * 18; if (Math.floor(t * 9) !== Math.floor((t - 0.02) * 9)) sound.crunch(k.i); }); k.bob = 0; }
function first() { kids.forEach((k, i) => Object.assign(k, REST[i], { arms: REST[i].ra, legs: REST[i].rl, deep: 0.25, up: 0, glad: 0, bob: 0 })); man.wave = man.glad = 0; lampK = 1; flare = 0; wings = 0; masks[0] = masks[1] = null; dirty = true; }
function* tell() {
  over = false; const skip = runs++ > 0 ? 0 : +(q.get('act') || 0); $('title').classList.add('gone'); goal = null; first(); sound.song(1);
  const red = kids[0]; const blue = kids[1]; const mid = () => [(red.x + blue.x) / 2 + 3, (red.y + blue.y) / 2 + 4];
  if (skip < 1) {
    yield 0.6; say('下雪的晚上，路灯把雪地照得金黄金黄。'); yield 3.4; say('红红和蓝蓝躺在雪地里，看雪花一片一片落下来。'); yield 3.8;
    say('点点红红，跟她一起划雪。'); yield* press(() => [red.x, red.y], 0.6); say('沙——沙——'); yield* sweep(red); red.glad = 1; spark(red.x, red.y - 12, 5, [255, 170, 150], 10, true); sound.song(2); say('红红的手和脚，在雪上扫出一个大大的扇子。'); yield 3.2;
  } else { red.deep = 1; sound.song(2); }
  if (skip < 2) {
    say('蓝蓝也想划。点点蓝蓝。'); yield* press(() => [blue.x, blue.y], 0.6); say('沙——沙——沙——'); yield* sweep(blue); spark(blue.x, blue.y - 12, 5, [170, 200, 255], 10, true); say('两个人笑出了声。'); sound.giggle(0); sound.giggle(1, 0.25); yield 2.8;
  } else { blue.deep = 1; }
  if (skip < 3) {
    say('路灯，你也来看看吧。点点路灯。'); yield* press(() => [GLOBES[0].x + 16, GLOBES[0].y - 2], 0.6); sound.bright(); sound.song(3);
    yield* tween(1.2, (t) => { flare = Math.sin(t * Math.PI) * 0.9; lampK = mix(1, 1.15, t); }); for (const f of flakes) if (Math.random() < 0.5) f.gold = R(0.6, 1.2); spark(GLOBES[0].x + 16, GLOBES[0].y, 16, [255, 226, 140], 26);
    say('灯一亮，落下来的雪全变成了金子。'); yield 3.4;
  } else { lampK = 1.15; sound.song(3); }
  if (skip < 4) {
    say('该起来啦。点点他们中间，拉一拉手。'); yield* press(mid, 0.6); sound.pop();
    const a = rise(red, UP[0]); const b = rise(blue, UP[1]); let da = false; let db = false; while (!da || !db) { if (!da) da = a.next().done; if (!db) db = b.next().done; yield 0.001; }
  } else { red.up = blue.up = 1; Object.assign(red, UP[0]); Object.assign(blue, UP[1]); }
  say('回头看——'); yield 1.6; sound.wings(); yield* tween(2.0, (t) => { wings = soft(t); }); kids.forEach((k) => { k.glad = 1; }); say('雪地上，长出了两对翅膀！'); yield 3.6;
  say('雪人也想看。点点雪人。'); yield* press(() => [SNOWMAN.x, SNOWMAN.y - 6], 0.6); sound.twig(); man.glad = 1; yield* tween(2.2, (t) => { man.wave = t * 1.6; });
  for (const k of kids) spark(k.x, k.y - 14, 6, [255, 190, 170], 12, true); spark(SNOWMAN.x, SNOWMAN.y - 12, 6, [255, 236, 200], 10, true); say('雪人挥挥树枝手：真好看呀。'); yield 3.2;
  say('晚安，雪地里的两个小天使。'); sound.song(4); yield* tween(3.2, (t) => { lampK = mix(1.15, 0.95, t); }); yield 1.4; over = true; quiet(); sound.song(0); yield 0.4; $('again').hidden = false;
}
const begin = () => { tale = tell(); rest = null; };
function runTale(dt) { if (!tale) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tale.next(); if (r.done) tale = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); begin(); });
const mark = $('ring');
function step(dt) {
  time += dt; patience += dt; if (hush > 0 && (hush -= dt) <= 0) quiet(); runTale(dt); if (auto) { if (!tale && !over && time > 2) begin(); if (goal && patience > 1.4) goal = null; }
  for (const k of kids) k.glad = Math.max(0, k.glad - dt * 0.15); flare = Math.max(0, flare - dt * 0.3);
  // waiting too long: the one to press waves a little
  const g = goal && patience > wait ? goal() : null; mark.classList.toggle('on', !!g); if (g) { const [x, y] = toCss(g[0], g[1]); mark.style.transform = `translate(${x}px,${y}px)`; }
  if (g && patience > 6) for (const k of kids) if (Math.hypot(k.x - g[0], k.y - g[1]) < 4 && k.up === 0) { k.arms = REST[k.i].ra + Math.max(0, Math.sin(time * 5)) * 0.14; }
  sound.tick();
}
// ---- a finger --------------------------------------------------------------------------------------------------------------------------------------------
function tap(cx, cy) {
  if (!tale && !over) { begin(); return; } const [x, y] = fromCss(cx, cy); const near = Math.max(64, Math.min(W, H) * 0.16) * BW / W / K;
  if (goal) { const g = goal(); if (Math.hypot(x - g[0], y - g[1]) < near) { goal = null; return; } }
  for (const k of kids) if (Math.hypot(x - k.x, y - (k.y - (k.up > 0.5 ? 8 : 0))) < 14) { sound.giggle(k.i); spark(k.x, k.y - 12, 3, k.i ? [170, 200, 255] : [255, 170, 150], 10, true); return; }
  if (Math.hypot(x - SNOWMAN.x, y - SNOWMAN.y + 6) < 12) { sound.twig(); man.wave = Math.max(man.wave, 0.6); return; }
  spark(x, y, 5, [255, 236, 190], 9); sound.crunch(0);
}
screen.addEventListener('pointerdown', () => sound.wake()); screen.addEventListener('pointerup', (e) => tap(e.clientX, e.clientY));
const button = $('note'); let offNow = q.has('mute'); function toggle(v = !offNow) { offNow = v; sound.mute(offNow); button.classList.toggle('off', offNow); button.setAttribute('aria-pressed', String(!offNow)); } button.addEventListener('click', () => { sound.wake(); toggle(); }); toggle(offNow);
addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) { sound.wake(); toggle(); } if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && document.activeElement?.tagName !== 'BUTTON') { sound.wake(); if (!tale && !over) begin(); else goal = null; } });
addEventListener('resize', size); size(); first();
let t0 = 0; function frameTick(t) { requestAnimationFrame(frameTick); const gap = t0 ? (t - t0) / 1000 : 0.016; t0 = t; const dt = Math.min(0.05, gap); step(dt); draw(dt); }
if (still) { for (let i = 0; i < 40; i++) draw(1 / 30); } else { await document.fonts.load('24px Book', '雪').catch(() => {}); requestAnimationFrame(frameTick); }
window.__WALK__ = { step, draw, begin, sound, toCss, get goal() { const g = goal && patience > wait ? goal() : null; return g ? toCss(g[0], g[1]) : null; }, get over() { return over; }, get said() { return line.classList.contains('on') ? line.textContent : ''; } };
