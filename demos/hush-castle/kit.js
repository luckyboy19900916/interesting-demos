// How this valley is lit: a blue moon from over the right shoulder of the hills, mist, and as many small warm lamps as there are.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;

let seed = 11;
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const R = (a, b) => a + (b - a) * rnd();
export const pick = (a) => a[Math.floor(rnd() * a.length)];
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const LAMPS = 16;
export const U = { uTime: { value: 0 }, uL: { value: V(0.50, 0.74, 0.22).normalize() }, uSh: { value: null }, uShM: { value: new THREE.Matrix4() }, uPass: { value: 0 }, uNight: { value: 1 }, uLamp: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -99, 0, 0)) } };
let lamps = 0; export const lamp = (x, y, z, k = 1) => { const v = U.uLamp.value[lamps++ % LAMPS]; v.set(x, y, z, k); return v; };
export const NOISE = /* glsl */`
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float h3(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  float fbm(vec3 p) { return vn(p) * .55 + vn(p * 2.1 + 3.) * .28 + vn(p * 4.3 + 7.) * .17; }`;
export const LIGHT = /* glsl */`
  uniform highp sampler2D uSh; uniform mat4 uShM; uniform vec3 uL; uniform float uTime, uPass, uNight; uniform vec4 uLamp[${LAMPS}]; ${NOISE}
  float shade(vec3 P) { vec3 s = (uShM * vec4(P, 1.)).xyz * .5 + .5; vec2 e = abs(s.xy - .5); if (max(e.x, e.y) > .495 || s.z > 1.) return 1.; float k = 0.; float a = h2(gl_FragCoord.xy) * 6.28; mat2 m = mat2(cos(a), sin(a), -sin(a), cos(a)); for (int i = 0; i < 8; i++) { float t = float(i); k += step(s.z - .0020, texture2D(uSh, s.xy + m * vec2(cos(t * 2.4), sin(t * 2.4)) * sqrt((t + .5) / 8.) * .0020).r); } return k / 8.; }
  vec3 mist(vec3 c, vec3 P) { float far = smoothstep(-1.5, -11., P.z) * smoothstep(5.2, .6, P.y - max(0., -P.z - 4.) * .25); float low = smoothstep(.9, -.5, P.y) * smoothstep(.40, .75, fbm(vec3(P.xz * .42, uTime * .03))) * .42; return mix(c, vec3(.30, .46, .78), clamp(far * .66 + low, 0., .85)); }
  vec3 lit(vec3 b, vec3 N, vec3 P, float wrap) { float d = max(0., (dot(N, uL) + wrap) / (1. + wrap)); vec3 c = b * (vec3(.42, .60, 1.00) * d * shade(P + N * .04) + mix(vec3(.13, .16, .34), vec3(.20, .29, .56), N.y * .5 + .5)); vec3 w = vec3(0.); for (int i = 0; i < ${LAMPS}; i++) { vec3 q = uLamp[i].xyz - P; float l = dot(q, q); if (l > 7. || uLamp[i].w <= 0.) continue; w += uLamp[i].w * max(0., .35 + .65 * dot(N, q) / sqrt(l + .01)) / (1. + l * 5.5); } c += (b * 1.0 + .03) * w * vec3(1.9, 1.0, .36); return mist(c, P); }`;
export const PLAIN = 0; export const STONE = 1; export const ROOF = 2; export const GLOW = 3; export const GROUND = 4; export const GOLD = 5; export const FUR = 6; export const WOOD = 7; export const FLAT = 8; export const QUILT = 9;
const VERT = 'attribute vec3 color; attribute vec2 aWhat; varying vec3 vP, vN, vC, vO; varying vec2 vW, vUv; void main() { vC = color; vW = aWhat; vUv = uv; vO = position; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }';
export const paint = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: VERT, fragmentShader: `varying vec3 vP, vN, vC, vO; varying vec2 vW, vUv; ${LIGHT}
  vec3 cobble(vec2 p) { vec2 i = floor(p), f = fract(p); float d1 = 9., d2 = 9.; float id = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec2 o = vec2(h2(i + g), h2(i + g + 41.)) * .7 + .15; float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; id = h2(i + g + 7.); } else if (d < d2) d2 = d; } return vec3(d2 - d1, id, d1); }
  void main() { if (uPass > .5) { gl_FragColor = vec4(1.); return; } vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.) N = -N; float w = vW.x; vec3 b = vC; vec3 c;
    if (w < .5) c = lit(b, N, vP, .25);
    else if (w < 1.5) { float row = vP.y * 7.2; float u = vUv.x * vW.y + step(1., mod(row, 2.)) * .5; vec2 id = vec2(floor(u), floor(row)); vec2 f = vec2(fract(u), fract(row)); float m = smoothstep(.0, .10, f.x) * smoothstep(1., .90, f.x) * smoothstep(.0, .14, f.y) * smoothstep(1., .86, f.y); b *= .74 + .34 * h2(id) + .14 * fbm(vP * 6.); b *= mix(.62, 1., m); c = lit(b, N, vP, .25); }
    else if (w < 2.5) { float row = vO.y * 8.; float f = fract(row); float u = vUv.x * vW.y + step(1., mod(floor(row), 2.)) * .5; b *= .78 + .36 * h2(vec2(floor(u), floor(row))); b *= .62 + .38 * smoothstep(.0, .35, f); b *= .80 + .20 * smoothstep(.04, .14, abs(fract(u) - .5) < .46 ? 1. : 0.); c = lit(b, N, vP, .3); }
    // his window is the one that shines 1.25, and is put out at the end
    else if (w < 3.5) { c = vC * vW.y * (abs(vW.y - 1.25) < .001 ? uNight : 1.); }
    else if (w < 4.5) { float d = vW.y; float n = fbm(vP * 1.2); float g = fbm(vP * 7.); vec3 grass = mix(vec3(.135, .27, .25), vec3(.25, .41, .31), smoothstep(.30, .70, n)); grass = mix(grass, vec3(.30, .36, .30), smoothstep(.60, .80, fbm(vP * .7 + 9.)) * .6); grass *= .66 + .68 * g; grass *= 1. - .35 * smoothstep(.95, .50, d);
      vec3 st = cobble(vP.xz * vec2(4.6, 5.4)); vec3 stone = vec3(.60, .64, .74) * (.72 + .42 * st.y) * mix(.40, 1., smoothstep(.02, .16, st.x)); N = normalize(N + vec3(h2(vec2(st.y, 1.)) - .5, 0., h2(vec2(st.y, 2.)) - .5) * .30); stone = mix(stone, vec3(.34, .44, .40), smoothstep(.52, .70, fbm(vP * 2.2 + 3.)) * .5); float k = smoothstep(.56, .50, d + (fbm(vP * 4.) - .5) * .16); float curb = smoothstep(.07, .03, abs(d - .54 + (fbm(vP * 3.) - .5) * .06)); b = mix(grass, stone, k); b = mix(b, vec3(.72, .77, .86) * (.75 + .4 * st.y), curb * .8); c = lit(b, mix(normalize(vN), N, k), vP, .25); }
    else if (w < 5.5) { c = lit(b * 1.1, N, vP, .2); vec3 h = normalize(uL + V); c += vec3(.9, .95, 1.1) * pow(max(0., dot(N, h)), 24.) * .5; vec3 r = reflect(-V, N); c += vec3(1., .62, .22) * smoothstep(.2, .9, r.y * .5 + .5) * .12; }
    else if (w < 6.5) { vec3 j = vec3(vn(vO * 26.), vn(vO * 26. + 7.), vn(vO * 26. + 13.)) - .5; b *= .84 + .32 * vn(vO * vec3(20., 12., 20.)); c = lit(b * .95, normalize(N + j * .5), vP, .5) + b * vec3(.16, .13, .12); float rim = pow(1. - max(0., dot(N, V)), 2.4); c += b * vec3(.55, .80, 1.3) * rim * .55; }
    else if (w < 7.5) { b *= .68 + .5 * fbm(vec3(vO.x * 16., vO.y * 3., vO.z * 16.)); c = lit(b, N, vP, .25); }
    else if (w < 8.5) c = vC;
    else { vec2 u = vUv * vec2(7., 5.); vec2 id = floor(u); float ch = mod(id.x + id.y, 2.); b = mix(b, b * .55 + vec3(.40, .36, .30), ch * .8); b *= .82 + .18 * smoothstep(.0, .12, min(min(fract(u.x), 1. - fract(u.x)), min(fract(u.y), 1. - fract(u.y)))); c = lit(b, N, vP, .5) + b * vec3(.10, .09, .08); }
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
