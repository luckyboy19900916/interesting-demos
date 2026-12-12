// How this table is lit: late sun from the left through the leaves of some tree that cannot be seen.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;

let seed = 31;
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const R = (a, b) => a + (b - a) * rnd();
export const pick = (a) => a[Math.floor(rnd() * a.length)];
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** `uFlip` is -1 while the things on the tray are being drawn upside down, for the lacquer to give back. */
export const U = { uTime: { value: 0 }, uL: { value: V(-0.56, 0.70, 0.44).normalize() }, uSh: { value: null }, uShM: { value: new THREE.Matrix4() }, uPass: { value: 0 }, uFlip: { value: 1 }, uDusk: { value: 0 }, uWake: { value: 1 }, uLamp: { value: V(0, 0, 0) }, uMoon: { value: 0 } };
export const NOISE = /* glsl */`
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float h3(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  float fbm(vec3 p) { return vn(p) * .55 + vn(p * 2.1 + 3.) * .28 + vn(p * 4.3 + 7.) * .17; }`;
export const LIGHT = /* glsl */`
  uniform highp sampler2D uSh; uniform mat4 uShM; uniform vec3 uL, uLamp; uniform float uTime, uPass, uFlip, uDusk, uWake, uMoon; ${NOISE}
  float shade(vec3 P) { vec3 s = (uShM * vec4(P, 1.)).xyz * .5 + .5; vec2 e = abs(s.xy - .5); if (max(e.x, e.y) > .495 || s.z > 1.) return 1.; float k = 0.; float a = h2(gl_FragCoord.xy) * 6.28; mat2 m = mat2(cos(a), sin(a), -sin(a), cos(a)); for (int i = 0; i < 12; i++) { float t = float(i); k += step(s.z - .0026, texture2D(uSh, s.xy + m * vec2(cos(t * 2.4), sin(t * 2.4)) * sqrt((t + .5) / 12.) * .0042).r); } return k / 12.; }
  float leafy = 1.;
  // leaves, as their shadows fall
  float leaves(vec3 P) { vec2 q = P.xz - uL.xz / uL.y * P.y; q += vec2(sin(uTime * .5 + q.y), cos(uTime * .4 + q.x)) * .05; float mask = smoothstep(.36, .62, vn(vec3(q * .30 + 2.7, 4.)) ); float s = 0.; vec2 p = q * 1.25; vec2 i = floor(p), f = fract(p); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec2 id = i + g; vec2 d = g + vec2(h2(id), h2(id + 17.)) - f; float an = .6 + (h2(id + 5.) - .5) * 1.8; d = mat2(cos(an), sin(an), -sin(an), cos(an)) * d; d.y /= max(.1, 1. - abs(d.x) * 1.1); s = max(s, smoothstep(1.25, .55, length(d / vec2(.56, .17)))); } return 1. - s * mask * .62 * leafy; }
  vec3 lit(vec3 b, vec3 N, vec3 P, float wrap) { vec3 Q = vec3(P.x, P.y * uFlip, P.z); vec3 M = vec3(N.x, N.y * uFlip, N.z); float d = max(0., (dot(M, uL) + wrap) / (1. + wrap)); float s = shade(Q + M * .045) * leaves(Q); vec3 sun = mix(mix(vec3(1.02, .86, .70), vec3(1.10, .58, .34), smoothstep(0., .45, uDusk)), vec3(.32, .38, .58), smoothstep(.40, .95, uDusk)); vec3 sky = mix(mix(vec3(.41, .35, .36), vec3(.54, .50, .51), M.y * .5 + .5), mix(vec3(.21, .23, .34), vec3(.29, .32, .45), M.y * .5 + .5), smoothstep(.25, .95, uDusk)); vec3 c = b * (sun * d * s + sky); return c; }`;
export const PLAIN = 0; export const PAPER = 1; export const TILE = 2; export const WALL = 3; export const WOOD = 4; export const STONE = 5; export const GLOW = 6; export const SCREEN = 7; export const TABLE = 8; export const GLAZE = 9;
const VERT = 'attribute vec3 color; attribute vec2 aWhat; varying vec3 vP, vN, vC, vO; varying vec2 vW, vUv; void main() { vC = color; vW = aWhat; vUv = uv; vO = position; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }';
export const paint = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: VERT, fragmentShader: `varying vec3 vP, vN, vC, vO; varying vec2 vW, vUv; ${LIGHT}
  void main() { if (uFlip < 0. && vP.y > .0) discard; if (uPass > .5) { gl_FragColor = vec4(1.); return; } vec3 N = normalize(vN), E = normalize(cameraPosition - vP); if (dot(N, E) < 0.) N = -N; float w = vW.x; vec3 b = vC; vec3 c;
    if (w < .5) c = lit(b, N, vP, .3);
    else if (w < 1.5) { leafy = .45; vec2 u = vUv; float n = fbm(vec3(u * vec2(9., 4.), 1.)); float ink = smoothstep(.50, .98, u.x + (n - .5) * .55 - (1. - u.y) * .18); b = mix(vec3(.96, .86, .72), vec3(.94, .62, .44), smoothstep(.15, .72, u.x + (n - .5) * .4)); for (int i = 0; i < 3; i++) { float k = float(i); float hh = .62 - k * .16 + .34 * (vn(vec3(u.x * (9. + k * 2.), k, 3.)) - .5) + .06 * vn(vec3(u.x * 40., k, 1.)); b = mix(b, mix(vec3(.62, .64, .56), vec3(.40, .52, .48), k * .5), smoothstep(.012, -.012, u.y - hh) * smoothstep(hh - .42, hh, u.y) * .42 * smoothstep(.80, .35, u.x)); } b = mix(b, vec3(.86, .26, .18), ink * .92); b *= .93 + .12 * fbm(vec3(u * vec2(60., 30.), 3.)); b += vec3(.5, .34, .10) * step(.985, h2(floor(u * vec2(150., 60.)))) * .7; b *= 1. - .25 * smoothstep(.97, 1., u.y); c = lit(b, N, vP, .5); c += b * vec3(.10, .04, .02); }
    else if (w < 2.5) { float x = vUv.x * vW.y; float f = abs(fract(x) - .5) * 2.; b *= .45 + .75 * smoothstep(.0, .75, 1. - f); float row = fract(vUv.y * 9. + step(.5, f) * .5); b *= .82 + .18 * smoothstep(.0, .3, row); b *= .85 + .3 * h2(floor(vec2(x, vUv.y * 9.))); c = lit(b, normalize(N + vec3((fract(x) - .5) * .9, 0., 0.)), vP, .25); }
    else if (w < 3.5) { b *= .90 + .14 * fbm(vO * 4.); b = mix(b, b * vec3(.72, .68, .62), smoothstep(.30, .0, vO.y) * .8 * fbm(vO * 7.)); c = lit(b, N, vP, .3); }
    else if (w < 4.5) { b *= .66 + .5 * fbm(vec3(vUv.x * 9., vUv.y * 2., vO.x * 2. + vO.z * 2.)); c = lit(b, N, vP, .25); vec3 h = normalize(uL + E); c += vec3(1., .85, .66) * pow(max(0., dot(N, h)), 30.) * .20; }
    else if (w < 5.5) { float n = fbm(vO * 5.); b *= .66 + .55 * n; b = mix(b, vec3(.40, .46, .30), smoothstep(.50, .72, fbm(vO * 3. + 5.) + N.y * .12) * .7); c = lit(b, N, vP, .3); }
    else if (w < 6.5) { float g = floor(vW.y / 10.); float k = vW.y - g * 10.; float on = g < .5 ? uWake : g < 1.5 ? uLamp.x : g < 2.5 ? uLamp.y : uLamp.z; c = mix(lit(b * vec3(.62, .58, .52), N, vP, .3), b * k * (1. + uDusk * .55), on); }
    else if (w < 7.5) { leafy = .22; vec2 u = vUv; float gx = u.x + vW.y; b = mix(vec3(.86, .72, .48), vec3(.96, .86, .66), smoothstep(.2, .7, u.y)); b *= .95 + .10 * fbm(vec3(gx * 9., u.y * 20., 2.)); float sun = length((vec2(gx, u.y) - vec2(2.30, .865 - uDusk * .30)) * vec2(1., 2.55)); float moon = length((vec2(gx, u.y) - vec2(1.30, .875)) * vec2(1., 2.55)); b = mix(b, vec3(.84, .30, .20), smoothstep(.172, .164, sun) * smoothstep(.79, .84, u.y + .02 * vn(vec3(gx * 9., 1., 1.)))); for (int i = 0; i < 5; i++) { float k = float(i); float x = gx * .9 + k * 3.7; float hh = .80 - k * .105 + .20 * (vn(vec3(x * 1.9, k, 1.)) - .5) + .07 * (vn(vec3(x * 5., k, 2.)) - .5) + .020 * vn(vec3(x * 16., k, 3.)); vec3 hill = mix(vec3(.64, .70, .60), vec3(.20, .38, .36), k / 4.); b = mix(b, hill, smoothstep(.004, -.004, u.y - hh) * smoothstep(hh - .20, hh + .01, u.y) * .94); } b = mix(b, b * .9, step(.5, fract(u.x * 40.)) * .05); c = lit(b, N, vP, .4); c += vec3(1., .94, .78) * (smoothstep(.125, .117, moon) * .85 + exp(-moon * 10.) * .18) * uMoon * smoothstep(.0, .02, u.y - .80 + .03 * moon); }
    else if (w < 8.5) { float n = fbm(vec3(vP.xz * .7, 2.)); float v = abs(fbm(vec3(vP.xz * vec2(.30, .8) + n * .7, 5.)) - .47); b = vec3(.84, .60, .52) * (.94 + .10 * n); b = mix(b, vec3(.56, .34, .34), smoothstep(.030, .0, v) * .30); b *= .97 + .05 * vn(vec3(vP.xz * 24., 1.)); c = lit(b, N, vP, .3); float far = smoothstep(-5., -22., vP.z); c = mix(c, mix(vec3(.90, .68, .58), vec3(.22, .22, .33), smoothstep(.25, .95, uDusk)), far * .8); }
    else { c = lit(b, N, vP, .3); vec3 h = normalize(uL + E); c += vec3(1., .95, .86) * pow(max(0., dot(N, h)), 46.) * .55; c += vec3(.8, .9, .85) * pow(1. - max(0., dot(N, E)), 3.) * .22; }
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
