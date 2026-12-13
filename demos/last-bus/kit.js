// How the stop is lit: a very little cold light from the night all round, the street lamp pouring down onto the snow (with the shadows it casts), the small warm lantern the rabbit holds, and, when it comes, the bus.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;

let seed = 5;
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const R = (a, b) => a + (b - a) * rnd();
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const LAMP = V(-1.05, 3.35, 0.15); export const PANEL = V(0.95, 2.18, -0.1); export const LANTERN = V(1.34, 0.6, -0.36);
export const U = { uTime: { value: 0 }, uLamp: { value: LAMP }, uPanel: { value: PANEL }, uLan: { value: LANTERN }, uLanOn: { value: 1 }, uLampOn: { value: 1 }, uLanK: { value: 1 }, uBus: { value: V(40, 0, 2.65) }, uBusOn: { value: 0 }, uSh: { value: null }, uShM: { value: new THREE.Matrix4() }, uPass: { value: 0 } };
export const NOISE = /* glsl */`
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float h3(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  float fbm(vec3 p) { return vn(p) * .55 + vn(p * 2.1 + 3.) * .28 + vn(p * 4.3 + 7.) * .17; }`;
export const NIGHT = 'vec3(.115, .165, .170)';
export const LIGHT = /* glsl */`
  uniform highp sampler2D uSh; uniform mat4 uShM; uniform vec3 uLamp, uLan, uPanel, uBus; uniform float uTime, uPass, uLanOn, uLampOn, uLanK, uBusOn; ${NOISE}
  float shade(vec3 P) { vec4 q = uShM * vec4(P, 1.); vec3 s = q.xyz / q.w * .5 + .5; if (q.w <= 0. || max(abs(s.x - .5), abs(s.y - .5)) > .495) return 1.; float k = 0.; for (int i = 0; i < 5; i++) { float t = float(i); vec2 o = vec2(cos(t * 2.4), sin(t * 2.4)) * (t > 0. ? .0022 : 0.); k += step(s.z - .0004, texture2D(uSh, s.xy + o).r); } return k / 5.; }
  vec3 lit(vec3 b, vec3 N, vec3 P) {
    vec3 c = b * mix(vec3(.050, .075, .082), vec3(.085, .120, .125), N.y * .5 + .5);
    vec3 L = uLamp - P; float d = length(L); L /= d; float cone = smoothstep(.20, .62, L.y); c += b * vec3(.86, 1., .94) * max(0., dot(N, L)) * cone * 3.6 / (1. + d * d * .55) * shade(P + N * .03) * uLampOn;
    vec3 S = uPanel - P; float f = length(S); S /= f; c += b * vec3(.80, .95, .92) * (max(0., dot(N, S)) * .85 + .15) * smoothstep(.0, .5, S.y) * 1.7 / (1. + f * f * .9) * uLampOn;
    vec3 M = uLan - P; float e = length(M); M /= e; c += b * vec3(1., .46, .18) * (max(0., dot(N, M)) * .8 + .2) * .9 * uLanK / (1. + e * e * 7. / uLanK) * uLanOn;
    // the bus: warm light out of its windows, and two headlights pointing the way it goes (toward -x)
    if (uBusOn > 0.) { vec3 B = uBus + vec3(0., 1.3, 0.) - P; float bw = length(B); c += b * vec3(1., .52, .24) * (max(0., dot(N, B / bw)) * .7 + .3) * 1.5 / (1. + bw * bw * .4) * uBusOn;
      vec3 Hp = P - (uBus + vec3(-3.1, .55, 0.)); float hd = length(Hp); vec3 Hn = Hp / hd; c += b * vec3(.86, 1., .94) * smoothstep(.80, .95, -Hn.x) * (max(0., dot(N, -Hn)) * .6 + .4) * 7. / (1. + hd * hd * .10) * uBusOn; }
    return c; }
  vec3 air(vec3 c, vec3 P) { vec3 D = P - cameraPosition; float d = length(D); vec3 f = mix(${NIGHT}, vec3(.030, .046, .050), smoothstep(.02, .30, D.y / d)); return mix(c, f, smoothstep(9., 26., d) * .9); }`;
export const PLAIN = 0; export const SNOW = 1; export const METAL = 2; export const GLASS = 3; export const BARK = 4; export const GLOW = 5; export const FUR = 6; export const SIGN = 7;
const VERT = 'attribute vec3 color; attribute vec2 aWhat; varying vec3 vP, vN, vC, vO; varying vec2 vW, vUv; void main() { vC = color; vW = aWhat; vUv = uv; vO = position; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }';
export const paint = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: VERT, fragmentShader: `varying vec3 vP, vN, vC, vO; varying vec2 vW, vUv; ${LIGHT}
  void main() { if (uPass > .5) { gl_FragColor = vec4(1.); return; } vec3 N = normalize(vN), E = normalize(cameraPosition - vP); if (dot(N, E) < 0. && vW.x > .5 && vW.x < 1.5) N = -N; float w = vW.x; vec3 b = vC; vec3 c;
    if (w < .5) c = lit(b, N, vP);
    else if (w < 1.5) { float n = fbm(vP * vec3(1.2, 1., 1.2)); float m = vn(vP * 9.); b *= .80 + .22 * n + .10 * m; b *= 1. - .35 * smoothstep(.55, .75, fbm(vP * vec3(2.4, 1., 2.4) + 5.)) * vW.y; c = lit(b, normalize(N + vec3(m - .5, 0., vn(vP * 9. + 4.) - .5) * .35), vP); c += vec3(.5, .6, .55) * step(.985, h2(floor(vP.xz * 40.))) * .25; }
    else if (w < 2.5) { c = lit(b, N, vP); c += b * vec3(.6, .7, .65) * pow(max(0., dot(reflect(-E, N), normalize(uLamp - vP))), 12.) * .6; }
    else if (w < 3.5) { c = lit(b, N, vP) + vec3(.02, .035, .035); c += vec3(.25, .32, .30) * pow(max(0., dot(reflect(-E, N), normalize(uLamp - vP))), 30.) * 1.4; }
    else if (w < 4.5) { b *= .7 + .5 * vn(vP * vec3(8., 2., 8.)); c = lit(b, N, vP); }
    else if (w < 5.5) { c = b * mod(vW.y, 10.) * (vW.y > 10. ? 1. : vC.r > vC.g * 1.4 ? uLanOn : uLampOn); }
    else if (w < 6.5) { b *= .92 + .14 * vn(vO * 30.); c = lit(b, N, vP); float rim = pow(1. - max(0., dot(N, E)), 2.5); c += b * vec3(.20, .26, .26) * rim * .9 + b * .06; }
    else { vec2 g = vUv; float txt = step(.5, h2(floor(g * vec2(9., 7.)))) * step(.12, g.x) * step(g.x, .88) * step(.15, g.y) * step(g.y, .78); c = lit(mix(b, b * .35, txt), N, vP) + mix(b, b * .35, txt) * .22; }
    gl_FragColor = vec4(air(c, vP), 1.); }` });
const v3 = new THREE.Vector3(); const nm = new THREE.Matrix3(); const ONE = new THREE.Matrix4();
export const put = (x = 0, y = 0, z = 0, s = 1, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
export class Kit {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.wha = []; this.uv = []; this.idx = []; }
  add(geo, colour, m = ONE, what = 0, k = 0) {
    const p = geo.attributes.position; const n = geo.attributes.normal; const t = geo.attributes.uv; const b = this.pos.length / 3; nm.getNormalMatrix(m); const c = new THREE.Color(colour);
    for (let i = 0; i < p.count; i++) { v3.fromBufferAttribute(p, i).applyMatrix4(m); this.pos.push(v3.x, v3.y, v3.z); v3.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.nor.push(v3.x, v3.y, v3.z); this.col.push(c.r, c.g, c.b); this.wha.push(what, k); this.uv.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0); }
    const ix = geo.index; const e = ix ? ix.count : p.count; for (let i = 0; i < e; i++) this.idx.push(b + (ix ? ix.getX(i) : i)); return this;
  }
  ball(x, y, z, r, colour, what = 0, k = 0, s = [1, 1, 1], ry = 0, rx = 0, rz = 0, n = 20) { return this.add(new THREE.SphereGeometry(r, n, Math.max(8, n * 0.7 | 0)), colour, put(x, y, z, s, ry, rx, rz), what, k); }
  box(x, y, z, w, h, d, colour, what = 0, ry = 0, k = 0) { return this.add(new THREE.BoxGeometry(w, h, d), colour, put(x, y, z, 1, ry), what, k); }
  tube(pts, radii, colour, what = 0, sides = 10, k = 0) {
    const c = new THREE.Color(colour); const b = this.pos.length / 3; const t = new THREE.Vector3(); const a = new THREE.Vector3(); const d = new THREE.Vector3(); let long = 0;
    pts.forEach((p, i) => { if (i) long += p.distanceTo(pts[i - 1]); t.copy(pts[Math.min(i + 1, pts.length - 1)]).sub(pts[Math.max(i - 1, 0)]).normalize(); a.set(0, 1, 0).cross(t); if (a.lengthSq() < 0.01) a.set(1, 0, 0); a.normalize(); d.crossVectors(t, a); for (let j = 0; j <= sides; j++) { const q = j / sides * 6.2832; const cx = Math.cos(q); const sx = Math.sin(q); const n = new THREE.Vector3(a.x * cx + d.x * sx, a.y * cx + d.y * sx, a.z * cx + d.z * sx); const r = radii[i]; this.pos.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); this.nor.push(n.x, n.y, n.z); this.col.push(c.r, c.g, c.b); this.wha.push(what, k); this.uv.push(j / sides, long); } });
    const w = sides + 1; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < sides; j++) { const o = b + i * w + j; this.idx.push(o, o + 1, o + w, o + 1, o + w + 1, o + w); }
    // round caps so the rim line closes over the ends
    for (const e of [0, pts.length - 1]) this.ball(pts[e].x, pts[e].y, pts[e].z, radii[e], colour, what, k, [1, 1, 1], 0, 0, 0, 10);
    return this;
  }
  geo() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['color', this.col, 3], ['aWhat', this.wha, 2], ['uv', this.uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.idx); return g; }
  mesh() { const m = new THREE.Mesh(this.geo(), paint); m.frustumCulled = false; return m; }
}
