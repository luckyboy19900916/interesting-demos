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
  const w = wizard(); w.position.set(-0.05, 0.28, 0.02); w.scale.setScalar(0.96); g.add(w);
  // the lantern on the prow
  const l = new THREE.Group(); l.position.set(1.56, 1.14, 0); l.add(solid(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 6), 0x6a4a30, {}, 0, -0.1, 0), solid(new THREE.ConeGeometry(0.20, 0.14, 6), 0x8a6038, {}, 0, -0.24, 0), solid(ball(0.17, 12), 0xffd880, { glow: 0.3, flat: 1 }, 0, -0.40, 0), solid(new THREE.CylinderGeometry(0.10, 0.12, 0.07, 8), 0x6a4a30, {}, 0, -0.57, 0)); g.add(l);
  g.userData = { wizard: w, lamp: l }; return g;
}
export function fish(col = 0xf08a4c) { // a koi that swims along +x: a tapering body, a forked tail, two fins, a pale patch
  const g = new THREE.Group(); const b = solid(worm([[0.42, 0, 0], [0.1, 0.04, 0], [-0.25, 0, 0], [-0.55, -0.02, 0]], (k) => 0.04 + 0.27 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + k * 0.84)), 0.9), 20), col); b.scale.z = 0.75; g.add(b);
  for (const s of [-1, 1]) { const t = solid(new THREE.ConeGeometry(0.13, 0.42, 8), 0xffd8b0, {}, -0.70, s * 0.13, 0); t.rotation.z = Math.PI / 2 - s * 0.62 - Math.PI; t.scale.z = 0.4; g.add(t); }
  const f = solid(new THREE.ConeGeometry(0.16, 0.26, 8), 0xffd8b0, {}, -0.02, 0.30, 0); f.rotation.z = 0.5; f.scale.z = 0.3; g.add(f); const p = solid(ball(0.17, 12), 0xfff0e0, { flat: 0.5 }, 0.0, 0.10, 0); p.scale.set(1.2, 0.8, 1.35); g.add(p); for (const s of [-1, 1]) g.add(solid(ball(0.075, 8), 0x1a1430, { flat: 1 }, 0.30, 0.07, s * 0.15)); return g;
}
