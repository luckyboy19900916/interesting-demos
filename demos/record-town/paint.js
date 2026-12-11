// The colours of the record and the town on it: blue from the sky, amber from the windows, and nothing else.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;

let seed = 11;
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const R = (a, b) => a + (b - a) * rnd();
export const HOUSES = 40;
export const U = { uTime: { value: 0 }, uGrow: { value: 99 }, uPulse: { value: new Float32Array(HOUSES) }, uNeedle: { value: new THREE.Vector4(2.45, 0.16, 3.9, 1) }, uMouth: { value: new THREE.Vector4(0, 1, 0, 1) } };

export const AIR = /* glsl */`
  uniform float uTime; uniform vec4 uNeedle, uMouth;
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
  const vec3 AMBER = vec3(1., .56, .24);
  vec3 lampAt(vec4 l, vec3 N, vec3 P, float wrap) { vec3 d = l.xyz - P; float r = length(d); return AMBER * l.w * max(0., (dot(N, d / r) + wrap) / (1. + wrap)) / (.25 + r * r * .9); }
  /** base colour, normal, place, gloss -> what is seen */
  vec3 dusk(vec3 base, vec3 N, vec3 P, float gloss) {
    vec3 V = normalize(cameraPosition - P); vec3 K = normalize(vec3(-.55, .80, .10)), B = normalize(vec3(.35, .45, -.85));
    vec3 c = base * mix(vec3(.06, .10, .16), vec3(.13, .22, .32), N.y * .5 + .5);
    c += base * vec3(.42, .74, .92) * pow(max(0., dot(N, K)), 1.6) * .78; c += base * vec3(.30, .48, .80) * max(0., dot(N, B)) * .42;
    c += lampAt(uNeedle, N, P, .4) * (base * .62 + .03) + lampAt(uMouth, N, P, .3) * (base * .9 + .015);
    float f = pow(1. - max(0., dot(N, V)), 3.); c += vec3(.07, .24, .42) * f * (.16 + gloss * .5);
    vec3 H = normalize(K + V); c += vec3(.55, .85, 1.) * pow(max(0., dot(N, H)), 50.) * gloss; H = normalize(B + V); c += vec3(.45, .55, 1.) * pow(max(0., dot(N, H)), 30.) * gloss * .7;
    return mix(c, vec3(.030, .078, .125), smoothstep(14., 34., distance(cameraPosition, P)) * .55);
  }`;

/** Vertices that know which house they belong to, so that the house can come up out of the record. */
export const GROW = /* glsl */`
  uniform float uGrow; uniform float uPulse[${HOUSES}]; attribute vec4 aHome; attribute vec4 aKind; // home: x, z, when, which; kind: what, glow, u, v
  float springy(float t) { return t <= 0. ? 0. : 1. - exp(-5.5 * t) * cos(9. * t); }
  vec3 grown(vec3 p) { if (aHome.w < -.5) return p; float k = springy(uGrow - aHome.z); float beat = uPulse[int(aHome.w + .5)]; float tall = k * (1. + beat * .10); p.y *= tall; p.xz = aHome.xy + (p.xz - aHome.xy) * max(.0, min(1., k * 1.2)) * (1. - beat * .03); return p; }`;

export class Heap {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.home = []; this.kind = []; this.idx = []; this.at = [0, 0, 0, -1]; }
  /** kind: 0 plain, 1 roof, 2 wall, 3 window, 4 a lit edge */
  add(geo, colour, m = new THREE.Matrix4(), kind = 0, glow = 0) {
    const p = geo.attributes.position; const n = geo.attributes.normal; const t = geo.attributes.uv; const base = this.pos.length / 3; const nm = new THREE.Matrix3().getNormalMatrix(m); const v = new THREE.Vector3(); const c = new THREE.Color(colour);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); this.pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.nor.push(v.x, v.y, v.z); this.col.push(c.r, c.g, c.b); this.home.push(...this.at); this.kind.push(kind, glow, t ? t.getX(i) : 0, t ? t.getY(i) : 0); }
    const ix = geo.index; const count = ix ? ix.count : p.count; for (let i = 0; i < count; i++) this.idx.push(base + (ix ? ix.getX(i) : i));
  }
  mesh() {
    const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['color', this.col, 3], ['aHome', this.home, 4], ['aKind', this.kind, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U,
      vertexShader: `${GROW} attribute vec3 color; varying vec3 vP, vN, vC; varying vec4 vK; varying float vB; varying vec3 vO; void main() { vC = color; vK = aKind; vB = aHome.w < -.5 ? 0. : uPulse[int(aHome.w + .5)]; vec3 p = grown(position); vO = position; vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 vP, vN, vC, vO; varying vec4 vK; varying float vB; ${AIR}
        void main() {
          vec3 N = normalize(vN), base = vC; int kind = int(vK.x + .5); vec2 uv = vK.zw; vec3 c;
          if (kind == 3) { float bar = smoothstep(.10, .04, abs(uv.x - .5)) * .75 + smoothstep(.05, .0, abs(fract(uv.y * 3.) - .5)) * .5; float edge = smoothstep(.0, .12, uv.x) * smoothstep(1., .88, uv.x) * smoothstep(0., .05, uv.y) * smoothstep(1., .95, uv.y); c = mix(vec3(1., .50, .18), vec3(1., .80, .50), (1. - abs(uv.x - .5) * 1.6) * (.6 + .4 * uv.y)) * vK.y * (1. - min(.8, bar)) * (.35 + .65 * edge) * (1.15 + vB * 2.2); c += vec3(.012, .02, .03); }
          else if (kind == 4) { c = mix(vec3(1., .52, .22), vec3(1., .78, .52), .5) * vK.y; }
          else {
            if (kind == 1) { float s = abs(fract(uv.x * 19.) - .5) * 2.; base *= .84 + .24 * smoothstep(.15, .85, s); base *= .93 + .10 * step(.5, fract(uv.y * 9.)); base *= .80 + .35 * smoothstep(.2, 1., uv.y); base *= .92 + .2 * vn(vO.xz * 9.); }
            if (kind == 2) { float s = abs(fract(uv.x * 7.) - .5) * 2.; base *= .80 + .30 * smoothstep(.0, .25, s); base *= .55 + .6 * smoothstep(.0, .9, vO.y); }
            c = dusk(base, N, vP, kind == 1 ? .12 : .03);
            if (kind == 1) c += base * AMBER * vB * .9; if (kind == 2) c += base * AMBER * (.25 + vB * 2.5) + AMBER * .012 * exp(-vO.y * 2.5);
          }
          gl_FragColor = vec4(c, 1.);
        }` }));
    m.frustumCulled = false; return m;
  }
}
export const put = (x, y, z, s = 1, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
/** A rod from one place to another. */
export function rod(a, b, r0, r1 = r0, n = 10) { const A = new THREE.Vector3(...a); const B = new THREE.Vector3(...b); const l = A.distanceTo(B); const g = new THREE.CylinderGeometry(r1, r0, l, n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); g.translate(...A.add(B).multiplyScalar(0.5).toArray()); return g; }
/** Soft light: a round glow that adds to whatever is behind it. */
export function glow(size, colour, strength = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(colour) }, uK: { value: strength }, uS: { value: size } },
    vertexShader: 'varying vec2 vU; uniform float uS; void main() { vU = position.xy * 2.0; vec4 c = viewMatrix * modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * uS; gl_Position = projectionMatrix * c; }',
    fragmentShader: 'varying vec2 vU; uniform vec3 uC; uniform float uK; void main() { float d = length(vU); gl_FragColor = vec4(uC * uK * (exp(-d * d * 12.0) * .7 + exp(-d * 4.0) * .3) * smoothstep(1.0, .6, d), 1.0); }' }));
  m.frustumCulled = false; m.renderOrder = 20; return m;
}
