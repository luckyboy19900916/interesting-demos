// How the town is lit: a low evening sun from the back left, a dusky sky all round, the lava's own warm light on everything near it, and windows, lamps and the fire in the square, each of which can be lit on its own.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;

let seed = 13;
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const R = (a, b) => a + (b - a) * rnd();
export const pick = (a) => a[Math.floor(rnd() * a.length)];
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** uOn: a switch for each group of lights (0 is always on). uLP/uLK: warm lights on the ground (lava, the fire, lamps). uNight: from evening (0) to night (1). */
export const U = { uTime: { value: 0 }, uL: { value: V(-0.72, 0.6, 0.2).normalize() }, uSh: { value: null }, uShM: { value: new THREE.Matrix4() }, uPass: { value: 0 }, uDusk: { value: 1 }, uNight: { value: 0 },
  uOn: { value: new Array(24).fill(1) }, uLP: { value: Array.from({ length: 12 }, () => V(0, -99, 0)) }, uLK: { value: new Array(12).fill(0) } };
export const NOISE = /* glsl */`
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float h3(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  float fbm(vec3 p) { return vn(p) * .55 + vn(p * 2.1 + 3.) * .28 + vn(p * 4.3 + 7.) * .17; }
  // cells for lava crust: x is the distance to the nearest crack, y an id for the plate
  vec2 cells(vec2 p) { vec2 i = floor(p), f = fract(p); float d1 = 9., d2 = 9.; float id = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y); vec2 o = vec2(h2(i + g), h2(i + g + 17.)) * .8 + .1; float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; id = h2(i + g + 3.); } else if (d < d2) d2 = d; } return vec2(d2 - d1, id); }`;
export const LIGHT = /* glsl */`
  uniform highp sampler2D uSh; uniform mat4 uShM; uniform vec3 uL; uniform float uTime, uPass, uDusk, uNight; uniform float uOn[24]; uniform vec3 uLP[12]; uniform float uLK[12]; ${NOISE}
  float shade(vec3 P) { vec3 s = (uShM * vec4(P, 1.)).xyz * .5 + .5; vec2 e = abs(s.xy - .5); if (max(e.x, e.y) > .495 || s.z > 1.) return 1.; float k = 0.; float a = h2(gl_FragCoord.xy) * 6.28; mat2 m = mat2(cos(a), sin(a), -sin(a), cos(a)); for (int i = 0; i < 6; i++) { float t = float(i); k += step(s.z - .0016, texture2D(uSh, s.xy + m * vec2(cos(t * 2.4), sin(t * 2.4)) * sqrt((t + .5) / 6.) * .0018).r); } return k / 6.; }
  vec3 warm(vec3 b, vec3 N, vec3 P) { vec3 c = vec3(0.); for (int i = 0; i < 12; i++) { if (uLK[i] <= 0.) continue; vec3 L = uLP[i] - P; float e = length(L); c += b * vec3(1., .46, .16) * uLK[i] * (max(0., dot(N, L / e)) * .75 + .25) / (1. + e * e * 1.1); } return c; }
  vec3 lit(vec3 b, vec3 N, vec3 P, float wrap) { float d = max(0., (dot(N, uL) + wrap) / (1. + wrap)); float s = shade(P + N * .05);
    vec3 sun = mix(vec3(1.25, 1.12, .92), vec3(1.30, .70, .38), uDusk); vec3 sky = mix(mix(vec3(.30, .30, .36), vec3(.52, .54, .62), N.y * .5 + .5), mix(vec3(.24, .19, .30), vec3(.46, .40, .58), N.y * .5 + .5), uDusk);
    sun *= 1. - uNight * .92; sky = mix(sky, mix(vec3(.07, .07, .15), vec3(.15, .16, .30), N.y * .5 + .5), uNight);
    return b * (sun * d * s + sky) + warm(b, N, P) * (1. + uNight * .5); }`;
export const PLAIN = 0; export const LAND = 1; export const ROCK = 2; export const WOOD = 3; export const WALL = 4; export const ROOF = 5; export const GLOW = 6; export const LAVA = 7; export const WATER = 8; export const SCALE = 9; export const STONE = 10;
const VERT = 'attribute vec3 color; attribute vec2 aWhat; varying vec3 vP, vN, vC, vO; varying vec2 vW, vUv; void main() { vC = color; vW = aWhat; vUv = uv; vO = position; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }';
export const paint = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: VERT, fragmentShader: `varying vec3 vP, vN, vC, vO; varying vec2 vW, vUv; ${LIGHT}
  void main() { if (uPass > .5) { gl_FragColor = vec4(1.); return; } vec3 N = normalize(vN), E = normalize(cameraPosition - vP); if (dot(N, E) < 0.) N = -N; float w = vW.x; vec3 b = vC; vec3 c;
    if (w < .5) c = lit(b, N, vP, .3);
    else if (w < 1.5) {
      // ash on the flat tops, dark rock on the steep faces, gravel and cinders between
      float n = fbm(vP * 1.3); float m = vn(vP * 6.); float flat_ = smoothstep(.55, .85, N.y + (n - .5) * .5);
      vec3 ash = vec3(.80, .74, .60) * (.86 + .22 * n + .08 * m); ash = mix(ash, vec3(.52, .46, .42), smoothstep(.58, .74, fbm(vP * .9 + 4.)) * .6); ash = mix(ash, vec3(.44, .26, .18), step(.975, h2(floor(vP.xz * 9.))) * step(.5, fbm(vP * .6 + 9.)) * .7);
      float y = vP.y * 4. + fbm(vP * vec3(1.2, .4, 1.2)) * 2.; vec3 rock = vec3(.30, .30, .40) * (.72 + .3 * vn(vec3(vP.x * 2., y, vP.z * 2.)) + .1 * m) * (.78 + .34 * h3(floor(vP * vec3(4., 5., 4.))));
      b = mix(rock, ash, flat_);
      // the paths through town: worn cobbles, set in rows
      float on = smoothstep(.35, .65, vW.y); vec2 q = vP.xz * 5.2; vec2 i = floor(q + vec2(0., floor(q.x) * .5)); vec2 f = fract(q + vec2(0., floor(q.x) * .5)); float gap = smoothstep(.06, .16, min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)));
      vec3 cob = vec3(.74, .68, .58) * (.84 + .22 * h2(i)) * (.78 + .22 * gap); b = mix(b, cob, on * smoothstep(.35, .7, N.y));
      c = lit(b, normalize(N + vec3(m - .5, 0., vn(vP * 6. + 3.) - .5) * .35 * (1. - on)), vP, .3); }
    else if (w < 2.5) { float y = vP.y * 5. + fbm(vP * 2.) * 2.; b *= .72 + .38 * vn(vec3(vP.x * 3., y, vP.z * 3.)); c = lit(b, N, vP, .25); }
    else if (w < 3.5) { b *= .74 + .36 * fbm(vec3(vUv.x * 2., vUv.y * 9., vO.x + vO.z)); c = lit(b, N, vP, .25); }
    else if (w < 4.5) {
      // plaster between dark timbers: posts at the corners, a beam across the middle, a brace in each bay
      vec2 q = vUv; float e = min(min(q.x, 1. - q.x), min(q.y, 1. - q.y)); float beam = step(e, .06) + step(abs(q.y - .5), .03); float bays = vW.y; float bx = fract(q.x * bays); float brace = step(abs(bx - q.y * 2. + (q.y > .5 ? 1. : 0.)), .05) * step(abs(q.y - .5), .45);
      vec3 plaster = b * (.88 + .16 * vn(vP * 8.)); vec3 wood = vec3(.24, .15, .11); b = mix(plaster, wood, clamp(beam + brace * .9 + step(abs(bx - .5), .5 - .04 * bays) * 0. , 0., 1.)); c = lit(b, N, vP, .3); }
    else if (w < 5.5) { float x = vUv.x * vW.y; float row = floor(vUv.y * vW.y * .8); float f = abs(fract(x + row * .5) - .5) * 2.; float g = fract(vUv.y * vW.y * .8); b *= (.62 + .45 * smoothstep(.0, .6, 1. - f)) * (.72 + .3 * g); b *= .86 + .28 * h2(floor(vec2(x + row * .5, row))); c = lit(b, N, vP, .25); }
    else if (w < 6.5) { float g = floor(vW.y / 10.); float k = vW.y - g * 10.; c = mix(lit(b * .30, N, vP, .3), b * k, uOn[int(g)]); }
    else if (w < 7.5) {
      // lava: bright and moving, with dark plates of crust that drift on it here and there
      vec2 p = vec2(vUv.x * 1.5, vUv.y * 1.1 - uTime * .18); vec2 cl = cells(p); vec2 cl2 = cells(p * 2.6 + 7.); float more = smoothstep(.26, .5, fbm(vec3(p * .55, 3.)));
      float crust = smoothstep(.10, .26, cl.x) * more * (.75 + .25 * cl.y); crust *= smoothstep(.04, .14, cl2.x) * .35 + .65;
      float hot = fbm(vec3(p * 1.3, uTime * .25)); vec3 glow = mix(vec3(1.2, .27, .05), vec3(1.9, .9, .2), smoothstep(.5, .85, hot));
      vec3 dark = mix(vec3(.20, .07, .05), vec3(.40, .13, .06), cl.y); float edge = smoothstep(.0, .14, min(vUv.x, 1. - vUv.x));
      c = mix(glow, dark, crust * edge); c = mix(vec3(1.2, .3, .06), c, smoothstep(.0, .05, min(vUv.x, 1. - vUv.x))); }
    else if (w < 8.5) { float f = pow(1. - max(0., dot(N, E)), 3.); float r = vn(vec3(vP.xz * 3. + uTime * .3, uTime * .5)); vec3 sky = mix(mix(vec3(.62, .70, .82), vec3(.92, .62, .52), uDusk), vec3(.12, .14, .28), uNight); c = mix(b * (.75 + .3 * r), sky, .25 + f * .5); c = lit(c, N, vP, .5) * .55 + c * .35; }
    else if (w < 9.5) { float n = vn(vO * 40.); b *= .86 + .24 * n; float rim = pow(1. - max(0., dot(N, E)), 2.5); c = lit(b, N, vP, .45) + b * vec3(1., .6, .3) * rim * .35; }
    else { vec2 q = vP.xz * 2.6 + vec2(vP.y * 1.7, 0.); vec2 i = floor(q + vec2(0., floor(q.x) * .5)); vec2 f = fract(q + vec2(0., floor(q.x) * .5)); float gap = smoothstep(.05, .12, min(min(f.x, 1. - f.x), min(f.y, 1. - f.y))); b *= (.78 + .3 * h2(i)) * (.55 + .45 * gap); c = lit(b, N, vP, .3); }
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
  ball(x, y, z, r, colour, what = 0, k = 1, s = [1, 1, 1], n = 12) { return this.add(new THREE.SphereGeometry(r, n, Math.max(6, n * 0.7 | 0)), colour, put(x, y, z, s), what, k); }
  box(x, y, z, w, h, d, colour, what = 0, ry = 0, k = 1) { return this.add(new THREE.BoxGeometry(w, h, d), colour, put(x, y, z, 1, ry), what, k); }
  tube(pts, radii, colour, what = 0, sides = 6, k = 1) {
    const c = new THREE.Color(colour); const b = this.pos.length / 3; const t = new THREE.Vector3(); const a = new THREE.Vector3(); const d = new THREE.Vector3(); let long = 0;
    pts.forEach((p, i) => { if (i) long += p.distanceTo(pts[i - 1]); t.copy(pts[Math.min(i + 1, pts.length - 1)]).sub(pts[Math.max(i - 1, 0)]).normalize(); a.set(0, 0, 1).cross(t); if (a.lengthSq() < 0.01) a.set(1, 0, 0); a.normalize(); d.crossVectors(t, a); for (let j = 0; j <= sides; j++) { const q = j / sides * 6.2832; const cx = Math.cos(q); const sx = Math.sin(q); const n = new THREE.Vector3(a.x * cx + d.x * sx, a.y * cx + d.y * sx, a.z * cx + d.z * sx); const r = radii[i]; this.pos.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); this.nor.push(n.x, n.y, n.z); this.col.push(c.r, c.g, c.b); this.wha.push(what, k); this.uv.push(j / sides, long); } });
    const w = sides + 1; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < sides; j++) { const o = b + i * w + j; this.idx.push(o, o + 1, o + w, o + 1, o + w + 1, o + w); } return this;
  }
  geo() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['color', this.col, 3], ['aWhat', this.wha, 2], ['uv', this.uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.idx); return g; }
  mesh(mat = paint) { const m = new THREE.Mesh(this.geo(), mat); m.frustumCulled = false; return m; }
}
