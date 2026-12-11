// One light for the whole garden: a moon behind it, three lanterns in it, and the blue air between.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;

let seed = 5;
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const R = (a, b) => a + (b - a) * rnd();
export const pick = (a) => a[Math.floor(rnd() * a.length)];
export const MOON = new THREE.Vector3(-0.112, 0.228, -1).normalize();
export const U = { uTime: { value: 0 }, uMoon: { value: MOON }, uLamp: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 0, 0)) },
  uMood: { value: new THREE.Vector4(1, 0, 0, 0) }, uLook: { value: new THREE.Vector2(0, -0.6) } }; // the moon: how awake, how wide a yawn, how far under the quilt, how pleased; and where it looks

export const AIR = /* glsl */`
  uniform float uTime; uniform vec3 uMoon; uniform vec4 uLamp[3];
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
  const vec3 HAZE = vec3(.190, .228, .385);
  float fogAt(float d) { return 1. - exp(-pow(d / 34., 1.7)); }
  // base colour, normal, place -> what the eye sees
  vec3 night(vec3 base, vec3 N, vec3 P, float wrap, float lamp) {
    vec3 V = normalize(cameraPosition - P); float up = N.y * .5 + .5;
    vec3 c = base * mix(vec3(.09, .12, .20), vec3(.36, .45, .68), up * up);
    c += base * vec3(.60, .72, 1.05) * max(0., (dot(N, uMoon) + wrap) / (1. + wrap)) * .8;
    c += vec3(.32, .42, .68) * pow(1. - max(0., dot(N, V)), 3.5) * up * .13;
    for (int i = 0; i < 3; i++) { vec3 d = uLamp[i].xyz - P; float r = length(d); float k = max(0., (dot(N, d / r) + .35 + wrap) / (1.35 + wrap)); c += base * vec3(1.0, .56, .22) * uLamp[i].w * lamp * k / (.34 + r * r * .42); }
    return mix(c, HAZE, fogAt(distance(cameraPosition, P)));
  }`;

/** A material lit by the night: colours come with the vertices (or the instances). */
export function lit({ wrap = 0.1, lamp = 1, side = THREE.FrontSide, vert = '', frag = '', head = '', uniforms = {}, vc = true } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, ...uniforms }, side, vertexColors: vc,
    vertexShader: `varying vec3 vP, vN, vC; varying vec2 vUv; ${head} uniform float uTime;
      void main() { vec3 p = position; vec3 n = normal; vUv = uv; vC = vec3(1.0);
        #ifdef USE_COLOR
          vC *= color;
        #endif
        #ifdef USE_INSTANCING_COLOR
          vC *= instanceColor;
        #endif
        mat4 M = modelMatrix;
        #ifdef USE_INSTANCING
          M = M * instanceMatrix;
        #endif
        ${vert}
        vec4 w = M * vec4(p, 1.0); vP = w.xyz; vN = normalize(mat3(M) * n); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vP, vN, vC; varying vec2 vUv; ${head} ${AIR}
      void main() { vec3 base = vC; vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; float a = 1.0; vec3 extra = vec3(0.0); ${frag}
        gl_FragColor = vec4(night(base, N, vP, ${wrap.toFixed(2)}, ${lamp.toFixed(2)}) + extra, a); }`,
  });
}

// ---- building: many little shapes poured into one mesh ---------------------------------------------------------------
export class Heap {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.uv = []; this.idx = []; }
  add(geo, colour, m = new THREE.Matrix4(), tone = null) {
    const p = geo.attributes.position; const n = geo.attributes.normal; const t = geo.attributes.uv; const base = this.pos.length / 3; const nm = new THREE.Matrix3().getNormalMatrix(m); const v = new THREE.Vector3(); const w = new THREE.Vector3(); const c = new THREE.Color(colour);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); w.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.pos.push(v.x, v.y, v.z); this.nor.push(w.x, w.y, w.z); this.uv.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0); const k = tone ? tone(v, w, c) : c; this.col.push(k.r, k.g, k.b); }
    const ix = geo.index; const count = ix ? ix.count : p.count; for (let i = 0; i < count; i++) this.idx.push(base + (ix ? ix.getX(i) : i));
  }
  mesh(mat) { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['color', this.col, 3], ['uv', this.uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.idx); return new THREE.Mesh(g, mat); }
}
export const at = (x, y, z, s = 1, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
export function texture(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t; }
/** A Japanese maple's leaf: seven fingers. */
export function leafTexture() {
  return texture(128, 128, (q) => {
    q.translate(64, 74); q.fillStyle = '#fff'; q.strokeStyle = '#fff'; q.lineWidth = 4; q.beginPath(); q.moveTo(0, 0); q.lineTo(2, 50); q.stroke();
    for (const [a, l, w] of [[0, 68, 11], [0.62, 62, 10.5], [-0.62, 62, 10.5], [1.22, 52, 9.5], [-1.22, 52, 9.5], [1.95, 36, 7.5], [-1.95, 36, 7.5]]) { q.save(); q.rotate(a); q.beginPath(); q.moveTo(0, 6); q.quadraticCurveTo(w * 1.5, -l * 0.42, 0, -l); q.quadraticCurveTo(-w * 1.5, -l * 0.42, 0, 6); q.fill(); q.restore(); }
  });
}
/** Soft light: a round glow that adds to whatever is behind it. */
export function glow(size, colour, strength = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(colour) }, uK: { value: strength }, uS: { value: size } },
    vertexShader: 'varying vec2 vU; uniform float uS; void main() { vU = position.xy * 2.0; vec4 c = viewMatrix * modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * uS; gl_Position = projectionMatrix * c; }',
    fragmentShader: 'varying vec2 vU; uniform vec3 uC; uniform float uK; void main() { float d = length(vU); float a = exp(-d * d * 9.0) * 0.55 + exp(-d * 3.2) * 0.35; gl_FragColor = vec4(uC * a * uK * smoothstep(1.0, 0.6, d), 1.0); }' }));
  m.frustumCulled = false; m.renderOrder = 20; return m;
}
