// How things are built and painted here. Two lights only: the cold light of the hour, with long hard shadows, and the warm light of the lantern, which turns the snow pink and the shadows on it red.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;

let seed = 11;
export const reseed = (n) => { seed = n; };
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const R = (a, b) => a + (b - a) * rnd();

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const U = {
  uTime: { value: 0 }, uMirror: { value: 0 }, uTex: { value: null }, uSh: { value: null }, uShM: { value: new THREE.Matrix4() },
  uSun: { value: v3(0, 1, 0) }, uCA: { value: v3() }, uCB: { value: v3() }, uWA: { value: v3() }, uWB: { value: v3() }, uFog: { value: v3() }, uTint: { value: v3() },
  uLamp: { value: new THREE.Vector4(0, 1.4, 0, 1) }, uReach: { value: 6 }, uMid: { value: v3() },
  // the great lamp that is drawn on the ice at the end: where, how far it reaches, how bright
  uHeart: { value: new THREE.Vector4(0, 0, 4, 0) },
};
// the hours of the day: cold shade, cold light, shade and light near the lantern, the far haze, the ice (deep, bright), what mirrored things are tinted with, where the sun or the moon stands, the lantern's strength and reach, its glow in the ice
export const HOURS = {
  dusk: { uCA: '#5b3a78', uCB: '#ffcfae', uWA: '#8e3c62', uWB: '#ffe3c4', uFog: '#3d2358', uTint: '#7a4470', ice0: '#6b3a7a', ice1: '#f0a488', ice2: '#ffd0a8', sun: [-0.62, 0.36, -0.55], lamp: 0.55, reach: 4.5, glow: '#ff7a4a' },
  blue: { uCA: '#1f5cae', uCB: '#4db6f2', uWA: '#cf4a6c', uWB: '#ffe0ee', uFog: '#0f3f7c', uTint: '#3a9ad0', ice0: '#0d2466', ice1: '#1c4ca6', ice2: '#4a94da', sun: [-0.70, 0.40, -0.42], lamp: 1, reach: 6.2, glow: '#ff5446' },
  night: { uCA: '#0a1d46', uCB: '#2c93bd', uWA: '#4a1d44', uWB: '#ffd9c2', uFog: '#030a1c', uTint: '#16395e', ice0: '#020612', ice1: '#081a38', ice2: '#12365c', sun: [0.55, 0.50, -0.50], lamp: 0.9, reach: 4.0, glow: '#ff7a3c' },
};

export const NOISE = /* glsl */`
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { return vn(p) * .5 + vn(p * 2.1 + 3.) * .27 + vn(p * 4.3 + 7.) * .15 + vn(p * 8.9 + 1.) * .08; }`;
export const LIGHT = /* glsl */`
  uniform highp sampler2D uSh; uniform mat4 uShM; uniform sampler2D uTex; uniform vec3 uSun, uCA, uCB, uWA, uWB, uFog, uTint, uMid; uniform vec4 uLamp, uHeart; uniform float uTime, uReach, uMirror;
  ${NOISE}
  float shade(vec3 P) {
    vec4 q = uShM * vec4(P, 1.); vec3 s = q.xyz / q.w * .5 + .5; vec2 e = abs(s.xy - .5); if (max(e.x, e.y) > .495 || s.z > 1.) return 1.;
    float b = s.z - .0016; float r = 1. / 2048.; float k = 0.; for (int i = 0; i < 4; i++) k += step(b, texture2D(uSh, s.xy + vec2(float(i & 1) * 2. - 1., float(i >> 1) * 2. - 1.) * r).r); return k * .25;
  }
  float brush(vec3 P) { return texture2D(uTex, P.xz * .17 + P.y * .23).r; }
  float near(vec3 P, vec3 N, float turn) { vec3 l = uLamp.xyz - P; float d = length(l); float w = smoothstep(uReach, uReach * .22, d + (brush(P) - .5) * 1.2); w *= w * (1.6 - .6 * w); w = min(w, 1.) * mix(1., smoothstep(-.25, .5, dot(N, l / d)), turn) * uLamp.w;
    if (uHeart.w > .001) { vec3 e = vec3(uHeart.x, .5, uHeart.y) - P; float g = length(e.xz); float v = smoothstep(uHeart.z, uHeart.z * .3, g + (brush(P) - .5) * 1.4) * mix(1., smoothstep(-.4, .4, dot(N, normalize(e))), turn) * uHeart.w; w = max(w, v); } return w; }
  vec3 lit(vec3 base, vec3 N, vec3 P, float turn) {
    float s = smoothstep(.02, .22, dot(N, uSun) + (brush(P) - .5) * .12); s = min(s, shade(P + N * .03)); float w = near(P, N, turn);
    return base * mix(mix(uCA, uCB, s), mix(uWA, uWB, max(s, turn * w)), w);
  }
  vec3 far(vec3 c, vec3 P) { float f = smoothstep(4., 15., uMid.z - P.z); return mix(c, uFog, f * .75); }`;

const VERT = 'attribute vec3 color; attribute vec2 aWhat; uniform float uTime; varying vec3 vP, vN, vC; varying vec2 vW; void main() { vC = color; vW = aWhat; mat4 M = modelMatrix; vec4 w = M * vec4(position, 1.); w.xz += aWhat.y * (vec2(sin(uTime * 1.1 + w.x * .9 + w.z * .4), cos(uTime * .8 + w.x * .5)) * .05 + sin(uTime * 2.7 + w.x * 4. + w.z * 3.) * .012); vP = w.xyz; vN = mat3(M) * normal; gl_Position = projectionMatrix * viewMatrix * w; }';
export const PLAIN = 0; export const SNOW = 1; export const CAP = 2; export const GLOW = 3; export const GRASS = 4; export const SKIN = 5;
export const paint = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: VERT, fragmentShader: `varying vec3 vP, vN, vC; varying vec2 vW; ${LIGHT}
  void main() { vec3 N = normalize(vN); float w = vW.x; vec3 c; float b = brush(vP * 1.7);
    if (w > 2.5 && w < 3.5) { c = vC; }
    else if (w > .5 && w < 1.5) { float top = smoothstep(.35, .8, N.y); vec3 a = mix(vec3(.50, .56, .78), vec3(1.), top); a *= 1. - (.5 - b) * .10; c = lit(a, N, vP, 0.); }
    else if (w > 1.5 && w < 2.5) { float top = smoothstep(.30, .42, N.y + (b - .5) * .5); c = lit(mix(vC * (.8 + .4 * b), vec3(1.), top), N, vP, .6 * (1. - top)); }
    else if (w > 3.5 && w < 4.5) { vec3 n = normalize(vec3(N.x * .4, 1., N.z * .4)); c = lit(vC, n, vP + uSun * .35, 0.); }
    else if (w > 4.5) { float s = smoothstep(-.1, .25, dot(N, uSun)); float l = near(vP, N, .5); c = vC * mix(mix(mix(uCA, vec3(1.), .18), mix(uCB, vec3(1.), .25), s), vec3(1., .93, .86) * mix(.72, 1.06, smoothstep(-.3, .3, dot(N, normalize(uLamp.xyz - vP)))), min(1., l * 1.1)); }
    else { c = lit(vC * (.78 + .44 * b), N, vP, 1.); }
    if (w < 2.5 || w > 3.5) c = far(c, vP);
    float a = 1.; if (uMirror > .5) { if (vP.y < -.01) discard; a = mix(.96, .30, smoothstep(0., 5., vP.y)); if (w < 2.5 || w > 4.5) c = mix(c, uTint, (w > 4.5 ? .15 : .45) + .25 * smoothstep(.3, 3., vP.y)); }
    gl_FragColor = vec4(c, a); }` });

const M4 = new THREE.Matrix4(); const nm = new THREE.Matrix3(); const p3 = new THREE.Vector3();
export const put = (x = 0, y = 0, z = 0, s = 1, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? v3(...s) : v3(s, s, s));
/** Gathers many small shapes into one. */
export class Kit {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.wha = []; this.idx = []; }
  add(geo, colour, m = M4, what = PLAIN, k = 1) {
    const p = geo.attributes.position; const n = geo.attributes.normal; const b = this.pos.length / 3; nm.getNormalMatrix(m); const c = new THREE.Color(colour);
    for (let i = 0; i < p.count; i++) { p3.fromBufferAttribute(p, i).applyMatrix4(m); this.pos.push(p3.x, p3.y, p3.z); p3.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.nor.push(p3.x, p3.y, p3.z); this.col.push(c.r * k, c.g * k, c.b * k); this.wha.push(what, 0); }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) this.idx.push(b + geo.index.getX(i)); else for (let i = 0; i < p.count; i++) this.idx.push(b + i); return this;
  }
  /** A tapering stick through the given points. */
  tube(pts, radii, colour, what = PLAIN, sides = 5) {
    const c = new THREE.Color(colour); const b = this.pos.length / 3; const t = v3(); const a = v3(); const d = v3();
    pts.forEach((p, i) => { t.copy(pts[Math.min(i + 1, pts.length - 1)]).sub(pts[Math.max(i - 1, 0)]).normalize(); a.set(0, 0, 1).cross(t); if (a.lengthSq() < 0.01) a.set(1, 0, 0); a.normalize(); d.crossVectors(t, a); for (let k = 0; k < sides; k++) { const q = k / sides * 6.2832; const cx = Math.cos(q); const sx = Math.sin(q); const nx = a.x * cx + d.x * sx; const ny = a.y * cx + d.y * sx; const nz = a.z * cx + d.z * sx; const r = radii[i]; this.pos.push(p.x + nx * r, p.y + ny * r, p.z + nz * r); this.nor.push(nx, ny, nz); this.col.push(c.r, c.g, c.b); this.wha.push(what, 0); } });
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < sides; k++) { const e = (k + 1) % sides; const o = b + i * sides; this.idx.push(o + k, o + e, o + sides + k, o + e, o + sides + e, o + sides + k); } return this;
  }
  /** A blade of grass: where it stands, which way and how far it leans, how tall, how wide. */
  blade(x, y, z, way, lean, tall, wide, colour) {
    const c = new THREE.Color(colour); const b = this.pos.length / 3; const ux = Math.cos(way); const uz = Math.sin(way); const px = -uz; const pz = ux; const n = 3;
    for (let i = 0; i <= n; i++) { const t = i / n; const w = wide * (1 - t * 0.92) * 0.5; const l = lean * t * t * tall; const yy = y + tall * t * (1 - 0.3 * lean * lean * t); for (const s of [-1, 1]) { this.pos.push(x + ux * l + px * w * s, yy, z + uz * l + pz * w * s); this.nor.push(ux * 0.5, 0.8, uz * 0.5); const k = 0.62 + 0.45 * t; this.col.push(c.r * k, c.g * k, c.b * k); this.wha.push(GRASS, t * t); } if (i < n) { const o = b + i * 2; this.idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
  }
  mesh(mat = paint) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setAttribute('aWhat', new THREE.Float32BufferAttribute(this.wha, 2)); g.setIndex(this.idx); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m; }
}
