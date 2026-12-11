// The machine itself: a claw that goes where a finger is, comes down, and takes hold.
import * as THREE from 'three';
import { U, Kit, R, METAL, GLOW, PLAIN } from './kit.js';
import { CLAW } from './shop.js';
import { toy } from './toys.js';

const FLOOR = CLAW.y + 1.03; const RAIL = CLAW.y + 2.36; const REST = 2.16; const HOLE = [-0.56, 0.36];
const DECK = [['star', 0.16, 0, 0.34], ['octo', 0.54, 0, -0.04], ['dino', -0.34, 0.30, -0.26], ['bunny', 0.54, 0, 0.36, 0xff6a9a], ['bear', -0.18, 0, 0.36, 0x4a98f0], ['duck', -0.54, 0, -0.06], ['cat', -0.18, 0, -0.04, 0xf0dcc8], ['bear', 0.18, 0, -0.04, 0xe87a44], ['bunny', -0.54, 0, -0.44, 0xe8dcd4], ['cat', -0.18, 0, -0.44, 0xff7ab0], ['duck', 0.18, 0, -0.44], ['bunny', 0.54, 0, -0.44, 0x58b0f0], ['bear', 0.36, 0.28, -0.26, 0xf0b860], ['cat', 0.02, 0.29, -0.28, 0x6a8cf0]];
export function machine() {
  const g = new THREE.Group(); const solid = (f) => { const k = new Kit(true); f(k); return k.mesh(); }; const steel = 0xd8dcf0;
  const truck = solid((k) => { k.box(0, 0, 0, 0.26, 0.09, 0.26, 0x4a4664, METAL, 0.5); k.box(0, 0.03, 0, 0.30, 0.02, 0.06, 0xff6aa8); }); const bar = solid((k) => k.box(0, 0.05, 0, 0.07, 0.05, CLAW.d - 0.16, 0x6a6684, METAL, 0.5)); const cord = solid((k) => k.cyl(0, -1, 0, 0.018, 1, 0x3a3654)); const hand = new THREE.Group(); hand.add(solid((k) => { k.ball(0, 0, 0, 0.085, 0xff5a9a, METAL, 0.6, [1, 0.9, 1], 16); k.cyl(0, 0.06, 0, 0.04, 0.07, steel, METAL, 0.7); }));
  const fingers = [0, 1, 2].map((i) => { const turn = new THREE.Group(); turn.rotation.y = i / 3 * 6.2832 + 0.5; const f = solid((k) => { k.rod([0, 0, 0], [0.15, -0.14, 0], 0.024, steel, METAL, 0.8, 8); k.ball(0.15, -0.14, 0, 0.03, steel, METAL, 0.8); k.rod([0.15, -0.14, 0], [0.13, -0.30, 0], 0.022, steel, METAL, 0.8, 8); k.rod([0.13, -0.30, 0], [0.06, -0.36, 0], 0.018, steel, METAL, 0.8, 8); k.ball(0.055, -0.365, 0, 0.026, 0xff5a9a); }); f.position.set(0.05, -0.03, 0); turn.add(f); hand.add(turn); return f; });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.21, 1, 20, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vU; uniform float uK; void main() { gl_FragColor = vec4(vec3(1., .80, .45) * uK * (.03 + .12 * vU.y), 1.); }' })); beam.renderOrder = 5;
  const stick = solid((k) => { k.rod([0, 0, 0], [0, 0.22, 0.03], 0.025, 0x3a3654); k.ball(0, 0.26, 0.035, 0.085, 0xff4a6a, PLAIN, 1, [1, 1, 1], 16); }); stick.position.set(CLAW.x - 0.35, CLAW.y + 0.9, CLAW.z + CLAW.d / 2 + 0.15); g.add(truck, bar, cord, hand, beam, stick);
  const toys = []; function deal() { for (const t of toys) { t.mesh.removeFromParent(); t.mesh.geometry.dispose(); } toys.length = 0; for (const [kind, dx, dy, dz, colour] of DECK) { const mesh = toy(kind, colour); const t = { kind, colour, mesh, x: CLAW.x + dx, y: FLOOR + dy, z: CLAW.z + dz, ry: R(-0.35, 0.45), wob: 0, out: false }; mesh.position.set(t.x, t.y, t.z); mesh.rotation.y = t.ry; g.add(mesh); toys.push(t); } } deal();
  const s = { state: 'rest', x: CLAW.x, z: CLAW.z, tx: CLAW.x, tz: CLAW.z, y: REST, grip: 0, t: 0, held: null, over: null, vx: 0, vz: 0 }; const tmp = new THREE.Vector3();
  const near = (x, z) => { let best = null; let d0 = 0.34; for (const t of toys) { if (t.out) continue; const d = Math.hypot(t.x - x, t.z - z) - (t.kind === M.want ? 0.10 : 0) - (t.y > FLOOR + 0.1 ? 0.06 : 0); if (d < d0) { d0 = d; best = t; } } return best; };
  const to = (v, w, k) => v + Math.sign(w - v) * Math.min(Math.abs(w - v), k);
  const M = { group: g, toys, s, want: null, got: null, slip: false, hint: false, ready: false, say: () => {}, deal,
    get idle() { return s.state === 'rest'; },
    aim(x, z) { if (s.state !== 'rest') return; s.tx = Math.max(CLAW.x - 0.64, Math.min(CLAW.x + 0.64, x)); s.tz = Math.max(CLAW.z - 0.50, Math.min(CLAW.z + 0.46, z)); },
    drop() { if (s.state === 'rest' && M.ready) { s.state = 'go'; s.t = 0; } },
    step(dt) {
      s.t += dt; const go = (name) => { s.state = name; s.t = 0; M.say(name, s.held); }; const px = s.x; const pz = s.z; const slide = (x, z, v) => { const d = Math.hypot(x - s.x, z - s.z); const m = Math.min(d, v * dt); if (d > 1e-5) { s.x += (x - s.x) / d * m; s.z += (z - s.z) / d * m; } return d - m < 0.004; };
      if (s.state === 'rest') { slide(s.tx, s.tz, 2.4); s.over = M.ready ? near(s.x, s.z) : null; s.grip = to(s.grip, 0, dt * 3); }
      else if (s.state === 'go') { if (slide(s.tx, s.tz, 2.4)) { s.over = near(s.x, s.z); go('down'); } }
      else if (s.state === 'down') { if (s.over) slide(s.over.x, s.over.z, 0.6); const y = (s.over ? s.over.y + 0.40 : FLOOR + 0.45); s.y = to(s.y, y, dt * 0.85); if (Math.abs(s.y - y) < 0.005) { go('shut'); for (const t of toys) { const d = Math.hypot(t.x - s.x, t.z - s.z); if (d < 0.5) t.wob = 0.35 * (1 - d / 0.5) + 0.1; } } }
      else if (s.state === 'shut') { s.grip = to(s.grip, 1, dt * 2.4); if (s.t > 0.6) { s.held = s.over; s.over = null; go(s.held ? 'up' : 'miss'); } }
      else if (s.state === 'up') { s.y = to(s.y, REST, dt * 0.7); if (M.slip && s.held && s.y > s.held.y + 0.75) { M.slip = false; s.held.fall = 0; s.held.from = s.held.mesh.position.y; s.held = null; go('oops'); } else if (s.y >= REST - 0.003) go(s.held.kind === M.want || !M.want ? 'over' : 'no'); }
      else if (s.state === 'miss' || s.state === 'oops') { s.y = to(s.y, REST, dt * 1.0); s.grip = to(s.grip, 0, dt * 2); if (s.y >= REST - 0.003 && s.t > 0.8) go('rest'); }
      else if (s.state === 'no') { if (s.t > 0.9) { const t = s.held; s.y = to(s.y, t.y + 0.40, dt * 1.0); slide(t.x, t.z, 1); if (Math.abs(s.y - t.y - 0.40) < 0.005) { s.held = null; t.wob = 0.4; go('back'); } } }
      else if (s.state === 'back') { s.grip = to(s.grip, 0, dt * 3); if (s.t > 0.3) s.y = to(s.y, REST, dt * 1.2); if (s.y >= REST - 0.003) go('rest'); }
      else if (s.state === 'over') { if (slide(CLAW.x + HOLE[0], CLAW.z + HOLE[1], 0.8) && s.t > 0.5) go('open'); }
      else if (s.state === 'open') { s.grip = to(s.grip, 0, dt * 4); if (s.t > 0.25 && s.held) { const t = s.held; s.held = null; t.out = true; t.gone = 0; M.got = t; t.from = t.mesh.position.y; } if (s.t > 1.1) { go('won'); s.state = 'rest'; s.tx = s.x; s.tz = s.z; } }
      s.vx += ((s.x - px) / Math.max(dt, 1e-3) - s.vx) * Math.min(1, dt * 8); s.vz += ((s.z - pz) / Math.max(dt, 1e-3) - s.vz) * Math.min(1, dt * 8);
      truck.position.set(s.x, RAIL, s.z); bar.position.set(s.x, RAIL, CLAW.z); cord.position.set(s.x, RAIL, s.z); cord.scale.y = RAIL - s.y - 0.1; hand.position.set(s.x, s.y, s.z); hand.rotation.set(s.vz * 0.12, 0, -s.vx * 0.12); const open = 0.42 * (1 - s.grip) - 0.12 * s.grip; for (const f of fingers) f.rotation.z = open; stick.rotation.set(s.vz * 0.25, 0, -s.vx * 0.25);
      const bk = beam.material.uniforms.uK; bk.value += ((s.state === 'rest' && M.ready ? 1 : 0) - bk.value) * Math.min(1, dt * 6); const h = s.y - 0.2 - (s.over ? s.over.y + 0.25 : FLOOR); beam.position.set(s.x, s.y - 0.2 - h / 2, s.z); beam.scale.y = Math.max(0.05, h); beam.visible = bk.value > 0.02;
      for (const t of toys) { const m = t.mesh; if (t.taken) continue; if (t === s.held) { m.position.set(s.x, s.y - 0.40, s.z); m.rotation.set(s.vz * 0.2, t.ry + Math.sin(U.uTime.value * 2) * 0.1, -s.vx * 0.2); continue; } if (t.gone !== undefined) { t.gone += dt; m.position.set(s.x, t.from - 4.5 * t.gone * t.gone, s.z); m.visible = m.position.y > FLOOR - 0.5; continue; } if (t.fall !== undefined) { t.fall += dt; const y = t.from - 4 * t.fall * t.fall; m.position.set(m.position.x + (t.x - m.position.x) * Math.min(1, dt * 6), Math.max(t.y, y), m.position.z + (t.z - m.position.z) * Math.min(1, dt * 6)); if (y <= t.y) { t.fall = undefined; t.wob = 0.5; M.say('thump', t); } continue; }
        t.wob *= Math.exp(-dt * 3); const hint = M.hint && t.kind === M.want ? Math.abs(Math.sin(U.uTime.value * 5)) * 0.09 : 0; const lift = t === s.over ? 0.025 : 0; m.position.set(t.x, t.y + hint + lift, t.z); m.rotation.set(Math.sin(U.uTime.value * 11 + t.x * 9) * t.wob * 0.4, t.ry, Math.sin(U.uTime.value * 13 + t.z * 9) * t.wob * 0.6); m.scale.setScalar(t === s.over ? 1.06 : 1); }
    } };
  return M;
}
