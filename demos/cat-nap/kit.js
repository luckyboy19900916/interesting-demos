// How the room is lit: warm light all round, thrown back by the wooden floor, and one square of sun that falls through a skylight with four by four panes.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;

let seed = 11;
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const R = (a, b) => a + (b - a) * rnd();
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// the sun square: its top-left corner and the size of one pane, as they land on the rug
export const CELL = 1; export const GX = -2; export const GZ = -2.9; export const RUG_Y = 0.05;
export const U = { uTime: { value: 0 }, uL: { value: V(-0.55, 1, -0.70).normalize() }, uSh: { value: null }, uShM: { value: new THREE.Matrix4() }, uPass: { value: 0 }, uSun: { value: 1 }, uGrid: { value: new THREE.Vector4(GX, GZ, CELL, RUG_Y) } };
export const NOISE = /* glsl */`
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float h3(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  float fbm(vec3 p) { return vn(p) * .55 + vn(p * 2.1 + 3.) * .28 + vn(p * 4.3 + 7.) * .17; }`;
export const LIGHT = /* glsl */`
  uniform highp sampler2D uSh; uniform mat4 uShM; uniform vec3 uL; uniform float uTime, uPass, uSun; uniform vec4 uGrid; ${NOISE}
  float shade(vec3 P) { vec3 s = (uShM * vec4(P, 1.)).xyz * .5 + .5; vec2 e = abs(s.xy - .5); if (max(e.x, e.y) > .495 || s.z > 1.) return 1.; float k = 0.; float a = h2(gl_FragCoord.xy) * 6.28; mat2 m = mat2(cos(a), sin(a), -sin(a), cos(a)); for (int i = 0; i < 8; i++) { float t = float(i); k += step(s.z - .0016, texture2D(uSh, s.xy + m * vec2(cos(t * 2.4), sin(t * 2.4)) * sqrt((t + .5) / 8.) * .0024).r); } return k / 8.; }
  // where the point's ray to the sun goes through the skylight, in panes; the frame between the panes casts thin lines
  vec2 pane(vec3 P) { return (P.xz - uL.xz / uL.y * (P.y - uGrid.w) - uGrid.xy) / uGrid.z; }
  float sky(vec3 P) { vec2 g = pane(P); float soft = .035 + max(0., P.y - uGrid.w) * .02; vec2 f = abs(fract(g) - .5); float bar = smoothstep(.5 - .03 - soft, .5 - .03 + soft * .3, max(f.x, f.y)); vec2 o = abs(g - 2.) - 2.; float out_ = smoothstep(-.02, soft * 1.5, max(o.x, o.y)); return (1. - max(bar * .92, out_)) * uSun; }
  // a tall window somewhere above the top of the picture throws its panes, leaning, across the floor there
  float panes(vec2 o) { vec2 g = vec2(o.x - o.y * .62, o.y) / vec2(1.3, 1.1); vec2 f = abs(fract(g) - .5); float bar = smoothstep(.43, .45, max(f.x, f.y)); vec2 e = abs(g - vec2(2.5, 1.5)) - vec2(2.5, 1.5); return 1. - max(bar * .9, smoothstep(-.03, .05, max(e.x, e.y))); }
  float win(vec3 P) { vec2 G = P.xz - uL.xz / uL.y * (P.y - uGrid.w) - (uGrid.xy - vec2(-2., -2.9)); return max(panes(G - vec2(-5.4, -7.9)), panes(G - vec2(-12.6, -3.3))) * uSun; }
  float sun(vec3 P) { return max(sky(P), win(P) * .8); }
  float near(vec3 P) { vec2 o = abs(pane(P) - 2.) - 2.; float d = max(o.x, o.y); return d < 0. ? .45 : exp(-d * .9); }
  vec3 room(vec3 N, vec3 P) { vec3 a = mix(vec3(.70, .48, .38), vec3(.90, .68, .54), N.y * .5 + .5); return a * (1. + near(P) * .22 * uSun); }
  vec3 lit(vec3 b, vec3 N, vec3 P, float soft) { float d = dot(N, uL); float band = smoothstep(-.05 - soft, .12 + soft, d); float s = shade(P + N * .02) * sun(P); vec3 c = b * room(N, P); c += vec3(.40, .33, .20) * mix(b, vec3(1.), .10) * band * s; return c; }`;
export const PLAIN = 0; export const FLOOR = 1; export const RUG = 2; export const WOOD = 3; export const LEAF = 4; export const FUR = 5; export const EYE = 6; export const CLOTH = 7; export const POT = 8; export const INK = 9;
const VERT = 'attribute vec3 color; attribute vec2 aWhat; varying vec3 vP, vN, vC, vO; varying vec2 vW, vUv; void main() { vC = color; vW = aWhat; vUv = uv; vO = position; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }';
export const paint = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: VERT, fragmentShader: `varying vec3 vP, vN, vC, vO; varying vec2 vW, vUv; ${LIGHT}
  vec3 fur(vec3 b, float p, vec3 o) {
    if (p < .5) return b;
    if (p < 1.5) { float s = sin(o.z * 26. + fbm(o * 3.) * 4. + abs(o.x) * 3.); return mix(b, b * vec3(.62, .62, .68), smoothstep(.55, .8, s)); }
    if (p < 2.5) { float n = fbm(o * 2.0 + 4.); vec3 c = mix(b, vec3(.93, .52, .20), smoothstep(.60, .63, n)); return mix(c, vec3(.18, .15, .14), smoothstep(.62, .65, fbm(o * 2.3 + 17.))); }
    if (p < 3.5) { float s = sin(o.z * 22. + fbm(o * 3.) * 4. + abs(o.x) * 4.); return mix(b, b * vec3(.82, .58, .40), smoothstep(.3, .6, s)); }
    return b; }
  void main() { if (uPass > .5) { gl_FragColor = vec4(1.); return; } vec3 N = normalize(vN), E = normalize(cameraPosition - vP); if (dot(N, E) < 0.) N = -N; float w = vW.x; vec3 b = vC; vec3 c;
    if (w < .5) c = lit(b, N, vP, .1);
    else if (w < 1.5) { float x = (vP.x + 40.) / .62; float ix = floor(x); float fx = fract(x); float z = vP.z / 3.4 + h2(vec2(ix, 3.)) * 7.; float iz = floor(z); float fz = fract(z);
      b *= .90 + .16 * h2(vec2(ix, iz)); b *= .93 + .10 * vn(vec3(fx * 6., vP.z * .9, ix)) + .05 * vn(vec3(fx * 30., vP.z * 6., ix));
      b *= 1. - .30 * (1. - smoothstep(.0, .035, min(fx, 1. - fx))) - .25 * (1. - smoothstep(.0, .012, min(fz, 1. - fz)) * 1.); c = lit(b, N, vP, .1); }
    else if (w < 2.5) { vec2 q = vP.xz - vec2(0., .1); vec2 e = abs(q) - vec2(2.75, 3.5); float rim = max(e.x, e.y);
      float v = q.y * 1.15 + abs(fract(q.x / 1.1) - .5) * 1.1; float stripe = smoothstep(.46, .54, abs(fract(v / 1.1) - .5) * 2.);
      b = mix(b, vec3(1., .80, .80), stripe * .85); b = mix(b, vec3(1., .82, .82), smoothstep(-.42, -.38, rim) * .9); b = mix(b, vec3(.98, .58, .64), smoothstep(-.20, -.16, rim));
      b *= .92 + .12 * vn(vP * 40.) + .06 * vn(vP * 9.); c = lit(b, N, vP, .1); }
    else if (w < 3.5) { b *= .80 + .30 * fbm(vec3(vUv.x * 3., vUv.y * 14., vO.x + vO.z)); c = lit(b, N, vP, .15); }
    else if (w < 4.5) { float n = vn(vO * 6.); b *= .82 + .30 * n; c = lit(b, N, vP, .35); c += b * vec3(.5, .6, .2) * pow(max(0., dot(-E, uL)), 3.) * .2; }
    else if (w < 5.5) { b = fur(b, vW.y, vO); float n = vn(vO * 38.); b *= .92 + .14 * n; c = lit(b, N, vP, .25); float rim = pow(1. - max(0., dot(N, E)), 3.); c += vec3(1., .85, .7) * rim * .10 * (vW.y > 4.5 ? 2.5 : 1.); }
    else if (w < 6.5) { float d = max(0., dot(N, uL)); c = b * (.86 + .16 * d) * mix(vec3(.92, .86, .84), vec3(1.), sky(vP)); }
    else if (w < 7.5) { float n = vn(vP * 30.); b *= .88 + .2 * n; float rim = pow(1. - max(0., dot(N, E)), 2.); b *= 1. + rim * .35; c = lit(b, N, vP, .3); }
    else if (w < 8.5) { b *= .86 + .2 * fbm(vO * 5.); c = lit(b, N, vP, .2); }
    else { c = b * mix(vec3(.84, .74, .70), vec3(1.), sky(vP)); }
    gl_FragColor = vec4(c, 1.); }` });
// a dark rim round every shape, drawn from its back faces pushed a little outward
export const ink = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { ...U, uW: { value: 0.016 } }, vertexShader: `attribute vec3 color; attribute vec2 aWhat; uniform float uW, uPass; varying vec3 vC; void main() { vC = color; float w = aWhat.x; float k = w > 8.5 ? 0. : (w > 5.5 && w < 6.5 ? .5 : 1.); vec4 p = modelMatrix * vec4(position + normal * uW * k, 1.); gl_Position = k > 0. && uPass < .5 ? projectionMatrix * viewMatrix * p : vec4(2., 2., 2., 1.); }`,
  fragmentShader: 'varying vec3 vC; void main() { gl_FragColor = vec4(mix(vec3(.22, .11, .09), vC * vec3(.30, .22, .20), .35), 1.); }' });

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
  /** The shape and its dark rim, together. */
  mesh(rim = 0.016) { const g = new THREE.Group(); const geo = this.geo(); const a = new THREE.Mesh(geo, paint); a.frustumCulled = false; g.add(a); if (rim > 0) { const m = ink.clone(); m.uniforms = { ...U, uW: { value: rim } }; const b = new THREE.Mesh(geo, m); b.frustumCulled = false; g.add(b); } return g; }
}
