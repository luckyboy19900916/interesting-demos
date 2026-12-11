// The ice: a dark mirror that has been painted on. Under the paint lie the sky, the trees upside down, and the lantern as a red glow.
import * as THREE from 'three';
import { U, LIGHT, rnd, R, reseed } from './kit.js';

/** One square of painted ice, that repeats. Red: brush strokes. Green: cracks and scratches. Blue: crumbs of snow. */
export function strokes(n = 1024) {
  reseed(4); const cv = () => { const c = document.createElement('canvas'); c.width = c.height = n; return c.getContext('2d'); };
  const around = (x, y, reach, f) => { for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) if (x + ox > -reach && x + ox < n + reach && y + oy > -reach && y + oy < n + reach) f(x + ox, y + oy); };
  const a = cv(); a.fillStyle = '#808080'; a.fillRect(0, 0, n, n); a.lineCap = 'round';
  for (let i = 0; i < 2600; i++) { const x = rnd() * n; const y = rnd() * n; const big = i < 500; const l = big ? R(90, 320) : R(16, 120); const way = (rnd() < 0.65 ? -0.35 : 1.15) + R(-0.5, 0.5); const bend = R(-30, 30); const g = rnd() < 0.5 ? 255 : 0; a.strokeStyle = `rgba(${g},${g},${g},${R(0.03, big ? 0.10 : 0.16)})`; a.lineWidth = big ? R(14, 46) : R(2, 13); const dx = Math.cos(way) * l; const dy = Math.sin(way) * l; around(x, y, 380, (X, Y) => { a.beginPath(); a.moveTo(X, Y); a.quadraticCurveTo(X + dx / 2 - dy / l * bend, Y + dy / 2 + dx / l * bend, X + dx, Y + dy); a.stroke(); }); }
  const b = cv(); b.fillStyle = '#000'; b.fillRect(0, 0, n, n); b.lineCap = 'round';
  const crack = (x, y, way, len, w, deep) => { const pts = [[x, y]]; let k = way; for (let s = 0; s < len; s += 14) { k += R(-0.16, 0.16); x += Math.cos(k) * 14; y += Math.sin(k) * 14; pts.push([x, y]); if (deep < 2 && rnd() < 0.09) crack(x, y, k + (rnd() < 0.5 ? 1 : -1) * R(0.4, 1.1), len * R(0.2, 0.5), w * 0.6, deep + 1); } const o = R(0.25, 0.8); for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { b.strokeStyle = `rgba(255,255,255,${o})`; b.lineWidth = w; b.beginPath(); pts.forEach((p, i) => b[i ? 'lineTo' : 'moveTo'](p[0] + ox, p[1] + oy)); b.stroke(); } };
  for (let i = 0; i < 11; i++) crack(rnd() * n, rnd() * n, R(0, 6.28), R(260, 720), R(0.8, 2.0), 0);
  for (let i = 0; i < 70; i++) { const x = rnd() * n; const y = rnd() * n; const k = R(-0.6, 0.2) + (i % 3 ? 0 : 1.6); const l = R(30, 190); b.strokeStyle = `rgba(255,255,255,${R(0.06, 0.3)})`; b.lineWidth = R(0.6, 1.4); around(x, y, 200, (X, Y) => { b.beginPath(); b.moveTo(X, Y); b.lineTo(X + Math.cos(k) * l, Y + Math.sin(k) * l); b.stroke(); }); }
  const d = cv(); d.fillStyle = '#000'; d.fillRect(0, 0, n, n);
  for (let i = 0; i < 760; i++) { const x = rnd() * n; const y = rnd() * n; const big = rnd() < 0.10; const r = big ? R(3, 8) : R(0.7, 2.3); d.fillStyle = `rgba(255,255,255,${big ? R(0.12, 0.4) : R(0.35, 1)})`; around(x, y, 10, (X, Y) => { d.beginPath(); d.ellipse(X, Y, r * R(1, 1.5), r, R(-0.6, 0.2), 0, 6.3); d.fill(); }); }
  const A = a.getImageData(0, 0, n, n).data; const B = b.getImageData(0, 0, n, n).data; const C = d.getImageData(0, 0, n, n).data; const out = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { out[i * 4] = A[i * 4]; out[i * 4 + 1] = B[i * 4]; out[i * 4 + 2] = C[i * 4]; out[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(out, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; U.uTex.value = t;
}

export const ICE = { uMir: { value: null }, uRes: { value: new THREE.Vector2() }, uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uC: { value: new THREE.Vector3() }, uHot: { value: new THREE.Vector3() }, uGlow: { value: new THREE.Vector4() }, uSky: { value: new THREE.Vector2() }, uAur: { value: 0 } };
export const ice = new THREE.Mesh(new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { ...U, ...ICE }, vertexShader: 'varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `varying vec3 vP; uniform sampler2D uMir; uniform vec2 uRes, uSky; uniform vec3 uA, uB, uC, uHot; uniform vec4 uGlow; uniform float uAur; ${LIGHT}
  void main() { vec2 p = vP.xz; vec2 s = gl_FragCoord.xy / uRes; vec3 t = texture2D(uTex, p / 9.).rgb; vec3 t2 = texture2D(uTex, p.yx / 17. + .37).rgb; vec3 t3 = texture2D(uTex, p / 31. + .7).rgb;
    vec3 V = normalize(vP - cameraPosition); vec3 Q = reflect(V, vec3(0., 1., 0.)); vec2 k = p + Q.xz / Q.y * 5. + uSky;
    float sky = fbm(k * .13 + (t3.r - .5) * .5); sky = smoothstep(.34, .62, sky + (t2.r - .5) * .14 + (t.r - .5) * .06); vec3 c = mix(uA, uB, sky); c = mix(c, uC, smoothstep(.50, .78, fbm(k * .21 + 9.) + (t.r - .5) * .6) * .5 * sky);
    c *= 1. + (t.r - .5) * .22 + (t2.r - .5) * .24;
    if (uAur > .01) { vec2 a = k * vec2(.13, .05) + vec2(uTime * .012, .4); float bend = fbm(a * 1.3 + uTime * .02) * 2.4; float f = abs(vn(vec2(a.x * 1.5 + bend, a.y * .8 + 4.)) - .5); float g = abs(vn(vec2(a.x * 1.1 - bend * .8 + 9., a.y * .6)) - .5); float u = smoothstep(.30, .0, f) * (.55 + .9 * vn(vec2(a.x * 22. + bend * 8., 2.)) ) + (t.r - .5) * .2; float v = smoothstep(.26, .0, g) * .8; c += uAur * (max(u, 0.) * vec3(.03, .56, .40) + v * vec3(.26, .10, .48) + .05 * vec3(.02, .30, .34)); }
    float sh = shade(vP); c = mix(c * vec3(.56, .60, .78), c, sh);
    vec2 off = vec2(t.r - .5, t2.r - .5) * vec2(.010, .022); vec4 m = texture2D(uMir, s + off); float clear = .86 * smoothstep(.16, .52, t2.r) * .85 + .14; c = mix(c, m.rgb, m.a * clear);
    float frost = smoothstep(.54, .86, fbm(p * .33 + 40.) + (t.r - .5) * .7); c = mix(c, c * 1.10 + uC * .12, frost * .5);
    c += uC * (t.g * .34 + t2.g * .10) * (.4 + .6 * vn(p * .4)); c = mix(c, uC * 1.4 + .12, t.b * .42); c = mix(c, uC * 1.2, t2.b * .16);
    float w = near(vP, vec3(0., 1., 0.), 0.); c += uHot * w * w * .07 * (.6 + t.r);
    vec2 g = (s - uGlow.xy) * vec2(uRes.x / uRes.y, 1.) / uGlow.z; g += (vec2(t.r, t2.r) - .5) * .5; float d = length(g * vec2(1.05, g.y < 0. ? .62 : .95)); float gl = exp(-d * d * 1.35); c = mix(c, uHot * 1.02, gl * .80 * uGlow.w * (.66 + .6 * t.r)); c += vec3(.22, .13, .08) * exp(-d * d * 7.) * uGlow.w;
    gl_FragColor = vec4(far(c, vP), 1.); }` }));
ice.frustumCulled = false;

/** The two lines a pair of skates leave. */
export class Trail {
  constructor(n = 520) { this.n = n; this.pts = []; const g = new THREE.BufferGeometry(); this.pos = new Float32Array(n * 4 * 3); this.inf = new Float32Array(n * 4 * 2); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aI', new THREE.BufferAttribute(this.inf, 2).setUsage(THREE.DynamicDrawUsage)); const idx = []; for (let i = 0; i < n - 1; i++) for (const o of [0, 2]) { const a = i * 4 + o; idx.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, uC: ICE.uC }, vertexShader: 'attribute vec2 aI; varying vec2 vI; varying vec3 vP; void main() { vI = aI; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 vI; varying vec3 vP; uniform vec3 uC; ${LIGHT} void main() { float w = near(vP, vec3(0., 1., 0.), 0.); vec3 c = mix(uC * 1.3 + .22, vec3(1., .93, .9), w * .8); float a = (1. - smoothstep(.35, 1., abs(vI.y))) * vI.x * (.25 + 1.1 * smoothstep(.36, .62, texture2D(uTex, vP.xz * .55).r)); gl_FragColor = vec4(far(c, vP), min(1., a)); }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; }
  add(x, z, way) { const l = this.pts[this.pts.length - 1]; if (l && Math.hypot(l.x - x, l.z - z) < 0.07) return; this.pts.push({ x, z, way }); if (this.pts.length > this.n) this.pts.shift(); }
  draw(gap = 0.08, wide = 0.017) { const N = this.pts.length; this.pts.forEach((p, i) => { const nx = Math.cos(p.way); const nz = -Math.sin(p.way); const age = (N - i) / this.n; const a = Math.pow(1 - age, 1.5) * 0.95; let k = i * 12; for (const s of [-1, 1]) for (const e of [-1, 1]) { const o = s * gap * (1 + 0.25 * Math.sin(i * 0.21 + s)) + e * wide; this.pos[k] = p.x + nx * o; this.pos[k + 1] = 0.006; this.pos[k + 2] = p.z + nz * o; k += 3; } for (let q = 0; q < 4; q++) { this.inf[i * 8 + q * 2] = a; this.inf[i * 8 + q * 2 + 1] = q % 2 ? 1 : -1; } }); const g = this.mesh.geometry; g.attributes.position.needsUpdate = g.attributes.aI.needsUpdate = true; g.setDrawRange(0, Math.max(0, N - 1) * 12); }
}
