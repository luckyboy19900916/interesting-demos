// How things are drawn here: flat colours, a violet night, the shop's own light, and an ink line wherever one thing ends and another begins.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;

let seed = 21;
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const R = (a, b) => a + (b - a) * rnd();
export const pick = (a) => a[Math.floor(rnd() * a.length)];
export const U = { uTime: { value: 0 }, uShop: { value: 1 }, uSign: { value: 1 }, uRain: { value: 1 }, uDawn: { value: 0 }, uLamp: { value: [new THREE.Vector4(5.0, 5.2, 2.5, 0.6), new THREE.Vector4(-1.6, 2.9, 6.9, 0.95), new THREE.Vector4(-6.0, 2.6, 1.9, 0.7), new THREE.Vector4(4.5, 2.9, 0.9, 0.5)] } };
// the shop window: x from -3 to 3.4, up to 2.9, at z = 0
export const AIR = /* glsl */`
  uniform float uTime, uShop, uSign, uRain, uDawn; uniform vec4 uLamp[4];
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  vec3 shine(vec3 N, vec3 P) {
    vec3 c = vec3(0.); vec3 q = vec3(clamp(P.x, -2.8, 3.2), clamp(P.y, .5, 2.6), .05); vec3 d = q - P; float r2 = dot(d, d); float face = dot(N, normalize(d + vec3(0., .25, 0.))); float out_ = smoothstep(-.05, .25, P.z);
    c += vec3(1., .86, .62) * uShop * out_ * smoothstep(-.1, .18, face) * .95 / (1. + r2 * .17);
    for (int i = 0; i < 4; i++) { vec3 l = uLamp[i].xyz - P; float h = max(.01, l.y); float s = length(l.xz) / (h * .62); c += (i == 0 ? vec3(.80, .88, 1.) : vec3(1., .80, .52)) * uLamp[i].w * smoothstep(1.05, .55, s) * smoothstep(0., .25, dot(N, normalize(l))) * step(0., l.y) * 1.5 * (1. - .75 * uDawn) / (1. + h * .18); }
    return c * (1. - .68 * uDawn);
  }
  vec3 night(vec3 base, vec3 N, vec3 P) {
    vec3 K = normalize(vec3(-.45, .70, .55)); vec3 c = base * mix(mix(vec3(.235, .205, .315), vec3(.50, .42, .50), uDawn), mix(vec3(.40, .375, .52), vec3(.86, .78, .80), uDawn), smoothstep(-.4, .9, N.y)); c += base * mix(vec3(.17, .165, .24), vec3(.36, .25, .17), uDawn) * smoothstep(.22, .34, dot(N, K)); c += base * shine(N, P);
    return mix(c, mix(vec3(.135, .125, .235), vec3(.86, .66, .66), uDawn), smoothstep(22., 44., distance(cameraPosition, P)) * .35);
  }`;

const VERT = `attribute vec3 color; attribute vec2 aInk; varying vec3 vP, vN, vC; varying vec2 vInk, vUv; void main() { vC = color; vInk = aInk; vUv = uv; mat4 M = modelMatrix; vec4 w = M * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(M) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
// what: 0 out in the night, 1 inside the shop, 2 and up a light of its own
export const paint = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: VERT, fragmentShader: `varying vec3 vP, vN, vC; varying vec2 vInk, vUv; ${AIR}
  void main() { vec3 N = normalize(vN); vec3 c; if (vInk.y > 1.5) c = vC * (vInk.y - 1.); else if (vInk.y > .5) { c = vC * mix(vec3(.74, .72, .80), vec3(1.04, 1.0, .94), smoothstep(-.2, .5, N.y * .8 + N.z * .5 + .1)) * mix(.16, 1., uShop); c *= .86 + .14 * smoothstep(.0, 1.2, vP.y); } else c = night(vC, N, vP) + vC * vInk.y; gl_FragColor = vec4(c, vInk.x); }` });

const code = (id, k) => { const v = Math.sin(id * 127.1 + k * 311.7) * 43758.5453; return 0.06 + 0.9 * (v - Math.floor(v)); };
let ids = 1; const v3 = new THREE.Vector3(); const nm = new THREE.Matrix3(); const ONE = new THREE.Matrix4();
export const put = (x = 0, y = 0, z = 0, s = 1, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
export class Kit {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.ink = []; this.uv = []; this.idx = []; this.base = ONE; }
  /** what: see `paint`. ink: a number draws no line against others of the same number. */
  add(geo, colour, m = ONE, what = 0, ink = null, flat = true) {
    const M = this.base.clone().multiply(m); const p = geo.attributes.position; const n = geo.attributes.normal; const t = geo.attributes.uv; const b = this.pos.length / 3; nm.getNormalMatrix(M); const c = new THREE.Color(colour); const id = ids++; const flip = M.determinant() < 0 ? -1 : 1;
    for (let i = 0; i < p.count; i++) { v3.fromBufferAttribute(p, i).applyMatrix4(M); this.pos.push(v3.x, v3.y, v3.z); const q = flat ? (n.getY(i) > 0.7 ? 1 : n.getY(i) < -0.7 ? 2 : flat === 'box' ? (Math.abs(n.getX(i)) > 0.7 ? 3 + Math.sign(n.getX(i)) : 6 + Math.sign(n.getZ(i))) : 0) : 0; v3.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().multiplyScalar(flip); this.nor.push(v3.x, v3.y, v3.z); this.col.push(c.r, c.g, c.b); this.ink.push(ink ?? code(id, q), what); this.uv.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0); }
    const ix = geo.index; const k = ix ? ix.count : p.count; for (let i = 0; i < k; i++) this.idx.push(b + (ix ? ix.getX(i) : i)); return this;
  }
  /** A box: middle of its foot at x, y, z. */
  box(x, y, z, w, h, d, colour, what = 0, ry = 0, ink = null) { return this.add(new THREE.BoxGeometry(w, h, d), colour, put(x, y + h / 2, z, 1, ry), what, ink, 'box'); }
  cyl(x, y, z, r, h, colour, what = 0, r1 = r, n = 18) { return this.add(new THREE.CylinderGeometry(r1, r, h, n), colour, put(x, y + h / 2, z), what); }
  ball(x, y, z, r, colour, what = 0, s = [1, 1, 1], ink = null) { return this.add(new THREE.SphereGeometry(r, 22, 14), colour, put(x, y, z, s), what, ink, false); }
  rod(a, b, r, colour, what = 0, n = 8, r1 = r) { const A = new THREE.Vector3(...a); const B = new THREE.Vector3(...b); const l = A.distanceTo(B); const g = new THREE.CylinderGeometry(r1, r, l, n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); g.translate(...A.add(B).multiplyScalar(0.5).toArray()); return this.add(g, colour, ONE, what, null, false); }
  ring(x, y, z, r, t, colour, ry = 0, rx = 0, what = 0) { return this.add(new THREE.TorusGeometry(r, t, 8, 30), colour, put(x, y, z, 1, ry, rx), what, null, false); }
  geo() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['color', this.col, 3], ['aInk', this.ink, 2], ['uv', this.uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.idx); return g; }
  mesh(mat = paint) { const m = new THREE.Mesh(this.geo(), mat); m.frustumCulled = false; return m; }
}

/** Something printed: what `draw` puts on a canvas, hung up as a w by h sheet. */
export function sheet(w, h, res, draw, { what = 0, alpha = false, sign = false } = {}) {
  const c = document.createElement('canvas'); c.width = Math.round(w * res); c.height = Math.round(h * res); const q = c.getContext('2d'); draw(q, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8;
  const id = ids++; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms: { ...U, uMap: { value: t }, uInk: { value: code(id, 0) } }, transparent: alpha, depthWrite: !alpha, vertexShader: 'varying vec2 vUv; varying vec3 vP, vN; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec2 vUv; varying vec3 vP, vN; uniform sampler2D uMap; uniform float uInk; ${AIR} void main() { vec4 t = texture2D(uMap, vUv); vec3 c = t.rgb; ${what >= 2 ? `c *= ${(what - 1).toFixed(2)} * mix(.25, 1., uShop)${sign ? ' * uSign' : ''};` : what === 1 ? 'c *= mix(.2, .96, uShop);' : 'c = night(c, normalize(vN), vP);'} gl_FragColor = vec4(c, ${alpha ? 't.a' : 'uInk'}); }`,
    ...(alpha ? { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } : {}) }));
  m.frustumCulled = false; if (alpha) m.renderOrder = 8; return m;
}
