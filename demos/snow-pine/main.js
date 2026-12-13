// 《小红鸟和松树》 - a little pine alone in the snow, painted in blue watercolour on paper, and a small red bird who comes to keep it company. After a watercolour tree shown on X; the code and the painting are our own: the tree is built in 3D, then washed, flattened, outlined in pencil and brushed over, a picture at a time.
import * as THREE from 'three';

const q = new URLSearchParams(location.search); const $ = (id) => document.getElementById(id); const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: q.has('still') }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; const R = (a, b) => a + (b - a) * rnd(); const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// ---- the tree: tier on tier of drooping, ragged skirts of branches, narrowing to a spike --------------------------------------------------------------------
// what the 3D picture carries to the painter: r = how much light falls there, g = red paint, b = snow lying on top, a = something is there
const ink = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uL: { value: V(0.62, 0.5, 0.6).normalize() } },
  vertexShader: 'attribute vec3 aK; varying vec3 vN, vK, vP; void main() { vN = normalize(mat3(modelMatrix) * normal); vK = aK; vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }',
  fragmentShader: 'varying vec3 vN, vK, vP; uniform vec3 uL; void main() { vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; float d = dot(N, uL) * .55 + .45; gl_FragColor = vec4(clamp(d * vK.x, 0., 1.), vK.y, vK.z * smoothstep(.35, .8, N.y), 1.); }' });
const TIERS = 17; const HIGH = 3.2;
const spikes = (i, a) => { const t = i / (TIERS - 1); const k = 13 + Math.round(t * 5); const s = Math.pow(Math.abs(Math.sin(a * k / 2 + i * 1.7)), 2.2); const s2 = Math.pow(Math.abs(Math.sin(a * k * 1.5 + i * 3.1)), 3); return 1 - s * 0.75 - s2 * 0.18; };
const rimAt = (i, a) => { const t = i / (TIERS - 1); const R0 = (1.05 * Math.pow(1 - t, 1.0) + 0.1) * (0.92 + 0.16 * Math.sin(i * 2.3)); return R0 * (0.5 + 0.5 * spikes(i, a) + 0.07 * Math.sin(a * 2 + i * 1.3)); };
const rimY = (i) => 0.3 + (i / (TIERS - 1)) * (HIGH - 0.75);
function tree() {
  const pos = []; const kk = []; const idx = []; const S = 120; const J = 5;
  for (let i = 0; i < TIERS; i++) { const t = i / (TIERS - 1); const y0 = rimY(i); const top = y0 + 0.5 - t * 0.18; const base = pos.length / 3; const snowy = 0.8 + rnd() * 0.2;
    for (let j = 0; j <= J; j++) { const f = j / J; for (let s = 0; s <= S; s++) { const a = s / S * Math.PI * 2; const r = rimAt(i, a) * f; const droop = spikes(i, a) * 0.16 * f * f; pos.push(Math.cos(a) * r, top + (y0 - top) * Math.pow(f, 0.85) - droop, Math.sin(a) * r); kk.push(0.5 + 0.5 * f, 0, snowy * (f > 0.35 && f < 0.8 ? 1 : 0)); } }
    for (let j = 0; j < J; j++) for (let s = 0; s < S; s++) { const o = base + j * (S + 1) + s; idx.push(o, o + S + 1, o + 1, o + 1, o + S + 1, o + S + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(kk, 3)); g.setIndex(idx); g.computeVertexNormals();
  const tip = new THREE.ConeGeometry(0.05, 0.62, 8).translate(0, HIGH - 0.02, 0).toNonIndexed(); const tk = new Float32Array(tip.attributes.position.count * 3); for (let i = 0; i < tk.length; i += 3) tk[i] = 0.7; tip.setAttribute('aK', new THREE.BufferAttribute(tk, 3));
  const trunk = new THREE.CylinderGeometry(0.06, 0.09, 0.5, 8).translate(0, 0.2, 0).toNonIndexed(); const rk = new Float32Array(trunk.attributes.position.count * 3); for (let i = 0; i < rk.length; i += 3) rk[i] = 0.35; trunk.setAttribute('aK', new THREE.BufferAttribute(rk, 3));
  const grp = new THREE.Group(); for (const geo of [g, tip, trunk]) grp.add(new THREE.Mesh(geo, ink)); return grp;
}
/** The little red bird: a round body, a head, a short tail, a dark beak. Red paint, so it is the one warm thing in the picture. */
function bird() { const g = new THREE.Group(); const red = (geo, x, y, z, sx = 1, sy = 1, sz = 1, k = [1, 1, 0]) => { const a = new Float32Array(geo.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set(k, i); geo.setAttribute('aK', new THREE.BufferAttribute(a, 3)); const m = new THREE.Mesh(geo, ink); m.position.set(x, y, z); m.scale.set(sx, sy, sz); g.add(m); return m; };
  red(new THREE.SphereGeometry(0.1, 16, 12), 0, 0.1, 0, 1.15, 0.95, 1); red(new THREE.SphereGeometry(0.07, 14, 10), 0.09, 0.19, 0); red(new THREE.ConeGeometry(0.05, 0.16, 6).rotateZ(Math.PI / 2 + 0.5), -0.15, 0.13, 0, 1, 1, 0.5);
  red(new THREE.ConeGeometry(0.018, 0.05, 6).rotateZ(-Math.PI / 2), 0.17, 0.19, 0, 1, 1, 1, [0.2, 0, 0]); for (const s of [-1, 1]) red(new THREE.SphereGeometry(0.013, 6, 5), 0.12, 0.21, s * 0.05, 1, 1, 1, [0.1, 0, 0]); return g; }
const scene = new THREE.Scene(); const pine = tree(); scene.add(pine);
const robin = bird(); { const i = 6; const a = 0.55; const r = rimAt(i, a) * 0.98; robin.position.set(Math.cos(a) * r, rimY(i) + 0.02, Math.sin(a) * r); robin.rotation.y = -0.9; robin.scale.setScalar(1.3); } scene.add(robin);

// ---- the painter ----------------------------------------------------------------------------------------------------------------------------------------------
const pic = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, colorSpace: THREE.NoColorSpace });
const NOISE = `float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { return vn(p) * .55 + vn(p * 2.1 + 3.) * .28 + vn(p * 4.3 + 7.) * .17; }
  vec2 rot(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }`;
const paint = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uT: { value: pic.texture }, uPx: { value: new THREE.Vector2() }, uA: { value: 1 }, uB: { value: new THREE.Vector2(0.5, 0.3) }, uS: { value: 1 }, uTime: { value: 0 } },
  vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `varying vec2 vU; uniform sampler2D uT; uniform vec2 uPx, uB; uniform float uA, uS, uTime; ${NOISE}
  float m(vec2 q) { return texture2D(uT, q).a; }
  void main() {
    vec2 uv = vU; vec2 p = uv * vec2(uA, 1.); vec2 bp = uB * vec2(uA, 1.); float S = uS;
    // the paint wanders a little past where the pencil says, and the pencil a little the other way
    vec2 w = vec2(fbm(p * 7. / S), fbm(p * 7. / S + 9.)) - .5; vec2 w2 = vec2(fbm(p * 11. / S + 4.), fbm(p * 11. / S + 13.)) - .5;
    vec2 at = uv + w * .016 * vec2(1. / uA, 1.) * S; vec4 t = texture2D(uT, at); float mask = t.a;
    float mb = 0.; for (int i = 0; i < 10; i++) { float a = float(i) * .628; mb += m(at + vec2(cos(a), sin(a)) * uPx * 7.); } mb /= 10.;
    float bloom = fbm(p * 3.2 / S + 2.); float grain = vn(p * 300.); float tone = 1. - t.r;
    // a few flat washes, each with a ragged edge, laid one over another
    float d = .28 + .6 * tone + (bloom - .5) * .35; d = floor(d * 3. + (vn(p * 9. / S) - .5) * .9 + .5) / 3.; d = max(d, .3);
    // brush strokes, running down and out along the branches
    vec2 c = p - bp; float side = sign(c.x + .0001); vec2 sp = rot(c, side * .55) / S; float stroke = vn(sp * vec2(75., 9.) + 3.) * .6 + vn(sp * vec2(140., 16.)) * .4;
    d *= .7 + .55 * stroke; d += max(0., mask - mb) * 1.1; d *= mask * (1. - t.b * .55 * smoothstep(.4, .65, vn(p * 40. / S))) * (.86 + .28 * grain);
    // the snow on the ground: swirls of a pale wash round the foot of the tree, and its shadow lying off to the left
    vec2 g = c / S * vec2(1., 3.3); float r = length(g); float ang = atan(g.y, g.x);
    float swirl = smoothstep(.78, .98, sin(r * 46. + ang * 1.6 + fbm(p * 3. / S) * 7.)) * smoothstep(.8, .2, r) * smoothstep(.4, .7, vn(vec2(ang * 6., r * 14.) + 2.)) * (.6 + .6 * vn(rot(c / S, ang) * vec2(30., 200.)));
    vec2 sq = (c / S - vec2(-.24, .012)) / vec2(.36, .075); float sh = smoothstep(1., .35, length(sq) + (fbm(p * 6. / S + 5.) - .5) * .7) * (.65 + .45 * vn(rot(c / S, .04) * vec2(9., 80.)));
    float ground = (swirl * .14 + sh * .5) * (.85 + .3 * grain) * (1. - mask);
    d *= 1. - t.g * .92; float D = d + ground;
    vec3 paper = vec3(.952, .940, .915) * (.975 + .04 * fbm(p * 45.)) * (.985 + .03 * vn(p * 520.));
    vec3 col = paper * exp(-D * vec3(1.5, 1.0, .36));
    float rd = floor((.45 + .7 * tone) * 3. + (vn(p * 14. / S) - .5) * .8 + .5) / 3.; col *= exp(-t.g * mask * vec3(.04, 1.05, 1.15) * rd * (.8 + .35 * stroke) * (.9 + .2 * grain));
    // pencil
    vec2 at2 = uv + w2 * .006 * vec2(1. / uA, 1.) * S; vec2 e1 = vec2(uPx.x * 1.6, 0.); vec2 e2 = vec2(0., uPx.y * 1.6); float e = abs(m(at2 + e1) - m(at2 - e1)) + abs(m(at2 + e2) - m(at2 - e2));
    float line = smoothstep(.35, 1., e) * smoothstep(.3, .7, vn(p * 45. / S + 8.)) * (.5 + .5 * vn(p * 160.)); col = mix(col, vec3(.38, .38, .42), line * .5);
    gl_FragColor = vec4(col, 1.); }` });
const flat = new THREE.Scene(); const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), paint); quad.frustumCulled = false; flat.add(quad); const flatCam = new THREE.Camera();
// ---- snow falling in front of everything: little discs of bare paper ---------------------------------------------------------------------------------------------
const NS = 140; const sp = new Float32Array(NS * 3); const flakes = Array.from({ length: NS }, () => ({ x: R(-1, 1), y: R(-1, 1.2), v: R(0.03, 0.09), s: R(2, 7), ph: R(0, 6.28) }));
const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); const snowMat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, uniforms: { uD: { value: 1 } }, vertexShader: 'uniform float uD; void main() { gl_Position = vec4(position.xy, 0., 1.); gl_PointSize = position.z * uD; }', fragmentShader: 'void main() { float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(.975, .968, .95, smoothstep(1., .6, r) * .92); }' });
const snow = new THREE.Points(sg, snowMat); snow.frustumCulled = false; flat.add(snow);

const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 100); let W = 1; let H = 1; let dpr = 1; const upright = () => W < H;
function size() { W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); renderer.setPixelRatio(1); renderer.setSize(Math.round(W * dpr), Math.round(H * dpr), false); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; pic.setSize(Math.round(W * dpr), Math.round(H * dpr)); paint.uniforms.uPx.value.set(1 / (W * dpr), 1 / (H * dpr)); paint.uniforms.uA.value = W / H; snowMat.uniforms.uD.value = dpr; camera.aspect = W / H; camera.updateProjectionMatrix(); }
addEventListener('resize', size); size();
let time = 0; let yaw = 0; let to = 0; let hold = null;
function look() { const up = upright(); const D = up ? 11.5 : 8.3; const T = up ? V(0, 1.05, 0) : V(-1.9, 1.6, 0); const e = 0.06; camera.position.set(T.x + Math.sin(yaw) * Math.cos(e) * D, T.y + Math.sin(e) * D, T.z + Math.cos(yaw) * Math.cos(e) * D); camera.lookAt(T); camera.updateMatrixWorld();
  const b = V(0, 0.05, 0).project(camera); paint.uniforms.uB.value.set(b.x * 0.5 + 0.5, b.y * 0.5 + 0.5); paint.uniforms.uS.value = up ? 1.0 : 1.25; }
function step(dt) { time += dt; yaw += (to - yaw) * Math.min(1, dt * 3); if (!hold) to *= Math.exp(-dt * 0.4); pine.rotation.y = yaw * 0; robin.children[1].rotation.z = Math.sin(time * 2.3) * 0.15;
  flakes.forEach((f, i) => { f.y -= f.v * dt; f.x += Math.sin(time * 0.8 + f.ph) * 0.006 * dt; if (f.y < -1.1) { f.y = 1.1; f.x = R(-1, 1); } sp.set([f.x, f.y, f.s], i * 3); }); sg.attributes.position.needsUpdate = true; }
function draw() { paint.uniforms.uTime.value = time; look(); scene.updateMatrixWorld(); renderer.setRenderTarget(pic); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.setClearColor(0xf2efe8, 1); renderer.clear(); renderer.render(flat, flatCam); }
canvas.addEventListener('pointerdown', (e) => { if (hold) return; hold = { id: e.pointerId, x: e.clientX }; });
canvas.addEventListener('pointermove', (e) => { if (!hold || e.pointerId !== hold.id) return; const d = e.clientX - hold.x; hold.x = e.clientX; to = Math.max(-0.6, Math.min(0.6, to + d * 0.004)); });
for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, (e) => { if (hold && e.pointerId === hold.id) hold = null; });
let t0 = 0; function tick(t) { requestAnimationFrame(tick); const gap = t0 ? (t - t0) / 1000 : 0.016; t0 = t; step(Math.min(0.05, gap)); draw(); }
for (let i = 0; i < 30; i++) step(1 / 30); look(); requestAnimationFrame(tick);
window.__WALK__ = { step, draw, renderer, info: renderer.info, begin() {}, spot: () => [0, 0], get goal() { return null; }, get over() { return false; }, get said() { return ''; } };
