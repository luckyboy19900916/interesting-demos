// 水洼那边 — a rainy street whose puddle shows another street, lit with lanterns.
// Pixel kit and the street/whale drawings follow OpenPixel "水洼倒影" by 喵老弟 / MarkMFFF (MIT, vendor/LICENSE-openpixel),
// re-laid out for a tall phone page: the street on top, one big puddle filling the bottom.
import {fl,rd,PI,clamp,hash,UU,FB,cu,fp,fr,fdisc,fell,fpoly,fline,fstroke,qpts,fpaint,sm,lerp,cap,mixU,mulU,outl,glow} from './pix.js';

const Q = new URLSearchParams(location.search);
const STILL = Q.has('still');

// ------------------------------------------------------------------ the world: 480 wide, 288 tall, ground from row 150
const WW = 480, WH = 288, GL = 150, GH = WH - GL;
const K = 1.75, OFF = 90, KA = 1.1;      // KA: people in the puddle are squashed less, so the girl there can be read               // puddle row wy shows the far street's row GL - (wy-GL)*K + OFF: squashed, as seen low over the ground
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
const BGS = [FB(WW, GL), FB(WW, GL)], BG = [FB(WW, GL), FB(WW, GL)], GND = FB(WW, GH);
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
  fdisc(B, 264, 30, 9, '#f8ecc8'); fdisc(B, 269, 27, 7.5, '#1a1648');           // crescent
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

function paintGround() {
  const G = GND, ramp = ['#20252c', '#23282f', '#171b21'];
  let y = 0, h = 3, r = 0;
  while (y < GH) { for (let x = 0; x < WW; x++) { const tw = h * 4, off = (r % 2) * tw / 2; const j = ((x + off) % tw) < 1; for (let k = 0; k < h && y + k < GH; k++) G.d[(y + k) * WW + x] = UU(k === 0 || j ? ramp[2] : ramp[(fl((x + off) / tw) + r) % 2]); } y += h; r++; h = Math.min(20, h + 1); }
  fr(G, 0, 0, WW, 2, '#11141a');
  const spill = [[STOREX0 + 6, STOREX1 - 6, '#7ad8e0', .15], [VENDX - 1, VENDX + 16, '#9cc0e4', .12]];
  for (const [x0, x1, c, a] of spill) for (let gy = 0; gy < 50; gy++) for (let x = x0 - fl(gy / 4); x < x1 + fl(gy / 4); x++) { if (x < 0 || x >= WW) continue; const s = gy < 10 ? 1 : gy < 26 ? .55 : .25; const i = gy * WW + x; G.d[i] = mixU(G.d[i], UU(c), a * s); }
  for (let x = STOREX0 + 10; x < STOREX1 - 8; x += 7) for (let gy = 4; gy < 52; gy++) if ((gy + x) % 3) G.d[gy * WW + x] = mixU(G.d[gy * WW + x], UU('#7ad8e0'), .2 * (1 - gy / 52));
  // the street lamp's pool, in flat steps
  for (let gy = 0; gy < GH; gy++) for (let x = 150; x < 300; x++) { const d = Math.hypot((x + .5 - LAMP.x) / 52, (gy + GL + .5 - LAMP.gy) / 16); if (d >= 1) continue; const s = d < .45 ? 1 : d < .75 ? .6 : .3; const i = gy * WW + x; G.d[i] = mixU(G.d[i], UU('#9ab4c6'), .16 * s); }
  for (let i = 0; i < WW * GH; i++) if (WET[i]) G.d[i] = mulU(G.d[i], .8);
  for (let gy = 0; gy < GH; gy++) for (let x = 150; x < 340; x++) {
    const i = gy * WW + x; if (PMASK[i]) continue; let v = 9; for (const [a, b, c, d] of PUD[0]) v = Math.min(v, ((x + .5 - a) / c) ** 2 + ((gy + GL + .5 - b) / d) ** 2);
    if (v < 2.6) G.d[i] = mixU(G.d[i], UU('#ff9a50'), v < 1.5 ? .12 : v < 2 ? .07 : .035);
  }
}
const STOREX0 = BLD[STORE][0], STOREX1 = STOREX0 + BLD[STORE][1], VENDX = BLD[VEND][0] + 24;
const LAMP = { x: POLE + 16, y: 67, gy: 204 };
paintRain(); paintLantern(); paintGround();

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
  const cr = pose === 'crouch' ? 3 : 0;
  if (pose === 'walk') { const a = Math.sin(ph * 2 * PI) * 3; cap(S, [[15, 34], [15 - a, 42]], 1.8, '#b8342a', boot); cap(S, [[19, 34], [19 + a, 42]], 1.8, '#b8342a', boot); }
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
  else cap(S, [[21, 20 + cr], [23, 27 + cr], [23, 31 + cr]], 1.7, w ? '#22306a' : cs, w ? '#2a3a7a' : coat);
  if (w) { fell(S, 6, 31 + cr, 3.5, 3.5, '#ffb050'); fr(S, 4, 27 + cr, 5, 1, '#2a1a10'); fr(S, 4, 35 + cr, 5, 1, '#2a1a10'); fp(S, 6, 31 + cr, '#fff0c0'); fline(S, 6, 24 + cr, 6, 27 + cr, '#5a3a2a'); cap(S, [[12, 20 + cr], [8, 24 + cr]], 1.4, '#22306a', '#2a3a7a'); }
  outl(S, w ? '#1a0e14' : '#0c0e13');
  return S;
}
// a black cat by the store; in the far street it is a white fox with a lantern tail
const SC = FB(34, 22); SC.fx = 17; SC.fy = 19;
function cat(w, ph) {
  const S = SC; S.d.fill(0); const t = Math.sin(ph * 2 * PI) * 2;
  if (!w) { const c = '#3a3e48'; fell(S, 16, 13, 6, 5, c); fdisc(S, 18, 7, 3.4, c); fpoly(S, [[15, 5], [15, 1], [17, 4]], c); fpoly(S, [[19, 4], [21, 1], [21, 6]], c); fstroke(S, qpts([11, 17], [5, 16 + t * .5], [5, 10 + t]), c, 1); fr(S, 13, 17, 7, 2, c); fp(S, 19, 7, '#c8d040'); fp(S, 17, 7, '#c8d040'); outl(S, '#0c0e13'); }
  else { const c = '#f2ece2'; fell(S, 16, 13, 6, 5, c); fdisc(S, 18, 7, 3.4, c); fpoly(S, [[15, 5], [15, 0], [18, 4]], '#e07a3a'); fpoly(S, [[18, 4], [21, 0], [21, 6]], '#e07a3a'); fell(S, 6, 12 + t * .5, 5, 3, c); fell(S, 3, 9 + t * .5, 3, 2.5, '#ffcc60'); fr(S, 13, 17, 7, 2, c); fp(S, 19, 7, '#d8342e'); outl(S, '#1a0e14'); }
  return S;
}
const KID = { x: 232, fy: 206 }, CATP = { x: 296, fy: 160 };

// ------------------------------------------------------------------ per-frame: lamp, lanterns, whale, sky lanterns
function dyn(t) {
  const B0 = BG[0], B1 = BG[1]; B0.d.set(BGS[0].d); B1.d.set(BGS[1].d);
  const fz = hash(fl(t / 3), 1, 9) < .05; fr(B0, LAMP.x - 2, LAMP.y, 4, 2, fz ? '#1f262f' : '#e8f0f4'); if (!fz) glow(B0, LAMP.x, LAMP.y + 3, 10, '#a8c8d8', .28);
  { const on = (fl(t / 110) % 3) !== 0, wx = 147; fr(B0, wx, 63, 12, 14, on ? '#7aa0b8' : '#1f262f'); if (on) for (let k = 0; k < 14; k += 3) fr(B0, wx, 63 + k, 12, 1, '#5a7a90'); }
  for (let i = 0; i < 6; i++) { const xx = ((i * 83 + t * .06) % WW + WW) % WW, yy = rd(118 - ((t * .28 + i * 53) % 130)); if (yy < 2) continue; fr(B1, fl(xx), yy, 3, 4, '#ffb050'); fp(B1, fl(xx) + 1, yy + 1, '#fff0c0'); glow(B1, xx + 1.5, yy + 2, 6, '#ff9a50', .3); }
  for (let n = 0, x = 6; x < WW; x += 18, n++) {
    const sw = Math.sin(t * .08 + x * .3) * 1.2;
    for (const [j, y] of WIRE(x).entries()) { if ((n + j) % 2) continue; const lx = rd(x + sw), ly = rd(y) + 2; fr(B1, lx, ly - 1, 1, 2, '#1a1018'); glow(B1, lx + .5, ly + 4, 8, '#ff7040', .28); fell(B1, lx + .5, ly + 4, 3, 3.5, '#e04a30'); fr(B1, lx - 1, ly + 2, 3, 4, '#ff9a50'); fp(B1, lx, ly + 3, '#fff0b0'); fr(B1, lx - 2, ly + 1, 5, 1, '#1a1018'); fr(B1, lx - 2, ly + 8, 5, 1, '#1a1018'); }
  }
  const wx = 275 - ((t * .35) % 260), wy = 54 + Math.sin(t * .02) * 3; whale(rd(Math.sin(t * .07) * 4));
  for (let y = 0; y < WHALE.h; y++) for (let x = 0; x < WHALE.w; x++) { const v = WHALE.d[y * WHALE.w + x]; if (!v) continue; const X = fl(wx) + x, Y = fl(wy) + y - 18; if (X >= 0 && X < WW && Y >= 0 && Y < GL) B1.d[Y * WW + X] = v; }
}

// ------------------------------------------------------------------ rain, ripples
function rain(O, t, x0, y0, n) {
  const c = UU('#56657a'), c2 = UU('#3e4a5a');
  for (let i = 0; i < n; i++) { const xs = hash(i, 1, 11) * (O.w + 60); let y = (hash(i, 2, 11) * 400 + t * 9) % (O.h + 40) - 20; const x = fl(xs - y * .12); for (let k = 0; k < 5; k++) { const yy = fl(y + k), xx = fl(x - k * .12); if (yy >= 0 && yy < O.h && xx >= 0 && xx < O.w) O.d[yy * O.w + xx] = k < 2 ? c2 : c; } }
}
const RIP = new Uint8Array(WW * GH), RA = new Uint32Array(WW * GH); const touched = [];
function ring(cx, cy, r, a) {
  const n = Math.max(12, fl(r * 7));
  for (let i = 0; i < n; i++) { const th = i / n * 2 * PI; for (const [rr, v] of [[r, 2], [r - 1.2, 1]]) { if (rr < .5) continue; const x = rd(cx + Math.cos(th) * rr), wy = rd(cy + Math.sin(th) * rr * .3); const gy = wy - GL; if (x < 0 || x >= WW || gy < 0 || gy >= GH) continue; const i2 = gy * WW + x; if (!PMASK[i2]) continue; if (!RIP[i2]) touched.push(i2); RIP[i2] = Math.max(RIP[i2], v === 2 && a > .5 ? 2 : 1); } }
}

// ------------------------------------------------------------------ one frame of the view window
let O = null, VX = 0, VY = 0;
function compose(t) {
  dyn(t);
  const B0 = BG[0], B1 = BG[1];
  // the far street's girl, upside down under her own feet
  RA.fill(0);
  { const S = kid(1, 'wave', t / 30), fy = KID.fy, x0 = KID.x; for (let gy = fy - GL; gy < GH; gy++) { const wy = gy + GL, sy = S.fy - rd((wy - fy) * KA); if (sy < 0) break; for (let sx = 0; sx < S.w; sx++) { const v = S.d[sy * S.w + sx]; if (!v) continue; const X = x0 + sx - S.fx; if (X >= 0 && X < WW) RA[gy * WW + X] = v; } } }
  for (const i of touched) RIP[i] = 0; touched.length = 0;
  PUD.forEach((pd, i) => { const [cx, cy, rx, ry] = pd[0]; for (let f = t - 16; f <= t; f++) { if (hash(i, f, 3) > rx / 200) continue; const u = hash(i, f, 4) * 2 * PI, rr = Math.sqrt(hash(i, f, 5)) * .8; ring(cx + Math.cos(u) * rr * rx, cy + Math.sin(u) * rr * ry, (t - f) * .55 + .5, 1 - (t - f) / 16); } });
  const tint = UU('#2a1a2c'), hi = UU('#ffd8a0'), rim = UU('#c08a68'), sky0 = B1.d[0];
  for (let y = 0; y < O.h; y++) {
    const wy = y + VY; if (wy < 0 || wy >= WH) { O.d.fill(sky0, y * O.w, y * O.w + O.w); continue; }
    if (wy < GL) { O.d.set(B0.d.subarray(wy * WW + VX, wy * WW + VX + O.w), y * O.w); continue; }
    const gy = wy - GL;
    for (let x = 0; x < O.w; x++) {
      const X = x + VX, i = gy * WW + X; if (!PMASK[i]) { O.d[y * O.w + x] = GND.d[i]; continue; }
      const r = RIP[i], sgy = r === 1 ? Math.max(0, gy - 2) : gy; let v = RA[sgy * WW + X];
      if (!v) { const rb = rd(GL - sgy * K + OFF); v = rb < 0 ? sky0 : B1.d[Math.min(GL - 1, rb) * WW + X]; }
      v = mixU(mulU(v, .94), tint, .1); if (r === 2) v = mixU(v, hi, .4); else if (gy > 0 && !PMASK[i - WW]) v = mixU(v, rim, .45);
      O.d[y * O.w + x] = v;
    }
  }
  blit(cat(0, t / 40), CATP.x, CATP.fy);
  blit(kid(0, 'look', 0), KID.x, KID.fy);
  rain(O, t, VX, VY, Math.round(O.w * O.h / 300));
}
function blit(S, x0, fy) { for (let sy = 0; sy < S.h; sy++) { const Y = fy + sy - S.fy - VY; if (Y < 0 || Y >= O.h) continue; for (let sx = 0; sx < S.w; sx++) { const v = S.d[sy * S.w + sx]; if (!v) continue; const X = x0 + sx - S.fx - VX; if (X >= 0 && X < O.w) O.d[Y * O.w + X] = v; } } }

// ------------------------------------------------------------------ page
const cv = document.getElementById('c'), g = cv.getContext('2d');
function fit() {
  const a = innerWidth / innerHeight;
  let w, h;
  if (a < 1) { h = WH; w = clamp(rd(h * a), 120, WW); VX = rd(240 - w / 2); VY = 0; }
  else { w = 400; h = Math.min(WH, rd(w / a)); VX = rd(240 - w / 2); VY = clamp(WH - h - 10, 0, WH - h); }
  O = FB(w, h); cv.width = w; cv.height = h; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
}
fit(); addEventListener('resize', fit);
let t = 0, last = performance.now();
function frame(now) {
  t += Math.min(.1, (now - last) / 1000) * 24; last = now;
  const tt = STILL ? 200 : fl(t);
  compose(tt); g.putImageData(O.im, 0, 0);
  window.__FRAME__ = (window.__FRAME__ || 0) + 1;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
