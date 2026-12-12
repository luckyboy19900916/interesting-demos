// How a small wet thing is lit: one warm lamp from the upper left, real shadows, and dark all round.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;

let seed = 21;
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const R = (a, b) => a + (b - a) * rnd();
export const pick = (a) => a[Math.floor(rnd() * a.length)];
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const U = { uTime: { value: 0 }, uL: { value: V(-0.52, 0.78, 0.34).normalize() }, uSh: { value: null }, uShM: { value: new THREE.Matrix4() }, uPass: { value: 0 }, uPow: { value: 1 }, uKey: { value: V(1.75, 1.36, 0.86) }, uAmb: { value: V(1, 1, 1) }, uBack: { value: V(1, 1, 1) }, uFly: { value: new THREE.Vector4(0, 0, 0, 0) }, uSnow: { value: 0 }, uFresh: { value: 0 } };
export const NOISE = /* glsl */`
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float h3(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  float fbm(vec3 p) { return vn(p) * .55 + vn(p * 2.1 + 3.) * .28 + vn(p * 4.3 + 7.) * .17; }`;
export const LIGHT = /* glsl */`
  uniform highp sampler2D uSh; uniform mat4 uShM; uniform vec3 uL, uKey, uAmb; uniform vec4 uFly; uniform float uTime, uPass, uPow, uSnow, uFresh; ${NOISE}
  #define KEY uKey
  #define SNOW vec3(.84, .88, .96)
  vec3 fly(vec3 P, vec3 N) { vec3 d = uFly.xyz - P; float l = dot(d, d); return vec3(1.5, 1.22, .40) * uFly.w * (.25 + .75 * max(0., dot(N, d) / sqrt(l + 1e-4))) * .085 / (.025 + l); }
  float shade(vec3 P) { vec3 s = (uShM * vec4(P, 1.)).xyz * .5 + .5; vec2 e = abs(s.xy - .5); if (max(e.x, e.y) > .495) return 1.; float b = s.z - .0016; float k = 0.; float a = h2(gl_FragCoord.xy) * 6.28; mat2 m = mat2(cos(a), sin(a), -sin(a), cos(a)); for (int i = 0; i < 9; i++) { float t = float(i); k += step(b, texture2D(uSh, s.xy + m * vec2(cos(t * 2.4), sin(t * 2.4)) * sqrt((t + .5) / 9.) * .0026).r); } return k / 9.; }
  vec3 around(vec3 N) { return uAmb * (mix(vec3(.050, .040, .030), vec3(.21, .17, .12), N.y * .5 + .5) + vec3(.13, .095, .055) * max(0., dot(N, normalize(vec3(-.9, .15, .4)))) + vec3(.030, .038, .050) * max(0., dot(N, normalize(vec3(.9, .1, .3))))); }`;
export const VARY = 'varying vec3 vP, vN, vC; varying vec2 vW, vUv;';
export const BARK = 0; export const ROPE = 1; export const SKIN = 2; export const SHELL = 3; export const BEAD = 4; export const HAIR = 5; export const GLOW = 6; export const CAP = 7;
export const paint = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: `attribute vec3 color; attribute vec2 aWhat; ${VARY} void main() { vC = color; vW = aWhat; vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: `${VARY} ${LIGHT}
  void main() { if (uPass > .5) { gl_FragColor = vec4(1.); return; } vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float w = vW.x; if (dot(N, V) < 0.) N = -N; vec3 b = vC; float gl = 24., ks = .05, wrap = .15; vec3 more = vec3(0.);
    if (w < .5) { float t = vUv.x * 6.283; float n = fbm(vec3(cos(t) * 1.6, sin(t) * 1.6, vUv.y * 9.)); float f = fbm(vec3(cos(t) * 5., sin(t) * 5., vUv.y * 26.)); b *= .45 + .95 * n; b = mix(b, b * vec3(1.35, 1.2, 1.05), smoothstep(.55, .8, f) * .6); N = normalize(N + vec3(n - .5, f - .5, n - f) * .7); ks = .10; gl = 18.; }
    else if (w < 1.5) { float t = vUv.x * 6.283 + vUv.y * 120.; float s = sin(t * 2.); b *= .86 + .14 * s; N = normalize(N + vec3(0., cos(t * 2.) * .45, 0.)); wrap = .4; }
    else if (w < 2.5) { float n = vn(vP * 70.); b *= .86 + .22 * n; N = normalize(N + (vec3(vn(vP * 60.), vn(vP * 60. + 9.), vn(vP * 60. + 19.)) - .5) * .35); wrap = .5; ks = .22; gl = 34.; more = b * vec3(1., .62, .40) * .22 * pow(1. - max(dot(N, V), 0.), 2.); }
    else if (w < 3.5) { ks = .75; gl = 90.; wrap = .25; more = b * vec3(1.1, .6, .3) * .30 * pow(1. - max(dot(N, V), 0.), 1.5); }
    else if (w < 4.5) { vec3 L = uL; float s = mix(.35, 1., shade(vP + N * .02)); float f = pow(1. - max(dot(N, V), 0.), 2.5); float sp = pow(max(dot(N, normalize(L + V)), 0.), 180.); vec3 rf = refract(-V, N, .75); float ca = pow(max(dot(rf, normalize(-L + vec3(0., .2, 0.))), 0.), 3.); gl_FragColor = vec4(b * .35 + KEY * (sp * 2.6 + f * .10) * s + KEY * b * ca * 1.1 * s, 1.); return; }
    else if (w < 5.5) { wrap = .8; b *= .8 + .4 * vUv.y; }
    else if (w < 6.5) { gl_FragColor = vec4(vC * vW.y, 1.); return; }
    else { ks = .35; gl = 60.; wrap = .35; more = b * vec3(1.1, .5, .3) * .2 * pow(1. - max(dot(N, V), 0.), 2.); }
    if (uSnow > 0. && (w < 1.5 || w > 6.5 || (w > 4.5 && w < 5.5))) b = mix(b, SNOW, uSnow * smoothstep(.05, .55, N.y + (vn(vP * 26.) - .5) * .6));
    float n = dot(N, uL); float s = shade(vP + N * .015); float d = max(0., (n + wrap) / (1. + wrap)); vec3 c = b * (KEY * uPow * d * s + around(N)); c += KEY * uPow * ks * pow(max(dot(N, normalize(uL + V)), 0.), gl) * s + more * (.4 + .6 * s); c += b * KEY * .25 * pow(1. - max(dot(N, V), 0.), 3.) * max(0., n + .4) * s; c += b * fly(vP, N); gl_FragColor = vec4(c, 1.); }` });

const v3 = new THREE.Vector3(); const nm = new THREE.Matrix3(); const ONE = new THREE.Matrix4();
export const put = (x = 0, y = 0, z = 0, s = 1, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
export class Kit {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.wha = []; this.uv = []; this.idx = []; }
  add(geo, colour, m = ONE, what = 0, k = 1) {
    const p = geo.attributes.position; const n = geo.attributes.normal; const t = geo.attributes.uv; const b = this.pos.length / 3; nm.getNormalMatrix(m); const c = new THREE.Color(colour);
    for (let i = 0; i < p.count; i++) { v3.fromBufferAttribute(p, i).applyMatrix4(m); this.pos.push(v3.x, v3.y, v3.z); v3.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.nor.push(v3.x, v3.y, v3.z); this.col.push(c.r, c.g, c.b); this.wha.push(what, k); this.uv.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0); }
    const ix = geo.index; const e = ix ? ix.count : p.count; for (let i = 0; i < e; i++) this.idx.push(b + (ix ? ix.getX(i) : i)); return this;
  }
  ball(x, y, z, r, colour, what = 0, k = 1, n = 10) { return this.add(new THREE.SphereGeometry(1, n, Math.max(5, n * 0.7 | 0)), colour, put(x, y, z, r), what, k); }
  /** A tapering stick through the given points. `colour` may be a list, one for each point. */
  tube(pts, radii, colour, what = 0, sides = 6, k = 1, knots = 0) {
    const many = Array.isArray(colour); let c = new THREE.Color(many ? 0 : colour); const b = this.pos.length / 3; const t = new THREE.Vector3(); const a = new THREE.Vector3(); const d = new THREE.Vector3(); let long = 0;
    pts.forEach((p, i) => { if (many) c = new THREE.Color(colour[i]); if (i) long += p.distanceTo(pts[i - 1]); t.copy(pts[Math.min(i + 1, pts.length - 1)]).sub(pts[Math.max(i - 1, 0)]).normalize(); a.set(0, 0, 1).cross(t); if (a.lengthSq() < 0.01) a.set(1, 0, 0); a.normalize(); d.crossVectors(t, a); for (let j = 0; j <= sides; j++) { const q = j / sides * 6.2832; const cx = Math.cos(q); const sx = Math.sin(q); const n = new THREE.Vector3(a.x * cx + d.x * sx, a.y * cx + d.y * sx, a.z * cx + d.z * sx); const r = radii[i] * (1 + knots * (Math.sin(q * 3 + i * 0.7) * 0.6 + Math.sin(q * 5 - i * 1.1) * 0.4)); this.pos.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); this.nor.push(n.x, n.y, n.z); this.col.push(c.r, c.g, c.b); this.wha.push(what, k); this.uv.push(j / sides, long); } });
    const w = sides + 1; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < sides; j++) { const o = b + i * w + j; this.idx.push(o, o + 1, o + w, o + 1, o + w + 1, o + w); } return this;
  }
  geo() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['color', this.col, 3], ['aWhat', this.wha, 2], ['uv', this.uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.idx); return g; }
  mesh(mat = paint) { const m = new THREE.Mesh(this.geo(), mat); m.frustumCulled = false; return m; }
}
