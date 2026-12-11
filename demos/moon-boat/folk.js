// The little wizard, the moon boat, and the fish.
import * as THREE from 'three';
import { solid, ball, turned, worm } from './kit.js';

export function wizard() {
  const g = new THREE.Group(); const robe = 0x8a64a4; const hood = 0xb48ac4; const pink = 0xf0c4d8;
  g.add(solid(turned([[0, 0], [0.66, 0], [0.64, 0.14], [0.52, 0.5], [0.38, 0.86], [0.30, 1.0]]), robe)); g.add(solid(turned([[0.67, 0.0], [0.69, 0.06], [0.64, 0.16]]), pink));
  const head = new THREE.Group(); head.position.set(0, 1.28, 0); g.add(head); const cap = solid(ball(0.56, 28), hood); cap.scale.set(1, 1.02, 0.98); head.add(cap); head.add(solid(worm([[0, 0.40, -0.08], [-0.10, 0.72, -0.16], [-0.34, 0.92, -0.16], [-0.60, 0.84, -0.06]], (k) => 0.34 * (1 - k) ** 0.9 + 0.05, 20), hood)); head.add(solid(ball(0.13, 12), 0xffd880, { glow: 0.1, flat: 1 }, -0.64, 0.78, -0.04));
  const face = solid(ball(0.44, 24), 0xffe6d2, { flat: 0.6 }, 0, -0.06, 0.22); face.scale.set(0.96, 0.88, 0.9); head.add(face); const rim = solid(new THREE.TorusGeometry(0.43, 0.075, 8, 28), pink, {}, 0, -0.06, 0.34); rim.scale.set(1, 0.92, 1); head.add(rim);
  for (const s of [-1, 1]) { const eye = solid(ball(0.085, 10), 0x2a1838, { flat: 1 }, s * 0.19, -0.05, 0.585); eye.scale.y = 1.3; head.add(eye); const blush = solid(ball(0.08, 10), 0xf09a9a, { flat: 1 }, s * 0.29, -0.19, 0.535); blush.scale.set(1.1, 0.6, 0.4); head.add(blush); }
  head.add(solid(new THREE.TorusGeometry(0.07, 0.034, 6, 10, Math.PI).rotateZ(Math.PI), 0x8a4058, { flat: 1 }, 0, -0.18, 0.60));
  g.add(solid(ball(0.10, 10), 0xffdc7a, { glow: 0.2, flat: 1 }, 0, 0.80, 0.40));
  const left = solid(worm([[0.34, 0.80, 0.08], [0.58, 0.60, 0.26], [0.74, 0.74, 0.44]], (k) => 0.13 + k * 0.06, 10), robe); const right = solid(worm([[-0.34, 0.80, 0.08], [-0.56, 0.52, 0.28], [-0.50, 0.38, 0.5]], (k) => 0.13 + k * 0.05, 10), robe); g.add(left, right, solid(ball(0.10, 10), 0xffe6d2, { flat: 0.6 }, 0.77, 0.77, 0.47), solid(ball(0.10, 10), 0xffe6d2, { flat: 0.6 }, -0.49, 0.36, 0.54));
  g.userData.head = head; return g;
}
export function boat() {
  const g = new THREE.Group(); const arc = []; for (let i = 0; i <= 16; i++) { const a = (i / 16 * 2 - 1) * 1.34; arc.push([Math.sin(a) * 1.62, 1.50 - Math.cos(a) * 1.50, 0]); }
  const hull = solid(worm(arc, (k) => 0.03 + 0.50 * Math.pow(Math.sin(Math.PI * k), 0.85), 48), 0xf6cd74, { code: 0.75 }); hull.scale.z = 0.95; g.add(hull);
  for (const [a, r, z] of [[-0.55, 0.10, 0.42], [0.35, 0.13, 0.46], [0.75, 0.07, 0.36]]) { const d = solid(ball(r, 12), 0xe0a850, { flat: 1, code: 0.75 }, Math.sin(a) * 1.62, 1.50 - Math.cos(a) * 1.50 + 0.02, z); d.scale.z = 0.25; g.add(d); }
  const eyes = face(0.50, 0.42, 0.085); eyes.position.set(0.02, -0.02, 0.52); g.add(eyes);
  const w = wizard(); w.position.copy(SEAT); w.scale.setScalar(0.96); g.add(w);
  // the lantern on the prow
  const l = new THREE.Group(); l.position.set(1.56, 1.14, 0); l.add(solid(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 6), 0x6a4a30, {}, 0, -0.1, 0), solid(new THREE.ConeGeometry(0.20, 0.14, 6), 0x8a6038, {}, 0, -0.24, 0), solid(ball(0.17, 12), 0xffd880, { glow: 0.3, flat: 1 }, 0, -0.40, 0), solid(new THREE.CylinderGeometry(0.10, 0.12, 0.07, 8), 0x6a4a30, {}, 0, -0.57, 0)); g.add(l);
  g.userData = { wizard: w, lamp: l, face: eyes }; return g;
}
export function fish(col = 0xf08a4c) { // a koi that swims along +x: a tapering body, a forked tail, two fins, a pale patch
  const g = new THREE.Group(); const b = solid(worm([[0.42, 0, 0], [0.1, 0.04, 0], [-0.25, 0, 0], [-0.55, -0.02, 0]], (k) => 0.04 + 0.27 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + k * 0.84)), 0.9), 20), col); b.scale.z = 0.75; g.add(b);
  for (const s of [-1, 1]) { const t = solid(new THREE.ConeGeometry(0.13, 0.42, 8), 0xffd8b0, {}, -0.70, s * 0.13, 0); t.rotation.z = Math.PI / 2 - s * 0.62 - Math.PI; t.scale.z = 0.4; g.add(t); }
  const f = solid(new THREE.ConeGeometry(0.16, 0.26, 8), 0xffd8b0, {}, -0.02, 0.30, 0); f.rotation.z = 0.5; f.scale.z = 0.3; g.add(f); const p = solid(ball(0.17, 12), 0xfff0e0, { flat: 0.5 }, 0.0, 0.10, 0); p.scale.set(1.2, 0.8, 1.35); g.add(p); for (const s of [-1, 1]) g.add(solid(ball(0.075, 8), 0x1a1430, { flat: 1 }, 0.30, 0.07, s * 0.15)); return g;
}

export const SEAT = new THREE.Vector3(-0.05, 0.28, 0.02);
/** Two eyes and a mouth, to put on anything. Shut, until `awake`. */
export function face(wide, big, small) {
  const g = new THREE.Group(); const eyes = [-1, 1].map((s) => { const e = solid(ball(1, 10), 0x2a1838, { flat: 1, code: 0 }, s * wide / 2, 0, 0); e.scale.set(small, small, small * 0.5); g.add(e); return e; }); for (const s of [-1, 1]) { const b = solid(ball(small * 0.9, 8), 0xf09a9a, { flat: 1, code: 0 }, s * (wide / 2 + small * 1.5), -small * 1.5, -small * 0.4); b.scale.set(1, 0.6, 0.4); g.add(b); }
  const m = solid(new THREE.TorusGeometry(small * 1.0, small * 0.36, 6, 12, Math.PI * 0.9).rotateZ(Math.PI * 1.05), 0x2a1838, { flat: 1, code: 0 }, 0, -small * 1.0, 0); m.scale.z = 0.4; g.add(m);
  g.userData.awake = (k) => { for (const e of eyes) e.scale.y = small * (0.28 + 1.1 * k); }; g.userData.awake(0); return g;
}
export function frog() {
  const g = new THREE.Group(); const skin = 0x8caa4c; const b = solid(ball(0.56), skin, {}, 0, 0.42, 0); b.scale.set(1.12, 0.84, 0.95); g.add(b); const tum = solid(ball(0.40), 0xd4d870, { flat: 0.4, code: 0 }, 0, 0.34, 0.24); tum.scale.set(1, 0.8, 0.85); g.add(tum); const m = solid(new THREE.TorusGeometry(0.20, 0.035, 6, 14, Math.PI * 0.8).rotateZ(Math.PI * 1.1), 0x3c2430, { flat: 1, code: 0 }, 0, 0.60, 0.49); g.add(m);
  for (const s of [-1, 1]) { const f = solid(ball(0.20, 12), skin, {}, s * 0.42, 0.10, 0.42); f.scale.set(1.2, 0.5, 1.2); const arm = solid(ball(0.17, 12), skin, {}, s * 0.60, 0.22, 0.02); g.add(f, arm, solid(ball(0.22, 14), skin, {}, s * 0.28, 0.86, 0.12)); const c = solid(ball(0.08, 8), 0xf49a94, { flat: 1, code: 0 }, s * 0.36, 0.56, 0.42); c.scale.z = 0.4; g.add(c); }
  const open = new THREE.Group(); for (const s of [-1, 1]) { open.add(solid(ball(0.17, 14), 0xfff0e6, { flat: 1, code: 0 }, s * 0.28, 0.90, 0.21), solid(ball(0.095, 10), 0x1a1530, { flat: 1, code: 0 }, s * 0.26, 0.91, 0.34)); } const shut = new THREE.Group(); for (const s of [-1, 1]) { const l = solid(ball(0.15, 10), 0x4c6038, { flat: 1, code: 0 }, s * 0.28, 0.84, 0.26); l.scale.set(1, 0.22, 0.5); shut.add(l); } open.visible = false; g.add(open, shut); g.userData.awake = (k) => { open.visible = k > 0.5; shut.visible = k <= 0.5; }; return g;
}
/** What is under the island: a head and two flippers, that stay below until it wakes. */
export function turtle() {
  const g = new THREE.Group(); const skin = 0x3cb3a0; const head = new THREE.Group(); head.scale.setScalar(1.2); head.add(solid(worm([[0.75, -0.75, -0.35], [0.35, -0.45, -0.15], [0, 0, 0]], () => 0.30, 10), skin)); const h = solid(ball(0.56, 24), skin, {}, -0.06, 0.18, 0.08); h.scale.set(1.08, 0.92, 1); head.add(h); const n = solid(ball(0.40, 18), 0xd6f6da, { flat: 0.4, code: 0 }, -0.12, 0.02, 0.32); n.scale.set(1.1, 0.75, 0.9); head.add(n);
  head.add(solid(new THREE.TorusGeometry(0.16, 0.03, 6, 14, Math.PI * 0.8).rotateZ(Math.PI * 1.1), 0x0c3d46, { flat: 1, code: 0 }, -0.14, 0.04, 0.66)); for (const s of [-1, 1]) { head.add(solid(ball(0.135, 12), 0xfff0e6, { flat: 1, code: 0 }, -0.10 + s * 0.24, 0.30, 0.50), solid(ball(0.08, 10), 0x1a1530, { flat: 1, code: 0 }, -0.10 + s * 0.22, 0.30, 0.61)); const b = solid(ball(0.15, 10), 0xfff0e6, { flat: 0.6, code: 0 }, -0.10 + s * 0.26, 0.50, 0.48); b.scale.set(1.3, 0.42, 0.6); b.rotation.z = -s * 0.12; b.position.y += 0.05; head.add(b); const c = solid(ball(0.08, 8), 0xf49a94, { flat: 1, code: 0 }, -0.12 + s * 0.40, 0.08, 0.48); c.scale.z = 0.4; head.add(c); }
  head.position.set(-0.75, -1.3, 1.30); g.add(head); const fins = [[0.45, 1.45, 0.3], [1.45, 1.05, -0.6]].map(([x, z, a]) => { const f = solid(ball(0.5, 16), skin, {}, x, -0.9, z); f.scale.set(1.0, 0.28, 0.62); f.rotation.y = a; g.add(f); return f; });
  g.userData.up = (k) => { head.position.y = -1.3 + k * 1.6; for (const f of fins) f.position.y = -0.9 + k * 0.75; head.visible = k > 0.02; for (const f of fins) f.visible = k > 0.02; }; g.userData.up(0); g.userData.head = head; g.userData.fins = fins; return g;
}
export function star(col) {
  const g = new THREE.Group(); const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5; const r = i % 2 ? 0.17 : 0.34; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const m = solid(new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false }), col, { glow: 0.15, flat: 0.7 }); m.position.z = -0.06; g.add(m); for (const s of [-1, 1]) g.add(solid(ball(0.05, 8), 0x2a1838, { flat: 1, code: 0 }, s * 0.09, 0.02, 0.08)); return g;
}
