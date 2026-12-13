// The town on the slope: houses of plaster and dark timber with red and slate roofs, the town hall with its clock, the square with its fire, two hot springs, a stone bridge over the lava, lamps, bare trees, and the little dragon.
import * as THREE from 'three';
import { Kit, V, R, rnd, pick, put, PLAIN, ROCK, WOOD, WALL, ROOF, GLOW, WATER, SCALE, STONE } from './kit.js';
import { h, level, toRiver, toPath, PADS, RIVER } from './land.js';

const WIN = 0xffb860; const RED = [0xc4492a, 0xb2402a, 0xd0582e]; const SLATE = [0x3c4152, 0x46485a]; const PLASTER = [0xd8c6a4, 0xcdb894, 0xe0d0b0];
/** Each house: x, z, turn, width, depth, wall height, roof colour (0 red, 1 slate). Each has its own light switch, 1 to 17; the lamps are 18, the fire in the square 19, the fire bowl on the island 20, the dragon's lantern 21. */
export const HOUSES = [
  [1.6, -9.5, 0, 2.9, 1.8, 2.4, 0, 1], [3.9, -7.4, 1, 1.5, 1.7, 2.1, 1, 2], [0.05, -7.2, 1, 1.6, 1.4, 1.9, 0, 3], [3.15, -4.6, 0, 1.7, 1.5, 2.0, 0, 4], [-0.2, -3.6, 0, 1.4, 1.6, 1.8, 1, 5],
  [4.3, -2.3, 1, 1.3, 1.5, 1.8, 0, 6], [-4.3, -4.6, 1, 1.4, 1.4, 1.9, 0, 7], [-4.2, -0.6, 0, 1.4, 1.3, 1.7, 1, 8], [3.1, 1.9, 1, 1.6, 1.7, 1.9, 0, 9], [-2.15, 3.6, 0, 1.4, 1.5, 1.8, 0, 10],
  [3.9, 5.0, 1, 1.4, 1.4, 1.7, 1, 11], [-0.7, 7.0, 1, 1.3, 1.4, 1.6, 0, 12], [5.6, -5.4, 0, 1.2, 1.3, 1.6, 1, 13], [-5.4, 2.3, 1, 1.3, 1.3, 1.6, 0, 13], [5.6, 0.3, 0, 1.2, 1.2, 1.5, 0, 13], [1.9, -12.3, 1, 1.6, 1.4, 1.9, 1, 13], [-3.6, -12.6, 0, 1.4, 1.3, 1.7, 0, 13]].map(([x, z, t, w, d, hh, roof], i) => ({ x, z, ry: Math.PI / 4 + t * Math.PI / 2, w, d, hh, roof, g: i + 1 }));
export const SQUARE = { x: 1.95, z: -1.15 }; export const BOWL = { x: -3.25, z: -8.45 }; export const SPRINGS = [[3.95, -0.05, 0.62], [3.15, 0.75, 0.5]]; export const BRIDGE = { x: 0.45, z: 3.8, ry: 0.56 };
for (const o of HOUSES) PADS.push({ x: o.x, z: o.z, r: Math.max(o.w, o.d) * 0.62 + 0.25, y: level(o.x, o.z) });
PADS.push({ x: SQUARE.x, z: SQUARE.z, r: 1.25, y: level(SQUARE.x, SQUARE.z) }); for (const [x, z, r] of SPRINGS) PADS.push({ x, z, r: r + 0.25, y: level(SPRINGS[0][0], SPRINGS[0][1]) });

function house(k, o) {
  const y0 = h(o.x, o.z); const q = (dx, dy, dz) => V(dx, dy, dz).applyAxisAngle(V(0, 1, 0), o.ry).add(V(o.x, y0, o.z)); const at = (geo, col, dx, dy, dz, what, kk = 1, rx = 0, rz = 0) => { const p = q(dx, dy, dz); k.add(geo, col, put(p.x, p.y, p.z, 1, o.ry, rx, rz), what, kk); };
  const { w, d, hh } = o; const plaster = pick(PLASTER); const roofC = o.roof ? pick(SLATE) : pick(RED);
  at(new THREE.BoxGeometry(w + 0.12, 0.28, d + 0.12), 0x4a4652, 0, 0.0, 0, STONE);
  at(new THREE.BoxGeometry(w, hh, d), plaster, 0, 0.14 + hh / 2, 0, WALL, Math.max(1, Math.round(w / 0.55)));
  // the roof: two slopes over the long side, a little overhang, and the gable ends filled in
  const long = w >= d; const span = long ? d : w; const run = long ? w : d; const rise = span * 0.85; const top = 0.14 + hh; const slope = Math.atan2(rise, span / 2); const len = Math.hypot(rise, span / 2) + 0.16;
  for (const sd of [-1, 1]) { const g = new THREE.BoxGeometry(long ? run + 0.3 : len, 0.08, long ? len : run + 0.3); if (long) at(g, roofC, 0, top + rise / 2, sd * span / 4, ROOF, 9, sd * slope, 0); else at(g, roofC, sd * span / 4, top + rise / 2, 0, ROOF, 9, 0, -sd * slope); }
  { const s = new THREE.Shape(); s.moveTo(-span / 2, 0); s.lineTo(span / 2, 0); s.lineTo(0, rise); s.lineTo(-span / 2, 0); const tri = new THREE.ShapeGeometry(s); if (long) tri.rotateY(Math.PI / 2); for (const sd of [-1, 1]) at(tri, plaster, long ? sd * (run / 2 - 0.005) : 0, top, long ? 0 : sd * (run / 2 - 0.005), PLAIN, 1); }
  // a chimney on one slope
  at(new THREE.BoxGeometry(0.22, 0.7, 0.22), 0x5a5460, long ? run * 0.28 : span * 0.22, top + rise * 0.7, long ? span * 0.22 : run * 0.28, STONE);
  // windows on every side, one or two to a floor, and a door at the front
  const floors = hh > 1.65 ? 2 : 1;
  for (const [nx, nz, wide] of [[0, 1, w], [0, -1, w], [1, 0, d], [-1, 0, d]]) { const n = Math.max(1, Math.round(wide / 0.7)); for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) { const off = (i - (n - 1) / 2) * (wide / n); if (f === 0 && nz === 1 && i === 0 && n > 1) continue; const yy = 0.14 + (floors === 2 ? (f ? hh * 0.74 : hh * 0.32) : hh * 0.52); at(new THREE.BoxGeometry(nz ? 0.2 : 0.03, 0.27, nz ? 0.03 : 0.2), WIN, nx ? nx * (w / 2 + 0.005) : off, yy, nz ? nz * (d / 2 + 0.005) : off, GLOW, o.g * 10 + 1.7); } }
  at(new THREE.BoxGeometry(0.28, 0.5, 0.04), 0x3a2418, w / 2 > 0.6 ? -(w / 2 - 0.3) : 0, 0.14 + 0.25, d / 2 + 0.01, WOOD);
  return { q, top: q(0, top + rise, 0), chimney: q(long ? run * 0.28 : span * 0.22, top + rise * 0.7 + 0.4, long ? span * 0.22 : run * 0.28) };
}
/** Bare trees, burnt by the heat, dark against the ash. */
function tree(k, x, z, s) { const y = h(x, z); const branch = (p, dir, len, r, depth) => { const e = p.clone().addScaledVector(dir, len); k.tube([p, p.clone().lerp(e, 0.5).add(V(R(-0.06, 0.06), 0, R(-0.06, 0.06))), e], [r, r * 0.8, r * 0.55], 0x2c2220, WOOD, 4); if (depth > 0) for (let i = 0; i < (depth > 1 ? 3 : 2); i++) branch(e, dir.clone().add(V(R(-0.9, 0.9), R(0.2, 0.7), R(-0.9, 0.9))).normalize(), len * R(0.5, 0.72), r * 0.6, depth - 1); }; branch(V(x, y - 0.05, z), V(R(-0.1, 0.1), 1, R(-0.1, 0.1)).normalize(), 0.7 * s, 0.06 * s, 3); }
const lamp = (k, x, z) => { const y = h(x, z); k.add(new THREE.CylinderGeometry(0.03, 0.04, 1.0, 6), 0x24202a, put(x, y + 0.5, z), WOOD); k.box(x, y + 1.06, z, 0.13, 0.15, 0.13, WIN, GLOW, 0, 18 * 10 + 2.2); k.add(new THREE.ConeGeometry(0.12, 0.1, 4), 0x24202a, put(x, y + 1.18, z, 1, Math.PI / 4), WOOD); return V(x, y + 1.06, z); };
export const LAMPS = [[1.3, 2.3], [2.6, -2.4], [1.0, -5.2], [2.3, -7.6], [-0.9, 5.3], [2.4, 6.0], [0.9, -0.4], [-1.3, 4.6]];

export function town() {
  const k = new Kit(); const tops = []; const chimneys = [];
  const hall = []; for (const o of HOUSES) { const r = house(k, o); tops.push(r.top); chimneys.push(r.chimney); hall.push(r.q); }
  // for each house: where the dragon lands, on the side toward the camera, and the middle of its wall, to be pressed
  const y0s = HOUSES.map((o) => h(o.x, o.z)); const walls = HOUSES.map((o, i) => V(o.x, y0s[i] + 0.14 + o.hh * 0.5, o.z + (o.w + o.d) * 0.2));
  // a spot is no good if another house stands between it and the camera, which looks from down the hill (+z)
  const hidden = (x, z, i) => HOUSES.some((o, j) => j !== i && o.z > z && o.z - z < 3 && Math.abs(o.x - x) < (o.w + o.d) * 0.4 + 0.25);
  const fronts = HOUSES.map((o, i) => { for (const a of [0, 0.7, -0.7, 1.3, -1.3]) for (let e = (o.w + o.d) * 0.36 + 0.3; e > 0.4; e -= 0.08) { const x = o.x + Math.sin(a) * e; const z = o.z + Math.cos(a) * e; const y = h(x, z); if (Math.abs(y - y0s[i]) < 0.15 && toRiver(x, z).d > 0.9 && !hidden(x, z, i)) return V(x, y, z); } return V(o.x, y0s[i], o.z + (o.w + o.d) * 0.36); });
  let clock = null;
  // the town hall gets a clock tower over its door
  { const o = HOUSES[0]; const c = hall[0](0.35, 0, o.d / 2 - 0.15); const f = hall[0](0.35, 0, o.d / 2 + 0.24); k.box(c.x, c.y + 1.6, c.z, 0.75, 3.2, 0.75, PLASTER[0], WALL, o.ry, 1); k.add(new THREE.ConeGeometry(0.62, 1.1, 4), RED[0], put(c.x, c.y + 3.75, c.z, 1, o.ry + Math.PI / 4), ROOF, 6); k.add(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 18).rotateX(Math.PI / 2), 0xfff0c8, put(f.x, f.y + 2.6, f.z, 1, o.ry), GLOW, 1 * 10 + 1.8); clock = V(f.x, f.y + 2.6, f.z); }
  // the square: a ring of stones round a fire, and benches
  { const x = SQUARE.x; const z = SQUARE.z; const y = h(x, z); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; k.add(new THREE.DodecahedronGeometry(0.09, 0), 0x5a5560, put(x + Math.cos(a) * 0.32, y + 0.05, z + Math.sin(a) * 0.32, [1, 0.7, 1], a), ROCK); }
    for (const a of [0.3, 1.9, 3.6]) k.add(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 6).rotateZ(Math.PI / 2), 0x4a3020, put(x, y + 0.08, z, 1, a), WOOD);
    k.add(new THREE.ConeGeometry(0.17, 0.42, 7), 0xffa040, put(x, y + 0.27, z), GLOW, 192.6); k.add(new THREE.ConeGeometry(0.09, 0.3, 6), 0xfff0a0, put(x, y + 0.24, z), GLOW, 193.0);
    for (const [dx, dz, a] of [[-0.85, 0.3, 0.3], [0.7, 0.75, -1.0]]) { k.box(x + dx, y + 0.2, z + dz, 0.7, 0.06, 0.22, 0x5a3a26, WOOD, a); } }
  // hot springs: steaming blue-green water in a ring of stones
  for (const [x, z, r] of SPRINGS) { const y = h(x, z); k.add(new THREE.CircleGeometry(r, 24).rotateX(-Math.PI / 2), 0x3ab0a0, put(x, y + 0.03, z), WATER); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; k.add(new THREE.DodecahedronGeometry(0.1, 0), 0x6a6670, put(x + Math.cos(a) * r, y + 0.04, z + Math.sin(a) * r, [1.2, 0.6, 1], a), ROCK); } }
  // the stone bridge over the lava
  { const { x, z, ry } = BRIDGE; const ax = V(Math.cos(ry), 0, -Math.sin(ry)); const ya = h(x - ax.x * 1.2, z - ax.z * 1.2); const yb = h(x + ax.x * 1.2, z + ax.z * 1.2); const y = Math.max(ya, yb, toRiver(x, z).y + 0.5) + 0.05;
    k.add(new THREE.BoxGeometry(2.5, 0.16, 0.62), 0x8a8290, put(x, y, z, 1, ry), STONE); for (const sd of [-1, 1]) { const p = V(0, 0, sd * 0.28).applyAxisAngle(V(0, 1, 0), ry); k.add(new THREE.BoxGeometry(2.5, 0.2, 0.08), 0x5a5460, put(x + p.x, y + 0.17, z + p.z, 1, ry), STONE); }
    k.add(new THREE.TorusGeometry(0.62, 0.12, 6, 14, Math.PI), 0x5a5460, put(x, y - 0.62, z, [1, 0.9, 2.4], ry), STONE); BRIDGE.y = y + 0.08; }
  // a little stone shrine with a fire bowl on the island in the lava's loop
  { const { x, z } = BOWL; const y = h(x, z); k.box(x, y + 0.3, z, 0.5, 0.6, 0.5, 0x5a5460, STONE, 0.4); k.add(new THREE.CylinderGeometry(0.22, 0.14, 0.14, 10), 0x3a3640, put(x, y + 0.67, z), STONE); k.add(new THREE.ConeGeometry(0.13, 0.3, 6), 0xffa040, put(x, y + 0.86, z), GLOW, 202.4); BOWL.y = y + 0.86; }
  const lamps = LAMPS.map(([x, z]) => lamp(k, x, z));
  // bare trees and boulders, wherever there is room
  let n = 0; for (let i = 0; i < 400 && n < 46; i++) { const x = R(-13, 13); const z = R(-15, 13); const r = toRiver(x, z); if (r.d < r.w + 0.7 || toPath(x, z) < 0.6 || PADS.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + 0.45)) continue; tree(k, x, z, R(0.8, 1.5)); n++; }
  for (let i = 0, m = 0; i < 300 && m < 60; i++) { const x = R(-13, 13); const z = R(-15, 13); const r = toRiver(x, z); if (r.d < r.w * 0.5 + 0.3 || toPath(x, z) < 0.45 || PADS.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + 0.2)) continue; const s = R(0.12, 0.34); k.add(new THREE.DodecahedronGeometry(s, 0), pick([0x3a3846, 0x46424e, 0x2e2c38]), put(x, h(x, z) + s * 0.3, z, [1, 0.7, 1], R(0, 3)), ROCK); m++; }
  // dry orange scrub on the ash, and barrels and crates by the houses
  for (let i = 0, m = 0; i < 900 && m < 150; i++) { const x = R(-12, 12); const z = R(-15, 12); const r = toRiver(x, z); if (r.d < r.w * 0.5 + 0.35 || toPath(x, z) < 0.5 || PADS.some((p) => Math.hypot(x - p.x, z - p.z) < p.r)) continue; const y = h(x, z); const c = pick([0xb4602c, 0x9a4a26, 0xc8783a, 0x7a3a22]); for (let j = 0; j < 3; j++) k.add(new THREE.DodecahedronGeometry(R(0.05, 0.09), 0), c, put(x + R(-0.1, 0.1), y + 0.03, z + R(-0.1, 0.1), [1, R(0.6, 1.1), 1], R(0, 3)), PLAIN); m++; }
  for (const o of HOUSES) for (let j = 0; j < 2; j++) { const a = o.ry + pick([0.4, 2.0, 3.6, 5.2]) + R(-0.2, 0.2); const rr = Math.max(o.w, o.d) * 0.62 + 0.12; const x = o.x + Math.sin(a) * rr; const z = o.z + Math.cos(a) * rr; if (toRiver(x, z).d < 0.9) continue; const y = h(x, z);
    if (rnd() < 0.5) k.add(new THREE.CylinderGeometry(0.1, 0.1, 0.26, 8), 0x6a4026, put(x, y + 0.13, z), WOOD); else k.box(x, y + 0.11, z, 0.22, 0.22, 0.22, 0x8a6440, WOOD, R(0, 1)); }
  void RIVER;
  return { mesh: k.mesh(), tops, chimneys, lamps, walls, fronts, clock };
}
/** The little dragon: red with a cream tummy, two stubby horns, small wings, and a lantern of fire in her paws. Her feet are at the origin; she looks toward +z. */
export function dragon() {
  const k = new Kit(); const C = 0xd4482a; const T = 0xf2d2a2;
  k.ball(0, 0.2, 0, 0.2, C, SCALE, 1, [1, 1.12, 0.95], 14); k.ball(0, 0.2, 0.09, 0.15, T, SCALE, 1, [1, 1.1, 0.7], 12);
  k.ball(0, 0.48, 0.03, 0.16, C, SCALE, 1, [1.08, 0.95, 1], 14); k.ball(0, 0.44, 0.15, 0.09, C, SCALE, 1, [1.2, 0.8, 1], 10);
  for (const sd of [-1, 1]) { k.add(new THREE.ConeGeometry(0.035, 0.12, 6), T, put(sd * 0.08, 0.62, -0.02, 1, 0, -0.3, sd * -0.35), SCALE); k.ball(sd * 0.075, 0.5, 0.14, 0.035, 0xffffff, PLAIN, 1, [1, 1.2, 0.6], 8); k.ball(sd * 0.078, 0.5, 0.165, 0.02, 0x1a1010, PLAIN, 1, [1, 1.2, 0.6], 6);
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.2, 0.12); s.lineTo(0.16, -0.02); s.lineTo(0.22, -0.08); s.lineTo(0, -0.05); k.add(new THREE.ShapeGeometry(s), 0xa8341e, put(sd * 0.12, 0.3, -0.12, [sd, 1, 1], sd * 0.6), SCALE);
    k.ball(sd * 0.1, 0.03, 0.08, 0.06, C, SCALE, 1, [1, 0.6, 1.3], 8); }
  k.tube([V(0, 0.1, -0.15), V(0.1, 0.06, -0.3), V(0.25, 0.05, -0.28), V(0.3, 0.08, -0.15)], [0.07, 0.05, 0.035, 0.02], C, SCALE, 6);
  // the lantern
  k.box(0, 0.22, 0.24, 0.1, 0.02, 0.1, 0x2a2228, WOOD); k.box(0, 0.34, 0.24, 0.08, 0.02, 0.08, 0x2a2228, WOOD); k.box(0, 0.28, 0.24, 0.075, 0.1, 0.075, 0xffb050, GLOW, 0, 212.4);
  const g = new THREE.Group(); const m = k.mesh(); g.add(m); g.userData.body = m; return g;
}
