// 水洼那边 — a rainy street whose puddle shows another street, lit with lanterns.
// Pixel kit and the street/whale drawings follow OpenPixel "水洼倒影" by 喵老弟 / MarkMFFF (MIT, vendor/LICENSE-openpixel),
// re-laid out for a tall phone page: the street on top, one big puddle filling the bottom.
import {fl,rd,PI,clamp,hash,UU,FB,fp,fr,fdisc,fell,fpoly,fline,fstroke,qpts,fpaint,sm,lerp,cap,mixU,mulU,outl,glow} from './pix.js';
import * as sound from './sound.js';

const Q = new URLSearchParams(location.search);
const STILL = Q.has('still');

// ------------------------------------------------------------------ the world: 480 wide, 288 tall, ground from row 150
const WW = 480, WH = 288, GL = 150, GH = WH - GL;
// puddle row wy shows the far street's row GL + OFF - (wy-GL)*K: squashed, as seen low over the ground;
// people in the puddle are squashed less (KA), so the girl there can be read
const K = 1.75, OFF = 90, KA = 1.1;
const BLD = [[0, 84, 70], [84, 92, 46], [176, 46, 62], [222, 110, 52], [332, 72, 66], [404, 76, 44]];
const STORE = 3, VEND = 2, POLE = 216;
const WIRE = x => [84, 92].map((y0, j) => y0 + Math.sin(PI * x / WW) * 8 + j);
// puddles: each a union of ellipses [cx, cy, rx, ry]; the first is the big one in front
const PUD = [
  [[242, 236, 62, 26], [210, 250, 40, 19], [280, 252, 34, 17], [246, 214, 30, 10]],
  [[174, 274, 18, 6]],
  [[324, 278, 22, 6]],
];
const PMASK = new Uint8Array(WW * GH), WET = new Uint8Array(WW * GH);
for (let gy = 0; gy < GH; gy++) for (let x = 0; x < WW; x++) {
  const wy = gy + GL; let m = 0, n = 0;
  PUD.forEach((p, i) => {
    let v = 9; for (const [a, b, c, d] of p) v = Math.min(v, ((x + .5 - a) / c) ** 2 + ((wy + .5 - b) / d) ** 2);
    if (v < 1) m = i + 1; else if (v < 1.5) n = 1;
  });
  PMASK[gy * WW + x] = m; WET[gy * WW + x] = n;
}

// ------------------------------------------------------------------ the two streets (rows 0..GL-1), drawn once
const BGS = [FB(WW, GL), FB(WW, GL)], BG = [FB(WW, GL), FB(WW, GL)], GND = [FB(WW, GH), FB(WW, GH)];
function winGrid(b, f) { const [x0, w, top] = b; for (let fy = GL - 46 - 34; fy > top + 6; fy -= 34) { const n = w > 100 ? 3 : 2, gap = w / n; for (let k = 0; k < n; k++) f(rd(x0 + gap * k + gap / 2 - 6), fy); } }

function paintRain() {
  const B = BGS[0];
  fpaint(B, 0, 0, WW, GL, (x, y) => y < 34 ? '#0e1219' : y < 70 ? '#121720' : y < 104 ? '#171d27' : '#1c232e');
  for (const [x, y, rx, ry] of [[60, 14, 90, 10], [300, 22, 120, 9], [430, 50, 70, 7], [150, 60, 80, 6]]) fell(B, x, y, rx, ry, '#141a23');
  for (let x = 0; x < WW; x += 14) { const h = 16 + fl(hash(x, 2, 1) * 26); fr(B, x, 76 - h, 14, h + 40, '#161c25'); if (hash(x, 3, 1) < .4) fr(B, x + 4, 82 - h + fl(hash(x, 4, 1) * 10), 2, 2, '#3a4a5a'); }
  BLD.forEach((b, i) => {
    const [x, w, top] = b, wall = ['#2b313b', '#30363f', '#272d37', '#323843', '#2a303a', '#2e343e'][i];
    fr(B, x, top, w, GL - top, wall); fr(B, x + w - 2, top, 2, GL - top, '#1f242c'); fr(B, x, top, w, 3, '#3b424e'); fr(B, x, top + 3, w, 1, '#1d2229');
    for (let fy = GL - 46; fy > top + 10; fy -= 34) fr(B, x, fy, w, 2, '#242a33');
    winGrid(b, (wx, fy) => {
      const lit = hash(wx, fy, 5) < .3;
      fr(B, wx - 1, fy - 8, 14, 16, '#1a1f27'); fr(B, wx, fy - 7, 12, 14, lit ? '#6f93ab' : '#1f262f');
      if (lit) { for (let k = 0; k < 14; k += 3) fr(B, wx, fy - 7 + k, 12, 1, '#58788e'); } else { fp(B, wx + 8, fy - 6, '#2c3540'); fp(B, wx + 9, fy - 6, '#2c3540'); fp(B, wx + 10, fy - 5, '#2c3540'); }
      if (hash(wx, fy, 9) < .5) { fr(B, wx + 1, fy + 9, 10, 5, '#46505c'); fr(B, wx + 1, fy + 9, 10, 1, '#56616e'); for (let k = 0; k < 4; k++) fp(B, wx + 3 + k * 2, fy + 11, '#2e353f'); }
    });
    const sy = GL - 44;
    if (i === STORE) {   // the convenience store, the one bright thing on this side
      fr(B, x + 6, sy - 8, w - 12, 8, '#2a9aa4'); fr(B, x + 6, sy - 5, w - 12, 2, '#bfeef0'); fr(B, x + 6, sy, w - 12, 44, '#bcd6dc');
      for (let k = 0; k < 4; k++) { if (k === 2) continue; fr(B, x + 12 + k * 24, sy + 8, 20, 30, '#8fb0b8'); for (let r = 0; r < 5; r++) fr(B, x + 13 + k * 24, sy + 10 + r * 6, 18, 3, ['#c87a6a', '#d8c27a', '#7aa8c8', '#9ac08a', '#c89ab8'][(r + k) % 5]); }
      fr(B, x + 58, sy + 4, 22, 40, '#dff0f2'); fr(B, x + 68, sy + 4, 1, 40, '#8fb0b8');
    } else {
      fr(B, x + 4, sy, w - 8, 44, '#3a414b'); for (let k = 0; k < 44; k += 3) fr(B, x + 4, sy + k, w - 8, 1, '#2f353e'); fr(B, x + 4, sy - 3, w - 8, 3, '#22272f');
      if (i === VEND) {  // vending machine against the shutter
        const vx = x + 24; fr(B, vx, GL - 28, 15, 28, '#9cc0e4'); fr(B, vx + 1, GL - 27, 13, 9, '#d8ecff');
        for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) fr(B, vx + 2 + c * 3, GL - 16 + r * 4, 2, 3, ['#e85a5a', '#5ab0e8', '#f0d050', '#7ad07a'][(r + c) % 4]);
        fr(B, vx + 1, GL - 3, 13, 1, '#5a7090'); fr(B, x + 6, top + 8, 7, 44, '#232930'); for (let k = 0; k < 3; k++) fr(B, x + 8, top + 13 + k * 13, 3, 7, '#3a424c');
      }
    }
  });
  fr(B, POLE, 40, 4, GL - 40, '#1b2027'); fr(B, POLE - 10, 50, 24, 2, '#1b2027'); fr(B, POLE + 4, 62, 12, 2, '#1b2027'); fr(B, POLE + 13, 63, 6, 4, '#262c34');
  for (let x = 0; x < WW; x++) for (const y of WIRE(x)) fp(B, x, rd(y), '#0b0e13');
}

function paintLantern() {
  const B = BGS[1];
  fpaint(B, 0, 0, WW, GL, (x, y) => y < 20 ? '#0d0f33' : y < 48 ? '#141444' : y < 76 ? '#1f1852' : y < 104 ? '#2e1c58' : '#43225a');
  for (let i = 0; i < 160; i++) { const x = fl(hash(i, 1, 7) * WW), y = fl(hash(i, 2, 7) * 110); fp(B, x, y, hash(i, 3, 7) < .2 ? '#fff4d8' : '#9a96d8'); }
  fdisc(B, 290, 42, 9, '#f8ecc8'); fdisc(B, 295, 39, 7.5, '#1a1648');           // crescent
  for (let x = 0; x < WW; x += 16) { const h = 14 + fl(hash(x, 2, 1) * 20); fr(B, x, 80 - h, 16, h + 40, '#251a44'); fpoly(B, [[x - 2, 80 - h], [x + 8, 74 - h], [x + 18, 80 - h]], '#251a44'); }
  { const x = 120; for (let k = 0; k < 4; k++) { const y = 40 + k * 9, w = 22 - k * 4; fpoly(B, [[x - w - 4, y + 2], [x, y - 5], [x + w + 4, y + 2]], '#2a1d4a'); fr(B, x - w + 4, y + 2, 2 * w - 8, 6, '#2a1d4a'); } fr(B, x, 22, 1, 14, '#2a1d4a'); }
  BLD.forEach((b, i) => {
    const [x, w, top] = b, wall = ['#3d2622', '#46291f', '#3a2420', '#4a2c24', '#40261f', '#44281f'][i];
    fr(B, x, top + 6, w, GL - top - 6, wall); fr(B, x + w - 2, top, 2, GL - top, '#2a1814');
    fpoly(B, [[x - 4, top + 8], [x + 3, top + 1], [x + w - 3, top + 1], [x + w + 4, top + 8], [x + w + 1, top + 10], [x - 1, top + 10]], '#2a2030');
    for (let k = x; k < x + w; k += 4) fr(B, k, top + 2, 1, 7, '#3c3044'); fr(B, x - 4, top + 8, w + 8, 1, '#5a4a5a'); fp(B, x - 5, top + 6, '#5a4a5a'); fp(B, x + w + 4, top + 6, '#5a4a5a');
    for (let fy = GL - 46; fy > top + 10; fy -= 34) { fr(B, x, fy, w, 2, '#2a1814'); fr(B, x - 2, fy - 1, w + 4, 1, '#5a3a2a'); }
    winGrid(b, (wx, fy) => {
      fr(B, wx - 1, fy - 8, 14, 16, '#2a1814'); fr(B, wx, fy - 7, 12, 14, hash(wx, fy, 5) < .8 ? '#f2bf72' : '#c88848');
      for (let k = 0; k < 12; k += 4) fr(B, wx + k, fy - 7, 1, 14, '#8a4c2a'); fr(B, wx, fy - 1, 12, 1, '#8a4c2a');
      if (hash(wx, fy, 6) < .3) { fr(B, wx + 3, fy - 5, 4, 10, '#a8683a'); fdisc(B, wx + 5, fy - 6, 2, '#a8683a'); }
    });
    const sy = GL - 44; fr(B, x + 4, sy, w - 8, 44, '#ffc878'); fr(B, x + 4, sy + 30, w - 8, 14, '#e89a50'); fr(B, x + 4, sy + 30, w - 8, 1, '#b86a30');
    const nc = ['#2a3a7a', '#b8342e', '#2a3a7a', '#4a6a3a', '#6a2a5a', '#b8342e'][i];
    for (let k = x + 6; k < x + w - 6; k += 10) { fr(B, k, sy - 2, 9, 16, nc); fr(B, k, sy + 13, 9, 1, '#1a1830'); }
    fdisc(B, x + w / 2, sy + 5, 3, '#f4e8d8'); fr(B, x + 4, sy - 4, w - 8, 2, '#2a1814');
    for (let k = 0; k < fl((w - 16) / 12); k++) { const gx = x + 10 + k * 12; fr(B, gx, sy + 24, 8, 6, ['#f4e0c0', '#e86a5a', '#f0c040', '#8ac06a'][(k + i) % 4]); fr(B, gx, sy + 24, 8, 1, '#fff4e0'); }
    if (i === STORE) { fr(B, x + 40, sy + 22, 30, 4, '#b8342e'); fr(B, x + 42, sy + 26, 2, 18, '#5a2a1a'); fr(B, x + 66, sy + 26, 2, 18, '#5a2a1a'); }
    if (i === VEND) { const vx = x + 24; fr(B, vx, GL - 30, 12, 30, '#8a8078'); fr(B, vx - 3, GL - 34, 18, 4, '#6a6058'); fr(B, vx + 2, GL - 26, 8, 8, '#ffd890'); fr(B, x + 6, top + 8, 7, 44, '#f0e4d0'); for (let k = 0; k < 3; k++) fr(B, x + 8, top + 13 + k * 13, 3, 7, '#b8342e'); }
  });
  fr(B, POLE, 40, 4, GL - 40, '#2c1a14'); fr(B, POLE - 10, 50, 24, 2, '#2c1a14');
  for (let x = 0; x < WW; x++) for (const y of WIRE(x)) fp(B, x, rd(y), '#1a1018');
}

// ------------------------------------------------------------------ the ground on each side
function paintGround(w) {
  const G = GND[w], ramp = w ? ['#33262a', '#382a2c', '#22181c'] : ['#20252c', '#23282f', '#171b21'];
  let y = 0, h = 3, r = 0;
  while (y < GH) { for (let x = 0; x < WW; x++) { const tw = h * 4, off = (r % 2) * tw / 2; const j = ((x + off) % tw) < 1; for (let k = 0; k < h && y + k < GH; k++) G.d[(y + k) * WW + x] = UU(k === 0 || j ? ramp[2] : ramp[(fl((x + off) / tw) + r) % 2]); } y += h; r++; h = Math.min(20, h + 1); }
  fr(G, 0, 0, WW, 2, w ? '#1c1214' : '#11141a');
  const spill = w ? [[0, WW, '#ffb060', .14]] : [[STOREX0 + 6, STOREX1 - 6, '#7ad8e0', .15], [VENDX - 1, VENDX + 16, '#9cc0e4', .12]];
  for (const [x0, x1, c, a] of spill) for (let gy = 0; gy < 50; gy++) for (let x = x0 - fl(gy / 4); x < x1 + fl(gy / 4); x++) { if (x < 0 || x >= WW) continue; const s = gy < 10 ? 1 : gy < 26 ? .55 : .25; const i = gy * WW + x; G.d[i] = mixU(G.d[i], UU(c), a * s); }
  if (!w) {
    for (let x = STOREX0 + 10; x < STOREX1 - 8; x += 7) for (let gy = 4; gy < 52; gy++) if ((gy + x) % 3) G.d[gy * WW + x] = mixU(G.d[gy * WW + x], UU('#7ad8e0'), .2 * (1 - gy / 52));
    // the street lamp's pool, in flat steps
    for (let gy = 0; gy < GH; gy++) for (let x = 150; x < 300; x++) { const d = Math.hypot((x + .5 - LAMP.x) / 52, (gy + GL + .5 - LAMP.gy) / 16); if (d >= 1) continue; const s = d < .45 ? 1 : d < .75 ? .6 : .3; const i = gy * WW + x; G.d[i] = mixU(G.d[i], UU('#9ab4c6'), .16 * s); }
  }
  for (let i = 0; i < WW * GH; i++) if (WET[i]) G.d[i] = mulU(G.d[i], .8);
  // light from the other street leaks out of the big puddle onto the stones round it
  for (let gy = 0; gy < GH; gy++) for (let x = 150; x < 340; x++) {
    const i = gy * WW + x; if (PMASK[i]) continue; let v = 9; for (const [a, b, c, d] of PUD[0]) v = Math.min(v, ((x + .5 - a) / c) ** 2 + ((gy + GL + .5 - b) / d) ** 2);
    if (v < 2.6) G.d[i] = mixU(G.d[i], UU(w ? '#8ab4d0' : '#ff9a50'), v < 1.5 ? .12 : v < 2 ? .07 : .035);
  }
}
const STOREX0 = BLD[STORE][0], STOREX1 = STOREX0 + BLD[STORE][1], VENDX = BLD[VEND][0] + 24;
const LAMP = { x: POLE + 16, y: 67, gy: 204 };
paintRain(); paintLantern(); paintGround(0); paintGround(1);

// ------------------------------------------------------------------ the whale (the original's shape, drawn smaller)
const WHALE = FB(96, 44);
function whale(a) {
  const S = WHALE, s = .62; S.d.fill(0); const o = p => p.map(([x, y]) => [x * s + 5, y * s + 18]);
  fpoly(S, o([[112, 0], [124, -9 + a], [136, -13 + a], [130, -3 + a], [137, 8 + a], [125, 6 + a], [113, 2]]), '#26305e');
  fpoly(S, o([[0, 2], [6, -6], [18, -12], [36, -15], [58, -14], [78, -10], [94, -5], [106, -1], [114, 1], [106, 5], [90, 9], [70, 13], [48, 15], [26, 14], [10, 10], [2, 6]]), '#2a3468');
  fpoly(S, o([[6, -6], [18, -12], [36, -15], [58, -14], [78, -10], [94, -5], [78, -7], [58, -11], [36, -12], [18, -9]]), '#3c4a8c');
  fpoly(S, o([[2, 6], [10, 10], [26, 14], [48, 15], [70, 13], [90, 9], [70, 10], [48, 11], [26, 10], [10, 7]]), '#8a9ac8');
  for (let k = 0; k < 3; k++) fline(S, 5 + (10 + k * 3) * s, 18 + (6 + k) * s, 5 + (36 + k * 6) * s, 18 + (10 + k) * s, '#6a7aac');
  fpoly(S, o([[30, 10], [40, 12], [54, 28 - a], [48, 30 - a], [34, 16]]), '#26305e');
  fp(S, 5 + 14 * s, 18 + 1 * s, '#0a0c22'); fp(S, 6 + 14 * s, 18, '#c8d0ff'); outl(S, '#120e2a');
}

// ------------------------------------------------------------------ the girl: yellow raincoat here, the same girl in a festival coat there
const SK = FB(36, 46); SK.fx = 17; SK.fy = 43;
function kid(w, pose, ph) {
  const S = SK; S.d.fill(0); const coat = '#f0c030', cs = '#c8961c', boot = w ? '#2a1a14' : '#d0402a', bh = w ? '#4a3024' : '#e8604a';
  const cr = pose === 'crouch' ? 3 : pose === 'jump' ? 1 : 0;
  if (pose === 'walk') { const a = Math.sin(ph * 2 * PI) * 3; cap(S, [[15, 34], [15 - a, 42]], 1.8, '#b8342a', boot); cap(S, [[19, 34], [19 + a, 42]], 1.8, '#b8342a', boot); }
  else if (pose === 'jump') { cap(S, [[15, 34], [12, 39]], 1.8, '#b8342a', boot); cap(S, [[19, 34], [22, 38]], 1.8, '#b8342a', boot); }
  else { fr(S, 13, 35 + cr, 4, 8 - cr, boot); fr(S, 19, 35 + cr, 4, 8 - cr, boot); fr(S, 13, 35 + cr, 4, 1, bh); fr(S, 19, 35 + cr, 4, 1, bh); }
  if (!w) {
    fpoly(S, [[12, 17 + cr], [23, 17 + cr], [26, 37], [9, 37]], coat); fpoly(S, [[12, 17 + cr], [14, 17 + cr], [12, 37], [9, 37]], cs);
    fr(S, 17, 20 + cr, 1, 16, cs); for (const y of [22, 27, 32]) fp(S, 19, y + cr, '#8a6a18'); fr(S, 9, 36, 17, 1, cs);
  } else {   // festival coat: deep blue with white dots and a red sash
    fpoly(S, [[12, 17 + cr], [23, 17 + cr], [26, 37], [9, 37]], '#2a3a7a'); for (let k = 0; k < 9; k++) fp(S, 11 + fl(hash(k, 1, 4) * 13), 20 + fl(hash(k, 2, 4) * 16), '#e8e4f0');
    fr(S, 10, 27 + cr, 16, 3, '#d84a3a'); fr(S, 10, 28 + cr, 16, 1, '#f0b040');
  }
  const hx = pose === 'look' ? 20 : pose === 'up' ? 17 : 18, hy = (pose === 'look' ? 12 : pose === 'up' ? 9 : 11) + cr;
  if (!w) { fdisc(S, hx - 1, hy, 7, coat); fdisc(S, hx - 3, hy, 4.5, cs); fdisc(S, hx + 1.5, hy + 1, 4, '#f2d0b0'); fr(S, hx - 2, hy - 6, 7, 1, '#f8dc60'); }
  else { fdisc(S, hx - 1, hy, 6, '#1a1418'); fdisc(S, hx + 1.5, hy + 1, 4, '#f2d0b0'); fr(S, hx - 2, hy - 5, 7, 3, '#1a1418'); fr(S, hx - 7, hy - 1, 3, 7, '#1a1418');
    fpoly(S, [[hx - 6, hy - 6], [hx - 2, hy - 7], [hx - 3, hy - 2]], '#f4f0e8'); fp(S, hx - 4, hy - 5, '#d8342e'); }
  fp(S, hx + 3, hy + (pose === 'look' ? 2 : pose === 'up' ? 0 : 1), '#2a1a1a'); fp(S, hx + 3, hy + 3, '#e88a7a');
  if (pose === 'wave') { const k = Math.sin(ph * 2 * PI) * 2; cap(S, [[21, 19], [26, 12], [27 + k, 5]], 1.7, w ? '#22306a' : cs, w ? '#2a3a7a' : coat); fdisc(S, 27 + k, 4, 1.8, '#f2d0b0'); }
  else if (pose === 'jump') { cap(S, [[21, 19], [26, 13]], 1.7, w ? '#22306a' : cs, w ? '#2a3a7a' : coat); cap(S, [[12, 19], [7, 13]], 1.7, w ? '#22306a' : cs, w ? '#2a3a7a' : coat); }
  else cap(S, [[21, 20 + cr], [23, 27 + cr], [23, 31 + cr]], 1.7, w ? '#22306a' : cs, w ? '#2a3a7a' : coat);
  if (w && pose !== 'jump') { fell(S, 6, 31 + cr, 3.5, 3.5, '#ffb050'); fr(S, 4, 27 + cr, 5, 1, '#2a1a10'); fr(S, 4, 35 + cr, 5, 1, '#2a1a10'); fp(S, 6, 31 + cr, '#fff0c0'); fline(S, 6, 24 + cr, 6, 27 + cr, '#5a3a2a'); cap(S, [[12, 20 + cr], [8, 24 + cr]], 1.4, '#22306a', '#2a3a7a'); }
  outl(S, w ? '#1a0e14' : '#0c0e13');
  return S;
}
// a black cat by the store; on the lantern street it is a white fox with a lantern tail
const SC = FB(34, 22); SC.fx = 17; SC.fy = 19;
function cat(w, ph) {
  const S = SC; S.d.fill(0); const t = Math.sin(ph * 2 * PI) * 2;
  if (!w) { const c = '#3a3e48'; fell(S, 16, 13, 6, 5, c); fdisc(S, 18, 7, 3.4, c); fpoly(S, [[15, 5], [15, 1], [17, 4]], c); fpoly(S, [[19, 4], [21, 1], [21, 6]], c); fstroke(S, qpts([11, 17], [5, 16 + t * .5], [5, 10 + t]), c, 1); fr(S, 13, 17, 7, 2, c); fp(S, 19, 7, '#c8d040'); fp(S, 17, 7, '#c8d040'); outl(S, '#0c0e13'); }
  else { const c = '#f2ece2'; fell(S, 16, 13, 6, 5, c); fdisc(S, 18, 7, 3.4, c); fpoly(S, [[15, 5], [15, 0], [18, 4]], '#e07a3a'); fpoly(S, [[18, 4], [21, 0], [21, 6]], '#e07a3a'); fell(S, 6, 12 + t * .5, 5, 3, c); fell(S, 3, 9 + t * .5, 3, 2.5, '#ffcc60'); fr(S, 13, 17, 7, 2, c); fp(S, 19, 7, '#d8342e'); outl(S, '#1a0e14'); }
  return S;
}
// the sky lantern the two girls let go
const SL = FB(9, 12); SL.fx = 4; SL.fy = 11;
{ const S = SL; fell(S, 4.5, 5.5, 4, 5, '#e8603a'); fr(S, 2, 1, 5, 9, '#ff9a50'); fr(S, 3, 3, 3, 5, '#ffd890'); fp(S, 4, 5, '#fff4d0'); fr(S, 1, 10, 7, 1, '#5a2a1a'); fr(S, 3, 0, 3, 1, '#5a2a1a'); }

const KID = { x: 232, fy: 206 }, CATP = { x: 296, fy: 160 }, MID = { x: 244, y: 236 };

// ------------------------------------------------------------------ what is where: the story moves these
const S = {
  A: 0, rain: 1, dive: 0, flip: -1, from: 0,
  girl: { kind: 0, w: 0, x: KID.x, fy: KID.fy, pose: 'look', ph: 0, lift: 0, dir: 1, show: 1 },
  twin: { kind: 1, w: 1, x: KID.x, fy: KID.fy, pose: 'look', ph: 0, lift: 0, dir: 1, show: 1 },
  whale: { x: 160, y: 54 }, song: -9, sky: null, rings: [], splash: null,
};
function actors(w) {
  const L = [{ S: cat(w, time / 1.6), x: CATP.x, fy: CATP.fy, dir: 1, lift: 0 }];
  for (const a of [S.girl, S.twin]) if (a.show && a.w === w) L.push({ S: null, a, x: rd(a.x), fy: rd(a.fy), dir: a.dir, lift: a.lift || 0 });
  return L.sort((p, q) => p.fy - q.fy);
}
const spriteOf = (o) => o.S || kid(o.a.kind, o.a.pose, o.a.ph);   // the girl keeps her raincoat on the lantern street

// ------------------------------------------------------------------ per-frame: lamp, lanterns, whale, sky lanterns
function dyn(t, A) {
  const B0 = BG[0], B1 = BG[1]; B0.d.set(BGS[0].d); B1.d.set(BGS[1].d);
  const fz = hash(fl(t / 3), 1, 9) < .05; fr(B0, LAMP.x - 2, LAMP.y, 4, 2, fz ? '#1f262f' : '#e8f0f4'); if (!fz) glow(B0, LAMP.x, LAMP.y + 3, 10, '#a8c8d8', .28);
  { const on = (fl(t / 110) % 3) !== 0, wx = 147; fr(B0, wx, 63, 12, 14, on ? '#7aa0b8' : '#1f262f'); if (on) for (let k = 0; k < 14; k += 3) fr(B0, wx, 63 + k, 12, 1, '#5a7a90'); }
  if (A === 1 && S.rain > .05) rainOn(B0, t, Math.round(150 * S.rain), true);   // in the puddle the rain falls upward
  for (let i = 0; i < 6; i++) { const xx = ((i * 83 + t * .06) % WW + WW) % WW, yy = rd(118 - ((t * .28 + i * 53) % 130)); if (yy < 2) continue; fr(B1, fl(xx), yy, 3, 4, '#ffb050'); fp(B1, fl(xx) + 1, yy + 1, '#fff0c0'); glow(B1, xx + 1.5, yy + 2, 6, '#ff9a50', .3); }
  for (let n = 0, x = 6; x < WW; x += 18, n++) {
    const sw = Math.sin(t * .08 + x * .3) * 1.2;
    for (const [j, y] of WIRE(x).entries()) { if ((n + j) % 2) continue; const lx = rd(x + sw), ly = rd(y) + 2; fr(B1, lx, ly - 1, 1, 2, '#1a1018'); glow(B1, lx + .5, ly + 4, 8, '#ff7040', .28); fell(B1, lx + .5, ly + 4, 3, 3.5, '#e04a30'); fr(B1, lx - 1, ly + 2, 3, 4, '#ff9a50'); fp(B1, lx, ly + 3, '#fff0b0'); fr(B1, lx - 2, ly + 1, 5, 1, '#1a1018'); fr(B1, lx - 2, ly + 8, 5, 1, '#1a1018'); }
  }
  const sing = time - S.song < 3.2 ? Math.sin((time - S.song) / 3.2 * PI) : 0;
  whale(rd(Math.sin(t * .07) * 4 + sing * 3)); const wx = rd(S.whale.x), wy = rd(S.whale.y + Math.sin(t * .02) * 2 - sing * 3);
  for (let y = 0; y < WHALE.h; y++) for (let x = 0; x < WHALE.w; x++) { const v = WHALE.d[y * WHALE.w + x]; if (!v) continue; const X = wx + x, Y = wy + y - 18; if (X >= 0 && X < WW && Y >= 0 && Y < GL) B1.d[Y * WW + X] = v; }
  if (sing > 0) for (let i = 0; i < 14; i++) { const q = ((time - S.song) * .5 + hash(i, 1, 3)) % 1, x = wx + 10 + hash(i, 2, 3) * 70, y = wy - 14 - q * 26; if (y > 1 && hash(i, fl(t / 4), 5) < .8) fp(B1, x, y, q < .5 ? '#fff4c0' : '#c8d0ff'); }
  if (S.sky && S.sky.y < GL - 2) blitTo(B1, SL, rd(S.sky.x), rd(S.sky.y));
}

// ------------------------------------------------------------------ rain and ripples
function rainOn(B, t, n, up) {
  const c = UU('#56657a'), c2 = UU('#3e4a5a');
  for (let i = 0; i < n; i++) { const xs = hash(i, 1, 11) * (B.w + 60); let y = (hash(i, 2, 11) * 400 + t * 9) % (B.h + 40) - 20; if (up) y = B.h - y; const x = fl(xs - y * .12); for (let k = 0; k < 5; k++) { const yy = fl(y + (up ? -k : k)), xx = fl(x - k * .12); if (yy >= 0 && yy < B.h && xx >= 0 && xx < B.w) B.d[yy * B.w + xx] = k < 2 ? c2 : c; } }
}
const RIP = new Uint8Array(WW * GH), RA = new Uint32Array(WW * GH); const touched = [];
function ring(cx, cy, r, a) {
  const n = Math.max(12, fl(r * 7));
  for (let i = 0; i < n; i++) { const th = i / n * 2 * PI; for (const [rr, v] of [[r, 2], [r - 1.2, 1]]) { if (rr < .5) continue; const x = rd(cx + Math.cos(th) * rr), wy = rd(cy + Math.sin(th) * rr * .3); const gy = wy - GL; if (x < 0 || x >= WW || gy < 0 || gy >= GH) continue; const i2 = gy * WW + x; if (!PMASK[i2]) continue; if (!RIP[i2]) touched.push(i2); RIP[i2] = Math.max(RIP[i2], v === 2 && a > .5 ? 2 : 1); } }
}

// ------------------------------------------------------------------ one view: standing in street A, the puddle showing the other street
let O = null, FE = null, VX = 0, VY = 0;
function view(O, A, p, t, oy) {
  dyn(t, A);
  const BA = BG[A], BB = BG[1 - A], GA = GND[A], k = lerp(K, .52, p), off = lerp(OFF, 0, p), ka = lerp(KA, 1, p), q = p * p;
  // the other street's people, upside down under their own feet
  RA.fill(0);
  for (const o of actors(1 - A)) {
    if (o.lift) continue; const Sp = spriteOf(o), fy = o.fy;
    for (let gy = fy - GL; gy < GH; gy++) { const wy = gy + GL, sy = Sp.fy - rd((wy - fy) * ka); if (sy < 0) break; if (gy < 0) continue; for (let sx = 0; sx < Sp.w; sx++) { const v = Sp.d[sy * Sp.w + sx]; if (!v) continue; const X = o.x + (o.dir < 0 ? Sp.fx - sx : sx - Sp.fx); if (X >= 0 && X < WW) RA[gy * WW + X] = v; } }
  }
  for (const i of touched) RIP[i] = 0; touched.length = 0;
  if (A === 0 && S.rain > .05) PUD.forEach((pd, i) => { const [cx, cy, rx, ry] = pd[0]; for (let f = t - 16; f <= t; f++) { if (hash(i, f, 3) > rx / 200 * S.rain) continue; const u = hash(i, f, 4) * 2 * PI, rr = Math.sqrt(hash(i, f, 5)) * .8; ring(cx + Math.cos(u) * rr * rx, cy + Math.sin(u) * rr * ry, (t - f) * .55 + .5, 1 - (t - f) / 16); } });
  for (const [x, y, t0] of S.rings) { const age = (time - t0) * 24; if (age > 0 && age < 60) ring(x, y, age * .9 + 1, 1 - age / 60); }
  const tint = UU(A === 0 ? '#2a1a2c' : '#141c28'), hi = UU(A === 0 ? '#ffd8a0' : '#a8bcd0'), rim = UU(A === 0 ? '#c08a68' : '#56647a'), sky0 = BB.d[0];
  const [mx, my] = [MID.x, MID.y], gx = 1 + 9 * q, gyk = 1 + 40 * q;
  for (let y = 0; y < O.h; y++) {
    const wy = y + VY + oy;
    if (wy < GL) { if (wy < 0) O.d.fill(BA.d[0], y * O.w, y * O.w + O.w); else O.d.set(BA.d.subarray(wy * WW + VX, wy * WW + VX + O.w), y * O.w); continue; }
    const gy = wy - GL, inside = gy < GH;
    for (let x = 0; x < O.w; x++) {
      const X = x + VX, i = gy * WW + X; let m = inside ? PMASK[i] : 0;
      if (!m && p > 0) { for (const [a, b, c, d] of PUD[0]) if (((X + .5 - (mx + (a - mx) * gx)) / (c * gx)) ** 2 + ((wy + .5 - (my + (b - my) * gyk)) / (d * gyk)) ** 2 < 1) { m = 1; break; } }
      if (!m) { O.d[y * O.w + x] = GA.d[(inside ? gy : GH - 1) * WW + X]; continue; }
      const r = inside ? RIP[i] : 0, sgy = r === 1 ? Math.max(0, gy - 2) : gy; let v = inside ? RA[sgy * WW + X] : 0;
      if (!v) { const rb = rd(GL + off - sgy * k); v = rb < 0 ? sky0 : BB.d[Math.min(GL - 1, rb) * WW + X]; }
      v = mixU(mulU(v, .94), tint, .1); if (r === 2) v = mixU(v, hi, .4); else if (inside && gy > 0 && !PMASK[i - WW] && p === 0) v = mixU(v, rim, .45);
      O.d[y * O.w + x] = v;
    }
  }
  const sunk = (X, wy) => p > 0 && PUD[0].some(([a, b, c, d]) => ((X + .5 - (mx + (a - mx) * gx)) / (c * gx)) ** 2 + ((wy + .5 - (my + (b - my) * gyk)) / (d * gyk)) ** 2 < 1);
  for (const o of actors(A)) if (o.a || !sunk(o.x, o.fy)) blitTo(O, spriteOf(o), o.x - VX, o.fy - o.lift - VY - oy, o.dir < 0);   // the growing puddle swallows the cat's ledge
  if (A === 1 && S.sky) blitTo(O, SL, rd(S.sky.x) - VX, rd(S.sky.y) - VY - oy);
  if (S.splash) { const age = (time - S.splash[2]) * 24; if (age < 26) for (let i = 0; i < 18; i++) { const qq = age, vx = (hash(i, 1, 13) - .5) * 3.2, vy = -2.2 - hash(i, 2, 13) * 2.4; const x = S.splash[0] + vx * qq - VX, y = S.splash[1] + vy * qq + .5 * .32 * qq * qq - VY - oy; fp(O, x, y, A === 0 ? '#9ab0c8' : '#ffd8a0'); if (i % 3 === 0) fp(O, x, y - 1, A === 0 ? '#6a7a90' : '#e8a070'); } }
  if (A === 0 && S.rain > .05) rainOn(O, t, Math.round(O.w * O.h / 300 * S.rain));
}
function blitTo(B, Sp, x0, fy, flip) { x0 = rd(x0); fy = rd(fy); for (let sy = 0; sy < Sp.h; sy++) { const Y = fy + sy - Sp.fy; if (Y < 0 || Y >= B.h) continue; for (let sx = 0; sx < Sp.w; sx++) { const v = Sp.d[sy * Sp.w + sx]; if (!v) continue; const X = x0 + (flip ? Sp.fx - sx : sx - Sp.fx); if (X >= 0 && X < B.w) B.d[Y * B.w + X] = v; } } }
function draw() {
  const t = STILL ? 200 : fl(time * 24), dive = (GL - VY) * S.dive * S.dive;
  if (S.flip < 0) view(O, S.A, S.dive, t, rd(dive));
  else {   // the picture turns over: the street we fell into becomes the street we stand in
    const c = Math.cos(PI * sm(S.flip)); if (c > 0) view(FE, S.from, 1, t, GL - VY); else view(FE, 1 - S.from, 0, t, 0);
    const ac = Math.max(.02, Math.abs(c)), mid = O.h / 2, bk = UU('#05060a'), edge = UU('#e8e0d0');
    for (let y = 0; y < O.h; y++) { const sy = rd(mid + (y - mid) / ac); if (sy < 0 || sy >= O.h) { O.d.fill(bk, y * O.w, y * O.w + O.w); continue; } O.d.set(FE.d.subarray(sy * O.w, sy * O.w + O.w), y * O.w); }
    const e0 = rd(mid - mid * ac), e1 = rd(mid + mid * ac) - 1; if (e0 >= 0) O.d.fill(edge, e0 * O.w, e0 * O.w + O.w); if (e1 < O.h && e1 > e0) O.d.fill(edge, e1 * O.w, e1 * O.w + O.w);
  }
  g.putImageData(O.im, 0, 0); sound.tick();
}

// ------------------------------------------------------------------ page
const $ = (id) => document.getElementById(id);
const cv = $('c'), g = cv.getContext('2d');
function fit() {
  const a = innerWidth / innerHeight; let w, h;
  if (a < 1) { h = WH; w = clamp(rd(h * a), 120, WW); VX = rd(240 - w / 2); VY = 0; }
  else { w = 400; h = Math.min(WH, rd(w / a)); VX = rd(240 - w / 2); VY = clamp(WH - h - 10, 0, WH - h); }
  O = FB(w, h); FE = FB(w, h); cv.width = w; cv.height = h; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
}
fit(); addEventListener('resize', fit);
function spot(x, y) { return [(x - VX + .5) * innerWidth / O.w, (y - VY + .5) * innerHeight / O.h]; }

// ------------------------------------------------------------------ words, and things to press
let time = 0, tale = null, rest = null, over = false, rounds = 0;
const line = $('say'); let hush = 0; function say(text, s = 0) { line.textContent = text; line.classList.add('on'); hush = s; } const quiet = () => { line.classList.remove('on'); hush = 0; };
let goal = null, patience = 0, wait = .6;
function* press(at, w = 1.0) { goal = at; patience = 0; wait = w; yield () => !goal; sound.pop(); }
function* tween(T, f) { let t = 0, was = time; while (t < 1) { t = Math.min(1, t + (time - was) / T); was = time; f(t); yield .001; } }
function* walk(a, x1, T, also) { const x0 = a.x; a.pose = 'walk'; a.dir = x1 >= x0 ? 1 : -1; let st = 0; yield* tween(T, (t) => { a.x = lerp(x0, x1, t); a.ph = t * T * 1.6; if (also) also(a); if (fl(t * T * 3.2) > st) { st = fl(t * T * 3.2); sound.step(); } }); a.pose = 'look'; a.dir = 1; }
const twinFollows = (a) => { if (S.twin.w !== S.girl.w) { S.twin.x = a.x; S.twin.pose = a.pose; S.twin.ph = a.ph; S.twin.dir = a.dir; } };
const girlAt = () => [S.girl.x, S.girl.fy - 16];
const twinInPuddle = () => [S.twin.x + 2, S.twin.fy + 14];
function* hopIn() {   // crouch, jump, splash, sink through the puddle, and turn over into the other street
  const a = S.girl, x0 = a.x, f0 = a.fy; a.pose = 'crouch'; if (S.twin.w !== a.w) S.twin.pose = 'crouch'; yield .35;
  a.pose = 'jump'; if (S.twin.w !== a.w) S.twin.show = 0;
  yield* tween(.7, (t) => { a.x = lerp(x0, MID.x, t); a.fy = lerp(f0, MID.y + 4, t); a.lift = Math.sin(PI * t) * 22; });
  a.show = 0; a.lift = 0; S.splash = [MID.x, MID.y, time]; for (let k = 0; k < 4; k++) S.rings.push([MID.x + (k - 1.5) * 3, MID.y + 2, time + k * .2]); sound.splash();
  yield .8; sound.dive(); yield* tween(2.0, (t) => { S.dive = t; });
  sound.flip(); S.from = S.A; let turned = false;
  yield* tween(1.3, (t) => { S.flip = t; if (!turned && t > .5) { turned = true; S.A = 1 - S.from; S.dive = 0; S.rings = []; S.splash = null; Object.assign(a, { w: S.A, x: KID.x, fy: KID.fy, pose: 'look', lift: 0, dir: 1, show: 1 }); arrived(); } });
  S.flip = -1;
}
let arrived = () => {};
const whaleY = () => Math.max(56, VY + 30);   // on a wide screen the sky is cut off, so the whale swims lower, along the wires
function* tell() {
  over = false; const again = rounds++ > 0; const skip = again ? 0 : +(Q.get('act') || 0); $('title').classList.add('gone'); goal = null;
  Object.assign(S, { A: 0, rain: 1, dive: 0, flip: -1, sky: null, rings: [], splash: null, song: -9 }); sound.rain(1); sound.street(0);
  Object.assign(S.girl, { w: 0, x: 140, fy: KID.fy, pose: 'walk', lift: 0, dir: 1, show: 1 }); Object.assign(S.twin, { w: 1, x: 140, fy: KID.fy, pose: 'walk', lift: 0, dir: 1, show: 1 }); S.whale.x = 520; S.whale.y = 54;
  sound.song(1);
  if (skip < 1) {
    say('下雨了，街上的店都关门了。'); yield* walk(S.girl, KID.x, 3.6, twinFollows); S.twin.pose = 'look';
    say('小雨衣走到一个大水洼边上。'); yield 2.6;
    say('点点水洼，看看里面有什么。'); yield* press(() => [MID.x + 6, MID.y + 10]); S.rings.push([MID.x + 6, MID.y + 8, time], [MID.x + 6, MID.y + 8, time + .35]); sound.plop(1.3);
    say('咦，水洼里有另一条街，挂满了灯笼！'); S.whale.x = 330; yield 3.0;
    say('还有一头鲸鱼慢慢游过去。'); yield* tween(5.5, (t) => { S.whale.x = lerp(330, 120, t); });
    S.twin.pose = 'wave'; say('水洼里的女孩在跟她招手。'); yield* tween(2.6, (t) => { S.twin.ph = t * 4; });
    say('点点她，跟她打个招呼。'); yield* press(twinInPuddle); S.girl.pose = 'wave'; sound.hi(); say('嗨！'); yield* tween(1.8, (t) => { S.girl.ph = t * 3; S.twin.ph = t * 3; });
    S.girl.pose = 'look'; S.twin.pose = 'look'; sound.giggle(); say('她说：“过来玩吧！”'); yield 2.6;
    say('点点小雨衣，跳进水洼。'); yield* press(girlAt);
    arrived = () => { S.twin.w = 1; S.twin.x = 330; S.twin.show = 1; S.twin.pose = 'look'; sound.rain(.0); sound.street(1); sound.song(2); };
    quiet(); yield* hopIn();
  } else { Object.assign(S.girl, { w: 1, x: KID.x, pose: 'look' }); S.A = 1; Object.assign(S.twin, { w: 1, x: 330, show: 1 }); sound.rain(0); sound.street(1); sound.song(2); }
  if (skip < 2) {
    say('扑通！她到了水洼那边。'); yield 2.6;
    say('这边没有雨，到处都是灯笼。'); yield 2.4;
    say('灯笼街的女孩跑过来了。'); yield* walk(S.twin, KID.x + 26, 2.4); S.twin.dir = -1; sound.giggle(); yield .8;
    say('看，鲸鱼游过来了！'); S.whale.y = whaleY(); yield* tween(4.2, (t) => { S.whale.x = lerp(430, 196, 1 - (1 - t) * (1 - t)); });
    say('点点鲸鱼。'); yield* press(() => [S.whale.x + 40, S.whale.y]); S.song = time; sound.whale(); say('鲸鱼唱起了歌。'); yield* tween(3.4, (t) => { S.whale.x = 196 - t * 18; });
    say('两个人一起放一盏天灯吧。'); yield* press(() => [KID.x + 13, KID.fy - 24]); S.girl.pose = 'up'; S.twin.pose = 'up'; sound.lantern();
    S.sky = { x: KID.x + 13, y: KID.fy - 26 }; say('天灯飞起来了。'); yield* tween(6.5, (t) => { S.sky.y = lerp(KID.fy - 26, Math.max(54, VY + 12), 1 - (1 - t) ** 1.6); S.sky.x = KID.x + 13 + Math.sin(t * 7) * 3; S.whale.x = 178 - t * 30; });
    S.girl.pose = 'look'; S.twin.pose = 'look'; say('飞得好高好高。'); yield 2.0;
  } else { S.A = 1; Object.assign(S.girl, { w: 1, x: KID.x, pose: 'look' }); Object.assign(S.twin, { w: 1, x: KID.x + 26, dir: -1, show: 1 }); S.whale.y = whaleY(); S.whale.x = 150; S.sky = { x: KID.x + 13, y: Math.max(54, VY + 12) }; sound.rain(0); sound.street(1); sound.song(2); }
  say('天晚了，小雨衣该回家了。'); S.twin.pose = 'wave'; yield* tween(2.6, (t) => { S.twin.ph = t * 4; S.whale.x -= .02; }); S.twin.pose = 'look';
  say('点点水洼，跳回去。'); yield* press(() => [MID.x + 6, MID.y + 10]);
  arrived = () => { Object.assign(S.twin, { w: 1, x: KID.x, fy: KID.fy, pose: 'wave', dir: 1, show: 1 }); S.rain = 0; sound.rain(0); sound.street(0); sound.song(3); };
  quiet(); yield* hopIn();
  say('回来了。雨停了。'); yield* tween(2.8, (t) => { S.twin.ph = t * 4; });
  S.twin.pose = 'look'; say('水洼里，灯笼还亮着。'); yield 2.8;
  say('晚安，水洼那边。'); sound.chime(); yield 3.4; sound.song(0); over = true; quiet(); yield .4; $('again').hidden = false;
}
const begin = () => { tale = tell(); rest = null; };
function on_(dt) { if (!tale) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tale.next(); if (r.done) tale = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); begin(); });
const mark = $('ring'), auto = Q.has('auto');
function step(dt) {
  time += dt; patience += dt; if (hush > 0 && (hush -= dt) <= 0) quiet(); on_(dt);
  if (auto) { if (!tale && !over && time > 2) begin(); if (goal && patience > 1.4) goal = null; }
  if (!tale && !over) { S.twin.pose = 'wave'; S.twin.ph = time * .8; }   // on the cover she waves from the puddle
  const gl = goal && patience > wait ? goal() : null; mark.classList.toggle('on', !!gl); if (gl) { const [x, y] = spot(...gl); mark.style.transform = `translate(${x}px,${y}px)`; }
}

// ------------------------------------------------------------------ a finger
function tap(cx, cy) {
  if (!tale && !over) { begin(); return; }
  const far = (p) => { const [a, b] = spot(...p); return Math.hypot(cx - a, cy - b); }, near = Math.max(64, Math.min(innerWidth, innerHeight) * .18);
  if (goal && far(goal()) < near) { goal = null; return; }
  if (S.flip >= 0 || S.dive > 0) return;
  if (far(girlAt()) < 44) { sound.giggle(); return; }
  const wx = cx / innerWidth * O.w + VX, wy = cy / innerHeight * O.h + VY, gy = rd(wy) - GL;
  if (gy >= 0 && gy < GH && PMASK[gy * WW + rd(wx)]) { S.rings.push([wx, wy, time]); if (S.rings.length > 12) S.rings.shift(); sound.plop(); return; }
}
cv.addEventListener('pointerup', (e) => tap(e.clientX, e.clientY));
const button = $('note'); let offNow = false; function toggle() { offNow = !offNow; sound.wake(); sound.mute(offNow); button.classList.toggle('off', offNow); button.setAttribute('aria-pressed', String(!offNow)); } button.addEventListener('click', toggle);
addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) toggle(); if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && document.activeElement?.tagName !== 'BUTTON') { sound.wake(); if (!tale && !over) begin(); else goal = null; } });

let last = 0;
function loop(now) { requestAnimationFrame(loop); const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now; step(dt); draw(); window.__FRAME__ = (window.__FRAME__ || 0) + 1; }
await document.fonts.load('24px Book', '水').catch(() => {});
requestAnimationFrame(loop);
window.__WALK__ = { step, draw, renderer: { render() {} }, info: {}, begin, sound, S, spot: (x, y) => spot(x, y), get goal() { const gl = goal && patience > wait ? goal() : null; return gl ? [gl[0], gl[1]] : null; }, get over() { return over; }, get said() { return line.classList.contains('on') ? line.textContent : ''; } };
