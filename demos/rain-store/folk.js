// Who is up at this hour: a cat who minds the shop, and whoever comes in out of the rain.
import * as THREE from 'three';
import { Kit, put } from './kit.js';

const INK = 0x2a2236; const S = 0.34; // how much of its own colour a guest keeps in the dark
const eyes = (k, y, z, gap, r, what, c = INK) => { for (const s of [-1, 1]) { k.ball(s * gap, y, z, r, c, what, [0.85, 1.15, 0.5]); k.ball(s * gap + r * 0.28, y + r * 0.4, z + r * 0.42, r * 0.3, 0xffffff, what ? 1 : 2); } };
const smiles = (k, y, z, gap, r, what) => { for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(r * 1.15, r * 0.34, 6, 14, Math.PI), INK, put(s * gap, y - r * 0.5, z + r * 0.35), what, null, false); };
const cheeks = (k, y, z, gap, r, what) => { for (const s of [-1, 1]) k.ball(s * gap, y, z, r, 0xf29a8a, what, [1.2, 0.8, 0.4]); };
/** Somebody: a body that stays as it is, and eyes that can be open or smiling. */
function body(draw, ey, ez, gap, r, what = 0) {
  const k = new Kit(); const open = new Kit(); const shut = new Kit(); draw(k); eyes(open, ey, ez, gap, r, what); smiles(shut, ey, ez, gap, r, what); const group = new THREE.Group(); const a = open.mesh(); const b = shut.mesh(); b.visible = false; group.add(k.mesh(), a, b);
  return { group, smile(on) { a.visible = !on; b.visible = on; } };
}
const feet = (k, c, gap = 0.13) => { for (const s of [-1, 1]) k.ball(s * gap, 0.05, 0.08, 0.10, c, S, [0.9, 0.6, 1.3]); };
/** Both arms held out in front, ready for something warm. */
const arms = (k, sleeve, paw, y = 0.6, up = false) => { if (up) { k.rod([0.22, 0.62, 0.06], [0.34, 0.74, 0.24], 0.075, sleeve, S, 10); k.ball(0.35, 0.77, 0.26, 0.075, paw, S); } else { k.rod([0.22, y, 0.06], [0.17, y - 0.10, 0.30], 0.07, sleeve, S, 10); k.ball(0.15, y - 0.11, 0.33, 0.07, paw, S); } k.rod([-0.22, y, 0.06], [-0.17, y - 0.10, 0.30], 0.07, sleeve, S, 10); k.ball(-0.15, y - 0.11, 0.33, 0.07, paw, S); };

export function cat() {
  const w = 1; const fur = 0xf2b56a;
  return body((k) => {
    k.cyl(0, 0, 0, 0.30, 0.62, 0x2f9a72, w, 0.21); k.ball(0, 0.60, 0, 0.215, 0x2f9a72, w, [1, 0.6, 0.9]); for (const s of [-1, 1]) k.rod([s * 0.2, 0.55, 0.02], [s * 0.30, 0.34, 0.2], 0.07, fur, w, 10); k.box(0, 0.12, 0.22, 0.3, 0.36, 0.04, 0xfdf7e8, w); k.box(0.08, 0.5, 0.2, 0.11, 0.07, 0.03, 0xf28a35, w);
    k.ball(0, 0.94, 0.02, 0.34, fur, w, [1.12, 0.94, 0.95]); for (const s of [-1, 1]) { k.add(new THREE.ConeGeometry(0.13, 0.24, 4), fur, put(s * 0.24, 1.24, 0, [1, 1, 0.6], 0, 0, -s * 0.35), w); k.add(new THREE.ConeGeometry(0.07, 0.14, 4), 0xf7a8a0, put(s * 0.235, 1.235, 0.06, [1, 1, 0.4], 0, 0, -s * 0.35), w); } k.ball(0, 0.84, 0.28, 0.15, 0xfdf3e0, w, [1.3, 0.75, 0.7]); k.ball(0, 0.89, 0.385, 0.035, 0xc85a5a, w, [1.3, 0.8, 0.7]); cheeks(k, 0.86, 0.29, 0.25, 0.055, w); for (const s of [-1, 0, 1]) k.rod([s * 0.09, 1.22, 0.16], [s * 0.07, 1.10, 0.29], 0.016, 0xc9803c, w, 5); k.add(new THREE.CylinderGeometry(0.2, 0.22, 0.10, 18), 0x2f9a72, put(0, 1.25, 0.02, 1, 0, -0.1), w); k.box(0, 1.2, 0.22, 0.26, 0.03, 0.16, 0x1f6b55, w);
  }, 0.97, 0.32, 0.16, 0.052, w);
}

/** An umbrella of eight pieces, in two colours. */
function umbrella(c0, c1) {
  const u = new Kit(); u.rod([0, -0.75, 0], [0, 0.42, 0], 0.018, 0x5a4450); u.rod([0, 0.40, 0], [0, 0.52, 0], 0.02, 0x5a4450, 0, 6, 0.005); const n = 8;
  for (let i = 0; i < n; i++) { const pos = []; const idx = []; const M = 8; const T = 6; for (let j = 0; j <= M; j++) for (let t = 0; t <= T; t++) { const a = (i + t / T) / n * 6.2832; const v = j / M; const dip = 1 - 0.06 * Math.sin(t / T * Math.PI) * v * v; const r = 0.72 * Math.sin(v * 1.35) / Math.sin(1.35) * (1 - 0.03 * Math.sin(t / T * Math.PI)); pos.push(Math.cos(a) * r, 0.42 - 0.36 * (1 - Math.cos(v * 1.35)) / (1 - Math.cos(1.35)) / dip + 0.05 * Math.sin(t / T * Math.PI) * v ** 3, Math.sin(a) * r); if (j && t) { const b = j * (T + 1) + t; idx.push(b - T - 2, b - 1, b - T - 1, b - T - 1, b - 1, b); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); const nn = q.attributes.normal; for (let s = 0; s < nn.count; s++) if (nn.getY(s) < 0) nn.setXYZ(s, -nn.getX(s), -nn.getY(s), -nn.getZ(s)); u.add(q, i % 2 ? c0 : c1, undefined, 0.22, null, false); }
  const top = u.mesh(); top.position.set(0.24, 1.46, 0.1); top.rotation.set(-0.10, 0.3, 0.10); return top;
}

const MAKE = {
  bear() {
    const coat = 0xf6c63c; const fur = 0xa5714c;
    const b = body((k) => {
      for (const s of [-1, 1]) { k.cyl(s * 0.13, 0, 0.02, 0.095, 0.24, 0xe0503f, S, 0.085); k.ball(s * 0.13, 0.05, 0.08, 0.10, 0xe0503f, S, [0.9, 0.6, 1.2]); }
      k.cyl(0, 0.2, 0, 0.36, 0.52, coat, S, 0.2); k.box(0, 0.28, 0.30, 0.02, 0.36, 0.06, 0xd9a52c, S); for (const y of [0.36, 0.5]) k.ball(0.06, y, 0.285, 0.025, 0xfdf7e8, S);
      k.ball(0, 0.94, -0.03, 0.36, coat, S, [1.06, 1, 1]); for (const s of [-1, 1]) k.ball(s * 0.27, 1.21, -0.04, 0.12, coat, S); k.ball(0, 0.92, 0.10, 0.285, fur, S, [1.05, 0.95, 0.9]); k.ball(0, 0.84, 0.32, 0.13, 0xe8c49a, S, [1.15, 0.8, 0.7]); k.ball(0, 0.89, 0.41, 0.042, INK, S, [1.25, 0.8, 0.7]); cheeks(k, 0.87, 0.31, 0.2, 0.05, S);
      k.rod([0.22, 0.62, 0.06], [0.34, 0.74, 0.24], 0.075, coat, S, 10); k.ball(0.35, 0.77, 0.26, 0.075, fur, S); k.rod([-0.22, 0.62, 0.02], [-0.36, 0.42, 0.08], 0.075, coat, S, 10); k.ball(-0.37, 0.39, 0.09, 0.07, fur, S);
    }, 0.99, 0.335, 0.13, 0.044);
    b.cover = umbrella(0xfdf1dc, 0xe8483f); b.tall = 1.35; b.top = 2.0; return b;
  },
  rabbit() {
    const fur = 0xf4e9e2; const dress = 0xe8859c;
    const b = body((k) => {
      feet(k, fur); k.cyl(0, 0.08, 0, 0.34, 0.60, dress, S, 0.18); k.cyl(0, 0.08, 0, 0.35, 0.08, 0xfdf3ea, S, 0.335); k.ball(0, 0.66, 0.04, 0.2, 0xfdf3ea, S, [1, 0.36, 1]); k.ball(0, 0.36, -0.33, 0.12, fur, S);
      k.ball(0, 0.92, 0.02, 0.35, fur, S, [1.06, 0.96, 0.98]); for (const s of [-1, 1]) { k.add(new THREE.SphereGeometry(0.11, 16, 12), fur, put(s * 0.17, 1.44, -0.02, [0.9, 2.8, 0.6], 0, 0, -s * 0.16), S, null, false); k.add(new THREE.SphereGeometry(0.07, 16, 12), 0xf2a9b0, put(s * 0.172, 1.44, 0.045, [0.75, 2.8, 0.3], 0, 0, -s * 0.16), S, null, false); }
      k.ball(0, 0.83, 0.31, 0.10, 0xfffaf5, S, [1.3, 0.75, 0.6]); k.ball(0, 0.875, 0.375, 0.03, 0xe0607c, S, [1.3, 0.8, 0.7]); cheeks(k, 0.85, 0.3, 0.215, 0.05, S); arms(k, dress, fur, 0.6, true);
    }, 0.97, 0.335, 0.145, 0.046);
    const l = new Kit(); l.rod([0.36, 0.72, 0.28], [0.12, 1.86, 0.02], 0.02, 0x3f8f4c, S); l.ball(0.06, 1.88, 0.02, 0.62, 0x57b45c, S, [1, 0.10, 0.80]); l.rod([-0.46, 1.945, 0.02], [0.58, 1.945, 0.02], 0.014, 0x3f8f4c, S, 5); b.cover = l.mesh(); b.tall = 1.35; b.top = 2.05; return b;
  },
  fox() {
    const fur = 0xec7c36; const cream = 0xfff1df; const dark = 0x54323a;
    return Object.assign(body((k) => {
      feet(k, dark); k.cyl(0, 0.08, 0, 0.32, 0.60, fur, S, 0.19); k.ball(0, 0.36, 0.17, 0.19, cream, S, [0.85, 1.25, 0.75]); k.ring(0, 0.67, 0.02, 0.2, 0.075, 0x3f9d8a, 0, Math.PI / 2, S); k.box(0.17, 0.36, 0.25, 0.12, 0.30, 0.05, 0x3f9d8a, S, 0.2);
      k.ball(0, 0.96, 0.02, 0.35, fur, S, [1.1, 0.92, 0.95]); for (const s of [-1, 1]) { k.ball(s * 0.17, 0.86, 0.18, 0.18, cream, S, [1, 0.75, 0.75]); k.add(new THREE.ConeGeometry(0.15, 0.34, 4), fur, put(s * 0.25, 1.29, 0, [1, 1, 0.6], 0, 0, -s * 0.28), S); k.add(new THREE.ConeGeometry(0.075, 0.18, 4), dark, put(s * 0.247, 1.27, 0.065, [1, 1, 0.4], 0, 0, -s * 0.28), S); }
      k.ball(0, 0.84, 0.33, 0.12, cream, S, [1, 0.72, 0.9]); k.ball(0, 0.885, 0.43, 0.038, INK, S, [1.25, 0.85, 0.7]); cheeks(k, 0.85, 0.3, 0.24, 0.05, S); arms(k, fur, dark);
      [[0.24, 0.20, -0.26, 0.13], [0.42, 0.34, -0.30, 0.18], [0.54, 0.56, -0.30, 0.19], [0.57, 0.78, -0.28, 0.16]].forEach(([x, y, z, r]) => k.ball(x, y, z, r, fur, S, [1, 1, 1], 0.43)); k.ball(0.54, 0.93, -0.26, 0.115, cream, S, [1, 1.2, 1]);
    }, 0.99, 0.335, 0.15, 0.046), { tall: 1.4, top: 1.6 });
  },
  frog() {
    const g = 0x84c95a; const belly = 0xeef3bd;
    return Object.assign(body((k) => {
      for (const s of [-1, 1]) k.ball(s * 0.2, 0.05, 0.12, 0.13, g, S, [1.2, 0.45, 1.4]); k.ball(0, 0.40, 0, 0.36, g, S, [0.98, 0.95, 0.9]); k.ball(0, 0.37, 0.13, 0.27, belly, S, [0.9, 0.98, 0.8]);
      k.ball(0, 0.84, 0.04, 0.38, g, S, [1.2, 0.80, 0.95], 0.61); for (const s of [-1, 1]) { k.ball(s * 0.24, 1.12, 0.06, 0.15, g, S, [1, 1, 1], 0.61); k.ball(s * 0.24, 1.14, 0.135, 0.105, 0xfdfbf0, S, [1, 1, 1], 0.61); } k.add(new THREE.TorusGeometry(0.17, 0.011, 6, 18, Math.PI * 0.7), 0x3f5a38, put(0, 0.92, 0.375, [1, 0.75, 1], 0, 0, Math.PI * 1.15), 0, 0.61, false); cheeks(k, 0.82, 0.345, 0.28, 0.055, S); arms(k, g, g, 0.56);
    }, 1.15, 0.225, 0.24, 0.056), { tall: 1.25, top: 1.45 });
  },
  duckling() {
    const c = 0xffd84e;
    return Object.assign(body((k) => {
      for (const s of [-1, 1]) { k.ball(s * 0.12, 0.03, 0.10, 0.10, 0xf08a3c, S, [1, 0.4, 1.4]); k.ball(s * 0.30, 0.38, 0.02, 0.16, 0xf6c63c, S, [0.42, 0.85, 1.1]); } k.ball(0, 0.36, -0.02, 0.32, c, S, [0.98, 0.92, 1.08]); k.ball(0, 0.46, -0.36, 0.12, c, S, [1, 0.7, 1.2]); k.ball(0, 0.86, 0.06, 0.31, c, S); k.ball(0, 0.80, 0.37, 0.10, 0xf08a3c, S, [1.4, 0.5, 1]); cheeks(k, 0.81, 0.29, 0.2, 0.05, S); k.rod([0, 1.14, 0.04], [0.05, 1.30, 0.0], 0.03, c, S, 6, 0.012); k.rod([0, 1.14, 0.04], [-0.05, 1.27, 0.0], 0.03, c, S, 6, 0.012);
    }, 0.92, 0.325, 0.135, 0.048), { tall: 1.3, top: 1.5 });
  },
  mother() {
    const c = 0xfcf6ea; const blue = 0x4a86c8;
    const b = body((k) => {
      for (const s of [-1, 1]) { k.ball(s * 0.13, 0.03, 0.10, 0.11, 0xf08a3c, S, [1, 0.4, 1.4]); k.ball(s * 0.33, 0.46, 0.02, 0.2, 0xeee4d2, S, [0.42, 0.9, 1.1]); } k.ball(0, 0.44, -0.02, 0.36, c, S, [0.98, 1.02, 1.05]); k.ball(0, 0.56, -0.40, 0.14, c, S, [1, 0.7, 1.2]); k.cyl(0, 0.66, 0.02, 0.17, 0.26, c, S, 0.16); k.ball(0, 1.06, 0.06, 0.31, c, S); k.ball(0, 1.12, -0.01, 0.32, blue, S, [1.05, 0.95, 0.95]); k.ball(0, 1.04, 0.11, 0.275, c, S, [1, 0.98, 0.98]); k.ball(0, 0.75, 0.2, 0.06, blue, S); for (const s of [-1, 1]) k.ball(s * 0.11, 0.71, 0.19, 0.075, blue, S, [1.2, 0.7, 0.6]); k.ball(0, 0.99, 0.40, 0.10, 0xf08a3c, S, [1.4, 0.5, 1]); cheeks(k, 1.0, 0.31, 0.2, 0.05, S);
    }, 1.10, 0.35, 0.13, 0.044);
    b.cover = umbrella(0xeaf3fb, 0x4a86c8); b.cover.position.y = 1.62; b.tall = 1.55; b.top = 2.2; return b;
  },
};
/** A guest, with somewhere to go. */
export function guest(who, size = 1.25) {
  const b = MAKE[who](); const g = Object.assign(b, { who, size, x: 0, z: 0, to: null, face: 0, cold: true, hop: 0, v: 0, shake: 0, sad: false, beat: 0, dry: 1, stepped: 0, happy: 0 }); if (g.cover) g.group.add(g.cover); g.group.scale.setScalar(size);
  g.go = (x, z, pace = 2.2) => { g.to = { x, z, pace }; }; g.jump = (v = 3.2) => { if (g.hop <= 0.01) g.v = v; };
  g.step = (dt, t, onStep) => {
    let bob = 0; let roll = 0; let turn = g.face;
    if (g.to) { const dx = g.to.x - g.x; const dz = g.to.z - g.z; const d = Math.hypot(dx, dz); const s = g.to.pace * dt; if (d <= s) { g.x = g.to.x; g.z = g.to.z; g.to = null; } else { g.x += dx / d * s; g.z += dz / d * s; } turn = Math.atan2(dx, dz + 0.9); const was = g.beat; g.beat += dt * (who === 'frog' ? 2.6 : who === 'duckling' ? 5 : 3.6) * Math.min(1.5, (g.to?.pace ?? 2) / 2.2); bob = Math.abs(Math.sin(g.beat * Math.PI)) * (who === 'frog' ? 0.42 : who === 'rabbit' ? 0.2 : 0.07); roll = who === 'frog' || who === 'rabbit' ? 0 : Math.sin(g.beat * Math.PI) * (who === 'duckling' || who === 'mother' ? 0.14 : 0.06); if (Math.floor(g.beat) !== Math.floor(was)) onStep?.(g); } else g.beat = 0;
    g.v -= 14 * dt; g.hop += g.v * dt; if (g.hop <= 0) { g.hop = 0; g.v = 0; } g.shake *= Math.exp(-dt * 2.6); g.happy = Math.max(0, g.happy - dt);
    let d = turn - g.group.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); g.group.rotation.y += d * Math.min(1, dt * 8); g.group.rotation.z = roll + Math.sin(t * 2.2 + g.size) * 0.02; g.group.rotation.x = g.sad ? 0.16 : 0;
    const kerb = g.x > -3.5 && g.x < 4.9 ? Math.max(0, Math.min(1, (2.2 - g.z) / 0.25)) * 0.1 : 0; const shiver = g.cold && !g.to ? Math.sin(t * 46) * 0.010 : 0; g.group.position.set(g.x + shiver + Math.sin(t * 22) * g.shake * 0.07, kerb + bob + g.hop, g.z); const q = g.hop > 0.01 || bob > 0.2 ? 1.03 : 1 + Math.sin(t * 3 + g.size * 7) * 0.012; g.group.scale.set(size * (2 - q), size * q, size * (2 - q));
    if (g.cover) { const up = g.sheltered ? 0 : 1; g.dry += (up - g.dry) * Math.min(1, dt * 6); g.cover.scale.setScalar(Math.max(0.001, g.dry)); g.cover.visible = g.dry > 0.03; }
    g.smile(g.warm || g.happy > 0);
  };
  return g;
}
