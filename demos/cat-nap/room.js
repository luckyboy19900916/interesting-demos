// The room: a floor of long planks, a pink rug with a zigzag weave, and the things a cat's house has round its edge.
import * as THREE from 'three';
import { Kit, U, R, V, put, RUG_Y, FLOOR, RUG, WOOD, LEAF, CLOTH, POT, PLAIN, INK } from './kit.js';

/** A box with round edges, lying flat: w across, h high, d deep. */
export function soft(w, h, d, r) {
  r = Math.min(r, w / 2 - 0.001, d / 2 - 0.001, h / 2 - 0.001); const s = new THREE.Shape(); const x = w / 2 - r; const z = d / 2 - r;
  s.moveTo(-x, -d / 2); s.lineTo(x, -d / 2); s.absarc(x, -z, r, -Math.PI / 2, 0); s.lineTo(w / 2, z); s.absarc(x, z, r, 0, Math.PI / 2); s.lineTo(-x, d / 2); s.absarc(-x, z, r, Math.PI / 2, Math.PI); s.lineTo(-w / 2, -z); s.absarc(-x, -z, r, Math.PI, Math.PI * 1.5);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, h - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.98, bevelSegments: 4, curveSegments: 6 });
  g.rotateX(-Math.PI / 2); g.translate(0, r, 0); g.computeVertexNormals(); return g;
}
const pot = (k, x, z, r, h, colour = 0xc8613e) => { k.add(new THREE.CylinderGeometry(r, r * 0.8, h, 22), colour, put(x, h / 2, z), POT); k.add(new THREE.TorusGeometry(r * 0.96, r * 0.1, 8, 24).rotateX(Math.PI / 2), colour, put(x, h, z), POT); k.add(new THREE.CircleGeometry(r * 0.9, 20).rotateX(-Math.PI / 2), 0x5a3a28, put(x, h - 0.04, z), PLAIN); };
function leafShape(l, w, cut) {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(w * 0.9, l * 0.1, w * 1.1, l * 0.75, 0, l); s.bezierCurveTo(-w * 1.1, l * 0.75, -w * 0.9, l * 0.1, 0, 0);
  if (cut) for (let i = 0; i < 3; i++) { const y = l * (0.35 + i * 0.18); const h = new THREE.Path(); for (const sd of [-1, 1]) { h.moveTo(sd * w * 0.22, y); h.lineTo(sd * w * 0.75, y + l * 0.05); h.lineTo(sd * w * 0.72, y + l * 0.09); h.lineTo(sd * w * 0.24, y + l * 0.05); h.lineTo(sd * w * 0.22, y); } s.holes.push(h); }
  return new THREE.ShapeGeometry(s, 10);
}
/** A plant in a pot: leaves on short stems, fanning out and drooping a little at the tips. */
function plant(k, x, z, o) {
  pot(k, x, z, o.pot, o.ph, o.potCol);
  for (let i = 0; i < o.n; i++) {
    const a = i / o.n * 6.283 + R(-0.25, 0.25) + (o.turn || 0); const l = R(o.l * 0.75, o.l); const lean = R(0.55, 0.95);
    const g = leafShape(l, l * o.w, o.cut); g.rotateX(-Math.PI / 2); const m = put(x + Math.cos(a) * o.pot * 0.35, o.ph + R(0.05, 0.3), z + Math.sin(a) * o.pot * 0.35, 1, -a - Math.PI / 2, lean * 0.5);
    k.add(g, new THREE.Color(o.col).offsetHSL(R(-0.02, 0.02), 0, R(-0.06, 0.05)), m, LEAF);
    k.tube([V(x, o.ph, z), V(x + Math.cos(a) * 0.3, o.ph + 0.3, z + Math.sin(a) * 0.3)], [0.03, 0.025], 0x4a7a3a, LEAF, 5);
  }
}
const yarn = (k, x, y, z, r, colour) => { k.ball(x, y, z, r, colour, CLOTH, 0, [1, 1, 1], 0, 0, 0, 18); for (let i = 0; i < 5; i++) { const a = i * 0.62; const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(a * 1.3, a, 0)); const pts = []; for (let j = 0; j <= 16; j++) { const t = j / 16 * 3.1416; pts.push(V(Math.cos(t) * r * 1.01, Math.sin(t) * r * 1.01, 0).applyQuaternion(q).add(V(x, y, z))); } k.tube(pts, pts.map(() => r * 0.05), new THREE.Color(colour).multiplyScalar(0.8), CLOTH, 4); } };

export function room() {
  const g = new THREE.Group();
  // ---- the floor and the rug ------------------------------------------------------------------------------------------------------------------------------
  { const k = new Kit(); k.add(new THREE.PlaneGeometry(60, 60, 1, 1).rotateX(-Math.PI / 2), 0xfcc490, put(), FLOOR); g.add(k.mesh(0)); }
  { const s = new THREE.Shape(); const w = 2.75; const d = 3.5; const r = 0.42; s.moveTo(-w + r, -d); s.lineTo(w - r, -d); s.quadraticCurveTo(w, -d, w, -d + r); s.lineTo(w, d - r); s.quadraticCurveTo(w, d, w - r, d); s.lineTo(-w + r, d); s.quadraticCurveTo(-w, d, -w, d - r); s.lineTo(-w, -d + r); s.quadraticCurveTo(-w, -d, -w + r, -d);
    const geo = new THREE.ExtrudeGeometry(s, { depth: RUG_Y - 0.03, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.03, bevelSegments: 2, curveSegments: 8 }); geo.rotateX(Math.PI / 2); geo.translate(0, RUG_Y - 0.015, 0);
    const k = new Kit(); k.add(geo, 0xf39aa4, put(0, 0, 0.1), RUG); g.add(k.mesh(0)); }
  // ---- round the edge: an armchair, a shelf of little plants, a big leafy plant, a basket of wool, the bowls -------------------------------------------------
  const k = new Kit();
  // armchair, top left, half out of the picture
  { const x = -3.6; const z = -6.3; const ry = 0.25; const m = (dx, dy, dz) => V(dx, dy, dz).applyAxisAngle(V(0, 1, 0), ry).add(V(x, 0, z));
    const at = (geo, col, dx, dy, dz) => { const p = m(dx, dy, dz); k.add(geo, col, put(p.x, p.y, p.z, 1, ry), CLOTH); };
    at(soft(2.6, 0.9, 2.2, 0.22), 0x3e7d5a, 0, 0.0, 0); at(soft(2.5, 0.35, 1.6, 0.17), 0x4a8d66, 0, 0.9, 0.25); at(soft(2.8, 1.5, 0.55, 0.24), 0x3a7554, 0, 0.0, -0.95); at(soft(0.55, 1.2, 2.2, 0.24), 0x3a7554, -1.35, 0.0, 0); at(soft(0.55, 1.2, 2.2, 0.24), 0x3a7554, 1.35, 0.0, 0);
    for (const dx of [-1.2, 1.2]) for (const dz of [-0.9, 0.9]) { const p = m(dx, 0, dz); k.add(new THREE.CylinderGeometry(0.07, 0.05, 0.25, 8), 0x6a4026, put(p.x, 0.12, p.z), WOOD); }
    // a little cushion with a spot pattern
    const p = m(0.1, 1.3, 0.1); k.add(soft(0.9, 0.3, 0.8, 0.14), 0xf0c454, put(p.x, p.y, p.z, 1, ry + 0.4, 0.15), CLOTH); }
  // low shelf along the top with a box of little plants and a cactus
  { const x = 1.9; const z = -5.9; k.add(soft(3.6, 0.12, 1.0, 0.04), 0xb4683c, put(x, 0.62, z), WOOD); for (const dx of [-1.6, 1.6]) for (const dz of [-0.38, 0.38]) k.add(new THREE.CylinderGeometry(0.06, 0.05, 0.62, 8), 0x8a4a2a, put(x + dx, 0.31, z + dz), WOOD);
    k.add(soft(1.7, 0.42, 0.6, 0.06), 0xc65a36, put(x - 0.6, 0.74, z), POT); k.add(new THREE.PlaneGeometry(1.55, 0.48).rotateX(-Math.PI / 2), 0x5a3a28, put(x - 0.6, 1.13, z), PLAIN);
    for (let i = 0; i < 7; i++) { const px = x - 1.3 + i * 0.23 + R(-0.05, 0.05); const pz = z + R(-0.15, 0.15); const r = R(0.11, 0.18); k.add(new THREE.IcosahedronGeometry(r, 0), i % 3 ? 0x5e9a52 : 0x7ab468, put(px, 1.18, pz, [1, 0.8, 1], R(0, 3)), LEAF); k.add(new THREE.ConeGeometry(r * 0.5, r * 1.6, 5), 0x4e8a46, put(px + 0.04, 1.25, pz, 1, R(0, 3), R(-0.5, 0.5), R(-0.5, 0.5)), LEAF); }
    pot(k, x + 1.0, z + 0.05, 0.22, 0.38, 0xe6d6c0); k.add(new THREE.CapsuleGeometry(0.15, 0.32, 6, 12), 0x5f9e5a, put(x + 1.0, 1.25, z + 0.05), LEAF); k.add(new THREE.CapsuleGeometry(0.07, 0.14, 4, 8), 0x5f9e5a, put(x + 1.2, 1.18, z + 0.05, 1, 0, 0, -0.9), LEAF); k.ball(x + 1.0, 1.62, z + 0.05, 0.06, 0xf06a8a, PLAIN);
    // two books lying flat on the end
    k.add(soft(0.62, 0.1, 0.46, 0.02), 0x4f7cc0, put(x + 1.55, 0.72, z + 0.02, 1, 0.2), PLAIN); k.add(soft(0.56, 0.09, 0.42, 0.02), 0xf0d27a, put(x + 1.55, 0.81, z + 0.02, 1, -0.1), PLAIN); }
  // big leafy plant on the right
  plant(k, 3.75, -2.1, { pot: 0.62, ph: 0.85, potCol: 0xc8613e, n: 7, l: 1.7, w: 0.62, col: 0x4c9a52, cut: true, turn: 0.4 });
  // a fern-like plant on the left
  plant(k, -3.85, 0.4, { pot: 0.45, ph: 0.65, potCol: 0xe8dcc8, n: 12, l: 1.05, w: 0.22, col: 0x5c9e4c, cut: false });
  // a basket of wool, bottom left
  { const x = -2.7; const z = 4.6; k.add(new THREE.CylinderGeometry(0.75, 0.62, 0.55, 26, 1, true), 0xc89a5a, put(x, 0.28, z), WOOD); k.add(new THREE.TorusGeometry(0.75, 0.07, 8, 28).rotateX(Math.PI / 2), 0xb08048, put(x, 0.55, z), WOOD); k.add(new THREE.CircleGeometry(0.66, 24).rotateX(-Math.PI / 2), 0x8a6038, put(x, 0.05, z), WOOD);
    yarn(k, x - 0.25, 0.55, z - 0.15, 0.34, 0x5aa0d8); yarn(k, x + 0.3, 0.52, z + 0.1, 0.3, 0xf0c040); yarn(k, x + 0.05, 0.75, z + 0.4, 0.26, 0xe86a6a);
    // one ball has rolled away, its thread trailing back to the basket
    yarn(k, -1.1, 0.24, 5.6, 0.24, 0xe86a6a); k.tube([V(-1.1, 0.06, 5.6), V(-1.5, 0.02, 5.75), V(-1.9, 0.02, 5.5), V(-2.2, 0.02, 5.2), V(-2.45, 0.4, 5.0)], [0.012, 0.012, 0.012, 0.012, 0.012], 0xd85a5a, INK, 4); }
  // bowls, bottom right: water and dry food
  { for (const [x, z, col, fill] of [[2.3, 4.9, 0x4f86c6, 0x9ad4f0], [3.2, 5.4, 0xf2e2c8, 0xb0703a]]) { const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector2(0.28 + 0.14 * Math.sin(t * 1.6) + (i > 6 ? 0.02 : 0), t * 0.26)); } k.add(new THREE.LatheGeometry(pts, 24), col, put(x, 0, z), POT); k.add(new THREE.CircleGeometry(0.36, 22).rotateX(-Math.PI / 2), fill, put(x, 0.2, z), PLAIN); if (fill === 0xb0703a) for (let i = 0; i < 9; i++) k.ball(x + R(-0.2, 0.2), 0.22, z + R(-0.2, 0.2), 0.05, 0x9a5a2a, PLAIN, 0, [1, 0.6, 1]); } }
  // a toy fish on a stick, dropped on the floor
  { k.tube([V(2.6, 0.03, 3.9), V(1.2, 0.03, 4.6)], [0.03, 0.03], 0xd8b07a, WOOD, 6); k.ball(0.95, 0.07, 4.72, 0.2, 0x7ac0e8, CLOTH, 0, [1.4, 0.45, 0.8], -0.45); k.add(new THREE.ConeGeometry(0.16, 0.24, 3).rotateZ(Math.PI / 2), 0x7ac0e8, put(0.62, 0.07, 4.88, [1, 0.45, 1], -0.45), CLOTH); }
  // further out, seen only when the screen lies wide: a round cat bed nobody wants today, a cardboard box, a scratching post, a floor cushion
  { const x = -6.4; const z = -1.3; k.add(new THREE.TorusGeometry(0.95, 0.38, 14, 32).rotateX(Math.PI / 2), 0x7d9ec4, put(x, 0.32, z, [1, 0.85, 1]), CLOTH); k.add(new THREE.CylinderGeometry(0.98, 1.0, 0.22, 32), 0xf2e6d2, put(x, 0.11, z), CLOTH); k.ball(x + 0.25, 0.3, z + 0.2, 0.16, 0xf0c040, CLOTH); }
  { const x = -9.8; const z = -2.0; const ry = -0.3; const C = 0xcf9a5e; const at = (w, h, d, dx, dy, dz, rx = 0, rz = 0) => { const p = V(dx, dy, dz).applyAxisAngle(V(0, 1, 0), ry).add(V(x, 0, z)); k.add(new THREE.BoxGeometry(w, h, d), C, put(p.x, p.y, p.z, 1, ry, rx, rz), WOOD); };
    at(2.0, 0.05, 1.5, 0, 0.03, 0); at(2.0, 0.9, 0.05, 0, 0.45, -0.75); at(2.0, 0.9, 0.05, 0, 0.45, 0.75); at(0.05, 0.9, 1.5, -1.0, 0.45, 0); at(0.05, 0.9, 1.5, 1.0, 0.45, 0);
    at(2.0, 0.04, 0.7, 0, 0.98, -1.05, -0.5); at(2.0, 0.04, 0.7, 0, 0.98, 1.05, 0.5); at(0.7, 0.04, 1.5, -1.3, 0.95, 0, 0, 0.6); }
  { const x = 5.7; const z = -3.0; k.add(new THREE.CylinderGeometry(1.1, 1.1, 0.12, 6), 0xd8c0a0, put(x, 0.06, z), CLOTH); k.add(new THREE.CylinderGeometry(0.3, 0.3, 2.2, 18), 0xd2b07a, put(x, 1.2, z), WOOD); k.add(new THREE.CylinderGeometry(0.95, 0.95, 0.14, 6), 0xd8c0a0, put(x, 2.35, z, 1, 0.3), CLOTH);
    k.tube([V(x + 0.6, 2.4, z), V(x + 0.75, 1.6, z + 0.1)], [0.015, 0.015], 0xe86a6a, INK, 4); k.ball(x + 0.75, 1.5, z + 0.1, 0.12, 0xe86a6a, CLOTH); }
  { const x = 6.0; const z = 2.4; k.add(soft(2.0, 0.34, 2.0, 0.16), 0xf0b848, put(x, 0, z, 1, 0.5), CLOTH); k.ball(x, 0.34, z, 0.07, 0xc88a28, CLOTH, 0, [1, 0.4, 1]); }
  g.add(k.mesh(0.012));
  return g;
}

/** Soft dark under things, so they sit on the floor. */
export function blobs(list) {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vU; uniform float uPass; void main() { if (uPass > .5) discard; float d = length(vU - .5) * 2.; gl_FragColor = vec4(.42, .16, .08, smoothstep(1., .2, d) * .32); }' });
  const g = new THREE.Group(); for (const [x, z, w, d, y = 0.006] of list) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), mat); m.position.set(x, y, z); m.renderOrder = 1; g.add(m); } return g;
}
