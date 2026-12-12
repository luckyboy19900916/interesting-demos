// How this evening is lit: the sun is low and straight behind, so everything is dark plum on this side and has an edge of fire.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;

let seed = 21;
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const R = (a, b) => a + (b - a) * rnd();
export const pick = (a) => a[Math.floor(rnd() * a.length)];
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** `uFlip` is -1 while the world is being drawn upside down, for the water. */
/** `uSet`: 0 while the sun is up, 1 once it has gone down. */
export const U = { uTime: { value: 0 }, uFlip: { value: 1 }, uSun: { value: V(0.8, 2.6, -70) }, uSet: { value: 0 } };
export const NOISE = /* glsl */`
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float h3(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  float fbm(vec3 p) { return vn(p) * .55 + vn(p * 2.1 + 3.) * .28 + vn(p * 4.3 + 7.) * .17; }`;
/** The sky: where one looks (x and y as slopes), and where the sun is in it. */
export const SKY = /* glsl */`vec3 sky(vec2 d, vec2 s) { float y = d.y; vec3 c = mix(vec3(1.0, .62, .26), vec3(.95, .38, .20), smoothstep(-.01, .10, y)); c = mix(c, vec3(.78, .22, .28), smoothstep(.07, .20, y)); c = mix(c, vec3(.40, .13, .34), smoothstep(.16, .36, y)); c = mix(c, vec3(.17, .08, .28), smoothstep(.30, .56, y)); vec2 q = d - s; float r = length(q); c += vec3(1., .55, .16) * exp(-r * r * 90.) * .26 + vec3(.9, .36, .10) * exp(-r * 7.) * .22; return c; }`;
export const LIGHT = /* glsl */`
  uniform float uTime, uFlip, uSet; uniform vec3 uSun; ${NOISE}
  vec3 air(vec3 c, vec3 P) { float f = 1. - exp(-max(0., -P.z - 2.) * .040); vec3 a = mix(vec3(.92, .44, .22), vec3(.62, .20, .28), smoothstep(0., 14., abs(P.y) + abs(P.x) * .4)); a = mix(a, vec3(.16, .10, .28), uSet * .8); return mix(c, a, f * .92); }
  // the side towards us has only what comes off the sky and the water; the edge has the sun
  vec3 lit(vec3 b, vec3 N, vec3 P, vec3 E, float edge) { vec3 S = normalize(uSun - P); float up = N.y * uFlip; vec3 c = b * mix(mix(vec3(.62, .40, .40), vec3(.50, .42, .66), up * .5 + .5), mix(vec3(.24, .20, .40), vec3(.30, .30, .55), up * .5 + .5), uSet); float sun = 1. - uSet * .85; c += b * vec3(1.0, .52, .22) * max(0., -up) * .28; float f = 1. - max(0., dot(N, E)); float side = smoothstep(-.35, .75, dot(N, S)); c += vec3(1.35, .66, .22) * pow(f, 2.4) * (side + .22 * max(0., up)) * edge * sun + vec3(.30, .34, .70) * pow(f, 2.4) * edge * uSet * .5; c += b * vec3(1.5, .72, .30) * max(0., dot(N, S)) * .8 * sun; return air(c, P); }`;
export const PLAIN = 0; export const SKIN = 1; export const LEAF = 2; export const BARK = 3; export const FLAT = 4;
const VERT = 'attribute vec3 color; attribute vec2 aWhat; varying vec3 vP, vN, vC, vO; varying vec2 vW, vUv; void main() { vC = color; vW = aWhat; vUv = uv; vO = position; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }';
export const paint = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: VERT, fragmentShader: `varying vec3 vP, vN, vC, vO; varying vec2 vW, vUv; ${LIGHT}
  void main() { if (uFlip < 0. && vP.y > 0.) discard; vec3 N = normalize(vN), E = normalize(cameraPosition - vP); if (dot(N, E) < 0.) N = -N; float w = vW.x; vec3 b = vC; vec3 c;
    if (w < .5) c = lit(b, N, vP, E, .55);
    else if (w < 1.5) { float n = fbm(vO * 5.); b *= .90 + .20 * n; b *= mix(.62, 1., vW.y); N = normalize(N + (vec3(vn(vO * 16.), vn(vO * 16. + 5.), vn(vO * 16. + 11.)) - .5) * .12); c = lit(b * 1.08, N, vP, E, 2.0); vec3 h = normalize(normalize(vec3(-.3, .8, .7)) + E); c += vec3(.75, .55, .75) * pow(max(0., dot(N, h)), 26.) * .16; }
    else if (w < 2.5) { float n = fbm(vP * 3.); b *= .70 + .6 * n; c = lit(b, N, vP, E, .50); }
    else if (w < 3.5) { b *= .65 + .6 * fbm(vec3(vUv.x * 8., vUv.y * 1.5, vO.x)); c = lit(b, N, vP, E, .80); }
    else c = air(b * vW.y, vP);
    gl_FragColor = vec4(c, 1.); }` });

const v3 = new THREE.Vector3(); const nm = new THREE.Matrix3(); const ONE = new THREE.Matrix4();
export const put = (x = 0, y = 0, z = 0, s = 1, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
export class Kit {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.wha = []; this.uv = []; this.idx = []; }
  add(geo, colour, m = ONE, what = 0, k = 1) {
    const p = geo.attributes.position; const n = geo.attributes.normal; const t = geo.attributes.uv; const b = this.pos.length / 3; nm.getNormalMatrix(m); const c = new THREE.Color(colour);
    for (let i = 0; i < p.count; i++) { v3.fromBufferAttribute(p, i).applyMatrix4(m); this.pos.push(v3.x, v3.y, v3.z); v3.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.nor.push(v3.x, v3.y, v3.z); this.col.push(c.r, c.g, c.b); this.wha.push(what, k); this.uv.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0); }
    const ix = geo.index; const e = ix ? ix.count : p.count; for (let i = 0; i < e; i++) this.idx.push(b + (ix ? ix.getX(i) : i)); return this;
  }
  ball(x, y, z, r, colour, what = 0, k = 1, s = [1, 1, 1], n = 14) { return this.add(new THREE.SphereGeometry(r, n, Math.max(6, n * 0.7 | 0)), colour, put(x, y, z, s), what, k); }
  fan(pts, nor, col, tris, what = PLAIN, k = 1) { const b = this.pos.length / 3; const c = new THREE.Color(col); for (const p of pts) { this.pos.push(p.x, p.y, p.z); this.nor.push(nor.x, nor.y, nor.z); this.col.push(c.r, c.g, c.b); this.wha.push(what, k); this.uv.push(0, 0); } for (const t of tris) this.idx.push(b + t); return this; }
  tube(pts, radii, colour, what = 0, sides = 6, k = 1) {
    const c = new THREE.Color(colour); const b = this.pos.length / 3; const t = new THREE.Vector3(); const a = new THREE.Vector3(); const d = new THREE.Vector3(); let long = 0;
    pts.forEach((p, i) => { if (i) long += p.distanceTo(pts[i - 1]); t.copy(pts[Math.min(i + 1, pts.length - 1)]).sub(pts[Math.max(i - 1, 0)]).normalize(); a.set(0, 0, 1).cross(t); if (a.lengthSq() < 0.01) a.set(1, 0, 0); a.normalize(); d.crossVectors(t, a); for (let j = 0; j <= sides; j++) { const q = j / sides * 6.2832; const cx = Math.cos(q); const sx = Math.sin(q); const n = new THREE.Vector3(a.x * cx + d.x * sx, a.y * cx + d.y * sx, a.z * cx + d.z * sx); const r = radii[i]; this.pos.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); this.nor.push(n.x, n.y, n.z); this.col.push(c.r, c.g, c.b); this.wha.push(what, k); this.uv.push(j / sides, long); } });
    const w = sides + 1; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < sides; j++) { const o = b + i * w + j; this.idx.push(o, o + 1, o + w, o + 1, o + w + 1, o + w); } return this;
  }
  geo() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['color', this.col, 3], ['aWhat', this.wha, 2], ['uv', this.uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.idx); return g; }
  mesh(mat = paint) { const m = new THREE.Mesh(this.geo(), mat); m.frustumCulled = false; return m; }
}
/** A skin over whatever `f` says is inside (below 0), in a box, with cells this big: the surface-nets way. */
export function skin(f, lo, hi, cell) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / cell) + 1); const X = n[0]; const Y = n[1]; const Z = n[2]; const at = (x, y, z) => x + X * (y + Y * z); const val = new Float32Array(X * Y * Z); for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) val[at(x, y, z)] = f(lo[0] + x * cell, lo[1] + y * cell, lo[2] + z * cell);
  const id = new Int32Array(X * Y * Z).fill(-1); const pos = []; const idx = []; const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]]; const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let z = 0; z < Z - 1; z++) for (let y = 0; y < Y - 1; y++) for (let x = 0; x < X - 1; x++) { let sx = 0; let sy = 0; let sz = 0; let k = 0; for (const [a, b] of E) { const A = C[a]; const B = C[b]; const va = val[at(x + A[0], y + A[1], z + A[2])]; const vb = val[at(x + B[0], y + B[1], z + B[2])]; if (va < 0 === vb < 0) continue; const t = va / (va - vb); sx += A[0] + (B[0] - A[0]) * t; sy += A[1] + (B[1] - A[1]) * t; sz += A[2] + (B[2] - A[2]) * t; k++; } if (!k) continue; id[at(x, y, z)] = pos.length / 3; pos.push(lo[0] + (x + sx / k) * cell, lo[1] + (y + sy / k) * cell, lo[2] + (z + sz / k) * cell); }
  const quad = (a, b, c, d, turn) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (turn) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); };
  for (let z = 1; z < Z - 1; z++) for (let y = 1; y < Y - 1; y++) for (let x = 1; x < X - 1; x++) { const s = val[at(x, y, z)] < 0; if (s !== val[at(x + 1, y, z)] < 0) quad(id[at(x, y - 1, z - 1)], id[at(x, y, z - 1)], id[at(x, y - 1, z)], id[at(x, y, z)], !s); if (s !== val[at(x, y + 1, z)] < 0) quad(id[at(x - 1, y, z - 1)], id[at(x, y, z - 1)], id[at(x - 1, y, z)], id[at(x, y, z)], s); if (s !== val[at(x, y, z + 1)] < 0) quad(id[at(x - 1, y - 1, z)], id[at(x, y - 1, z)], id[at(x - 1, y, z)], id[at(x, y, z)], !s); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const nor = []; const ao = []; const e = 0.01; for (let i = 0; i < pos.length; i += 3) { const x = pos[i]; const y = pos[i + 1]; const z = pos[i + 2]; const nn = V(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize(); nor.push(nn.x, nn.y, nn.z); let o = 0; for (const h of [0.08, 0.2, 0.4]) o += Math.max(0, Math.min(1, f(x + nn.x * h, y + nn.y * h, z + nn.z * h) / h)) / 3; ao.push(o); } g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.userData.ao = ao; return g;
}
