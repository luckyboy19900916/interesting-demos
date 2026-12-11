// The three who kept the colours: a red fox, a yellow duckling, a green frog. Painted with the same brush as the wood.
// In their own space they look along -z, like the walker.
import { Strokes, rnd } from './forest.js';

const R = (a, b) => a + (b - a) * rnd();
const part = (k) => [k, 1, 0]; // 0 body, 1 and 2 legs in turn, 4 tail
const norm = (v) => { const n = Math.hypot(...v) || 1; return v.map((c) => c / n); };
const lit = (n) => Math.max(0, Math.min(1, 0.30 + 0.55 * n[1] + 0.25 * n[0] + R(-0.22, 0.22)));

/** Cover an ellipsoid in strokes that follow `flow`: a dark wide coat first, then the colour. */
function fur(s, p, c, r, n, kind, flow, { l = 0.11, w = 0.04, only = null, flat = null } = {}) {
  for (let layer = 0; layer < 2; layer++) { const m = layer ? n : Math.round(n * 0.6); for (let i = 0; i < m; i++) {
    const y = 1 - 2 * (i + 0.5) / m; const q = Math.sqrt(1 - y * y); const a = i * 2.39996 + layer; const nn = norm([Math.cos(a) * q / r[0], y / r[1], Math.sin(a) * q / r[2]]);
    if (only && !only(nn)) continue;
    const k = layer ? 1.02 : 0.93; const at = [c[0] + Math.cos(a) * q * r[0] * k, c[1] + y * r[1] * k, c[2] + Math.sin(a) * q * r[2] * k];
    const d = flow[0] * nn[0] + flow[1] * nn[1] + flow[2] * nn[2]; const t = norm([flow[0] - nn[0] * d + R(-0.25, 0.25), flow[1] - nn[1] * d + R(-0.25, 0.25), flow[2] - nn[2] * d + R(-0.25, 0.25)]); const len = l * R(0.75, 1.2);
    s.add(part(p), at, t.map((v) => v * len), layer ? w * R(0.8, 1.2) : w * 1.5, kind, { light: flat ?? (layer ? lit(nn) : 0.1), brush: layer ? 0 : 2 });
  } }
}
const dab = (s, p, at, axis, w, kind, light = 0.9, brush = 2) => s.add(part(p), at, axis, w, kind, { light, brush });
/** An eye: dark, with a glint; several dabs deep so that it reads from in front. */
function eye(s, x, y, z, r) { for (let i = 0; i < 4; i++) dab(s, 0, [x, y, z - i * 0.006], [0, r, 0], r * 0.95, 'ink', 0.1); dab(s, 0, [x - r * 0.25, y + r * 0.4, z - 0.035], [0, r * 0.34, 0], r * 0.34, 'white', 1); }

function fox() {
  const s = new Strokes();
  fur(s, 0, [0, 0.43, 0.02], [0.17, 0.18, 0.37], 130, 'fox', [0, 0.1, 1]);
  fur(s, 0, [0, 0.42, -0.24], [0.13, 0.17, 0.14], 46, 'white', [0, -1, 0.2], { only: (n) => n[2] < 0.1 && n[1] < 0.5 });
  fur(s, 0, [0, 0.74, -0.34], [0.18, 0.165, 0.17], 110, 'fox', [0, 0.4, 1], { l: 0.085, w: 0.034 });
  for (const e of [-1, 1]) {
    fur(s, 0, [e * 0.10, 0.69, -0.44], [0.075, 0.07, 0.07], 26, 'white', [e, 0.3, 0.6], { l: 0.06, w: 0.026, only: (n) => n[2] < 0.2 });
    for (let i = 0; i < 7; i++) dab(s, 0, [e * (0.115 + R(-0.03, 0.03)), 0.93, -0.31 + R(-0.02, 0.02)], [e * 0.03, 0.10, 0], 0.045 + 0.01 * (i % 3), i < 2 ? 'ink' : 'fox', R(0.4, 1), 3); dab(s, 0, [e * 0.115, 0.91, -0.345], [e * 0.02, 0.06, 0], 0.028, 'white', 0.8, 3);
    eye(s, e * 0.078, 0.775, -0.508, 0.038);
    for (const [k, z] of [[e > 0 ? 1 : 2, -0.2], [e > 0 ? 2 : 1, 0.27]]) for (let i = 0; i < 10; i++) { const y = 0.04 + 0.32 * i / 9; dab(s, k, [e * 0.09 + R(-0.02, 0.02), y, z + R(-0.025, 0.025)], [0, 0.06, 0], 0.036, y < 0.2 ? 'ink' : 'fox', R(0.1, 0.8)); }
  }
  fur(s, 0, [0, 0.69, -0.52], [0.055, 0.05, 0.10], 30, 'white', [0, 0, 1], { l: 0.05, w: 0.024 }); for (let i = 0; i < 4; i++) dab(s, 0, [0, 0.715, -0.63 - i * 0.004], [0.03, 0, 0], 0.024, 'ink', 0.1);
  for (let k = 0; k < 6; k++) { const t = k / 5; const r = (0.07 + 0.075 * Math.sin(t * 2.75)) * (k === 5 ? 0.7 : 1); fur(s, 4, [0, 0.46 + 0.42 * t * t + 0.05 * t, 0.40 + 0.46 * t], [r, r, 0.11], 26, k === 5 ? 'white' : 'fox', [0, 0.5, 1], { l: 0.09, w: 0.036 }); }
  return s;
}
function duck() {
  const s = new Strokes();
  fur(s, 0, [0, 0.33, 0.04], [0.23, 0.22, 0.28], 150, 'duck', [0, 0.2, 1], { l: 0.085, w: 0.036 });
  fur(s, 0, [0, 0.70, -0.10], [0.19, 0.185, 0.185], 120, 'duck', [0, 0.5, 1], { l: 0.075, w: 0.032 });
  for (let i = 0; i < 8; i++) dab(s, 0, [R(-0.03, 0.03), 0.90, -0.10 + R(-0.03, 0.03)], [R(-0.05, 0.05), 0.07, 0.02], 0.018, 'duck', 1, 3);
  for (const e of [-1, 1]) { fur(s, 0, [e * 0.215, 0.36, 0.08], [0.05, 0.11, 0.18], 40, 'duck', [0, 0.5, 1], { l: 0.1, w: 0.036, flat: 0.35 }); eye(s, e * 0.09, 0.75, -0.268, 0.046); for (let i = 0; i < 5; i++) dab(s, e > 0 ? 1 : 2, [e * 0.10, 0.09 - i * 0.014, -0.02 - i * 0.02], [e * 0.015, 0.02, -0.07], 0.045, 'beak', 0.7); }
  for (let i = 0; i < 16; i++) dab(s, 0, [R(-0.055, 0.055), 0.665 + R(-0.02, 0.02), -0.32 - R(0, 0.07)], [R(-0.02, 0.02), 0, -0.05], 0.044, 'beak', R(0.4, 1)); dab(s, 0, [0, 0.655, -0.375], [0.06, 0, 0], 0.008, 'ink', 0.1);
  for (let i = 0; i < 10; i++) dab(s, 4, [R(-0.05, 0.05), 0.44, 0.32], [R(-0.03, 0.03), 0.06, 0.07], 0.034, 'duck', R(0.4, 1), 3);
  return s;
}
function frog() {
  const s = new Strokes();
  fur(s, 0, [0, 0.27, 0.06], [0.27, 0.21, 0.31], 170, 'frog', [0, 0.1, 1], { l: 0.09, w: 0.04 });
  fur(s, 0, [0, 0.25, -0.10], [0.21, 0.16, 0.17], 50, 'cream', [1, 0, 0], { only: (n) => n[2] < -0.2 && n[1] < 0.25, l: 0.07, w: 0.034 });
  for (const e of [-1, 1]) {
    fur(s, 0, [e * 0.13, 0.49, -0.10], [0.095, 0.095, 0.09], 50, 'frog', [0, 0.2, 1], { l: 0.05, w: 0.026 });
    fur(s, 0, [e * 0.135, 0.50, -0.145], [0.065, 0.07, 0.055], 30, 'white', [0, 1, 0], { l: 0.035, w: 0.022, only: (n) => n[2] < 0 }); eye(s, e * 0.13, 0.50, -0.207, 0.046);
    fur(s, 0, [e * 0.27, 0.17, 0.14], [0.10, 0.13, 0.19], 60, 'frog', [0, -0.4, 1], { l: 0.08, w: 0.036 });
    for (let i = 0; i < 8; i++) { dab(s, e > 0 ? 1 : 2, [e * 0.19, 0.04 + i * 0.022, -0.18], [e * 0.02, 0.04, -0.02], 0.035, 'frog', R(0.3, 0.9)); dab(s, 0, [e * 0.30, 0.03, -0.04 + R(-0.03, 0.03)], [e * 0.05, 0, -0.06], 0.026, 'frog', R(0.3, 0.9)); }
    dab(s, 0, [e * 0.07, 0.345, -0.262], [e * 0.07, 0.022, 0.018], 0.011, 'ink', 0.1); dab(s, 0, [e * 0.19, 0.33, -0.19], [0.02, 0, 0], 0.022, 'blush', 0.9);
  }
  return s;
}
/** name, its strokes, how big it stands, the hip its legs swing from, how high it bounces, and the words for it. */
export const PETS = [
  { name: 'fox', make: fox, big: 1.25, hip: 0.36, hop: 0.07, stride: 5.5, says: '红色回来了！', seek: '那个红红的，是谁？', beside: [-1.0, -0.4] },
  { name: 'duck', make: duck, big: 1.05, hip: 0.12, hop: 0.10, stride: 8, says: '黄色回来了！', seek: '林子里有个黄黄的小家伙。', beside: [0.95, 0.0] },
  { name: 'frog', make: frog, big: 1.10, hip: 0.18, hop: 0.34, stride: 4.2, says: '绿色回来了！', seek: '还差一个绿绿的。', beside: [0.5, -2.1] },
];
