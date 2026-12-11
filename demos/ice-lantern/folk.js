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
  const g = new THREE.Group(); g.scale.setScalar(size); const mid = goose ? '#b9a9b8' : colour; const what = goose ? SKIN : PLAIN;
  g.add(part((k) => { if (goose) { k.add(ball, colour, put(0, 0, 0, [0.13, 0.11, 0.30]), what); k.tube([V(0, 0.01, 0.20), V(0, 0.03, 0.38), V(0, 0.04, 0.56)], [0.085, 0.05, 0.045], tip, what, 8); k.add(ball, tip, put(0, 0.045, 0.59, [0.06, 0.058, 0.085]), what); k.add(ball, '#ff8a3c', put(0, 0.035, 0.69, [0.032, 0.026, 0.06]), what); k.add(new THREE.CylinderGeometry(0.16, 0.06, 0.26, 8).rotateX(-1.57), mid, put(0, 0, -0.36, [1, 0.14, 1]), what); } else { k.add(ball, colour, put(0, 0, 0, [0.10, 0.085, 0.24])); k.add(ball, colour, put(0, 0.02, 0.25, [0.065, 0.06, 0.09])); k.add(new THREE.ConeGeometry(0.025, 0.1, 5).rotateX(1.57), '#20222c', put(0, 0.01, 0.37)); k.add(new THREE.CylinderGeometry(0.15, 0.04, 0.30, 7).rotateX(-1.57), tip, put(0, 0, -0.34, [1, 0.12, 1])); } }));
  const wing = (s) => { const a = new THREE.Group(); a.position.x = s * 0.06; const flat = (pts) => { const sh = new THREE.BufferGeometry(); sh.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(([x, z]) => [x * s, 0, z]), 3)); sh.setAttribute('normal', new THREE.Float32BufferAttribute(pts.flatMap(() => [0, 1, 0]), 3)); const idx = []; for (let i = 1; i < pts.length - 1; i++) idx.push(0, i, i + 1); sh.setIndex(idx); return sh; };
    const b = new THREE.Group(); b.position.x = s * 0.42;
    if (goose) { a.add(part((k) => { k.add(flat([[0, 0.14], [0.22, 0.22], [0.42, 0.24], [0.42, 0.0], [0.2, -0.02], [0, -0.04]]), colour, undefined, what); k.add(flat([[0, -0.03], [0.2, -0.01], [0.42, 0.01], [0.40, -0.13], [0.18, -0.18], [0, -0.19]]), mid, put(0, -0.004, 0), what); })); b.add(part((k) => { k.add(flat([[-0.01, 0.24], [0.16, 0.20], [0.34, 0.08], [0.30, -0.02], [0.14, 0.02], [-0.01, 0.01]]), colour, undefined, what); k.add(flat([[-0.01, 0.02], [0.14, 0.03], [0.32, -0.01], [0.24, -0.12], [-0.02, -0.13]]), mid, put(0, -0.004, 0), what); for (const [x, z] of [[0.58, -0.06], [0.54, -0.14], [0.46, -0.20]]) k.add(flat([[0.24, 0.13 + z * 0.4], [0.36, 0.06 + z * 0.4], [x, z], [0.26, 0.02 + z * 0.5]]), tip, put(0, 0.003, 0), what); })); }
    else { a.add(part((k) => k.add(flat([[0, 0.15], [0.20, 0.22], [0.40, 0.22], [0.40, -0.20], [0.18, -0.21], [0, -0.17]]), colour))); b.add(part((k) => { k.add(flat([[-0.04, 0.22], [0.16, 0.20], [0.30, 0.10], [0.22, -0.16], [-0.04, -0.20]]), tip); for (const [x, z] of [[0.52, 0.06], [0.52, -0.06], [0.45, -0.17], [0.35, -0.26]]) k.add(flat([[0.14, 0.15 + z * 0.5], [x, z], [0.14, 0.02 + z * 0.5]]), tip); })); }
    a.add(b); g.add(a); return [a, b, s]; };
  const wings = [wing(-1), wing(1)]; return { group: g, flap(t) { for (const [a, b, s] of wings) { const q = Math.sin(t); a.rotation.z = s * (0.15 + q * 0.5); b.rotation.z = s * (Math.sin(t - 0.8) * 0.5 - 0.1); } } };
}

/** The little fox. */
export function fox() {
  const g = new THREE.Group(); const b = new THREE.Group(); g.add(b); const S = SKIN; const red = '#f0743a'; const cone = new THREE.ConeGeometry(1, 1, 10);
  b.add(part((k) => {
    k.add(ball, red, put(0, 0.22, -0.04, [0.165, 0.175, 0.21], 0, -0.35), S); k.add(ball, '#fff1e2', put(0, 0.24, 0.10, [0.115, 0.14, 0.10]), S);
    for (const s of [-1, 1]) { k.add(ball, red, put(s * 0.13, 0.10, -0.10, [0.09, 0.10, 0.14]), S); k.add(cyl(0.042, 0.05, 0.20, 8), '#4a2a2c', put(s * 0.075, 0.10, 0.13), S); k.add(ball, '#4a2a2c', put(s * 0.075, 0.02, 0.16, [0.05, 0.03, 0.065]), S); }
    k.add(box, '#f2f6ff', put(0, 0.004, 0.0, [0.20, 0.012, 0.36]), S);
  }));
  const head = new THREE.Group(); head.position.set(0, 0.46, 0.10); b.add(head); head.add(part((k) => {
    k.add(ball, red, put(0, 0, 0, [0.175, 0.15, 0.15]), S); for (const s of [-1, 1]) { k.add(ball, '#fff1e2', put(s * 0.085, -0.055, 0.065, [0.095, 0.075, 0.085]), S); k.add(cone, red, put(s * 0.105, 0.155, -0.01, [0.068, 0.17, 0.045], 0, 0, s * -0.22), S); k.add(cone, '#4a2a2c', put(s * 0.117, 0.20, -0.008, [0.036, 0.085, 0.03], 0, 0, s * -0.22), S); k.add(ball, '#2a1820', put(s * 0.068, 0.012, 0.135, [0.023, 0.031, 0.014]), S); k.add(ball, '#ffffff', put(s * 0.068 + 0.008, 0.026, 0.147, 0.007), S); }
    k.add(cone, '#fff1e2', put(0, -0.04, 0.175, [0.06, 0.13, 0.05], 0, 1.57), S); k.add(ball, '#2a1820', put(0, -0.03, 0.245, [0.026, 0.022, 0.02]), S);
  })); head.rotation.x = -0.30;
  const tail = new THREE.Group(); tail.position.set(0, 0.14, -0.20); b.add(tail); tail.add(part((k) => { k.tube([V(0, 0, 0), V(0.07, 0.00, -0.14), V(0.20, 0.03, -0.24), V(0.35, 0.09, -0.24), V(0.45, 0.14, -0.15)], [0.05, 0.10, 0.125, 0.11, 0.08], red, S, 10); k.tube([V(0.37, 0.10, -0.23), V(0.45, 0.14, -0.15), V(0.49, 0.18, -0.03)], [0.112, 0.085, 0.008], '#fff1e2', S, 10); }));
  return { group: g, head, pose(t, glide = 0) { b.rotation.z = Math.sin(t * 4.3) * 0.06 * (0.3 + glide); tail.rotation.y = Math.sin(t * 2.6) * 0.35; tail.rotation.z = Math.sin(t * 2.1) * 0.15; head.rotation.y = Math.sin(t * 0.9) * 0.3; head.rotation.z = Math.sin(t * 1.3) * 0.10; } };
}

/** Mother goose, standing on the ice. */
export function mother() {
  const g = new THREE.Group(); const S = SKIN; const pale = '#f1e8ea'; const dark = '#5a4a60';
  g.add(part((k) => { k.add(ball, pale, put(0, 0.40, -0.05, [0.28, 0.25, 0.40], 0, -0.12), S); k.add(ball, '#ffffff', put(0, 0.36, 0.14, [0.21, 0.20, 0.22]), S); k.add(cyl(0.10, 0.03, 0.26, 8).rotateX(-1.57), pale, put(0, 0.45, -0.48, [1.3, 0.5, 1]), S); for (const s of [-1, 1]) { k.add(cyl(0.026, 0.026, 0.18, 6), '#ff8a3c', put(s * 0.11, 0.10, 0.02), S); k.add(ball, '#ff8a3c', put(s * 0.11, 0.015, 0.08, [0.075, 0.018, 0.11]), S); } }));
  const neck = new THREE.Group(); neck.position.set(0, 0.48, 0.22); g.add(neck); neck.add(part((k) => { k.tube([V(0, -0.08, -0.06), V(0, 0.08, 0.05), V(0, 0.28, 0.06), V(0, 0.44, 0.02)], [0.16, 0.105, 0.075, 0.075], pale, S, 12); k.tube([V(0, 0.10, -0.005), V(0, 0.30, 0.005), V(0, 0.46, -0.01)], [0.07, 0.072, 0.075], dark, S, 10); k.add(ball, pale, put(0, 0.48, 0.05, [0.105, 0.10, 0.125]), S); k.add(ball, dark, put(0, 0.525, 0.015, [0.095, 0.075, 0.115]), S); k.add(ball, '#ff8a3c', put(0, 0.455, 0.20, [0.052, 0.036, 0.095]), S); for (const s of [-1, 1]) { k.add(ball, '#2a1c28', put(s * 0.078, 0.505, 0.115, 0.022), S); k.add(ball, '#ffb0a0', put(s * 0.088, 0.455, 0.10, [0.022, 0.026, 0.03]), S); } }));
  const wing = (s) => { const w = new THREE.Group(); w.position.set(s * 0.22, 0.52, 0.10); w.add(part((k) => { k.add(ball, '#cfc2cc', put(s * 0.04, -0.10, -0.20, [0.06, 0.17, 0.34], s * 0.05, 0.16), S); k.add(ball, dark, put(s * 0.03, -0.12, -0.48, [0.045, 0.09, 0.17], s * 0.05, 0.16), S); })); g.add(w); return w; };
  const wings = [wing(-1), wing(1)]; return { group: g, neck, hug: 0, pose(t) { neck.rotation.x = 0.06 * Math.sin(t * 1.4) + 0.55 * this.hug; neck.rotation.z = 0.08 * Math.sin(t * 0.9); wings[0].rotation.z = -0.9 * this.hug - Math.abs(Math.sin(t * 1.2)) * 0.04; wings[1].rotation.z = 0.9 * this.hug + Math.abs(Math.sin(t * 1.2)) * 0.04; } };
}

/** A five-pointed star with soft corners. */
export function star() {
  const s = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = i / 10 * 6.2832; const r = i % 2 ? 0.105 : 0.20; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }); geo.translate(0, 0, -0.02); const glow = { value: 1 };
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { uK: glow }, vertexShader: 'varying vec3 vN; void main() { vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 vN; uniform float uK; void main() { float k = .78 + .30 * vN.y; gl_FragColor = vec4(mix(vec3(.42, .66, .95) * k, vec3(1.35, .95, .42) * k, uK), 1.); }' })); m.frustumCulled = false; return { mesh: m, glow };
}
