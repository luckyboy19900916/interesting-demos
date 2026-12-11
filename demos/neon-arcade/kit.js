// How things are built and lit here. Every lamp is worked out once, when the page opens, into a block of light that the whole scene then reads: so light stops at walls, spills down stairs, and lies blurred on a wet road.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;

let seed = 5;
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const R = (a, b) => a + (b - a) * rnd();
export const pick = (a) => a[Math.floor(rnd() * a.length)];

// ---- the block of light ---------------------------------------------------------------------------------------------------------------
export const LO = [-6.4, -1.6, -6.4]; export const CELL = 0.2; export const N = [66, 62, 66];
export const U = { uTime: { value: 0 }, uRain: { value: 1 }, uClear: { value: 0 }, uLamp: { value: new THREE.Vector4(0, 1, 3, 0) }, uVol: { value: null }, uLo: { value: new THREE.Vector3(...LO) }, uSize: { value: new THREE.Vector3(N[0] * CELL, N[1] * CELL, N[2] * CELL) } };
const solids = []; const lamps = [];
export const solid = (x0, x1, y0, y1, z0, z1) => solids.push([x0, x1, y0, y1, z0, z1]);
/** A lamp: where, its colour, how strong, and how far it reaches. */
export function lamp(x, y, z, colour, power = 1, reach = 4) { const c = new THREE.Color(colour); lamps.push([x, y, z, c.r * power, c.g * power, c.b * power, reach]); }
export function bake() {
  const [nx, ny, nz] = N; const n = nx * ny * nz; const sy = nx; const sz = nx * ny; const occ = new Uint8Array(n); const C = CELL; const span = (a, b, k) => { const i = Math.max(0, Math.min(N[k] - 1, Math.round((a - LO[k]) / C))); const j = Math.max(i + 1, Math.min(N[k], Math.round((b - LO[k]) / C))); return [i, j]; };
  for (const s of solids) { const [i0, i1] = span(s[0], s[1], 0); const [j0, j1] = span(s[2], s[3], 1); const [k0, k1] = span(s[4], s[5], 2); for (let k = k0; k < k1; k++) for (let j = j0; j < j1; j++) occ.fill(1, k * sz + j * sy + i0, k * sz + j * sy + i1); }
  const L = new Float32Array(n * 3);
  for (const [lx, ly, lz, r, g, b, reach] of lamps) {
    const px = (lx - LO[0]) / C - 0.5; const py = (ly - LO[1]) / C - 0.5; const pz = (lz - LO[2]) / C - 0.5; const rr = reach / C; const a = (p, k) => [Math.max(0, Math.ceil(p - rr)), Math.min(N[k] - 1, Math.floor(p + rr))]; const [i0, i1] = a(px, 0); const [j0, j1] = a(py, 1); const [k0, k1] = a(pz, 2);
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const q = k * sz + j * sy + i; if (occ[q]) continue; const dx = px - i; const dy = py - j; const dz = pz - k; const d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > rr) continue; const w = 1 - d / rr; const f = w * w / (0.35 + d * C * d * C * 0.55); if (f < 0.006) continue;
      const m = Math.ceil(d); let open = true; for (let s = 1; s < m; s++) { const t = s / m; if (occ[Math.round(k + dz * t) * sz + Math.round(j + dy * t) * sy + Math.round(i + dx * t)]) { open = s > m - 1.6; break; } } if (!open) continue; L[q * 3] += r * f; L[q * 3 + 1] += g * f; L[q * 3 + 2] += b * f;
    }
  }
  // what comes back off the walls: the light is let seep from cell to cell
  let A = L.slice(); let B = new Float32Array(n * 3); const step = [-1, 1, -sy, sy, -sz, sz];
  for (let pass = 0; pass < 8; pass++) { for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const q = k * sz + j * sy + i; if (occ[q]) continue; let r = 0; let g = 0; let b = 0; for (let s = 0; s < 6; s++) { const p = q + step[s]; if (occ[p]) { r += A[q * 3] * 0.62; g += A[q * 3 + 1] * 0.58; b += A[q * 3 + 2] * 0.56; } else { r += A[p * 3]; g += A[p * 3 + 1]; b += A[p * 3 + 2]; } } B[q * 3] = r / 6; B[q * 3 + 1] = g / 6; B[q * 3 + 2] = b / 6; } [A, B] = [B, A]; }
  for (let q = 0; q < n * 3; q++) L[q] = L[q] * 0.75 + A[q] * 0.55;
  // how open the air is round about
  let O = new Float32Array(n); let T = new Float32Array(n); for (let q = 0; q < n; q++) O[q] = occ[q] ? 0 : 1; const dims = [[1, nx], [sy, ny], [sz, nz]]; for (const [st, len] of dims) { for (let q = 0; q < n; q++) { const at = Math.floor(q / st) % len; let s = 0; for (let o = -3; o <= 3; o++) { const e = at + o; s += e < 0 || e >= len ? 1 : O[q + o * st]; } T[q] = s / 7; } [O, T] = [T, O]; }
  // and the walls take the light of the air beside them, so that no dark leaks out of them
  const filled = occ.slice(); for (let pass = 0; pass < 2; pass++) { const was = filled.slice(); for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const q = k * sz + j * sy + i; if (!was[q]) continue; let r = 0; let g = 0; let b = 0; let m = 0; for (let s = 0; s < 6; s++) { const p = q + step[s]; if (was[p]) continue; r += L[p * 3]; g += L[p * 3 + 1]; b += L[p * 3 + 2]; m++; } if (m) { L[q * 3] = r / m; L[q * 3 + 1] = g / m; L[q * 3 + 2] = b / m; filled[q] = 0; } } }
  const out = new Uint8Array(n * 4); for (let q = 0; q < n; q++) { for (let c = 0; c < 3; c++) out[q * 4 + c] = Math.min(255, Math.round(Math.sqrt(Math.min(1, L[q * 3 + c] / 5)) * 255)); out[q * 4 + 3] = Math.round(Math.min(1, O[q]) * 255); }
  const t = new THREE.Data3DTexture(out, nx, ny, nz); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; U.uVol.value = t;
}

// ---- the paint ----------------------------------------------------------------------------------------------------------------------------
export const LIGHT = /* glsl */`
  precision highp sampler3D; uniform sampler3D uVol; uniform vec3 uLo, uSize; uniform vec4 uLamp; uniform float uTime;
  vec4 vol(vec3 p) { vec4 t = texture(uVol, (p - uLo) / uSize); return vec4(t.rgb * t.rgb * 5., t.a); }
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { return vn(p) * .5 + vn(p * 2.1 + 3.) * .27 + vn(p * 4.3 + 7.) * .15 + vn(p * 8.9 + 1.) * .08; }
  vec3 lit(vec3 base, vec3 N, vec3 P, float gloss, float F0) {
    vec4 a = vol(P + N * .20), b = vol(P + N * .55); vec3 L = a.rgb * .5 + b.rgb * .42; L = L / (1. + max(L.r, max(L.g, L.b)) * .42); float ao = a.a * .6 + b.a * .4; ao = smoothstep(.05, .85, ao);
    vec3 sky = mix(vec3(.075, .068, .140), vec3(.180, .185, .350), N.y * .5 + .5); vec3 c = base * (sky * (.3 + .7 * ao) + L);
    vec3 hl = uLamp.xyz - P; float hd = dot(hl, hl); c += base * vec3(1.05, .86, .66) * uLamp.w * max(0., dot(N, hl) / sqrt(hd + .01) * .6 + .4) * smoothstep(4.2, .0, hd);
    c += base * vec3(.10, .12, .24) * max(0., dot(N, normalize(vec3(.2, .8, .5)))) * ao; float rim = pow(1. - max(dot(N, normalize(cameraPosition - P)), 0.), 3.); c += base * rim * vec3(.22, .20, .42) * ao * .6;
    if (gloss > .01) { vec3 V = normalize(cameraPosition - P); vec3 Q = reflect(-V, N); vec3 s = vol(P + N * .15 + Q * .4).rgb * .35 + vol(P + N * .15 + Q * 1.0).rgb * .3 + vol(P + N * .15 + Q * 1.9).rgb * .22 + vol(P + N * .15 + Q * 3.1).rgb * .18; float F = F0 + (1. - F0) * pow(1. - max(dot(N, V), 0.), 4.); c += s * F * gloss; }
    return c;
  }`;
const VERT = 'attribute vec3 color; attribute vec2 aWhat; varying vec3 vP, vN, vC; varying vec2 vW, vUv; void main() { vC = color; vW = aWhat; vUv = uv; mat4 M = modelMatrix; vec4 w = M * vec4(position, 1.); vP = w.xyz; vN = mat3(M) * normal; gl_Position = projectionMatrix * viewMatrix * w; }';
export const PLAIN = 0; export const BRICK = 1; export const TILE = 2; export const ROCK = 3; export const ROAD = 4; export const METAL = 5; export const GLOW = 6; export const FLOOR = 7; export const PANE = 8; export const LEAF = 9;
export const paint = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: `varying vec3 vP, vN, vC; varying vec2 vW, vUv; ${LIGHT}
  void main() {
    vec3 N = normalize(vN); vec3 base = vC; vec2 q = abs(N.y) > .7 ? vP.xz : abs(N.x) > .7 ? vP.zy : vP.xy; float w = vW.x; float gloss = 0., F0 = .04; float px = fwidth(q.x) + fwidth(q.y);
    if (w > 5.5 && w < 6.5) { gl_FragColor = vec4(vC * vW.y, 1.); return; }
    if (w < .5) { base *= .92 + .14 * vn(q * 9.); }
    else if (w < 1.5) { vec2 s = q / vec2(.24, .085); s.x += .5 * mod(floor(s.y), 2.); vec2 f = fract(s); float m = smoothstep(.0, .10, f.x) * smoothstep(.0, .22, f.y); float far = smoothstep(.02, .06, px); base *= mix(mix(.62, 1., m) * (.78 + .40 * h2(floor(s))), .93, far); base *= .82 + .3 * fbm(q * .7); }
    else if (w < 2.5) { vec2 s = q / vec2(.30, .15); s.x += .5 * mod(floor(s.y), 2.); vec2 f = fract(s); float m = smoothstep(.0, .07, f.x) * smoothstep(.0, .13, f.y); base *= mix(mix(.74, 1., m) * (.95 + .08 * h2(floor(s))), .95, smoothstep(.02, .06, px)); gloss = .5; }
    else if (w < 3.5) { vec2 s = vec2(q.x * .55, q.y * 1.9) + vP.z * .17; float n = fbm(s + vn(q * .8) * 1.1); float seam = smoothstep(.06, .0, abs(fract(q.y * .62 + fbm(q * .5) * .9) - .5)); base *= .48 + .95 * n; base *= 1. - seam * .45; float st = smoothstep(.80, .86, vn(q * 3.1 + 9.)); base = mix(base, base * 1.6 + .02, st * .5); base *= .85 + .3 * h2(floor(q * 26.)); }
    else if (w < 4.5) { float pud = smoothstep(.40, .62, vn(q * .7 + 2.) * .7 + vn(q * 2.3) * .3); base *= .80 + .35 * vn(q * 14.); gloss = mix(.75, 1.5, pud); F0 = mix(.10, .22, pud); N = normalize(N + vec3(vn(q * 12.) - .5, 0., vn(q * 12. + 5.) - .5) * .10 * (1. - pud * .7)); }
    else if (w < 5.5) { gloss = vW.y; F0 = .22; }
    else if (w < 7.5) { vec2 f = fract(q / .62); float m = smoothstep(.0, .035, f.x) * smoothstep(.0, .035, f.y); base *= mix(mix(.80, 1., m), .97, smoothstep(.02, .06, px)) * (.93 + .12 * vn(q * 2.)); gloss = .9; F0 = .06; }
    else if (w < 8.5) { float r = h2(floor(vP.xy * vec2(1.7, 1.1)) + 7.); vec3 c = base * vW.y * (.42 + .75 * vUv.y); float side = smoothstep(.0, .02, abs(vUv.x - .5) - .27 - .08 * r); c *= mix(1., .55 + .25 * sin(vUv.x * 60.) * .4, side * step(.35, r)); c *= .8 + .3 * vn(vUv * vec2(5., 7.) + r * 40.); gl_FragColor = vec4(c, 1.); return; }
    else { base *= .6 + .8 * h2(floor(q * 11.) + floor(vP.z * 9.)); }
    gl_FragColor = vec4(lit(base, N, vP, gloss, F0), 1.);
  }` });

const v3 = new THREE.Vector3(); const nm = new THREE.Matrix3(); const ONE = new THREE.Matrix4();
export const put = (x = 0, y = 0, z = 0, s = 1, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
export class Kit {
  constructor(moving = false) { this.pos = []; this.nor = []; this.col = []; this.wha = []; this.uv = []; this.idx = []; this.base = ONE; this.moving = moving; }
  add(geo, colour, m = ONE, what = 0, k = 1) {
    const M = this.base.clone().multiply(m); const p = geo.attributes.position; const n = geo.attributes.normal; const t = geo.attributes.uv; const b = this.pos.length / 3; nm.getNormalMatrix(M); const c = new THREE.Color(colour);
    for (let i = 0; i < p.count; i++) { v3.fromBufferAttribute(p, i).applyMatrix4(M); this.pos.push(v3.x, v3.y, v3.z); v3.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.nor.push(v3.x, v3.y, v3.z); this.col.push(c.r, c.g, c.b); this.wha.push(what, k); this.uv.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0); }
    const ix = geo.index; const e = ix ? ix.count : p.count; for (let i = 0; i < e; i++) this.idx.push(b + (ix ? ix.getX(i) : i)); return this;
  }
  /** A box: the middle of its foot at x, y, z. Big ones stop light. */
  box(x, y, z, w, h, d, colour, what = 0, k = 1, ry = 0) { if (!this.moving && !ry && this.base === ONE && what !== GLOW && what !== PANE && (w > 0.35) + (h > 0.35) + (d > 0.35) >= 2 && w * h * d > 0.03) solid(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2); return this.add(new THREE.BoxGeometry(w, h, d), colour, put(x, y + h / 2, z, 1, ry), what, k); }
  /** A box with its edges rounded off, like a toy. */
  soft(x, y, z, w, h, d, r, colour, what = 0, k = 1, ry = 0) {
    const g = new THREE.BoxGeometry(w, h, d, 5, 5, 5); const p = g.attributes.position; const n = g.attributes.normal; const half = [w / 2, h / 2, d / 2]; const at = (v, H) => { const i = Math.round((v / H * 0.5 + 0.5) * 5); return [-H, -H + r * 0.3, -H + r, H - r, H - r * 0.3, H][i]; }; const a = new THREE.Vector3(); const b = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { a.set(at(p.getX(i), half[0]), at(p.getY(i), half[1]), at(p.getZ(i), half[2])); b.set(Math.max(-half[0] + r, Math.min(half[0] - r, a.x)), Math.max(-half[1] + r, Math.min(half[1] - r, a.y)), Math.max(-half[2] + r, Math.min(half[2] - r, a.z))); a.sub(b); if (a.lengthSq() > 1e-9) { a.normalize(); p.setXYZ(i, b.x + a.x * r, b.y + a.y * r, b.z + a.z * r); n.setXYZ(i, a.x, a.y, a.z); } }
    if (!this.moving && !ry && this.base === ONE && what !== GLOW && what !== PANE && w * h * d > 0.03) solid(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2); return this.add(g, colour, put(x, y + h / 2, z, 1, ry), what, k);
  }
  /** The same from edge to edge. */
  slab(x0, x1, y0, y1, z0, z1, colour, what = 0, k = 1) { return this.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, colour, what, k); }
  cyl(x, y, z, r, h, colour, what = 0, k = 1, r1 = r, n = 12) { return this.add(new THREE.CylinderGeometry(r1, r, h, n), colour, put(x, y + h / 2, z), what, k); }
  ball(x, y, z, r, colour, what = 0, k = 1, s = [1, 1, 1], n = 10) { return this.add(new THREE.SphereGeometry(r, n, Math.max(5, n * 0.7 | 0)), colour, put(x, y, z, s), what, k); }
  rod(a, b, r, colour, what = 0, k = 1, n = 5, r1 = r) { const A = new THREE.Vector3(...a); const B = new THREE.Vector3(...b); const l = A.distanceTo(B); const g = new THREE.CylinderGeometry(r1, r, l, n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); g.translate(...A.add(B).multiplyScalar(0.5).toArray()); return this.add(g, colour, ONE, what, k); }
  geo() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['color', this.col, 3], ['aWhat', this.wha, 2], ['uv', this.uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.idx); return g; }
  mesh(mat = paint) { const m = new THREE.Mesh(this.geo(), mat); m.frustumCulled = false; return m; }
}
/** Something printed or lit up: what `draw` puts on a canvas, as a w by h sheet. glow 0 is paper, more is a lamp of its own; `clear` leaves out what is not drawn. */
export function sheet(w, h, res, draw, { glow = 0, clear = false } = {}) {
  const c = document.createElement('canvas'); c.width = Math.round(w * res); c.height = Math.round(h * res); const q = c.getContext('2d'); draw(q, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms: { ...U, uMap: { value: t } }, transparent: clear, depthWrite: !clear, blending: clear ? THREE.AdditiveBlending : THREE.NormalBlending, vertexShader: 'varying vec2 vUv; varying vec3 vP, vN; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `varying vec2 vUv; varying vec3 vP, vN; uniform sampler2D uMap; ${LIGHT} void main() { vec4 t = texture2D(uMap, vUv); ${glow ? `gl_FragColor = vec4(t.rgb * ${glow.toFixed(2)}, t.a);` : 'gl_FragColor = vec4(lit(t.rgb, normalize(vN), vP, .0, .04), 1.);'} }` }));
  m.frustumCulled = false; if (clear) m.renderOrder = 5; return m;
}
