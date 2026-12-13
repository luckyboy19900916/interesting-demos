// The island: three terraces of grass on a rock that goes down into the clouds, a pond that spills over the edge, paths of flat stones, steps, and trees.
import * as THREE from 'three';
import { Kit, V, R, rnd, pick, put, U, LIGHT, NOISE, PLAIN, GRASS, ROCK, WOOD, LEAF, STONE } from './kit.js';

const n2 = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
function smooth(x, z) { const i = Math.floor(x); const j = Math.floor(z); const f = x - i; const g = z - j; const u = f * f * (3 - 2 * f); const v = g * g * (3 - 2 * g); return (n2(i, j) * (1 - u) + n2(i + 1, j) * u) * (1 - v) + (n2(i, j + 1) * (1 - u) + n2(i + 1, j + 1) * u) * v; }
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How far the island reaches, at angle `a` round from +x towards +z. */
export const edge = (a) => 4.3 + 0.34 * Math.sin(3 * a + 1.2) + 0.22 * Math.sin(5 * a + 0.4) + 0.12 * Math.sin(9 * a + 2.0);
export const zA = (x) => 2.0 - 0.4 * Math.sin(0.8 * x + 1) + 1.6 * ss(1.4, 2.8, x); export const zB = (x) => -0.9 + 0.5 * Math.sin(0.7 * x);
export const POND = { x: 2.95, z: 2.0, r: 1.3, y: 0.74 };
export const LOW = 0.3; export const MID = 0.9; export const TOP = 1.75;
/** The ground: three flat levels, with steep banks between them, and the pond let into the middle one. */
export function h(x, z) { const t1 = ss(-0.07, 0.07, zA(x) - z); const t2 = ss(-0.07, 0.07, zB(x) - z); let y = LOW + (MID - LOW) * t1 + (TOP - MID) * t2 + (smooth(x * 1.3, z * 1.3) - 0.5) * 0.08; const d = Math.hypot((x - POND.x) / POND.r, (z - POND.z) / (POND.r * 0.8)); y -= 0.36 * ss(1.05, 0.75, d) * (1 - t2); return y; }
/** Paths, as lines of points on the ground. */
export const PATHS = [[V(-1.2, 0, 3.7), V(-0.75, 0, 2.6), V(-0.5, 0, 1.9), V(-0.25, 0, 1.0), V(-0.2, 0, 0.0), V(-0.35, 0, -0.9), V(-0.55, 0, -1.7), V(-0.7, 0, -2.25)], [V(-0.25, 0, 1.0), V(0.4, 0, 1.05), V(1.15, 0, 1.15)]];
function toPath(x, z) { let best = 9; for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) { const a = p[i]; const b = p[i + 1]; const dx = b.x - a.x; const dz = b.z - a.z; const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz))); best = Math.min(best, Math.hypot(x - a.x - dx * t, z - a.z - dz * t)); } return best; }
export const ground = (x, z) => V(x, h(x, z), z);

const SKIN = /* glsl */`
  vec3 grass(vec3 b, vec3 N, vec3 P, float path) {
    float n = fbm(P * 1.7); float m = vn(P * 8.); vec3 g = b * (.80 + .34 * n + .12 * m); g = mix(g, g * vec3(1.15, 1.10, .74), smoothstep(.62, .8, vn(P * .6 + 4.)) * .45);
    // steep banks: stone walls with moss on them
    float steep = smoothstep(.72, .45, N.y); vec2 bq = vec2((P.x + P.z) * 3.2, P.y * 6.); vec2 bi = floor(bq + vec2(floor(bq.y) * .5, 0.)); vec2 bf = fract(bq + vec2(floor(bq.y) * .5, 0.)); float joint = smoothstep(.0, .12, min(min(bf.x, 1. - bf.x), min(bf.y, 1. - bf.y))); vec3 wall = vec3(.40, .40, .37) * (.75 + .4 * h2(bi)) * (.45 + .55 * joint); float moss = smoothstep(.42, .62, fbm(P * vec3(2.6, 4., 2.6) + 1.) + (P.y - floor(P.y * 1.2) / 1.2) * .0); wall = mix(wall, vec3(.24, .36, .18) * (.8 + .4 * vn(P * 12.)), moss * .85); g = mix(g, wall, steep);
    // flat stones laid along the paths
    vec2 q = P.xz * 3.1; vec2 i = floor(q + vec2(0., floor(q.x) * .5)); vec2 f = fract(q + vec2(0., floor(q.x) * .5)); float gap = smoothstep(.06, .13, min(min(f.x, 1. - f.x), min(f.y, 1. - f.y))); vec3 st = vec3(.56, .56, .53) * (.80 + .3 * h2(i)) * (.55 + .45 * gap); float on = smoothstep(.15, .7, path + (vn(P * 4.) - .5) * .5) * (1. - steep); g = mix(g, st, on);
    return lit(g, normalize(N + vec3(m - .5, 0., vn(P * 8. + 3.) - .5) * .4 * (1. - on)), P, .35); }`;
const ground_ = new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'attribute vec3 color; attribute float aPath; varying vec3 vP, vN, vC; varying float vK; void main() { vC = color; vK = aPath; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `varying vec3 vP, vN, vC; varying float vK; ${LIGHT} ${SKIN} void main() { if (uPass > .5) { gl_FragColor = vec4(1.); return; } vec3 c = grass(vC, normalize(vN), vP, vK); gl_FragColor = vec4(air(c, vP, cameraPosition), 1.); }` });

/** The top of the island, laid out in rings so that its border is exactly the edge. */
function top() {
  const RINGS = 96; const SEG = 300; const pos = []; const col = []; const path = []; const idx = [];
  for (let i = 0; i <= RINGS; i++) for (let j = 0; j < SEG; j++) { const a = j / SEG * Math.PI * 2; const r = edge(a) * Math.pow(i / RINGS, 0.8); const x = Math.cos(a) * r; const z = Math.sin(a) * r; const y = h(x, z) - (i === RINGS ? 0.04 : 0); pos.push(x, y, z); const g = 0.85 + 0.3 * smooth(x * 0.8 + 3, z * 0.8); col.push(0.245 * g, 0.355 * g, 0.225 * g); path.push(Math.max(0, 1 - toPath(x, z) / 0.30)); }
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < SEG; j++) { const a = i * SEG + j; const b = i * SEG + (j + 1) % SEG; idx.push(a, b, a + SEG, b, b + SEG, a + SEG); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aPath', new THREE.Float32BufferAttribute(path, 1)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, ground_); m.frustumCulled = false; return m;
}
/** The rock under it, narrowing as it goes down into the cloud. */
function rock(k) {
  const SEG = 220; const DOWN = 22; const pos = []; const nor = []; const col = []; const idx = [];
  for (let i = 0; i <= DOWN; i++) { const f = i / DOWN; for (let j = 0; j <= SEG; j++) { const a = j / SEG * Math.PI * 2; const e = edge(a); const x0 = Math.cos(a) * e; const z0 = Math.sin(a) * e; const y0 = h(x0, z0) - 0.04; const jag = (smooth(a * 9, f * 6) - 0.5) * 0.5 * f + (smooth(a * 23, f * 14) - 0.5) * 0.18; const r = e * (1 - 0.82 * Math.pow(f, 1.7)) + jag + (f < 0.08 ? 0.05 : 0); const y = f === 0 ? y0 : y0 - f * (6.2 + 1.4 * smooth(a * 4, 2)) - 0.1; pos.push(Math.cos(a) * r, y, Math.sin(a) * r); nor.push(Math.cos(a), -0.25 * f, Math.sin(a)); const g = 0.85 + 0.25 * smooth(a * 7, f * 4); col.push(0.46 * g, 0.45 * g, 0.42 * g); } }
  for (let i = 0; i < DOWN; i++) for (let j = 0; j < SEG; j++) { const a = i * (SEG + 1) + j; idx.push(a, a + 1, a + SEG + 1, a + 1, a + SEG + 2, a + SEG + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const N = g.attributes.normal.array; k.raw(pos, Array.from(N), col, idx, ROCK);
}
/** Stone steps up a bank, from `a` to `b` (points on the ground either side of it). */
function steps(k, a, b, n, w = 0.62) { const dir = Math.atan2(b.x - a.x, b.z - a.z); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; const x = a.x + (b.x - a.x) * t; const z = a.z + (b.z - a.z) * t; const y0 = a.y + (b.y - a.y) * (i / n); const y1 = a.y + (b.y - a.y) * ((i + 1) / n); k.add(new THREE.BoxGeometry(w, Math.max(0.05, y1 - Math.min(y0, y1) + 0.12), Math.hypot(b.x - a.x, b.z - a.z) / n + 0.04), 0x8e8c84, put(x, (y1 + Math.min(y0, y1) - 0.12) / 2 + 0.02, z, 1, dir), STONE); } }
/** A tree with a cloud of blossom, or of leaves. */
export function tree(k, x, z, { s = 1, pink = true, lean = 0 } = {}) {
  const y = h(x, z); const top = V(x + lean * s, y + 1.9 * s, z - 0.1 * s); const trunk = [V(x, y - 0.1, z), V(x + lean * 0.3 * s, y + 0.7 * s, z), V(x + lean * 0.7 * s, y + 1.35 * s, z - 0.05 * s), top];
  k.tube(trunk, [0.16 * s, 0.11 * s, 0.085 * s, 0.06 * s], 0x4a3a32, WOOD, 7);
  const arms = []; for (let i = 0; i < 4; i++) { const a = i * 1.7 + R(-0.4, 0.4); const p = V(top.x + Math.cos(a) * 0.75 * s, top.y + R(0.0, 0.45) * s, top.z + Math.sin(a) * 0.65 * s); k.tube([trunk[2].clone().lerp(top, 0.4), p], [0.05 * s, 0.025 * s], 0x4a3a32, WOOD, 5); arms.push(p); }
  const COL = pink ? [0xe2c0c4, 0xd4aab4, 0xeed2d2, 0xbc98a4, 0xd8c0c2] : [0x4a6640, 0x3c5836, 0x587246, 0x334c2e];
  // clumps of small puffs, darker inside and underneath
  for (let i = 0; i < 46; i++) { const c = arms[i % 4]; const a = R(0, 6.28); const f = Math.sqrt(rnd()); const r = f * 0.75 * s; const p = V(c.x + Math.cos(a) * r, c.y + R(-0.2, 0.35) * s - f * 0.12 * s, c.z + Math.sin(a) * r * 0.85); const col = new THREE.Color(pick(COL)).multiplyScalar(0.72 + 0.34 * f + (p.y - c.y) * 0.25 / s); k.add(new THREE.IcosahedronGeometry(R(0.22, 0.40) * s, 1), col, put(p.x, p.y, p.z, [1, 0.8, 1], R(0, 6)), LEAF); }
}
/** A low round bush. */
export function bush(k, x, z, s = 1, col = 0x46643a) { const y = h(x, z); for (let i = 0; i < 4; i++) k.add(new THREE.IcosahedronGeometry(R(0.18, 0.28) * s, 1), new THREE.Color(col).multiplyScalar(R(0.85, 1.15)), put(x + R(-0.25, 0.25) * s, y + R(0.08, 0.2) * s, z + R(-0.2, 0.2) * s, [1, 0.8, 1]), LEAF); }

export function island() {
  const g = new THREE.Group(); g.add(top()); const k = new Kit(); rock(k);
  // steps where the path climbs the banks
  steps(k, ground(-0.8, 2.55), ground(-0.55, 1.75), 4); steps(k, ground(-0.25, -0.55), ground(-0.45, -1.45), 7);
  // grass, and small white flowers in it
  for (let i = 0; i < 2600; i++) { const a = R(0, 6.28); const r = Math.sqrt(rnd()) * edge(a) * 0.97; const x = Math.cos(a) * r; const z = Math.sin(a) * r; if (toPath(x, z) < 0.26 || Math.hypot((x - POND.x) / POND.r, (z - POND.z) / (POND.r * 0.8)) < 1.0) continue; const y = h(x, z); const l = R(0.10, 0.24); const t = R(0, 6.28); const c = new THREE.Color(pick([0x4e6e3e, 0x5e7c44, 0x445e36, 0x6a8448])).multiplyScalar(R(0.85, 1.1)); const p = [x, y - 0.01, z, x + Math.cos(t) * 0.035, y - 0.01, z + Math.sin(t) * 0.035, x + Math.cos(t) * 0.02 + R(-0.05, 0.05), y + l, z + Math.sin(t) * 0.02 + R(-0.05, 0.05)]; k.raw(p, [0, 1, 0, 0, 1, 0, 0, 1, 0], [c.r, c.g, c.b, c.r, c.g, c.b, c.r * 1.2, c.g * 1.2, c.b * 1.1], [0, 1, 2], PLAIN); }
  for (let i = 0; i < 260; i++) { const a = R(0, 6.28); const r = Math.sqrt(rnd()) * edge(a) * 0.95; const x = Math.cos(a) * r; const z = Math.sin(a) * r; if (toPath(x, z) < 0.4 || Math.hypot((x - POND.x) / POND.r, (z - POND.z) / (POND.r * 0.8)) < 1.05) continue; k.add(new THREE.IcosahedronGeometry(0.035, 0), pick([0xf4f0e6, 0xfaf6ee, 0xf0e0e4]), put(x, h(x, z) + 0.07, z), PLAIN); }
  // trees: blossom at the back and down the left, green behind
  tree(k, -2.9, -1.9, { s: 1.15 }); tree(k, 0.9, -3.3, { s: 1.0, lean: 0.3 }); tree(k, -3.0, 2.0, { s: 0.95, lean: -0.2 }); tree(k, 3.3, -0.4, { s: 0.9, lean: 0.2 });
  tree(k, -1.7, -3.5, { s: 1.25, pink: false }); tree(k, 2.4, -2.6, { s: 1.0, pink: false, lean: -0.2 }); tree(k, -3.8, 0.2, { s: 0.85, pink: false });
  for (const [x, z, s] of [[-2.2, 0.9, 1], [-1.4, 3.4, 0.8], [0.6, 3.6, 0.9], [1.6, -0.6, 1], [-2.6, -0.8, 0.9], [3.6, 1.0, 0.7], [0.2, -2.6, 0.8], [-3.6, -1.2, 0.8], [1.2, 3.0, 0.7]]) bush(k, x, z, s);
  for (const [x, z, s] of [[-2.0, 1.4, 1], [-1.2, 0.6, 0.7], [0.9, 0.2, 0.8], [-2.4, -0.3, 0.9], [1.4, 2.6, 0.6], [-0.2, -2.9, 0.7], [-3.4, 1.2, 0.8], [2.0, 0.6, 0.7]]) { const y = h(x, z); for (let i = 0; i < 3; i++) k.add(new THREE.IcosahedronGeometry(R(0.08, 0.16) * s, 0), pick([0x8a8880, 0x7a7a72, 0x96948a]), put(x + R(-0.15, 0.15) * s, y + 0.03, z + R(-0.12, 0.12) * s, [1.2, 0.7, 1], R(0, 6)), STONE); }
  { const x = -0.95; const z = 0.9; const y = h(x, z); k.add(new THREE.CylinderGeometry(0.2, 0.17, 0.2, 10), 0x8e8c86, put(x, y + 0.1, z), STONE); k.add(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 10), 0x4a8a88, put(x, y + 0.2, z), PLAIN); k.tube([V(x - 0.35, y + 0.42, z - 0.1), V(x - 0.1, y + 0.32, z - 0.03), V(x + 0.05, y + 0.26, z)], [0.02, 0.02, 0.02], 0x8a7a50, WOOD, 5); }
  for (let i = 0; i < 14; i++) { const a = R(0, 6.28); const r = Math.sqrt(rnd()) * edge(a) * 0.9; const x = Math.cos(a) * r; const z = Math.sin(a) * r; if (toPath(x, z) < 0.4) continue; const y = h(x, z); const c = pick([0xf0d070, 0xe8a0b0, 0xc0a0e0]); for (let j = 0; j < 6; j++) k.add(new THREE.IcosahedronGeometry(0.035, 0), c, put(x + R(-0.15, 0.15), y + 0.08, z + R(-0.15, 0.15)), PLAIN); }
  for (let i = 0; i < 70; i++) { const x = R(-4.2, 4.2); const z = (i % 2 ? zA(x) : zB(x)) + R(-0.12, 0.05); const a = Math.atan2(z, x); if (Math.hypot(x, z) > edge(a) - 0.3 || toPath(x, z) < 0.45 || (i % 2 && x > 1.3)) continue; bush(k, x, z, R(0.5, 0.8), pick([0x46643a, 0x52703e, 0x3c5832])); }
  g.add(k.mesh()); return g;
}
/** The pond, and the water that goes over the edge of the world. */
export function water() {
  const g = new THREE.Group(); const mat = new THREE.ShaderMaterial({ transparent: false, uniforms: U, vertexShader: 'varying vec3 vP; varying vec2 vU; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP; varying vec2 vU; uniform float uFall; ${LIGHT} void main() { if (uPass > .5) { gl_FragColor = vec4(1.); return; } vec3 E = normalize(cameraPosition - vP); vec3 c;
      if (uFall < .5) { float n = fbm(vec3(vP.xz * 2.2 + uTime * .12, uTime * .2)); float r = vn(vec3(vP.xz * 9. - uTime * .3, uTime)); vec3 deep = vec3(.16, .40, .42), shallow = vec3(.36, .66, .62); c = mix(deep, shallow, n) * (shade(vP) * .45 + .55); c += vec3(.75, .85, .88) * smoothstep(.72, .9, r) * .35; c = mix(c, vec3(.70, .80, .84), pow(1. - max(0., E.y), 3.) * .5); }
      else { float x = vU.x * 46.; float s = vn(vec3(x, vU.y * 3. - uTime * 2.2, 1.)) * .6 + vn(vec3(x * 2.3, vU.y * 7. - uTime * 3.4, 2.)) * .4; c = mix(vec3(.22, .52, .54), vec3(.78, .90, .90), smoothstep(.45, .85, s)); c = mix(c, vec3(.92, .96, .96), smoothstep(.12, .0, vU.y) * .7); c *= .8 + .2 * shade(vP); }
      c *= mix(vec3(1.), vec3(.30, .36, .60), uNight); gl_FragColor = vec4(air(c, vP, cameraPosition), 1.); }` });
  // the surface, kept inside the edge of the island
  const pond = new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2); const p = pond.attributes.position; for (let i = 0; i < p.count; i++) { let x = POND.x + p.getX(i) * POND.r * 1.02; let z = POND.z + p.getZ(i) * POND.r * 0.82; const a = Math.atan2(z, x); const r = Math.hypot(x, z); const e = edge(a) - 0.06; if (r > e) { x *= e / r; z *= e / r; } p.setXYZ(i, x, POND.y, z); }
  const m = new THREE.Mesh(pond, mat.clone()); m.material.uniforms = { ...U, uFall: { value: 0 } }; g.add(m);
  // where the pond meets the edge, the water falls
  const a0 = Math.atan2(POND.z, POND.x); let lo = a0; let hi = a0; for (let s = 0; s < 80; s++) { const a = a0 - 0.5 + s / 80; const e = edge(a); if (Math.hypot((Math.cos(a) * e - POND.x) / POND.r, (Math.sin(a) * e - POND.z) / (POND.r * 0.8)) < 0.92) { lo = Math.min(lo, a); hi = Math.max(hi, a); } }
  const COLS = 30; const ROWS = 16; const pos = []; const uv = []; const idx = []; for (let i = 0; i <= ROWS; i++) { const f = i / ROWS; for (let j = 0; j <= COLS; j++) { const a = lo + (hi - lo) * j / COLS; const e = edge(a) - 0.06 + Math.sin(f * 1.8) * 0.5 - f * f * 0.9 * (1 - 0.82 * f * 0.6); pos.push(Math.cos(a) * e, POND.y - f * 6.6, Math.sin(a) * e); uv.push(j / COLS, f); } }
  for (let i = 0; i < ROWS; i++) for (let j = 0; j < COLS; j++) { const a = i * (COLS + 1) + j; idx.push(a, a + 1, a + COLS + 1, a + 1, a + COLS + 2, a + COLS + 1); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); fg.setIndex(idx); const fall = new THREE.Mesh(fg, mat.clone()); fall.material.uniforms = { ...U, uFall: { value: 1 } }; fall.material.side = THREE.DoubleSide; g.add(fall);
  const run = new THREE.CatmullRomCurve3([V(2.15, 0, -1.55), V(2.05, 0, -1.0), V(2.25, 0, -0.55), V(2.45, 0, 0.1), V(2.6, 0, 0.75)]); const sp = []; const su = []; const si = []; const N = 60; for (let i = 0; i <= N; i++) { const f = i / N; const c = run.getPointAt(f); const t = run.getTangentAt(f); const w = 0.16 + 0.04 * Math.sin(f * 9); for (const s of [-1, 1]) { const x = c.x - t.z * w * s; const z = c.z + t.x * w * s; sp.push(x, Math.max(h(x, z), h(c.x, c.z)) + 0.035, z); su.push((s + 1) / 2, f * 6); } if (i < N) { const o = i * 2; si.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2)); sg.setIndex(si); const stream = new THREE.Mesh(sg, mat.clone()); stream.material.uniforms = { ...U, uFall: { value: 0 } }; stream.material.side = THREE.DoubleSide; g.add(stream);
  for (const o of g.children) o.frustumCulled = false; return g;
}
