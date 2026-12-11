// How the little world inside the globe is built and lit. Every lamp is worked out once, when the page opens, into a block of light that everything then reads: so the light of a window lies on the snow before it, and stops at walls.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;

let seed = 5;
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const R = (a, b) => a + (b - a) * rnd();
export const pick = (a) => a[Math.floor(rnd() * a.length)];

// ---- the block of light ---------------------------------------------------------------------------------------------------------------
export const LO = [-8, -1.2, -8]; export const CELL = 0.25; export const N = [64, 52, 64];
export const U = { uTime: { value: 0 }, uVol: { value: null }, uLo: { value: new THREE.Vector3(...LO) }, uSize: { value: new THREE.Vector3(N[0] * CELL, N[1] * CELL, N[2] * CELL) } };
const solids = []; let lamps = []; const lumps = [];
/** From now on lamps go into this list. */
export const lampsInto = (list) => { lamps = list; };
// the daylight of the season: shade, sky, the main light and where it comes from, the light from the other side, how much the lamps count, the two greens of the ground
const v = (...a) => new THREE.Vector3(...a); Object.assign(U, { uSkyA: { value: v(0.040, 0.055, 0.100) }, uSkyB: { value: v(0.150, 0.205, 0.330) }, uKey: { value: v(0.27, 0.35, 0.52) }, uKeyD: { value: v(0.50, 0.62, 0.60).normalize() }, uFill: { value: v(0.10, 0.17, 0.30) }, uG1: { value: v(0.3, 0.5, 0.2) }, uG2: { value: v(0.4, 0.6, 0.2) }, uSunny: { value: 0 } });
/** A round thing that stops light. */
export const lump = (x, y, z, rx, ry, rz) => lumps.push([x, y, z, rx, ry, rz]);
export const solid = (x0, x1, y0, y1, z0, z1) => solids.push([x0, x1, y0, y1, z0, z1]);
/** A lamp: where, its colour, how strong, and how far it reaches. */
export function lamp(x, y, z, colour, power = 1, reach = 4) { const c = new THREE.Color(colour); lamps.push([x, y, z, c.r * power, c.g * power, c.b * power, reach]); }
export function bake(lamps, sun = null) {
  const [nx, ny, nz] = N; const n = nx * ny * nz; const sy = nx; const sz = nx * ny; const occ = new Uint8Array(n); const C = CELL; const span = (a, b, k) => { const i = Math.max(0, Math.min(N[k] - 1, Math.round((a - LO[k]) / C))); const j = Math.max(i + 1, Math.min(N[k], Math.round((b - LO[k]) / C))); return [i, j]; };
  for (const s of solids) { const [i0, i1] = span(s[0], s[1], 0); const [j0, j1] = span(s[2], s[3], 1); const [k0, k1] = span(s[4], s[5], 2); for (let k = k0; k < k1; k++) for (let j = j0; j < j1; j++) occ.fill(1, k * sz + j * sy + i0, k * sz + j * sy + i1); }
  for (const [x, y, z, rx, ry, rz] of lumps) { const [i0, i1] = span(x - rx, x + rx, 0); const [j0, j1] = span(y - ry, y + ry, 1); const [k0, k1] = span(z - rz, z + rz, 2); for (let k = k0; k < k1; k++) for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const X = ((i + 0.5) * C + LO[0] - x) / rx; const Y = ((j + 0.5) * C + LO[1] - y) / ry; const Z = ((k + 0.5) * C + LO[2] - z) / rz; if (X * X + Y * Y + Z * Z < 1) occ[k * sz + j * sy + i] = 1; } }
  const L = new Float32Array(n * 3);
  for (const [lx, ly, lz, r, g, b, reach] of lamps) {
    const px = (lx - LO[0]) / C - 0.5; const py = (ly - LO[1]) / C - 0.5; const pz = (lz - LO[2]) / C - 0.5; const rr = reach / C; const a = (p, k) => [Math.max(0, Math.ceil(p - rr)), Math.min(N[k] - 1, Math.floor(p + rr))]; const [i0, i1] = a(px, 0); const [j0, j1] = a(py, 1); const [k0, k1] = a(pz, 2);
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const q = k * sz + j * sy + i; if (occ[q]) continue; const dx = px - i; const dy = py - j; const dz = pz - k; const d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > rr) continue; const w = 1 - d / rr; const f = w * w / (0.35 + d * C * d * C * 0.55); if (f < 0.006) continue;
      const m = Math.ceil(d); let open = true; for (let s = 1; s < m; s++) { const t = s / m; if (occ[Math.round(k + dz * t) * sz + Math.round(j + dy * t) * sy + Math.round(i + dx * t)]) { open = s > m - 1.6; break; } } if (!open) continue; L[q * 3] += r * f; L[q * 3 + 1] += g * f; L[q * 3 + 2] += b * f;
    }
  }
  // the sun, where nothing stands in its way
  if (sun) { const d = new THREE.Vector3(...sun.way).normalize(); const [sr, sg, sb] = sun.light; for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = k * sz + j * sy + i; if (occ[q]) continue; let open = 1; let x = i; let y = j; let z = k; for (let s = 0; s < 70; s++) { x += d.x; y += d.y; z += d.z; const a = Math.round(x); const b = Math.round(y); const c = Math.round(z); if (a < 0 || b < 0 || c < 0 || a >= nx || b >= ny || c >= nz) break; if (s > 0 && occ[c * sz + b * sy + a]) { open = 0; break; } } if (open) { L[q * 3] += sr; L[q * 3 + 1] += sg; L[q * 3 + 2] += sb; } } }
  // what comes back off the walls: the light is let seep from cell to cell
  let A = L.slice(); let B = new Float32Array(n * 3); const step = [-1, 1, -sy, sy, -sz, sz];
  for (let pass = 0; pass < 8; pass++) { for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const q = k * sz + j * sy + i; if (occ[q]) continue; let r = 0; let g = 0; let b = 0; for (let s = 0; s < 6; s++) { const p = q + step[s]; if (occ[p]) { r += A[q * 3] * 0.62; g += A[q * 3 + 1] * 0.58; b += A[q * 3 + 2] * 0.56; } else { r += A[p * 3]; g += A[p * 3 + 1]; b += A[p * 3 + 2]; } } B[q * 3] = r / 6; B[q * 3 + 1] = g / 6; B[q * 3 + 2] = b / 6; } [A, B] = [B, A]; }
  for (let q = 0; q < n * 3; q++) L[q] = L[q] * 0.75 + A[q] * 0.55;
  // how open the air is round about
  let O = new Float32Array(n); let T = new Float32Array(n); for (let q = 0; q < n; q++) O[q] = occ[q] ? 0 : 1; const dims = [[1, nx], [sy, ny], [sz, nz]]; for (const [st, len] of dims) { for (let q = 0; q < n; q++) { const at = Math.floor(q / st) % len; let s = 0; for (let o = -3; o <= 3; o++) { const e = at + o; s += e < 0 || e >= len ? 1 : O[q + o * st]; } T[q] = s / 7; } [O, T] = [T, O]; }
  // and the walls take the light of the air beside them, so that no dark leaks out of them
  const filled = occ.slice(); for (let pass = 0; pass < 2; pass++) { const was = filled.slice(); for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const q = k * sz + j * sy + i; if (!was[q]) continue; let r = 0; let g = 0; let b = 0; let m = 0; for (let s = 0; s < 6; s++) { const p = q + step[s]; if (was[p]) continue; r += L[p * 3]; g += L[p * 3 + 1]; b += L[p * 3 + 2]; m++; } if (m) { L[q * 3] = r / m; L[q * 3 + 1] = g / m; L[q * 3 + 2] = b / m; filled[q] = 0; } } }
  const out = new Uint8Array(n * 4); for (let q = 0; q < n; q++) { for (let c = 0; c < 3; c++) out[q * 4 + c] = Math.min(255, Math.round(Math.sqrt(Math.min(1, L[q * 3 + c] / 5)) * 255)); out[q * 4 + 3] = Math.round(Math.min(1, O[q]) * 255); }
  const t = new THREE.Data3DTexture(out, nx, ny, nz); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

// ---- the paint ----------------------------------------------------------------------------------------------------------------------------
export const NOISE = /* glsl */`
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { return vn(p) * .5 + vn(p * 2.1 + 3.) * .27 + vn(p * 4.3 + 7.) * .15 + vn(p * 8.9 + 1.) * .08; }`;
export const LIGHT = /* glsl */`
  precision highp sampler3D; uniform sampler3D uVol; uniform vec3 uLo, uSize, uSkyA, uSkyB, uKey, uKeyD, uFill, uG1, uG2; uniform float uTime, uSunny; ${NOISE}
  vec4 vol(vec3 p) { vec4 t = texture(uVol, (p - uLo) / uSize); return vec4(t.rgb * t.rgb * 5., t.a); }
  vec3 lit(vec3 base, vec3 N, vec3 P, float gloss, float F0) {
    vec4 a = vol(P + N * .20), b = vol(P + N * .60); vec3 L = a.rgb * .5 + b.rgb * .5; L = L * .62; L = L / (1. + max(L.r, max(L.g, L.b)) * .62); float ao = smoothstep(.05, .9, a.a * .55 + b.a * .45);
    vec3 c = base * (mix(uSkyA, uSkyB, N.y * .5 + .5) * (.30 + .70 * ao) + L * 1.15);
    c += base * uKey * max(0., dot(N, uKeyD)) * (.25 + .75 * ao); c += base * uFill * max(0., dot(N, normalize(vec3(-.85, .25, .30)))) * ao;
    vec3 V = normalize(cameraPosition - P); float rim = pow(1. - max(dot(N, V), 0.), 3.); c += base * vec3(.14, .22, .36) * rim * ao;
    if (gloss > .01) { vec3 Q = reflect(-V, N); vec3 s = vol(P + N * .15 + Q * .4).rgb * .35 + vol(P + N * .15 + Q * 1.0).rgb * .3 + vol(P + N * .15 + Q * 1.9).rgb * .25 + vol(P + N * .15 + Q * 3.1).rgb * .2; float F = F0 + (1. - F0) * pow(1. - max(dot(N, V), 0.), 4.); c += (s + vec3(.10, .16, .26) * smoothstep(-.2, .8, Q.y)) * F * gloss; }
    return c;
  }
  // stones laid in a wall: where the nearest one is, how far to the gap, which one it is
  vec4 stones(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; vec2 g, id; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)); vec2 c = o + .5 + .36 * (vec2(h2(i + o), h2(i + o + 57.)) - .5) * 2. - f; vec2 d = abs(c); float l = pow(pow(d.x, 3.) + pow(d.y, 3.), 1. / 3.); if (l < a) { b = a; a = l; g = c; id = i + o; } else if (l < b) b = l; } return vec4(g, b - a, h2(id + 3.)); }`;
const VERT = 'attribute vec3 color; attribute vec2 aWhat; varying vec3 vP, vN, vC; varying vec2 vW, vUv; void main() { vC = color; vW = aWhat; vUv = uv; mat4 M = modelMatrix; vec4 w = M * vec4(position, 1.); vP = w.xyz; vN = mat3(M) * normal; gl_Position = projectionMatrix * viewMatrix * w; }';
export const PLAIN = 0; export const STONE = 1; export const PLANK = 2; export const SNOW = 3; export const BARK = 4; export const LEAF = 5; export const GLOW = 6; export const ICE = 7; export const PANE = 8; export const SKIN = 9; export const GRASS = 10;
export const paint = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: VERT, fragmentShader: `varying vec3 vP, vN, vC; varying vec2 vW, vUv; ${LIGHT}
  void main() { vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vP); float w = vW.x; if (w < 8.5 && dot(N, V) < 0. && w > 4.5) N = -N; vec3 base = vC; vec2 q = abs(N.y) > .7 ? vP.xz : abs(N.x) > .7 ? vP.zy : vP.xy; float gloss = 0., F0 = .04; vec3 c;
    if (w > 5.5 && w < 6.5) { gl_FragColor = vec4(vC * vW.y, 1.); return; }
    if (w > .5 && w < 1.5) { vec4 s = stones(q / vec2(.40, .25)); float m = smoothstep(.03, .20, s.z); vec3 T = abs(N.x) > .7 ? vec3(0., 0., 1.) : vec3(1., 0., 0.); N = normalize(N - (T * s.x * 1.1 + vec3(0., 1., 0.) * s.y * 1.0) * m); base = mix(vec3(.16, .13, .12), base * mix(vec3(.62, .58, .58), vec3(1.25, 1.12, .98), s.w), m); base *= .82 + .36 * vn(q * 13.); }
    else if (w > 1.5 && w < 2.5) { float x = q.x / .17; float f = fract(x); base *= mix(.45, 1., smoothstep(.0, .10, f) * smoothstep(1., .9, f)) * (.75 + .3 * h2(vec2(floor(x), 3.))) * (.75 + .5 * vn(vec2(q.x * 30., q.y * 2.2))); }
    else if (w > 2.5 && w < 3.5) { float e = .06; float n0 = fbm(q * 2.2), nx = fbm((q + vec2(e, 0.)) * 2.2), ny = fbm((q + vec2(0., e)) * 2.2); N = normalize(N + vec3(n0 - nx, .0, n0 - ny) * 2.4); vec3 s = vol(vP + N * .5).rgb + vol(vP + N * 1.1).rgb * .6; c = lit(base, N, vP, 0., .04); c = mix(c, c * vec3(1.04, .90, .74), smoothstep(.12, .9, s.r) * .8); c = c / (1. + max(0., max(c.r, max(c.g, c.b)) - .62) * .75); float sp = step(.988, h2(floor(q * 26.) + floor(vP.y * 13.))); c += sp * (vol(vP + N * .4).rgb * .5 + .10) * vec3(1., .97, .92); gl_FragColor = vec4(c, 1.); return; }
    else if (w > 3.5 && w < 4.5) { float n = fbm(vec2(vUv.x * 15. + fbm(vP.xy * 2.) * 2.2, vUv.y * 1.3)); float r = smoothstep(.25, .68, n); base *= mix(.34, 1.25, r); vec3 d = dFdx(vP) * dFdy(n) - dFdy(vP) * dFdx(n); N = normalize(N + normalize(d + 1e-5) * .25 * (1. - r)); gloss = .25; }
    else if (w > 4.5 && w < 5.5) { base *= .7 + .6 * h2(floor(vUv * 1.01) + vC.xy * 40.); c = lit(base, normalize(N + vec3(0., .3, 0.)), vP, 0., .04); c += base * vol(vP + V * .35).rgb * mix(.35, .03, uSunny); gl_FragColor = vec4(c, 1.); return; }
    else if (w > 6.5 && w < 7.5) { N = normalize(N + vec3(vn(vP.xz * 2.2) - .5, 0., vn(vP.zx * 2.2 + 9.) - .5) * .10); base *= .7 + .6 * fbm(vP.xz * 1.6); gloss = 2.6; F0 = .30; }
    else if (w > 7.5 && w < 8.5) { float d = length((vUv - vec2(.5, .42)) * vec2(1., .85)); c = vC * vW.y * mix(1.1, .42, smoothstep(.05, .75, d)) * (.85 + .25 * vn(vUv * 6.)); gl_FragColor = vec4(c, 1.); return; }
    else if (w > 9.5) { float m = fbm(vP.xz * 1.1); base = mix(uG1, uG2, smoothstep(.3, .7, m)) * (.72 + .5 * vn(vP.xz * vec2(19., 13.))) * vC; N = normalize(N + vec3(vn(vP.xz * 9.) - .5, 0., vn(vP.zx * 9. + 5.) - .5) * .5); c = lit(base, N, vP, 0., .04); gl_FragColor = vec4(c, 1.); return; }
    else if (w > 8.5) { c = lit(base, N, vP, 0., .04); c += base * vec3(.20, .22, .28) * (.4 + .6 * max(0., dot(N, V))); gl_FragColor = vec4(c, 1.); return; }
    else { base *= .88 + .24 * vn(q * 9.); gloss = .15; }
    gl_FragColor = vec4(lit(base, N, vP, gloss, F0), 1.); }` });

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
  box(x, y, z, w, h, d, colour, what = 0, k = 1, ry = 0) { if (!this.moving && !ry && this.base === ONE && what !== GLOW && what !== PANE && what !== SKIN && (w > 0.35) + (h > 0.35) + (d > 0.35) >= 2 && w * h * d > 0.03) solid(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2); return this.add(new THREE.BoxGeometry(w, h, d), colour, put(x, y + h / 2, z, 1, ry), what, k); }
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
