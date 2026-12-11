// The people of the town: small animals in coats, about 0.62 tall.
import * as THREE from 'three';
import { put, pick, R, PLAIN, GLOW } from './kit.js';

const FUR = [0xb07a4e, 0xe8dccb, 0xd9823c, 0x8d8a92, 0xf0d9a8, 0x6d4a38, 0xf4efe6, 0xc9a06a]; const COAT = [0xc8453a, 0x2f6fa8, 0xe0a83a, 0x3a8a6a, 0x8a5aa0, 0xd87a94, 0x4a5a78, 0xe8e0d0, 0x2d8f96, 0xb5562f];
const ball = (k, x, y, z, r, c, s) => k.add(new THREE.SphereGeometry(r, 9, 7), c, s ? put(x, y, z, s) : put(x, y, z), PLAIN);
/** Stands at x, y, z, looking `ry` round from the front. `sit` leaves out the legs. */
export function body(k, x, y, z, ry = 0, { fur = pick(FUR), coat = pick(COAT), kind = pick(['bear', 'rabbit', 'cat', 'bear', 'mouse']), size = R(0.9, 1.08), sit = false, bag = Math.random() < 0.3 } = {}) {
  const was = k.base; k.base = put(x, y - (sit ? 0.10 : 0), z, size, ry); const b = k.base; const on = (m) => m;
  if (!sit) for (const s of [-1, 1]) k.add(new THREE.CylinderGeometry(0.028, 0.032, 0.14, 6), 0x2c2a36, put(s * 0.045, 0.07, 0)); k.add(new THREE.CylinderGeometry(0.065, 0.125, 0.27, 9), coat, put(0, 0.26, 0)); for (const s of [-1, 1]) k.rod([s * 0.075, 0.37, 0], [s * 0.125, 0.21, 0.03], 0.028, coat, PLAIN, 1, 5);
  ball(k, 0, 0.49, 0.01, 0.125, fur, [1.04, 0.95, 0.96]); ball(k, 0, 0.465, 0.10, 0.05, 0xfff2df, [1.2, 0.8, 0.8]); ball(k, 0, 0.485, 0.14, 0.018, 0x2a2230); for (const s of [-1, 1]) ball(k, s * 0.05, 0.515, 0.112, 0.016, 0x1c1826);
  for (const s of [-1, 1]) { if (kind === 'rabbit') k.add(new THREE.SphereGeometry(0.036, 7, 6), fur, put(s * 0.05, 0.67, -0.01, [1, 2.8, 0.7], 0, 0, -s * 0.12)); else if (kind === 'cat') k.add(new THREE.ConeGeometry(0.05, 0.10, 4), fur, put(s * 0.08, 0.61, 0, [1, 1, 0.6], 0, 0, -s * 0.3)); else ball(k, s * (kind === 'mouse' ? 0.11 : 0.09), 0.59, 0, kind === 'mouse' ? 0.065 : 0.045, fur, [1, 1, 0.6]); }
  if (bag) k.add(new THREE.BoxGeometry(0.10, 0.12, 0.05), 0x6a4630, put(0.15, 0.15, 0.04)); k.base = was;
}
/** One of them as something that can move. */
export { FUR, COAT };
