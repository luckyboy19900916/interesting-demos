// The people of the town: small animals in coats, about 0.62 tall.
import * as THREE from 'three';
import { Kit, put, pick, R, PLAIN, GLOW } from './kit.js';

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
export { FUR, COAT };

// ---- the ones the story is about: made with more care, and able to walk, look about and nod off ----------------------------------------
const step = new THREE.Vector3(); const ARC = new THREE.TorusGeometry(0.026, 0.008, 5, 8, Math.PI);
export class Pal {
  constructor({ kind = 'rabbit', fur = 0xf6efe4, coat = 0xe8dcc4, cape = null, size = 1.2, basket = false, lantern = false, glasses = false, hat = null, inner = 0xf0a8a8 } = {}) {
    this.at = new THREE.Vector3(); this.way = []; this.speed = 1.6; this.face = 0; this.ry = 0; this.phase = 0; this.up = 0; this.vy = 0; this.t = Math.random() * 9; this.kind = kind; this.asleep = false; this.onstep = null; this.leap = 0.08;
    const g = this.group = new THREE.Group(); g.scale.setScalar(size); const b = this.body = new THREE.Group(); g.add(b); const part = (x, y, z, f, to = b) => { const k = new Kit(true); f(k); const m = k.mesh(); m.position.set(x, y, z); to.add(m); return m; }; const mid = (k, x, y, z, r, c, s) => k.ball(x, y, z, r, c, PLAIN, 1, s, 16);
    this.legs = [-1, 1].map((s) => part(s * 0.065, 0.13, 0, (k) => { k.cyl(0, -0.11, 0, 0.04, 0.14, fur); mid(k, 0, -0.10, 0.03, 0.052, cape ? 0x5a3424 : fur, [1, 0.62, 1.5]); }));
    part(0, 0, 0, (k) => { k.cyl(0, 0.10, 0, 0.135, 0.28, coat, PLAIN, 1, 0.07, 18); if (cape) { k.cyl(0, 0.13, -0.02, 0.185, 0.26, cape, PLAIN, 1, 0.075, 20); k.add(new THREE.TorusGeometry(0.183, 0.013, 6, 26), 0xfff0d8, put(0, 0.135, -0.02, 1, 0, Math.PI / 2)); mid(k, 0, 0.40, -0.06, 0.125, cape, [1.15, 0.62, 0.95]); mid(k, 0, 0.385, 0.085, 0.026, 0xffd060); } else mid(k, 0, 0.385, 0, 0.09, hat || coat, [1.1, 0.5, 1]); for (const s of [-1, 1]) { k.rod([s * 0.09, 0.35, 0.01], [s * 0.165, 0.22, 0.09], 0.036, cape || coat, PLAIN, 1, 8); mid(k, s * 0.17, 0.21, 0.10, 0.038, fur); }
      if (basket) { k.cyl(-0.19, 0.10, 0.10, 0.055, 0.075, 0xa8703a, PLAIN, 1, 0.07, 12); k.add(new THREE.TorusGeometry(0.06, 0.008, 5, 14, Math.PI), 0x8a5a2c, put(-0.19, 0.17, 0.10)); for (const [x, z] of [[-0.21, 0.12], [-0.17, 0.10], [-0.195, 0.07]]) { k.add(new THREE.ConeGeometry(0.018, 0.07, 8), 0xff8a34, put(x, 0.185, z, 1, 0, Math.PI)); mid(k, x, 0.225, z, 0.016, 0x5aa83c); } }
      if (lantern) { k.rod([0.18, 0.21, 0.10], [0.20, 0.16, 0.13], 0.006, 0x3a2a1c); mid(k, 0.20, 0.125, 0.13, 0.036, 0xffd890); k.ball(0.20, 0.125, 0.13, 0.038, 0xffdc94, GLOW, 1.9); k.cyl(0.20, 0.155, 0.13, 0.03, 0.014, 0x5a3a22); k.cyl(0.20, 0.08, 0.13, 0.022, 0.012, 0x5a3a22); } mid(k, 0, 0.17, kind === 'mouse' ? -0.14 : -0.17, kind === 'mouse' ? 0.02 : 0.05, fur); });
    const head = this.head = new THREE.Group(); head.position.set(0, 0.52, 0.01); b.add(head);
    part(0, 0, 0, (k) => { mid(k, 0, 0, 0, 0.168, fur, [1.06, 0.93, 0.96]); mid(k, 0, -0.045, 0.125, 0.062, 0xfff6ea, [1.35, 0.8, 0.7]); mid(k, 0, -0.018, 0.168, kind === 'mouse' ? 0.024 : 0.019, kind === 'mouse' ? 0x3a2a30 : 0xe07a86, [1.2, 0.85, 0.8]); for (const s of [-1, 1]) mid(k, s * 0.118, -0.04, 0.108, 0.034, 0xf49a9a, [1, 0.62, 0.45]);
      if (glasses) for (const s of [-1, 1]) { k.add(new THREE.TorusGeometry(0.05, 0.008, 6, 20), 0x9a6a2a, put(s * 0.07, 0.022, 0.165, 1, s * 0.25)); } if (glasses) k.rod([-0.025, 0.03, 0.178], [0.025, 0.03, 0.178], 0.006, 0x9a6a2a); if (hat) { mid(k, 0, 0.085, -0.01, 0.15, hat, [1.04, 0.72, 1.02]); mid(k, 0, 0.215, -0.01, 0.042, 0xfff0d8); } }, head);
    this.eyes = part(0, 0, 0, (k) => { for (const s of [-1, 1]) { mid(k, s * 0.070, 0.022, 0.142, 0.024, 0x221a26, [1, 1.3, 0.6]); k.ball(s * 0.070 + 0.008, 0.034, 0.158, 0.008, 0xffffff, GLOW, 0.9); } }, head); this.lids = part(0, 0, 0, (k) => { for (const s of [-1, 1]) k.add(ARC, 0x221a26, put(s * 0.072, 0.028, 0.152, 1, s * 0.3, 0, Math.PI)); }, head); this.lids.visible = false;
    this.ears = [-1, 1].map((s) => (kind === 'rabbit' ? part(s * 0.068, 0.12, -0.01, (k) => { mid(k, 0, 0.12, 0, 0.05, fur, [0.92, 2.9, 0.62]); mid(k, 0, 0.12, 0.016, 0.034, inner, [0.8, 2.9, 0.6]); }, head) : part(s * 0.135, 0.11, -0.02, (k) => { mid(k, 0, 0, 0, 0.088, fur, [1, 1, 0.42]); mid(k, 0, 0, 0.016, 0.062, inner, [1, 1, 0.42]); }, head)));
  }
  put(x, y, z, face = this.face) { this.at.set(x, y, z); this.face = this.ry = face; this.way = []; this.group.position.copy(this.at); return this; }
  /** Walks through these places; one with a fourth thing in it is ridden to, standing still. */
  go(...way) { this.way = way; }
  get busy() { return this.way.length > 0; }
  jump(v = 2.6) { if (this.up <= 0.001) this.vy = v; }
  nod(on) { this.asleep = on; this.eyes.visible = !on; this.lids.visible = on; }
  step(dt) {
    this.t += dt; const w = this.way[0]; let walking = false; let want = this.face; const was = Math.floor(this.phase / Math.PI);
    if (w) { step.set(w[0] - this.at.x, w[1] - this.at.y, w[2] - this.at.z); const L = step.length(); const m = Math.min(L, (w[3] ? 1.2 : this.speed) * dt); if (Math.hypot(step.x, step.z) > 0.02) this.way.face = w[3] ? Math.sign(step.x) * 0.9 : Math.atan2(step.x, step.z); want = this.way.face ?? want; if (L > 1e-5) this.at.addScaledVector(step, m / L); if (!w[3]) { this.phase += m * 7.2; walking = true; } if (m >= L - 1e-5) { const f = this.way.face; this.way.shift(); if (!this.way.length && this.after !== undefined) { this.face = this.after; this.after = undefined; } else if (!this.way.length) this.face = Math.abs(f) > 2 ? f : f * 0.45; } }
    if (!walking) { const k = Math.round(this.phase / Math.PI) * Math.PI; this.phase += (k - this.phase) * Math.min(1, dt * 12); } else if (Math.floor(this.phase / Math.PI) !== was && this.onstep) this.onstep(this);
    let d = want - this.ry; d -= Math.round(d / 6.28318) * 6.28318; this.ry += d * Math.min(1, dt * 9); this.vy -= 9 * dt; this.up += this.vy * dt; if (this.up <= 0) { this.up = 0; this.vy = Math.max(0, this.vy); }
    const s = Math.sin(this.phase); const hop = walking ? Math.abs(s) * this.leap : 0; const b = this.body; this.lift = (this.lift || 0) + ((w && w[3] ? 0.22 : 0) - (this.lift || 0)) * Math.min(1, dt * 6); b.position.y = hop + this.up + this.lift; b.rotation.x = walking ? 0.10 : 0; b.scale.y = 1 + Math.sin(this.t * 2.6) * 0.012 + (this.up > 0 ? 0.05 : 0); for (const [i, l] of this.legs.entries()) l.rotation.x = walking ? (i ? s : -s) * 0.7 : this.up > 0 ? 0.35 : 0;
    const h = this.head; if (this.asleep) { h.rotation.set(0.30 + Math.sin(this.t * 1.6) * 0.06, 0, 0.22); } else { h.rotation.x += (0 - h.rotation.x) * Math.min(1, dt * 6); h.rotation.y = Math.sin(this.t * 0.7) * 0.16; h.rotation.z = Math.sin(this.t * 0.9) * 0.05; const blink = this.t % 3.4 < 0.12; this.eyes.visible = !blink; this.lids.visible = blink; }
    const flop = (walking ? Math.abs(s) * 0.25 : 0) + this.up * 0.6; for (const [i, e] of this.ears.entries()) { e.rotation.z = (i ? -1 : 1) * (0.14 + flop * 0.5) + Math.sin(this.t * 1.3 + i) * 0.04; e.rotation.x = -flop * 0.6 - (this.kind === 'rabbit' ? 0.10 : 0); }
    this.group.position.copy(this.at); this.group.rotation.y = this.ry;
  }
}
