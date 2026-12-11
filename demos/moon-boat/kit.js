// What everything is drawn with: a soft dab ("splat") that thins out through a 4x4 grid of dots rather than by blending, so nothing has to be sorted, and a three-tone paint for the solid things.
import * as THREE from 'three';

export const U = { uTime: { value: 0 } };
// what is made while a lamp is named here is dark until that lamp is lit
const ALWAYS = { value: 1 }; let lamp = ALWAYS; export const by = (u) => { lamp = u || ALWAYS; }; const DIM = 'vec3(.40, .42, .74)';
export const DOTS = `float dots(vec2 p) { ivec2 i = ivec2(p) & 3; int a = i.x ^ i.y; int v = ((a & 1) << 3) | ((i.y & 1) << 2) | (a & 2) | ((i.y & 2) >> 1); return (float(v) + .5) / 16.; }`;
export const NOISE = `float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }`;
export const rgb = (h) => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
export const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
let seed = 7; export const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const k = seed / 2147483647; return b === undefined ? k * a : a + k * (b - a); };

// ---- a heap of dabs ----
export class Dabs {
  constructor() { this.n = 0; this.at = []; this.size = []; this.col = []; this.more = []; }
  add(x, y, z, w, h, col, { a = 0.95, turn = 0, sway = 0, glow = 1 } = {}) { this.at.push(x, y, z); this.size.push(w, h, turn); this.col.push(col[0] * glow, col[1] * glow, col[2] * glow, a); this.more.push(sway, rnd(6.28)); this.n++; }
  mesh() {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = this.n;
    const put = (name, arr, k) => g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(arr), k)); put('aAt', this.at, 3); put('aSize', this.size, 3); put('aCol', this.col, 4); put('aMore', this.more, 2);
    const m = new THREE.Mesh(g, dabPaint(lamp)); m.frustumCulled = false; return m;
  }
}
const dabPaint = (lit) => new THREE.ShaderMaterial({ uniforms: { ...U, uLit: lit }, blending: THREE.NoBlending, vertexShader: `attribute vec3 aAt, aSize; attribute vec4 aCol; attribute vec2 aMore; uniform float uTime; varying vec2 vU; varying vec4 vC;
void main() { vU = position.xy; vC = aCol; vec2 q = position.xy * aSize.xy * 1.5; float c = cos(aSize.z), s = sin(aSize.z); q = mat2(c, s, -s, c) * q; q.x += aMore.x * sin(uTime * 1.6 + aMore.y + aAt.x * 1.3) * (position.y + 1.) * .5; vec4 p = modelViewMatrix * vec4(aAt, 1.); p.xy += q; gl_Position = projectionMatrix * p; }`,
fragmentShader: `varying vec2 vU; varying vec4 vC; uniform float uLit; ${DOTS} void main() { float a = vC.a * exp(-dot(vU, vU) * 2.6) * 1.25; if (a < dots(gl_FragCoord.xy) + .02) discard; gl_FragColor = vec4(vC.rgb * mix(${DIM}, vec3(1.), uLit), 0.); }` });

// ---- solid things: three flat tones, no dots; `code` 1 asks for a dark line around the shape ----
export function paint(col, { glow = 0, code = 1, flat = 0, wick = 0 } = {}) {
  return new THREE.ShaderMaterial({ blending: THREE.NoBlending, side: THREE.DoubleSide, uniforms: { ...U, uCol: { value: new THREE.Vector3(...rgb(col)) }, uGlow: { value: glow }, uCode: { value: code }, uFlat: { value: flat }, uLit: lamp, uWick: { value: wick } }, vertexShader: 'varying vec3 vN; void main() { vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 uCol; uniform float uGlow, uCode, uFlat, uLit, uWick; varying vec3 vN; void main() { vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.); float d = dot(n, normalize(vec3(-.55, .75, .50))); vec3 k = d > .52 ? vec3(1.16, 1.12, 1.06) : d > .02 ? vec3(.86, .80, .90) : vec3(.56, .46, .70); vec3 c = uCol * mix(k, vec3(1.), uFlat); if (uFlat < .5 && n.y < -.35) c += vec3(.0, .10, .12); c *= 1. + uGlow; c *= mix(mix(${DIM}, vec3(.20, .20, .44), uWick), vec3(1.), uLit); gl_FragColor = vec4(c, uCode); }` });
}
export const solid = (geo, col, o, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, paint(col, o)); m.position.set(x, y, z); return m; };
export const ball = (r, seg = 20) => new THREE.SphereGeometry(r, seg, seg >> 1);
export const turned = (pts, seg = 24) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), seg);
export function worm(pts, rad, seg = 24) { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); const g = new THREE.TubeGeometry(c, seg, 1, 12); const p = g.attributes.position; const n = g.attributes.normal; const at = new THREE.Vector3(); for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, at); const r = rad(i / seg); for (let j = 0; j <= 12; j++) { const k = i * 13 + j; p.setXYZ(k, at.x + n.getX(k) * r, at.y + n.getY(k) * r, at.z + n.getZ(k) * r); } } g.computeVertexNormals(); return g; }
