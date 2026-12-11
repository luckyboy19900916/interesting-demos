// Where the river goes: rocks that fade out underneath, the stone gate, lanterns, grass, a mushroom house, the stars.
import * as THREE from 'three';
import { U, DOTS, NOISE, Dabs, rnd, rgb, mix, solid, ball, turned, paint } from './kit.js';

const PLUM = [rgb(0x1a1226), rgb(0x3b2a4a), rgb(0x654a75), rgb(0x8f6d9c)]; const shade = (k) => { const x = Math.max(0, Math.min(2.99, k * 3)); const i = Math.floor(x); return mix(PLUM[i], PLUM[i + 1], x - i); };
const KEY = new THREE.Vector3(-0.55, 0.75, 0.5).normalize();
// light that reaches a dab: one key, and whatever lamps stand near
function lit(p, n, lamps, dim = 1) { let c = shade((0.10 + Math.max(0, n.dot(KEY)) * 0.72 + rnd(-0.07, 0.07)) * dim); for (const l of lamps) { const dx = l[0] - p.x, dy = l[1] - p.y, dz = l[2] - p.z; const d2 = dx * dx + dy * dy + dz * dz; const f = Math.max(0.15, (dx * n.x + dy * n.y + dz * n.z) / Math.sqrt(d2 + 1e-4)) * l[4] / (0.55 + d2); c = c.map((v, i) => v + l[3][i] * f); } return c.map((v) => Math.min(0.92, v)); }
const CYAN = [0.10, 0.75, 0.85]; const GOLD = [1.0, 0.62, 0.25]; const SEA = [0.06, 0.50, 0.46];

export function rock(dabs, x, y, z, rx, rz, deep, lamps = [], n = 900) {
  const p = new THREE.Vector3(); const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const a = rnd(6.283); const top = i < n * 0.42; const k = Math.sqrt(rnd()); const bump = 0.82 + 0.16 * Math.sin(a * 3 + x) + 0.1 * Math.sin(a * 7 + z);
    if (top) { const r = k * bump; p.set(x + Math.cos(a) * rx * r, y + (1 - r * r) * 0.28 + rnd(-0.04, 0.04), z + Math.sin(a) * rz * r); v.set(Math.cos(a) * r * 0.5, 1, Math.sin(a) * r * 0.5).normalize(); dabs.add(p.x, p.y, p.z, rnd(0.16, 0.34), rnd(0.08, 0.15), lit(p, v, lamps), { a: 1 }); }
    else { const h = Math.pow(rnd(), 1.3); const r = bump * (1 - h * h * 0.75); p.set(x + Math.cos(a) * rx * r, y - h * deep, z + Math.sin(a) * rz * r); v.set(Math.cos(a), 0.15 - h * 0.4, Math.sin(a)).normalize(); dabs.add(p.x, p.y, p.z, rnd(0.10, 0.2), rnd(0.2, 0.42), lit(p, v, lamps, 0.95 - h * 0.6), { a: 0.98 - Math.pow(h, 0.7) * 0.86 }); } }
}
export function grass(dabs, x, y, z, n, cols, { spread = 0.5, tall = 0.5, glow = 1 } = {}) { for (let i = 0; i < n; i++) { const h = rnd(0.5, 1) * tall; const c = cols[Math.floor(rnd(cols.length))]; const dx = rnd(-1, 1) * spread; dabs.add(x + dx, y + h * 0.55, z + rnd(-0.5, 0.5) * spread, rnd(0.035, 0.06), h * 0.5, c, { turn: -dx * 0.5 + rnd(-0.15, 0.15), sway: 0.05 * tall, glow, a: 1 }); } }
export function lantern(x, y, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); const box = (w, h, d, col, o, py, px = 0, pz = 0) => g.add(solid(new THREE.BoxGeometry(w, h, d), col, o, px, py, pz));
  box(0.46, 0.08, 0.46, 0x5a4030, {}, 0.04); box(0.36, 0.42, 0.36, 0xffd070, { glow: 0.35, flat: 1 }, 0.28); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.06, 0.4, 0.06, 0x6a4a30, {}, 0.27, a * 0.19, b * 0.19); g.add(solid(new THREE.ConeGeometry(0.34, 0.2, 4).rotateY(Math.PI / 4), 0x8a6038, {}, 0, 0.58, 0)); g.add(solid(ball(0.06, 8), 0xc08a48, {}, 0, 0.68, 0)); return g;
}
function mushroom(s, cap, house) {
  const g = new THREE.Group(); g.scale.setScalar(s); g.add(solid(turned(house ? [[0, 0], [0.50, 0], [0.54, 0.15], [0.48, 0.6], [0.40, 1.15]] : [[0.0, 0], [0.40, 0], [0.42, 0.1], [0.34, 0.45], [0.30, 0.8]]), house ? 0xb48ea6 : 0x8fd0c8, house ? {} : { glow: 0.1 })); g.add(solid(turned([[0.01, 0.74], [0.45, 0.66], [0.80, 0.70], [0.86, 0.80], [0.74, 1.06], [0.48, 1.32], [0.2, 1.45], [0, 1.48]], 28), cap, house ? {} : { glow: 0.1 }, 0, house ? 0.34 : 0, 0));
  if (house) { for (const [a, e, r] of [[0.1, 0.35, 0.15], [-0.75, 0.55, 0.11], [0.85, 0.6, 0.10], [0.35, 1.0, 0.09], [-0.35, 0.95, 0.08], [1.5, 0.3, 0.12], [-1.4, 0.35, 0.12]]) g.add(solid(ball(r, 10), 0xfff0d8, {}, Math.sin(a) * Math.cos(e) * 0.80, 1.12 + Math.sin(e) * 0.62, Math.cos(a) * Math.cos(e) * 0.80)); g.add(solid(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 14).rotateX(Math.PI / 2), 0x6a4a30, {}, -0.16, 0.34, 0.49), solid(new THREE.BoxGeometry(0.32, 0.36, 0.08), 0x6a4a30, {}, -0.16, 0.17, 0.50)); g.add(solid(new THREE.SphereGeometry(0.15, 12, 8), 0xffd070, { glow: 0.35, flat: 1 }, 0.24, 0.40, 0.42)); }
  return g;
}

export const GATE = { x: 0.1, y: 1.2, z: -10.2 };
function gate(dabs, lamps) {
  const { x, y, z } = GATE; const R = 1.95; const leg = 2.3; const p = new THREE.Vector3(); const n = new THREE.Vector3(); const L = Math.PI * R + leg * 2;
  for (let i = 0; i < 2600; i++) { const s = rnd(L); const a = rnd(6.283); const th = 0.44 + 0.1 * Math.sin(s * 5.1) + 0.06 * Math.sin(s * 11.3); let cx, cy, nx, ny; if (s < leg) { cx = -R; cy = s; nx = -1; ny = 0; } else if (s > L - leg) { cx = R; cy = L - s; nx = 1; ny = 0; } else { const b = Math.PI - (s - leg) / R; cx = Math.cos(b) * R; cy = leg + Math.sin(b) * R * 1.08; nx = Math.cos(b); ny = Math.sin(b); }
    n.set(nx * Math.cos(a), ny * Math.cos(a), Math.sin(a)).normalize(); p.set(x + cx + n.x * th, y + cy + n.y * th, z + n.z * th * 0.9); const c = lit(p, n, lamps, 0.55 + 0.5 * Math.min(1, cy / (leg + R))); const inner = Math.max(0, -Math.cos(a)); dabs.add(p.x, p.y, p.z, rnd(0.10, 0.2), rnd(0.09, 0.16), mix(c, [0.16, 0.62, 0.74], inner * 0.35), { a: 0.72 + 0.28 * Math.min(1, cy / 3.6) - (cy < 0.4 ? 0.2 : 0) + rnd(-0.1, 0.1) }); }
  for (let i = 0; i < 130; i++) { const b = rnd(0.35, Math.PI - 0.35); const r = R * 1.08 + rnd(0.38, 0.72); p.set(x + Math.cos(b) * r * 0.97, y + leg + Math.sin(b) * r, z + rnd(-0.3, 0.4)); n.set(Math.cos(b) * 0.3, 0.8, 0.5).normalize(); dabs.add(p.x, p.y, p.z, rnd(0.1, 0.22), rnd(0.07, 0.13), lit(p, n, lamps, rnd(0.8, 1.3)), { a: 1 }); }
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.3), new THREE.ShaderMaterial({ side: THREE.DoubleSide, blending: THREE.NoBlending, uniforms: U, vertexShader: 'varying vec2 vU; void main() { vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 vU; uniform float uTime; ${DOTS} ${NOISE}
void main() { float t = uTime; vec2 p = vU; float a = atan(p.y, p.x); float wob = (noise(vec2(a * 2. + 9., t * .4)) - .5) * .07 + sin(a * 5. + t * .7) * .012; float r = length(p) + wob; vec3 c = vec3(0.); float k = 0.;
  float sw = a * 1. + r * 5.5 + t * .9; vec2 d = vec2(cos(sw), sin(sw)); float n1 = noise(d * 1.6 + vec2(r * 4.5 - t * .5, 3.)); float n2 = noise(vec2(sw * 3.1 - t, r * 9.)) ; float in_ = 1. - smoothstep(.66, .80, r); 
  c = mix(vec3(.10, .08, .30), vec3(.20, .24, .62), smoothstep(.3, .6, n1)); c = mix(c, vec3(.10, .66, .72), smoothstep(.50, .62, n1)); c = mix(c, vec3(.42, .84, .86), smoothstep(.66, .74, n1)); if (n2 > .80) c = vec3(.62, .52, .95); c = mix(c, vec3(.95, 1.05, 1.), smoothstep(.26, .04, r)); k = in_ * (.60 + .4 * smoothstep(.35, .6, n1)) + smoothstep(.4, .0, r);
  float w = fwidth(r); float ring = abs(r - .84); if (ring < w * 1.3) { float h = noise(vec2(a * 3. + t * .5, 2.)); c = h < .42 ? vec3(1.1, .62, .34) : h < .66 ? vec3(1.25, 1.0, .58) : vec3(.95, .46, .52); k = 1.; } if (abs(r - .93) < w * .6 && noise(vec2(a * 4. - t * .3, 8.)) > .5) { c = vec3(.50, .34, .60); k = 1.; }
  if (k < dots(gl_FragCoord.xy)) discard; gl_FragColor = vec4(c, 0.); }` })); disc.position.set(x, y + 2.15, z); return disc;
}

export function place() {
  const g = new THREE.Group(); const dabs = new Dabs(); const teal = [rgb(0x0f4a52), rgb(0x1a7a78), rgb(0x2fae9c), rgb(0x1d5a78)]; const fall = [rgb(0xa8743c), rgb(0x7a4a34), rgb(0xd09a50), rgb(0x8c4048), rgb(0x566038)];
  const { x, y, z } = GATE; const far = [[x, y + 2.1, z + 0.4, CYAN, 1.5], [x - 2.5, y + 0.6, z + 1.6, GOLD, 0.35], [x + 2.5, y + 0.5, z + 1.4, GOLD, 0.35], [0.3, 0.6, -8, SEA, 0.8]];
  rock(dabs, x, y - 0.1, z + 0.3, 3.0, 1.6, 2.4, far, 1500); g.add(gate(dabs, far)); g.add(lantern(x - 2.45, y + 0.02, z + 1.2, 0.95), lantern(x + 2.45, y + 0.02, z + 1.1, 0.95)); grass(dabs, x - 1.75, y, z + 1.5, 16, teal, { tall: 0.8, spread: 0.45 }); grass(dabs, x + 1.75, y, z + 1.5, 14, teal, { tall: 0.7, spread: 0.4 }); grass(dabs, x + 2.9, y - 0.1, z + 0.8, 10, teal, { tall: 0.9, spread: 0.3 });
  // the mushroom house, half way
  const hx = 2.55, hz = -0.9, hy = 0.55; const warm = [[hx + 0.35, hy + 0.5, hz + 1.1, GOLD, 0.5], [0.6, 0.2, hz + 0.6, SEA, 0.7]]; rock(dabs, hx, hy, hz, 1.45, 1.1, 2.2, warm, 1000); const home = mushroom(0.98, 0xc8566a, true); home.position.set(hx + 0.1, hy + 0.18, hz - 0.1); home.rotation.y = -0.25; g.add(home); for (const [a, b, s, r] of [[-0.85, 0.55, 0.36, 0.2], [-0.6, 0.85, 0.24, -0.2], [1.0, 0.55, 0.30, 0.1]]) { const m = mushroom(s, 0x3fb8a8, false); m.position.set(hx + a, hy + 0.12, hz + b); m.rotation.z = r; g.add(m); } g.add(lantern(hx + 0.52, hy + 0.1, hz + 0.85, 0.62)); grass(dabs, hx - 1.15, hy, hz + 0.3, 12, teal, { tall: 0.55, spread: 0.3 }); grass(dabs, hx + 0.9, hy, hz + 0.9, 8, teal, { tall: 0.4, spread: 0.25 });
  // the rock with the autumn grass, close to us
  const ax = -2.35, az = 4.9, ay = 0.35; const lamp = [[ax + 0.35, ay + 0.6, az + 0.5, GOLD, 0.42], [0, 0.1, az - 0.2, SEA, 0.8]]; rock(dabs, ax, ay, az, 1.35, 1.0, 2.6, lamp, 1100); g.add(lantern(ax + 0.3, ay + 0.24, az + 0.15, 0.85)); for (let i = 0; i < 5; i++) grass(dabs, ax - 1.0 + i * 0.45, ay - 0.05, az + 0.55 + Math.sin(i * 2) * 0.2, 9, fall, { tall: 0.5 + rnd(0.35), spread: 0.3 }); for (let i = 0; i < 46; i++) { const dx = rnd(-1, 1); dabs.add(ax + dx, ay - 0.25 - rnd(0.6), az + 0.95 - dx * dx * 0.4, rnd(0.03, 0.06), rnd(0.2, 0.42), fall[Math.floor(rnd(fall.length))], { a: rnd(0.5, 0.95) }); }
  // a small one on the left
  rock(dabs, -3.0, 0.85, -4.6, 0.9, 0.7, 1.8, [[-1.4, 0.7, -4.2, SEA, 0.7]], 600); grass(dabs, -3.0, 1.05, -4.4, 18, teal, { tall: 1.0, spread: 0.45 });
  g.add(dabs.mesh());
  // stars, some of which twinkle as little crosses
  const n = 170; const pos = []; const more = []; for (let i = 0; i < n; i++) { pos.push(rnd(-1, 1), rnd(-1, 1), 0.9995); more.push(rnd(), rnd(6.28), i < 14 ? 5 : 1); } const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute('aM', new THREE.Float32BufferAttribute(more, 3));
  const stars = new THREE.Points(sg, new THREE.ShaderMaterial({ blending: THREE.NoBlending, depthWrite: false, uniforms: U, vertexShader: `attribute vec3 aM; uniform float uTime; varying vec3 vC; varying float vK; void main() { float tw = .5 + .5 * sin(uTime * (.6 + aM.x) + aM.y); gl_Position = vec4(position, 1.); gl_PointSize = aM.z; vK = aM.z > 2. ? (tw > .55 ? 2. : 1.) : 0.; vC = mix(vec3(.12, .12, .28), aM.x < .5 ? vec3(.40, .46, .80) : aM.x < .8 ? vec3(.70, .56, .80) : vec3(1., .92, .72), vK > 0. ? 1. : tw * tw * aM.x); if (vK == 0. && position.y < -.2 && aM.x < .5) gl_PointSize = 0.; }`, fragmentShader: `varying vec3 vC; varying float vK; void main() { if (vK > 0.) { vec2 q = abs(floor(gl_PointCoord * 5.) - 2.); float d = q.x + q.y; if (min(q.x, q.y) > .5 || d > vK + .5) discard; gl_FragColor = vec4(vC * (d < .5 ? 1.1 : d < 1.5 ? .75 : .4), 0.); } else gl_FragColor = vec4(vC, 0.); }` })); stars.frustumCulled = false; stars.renderOrder = -5; g.add(stars);
  return g;
}
