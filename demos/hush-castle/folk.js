// Small monsters who are far too loud for this time of night. Each looks along +z, stands on 0, and is about 1 high.
import * as THREE from 'three';
import { Kit, V, put, R, PLAIN, FUR, GOLD, FLAT, WOOD } from './kit.js';

const sph = new THREE.SphereGeometry(1, 22, 16); const part = (f) => { const k = new Kit(); f(k); return k.mesh(); };
/** `what`: 'drum', 'horn', 'pans'; or 'doze', fast asleep. */
export function monster(col, what, { horns = 2, belly = 0xf2dcc0 } = {}) {
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body); const doze = what === 'doze';
  body.add(part((k) => {
    k.add(sph, col, put(0, 0.44, 0, [0.36, 0.40, 0.33]), FUR); k.add(sph, belly, put(0, 0.36, 0.13, [0.25, 0.27, 0.225]), FUR);
    for (let i = 0; i < 70; i++) { const y = 1 - 1.75 * (i + 0.5) / 70; const a = i * 2.39996; const q = Math.sqrt(Math.max(0, 1 - y * y)); const d = V(Math.cos(a) * q, y, Math.sin(a) * q); if (d.z > 0.25 && y < 0.75) continue; const p = V(d.x * 0.355, 0.44 + d.y * 0.395, d.z * 0.325); k.tube([p, p.clone().addScaledVector(d, 0.04).add(V(0, -0.015, 0)), p.clone().addScaledVector(d, 0.075).add(V(0, -0.05, 0))], [0.048, 0.030, 0.004], col, FUR, 5); }
    if (horns === 1) k.tube([V(0, 0.80, 0.03), V(0.0, 0.90, 0.02), V(0.03, 1.00, 0.0)], [0.066, 0.046, 0.008], 0xf6e6b8, PLAIN, 9); else for (const s of [-1, 1]) k.tube([V(s * 0.17, 0.76, 0.02), V(s * 0.25, 0.86, 0.02), V(s * 0.24, 0.97, 0.03)], [0.062, 0.044, 0.008], 0xf6e6b8, PLAIN, 9);
    for (const s of [-1, 1]) { k.add(sph, col, put(s * 0.15, 0.07, 0.06, [0.105, 0.085, 0.145]), FUR); k.add(sph, 0xe8907c, put(s * 0.245, 0.47, 0.235, [0.05, 0.034, 0.03], s * 0.8), PLAIN); }
    if (doze) { for (const s of [-1, 1]) { const c = []; for (let i = 0; i <= 8; i++) { const a = -1.2 + i * 0.3; c.push(V(s * 0.125 + Math.sin(a) * 0.085, 0.575 - 0.045 * Math.cos(a), 0.33 - 0.10 * (s * 0.125 + Math.sin(a) * 0.085) ** 2 * 6)); } k.tube(c, c.map(() => 0.013), 0x241c2c, FLAT, 5); } k.add(sph, 0x7a2a34, put(0.02, 0.45, 0.335, [0.035, 0.030, 0.02]), PLAIN); }
    else { for (const s of [-1, 1]) { k.add(sph, 0xffffff, put(s * 0.125, 0.60, 0.245, [0.112, 0.125, 0.085]), PLAIN); k.add(sph, 0x1c1826, put(s * 0.115, 0.595, 0.308, [0.060, 0.070, 0.032]), FLAT); k.add(sph, 0xffffff, put(s * 0.115 - 0.022, 0.625, 0.334, [0.022, 0.024, 0.012]), FLAT); }
      k.add(sph, 0x6a2030, put(0, 0.385, 0.315, [0.125, 0.085, 0.055]), PLAIN); k.add(sph, 0xe87a78, put(0, 0.345, 0.345, [0.075, 0.035, 0.035]), PLAIN); for (const s of [-1, 1]) k.add(new THREE.ConeGeometry(0.026, 0.055, 5).rotateX(Math.PI), 0xfff6e0, put(s * 0.06, 0.435, 0.350), PLAIN); }
    if (what === 'drum') { k.add(new THREE.CylinderGeometry(0.20, 0.20, 0.20, 22), 0xd85a50, put(0, 0.23, 0.40, 1, 0, 0.35), PLAIN); for (const y of [-0.10, 0.10]) k.add(new THREE.TorusGeometry(0.20, 0.022, 7, 26).rotateX(Math.PI / 2), 0xf0c060, put(0, 0.23 + y * 0.94, 0.40 + y * 0.35, 1, 0, 0.35), GOLD); k.add(new THREE.CylinderGeometry(0.19, 0.19, 0.01, 22), 0xfaf0dc, put(0, 0.23 + 0.099, 0.40 + 0.036, 1, 0, 0.35), PLAIN); }
    if (what === 'horn') { const p = []; const r = []; for (let i = 0; i <= 10; i++) { const t = i / 10; p.push(V(0.03, 0.385 + t * 0.14, 0.34 + t * 0.44)); r.push(0.026 + 0.13 * t ** 3); } k.tube(p, r, 0xf0b850, GOLD, 16); k.tube([V(0.03, 0.42, 0.46), V(0.03, 0.33, 0.50), V(0.03, 0.36, 0.60), V(0.03, 0.45, 0.58)], [0.020, 0.020, 0.020, 0.020], 0xf0b850, GOLD, 8); }
  }));
  const arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(s * 0.32, 0.46, 0.08); a.add(part((k) => { k.tube([V(0, 0, 0), V(s * 0.07, -0.09, 0.07), V(s * 0.03, -0.12, 0.20)], [0.066, 0.058, 0.052], col, FUR, 9); k.ball(s * 0.03, -0.12, 0.21, 0.060, col, FUR); if (what === 'drum') { k.tube([V(s * 0.03, -0.11, 0.20), V(-s * 0.04, 0.05, 0.34)], [0.015, 0.013], 0xe8d0a0, WOOD, 6); k.ball(-s * 0.045, 0.06, 0.35, 0.035, 0xfaf0dc, PLAIN, 1, [1, 1, 1], 8); } if (what === 'pans') k.add(new THREE.SphereGeometry(0.19, 20, 6, 0, 6.2832, 0, 0.9).rotateZ(Math.PI / 2 * s), 0xf0c060, put(s * 0.03 - s * 0.10, -0.12, 0.24, [0.55, 1, 1]), GOLD); })); if (doze) a.rotation.x = 0.9; if (what === 'pans') a.rotation.set(-0.5, s * 0.35, s * 0.35); if (what === 'horn') a.rotation.set(-0.55, -s * 0.75, 0); if (what === 'drum') a.rotation.set(s > 0 ? -0.75 : -0.15, 0, 0); body.add(a); return a; });
  if (doze) { body.rotation.set(0.10, 0, 0.16); body.position.y = -0.06; }
  return { group: g, body, arms };
}
const word = (f) => { const k = new Kit(); f(k); return k.mesh(); }; const bar = (k, x0, y0, x1, y1, w, c) => { const l = Math.hypot(x1 - x0, y1 - y0); k.add(new THREE.BoxGeometry(l, w, 0.12), c, put((x0 + x1) / 2, (y0 + y1) / 2, 0, 1, 0, 0, Math.atan2(y1 - y0, x1 - x0)), FLAT); };
/** The sound of sleeping, and of not. */
export const zed = () => word((k) => { const c = new THREE.Color(1.0, 0.92, 0.70); bar(k, -0.5, 0.5, 0.5, 0.5, 0.2, c); bar(k, 0.5, 0.5, -0.5, -0.5, 0.2, c); bar(k, -0.5, -0.5, 0.5, -0.5, 0.2, c); });
export const note = (two) => word((k) => { const c = new THREE.Color(1.0, 0.80, 0.42); const head = (x) => { k.add(sph, c, put(x, -0.45, 0, [0.26, 0.20, 0.1], 0, 0, 0.35), FLAT); bar(k, x + 0.21, -0.42, x + 0.21, 0.62, 0.11, c); }; if (two) { head(-0.42); head(0.42); bar(k, -0.26, 0.62, 0.68, 0.62, 0.2, c); } else { head(0); bar(k, 0.21, 0.60, 0.56, 0.30, 0.13, c); } });
