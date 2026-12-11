// Who is out on the ice: the girl with the lantern, the gosling that has lost its way, and the birds overhead.
import * as THREE from 'three';
import { Kit, PLAIN, GLOW, SKIN, put } from './kit.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z); const ball = new THREE.SphereGeometry(1, 18, 12); const box = new THREE.BoxGeometry(1, 1, 1); const cyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
const part = (f) => { const k = new Kit(); f(k); return k.mesh(); };

export function girl() {
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body); const S = SKIN;
  // legs, each swinging from the hip
  const leg = (s) => { const l = new THREE.Group(); l.position.set(s * 0.10, 0.46, 0); l.add(part((k) => { k.add(cyl(0.072, 0.066, 0.36, 8), '#3d4f86', put(0, -0.17, 0), S); k.add(ball, '#c23a3a', put(0, -0.36, 0.03, [0.085, 0.075, 0.115]), S); k.add(box, '#f2f6ff', put(0, -0.45, 0.04, [0.018, 0.035, 0.30]), S); k.add(cyl(0.078, 0.078, 0.06, 8), '#fff4e2', put(0, -0.29, 0), S); })); body.add(l); return l; };
  const legs = [leg(-1), leg(1)];
  const top = new THREE.Group(); top.position.y = 0.42; body.add(top);
  top.add(part((k) => {
    k.add(new THREE.LatheGeometry([[0.0, 0], [0.30, 0.0], [0.315, 0.05], [0.28, 0.16], [0.20, 0.34], [0.145, 0.46], [0.0, 0.5]].map((p) => new THREE.Vector2(...p)), 20), '#f3dfbd', put(), S);
    k.add(new THREE.TorusGeometry(0.302, 0.030, 8, 24).rotateX(Math.PI / 2), '#d98a5a', put(0, 0.05, 0), S); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832; k.add(ball, '#c2573a', put(Math.cos(a) * 0.288, 0.125, Math.sin(a) * 0.288, 0.021), S); }
    for (const y of [0.16, 0.27]) k.add(ball, '#b8442e', put(0, y, 0.285 - y * 0.32, 0.025), S);
    k.add(new THREE.TorusGeometry(0.15, 0.05, 8, 18).rotateX(Math.PI / 2), '#e0332e', put(0, 0.45, 0.0, [1, 1.0, 1]), S);
    // the small bag on her back
    k.add(ball, '#7a4b32', put(0, 0.24, -0.23, [0.14, 0.15, 0.08]), S);
  }));
  const head = new THREE.Group(); head.position.y = 0.70; top.add(head);
  head.add(part((k) => {
    k.add(ball, '#ffdcc2', put(0, 0, 0, [0.222, 0.208, 0.205]), S); k.add(ball, '#6b3a28', put(0, 0.015, -0.05, [0.242, 0.222, 0.195]), S);
    for (const s of [-1, 1]) { k.add(ball, '#33202a', put(s * 0.082, -0.015, 0.196, [0.027, 0.038, 0.016]), S); k.add(ball, '#ffffff', put(s * 0.082 + 0.008, 0.002, 0.211, 0.008), S); k.add(ball, '#ff9d8e', put(s * 0.138, -0.075, 0.160, [0.042, 0.026, 0.014]), S); k.add(ball, '#6b3a28', put(s * 0.09, 0.105, 0.165, [0.10, 0.045, 0.045], 0, 0, s * -0.35), S);
      for (let i = 0; i < 4; i++) k.add(ball, i % 2 ? '#7a452f' : '#6b3a28', put(s * (0.225 + i * 0.012), -0.07 - i * 0.075, 0.06 + i * 0.012, 0.058 - i * 0.005), S); k.add(ball, '#e0332e', put(s * 0.262, -0.355, 0.10, 0.036), S); k.add(ball, '#6b3a28', put(s * 0.267, -0.395, 0.10, [0.026, 0.04, 0.026]), S); }
    k.add(ball, '#d8685c', put(0, -0.09, 0.195, [0.034, 0.014, 0.012]), S);
    // the hat: a red point with a bend in it
    k.tube([V(0, 0.06, -0.035), V(0, 0.10, -0.035), V(0, 0.17, -0.045), V(0, 0.27, -0.08), V(0.01, 0.35, -0.14), V(0.02, 0.40, -0.23), V(0.02, 0.39, -0.33)], [0.228, 0.252, 0.208, 0.146, 0.092, 0.05, 0.012], '#ee2f2c', S, 16);
    k.tube([V(0, 0.07, -0.035), V(0, 0.115, -0.04)], [0.256, 0.247], '#c21f26', S, 16);
  })); head.rotation.x = -0.30;
  const arm = (s, f) => { const a = new THREE.Group(); a.position.set(s * 0.15, 0.40, 0.02); a.add(part((k) => { k.tube([V(0, 0, 0), V(s * 0.13, -0.05, 0.02), V(s * 0.25, -0.06, 0.05)], [0.068, 0.07, 0.06], '#f3dfbd', S, 8); k.add(ball, '#e0332e', put(s * 0.29, -0.06, 0.06, 0.062), S); if (f) f(k); })); top.add(a); return a; };
  const right = arm(-1, (k) => k.tube([V(-0.29, -0.28, 0.04), V(-0.31, 0.2, 0.12), V(-0.35, 0.62, 0.28), V(-0.37, 0.70, 0.40)], [0.018, 0.018, 0.015, 0.012], '#8a4a2a', S, 6)); const left = arm(1);
  const lamp = new THREE.Group(); lamp.position.set(-0.375, 0.66, 0.42); right.add(lamp);
  lamp.add(part((k) => { k.tube([V(0, 0.03, 0), V(0, -0.10, 0)], [0.006, 0.006], '#5a3626', S, 4); k.add(ball, '#ffb45a', put(0, -0.21, 0, [0.11, 0.12, 0.11]), GLOW, 1.12); k.add(ball, '#fff0c0', put(0, -0.21, 0, [0.072, 0.122, 0.112]), GLOW, 1.1); for (const y of [-0.10, -0.32]) k.add(cyl(0.048, 0.048, 0.03, 10), '#8a2f26', put(0, y, 0), S); k.tube([V(0, -0.33, 0), V(0, -0.45, 0)], [0.018, 0.026], '#e0332e', S, 5); }));
  // the tail of the scarf
  const tail = new THREE.Group(); tail.position.set(0.07, 0.47, -0.13); top.add(tail); const links = []; let p = tail; for (let i = 0; i < 4; i++) { const l = new THREE.Group(); l.position.z = i ? -0.13 : 0; l.add(part((k) => k.add(box, i === 3 ? '#fff0dc' : '#e0332e', put(0, 0, -0.065, [0.10 - i * 0.004, 0.026, 0.145]), S))); p.add(l); links.push(l); p = l; }
  return { group: g, body, top, head, legs, right, left, lamp, links, pose(t, glide, turn) { const s = Math.sin(t * 3.1); body.rotation.z = -turn * 0.28; body.rotation.x = 0.10 * glide; legs[0].rotation.x = -0.15 + 0.55 * Math.max(0, s) * glide; legs[1].rotation.x = -0.15 + 0.55 * Math.max(0, -s) * glide; legs[0].rotation.z = -0.10 - 0.22 * Math.max(0, s) * glide; legs[1].rotation.z = 0.10 + 0.22 * Math.max(0, -s) * glide; body.position.x = s * 0.04 * glide; top.rotation.y = s * 0.10 * glide; left.rotation.z = 0.35 + 0.2 * s; left.rotation.y = 0.5; right.rotation.x = -0.12 + 0.06 * s; head.rotation.y = -s * 0.06; head.rotation.x = -0.34; links.forEach((l, i) => { l.rotation.x = -0.10 * (1 - glide) * (i ? 1 : 4) + Math.sin(t * 5 - i * 0.9) * 0.16; l.rotation.y = Math.sin(t * 3.7 - i * 0.8) * 0.18; }); lamp.rotation.x = 0.1 * s; } };
}

export function gosling() {
  const g = new THREE.Group(); const b = new THREE.Group(); g.add(b); const S = SKIN;
  b.add(part((k) => { k.add(ball, '#f6dc94', put(0, 0.17, -0.02, [0.155, 0.15, 0.19]), S); k.add(ball, '#e9c56c', put(0, 0.20, -0.17, [0.07, 0.06, 0.09], 0, 0.5), S); k.add(ball, '#f6dc94', put(0, 0.37, 0.09, [0.115, 0.11, 0.11]), S); k.add(ball, '#f6dc94', put(0, 0.28, 0.06, [0.08, 0.10, 0.08]), S); k.add(ball, '#ff8a3c', put(0, 0.345, 0.215, [0.045, 0.025, 0.06]), S); for (const s of [-1, 1]) { k.add(ball, '#2a1c28', put(s * 0.062, 0.39, 0.176, 0.021), S); k.add(ball, '#ff8a3c', put(s * 0.07, 0.015, 0.05, [0.05, 0.015, 0.085]), S); } k.add(new THREE.TorusGeometry(0.085, 0.032, 6, 14).rotateX(1.35), '#e0332e', put(0, 0.275, 0.065), S); }));
  const wing = (s) => { const w = new THREE.Group(); w.position.set(s * 0.13, 0.22, 0); w.add(part((k) => k.add(ball, '#e9c56c', put(s * 0.05, -0.01, -0.03, [0.07, 0.035, 0.12]), S))); b.add(w); return w; };
  const wings = [wing(-1), wing(1)]; return { group: g, pose(t) { b.rotation.z = Math.sin(t * 7) * 0.12; wings[0].rotation.z = -0.3 - Math.abs(Math.sin(t * 8)) * 0.6; wings[1].rotation.z = 0.3 + Math.abs(Math.sin(t * 8)) * 0.6; } };
}

/** A grown goose, or a crow, flying. */
export function bird(colour, tip, size = 1, goose = true) {
  const g = new THREE.Group(); g.scale.setScalar(size);
  g.add(part((k) => { k.add(ball, colour, put(0, 0, 0, [0.10, 0.085, 0.24]), PLAIN); if (goose) { k.tube([V(0, 0.02, 0.18), V(0, 0.03, 0.36), V(0, 0.04, 0.52)], [0.05, 0.034, 0.034], tip, PLAIN, 6); k.add(ball, tip, put(0, 0.04, 0.55, [0.045, 0.042, 0.065])); } else { k.add(ball, colour, put(0, 0.02, 0.25, [0.065, 0.06, 0.09])); k.add(new THREE.ConeGeometry(0.025, 0.1, 5).rotateX(1.57), '#20222c', put(0, 0.01, 0.37)); } k.add(new THREE.CylinderGeometry(0.15, 0.04, 0.30, 7).rotateX(-1.57), tip, put(0, 0, -0.34, [1, 0.12, 1])); }));
  const wing = (s) => { const a = new THREE.Group(); a.position.x = s * 0.06; const flat = (pts) => { const sh = new THREE.BufferGeometry(); sh.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(([x, z]) => [x * s, 0, z]), 3)); sh.setAttribute('normal', new THREE.Float32BufferAttribute(pts.flatMap(() => [0, 1, 0]), 3)); const idx = []; for (let i = 1; i < pts.length - 1; i++) idx.push(0, i, i + 1); sh.setIndex(idx); return sh; }; a.add(part((k) => k.add(flat([[0, 0.15], [0.20, 0.22], [0.40, 0.22], [0.40, -0.20], [0.18, -0.21], [0, -0.17]]), colour))); const b = new THREE.Group(); b.position.x = s * 0.42; b.add(part((k) => { k.add(flat([[-0.04, 0.22], [0.16, 0.20], [0.30, 0.10], [0.22, -0.16], [-0.04, -0.20]]), tip); for (const [x, z] of [[0.52, 0.06], [0.52, -0.06], [0.45, -0.17], [0.35, -0.26]]) k.add(flat([[0.14, 0.15 + z * 0.5], [x, z], [0.14, 0.02 + z * 0.5]]), tip); })); a.add(b); g.add(a); return [a, b, s]; };
  const wings = [wing(-1), wing(1)]; return { group: g, flap(t) { for (const [a, b, s] of wings) { const q = Math.sin(t); a.rotation.z = s * (0.15 + q * 0.5); b.rotation.z = s * (Math.sin(t - 0.8) * 0.5 - 0.1); } } };
}
