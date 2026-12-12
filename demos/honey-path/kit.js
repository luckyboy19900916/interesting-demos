// How this wood is painted: one warm sun from the right, cool shade, mist, and every edge of light broken as if by a brush.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;

let seed = 5;
export const reseed = (n) => { seed = n; };
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const R = (a, b) => a + (b - a) * rnd();
export const pick = (a) => a[Math.floor(rnd() * a.length)];
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const U = { uTime: { value: 0 }, uL: { value: V(0.62, 0.70, 0.36).normalize() }, uSh: { value: null }, uShM: { value: new THREE.Matrix4() }, uPass: { value: 0 }, uDy: { value: null }, uDyM: { value: new THREE.Matrix4() }, uDusk: { value: 0 } };
/** Where the middle of the path is. The same sum is done in the ground's paint. */
export const bend = (z) => 0.75 * Math.sin(z * 0.36 + 0.5) * Math.min(1, 0.35 + Math.abs(z) * 0.10) - 0.05;
export const NOISE = /* glsl */`
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float h3(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  float fbm(vec3 p) { return vn(p) * .55 + vn(p * 2.1 + 3.) * .28 + vn(p * 4.3 + 7.) * .17; }`;
export const SKY = /* glsl */`uniform float uDusk; vec3 sky(vec3 d) { float y = d.y; vec3 c = mix(vec3(.93, .86, .80), vec3(.78, .71, .73), smoothstep(-.02, .24, y)); c = mix(c, vec3(.62, .57, .64), smoothstep(.15, .75, y)); c += vec3(.16, .10, .03) * exp(-pow(d.x * 2.6 - .12, 2.) * 2.) * exp(-abs(y) * 5.); vec3 e = mix(vec3(1.05, .74, .46), vec3(.90, .56, .50), smoothstep(-.02, .22, y)); e = mix(e, vec3(.46, .40, .60), smoothstep(.12, .70, y)); e += vec3(.30, .16, .02) * exp(-pow(d.x * 2.2 - .12, 2.) * 2.) * exp(-abs(y) * 4.); return mix(c, e, uDusk); }`;
export const LIGHT = /* glsl */`
  uniform highp sampler2D uSh, uDy; uniform mat4 uShM, uDyM; uniform vec3 uL; uniform float uTime, uPass; ${NOISE} ${SKY} float vW_ = 0.;
  float shade(vec3 P) { vec3 j = vec3(vn(P * 3.1), vn(P * 3.1 + 17.), vn(P * 3.1 + 31.)) - .5; vec3 s = (uShM * vec4(P + j * (vW_ > 5.5 ? .03 : .16), 1.)).xyz * .5 + .5; vec2 e = abs(s.xy - .5); if (max(e.x, e.y) > .495 || s.z > 1.) return 1.; float b = s.z - .0022; float k = 0.; for (int i = 0; i < 5; i++) { float t = float(i); k += step(b, texture2D(uSh, s.xy + vec2(cos(t * 2.4), sin(t * 2.4)) * sqrt(t / 5.) * .0016).r); } k /= 5.; s = (uDyM * vec4(P + j * .04, 1.)).xyz * .5 + .5; e = abs(s.xy - .5); if (max(e.x, e.y) < .49 && s.z < 1.) { b = s.z - .004; float m = 0.; for (int i = 0; i < 5; i++) { float t = float(i); m += step(b, texture2D(uDy, s.xy + vec2(cos(t * 2.4), sin(t * 2.4)) * sqrt(t / 5.) * .004).r); } k = min(k, m / 5.); } return k; }
  vec3 mist(vec3 c, vec3 P) { vec3 d = P - cameraPosition; float l = length(d); float f = 1. - exp(-max(0., l - 6.5) * .062); f *= .30 + .70 * smoothstep(9., -1., P.y); return mix(c, sky(normalize(d * vec3(1., .4, 1.))) * vec3(.97, .95, .95), min(f, .88)); }
  vec3 lit(vec3 b, vec3 N, vec3 P, float wrap) { float br = fbm(P * 2.3) - .5; float n = (dot(N, uL) + wrap) / (1. + wrap); float d = smoothstep(.02, .42, n + br * .55); float s = shade(P + N * .05); float k = d * s; vec3 dark = b * mix(vec3(.32, .33, .40), vec3(.48, .47, .53), N.y * .5 + .5) + vec3(.012, .016, .026); dark *= mix(vec3(1.), vec3(.92, .80, 1.02), uDusk) * (vW_ > 5.5 ? 1.55 : vW_ > 2.5 && vW_ < 4.5 ? 1.25 : 1.); vec3 sun = b * mix(vec3(1.42, 1.24, .99), vec3(1.46, 1.02, .62), uDusk) * (.84 + .32 * smoothstep(.2, .9, n + br * .4)); vec3 c = mix(dark, sun, k); c *= 1. + br * .18; return c; }`;
const VERT = 'attribute vec3 color; attribute vec2 aWhat; varying vec3 vP, vN, vC, vO; varying vec2 vW, vUv; void main() { vC = color; vW = aWhat; vUv = uv; vO = position; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }';
export const PLAIN = 0; export const LEAF = 1; export const GROUND = 2; export const WOOD = 3; export const GOLD = 4; export const ROCK = 5; export const FUR = 6; export const FLAT = 7;
export const paint = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: VERT, fragmentShader: `varying vec3 vP, vN, vC, vO; varying vec2 vW, vUv; ${LIGHT}
  float bend(float z) { return .75 * sin(z * .36 + .5) * min(1., .35 + abs(z) * .10) - .05; }
  void main() { if (uPass > .5) { gl_FragColor = vec4(1.); return; } vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float w = vW.x; vW_ = w; vec3 b = vC; vec3 c; if (w < 6.5 && dot(N, V) < 0. && (w < .5 || w > 1.5)) N = -N;
    if (w < .5) c = lit(b, N, vP, .15);
    else if (w < 1.5) { float n = fbm(vP * 1.7); b *= .72 + .60 * n; c = lit(b, N, vP, .35); c += b * vec3(.55, .60, .18) * pow(max(0., dot(-V, uL)), 2.) * .5; }
    else if (w < 2.5) { vec2 p = vP.xz; float off = abs(p.x - bend(p.y)); float wide = .78 + .16 * sin(p.y * 1.1) + .30 * smoothstep(-5., -10., p.y); float e = fbm(vec3(p * 1.5, 0.)) - .5; float path = smoothstep(wide + .16, wide - .06, off + e * .75); float big = fbm(vec3(p * .55, 3.)); float mid = fbm(vec3(p * 1.6, 9.)); vec3 grass = mix(vec3(.56, .47, .17), vec3(.42, .41, .16), smoothstep(.35, .65, big)); grass = mix(grass, vec3(.40, .28, .17), smoothstep(.55, .72, mid) * .7); grass = mix(grass, vec3(.70, .58, .24), smoothstep(.60, .78, fbm(vec3(p * vec2(1.1, .6), 21.))) * .6); vec3 sand = mix(vec3(.80, .58, .36), vec3(.66, .44, .27), smoothstep(.3, .75, mid)); sand = mix(sand, vec3(.88, .70, .48), smoothstep(.55, .75, fbm(vec3(p * vec2(.8, 2.2), 5.))) * .6); b = mix(grass, sand, path); b *= .93 + .14 * vn(vec3(p * 9., 2.)); c = lit(b, N, vP, .2); float gl = exp(-pow((vP.z + 7.5) / 4.2, 2.)) * exp(-pow(p.x / 3.2, 2.)) * smoothstep(7., 14., length(cameraPosition - vP)); c *= 1. + gl * .55; }
    else if (w < 3.5) { float a = vUv.x * 14.; float k = fract(a); float st = floor(a); b *= .74 + .40 * h2(vec2(st, 3.)); b *= .84 + .28 * fbm(vec3(st * 3., vUv.y * 5., vUv.x * 60.)); b *= 1. - .55 * smoothstep(.07, .0, min(k, 1. - k)); c = lit(b, N, vP, .15); }
    else if (w < 4.5) { float n = fbm(vO * 9.); b *= .72 + .5 * n; c = lit(b, N, vP, .1); vec3 h = normalize(uL + V); c += vec3(1., .78, .34) * smoothstep(.80, .95, dot(N, h) + (n - .5) * .12) * .55 * shade(vP + N * .04); c += vec3(.9, .62, .22) * pow(1. - max(0., dot(N, V)), 2.5) * .22; }
    else if (w < 5.5) { b *= .80 + .40 * fbm(vP * 3.); c = lit(b, N, vP, .05); }
    else if (w < 6.5) { float n = fbm(vO * 7.); b *= .86 + .28 * n; c = lit(b, N, vP, .45); c += b * vec3(1.2, 1.0, .75) * pow(1. - max(dot(N, V), 0.), 2.5) * .55 * smoothstep(-.4, .6, dot(N, uL)); }
    else { c = vC * vW.y; }
    gl_FragColor = vec4(mist(c, vP), 1.); }` });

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
  /** Triangles given one by one: points, the way each point faces, its colour. */
  fan(pts, nors, cols, tris, what = LEAF) { const b = this.pos.length / 3; pts.forEach((p, i) => { this.pos.push(p.x, p.y, p.z); const n = nors[i] || nors[0]; this.nor.push(n.x, n.y, n.z); const c = cols[i] || cols[0]; this.col.push(c.r, c.g, c.b); this.wha.push(what, 1); this.uv.push(0, 0); }); for (const t of tris) this.idx.push(b + t); return this; }
  tube(pts, radii, colour, what = 0, sides = 6, k = 1) {
    const c = new THREE.Color(colour); const b = this.pos.length / 3; const t = new THREE.Vector3(); const a = new THREE.Vector3(); const d = new THREE.Vector3(); let long = 0;
    pts.forEach((p, i) => { if (i) long += p.distanceTo(pts[i - 1]); t.copy(pts[Math.min(i + 1, pts.length - 1)]).sub(pts[Math.max(i - 1, 0)]).normalize(); a.set(0, 0, 1).cross(t); if (a.lengthSq() < 0.01) a.set(1, 0, 0); a.normalize(); d.crossVectors(t, a); for (let j = 0; j <= sides; j++) { const q = j / sides * 6.2832; const cx = Math.cos(q); const sx = Math.sin(q); const n = new THREE.Vector3(a.x * cx + d.x * sx, a.y * cx + d.y * sx, a.z * cx + d.z * sx); const r = radii[i]; this.pos.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); this.nor.push(n.x, n.y, n.z); this.col.push(c.r, c.g, c.b); this.wha.push(what, k); this.uv.push(j / sides, long); } });
    const w = sides + 1; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < sides; j++) { const o = b + i * w + j; this.idx.push(o, o + 1, o + w, o + 1, o + w + 1, o + w); } return this;
  }
  geo() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['color', this.col, 3], ['aWhat', this.wha, 2], ['uv', this.uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.idx); return g; }
  mesh(mat = paint) { const m = new THREE.Mesh(this.geo(), mat); m.frustumCulled = false; return m; }
}
