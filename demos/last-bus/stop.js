// The bus stop at the edge of a wood: snow on the ground, a trodden path and the ruts of the road, the shelter with a pillow of snow on its roof, the street lamp, and bare trees fading into the dark. Then the ones who move: the little rabbit and her lantern, her mother, and the last bus.
import * as THREE from 'three';
import { Kit, V, R, put, LAMP, PLAIN, SNOW, METAL, GLASS, BARK, GLOW, FUR, SIGN } from './kit.js';

// the path: from the near left, curving in to the front of the shelter
export const PATH = [V(-4.6, 0, 9), V(-3.0, 0, 6.0), V(-1.6, 0, 3.6), V(-0.4, 0, 1.9), V(0.6, 0, 1.0), V(1.0, 0, 0.6)];
function pathDist(x, z) { let best = 1e9; for (let i = 0; i < PATH.length - 1; i++) { const a = PATH[i]; const b = PATH[i + 1]; const dx = b.x - a.x; const dz = b.z - a.z; const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz))); best = Math.min(best, Math.hypot(x - a.x - dx * t, z - a.z - dz * t)); } return best; }
const n2 = (x, z) => Math.sin(x * 0.7 + Math.sin(z * 0.5) * 1.3) * Math.cos(z * 0.6 - x * 0.2);
export function ground(x, z) { const d = pathDist(x, z); const bank = Math.exp(-((d - 0.75) ** 2) * 6) * 0.10; return n2(x, z) * 0.12 + bank - (d < 0.55 ? 0.05 * (1 - d / 0.55) : 0) + Math.max(0, -z - 3) * 0.02; }

export function stop() {
  const g = new THREE.Group();
  // ---- the snow ---------------------------------------------------------------------------------------------------------------------------------------------
  { const geo = new THREE.PlaneGeometry(60, 60, 220, 220).rotateX(-Math.PI / 2); const p = geo.attributes.position; const col = []; const wh = [];
    for (let i = 0; i < p.count; i++) { const x = p.getX(i); const z = p.getZ(i); p.setY(i, ground(x, z)); const d = pathDist(x, z); const k = d < 0.6 ? 1 : 0; col.push(...(k ? [0.74, 0.84, 0.82] : [0.92, 0.97, 0.94])); wh.push(1, k ? 1 : 0.35); }
    geo.computeVertexNormals(); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('aWhat', new THREE.Float32BufferAttribute(wh, 2)); const m = new THREE.Mesh(geo, (new Kit()).mesh().material); m.frustumCulled = false; g.add(m); }
  const k = new Kit();
  // rabbit tracks up the path: two long back feet, two little front ones, again and again
  for (let i = 0; i < 26; i++) { const t = i / 26; const seg = Math.min(PATH.length - 2, Math.floor(t * (PATH.length - 1))); const f = t * (PATH.length - 1) - seg; const p = PATH[seg].clone().lerp(PATH[seg + 1], f); if (p.z < 1.1) continue; const dir = PATH[seg + 1].clone().sub(PATH[seg]).normalize(); const side = V(-dir.z, 0, dir.x);
    for (const [s, a, l] of [[0.07, 0, 0.09], [-0.07, 0, 0.09], [0.03, 0.2, 0.05], [-0.03, 0.27, 0.05]]) { const q = p.clone().addScaledVector(side, s).addScaledVector(dir, a); k.add(new THREE.CircleGeometry(1, 10).rotateX(-Math.PI / 2), 0x6a8a84, put(q.x, ground(q.x, q.z) + 0.012, q.z, [0.035, 1, l], Math.atan2(dir.x, dir.z)), PLAIN); } }
  // the road in front of the shelter, under the snow: only the ruts of the buses that went by before show where it is
  for (const z of [1.95, 3.35]) { const pts = []; for (let x = -24; x <= 24; x += 0.8) pts.push(V(x, 0, z + Math.sin(x * 0.4) * 0.04)); for (let i = 0; i < pts.length - 1; i++) { const a = pts[i]; const c = pts[i + 1]; const m = a.clone().lerp(c, 0.5); k.add(new THREE.PlaneGeometry(0.86, 0.26).rotateX(-Math.PI / 2), 0x86a298, put(m.x, ground(m.x, m.z) + 0.01, m.z, 1, Math.atan2(-(c.z - a.z), c.x - a.x)), PLAIN); } }
  // ---- the shelter ----------------------------------------------------------------------------------------------------------------------------------------
  const X0 = -0.25; const X1 = 2.15; const Z0 = -0.6; const Z1 = 0.5; const H = 2.3; const M = 0x24302f;
  for (const [x, z] of [[X0, Z0], [X1, Z0], [X0, Z1], [X1, Z1]]) k.box(x, H / 2, z, 0.08, H, 0.08, M, METAL);
  k.box((X0 + X1) / 2, H + 0.05, (Z0 + Z1) / 2 + 0.05, X1 - X0 + 0.3, 0.1, Z1 - Z0 + 0.35, M, METAL);
  for (const y of [0.15, H - 0.08]) { k.box((X0 + X1) / 2, y, Z0, X1 - X0, 0.05, 0.05, M, METAL); k.box(X1, y, (Z0 + Z1) / 2, 0.05, 0.05, Z1 - Z0, M, METAL); }
  k.add(new THREE.PlaneGeometry(X1 - X0, H - 0.25), 0x34504c, put((X0 + X1) / 2, H / 2 + 0.03, Z0), GLASS); k.add(new THREE.PlaneGeometry(Z1 - Z0, H - 0.25).rotateY(Math.PI / 2), 0x34504c, put(X1, H / 2 + 0.03, (Z0 + Z1) / 2), GLASS);
  // a pillow of snow on the roof, hanging a little over the edge
  for (let i = 0; i < 26; i++) { const x = R(X0 - 0.05, X1 + 0.05); const z = R(Z0 - 0.05, Z1 + 0.2); const r = R(0.22, 0.36); k.add(new THREE.SphereGeometry(r, 10, 7), 0xeef6f0, put(x, H + 0.1 + r * 0.25, z, [1.3, 0.55, 1.1]), SNOW, 0); }
  // the light under the roof
  k.box(0.95, H - 0.03, -0.1, 1.2, 0.04, 0.12, 0xeaf8f0, GLOW, 0, 1.8);
  // timetable on the back wall, a bench, the round sign on its pole
  k.add(new THREE.PlaneGeometry(0.42, 0.52), 0x9cbab0, put(1.55, 1.38, Z0 + 0.03), SIGN); k.box(1.55, 1.38, Z0 + 0.015, 0.48, 0.58, 0.02, M, METAL);
  k.box(0.95, 0.47, Z0 + 0.22, 1.5, 0.05, 0.36, 0x3a4a46, METAL); for (const x of [0.3, 1.6]) k.box(x, 0.23, Z0 + 0.22, 0.05, 0.46, 0.3, M, METAL);
  k.add(new THREE.CylinderGeometry(0.03, 0.03, 2.6, 6), M, put(-0.75, 1.3, 1.05), METAL); k.add(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 16).rotateX(Math.PI / 2), 0xc8dcd2, put(-0.75, 2.5, 1.05, 1, 0.5), SIGN); k.box(-0.75, 2.5, 1.05, 0.22, 0.12, 0.06, M, METAL, 0.5);
  // ---- the street lamp ------------------------------------------------------------------------------------------------------------------------------------
  k.add(new THREE.CylinderGeometry(0.045, 0.07, LAMP.y + 0.1, 8), M, put(LAMP.x, (LAMP.y + 0.1) / 2, LAMP.z), METAL); k.add(new THREE.CylinderGeometry(0.12, 0.12, 0.25, 8), M, put(LAMP.x, 0.12, LAMP.z), METAL);
  k.add(new THREE.CylinderGeometry(0.10, 0.20, 0.22, 8), M, put(LAMP.x, LAMP.y + 0.2, LAMP.z), METAL); k.add(new THREE.CylinderGeometry(0.15, 0.10, 0.10, 8), 0xeaf8f0, put(LAMP.x, LAMP.y + 0.05, LAMP.z), GLOW, 3.0);
  k.add(new THREE.SphereGeometry(0.12, 8, 5), 0xeef6f0, put(LAMP.x, LAMP.y + 0.33, LAMP.z, [1.2, 0.5, 1.2]), SNOW, 0);
  // ---- bare trees behind, fading into the night -------------------------------------------------------------------------------------------------------------
  const branch = (p, dir, len, r, depth) => { const e = p.clone().addScaledVector(dir, len); k.tube([p, p.clone().lerp(e, 0.5).add(V(R(-0.1, 0.1), 0, R(-0.1, 0.1)) .multiplyScalar(len)), e], [r, r * 0.8, r * 0.6], 0x1c2827, BARK, 5); if (depth > 0) for (let i = 0; i < (depth > 2 ? 3 : 2); i++) { const d = dir.clone().add(V(R(-0.9, 0.9), R(0.1, 0.6), R(-0.9, 0.9))).normalize(); branch(e, d, len * R(0.55, 0.75), r * 0.62, depth - 1); } };
  for (let i = 0; i < 46; i++) { const x = R(-14, 14); const z = R(-15, -2.4); if (Math.abs(x - 0.9) < 1.6 && z > -3.2) continue; const h = R(2.4, 4.6); branch(V(x, ground(x, z) - 0.1, z), V(R(-0.08, 0.08), 1, R(-0.08, 0.08)).normalize(), h, R(0.07, 0.14), 3); }
  // far away, a house with its windows lit
  for (const [x, z, w] of [[-7.5, -18, 2.2], [5.5, -20, 1.8]]) { k.box(x, 0.9, z, w, 1.8, 1.6, 0x18242a, METAL); k.add(new THREE.ConeGeometry(w * 0.8, 1.0, 4), 0xdfeee6, put(x, 2.3, z, [1, 1, 0.8], Math.PI / 4), SNOW, 0); for (const dx of [-0.4, 0.4]) k.box(x + dx * w * 0.6, 1.0, z + 0.81, 0.3, 0.36, 0.02, 0xffa050, GLOW, 0, 1.4); }
  g.add(k.mesh()); return g;
}

const M = 0x24302f; const WHITE = 0xe4ece6; const RED = 0xd8402c;
/** A rabbit, its feet at the origin, looking toward +z. The little one sits; her mother stands, in a long coat, and carries a bag. */
export function bunny(big = false) {
  const k = new Kit(); const s = big ? 1.55 : 1;
  if (big) { k.add(new THREE.CylinderGeometry(0.11, 0.19, 0.42, 12), 0x4e6e66, put(0, 0.21, 0), FUR); k.add(new THREE.SphereGeometry(0.12, 12, 8), 0x4e6e66, put(0, 0.42, 0, [1, 0.6, 0.95]), FUR); k.box(0.2, 0.22, 0.02, 0.1, 0.12, 0.06, 0x2c4442, METAL, 0.2); k.tube([V(0.13, 0.42, 0.02), V(0.2, 0.33, 0.02)], [0.008, 0.008], 0x2c4442, METAL, 4); }
  else k.add(new THREE.SphereGeometry(0.17, 14, 10), WHITE, put(0, 0.17, 0, [1, 1.15, 0.95]), FUR);
  const y = big ? -0.03 : 0; // the little one's head sits on her round body; the mother's on her coat
  const at = (x, yy, z) => [x * s, (yy + y) * s, z * s];
  k.add(new THREE.SphereGeometry(0.13 * s, 14, 10), WHITE, put(...at(-0.02, 0.43, 0.03)), FUR);
  for (const sd of [-1, 1]) { k.add(new THREE.CapsuleGeometry(0.035 * s, 0.2 * s, 4, 8), WHITE, put(...at(-0.02 + sd * 0.05, 0.66, -0.01), 1, 0, -0.15, sd * -0.18), FUR); if (!big) k.add(new THREE.SphereGeometry(0.05, 8, 6), WHITE, put(sd * 0.09, 0.03, 0.17, [1, 0.7, 1.4]), FUR); else k.add(new THREE.SphereGeometry(0.06, 8, 6), WHITE, put(sd * 0.08, 0.03, 0.06, [1, 0.6, 1.5]), FUR); }
  k.add(new THREE.TorusGeometry(0.11 * s, 0.04 * s, 6, 14).rotateX(Math.PI / 2), RED, put(...at(-0.02, 0.33, 0.02)), FUR); k.add(new THREE.BoxGeometry(0.07 * s, 0.2 * s, 0.03 * s), RED, put(...at(0.06, 0.22, 0.13), 1, 0, 0.2, 0.15), FUR);
  for (const sd of [-1, 1]) k.add(new THREE.SphereGeometry(0.018 * s, 6, 4), 0x10181a, put(...at(-0.02 + sd * 0.055, 0.46, 0.14)), PLAIN);
  const g = new THREE.Group(); const m = k.mesh(); g.add(m); g.userData.body = m; return g;
}
/** The little lantern, its flame at the origin. */
export function lantern() {
  const k = new Kit(); k.box(0, -0.1, 0, 0.11, 0.02, 0.11, M, METAL); k.box(0, 0.08, 0, 0.09, 0.03, 0.09, M, METAL); k.add(new THREE.BoxGeometry(0.08, 0.15, 0.08), 0xffa050, put(0, -0.01, 0), GLOW, 0.95); k.tube([V(-0.04, 0.1, 0), V(0, 0.17, 0), V(0.04, 0.1, 0)], [0.008, 0.008, 0.008], M, METAL, 4);
  const g = new THREE.Group(); g.add(k.mesh()); return g;
}
/** The last bus, its middle at the origin, its front toward -x: lit windows down both sides, headlights, snow on its roof. */
export function bus() {
  const k = new Kit(); const L = 6; const D = 2.2; const H = 2.5; const y0 = 0.38; const B = 0x2c4442;
  k.box(0, y0 + H / 2, 0, L, H, D, B, METAL); k.box(0, y0 + 0.12, 0, L + 0.06, 0.24, D + 0.04, M, METAL);
  for (const sd of [-1, 1]) { for (let i = 0; i < 6; i++) { const x = -1.9 + i * 0.86; if (sd < 0 && i === 1) continue; k.box(x, y0 + 1.62, sd * (D / 2 + 0.006), 0.7, 0.78, 0.02, 0xffa050, GLOW, 0, 11.05); } k.box(-2.75, y0 + 1.2, sd * (D / 2 + 0.006), 0.02, 1.9, 0.02, M, METAL); }
  k.box(-2.0 + 0.86, y0 + 1.15, -(D / 2 + 0.006), 0.72, 1.85, 0.02, 0xffa050, GLOW, 0, 10.8);
  k.box(-L / 2 - 0.006, y0 + 1.55, 0, 0.02, 1.0, D - 0.3, 0xffa050, GLOW, 0, 10.7); k.box(-L / 2 - 0.006, y0 + 2.28, 0, 0.02, 0.22, D - 0.6, 0xeaf8f0, GLOW, 0, 11.6);
  for (const sd of [-1, 1]) { k.box(-L / 2 - 0.01, y0 + 0.5, sd * 0.78, 0.02, 0.16, 0.26, 0xeaf8f0, GLOW, 0, 13.0); k.box(L / 2 + 0.01, y0 + 0.5, sd * 0.85, 0.02, 0.2, 0.16, 0xff4a2a, GLOW, 0, 10.9); }
  for (const x of [-1.85, 1.85]) for (const sd of [-1, 1]) k.add(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 12).rotateX(Math.PI / 2), 0x0c1416, put(x, 0.38, sd * (D / 2 - 0.08)), METAL);
  for (let i = 0; i < 14; i++) { const x = -2.7 + i * 0.42; const r = 0.3 + Math.sin(i * 1.7) * 0.06; k.add(new THREE.SphereGeometry(r, 9, 6), 0xeef6f0, put(x, y0 + H + 0.03, Math.sin(i * 2.3) * 0.2, [1.2, 0.4, 2.2]), SNOW, 0); }
  const g = new THREE.Group(); g.add(k.mesh()); return g;
}
/** One hop's worth of prints: two long back feet and two little front ones; bigger for the mother. */
export function prints(big) { const k = new Kit(); const s = big ? 1.45 : 1; for (const [x, z, l] of [[0.07, 0, 0.09], [-0.07, 0, 0.09], [0.03, 0.2, 0.05], [-0.03, 0.27, 0.05]]) k.add(new THREE.CircleGeometry(1, 10).rotateX(-Math.PI / 2), 0x6a8a84, put(x * s, 0.012, z * s, [0.035 * s, 1, l * s]), PLAIN); return k.geo(); }
