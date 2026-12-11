// What people built here: the cabin, the jetty, the boat - and the panda who came to fish.
import * as THREE from 'three';
import { R, rnd, ground, weather, texture, inland, HOLE } from './land.js';

const WARM = 0xffa04c;
const planks = (dark, light, w = 256, h = 256, rows = 9) => texture(w, h, (q) => { for (let i = 0; i < rows; i++) { const y = i * h / rows; q.fillStyle = rnd() < 0.5 ? dark : light; q.fillRect(0, y, w, h / rows); for (let k = 0; k < 60; k++) { q.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,220,180'},${R(0.03, 0.10)})`; q.fillRect(R(0, w), y + R(0, h / rows), R(20, 120), R(1, 2.5)); } q.fillStyle = 'rgba(0,0,0,.55)'; q.fillRect(0, y, w, 3); } });
const std = (o, w) => weather(new THREE.MeshStandardMaterial({ roughness: 0.85, ...o }), w);
const part = (g, geo, mat, x = 0, y = 0, z = 0, f) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; if (f) f(m); g.add(m); return m; };
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const glowMap = texture(128, 128, (q) => { const g = q.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,214,150,1)'); g.addColorStop(0.18, 'rgba(255,176,90,.55)'); g.addColorStop(0.5, 'rgba(255,130,40,.14)'); g.addColorStop(1, 'rgba(255,110,20,0)'); q.fillStyle = g; q.fillRect(0, 0, 128, 128); });
export function halo(size, k = 1) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: k })); s.scale.setScalar(size); s.renderOrder = 9; return s; }
/** Every lamp, so that each can be made to flare: { light, glow, power, k, flare }. */
export const LAMPS = [];
function lamp(g, x, y, z, power, reach, size, k) { const light = new THREE.PointLight(WARM, power, reach, 1.9); light.position.set(x, y, z); g.add(light); const glow = halo(size, k); glow.position.set(x, y, z); g.add(glow); LAMPS.push({ light, glow, power, k, size, flare: 0 }); return light; }

export function cabin() {
  const g = new THREE.Group(); const W = 3.0; const D = 2.1; const H = 1.35;
  const wood = std({ map: planks('#4c2d1f', '#5a3727') }); const stone = std({ color: 0x5d606c }, { snow: 0.3 }); const dark = std({ color: 0x38231a }); const snow = std({ color: 0xdfe4ef, roughness: 0.9 });
  part(g, box(W + 0.2, 0.5, D + 0.2), stone, 0, 0.1, 0);
  part(g, box(W, H, D), wood, 0, 0.35 + H / 2, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) part(g, new THREE.CylinderGeometry(0.075, 0.075, H, 8), dark, sx * W / 2, 0.35 + H / 2, sz * D / 2);
  const gable = new THREE.Shape([[-D / 2, 0], [D / 2, 0], [0, 0.85]].map((p) => new THREE.Vector2(...p)));
  for (const sx of [-1, 1]) part(g, new THREE.ExtrudeGeometry(gable, { depth: 0.06, bevelEnabled: false }), wood, sx * (W / 2 - 0.03), 0.35 + H, 0, (m) => { m.rotation.y = Math.PI / 2; });
  // roof: a dark slab, a thick quilt of snow, a comb of rafters along the eaves
  const slope = Math.hypot(D / 2 + 0.35, 0.95); const ang = Math.atan2(0.95, D / 2 + 0.35);
  for (const s of [-1, 1]) {
    const roof = new THREE.Group(); roof.position.set(0, 0.35 + H + 0.92, 0); roof.rotation.x = s * ang; g.add(roof);
    part(roof, box(W + 0.7, 0.07, slope), dark, 0, 0, s * slope / 2);
    const q = new THREE.BoxGeometry(W + 0.74, 0.2, slope + 0.03, 40, 1, 14); const p = q.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, 0.1 + 0.035 * Math.sin(p.getX(i) * 3.1 + s) * Math.sin(p.getZ(i) * 4.2) - 0.1 * Math.pow(Math.abs(p.getX(i)) / (W / 2 + 0.37), 8)); q.computeVertexNormals();
    part(roof, q, snow, 0, 0.12, s * slope / 2);
    for (let i = 0; i < 21; i++) { part(roof, new THREE.CylinderGeometry(0.045, 0.045, 0.22, 7), dark, -W / 2 - 0.3 + i * (W + 0.6) / 20, 0.0, s * (slope + 0.02), (m) => { m.rotation.x = Math.PI / 2; }); if (rnd() < 0.6) part(roof, new THREE.ConeGeometry(0.018, R(0.1, 0.26), 5), std({ color: 0xbcd0e8, roughness: 0.2 }), -W / 2 - 0.3 + i * (W + 0.6) / 20 + 0.07, -0.1, s * (slope + 0.06), (m) => { m.rotation.x = Math.PI - s * ang; }); }
  }
  part(g, box(0.42, 0.9, 0.42), stone, -0.9, 2.75, -0.35); part(g, box(0.5, 0.12, 0.5), snow, -0.9, 3.24, -0.35);
  // window, door, steps
  const pane = texture(128, 128, (q) => { const l = q.createRadialGradient(64, 70, 5, 64, 64, 90); l.addColorStop(0, '#fff3c4'); l.addColorStop(0.5, '#ffcf78'); l.addColorStop(1, '#f08a2c'); q.fillStyle = l; q.fillRect(0, 0, 128, 128); q.strokeStyle = '#5a2f14'; q.lineWidth = 7; q.strokeRect(0, 0, 128, 128); q.lineWidth = 4; for (const k of [43, 85]) { q.beginPath(); q.moveTo(k, 0); q.lineTo(k, 128); q.moveTo(0, k); q.lineTo(128, k); q.stroke(); } });
  const lit = new THREE.MeshBasicMaterial({ map: pane, color: new THREE.Color(1.9, 1.6, 1.2) });
  part(g, new THREE.PlaneGeometry(0.86, 0.72), lit, 0.62, 1.08, D / 2 + 0.02); part(g, box(1.0, 0.06, 0.1), dark, 0.62, 0.7, D / 2 + 0.03); part(g, box(1.0, 0.06, 0.1), dark, 0.62, 1.46, D / 2 + 0.03);
  part(g, new THREE.PlaneGeometry(0.6, 0.6), lit, W / 2 + 0.02, 1.08, 0, (m) => { m.rotation.y = Math.PI / 2; });
  part(g, box(0.66, 1.1, 0.06), std({ map: planks('#4a2818', '#54301e', 128, 128, 5) }), -0.45, 0.9, D / 2 + 0.02, (m) => { m.material.map.rotation = Math.PI / 2; });
  for (let i = 0; i < 4; i++) { part(g, box(1.15, 0.16, 0.34), stone, -0.45, 0.28 - i * 0.17, D / 2 + 0.28 + i * 0.3); part(g, box(1.1, 0.05, 0.28), std({ map: planks('#6a4028', '#7c4c30', 128, 64, 3) }, { snow: 0.5 }), -0.45, 0.38 - i * 0.17, D / 2 + 0.28 + i * 0.3); }
  lamp(g, 0.12, 1.5, D / 2 + 0.36, 7, 8, 1.1, 0.8); part(g, new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe2a8 }), 0.12, 1.5, D / 2 + 0.2, (m) => { m.castShadow = false; });
  lamp(g, 0.9, 1.35, D / 2 + 1.3, 9, 9, 2.0, 0.4); { const l = new THREE.PointLight(0xffa860, 9, 7.5, 1.9); l.position.set(W / 2 + 1.1, 1.5, 0.6); g.add(l); }
  return g;
}

export function jetty() {
  const g = new THREE.Group(); const wood = std({ map: planks('#6a4128', '#7d5133', 128, 64, 2) }, { snow: 0.16, patchy: 0.62 }); const post = std({ color: 0x4a3222 }, { snow: 0.4 });
  const L0 = -3.3; const L1 = -0.35; const n = 17;
  for (let i = 0; i < n; i++) part(g, box(R(1.36, 1.5), 0.07, 0.155), wood, R(-0.03, 0.03), 0.62 + R(-0.008, 0.008), L0 + (i + 0.5) * (L1 - L0) / n);
  for (const x of [-0.6, 0.6]) { part(g, box(0.09, 0.1, L1 - L0), post, x, 0.54, (L0 + L1) / 2); for (const z of [-2.1, -1.2, -0.45]) { const b = ground(x + 0.2, z); part(g, new THREE.CylinderGeometry(0.075, 0.085, 0.95 - b, 9), post, x, (0.95 + b) / 2 - 0.02, z); } }
  // a stone lantern at the head of it
  const stone = std({ color: 0x6a6c76 }, { snow: 0.4 }); const s = new THREE.Group(); s.position.set(-0.25, 0.66, -2.75); g.add(s);
  part(s, new THREE.CylinderGeometry(0.26, 0.3, 0.12, 6), stone, 0, 0.06, 0); part(s, new THREE.CylinderGeometry(0.1, 0.13, 0.3, 8), stone, 0, 0.25, 0); part(s, new THREE.CylinderGeometry(0.25, 0.14, 0.12, 6), stone, 0, 0.45, 0);
  part(s, new THREE.CylinderGeometry(0.15, 0.15, 0.27, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.72, 0.18) }), 0, 0.64, 0, (m) => { m.castShadow = false; });
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; part(s, box(0.035, 0.29, 0.035), stone, Math.sin(a) * 0.17, 0.64, Math.cos(a) * 0.17); }
  part(s, new THREE.ConeGeometry(0.46, 0.2, 6), stone, 0, 0.87, 0); part(s, new THREE.ConeGeometry(0.44, 0.24, 6), std({ color: 0xe6eaf3 }), 0, 0.93, 0); part(s, new THREE.SphereGeometry(0.06, 8, 6), stone, 0, 1.07, 0);
  lamp(s, 0, 0.78, 0.5, 12, 9, 1.8, 0.85);
  // a crate and a coil of rope
  part(g, box(0.36, 0.2, 0.28), std({ color: 0x8a5b33 }, { snow: 0.7 }), 0.4, 0.76, -2.2, (m) => { m.rotation.y = 0.3; });
  part(g, new THREE.TorusGeometry(0.14, 0.045, 7, 18), std({ color: 0xa98553 }, { snow: 0.3 }), 0.35, 0.69, -0.9, (m) => { m.rotation.x = Math.PI / 2; });
  g.position.x = 0.2; return g;
}

function panda() {
  const g = new THREE.Group(); const white = std({ color: 0xf1ede4 }); const black = std({ color: 0x17151a, roughness: 0.7 }); const straw = std({ color: 0x9a7a45 }); const ball = (r) => new THREE.SphereGeometry(r, 18, 14);
  part(g, ball(0.2), straw, 0, 0.18, 0, (m) => m.scale.set(1.02, 1, 0.95));
  part(g, ball(0.13), white, 0, 0.19, 0.1, (m) => m.scale.set(0.95, 1, 0.7));
  for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283; if (Math.abs(a - 1.57) < 0.5) continue; part(g, new THREE.ConeGeometry(0.018, 0.2, 4), straw, Math.cos(a) * 0.17, 0.2 + R(-0.03, 0.05), Math.sin(a) * 0.16, (m) => { m.rotation.set(Math.PI + Math.sin(a) * 0.35, 0, Math.cos(a) * -0.35); }); }
  for (const s of [-1, 1]) {
    part(g, ball(0.07), black, s * 0.15, 0.2, 0.12, (m) => m.scale.set(0.8, 0.8, 1.5)); part(g, ball(0.08), black, s * 0.12, 0.03, 0.17, (m) => m.scale.set(0.9, 0.75, 1.1));
    part(g, ball(0.058), black, s * 0.15, 0.475, 0.03); part(g, ball(0.05), black, s * 0.064, 0.42, 0.122, (m) => { m.scale.set(0.85, 1.15, 0.5); m.rotation.z = s * -0.5; }); part(g, ball(0.013), white, s * 0.06, 0.43, 0.15);
  }
  part(g, ball(0.15), white, 0, 0.4, 0.02, (m) => m.scale.set(1.08, 0.95, 0.95)); part(g, ball(0.055), white, 0, 0.375, 0.145, (m) => m.scale.set(1.1, 0.8, 0.8)); part(g, ball(0.02), black, 0, 0.395, 0.188, (m) => m.scale.set(1.3, 0.8, 0.8));
  part(g, new THREE.ConeGeometry(0.28, 0.16, 26, 1, true), std({ color: 0xb08a4c, side: THREE.DoubleSide }, { snow: 0.05 }), 0, 0.60, -0.06, (m) => { m.rotation.x = -0.28; }); part(g, new THREE.TorusGeometry(0.28, 0.012, 6, 30), straw, 0, 0.52, -0.035, (m) => { m.rotation.x = Math.PI / 2 - 0.28; });
  return g;
}

/** The boat, bow along +x. Returns the group, and where its rod ends and its lantern hangs. */
export function boat() {
  const g = new THREE.Group(); const L = 1.6; const wide = (u) => 0.1 + 0.40 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.4)), 0.75); const rim = (u) => 0.2 + 0.24 * Math.pow(Math.abs(u), 2.6); const keel = (u) => -0.14 + 0.24 * Math.pow(Math.abs(u), 3.2);
  const pos = []; const uv = []; const idx = []; const U = 40; const V = 14;
  for (let i = 0; i <= U; i++) for (let k = 0; k <= V; k++) { const u = -1 + 2 * i / U; const v = -1 + 2 * k / V; const s = Math.abs(v); pos.push(u * L, keel(u) + (rim(u) - keel(u)) * Math.pow(s, 2.1), Math.sign(v) * Math.pow(s, 0.75) * wide(u)); uv.push(u * 2, v); if (i && k) { const b = i * (V + 1) + k; idx.push(b - V - 2, b - 1, b - V - 1, b - 1, b, b - V - 1); } }
  const hull = new THREE.BufferGeometry(); hull.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hull.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); hull.setIndex(idx); hull.computeVertexNormals();
  const tex = planks('#4a2b1b', '#593622', 256, 256, 10); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const dark = std({ color: 0x35211a }); part(g, hull, std({ map: tex, side: THREE.DoubleSide }));
  const edge = (f) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => { const u = -1 + i / 12; return new THREE.Vector3(u * L, rim(u) + 0.01, f * wide(u)); })), 48, 0.028, 6);
  part(g, edge(1), dark); part(g, edge(-1), dark);
  const deck = []; for (let i = 0; i <= 20; i++) { const u = -0.86 + 1.72 * i / 20; deck.push(new THREE.Vector2(u * L, wide(u) * 0.84)); } for (let i = 20; i >= 0; i--) { const u = -0.86 + 1.72 * i / 20; deck.push(new THREE.Vector2(u * L, -wide(u) * 0.84)); }
  part(g, new THREE.ShapeGeometry(new THREE.Shape(deck)), std({ map: (() => { const t = planks('#8a5b38', '#9a6a44', 128, 128, 8); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.5, 1.5); return t; })(), side: THREE.DoubleSide }), 0, 0.06, 0, (m) => { m.rotation.x = -Math.PI / 2; });
  // the hooped shelter
  const hood = std({ color: 0x2b1b17, side: THREE.DoubleSide, roughness: 0.6 }, { snow: 0.12 }); const tube = new THREE.CylinderGeometry(0.46, 0.46, 1.25, 26, 1, true, -Math.PI / 2, Math.PI); tube.rotateZ(Math.PI / 2); tube.rotateX(Math.PI / 2 * 0);
  const hg = new THREE.Group(); hg.position.set(-0.5, 0.2, 0); hg.scale.set(1, 1.22, 1); g.add(hg);
  const shell = []; const si = []; for (let i = 0; i <= 10; i++) for (let k = 0; k <= 18; k++) { const a = k / 18 * Math.PI; shell.push(-0.62 + i * 0.124, Math.sin(a) * 0.46, Math.cos(a) * 0.46); if (i && k) { const b = i * 19 + k; si.push(b - 20, b - 1, b - 19, b - 1, b, b - 19); } }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(shell, 3)); sg.setIndex(si); sg.computeVertexNormals(); part(hg, sg, hood);
  for (let i = 0; i < 7; i++) part(hg, new THREE.TorusGeometry(0.47, 0.016, 6, 22, Math.PI), std({ color: 0x6b2f22 }), -0.62 + i * 0.207, 0, 0, (m) => { m.rotation.y = Math.PI / 2; });
  part(g, box(0.34, 0.12, 0.4), std({ color: 0x8e2226 }), 0.12, 0.13, 0.06); part(g, new THREE.CylinderGeometry(0.07, 0.06, 0.14, 10), std({ color: 0xb02a2a }), 0.1, 0.26, -0.1); part(g, new THREE.CylinderGeometry(0.1, 0.12, 0.2, 10, 1, true), std({ color: 0x9a7444, side: THREE.DoubleSide }), 0.3, 0.16, 0.24);
  const who = panda(); who.position.set(0.68, 0.06, 0); who.scale.setScalar(1.45); who.rotation.set(-0.22, Math.PI * 0.32, 0, 'YXZ'); g.add(who);
  // rod
  const tip = new THREE.Vector3(1.55, 1.25, 0.62); const rod = new THREE.CatmullRomCurve3([new THREE.Vector3(0.78, 0.2, 0.16), new THREE.Vector3(0.98, 0.72, 0.28), new THREE.Vector3(1.2, 1.1, 0.42), tip.clone()]);
  const rig = new THREE.Group(); rig.position.set(0.78, 0.2, 0.16); g.add(rig); tip.sub(rig.position);
  part(rig, new THREE.TubeGeometry(rod, 24, 0.016, 6), std({ color: 0xd9b468 }), -0.78, -0.2, -0.16);
  // lantern on its bent pole at the bow
  const pole = new THREE.CatmullRomCurve3([new THREE.Vector3(1.36, 0.3, 0), new THREE.Vector3(1.5, 0.8, -0.03), new THREE.Vector3(1.74, 1.08, -0.06), new THREE.Vector3(1.98, 1.02, -0.08)]); part(g, new THREE.TubeGeometry(pole, 24, 0.018, 6), dark);
  const lan = new THREE.Group(); lan.position.set(1.98, 0.78, -0.08); g.add(lan);
  part(lan, new THREE.CylinderGeometry(0.115, 0.095, 0.24, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.62, 0.13) }), 0, 0, 0, (m) => { m.castShadow = false; }); part(lan, new THREE.ConeGeometry(0.17, 0.09, 6), std({ color: 0xb0622a, emissive: 0x6a2c0a }), 0, 0.165, 0); part(lan, new THREE.CylinderGeometry(0.11, 0.11, 0.03, 6), std({ color: 0x7a3d1c }), 0, -0.135, 0);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; part(lan, box(0.018, 0.25, 0.018), std({ color: 0x7a3d1c }), Math.sin(a) * 0.115, 0, Math.cos(a) * 0.115); }
  lamp(lan, 0, 0.02, 0, 23, 10, 2.6, 1); const inner = new THREE.PointLight(0xffc27a, 1.7, 3.0, 1.7); inner.position.set(1.2, 0.75, 0.55); g.add(inner);
  return { group: g, tip, rig, who, lantern: new THREE.Vector3(1.98, 0.78, -0.08) };
}

export function extras(scene) {
  // bamboo by the rocks, a notice board, dry reeds
  const g = new THREE.Group(); const green = std({ color: 0x3f6a42 }); const brown = std({ color: 0x5a3421 }, { snow: 0.3 });
  for (const [x, z, h] of [[-6.2, -0.4, 1.9], [-5.9, -0.7, 1.6], [6.6, -6.4, 1.8]]) { const y = ground(x, z); part(g, new THREE.CylinderGeometry(0.025, 0.03, h, 6), green, x, y + h / 2, z); for (let i = 0; i < 16; i++) part(g, new THREE.ConeGeometry(0.03, 0.34, 4), green, x + R(-0.22, 0.22), y + h * R(0.55, 1), z + R(-0.22, 0.22), (m) => { m.rotation.set(R(1, 2.4), R(0, 6), R(-0.8, 0.8)); m.scale.z = 0.25; }); }
  { const x = 4.1; const z = -5.6; const y = ground(x, z); part(g, new THREE.CylinderGeometry(0.06, 0.07, 1.0, 8), brown, x, y + 0.5, z); part(g, box(0.9, 0.42, 0.07), brown, x, y + 0.95, z, (m) => { m.rotation.y = 0.45; }); }
  for (let i = 0; i < 34; i++) { const x = R(-7, 7); const z = inland(x, 0) - R(-0.1, 0.4); if (Math.abs(x - 0.2) < 1) continue; for (let k = 0; k < 4; k++) part(g, new THREE.ConeGeometry(0.012, R(0.25, 0.5), 4), std({ color: 0x4a3826 }), x + R(-0.08, 0.08), ground(x, z) + 0.2, z + R(-0.08, 0.08), (m) => { m.rotation.set(R(-0.3, 0.3), 0, R(-0.3, 0.3)); }); }
  for (let i = 0; i < 26; i++) { const z = R(-7.6, -2.6); const l = R(0.4, 1.3); part(g, new THREE.ConeGeometry(0.018, l, 4), std({ color: 0x1d1411 }), 8.03, -2.3 - l / 2 + R(0, 0.5), z, (m) => { m.rotation.set(Math.PI + R(-0.12, 0.12), 0, R(-0.15, 0.1)); m.castShadow = false; }); }
  scene.add(g); return g;
}

/** The plug: what the panda has been fishing for, without knowing. Hangs from the origin. */
export function plug() {
  const g = new THREE.Group(); const red = std({ color: 0xd8402c, roughness: 0.45, emissive: 0x3a0a04 }); const metal = std({ color: 0xf0d28a, roughness: 0.3, metalness: 0.5 });
  part(g, new THREE.TorusGeometry(0.07, 0.017, 8, 20), metal, 0, -0.07, 0); part(g, new THREE.CylinderGeometry(0.05, 0.07, 0.07, 14), red, 0, -0.17, 0); part(g, new THREE.CylinderGeometry(0.20, 0.20, 0.06, 22), red, 0, -0.23, 0); part(g, new THREE.CylinderGeometry(0.17, 0.125, 0.16, 22), red, 0, -0.34, 0);
  return g;
}
/** The hole it came out of. */
export function drain() {
  const g = new THREE.Group(); const stone = std({ color: 0x8a837c });
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; part(g, new THREE.DodecahedronGeometry(0.11, 0), stone, Math.cos(a) * 0.3, 0.02, Math.sin(a) * 0.3, (m) => { m.rotation.set(a, a * 2, 0); m.scale.y = 0.7; }); }
  part(g, new THREE.CircleGeometry(0.25, 22).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x020305 }), 0, 0.045, 0);
  g.position.set(HOLE.x, ground(HOLE.x, HOLE.y), HOLE.y); return g;
}
/** A crab, about a hand across; claws on userData so that they can be waved. */
export function crab() {
  const g = new THREE.Group(); const shell = std({ color: 0xe2532c, roughness: 0.5, emissive: 0x260600 }); const white = std({ color: 0xffffff }); const black = std({ color: 0x111111 }); const ball = (r) => new THREE.SphereGeometry(r, 14, 10);
  part(g, ball(0.13), shell, 0, 0.10, 0, (m) => m.scale.set(1.25, 0.62, 0.9));
  for (const s of [-1, 1]) {
    part(g, new THREE.CylinderGeometry(0.012, 0.014, 0.1, 6), shell, s * 0.05, 0.2, 0.06); part(g, ball(0.032), white, s * 0.05, 0.255, 0.065); part(g, ball(0.017), black, s * 0.05, 0.258, 0.09);
    const arm = new THREE.Group(); arm.position.set(s * 0.13, 0.11, 0.06); g.add(arm); part(arm, ball(0.03), shell, s * 0.05, 0.03, 0.04); part(arm, ball(0.06), shell, s * 0.09, 0.07, 0.08, (m) => m.scale.set(0.8, 1.1, 0.7)); part(arm, new THREE.ConeGeometry(0.025, 0.08, 6), shell, s * 0.07, 0.15, 0.08); part(arm, new THREE.ConeGeometry(0.025, 0.08, 6), shell, s * 0.115, 0.15, 0.08); (g.userData.arms ||= []).push(arm);
    for (let k = 0; k < 3; k++) { const leg = part(g, new THREE.CylinderGeometry(0.014, 0.006, 0.16, 5), shell, s * 0.18, 0.06, -0.06 + k * 0.05); leg.rotation.z = s * 0.9; (g.userData.legs ||= []).push(leg); }
  }
  return g;
}
/** A clam with a pearl in it; `lid` turns on its hinge. */
export function clam() {
  const g = new THREE.Group(); const shell = std({ color: 0xd9c4b4, roughness: 0.4 }); const lip = std({ color: 0xf4ded2, side: THREE.DoubleSide, roughness: 0.35 });
  const half = () => { const b = new THREE.SphereGeometry(0.2, 26, 8, 0, 6.2832, 0, 1.5708); const p = b.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); const k = 1 + 0.06 * Math.sin(a * 13); p.setXYZ(i, p.getX(i) * k * 1.15, p.getY(i) * 0.5, p.getZ(i) * k); } b.computeVertexNormals(); return b; };
  const lower = part(g, half(), shell); lower.rotation.x = Math.PI; lower.position.y = 0.09;
  const inside = part(g, new THREE.CircleGeometry(0.19, 22).rotateX(-Math.PI / 2), lip, 0, 0.1, 0); inside.scale.x = 1.15;
  const lid = new THREE.Group(); lid.position.set(0, 0.1, -0.18); g.add(lid); part(lid, half(), shell, 0, 0, 0.18); part(lid, new THREE.CircleGeometry(0.19, 22).rotateX(-Math.PI / 2), lip, 0, 0.005, 0.18, (m) => { m.scale.x = 1.15; });
  const pearl = part(g, new THREE.SphereGeometry(0.06, 18, 14), new THREE.MeshStandardMaterial({ color: 0xfff6ee, roughness: 0.15, emissive: 0xffe2c0, emissiveIntensity: 0.5 }), 0, 0.15, 0.02); const glow = halo(0.9, 0); glow.position.set(0, 0.2, 0.02); g.add(glow);
  return Object.assign(g, { lid, pearl, glow });
}
