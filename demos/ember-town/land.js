// The ground: a volcano's slope in steps, ash on the flat tops and dark rock on the faces, a river of lava that falls over a cliff, loops round a little island and runs down through the town, and the cobbled paths.
import * as THREE from 'three';
import { Kit, V, LAND, LAVA, paint } from './kit.js';

const fr = (x) => x - Math.floor(x);
const n2 = (x, z) => fr(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453);
function smooth(x, z) { const i = Math.floor(x); const j = Math.floor(z); const f = x - i; const g = z - j; const u = f * f * (3 - 2 * f); const v = g * g * (3 - 2 * g); return (n2(i, j) * (1 - u) + n2(i + 1, j) * u) * (1 - v) + (n2(i, j + 1) * (1 - u) + n2(i + 1, j + 1) * u) * v; }
export const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The lava's way down: x, z, the height of its surface, and how wide it is. */
export const RIVER = [[-1.3, -14.5, 5.9, 0.55], [-1.35, -11.7, 5.8, 0.55], [-1.5, -11.05, 3.1, 0.75], [-2.6, -10.45, 3.05, 1.15], [-4.2, -10.0, 3.0, 1.35], [-5.05, -8.6, 2.95, 1.45], [-4.5, -7.1, 2.9, 1.3], [-3.1, -6.55, 2.82, 1.1], [-2.0, -5.7, 2.6, 0.8],
  [-2.25, -3.6, 2.15, 0.6], [-2.3, -1.6, 1.78, 0.55], [-1.45, 0.6, 1.36, 0.55], [-0.45, 2.4, 0.98, 0.55], [0.45, 3.8, 0.66, 0.5], [1.55, 5.6, 0.3, 0.5], [2.3, 7.8, -0.16, 0.55], [2.6, 10.5, -0.75, 0.6], [2.9, 15, -1.6, 0.65]].map(([x, z, y, w]) => ({ x, z, y, w }));
/** Where the river is nearest (x, z): how far away, its height and width there, and how far along it. */
export function toRiver(x, z) { let best = { d: 1e9, y: 0, w: 0, s: 0 }; let run = 0; for (let i = 0; i < RIVER.length - 1; i++) { const a = RIVER[i]; const b = RIVER[i + 1]; const dx = b.x - a.x; const dz = b.z - a.z; const L = Math.hypot(dx, dz); const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (L * L))); const d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t); if (d < best.d) best = { d, y: a.y + (b.y - a.y) * t, w: a.w + (b.w - a.w) * t, s: run + L * t }; run += L; } return best; }
/** Flat places cut for the houses, the square and the springs: x, z, radius. Each takes the height of its own step. */
export const PADS = [];
export const STEP = 1.3;
const raw = (x, z) => 1.3 - z * 0.2 + (smooth(x * 0.3 + 3, z * 0.3) - 0.5) * 1.4 + ss(5.5, 9, Math.abs(x)) * ((smooth(x * 0.8 + 7, z * 0.8) - 0.5) * 4.2 + 0.9) + 2.2 * ss(-10.5, -11.5, z);
const terrace = (y) => { const k = Math.floor(y / STEP); return (k + ss(0.86, 0.98, y / STEP - k)) * STEP; };
export const level = (x, z) => Math.floor(raw(x, z) / STEP) * STEP;
// the lava runs in a channel of its own, cut well down into the ground, and never runs uphill
for (let i = RIVER.length - 1; i >= 0; i--) { const p = RIVER[i]; if (i === 1 || i === 0) continue; p.y = Math.min(terrace(raw(p.x, p.z)), terrace(raw(p.x + 1, p.z)), terrace(raw(p.x - 1, p.z))) - 0.75; }
for (let i = RIVER.length - 2; i >= 2; i--) RIVER[i].y = Math.max(RIVER[i].y, RIVER[i + 1].y + 0.03);
RIVER[0].y = RIVER[1].y = Math.min(terrace(raw(RIVER[1].x, RIVER[1].z)), terrace(raw(RIVER[1].x, RIVER[1].z + 0.6))) - 0.6;
/** Crags of dark rock round the edges: x, z, how wide, how high. */
export const CRAGS = [[-6.6, 6.2, 2.4, 2.2], [-7.4, -1.6, 2.0, 1.8], [7.2, -9.4, 2.6, 2.6], [7.0, 7.4, 2.2, 1.9], [6.9, 2.6, 1.4, 1.4], [-7.2, -12.6, 2.2, 1.6], [-0.4, 11.4, 2.6, 1.6]];
/** The height of the ground at (x, z). */
export function h(x, z) {
  let y = terrace(raw(x, z)); for (const [cx, cz, r, ch] of CRAGS) { const d = Math.hypot(x - cx, z - cz) / r + (smooth(x * 1.7 + 5, z * 1.7) - 0.5) * 0.7; if (d < 1) y += ch * ss(1, 0.72, d) + 0.25 * ss(0.7, 0.2, d) * smooth(x * 3, z * 3); } for (const p of PADS) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + 0.7) y = y + (p.y - y) * ss(p.r + 0.7, p.r, d); }
  const r = toRiver(x, z); y = Math.min(y, r.y - 0.22 + ss(r.w * 0.5, r.w * 0.5 + 0.55, r.d) * 4); return y;
}
/** Paths, as lines of points on the ground. */
export const PATHS = [[V(0.2, 0, 4.4), V(1.1, 0, 2.6), V(1.8, 0, 0.6), V(1.9, 0, -1.2), V(1.6, 0, -3.2), V(1.4, 0, -5.4), V(1.5, 0, -7.6), V(1.6, 0, -8.6)], [V(1.9, 0, -1.2), V(3.6, 0, -0.6)], [V(1.6, 0, -3.2), V(0.1, 0, -3.0)], [V(0.6, 0, 3.2), V(-1.2, 0, 4.6), V(-1.4, 0, 6.6), V(-0.9, 0, 9.5)], [V(1.6, 0, 5.8), V(3.4, 0, 5.4)]];
export function toPath(x, z) { let best = 9; for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) { const a = p[i]; const b = p[i + 1]; const dx = b.x - a.x; const dz = b.z - a.z; const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz))); best = Math.min(best, Math.hypot(x - a.x - dx * t, z - a.z - dz * t)); } return best; }

export function land() {
  const g = new THREE.Group();
  // ---- the ground -------------------------------------------------------------------------------------------------------------------------------------
  { const geo = new THREE.PlaneGeometry(40, 44, 260, 286).rotateX(-Math.PI / 2); geo.translate(0, 0, 0.5); const p = geo.attributes.position; const wh = []; const col = [];
    for (let i = 0; i < p.count; i++) { const x = p.getX(i); const z = p.getZ(i); p.setY(i, h(x, z)); const d = toPath(x, z); wh.push(LAND, d < 0.42 ? 1 : d < 0.6 ? 0.5 : 0); col.push(1, 1, 1); }
    geo.computeVertexNormals(); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('aWhat', new THREE.Float32BufferAttribute(wh, 2)); const m = new THREE.Mesh(geo, paint); m.frustumCulled = false; g.add(m); }
  // ---- the lava: one ribbon from the top of the fall to the bottom of the picture ------------------------------------------------------------------------------
  { const k = new Kit(); const pts = []; for (let i = 0; i < RIVER.length - 1; i++) { const a = RIVER[i]; const b = RIVER[i + 1]; const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.12); for (let j = 0; j < n; j++) { const t = j / n; pts.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y: a.y + (b.y - a.y) * t, w: a.w + (b.w - a.w) * t }); } } pts.push(RIVER[RIVER.length - 1]);
    // smooth the corners a little
    for (let pass = 0; pass < 3; pass++) for (let i = 1; i < pts.length - 1; i++) { pts[i].x = (pts[i - 1].x + pts[i].x * 2 + pts[i + 1].x) / 4; pts[i].z = (pts[i - 1].z + pts[i].z * 2 + pts[i + 1].z) / 4; }
    const pos = []; const nor = []; const uv = []; const idx = []; let run = 0;
    pts.forEach((p, i) => { const q = pts[Math.min(i + 1, pts.length - 1)]; const o = pts[Math.max(i - 1, 0)]; let dx = q.x - o.x; let dz = q.z - o.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; if (i) run += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z); const w = p.w * 0.5 + 0.12;
      for (const s of [-1, 1]) { pos.push(p.x - dz * w * s, p.y + 0.02, p.z + dx * w * s); nor.push(0, 1, 0); uv.push(s < 0 ? 0 : 1, run / 1.4); } if (i) { const b = i * 2; idx.push(b - 2, b - 1, b, b - 1, b + 1, b); } });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); k.add(geo, 0xffffff, undefined, LAVA);
    g.add(k.mesh()); }
  return g;
}
/** Points along the lava where its light is strongest, for lighting what is near. */
export const GLOWS = [[-1.5, -11.0], [-4.0, -10.0], [-4.9, -8.0], [-3.0, -6.6], [-2.2, -3.6], [-1.6, 0.2], [0.4, 3.8], [2.2, 7.6]].map(([x, z]) => { const r = toRiver(x, z); return V(x, r.y + 0.5, z); });
