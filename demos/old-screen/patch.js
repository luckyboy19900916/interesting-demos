// The patch of wild ground: bare earth with a ragged edge that fades into the dark, a bank of bushes behind, and dry grass in front. The bushes and the grass are made of thousands of single dots, each lit by the sun.
import * as THREE from 'three';
import { U, V, R, rnd, LIGHT } from './kit.js';

const fr = (x) => x - Math.floor(x);
const n2 = (x, z) => fr(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453);
export function smooth(x, z) { const i = Math.floor(x); const j = Math.floor(z); const f = x - i; const g = z - j; const u = f * f * (3 - 2 * f); const v = g * g * (3 - 2 * g); return (n2(i, j) * (1 - u) + n2(i + 1, j) * u) * (1 - v) + (n2(i, j + 1) * (1 - u) + n2(i + 1, j + 1) * u) * v; }
/** How far the patch reaches in each direction: an egg, wider than deep, with a ragged rim. */
export const RX = 2.9; export const RZ = 2.5;
export const edge = (x, z) => { const a = Math.atan2(z / RZ, x / RX); return 1 + (smooth(Math.cos(a) * 2.2 + 4, Math.sin(a) * 2.2) - 0.5) * 0.35; };
export const inside = (x, z) => Math.hypot(x / RX, z / RZ) / edge(x, z);
/** The ground's height: almost flat, rising a little toward the back where the bushes are. */
export const h = (x, z) => Math.max(0, -z * 0.06) + (smooth(x * 1.3, z * 1.3) - 0.5) * 0.06;

// ---- the ground ----------------------------------------------------------------------------------------------------------------------------------------------
export function ground() {
  const geo = new THREE.PlaneGeometry(RX * 2.8, RZ * 2.8, 140, 110).rotateX(-Math.PI / 2); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, h(p.getX(i), p.getZ(i))); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...U, uRX: { value: RX }, uRZ: { value: RZ } }, vertexShader: 'varying vec3 vP, vN; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP, vN; uniform float uRX, uRZ; ${LIGHT}
    void main() { if (uPass > .5) { gl_FragColor = vec4(1.); return; } float a = atan(vP.z / uRZ, vP.x / uRX); float r = length(vec2(vP.x / uRX, vP.z / uRZ)); float e = 1. + (vn(vec3(cos(a) * 2.2 + 4., sin(a) * 2.2, 0.)) - .5) * .35;
      // the rim breaks into crumbs
      float crumb = h2(floor(vP.xz * 22.)); if (r > e * (1.02 - crumb * .1) ) discard;
      float n = fbm(vP * 2.2); float m = vn(vP * 9.); vec3 b = mix(vec3(.30, .25, .17), vec3(.44, .36, .22), n) * (.8 + .3 * m); b = mix(b, vec3(.32, .34, .18), smoothstep(.55, .75, fbm(vP * 1.3 + 7.)) * .7);
      b = mix(b, vec3(.56, .48, .34), step(.92, h2(floor(vP.xz * 16.))) * .6); b *= mix(1., .55, smoothstep(.75, 1., r / e));
      gl_FragColor = vec4(lit(b, normalize(vN), vP, .2), 1.); }` }));
  m.frustumCulled = false; return m;
}

// ---- dots: leaves and blades of grass ---------------------------------------------------------------------------------------------------------------------------
const DOT = { uPx: { value: 800 }, uShPx: { value: 100 }, uWind: { value: 1 } };
export const dotMat = new THREE.ShaderMaterial({ uniforms: { ...U, ...DOT },
  vertexShader: `attribute vec3 color; attribute vec3 aN; attribute vec2 aS; uniform float uPx, uShPx, uPass, uTime, uWind; varying vec3 vC, vN, vP; varying float vAO;
    void main() { vC = color; vN = aN; vAO = aS.y; vec3 p = position; float sway = max(0., p.y) * uWind; p.x += sin(uTime * 1.3 + p.x * 1.7 + p.z * 1.1) * .018 * sway; p.z += cos(uTime * 1.1 + p.x * 1.3) * .010 * sway;
      vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; vec4 v = viewMatrix * w; gl_Position = projectionMatrix * v; gl_PointSize = uPass > .5 ? aS.x * uShPx : max(1., aS.x * uPx / -v.z); }`,
  fragmentShader: `varying vec3 vC, vN, vP; varying float vAO; ${LIGHT} void main() { if (uPass > .5) { gl_FragColor = vec4(1.); return; } vec3 N = normalize(vN); gl_FragColor = vec4(lit(vC * vAO, N, vP, .55), 1.); }` });
export const DOTS = DOT;
class Dots { constructor() { this.p = []; this.c = []; this.n = []; this.s = []; }
  add(x, y, z, col, nx, ny, nz, size, ao) { this.p.push(x, y, z); this.c.push(col[0], col[1], col[2]); this.n.push(nx, ny, nz); this.s.push(size, ao); }
  mesh() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aN', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(this.s, 2)); const m = new THREE.Points(g, dotMat); m.frustumCulled = false; return m; } }
const LEAF = [[0.11, 0.15, 0.08], [0.17, 0.21, 0.11], [0.25, 0.28, 0.14], [0.36, 0.36, 0.19], [0.24, 0.26, 0.15]]; const DRY = [[0.55, 0.42, 0.22], [0.66, 0.50, 0.27], [0.48, 0.36, 0.20], [0.72, 0.60, 0.36], [0.42, 0.40, 0.20]];
const jit = (c, k = 0.12) => { const f = 1 + (rnd() - 0.5) * k * 2; return [c[0] * f, c[1] * f, c[2] * f]; };
/** Bushes: lumps of leaves, as clouds of dots thickest near their skin. */
export const CLUMPS = [];
{ const back = [[-2.6, -0.6, 0.75], [-2.0, -1.3, 0.95], [-1.1, -1.75, 1.0], [-0.1, -1.95, 0.95], [0.9, -1.8, 1.05], [1.9, -1.45, 0.95], [2.6, -0.8, 0.8], [-1.6, -0.6, 0.55], [1.5, -0.7, 0.6], [-3.0, 0.4, 0.55], [2.9, 0.3, 0.55], [-0.5, -1.2, 0.6], [0.4, -1.0, 0.5], [2.3, 0.9, 0.45], [-2.5, 1.0, 0.42], [-0.6, -2.4, 0.7], [1.3, -2.3, 0.75]];
  for (const [x0, z, r] of back) { const x = x0 * 0.86; CLUMPS.push({ x, z, r, y: h(x, z) + r * 0.45 }); } }
export function leaves(skip = () => false) {
  const d = new Dots(); const S = V();
  for (const c of CLUMPS) { const n = Math.round(c.r * c.r * 2000); for (let i = 0; i < n; i++) { S.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); if (S.lengthSq() > 1 || S.lengthSq() < 0.01) { i--; continue; } S.normalize(); const k = Math.pow(rnd(), 0.35); const x = c.x + S.x * c.r * k * (1 + (smooth(S.x * 3 + c.x, S.z * 3 + S.y) - 0.5) * 0.4); const y = c.y + S.y * c.r * k * 0.85; const z = c.z + S.z * c.r * k;
    if (y < h(x, z) - 0.02 || skip(x, y, z)) continue; const top = Math.max(0, S.y); const col = jit(LEAF[Math.min(4, Math.floor(rnd() * 3 + top * 2.2))]); const dry = rnd() < 0.06 + Math.max(0, -S.y) * 0.12 + Math.max(0, c.z + 0.5) * 0.12; d.add(x, y, z, dry ? jit(DRY[Math.floor(rnd() * 3)]) : col, S.x, S.y + 0.3, S.z, R(0.035, 0.06), 0.45 + 0.55 * k * (0.6 + 0.4 * (y - h(x, z)) / (c.r * 1.3))); } }
  return d.mesh();
}
/** Grass: blades of dry and green grass, each a short bent line of dots, growing thickest at the rim and round the bushes, thin where feet go. */
export function grass(skip = () => false) {
  const d = new Dots();
  for (let i = 0; i < 2600; i++) { const x = R(-RX, RX) * 1.05; const z = R(-RZ, RZ) * 1.05; const r = inside(x, z); if (r > 1.0) continue; const thick = 0.2 + 0.8 * Math.max(Math.pow(r, 2.4), smooth(x * 1.6 + 3, z * 1.6) > 0.64 ? 0.7 : 0); if (rnd() > thick || skip(x, z)) continue;
    // a tuft: a few blades fanning out from one root, some dry, some green
    const y0 = h(x, z); const blades = 2 + Math.floor(rnd() * 4); const dryTuft = rnd() < 0.6;
    for (let b = 0; b < blades; b++) { const tall = R(0.08, 0.26) * (0.6 + 0.6 * r); const a = R(0, 6.28); const lean = R(0.2, 0.7); const col = dryTuft ? DRY[Math.floor(rnd() * 5)] : LEAF[1 + Math.floor(rnd() * 4)]; const n = Math.max(2, Math.round(tall / 0.035)); const rx = x + R(-0.03, 0.03); const rz = z + R(-0.03, 0.03);
      for (let j = 0; j <= n; j++) { const t = j / n; const out = lean * t * t * tall; d.add(rx + Math.cos(a) * out, y0 + t * tall * (1 - lean * t * 0.3), rz + Math.sin(a) * out, jit(col, 0.12), Math.cos(a) * 0.6, 1, Math.sin(a) * 0.6, 0.03, 0.45 + 0.55 * t); } } }
  return d.mesh();
}
/** Moss and creepers on the old machine: dots laid over its top and down its sides. */
export function moss(pts) { const d = new Dots(); for (const [x, y, z, nx, ny, nz, dry] of pts) d.add(x, y, z, jit(dry ? DRY[Math.floor(rnd() * 3)] : LEAF[1 + Math.floor(rnd() * 3)]), nx, ny, nz, R(0.03, 0.045), 0.9); return d.mesh(); }
