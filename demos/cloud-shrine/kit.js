// How the island is lit: a soft morning sun from the left, a pale sky all round, and mist below, where the island goes down into the clouds.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;

let seed = 7;
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const R = (a, b) => a + (b - a) * rnd();
export const pick = (a) => a[Math.floor(rnd() * a.length)];
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const U = { uTime: { value: 0 }, uL: { value: V(-0.62, 0.66, 0.42).normalize() }, uSh: { value: null }, uShM: { value: new THREE.Matrix4() }, uPass: { value: 0 }, uNight: { value: 0 }, uOn: { value: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1] }, uLP: { value: Array.from({ length: 8 }, () => V(0, -99, 0)) }, uLK: { value: [0, 0, 0, 0, 0, 0, 0, 0] } };
export const NOISE = /* glsl */`
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float h3(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  float fbm(vec3 p) { return vn(p) * .55 + vn(p * 2.1 + 3.) * .28 + vn(p * 4.3 + 7.) * .17; }`;
export const MIST = 'vec3(.80, .83, .86)';
export const LIGHT = /* glsl */`
  uniform highp sampler2D uSh; uniform mat4 uShM; uniform vec3 uL; uniform float uTime, uPass, uNight; uniform float uOn[10]; uniform vec3 uLP[8]; uniform float uLK[8]; ${NOISE}
  float shade(vec3 P) { vec3 s = (uShM * vec4(P, 1.)).xyz * .5 + .5; vec2 e = abs(s.xy - .5); if (max(e.x, e.y) > .495 || s.z > 1.) return 1.; float k = 0.; float a = h2(gl_FragCoord.xy) * 6.28; mat2 m = mat2(cos(a), sin(a), -sin(a), cos(a)); for (int i = 0; i < 8; i++) { float t = float(i); k += step(s.z - .0022, texture2D(uSh, s.xy + m * vec2(cos(t * 2.4), sin(t * 2.4)) * sqrt((t + .5) / 8.) * .0030).r); } return k / 8.; }
  vec3 lit(vec3 b, vec3 N, vec3 P, float wrap) { float d = max(0., (dot(N, uL) + wrap) / (1. + wrap)); float s = shade(P + N * .04); vec3 sun = mix(vec3(1.10, 1.00, .84), vec3(.26, .32, .52), uNight); vec3 sky = mix(mix(vec3(.24, .27, .26), vec3(.46, .52, .60), N.y * .5 + .5), mix(vec3(.10, .12, .20), vec3(.18, .22, .34), N.y * .5 + .5), uNight); vec3 c = b * (sun * d * s + sky); for (int i = 0; i < 8; i++) { if (uLK[i] <= 0.) continue; vec3 L = uLP[i] - P; float e = length(L); c += b * vec3(1., .62, .30) * uLK[i] * (max(0., dot(N, L / e)) * .7 + .3) / (1. + e * e * 7.); } return c; }
  vec3 air(vec3 c, vec3 P, vec3 E) { float below = smoothstep(-.6, -4.6, P.y); float far = smoothstep(62., 110., length(P - E)); return mix(c, mix(${MIST}, vec3(.16, .19, .30), uNight), clamp(below * .92 + far * .5, 0., 1.)); }`;
export const PLAIN = 0; export const GRASS = 1; export const ROCK = 2; export const WOOD = 3; export const LEAF = 4; export const STONE = 5; export const GLOW = 6; export const ROOF = 7; export const PAPER = 8; export const FUR = 9;
const VERT = 'attribute vec3 color; attribute vec2 aWhat; varying vec3 vP, vN, vC, vO; varying vec2 vW, vUv; void main() { vC = color; vW = aWhat; vUv = uv; vO = position; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }';
export const paint = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: VERT, fragmentShader: `varying vec3 vP, vN, vC, vO; varying vec2 vW, vUv; ${LIGHT}
  void main() { if (uPass > .5) { gl_FragColor = vec4(1.); return; } vec3 N = normalize(vN), E = normalize(cameraPosition - vP); if (dot(N, E) < 0.) N = -N; float w = vW.x; vec3 b = vC; vec3 c;
    if (w < .5) c = lit(b, N, vP, .3);
    else if (w < 1.5) { float n = fbm(vP * 1.7); float m = vn(vP * 7.); b *= .80 + .32 * n + .10 * m; b = mix(b, b * vec3(1.12, 1.08, .78), smoothstep(.62, .8, vn(vP * .6 + 4.)) * .5); c = lit(b, normalize(N + vec3(m - .5, 0., vn(vP * 7. + 3.) - .5) * .5), vP, .35); }
    else if (w < 2.5) { float y = vP.y + fbm(vP * vec3(.6, .2, .6)) * 1.4; float band = vn(vec3(y * 3.2, 1., 1.)); b *= .70 + .40 * band + .14 * fbm(vP * 3.); b = mix(b, vec3(.30, .40, .26), smoothstep(.55, .75, fbm(vP * 1.3 + 2.) + N.y * .4) * .55); c = lit(b, N, vP, .25); }
    else if (w < 3.5) { b *= .72 + .40 * fbm(vec3(vUv.x * 2., vUv.y * 9., vO.x + vO.z)); c = lit(b, N, vP, .25); }
    else if (w < 4.5) { float n = fbm(vO * 3.1); float m = vn(vO * 9.); float l = vn(vO * 22.); b *= .66 + .38 * n + .12 * m + .30 * (l - .5) * 1.4; vec3 q = normalize(N + (vec3(n, m, vn(vO * 9. + 5.)) - .5) * 1.2); b *= .62 + .38 * smoothstep(-.6, .8, q.y); c = lit(b, q, vP, .5); c += b * vec3(1., .9, .7) * pow(max(0., dot(-E, uL)), 4.) * .25; }
    else if (w < 5.5) { float n = fbm(vO * 4.); b *= .72 + .40 * n; b = mix(b, vec3(.36, .44, .30), smoothstep(.60, .78, fbm(vO * 2. + 9.)) * .55); c = lit(b, N, vP, .3); }
    else if (w < 6.5) { float g = floor(vW.y / 10.); float k = vW.y - g * 10.; c = mix(lit(b * .45, N, vP, .3), b * k * (1. + uNight * .6), uOn[int(g)]); }
    else if (w < 7.5) { float x = vUv.x * vW.y; float f = abs(fract(x) - .5) * 2.; b *= .55 + .55 * smoothstep(.0, .7, 1. - f); b *= .85 + .3 * h2(floor(vec2(x, vUv.y * 7.))); c = lit(b, N, vP, .25); }
    else if (w < 8.5) { vec2 g = abs(fract(vUv * vec2(4., 3.)) - .5); float bar = step(.44, max(g.x, g.y)); c = mix(b * vW.y * (1. + uNight * 1.1 * uOn[8]), vec3(.20, .12, .08), bar); }
    else { float n = vn(vO * 30.); b *= .86 + .2 * n; c = lit(b, N, vP, .45); }
    gl_FragColor = vec4(air(c, vP, cameraPosition), 1.); }` });

const v3 = new THREE.Vector3(); const nm = new THREE.Matrix3(); const ONE = new THREE.Matrix4();
export const put = (x = 0, y = 0, z = 0, s = 1, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
export class Kit {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.wha = []; this.uv = []; this.idx = []; }
  add(geo, colour, m = ONE, what = 0, k = 1) {
    const p = geo.attributes.position; const n = geo.attributes.normal; const t = geo.attributes.uv; const b = this.pos.length / 3; nm.getNormalMatrix(m); const c = new THREE.Color(colour);
    for (let i = 0; i < p.count; i++) { v3.fromBufferAttribute(p, i).applyMatrix4(m); this.pos.push(v3.x, v3.y, v3.z); v3.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.nor.push(v3.x, v3.y, v3.z); this.col.push(c.r, c.g, c.b); this.wha.push(what, k); this.uv.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0); }
    const ix = geo.index; const e = ix ? ix.count : p.count; for (let i = 0; i < e; i++) this.idx.push(b + (ix ? ix.getX(i) : i)); return this;
  }
  ball(x, y, z, r, colour, what = 0, k = 1, s = [1, 1, 1], n = 12) { return this.add(new THREE.SphereGeometry(r, n, Math.max(6, n * 0.7 | 0)), colour, put(x, y, z, s), what, k); }
  box(x, y, z, w, h, d, colour, what = 0, ry = 0, k = 1) { return this.add(new THREE.BoxGeometry(w, h, d), colour, put(x, y, z, 1, ry), what, k); }
  tube(pts, radii, colour, what = 0, sides = 6, k = 1) {
    const c = new THREE.Color(colour); const b = this.pos.length / 3; const t = new THREE.Vector3(); const a = new THREE.Vector3(); const d = new THREE.Vector3(); let long = 0;
    pts.forEach((p, i) => { if (i) long += p.distanceTo(pts[i - 1]); t.copy(pts[Math.min(i + 1, pts.length - 1)]).sub(pts[Math.max(i - 1, 0)]).normalize(); a.set(0, 0, 1).cross(t); if (a.lengthSq() < 0.01) a.set(1, 0, 0); a.normalize(); d.crossVectors(t, a); for (let j = 0; j <= sides; j++) { const q = j / sides * 6.2832; const cx = Math.cos(q); const sx = Math.sin(q); const n = new THREE.Vector3(a.x * cx + d.x * sx, a.y * cx + d.y * sx, a.z * cx + d.z * sx); const r = radii[i]; this.pos.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); this.nor.push(n.x, n.y, n.z); this.col.push(c.r, c.g, c.b); this.wha.push(what, k); this.uv.push(j / sides, long); } });
    const w = sides + 1; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < sides; j++) { const o = b + i * w + j; this.idx.push(o, o + 1, o + w, o + 1, o + w + 1, o + w); } return this;
  }
  /** Raw triangles: points, normals and colours one per point. */
  raw(pos, nor, col, idx, what = 0, k = 1) { const b = this.pos.length / 3; for (let i = 0; i < pos.length / 3; i++) { this.pos.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); this.nor.push(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]); this.col.push(col[i * 3], col[i * 3 + 1], col[i * 3 + 2]); this.wha.push(what, k); this.uv.push(0, 0); } for (const i of idx) this.idx.push(b + i); return this; }
  geo() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['color', this.col, 3], ['aWhat', this.wha, 2], ['uv', this.uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.idx); return g; }
  mesh(mat = paint) { const m = new THREE.Mesh(this.geo(), mat); m.frustumCulled = false; return m; }
}
