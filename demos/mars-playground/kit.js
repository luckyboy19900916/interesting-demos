// How the playground is built and lit: one warm lamp with a heart in it, real shadows from it, and a little cold light from far away.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;

let seed = 8;
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const R = (a, b) => a + (b - a) * rnd();
export const pick = (a) => a[Math.floor(rnd() * a.length)];
export const U = { uTime: { value: 0 }, uLamp: { value: new THREE.Vector3(0, 3, 0) }, uPow: { value: 1 }, uSh: { value: null }, uShM: { value: new THREE.Matrix4() } };
export const NOISE = /* glsl */`
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { return vn(p) * .5 + vn(p * 2.1 + 3.) * .27 + vn(p * 4.3 + 7.) * .15 + vn(p * 8.9 + 1.) * .08; }
  vec4 stones(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; vec2 g, id; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)); vec2 c = o + .5 + .38 * (vec2(h2(i + o), h2(i + o + 57.)) - .5) * 2. - f; float l = length(c); if (l < a) { b = a; a = l; g = c; id = i + o; } else if (l < b) b = l; } return vec4(g, b - a, h2(id + 3.)); }`;
export const LIGHT = /* glsl */`
  uniform highp sampler2D uSh; uniform mat4 uShM; uniform vec3 uLamp; uniform float uTime, uPow; ${NOISE}
  float shade(vec3 P) { vec4 q = uShM * vec4(P, 1.); if (q.w < .3) return 1.; vec3 s = q.xyz / q.w * .5 + .5; vec2 e = abs(s.xy - .5); float out_ = smoothstep(.44, .5, max(e.x, e.y)); if (out_ >= 1.) return 1.; float b = s.z - .00045 - .0012 / q.w; float k = 0.; float r = .0016 + .0009 * q.w; float a = h2(gl_FragCoord.xy) * 6.28; mat2 m = mat2(cos(a), sin(a), -sin(a), cos(a));
    for (int i = 0; i < 9; i++) { float t = float(i); vec2 o = m * vec2(cos(t * 2.4), sin(t * 2.4)) * sqrt((t + .5) / 9.) * r; k += step(b, texture2D(uSh, s.xy + o).r); } return mix(k / 9., 1., out_); }
  vec3 lit(vec3 base, vec3 N, vec3 P, float gl, float ks, float wrap) {
    vec3 l = uLamp - P; float d = length(l); l /= d; vec3 V = normalize(cameraPosition - P); float n = dot(N, l); float ndl = max(0., (n + wrap) / (1. + wrap)); float s = shade(P + N * .035); float att = uPow * 17.5 / (9.2 + d * d * .58); vec3 warm = mix(vec3(1., .64, .32), vec3(1., .50, .22), smoothstep(1., 5., d));
    vec3 c = base * (warm * ndl * att * s + warm * .085 * att * (.6 + .4 * N.y) + mix(vec3(.030, .014, .016), vec3(.030, .032, .058), N.y * .5 + .5));
    c += base * vec3(.10, .13, .23) * max(0., dot(N, normalize(vec3(-.55, .35, .55)))); c += vec3(.08, .13, .26) * pow(1. - max(dot(N, V), 0.), 4.) * .35 * max(0., dot(N, normalize(vec3(-.7, .1, .2))));
    vec3 h = normalize(l + V); c += warm * ks * pow(max(dot(N, h), 0.), gl) * att * s; return c;
  }`;
const VERT = 'attribute vec3 color; attribute vec2 aWhat; varying vec3 vP, vN, vC; varying vec2 vW, vUv; void main() { vC = color; vW = aWhat; vUv = uv; mat4 M = modelMatrix; vec4 w = M * vec4(position, 1.); vP = w.xyz; vN = mat3(M) * normal; gl_Position = projectionMatrix * viewMatrix * w; }';
export const PLAIN = 0; export const SAND = 1; export const ROCK = 2; export const METAL = 3; export const PANEL = 4; export const CLOTH = 5; export const GLOW = 6; export const PLANK = 7;
export const paint = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: VERT, fragmentShader: `varying vec3 vP, vN, vC; varying vec2 vW, vUv; ${LIGHT}
  void main() { vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vP); float w = vW.x; if (dot(N, V) < 0.) N = -N; vec3 base = vC; vec2 q = abs(N.y) > .7 ? vP.xz : abs(N.x) > .7 ? vP.zy : vP.xy; vec3 c;
    if (w > 5.5 && w < 6.5) { gl_FragColor = vec4(vC * vW.y, 1.); return; }
    if (w > .5 && w < 1.5) { vec2 p = vP.xz; float e = .06; float warp = fbm(p * .9) * 2.2; vec2 g = vec2(0.); float a0 = fbm(p * 1.1) * .5 + vn(p * 7.) * .05; g.x = fbm((p + vec2(e, 0.)) * 1.1) * .5 + vn((p + vec2(e, 0.)) * 7.) * .05 - a0; g.y = fbm((p + vec2(0., e)) * 1.1) * .5 + vn((p + vec2(0., e)) * 7.) * .05 - a0; float rip = cos((p.x * .75 + p.y * .65 + warp) * 13.) * .20 * smoothstep(.35, .65, fbm(p * .7 + 5.)); N = normalize(N - vec3(g.x / e + rip * .75, 0., g.y / e + rip * .65) * .62);
      base *= .86 + .26 * fbm(p * 2.2 + 2.); base = mix(base, base * vec3(.72, .56, .50), smoothstep(.55, .8, fbm(p * .8 + 11.)) * .6); base *= .92 + .16 * h2(floor(p * 110.));
      float slab = smoothstep(3.05, 3.35, p.x + p.y + fbm(p * 1.3) * 1.3); if (slab > 0.) { vec4 t = stones(p * 1.25 + .3); float gap = smoothstep(.05, .13, t.z - fbm(p * 5.) * .07); float cover = slab * gap * smoothstep(.40, .56, fbm(p * 1.1 + 21.) + slab * .28); vec3 Ns = normalize(vec3((t.w - .5) * .16 + t.x * .06, 1., (fract(t.w * 7.) - .5) * .16 + t.y * .06) + vec3(fbm(p * 14.) - .5, 0., fbm(p * 14. + 9.) - .5) * .5); N = normalize(mix(N, Ns, cover)); base = mix(base, vec3(.58, .43, .36) * (.65 + .5 * t.w) * (.7 + .5 * fbm(p * 6.)), cover); base *= 1. - .6 * slab * (1. - gap) * smoothstep(.0, .05, t.z); }
      c = lit(base, N, vP, 14., .02, .12); c.g *= 1. - .16 * smoothstep(.3, 1.1, c.r); float sp = step(.9945, h2(floor(p * 70.))); vec3 l = uLamp - vP; c += sp * vec3(1., .72, .42) * .9 * shade(vP + N * .03) / (1. + dot(l, l) * .18); }
    else if (w > 1.5 && w < 2.5) { float n = fbm(q * vec2(2.2, 4.5) + fbm(q * 1.2) * 2.); base *= .45 + 1.0 * n; base *= mix(1., .6, smoothstep(.1, .0, abs(fract(vP.y * 2.3 + fbm(q * .9) * 1.2) - .5) - .06)); vec3 d = vec3(fbm(q * 5.) - .5, fbm(q * 5. + 7.) - .5, fbm(q * 5. + 13.) - .5); N = normalize(N + d * 1.0); c = lit(base, N, vP, 10., .03, 0.); }
    else if (w > 2.5 && w < 3.5) { float r = smoothstep(.50, .72, fbm(q * 5. + vP.z * 2.) + (vW.y - .5) * .4); base = mix(base, vec3(.24, .10, .05), r * .75); c = lit(base, N, vP, mix(60., 12., r), mix(.22, .05, r), 0.); }
    else if (w > 3.5 && w < 4.5) { float n = fbm(q * 2.2 + vP.z); base *= .60 + .65 * n; base = mix(base, vec3(.40, .17, .08), smoothstep(.45, .70, fbm(q * 1.5 + 4.)) * .7); base *= .88 + .2 * vn(vec2(q.x * 22., q.y * 2.)); c = lit(base, N, vP, 22., .10, .05); }
    else if (w > 4.5 && w < 5.5) { base *= .93 + .12 * vn(q * 16.); c = lit(base, N, vP, 18., .07, .25); c += base * vec3(.13, .115, .12) * (.35 + .65 * max(0., dot(N, V))); c += base * max(0., vW.y - 1.) * (.45 + .55 * max(0., dot(N, V))); }
    else if (w > 6.5) { float x = q.x / .14; base *= (.65 + .55 * vn(vec2(q.x * 26., q.y * 26. / 12.))) * (.85 + .3 * h2(vec2(floor(x), 2.))); c = lit(base, N, vP, 16., .06, .05); }
    else { base *= .86 + .28 * vn(q * 9.); c = lit(base, N, vP, 20., .06, .1); }
    gl_FragColor = vec4(c, 1.); }` });

const v3 = new THREE.Vector3(); const nm = new THREE.Matrix3(); const ONE = new THREE.Matrix4();
export const put = (x = 0, y = 0, z = 0, s = 1, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
export class Kit {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.wha = []; this.uv = []; this.idx = []; this.base = ONE; }
  add(geo, colour, m = ONE, what = 0, k = 1) {
    const M = this.base.clone().multiply(m); const p = geo.attributes.position; const n = geo.attributes.normal; const t = geo.attributes.uv; const b = this.pos.length / 3; nm.getNormalMatrix(M); const c = new THREE.Color(colour);
    for (let i = 0; i < p.count; i++) { v3.fromBufferAttribute(p, i).applyMatrix4(M); this.pos.push(v3.x, v3.y, v3.z); v3.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.nor.push(v3.x, v3.y, v3.z); this.col.push(c.r, c.g, c.b); this.wha.push(what, k); this.uv.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0); }
    const ix = geo.index; const e = ix ? ix.count : p.count; for (let i = 0; i < e; i++) this.idx.push(b + (ix ? ix.getX(i) : i)); return this;
  }
  /** A box: the middle of its foot at x, y, z. */
  box(x, y, z, w, h, d, colour, what = 0, k = 1, ry = 0) { return this.add(new THREE.BoxGeometry(w, h, d), colour, put(x, y + h / 2, z, 1, ry), what, k); }
  /** The same from edge to edge. */
  slab(x0, x1, y0, y1, z0, z1, colour, what = 0, k = 1) { return this.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, colour, what, k); }
  cyl(x, y, z, r, h, colour, what = 0, k = 1, r1 = r, n = 12) { return this.add(new THREE.CylinderGeometry(r1, r, h, n), colour, put(x, y + h / 2, z), what, k); }
  ball(x, y, z, r, colour, what = 0, k = 1, s = [1, 1, 1], n = 10) { return this.add(new THREE.SphereGeometry(r, n, Math.max(5, n * 0.7 | 0)), colour, put(x, y, z, s), what, k); }
  rod(a, b, r, colour, what = 0, k = 1, n = 5, r1 = r) { const A = new THREE.Vector3(...a); const B = new THREE.Vector3(...b); const l = A.distanceTo(B); const g = new THREE.CylinderGeometry(r1, r, l, n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); g.translate(...A.add(B).multiplyScalar(0.5).toArray()); return this.add(g, colour, ONE, what, k); }
  geo() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['color', this.col, 3], ['aWhat', this.wha, 2], ['uv', this.uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.idx); return g; }
  mesh(mat = paint) { const m = new THREE.Mesh(this.geo(), mat); m.frustumCulled = false; return m; }
  /** A tapering stick through the given points; it is told how far round and how far along it is, for bark. */
  tube(pts, radii, colour, what = 0, sides = 6, k = 1, knots = 0) {
    const c = new THREE.Color(colour); const b = this.pos.length / 3; const t = new THREE.Vector3(); const a = new THREE.Vector3(); const d = new THREE.Vector3(); let long = 0;
    pts.forEach((p, i) => { if (i) long += p.distanceTo(pts[i - 1]); t.copy(pts[Math.min(i + 1, pts.length - 1)]).sub(pts[Math.max(i - 1, 0)]).normalize(); a.set(0, 0, 1).cross(t); if (a.lengthSq() < 0.01) a.set(1, 0, 0); a.normalize(); d.crossVectors(t, a); for (let j = 0; j <= sides; j++) { const q = j / sides * 6.2832; const cx = Math.cos(q); const sx = Math.sin(q); const n = new THREE.Vector3(a.x * cx + d.x * sx, a.y * cx + d.y * sx, a.z * cx + d.z * sx); const r = radii[i] * (1 + knots * (Math.sin(q * 5 + i * 0.5) * 0.6 + Math.sin(q * 9 - i * 0.8) * 0.4)); this.pos.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); this.nor.push(n.x, n.y, n.z); this.col.push(c.r, c.g, c.b); this.wha.push(what, k); this.uv.push(j / sides, long); } });
    const w = sides + 1; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < sides; j++) { const o = b + i * w + j; this.idx.push(o, o + 1, o + w, o + 1, o + w + 1, o + w); } return this;
  }
}
