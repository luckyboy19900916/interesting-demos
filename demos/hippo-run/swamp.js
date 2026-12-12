// The drowned wood at sunset: trees on stilts, hanging moss, reeds, lily pads. It comes in three bands, near, middle and far, so that the near ones can go by faster; each repeats along x every `P`, and the far one stands still.
import * as THREE from 'three';
import { Kit, R, rnd, pick, V, put, PLAIN, LEAF, BARK, FLAT } from './kit.js';

const BARKS = [0x4a2440, 0x5a2a44, 0x42203c]; const LEAVES = [0x5a2850, 0x6c2f52, 0x4a2248]; const BLOB = [new THREE.IcosahedronGeometry(1, 1), new THREE.IcosahedronGeometry(1, 2)]; let blob = BLOB[0];
/** A tree standing on its roots in the water, with flat clouds of leaves. */
/** `lite`: far enough off that fewer roots and branches will do. */
export function mangrove(k, x, z, h, r, { roots = 7, spread = 1, crown = 5, lean = 0, lite = false } = {}) { if (lite) roots = Math.min(roots, 4); const sides = lite ? 5 : 9;
  const at = (f) => V(x + lean * f * f * h * 0.3 + Math.sin(f * 5 + x) * r * 0.5, 0.75 + f * (h - 0.75), z); const p = []; const w = []; for (let i = 0; i <= 8; i++) { const f = i / 8; p.push(at(f)); w.push(r * (1 - f * 0.55) * (1 + 0.5 * Math.exp(-f * 8))); } k.tube(p, w, pick(BARKS), BARK, sides);
  for (let i = 0; i < roots; i++) { const a = i / roots * 6.2832 + x; const s = R(0.8, 1.25) * spread; const top = R(0.6, 1.7); const e = V(x + Math.cos(a) * s, -0.3, z + Math.sin(a) * s * 0.7); const c = V(x + Math.cos(a) * r * 0.6, top, z + Math.sin(a) * r * 0.6); const m = V(x + Math.cos(a) * s * 0.75, top * 0.75, z + Math.sin(a) * s * 0.5); const q = []; const t = []; for (let j = 0; j <= 7; j++) { const f = j / 7; q.push(c.clone().multiplyScalar((1 - f) ** 2).addScaledVector(m, 2 * f * (1 - f)).addScaledVector(e, f * f)); t.push(r * (0.34 - 0.18 * f)); } k.tube(q, t, pick(BARKS), BARK, lite ? 4 : 6); }
  for (let i = 0; i < (lite ? 2 : 4); i++) { const f = R(0.45, 0.85); const a = at(f); const s = i % 2 ? 1 : -1; const e = V(a.x + s * R(0.9, 1.8) * spread, a.y + R(0.5, 1.1), z + R(-0.5, 0.5)); k.tube([a, a.clone().lerp(e, 0.5).add(V(0, 0.12, 0)), e], [r * 0.34, r * 0.24, r * 0.10], pick(BARKS), BARK, lite ? 4 : 6); cloud(k, e.x, e.y + 0.1, e.z, R(0.8, 1.2) * spread, lite ? 3 : 5); }
  for (let i = 0; i < crown; i++) cloud(k, x + R(-1.5, 1.5) * spread + lean * h * 0.3, h + R(-0.5, 0.7), z + R(-0.6, 0.6), R(0.9, 1.5) * spread, lite ? 4 : 5);
}
export function cloud(k, x, y, z, s, n = 5) { const c = pick(LEAVES); for (let i = 0; i < n; i++) { const a = i * 2.4; const q = i ? 0.75 : 0; const r = s * (i ? R(0.42, 0.62) : 0.70); k.add(blob, c, put(x + Math.cos(a) * s * q, y + Math.sin(a) * s * q * 0.16 + R(-0.05, 0.05), z + Math.sin(a) * s * q * 0.5, [r, r * 0.36, r * 0.7], R(0, 3)), LEAF); } }
/** `fine`: leaves are rounder close to. */
const band = (fine, f) => { blob = BLOB[fine ? 1 : 0]; const k = new Kit(); f(k); const m = k.mesh(); m.geometry.computeBoundingSphere(); m.frustumCulled = true; return m; };
export function swamp() {
  // far off, only shapes; with a gap where the sun goes down
  const far = band(false, (k) => { for (let i = 0; i < 16; i++) { const x = (i - 7.5) * 4.2 + R(-1, 1); const z = R(-46, -36); if (Math.abs(x - 0.6) < 5) continue; mangrove(k, x, z, R(5, 8), 0.28, { roots: 5, spread: 1.7, crown: 4, lite: true }); } });
  // the middle: P 48
  const mid = band(false, (k) => { for (let i = 0; i < 14; i++) { const x = -24 + (i + 0.5) * 48 / 14 + R(-0.6, 0.6); mangrove(k, x, R(-24, -18), R(5.0, 7.5), 0.26, { spread: 1.4, crown: 4, lite: true }); } for (let i = 0; i < 8; i++) { const x = -24 + (i + 0.5) * 6 + R(-1, 1); mangrove(k, x, R(-15, -10), R(6.5, 8.4), R(0.24, 0.32), { spread: 1.3, crown: 5, lean: R(-0.1, 0.1) }); } });
  // close by: P 16
  const near = band(false, (k) => {
    mangrove(k, -2.55, -2.6, 6.6, 0.30, { roots: 8, spread: 1.05, crown: 7, lean: 0.12 }); mangrove(k, 2.85, -3.4, 7.2, 0.32, { roots: 8, spread: 1.1, crown: 7, lean: -0.1 }); mangrove(k, 6.9, -4.6, 6.2, 0.26, { roots: 6, spread: 1.0, crown: 5, lean: 0.05 });
    for (let i = 0; i < 22; i++) cloud(k, R(-8, 8), R(5.5, 6.6), R(-3.5, -1.5), R(0.8, 1.2));
    for (let i = 0; i < 110; i++) { const x = R(-8, 8); const z = R(-4, -1.5); const y = R(5.2, 6.0); const l = R(0.5, 1.7) * (0.3 + 0.9 * Math.min(1, Math.abs(((x + 8) % 5.5) - 2.75) / 2)); const b = R(-0.10, 0.10); const p = []; const w = []; for (let j = 0; j <= 8; j++) { const f = j / 8; p.push(V(x + b * Math.sin(f * 3), y - l * f, z)); w.push(0.020 * (1 - f) + 0.004); } k.tube(p, w, pick(LEAVES), PLAIN, 4); if (rnd() < 0.5) for (let j = 2; j < 8; j += 2) k.add(blob, pick(LEAVES), put(p[j].x, p[j].y, z, [0.05, 0.075, 0.03]), LEAF); }
    const reed = (x, z, h, fat = 0) => { const l = R(-0.16, 0.16); k.tube([V(x, -0.2, z), V(x + l * 0.4, h * 0.6, z), V(x + l * 1.2, h, z)], [0.022, 0.018, 0.006], pick(BARKS), PLAIN, 4); if (fat) k.ball(x + l * 0.98, h * 0.88, z, 0.05, 0x4a2030, PLAIN, 1, [1, 2.8, 1], 10); };
    for (const [x, z, n, h] of [[-2.0, 3.4, 12, 1.5], [5.9, 3.8, 11, 1.4], [-2.9, 0.6, 10, 1.8], [3.0, -0.6, 10, 1.7], [-6.2, 4.9, 6, 0.8], [0.9, 5.0, 5, 0.7], [-3.6, -6, 10, 1.6], [3.4, -7, 9, 1.6], [-7.0, -0.4, 8, 1.6]]) for (let i = 0; i < n; i++) reed(x + R(-0.65, 0.65), z + R(-0.4, 0.4), h * R(0.6, 1.1), rnd() < 0.4);
    for (let i = 0; i < 44; i++) { const x = R(-8, 8); const z = R(-8, 5.2); if (Math.abs(z - 0.6) < 1.2) continue; const s = R(0.16, 0.34); const g = new THREE.CircleGeometry(s, 18, 0.3, 5.7).rotateX(-Math.PI / 2); k.add(g, pick([0x3e6a4a, 0x4c7a4c, 0x35583f]), put(x, 0.015, z, 1, R(0, 6)), PLAIN); if (rnd() < 0.35) for (let j = 0; j < 10; j++) { const a = j * 0.628 * (j > 5 ? 1.5 : 1); k.ball(x + Math.cos(a) * 0.06, 0.06 + (j > 5 ? 0.04 : 0), z + Math.sin(a) * 0.06, 0.05, j > 5 ? 0xffe0d8 : 0xff9aa4, PLAIN, 1, [0.7, 1.2, 0.7], 6); } }
  });
  return { far, layers: [{ mesh: near, P: 16, k: 1 }, { mesh: mid, P: 48, k: 0.55 }] };
}
