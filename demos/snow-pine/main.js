// 《小红鸟和松树》 - a little pine alone in the snow, painted in blue watercolour on paper, and a small red bird who comes to keep it company. You help shake the snow off it, hang red berries on it, call a rabbit over, put a star on top, and turn it like a music box, so that it sings. After a watercolour tree shown on X; the code and the painting are our own: the tree is built in 3D, then washed, flattened, outlined in pencil and brushed over, a picture at a time.
import * as THREE from 'three';
import * as sound from './sound.js';

const q = new URLSearchParams(location.search); const $ = (id) => document.getElementById(id); const canvas = $('c'); const auto = q.has('auto'); const soft = (t) => t * t * (3 - 2 * t);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: q.has('still') }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; const R = (a, b) => a + (b - a) * rnd(); const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// ---- the tree: tier on tier of drooping, ragged skirts of branches, narrowing to a spike --------------------------------------------------------------------
// what the 3D picture carries to the painter: r = how much light falls there (from 1.5 up: a white thing, to be left nearly bare), g = red paint, b = snow lying on top, a = something is there
const ink = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uL: { value: V(0.62, 0.5, 0.6).normalize() }, uSnow: { value: 1 } },
  vertexShader: 'attribute vec3 aK; varying vec3 vN, vK, vP; void main() { vN = normalize(mat3(modelMatrix) * normal); vK = aK; vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }',
  fragmentShader: 'varying vec3 vN, vK, vP; uniform vec3 uL; uniform float uSnow; void main() { vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; float d = dot(N, uL) * .55 + .45; float lit = clamp(d * min(vK.x, 1.), 0., 1.); gl_FragColor = vec4(vK.x > 1.2 ? 1.5 + lit * .5 : lit, vK.y, vK.z * smoothstep(.35, .8, N.y) * uSnow, 1.); }' });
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
/** The little red bird: a round body, a head, a short tail, a dark beak, and two wings that beat as she flies. Red paint, so it is the one warm thing in the picture. She looks toward +x. */
function bird() { const g = new THREE.Group(); const red = (geo, x, y, z, sx = 1, sy = 1, sz = 1, k = [1, 1, 0], to = g) => { const a = new Float32Array(geo.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set(k, i); geo.setAttribute('aK', new THREE.BufferAttribute(a, 3)); const m = new THREE.Mesh(geo, ink); m.position.set(x, y, z); m.scale.set(sx, sy, sz); to.add(m); return m; };
  red(new THREE.SphereGeometry(0.1, 16, 12), 0, 0.1, 0, 1.15, 0.95, 1); red(new THREE.SphereGeometry(0.07, 14, 10), 0.09, 0.19, 0); red(new THREE.ConeGeometry(0.05, 0.16, 6).rotateZ(Math.PI / 2 + 0.5), -0.15, 0.13, 0, 1, 1, 0.5);
  red(new THREE.ConeGeometry(0.018, 0.05, 6).rotateZ(-Math.PI / 2), 0.17, 0.19, 0, 1, 1, 1, [0.2, 0, 0]); for (const s of [-1, 1]) red(new THREE.SphereGeometry(0.013, 6, 5), 0.12, 0.21, s * 0.05, 1, 1, 1, [0.1, 0, 0]);
  const wings = [-1, 1].map((s) => { const w = new THREE.Group(); w.position.set(-0.01, 0.14, s * 0.07); red(new THREE.SphereGeometry(0.07, 10, 8), -0.03, 0, s * 0.04, 1.3, 0.25, 0.9, [0.75, 1, 0], w); g.add(w); return w; }); g.userData.wings = wings; return g; }
/** A thing in one colour of paint: k = [light, red, snow], from 1.6 up for white things. */
function painted(geo, k) { const a = new Float32Array(geo.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set(k, i); geo.setAttribute('aK', new THREE.BufferAttribute(a, 3)); return new THREE.Mesh(geo, ink); }
const scene = new THREE.Scene(); const pine = tree(); scene.add(pine);
const PERCH = (i, a, r = 0.98) => { const k = rimAt(i, a) * r; return V(Math.cos(a) * k, rimY(i) + 0.02, Math.sin(a) * k); };
const robin = bird(); const HOME = PERCH(6, 0.55); robin.position.copy(HOME); robin.rotation.y = -0.9; robin.scale.setScalar(1.3); scene.add(robin);
// ---- red berries hanging from the branches, a red star for the top, the rabbit, and her footprints in the snow -------------------------------------------------------
const SPOTS = [[8, 1.55], [4, 1.15], [11, 2.1], [6, 2.35], [13, 1.2], [9, 0.75]]; const berries = SPOTS.map(([i, a]) => { const g = new THREE.Group(); const p = PERCH(i, a, 0.9); g.position.copy(p).add(V(0, -0.07, 0));
  const b = painted(new THREE.SphereGeometry(0.072, 12, 9), [1, 1, 0]); g.add(b); const st = painted(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 4).translate(0, 0.06, 0), [0.25, 0, 0]); g.add(st); g.scale.setScalar(0.001); g.visible = false; pine.add(g); return g; });
const star = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5; const r = i % 2 ? 0.07 : 0.17; const x = Math.cos(a) * r; const y = Math.sin(a) * r; if (i) s.lineTo(x, y); else s.moveTo(x, y); } const g = new THREE.Group(); const m = painted(new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false }).translate(0, 0, -0.02), [1, 1, 0]); g.add(m); g.position.set(0, HIGH + 0.42, 0); g.scale.setScalar(0.001); g.visible = false; pine.add(g); return g; })();
const bunny = (() => { const g = new THREE.Group(); const W = [1.6, 0, 0]; const add = (geo, x, y, z, sx, sy, sz, k = W, rz = 0) => { const m = painted(geo, k); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.z = rz; g.add(m); return m; };
  add(new THREE.SphereGeometry(0.16, 16, 12), 0, 0.15, 0, 1.2, 1, 1); add(new THREE.SphereGeometry(0.11, 14, 10), 0.17, 0.3, 0, 1, 1, 1); for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.05, 10, 8), 0.15, 0.45, s * 0.05, 0.55, 1.9, 0.6, W, -0.25);
  add(new THREE.SphereGeometry(0.06, 8, 6), -0.19, 0.17, 0, 1, 1, 1); for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.014, 6, 5), 0.25, 0.33, s * 0.05, 1, 1, 1, [0.08, 0, 0]); add(new THREE.SphereGeometry(0.012, 6, 5), 0.28, 0.29, 0, 1, 1, 1, [0.3, 0.8, 0]);
  g.scale.setScalar(1.15); g.visible = false; scene.add(g); return g; })();
const SEAT = V(-0.5, 0, 1.3); const TRACK = Array.from({ length: 6 }, (_, i) => V(-1.22 + i * 0.11, 0, 1.46 - i * 0.02)); const prints = new THREE.Group(); TRACK.forEach((p, i) => { for (const s of [-1, 1]) { const m = painted(new THREE.SphereGeometry(0.05, 10, 6), [0.35, 0, 0]); m.position.set(p.x + (i % 2) * 0.05, 0.003, p.z + s * 0.06); m.scale.set(1.2, 0.06, 1.0); prints.add(m); } }); prints.visible = false; scene.add(prints);

// ---- the painter ----------------------------------------------------------------------------------------------------------------------------------------------
const pic = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, colorSpace: THREE.NoColorSpace });
const NOISE = `float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { return vn(p) * .55 + vn(p * 2.1 + 3.) * .28 + vn(p * 4.3 + 7.) * .17; }
  vec2 rot(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }`;
const paint = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uT: { value: pic.texture }, uPx: { value: new THREE.Vector2() }, uA: { value: 1 }, uB: { value: new THREE.Vector2(0.5, 0.3) }, uS: { value: 1 }, uTime: { value: 0 }, uDusk: { value: 0 } },
  vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `varying vec2 vU; uniform sampler2D uT; uniform vec2 uPx, uB; uniform float uA, uS, uTime, uDusk; ${NOISE}
  float m(vec2 q) { return texture2D(uT, q).a; }
  void main() {
    vec2 uv = vU; vec2 p = uv * vec2(uA, 1.); vec2 bp = uB * vec2(uA, 1.); float S = uS;
    // the paint wanders a little past where the pencil says, and the pencil a little the other way
    vec2 w = vec2(fbm(p * 7. / S), fbm(p * 7. / S + 9.)) - .5; vec2 w2 = vec2(fbm(p * 11. / S + 4.), fbm(p * 11. / S + 13.)) - .5;
    vec2 at = uv + w * .016 * vec2(1. / uA, 1.) * S; vec4 t = texture2D(uT, at); float mask = t.a; float pale = step(1.25, t.r); float L = pale > .5 ? (t.r - 1.5) * 2. : t.r;
    float mb = 0.; for (int i = 0; i < 10; i++) { float a = float(i) * .628; mb += m(at + vec2(cos(a), sin(a)) * uPx * 7.); } mb /= 10.;
    float bloom = fbm(p * 3.2 / S + 2.); float grain = vn(p * 300.); float tone = 1. - L;
    // a few flat washes, each with a ragged edge, laid one over another
    float d = .28 + .6 * tone + (bloom - .5) * .35; d = floor(d * 3. + (vn(p * 9. / S) - .5) * .9 + .5) / 3.; d = max(d, .3);
    // brush strokes, running down and out along the branches
    vec2 c = p - bp; float side = sign(c.x + .0001); vec2 sp = rot(c, side * .55) / S; float stroke = vn(sp * vec2(75., 9.) + 3.) * .6 + vn(sp * vec2(140., 16.)) * .4;
    d *= .7 + .55 * stroke; d += max(0., mask - mb) * 1.1; d *= mask * (1. - t.b * .55 * smoothstep(.4, .65, vn(p * 40. / S))) * (.86 + .28 * grain); d *= 1. - pale * .72;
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
    // evening: the paper itself goes a little blue
    col *= mix(vec3(1.), vec3(.74, .79, .93), uDusk);
    gl_FragColor = vec4(col, 1.); }` });
const flat = new THREE.Scene(); const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), paint); quad.frustumCulled = false; flat.add(quad); const flatCam = new THREE.Camera();
// ---- snow falling in front of everything: little discs of bare paper; and lumps of snow shaken off the tree, which fall faster and melt away -------------------------------
const NS = 140; const NL = 60; const sp = new Float32Array((NS + NL) * 3); const sa = new Float32Array(NS + NL); const flakes = Array.from({ length: NS }, () => ({ x: R(-1, 1), y: R(-1, 1.2), v: R(0.03, 0.09), s: R(2, 7), ph: R(0, 6.28) })); const lumps = Array.from({ length: NL }, () => ({ t: 1 })); let lumpAt = 0; let fall = 1;
const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('aA', new THREE.BufferAttribute(sa, 1));
const snowMat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, uniforms: { uD: { value: 1 }, uDusk: paint.uniforms.uDusk }, vertexShader: 'attribute float aA; uniform float uD; varying float vA; void main() { vA = aA; gl_Position = vec4(position.xy, 0., 1.); gl_PointSize = position.z * uD; }', fragmentShader: 'varying float vA; uniform float uDusk; void main() { float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(.975, .968, .95) * mix(vec3(1.), vec3(.8, .84, .95), uDusk), smoothstep(1., .6, r) * vA); }' });
const snow = new THREE.Points(sg, snowMat); snow.frustumCulled = false; flat.add(snow);

const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 100); let W = 1; let H = 1; let dpr = 1; const upright = () => W < H;
function size() { W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); renderer.setPixelRatio(1); renderer.setSize(Math.round(W * dpr), Math.round(H * dpr), false); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; pic.setSize(Math.round(W * dpr), Math.round(H * dpr)); paint.uniforms.uPx.value.set(1 / (W * dpr), 1 / (H * dpr)); paint.uniforms.uA.value = W / H; snowMat.uniforms.uD.value = dpr; camera.aspect = W / H; camera.updateProjectionMatrix(); }
addEventListener('resize', size); size();
let time = 0; let spin = 0; let hold = null;
function look() { const up = upright(); const D = up ? 11.5 : 8.9; const T = up ? V(0, 1.05, 0) : V(-1.9, 1.6, 0); const e = 0.06; camera.position.set(T.x, T.y + Math.sin(e) * D, T.z + Math.cos(e) * D); camera.lookAt(T); camera.updateMatrixWorld();
  const b = V(0, 0.05, 0).project(camera); paint.uniforms.uB.value.set(b.x * 0.5 + 0.5, b.y * 0.5 + 0.5); paint.uniforms.uS.value = up ? 1.0 : 1.25; }
function spot(p) { const v = p.clone().project(camera); return [(v.x * 0.5 + 0.5) * W, (0.5 - v.y * 0.5) * H]; }
const world = (p) => { pine.updateMatrixWorld(); return pine.localToWorld(p.clone()); };
// ---- words, and things to press --------------------------------------------------------------------------------------------------------------------------
const line = $('say'); let hush = 0; function say(text, s = 0) { line.textContent = text; line.classList.add('on'); hush = s; } const quiet = () => { line.classList.remove('on'); hush = 0; };
let goal = null; let patience = 0; let wait = 0.5;
function* press(at, w = 1.0) { goal = at; patience = 0; wait = w; yield () => !goal; sound.pop(); }
function* tween(D, f) { let t = 0; let was = time; while (t < 1) { t = Math.min(1, t + (time - was) / D); was = time; f(t); yield 0.001; } }
const bounce = (t) => 1 - Math.pow(1 - t, 3) + Math.sin(t * Math.PI) * 0.25;
// ---- the bird: flies from branch to branch; when she sits, she is on the tree and turns with it ----------------------------------------------------------------------
let flying = 0;
/** Fly to p, a place on the tree (in the tree's own room), arriving to look toward `look` (a turn about the up axis, in the tree's room). */
function* fly(p, face = -0.9, D = null) { scene.attach(robin); const a = robin.position.clone(); const b = world(p); const d = a.distanceTo(b); D = D || 0.5 + d * 0.25; robin.rotation.set(0, Math.atan2(-(b.z - a.z), b.x - a.x), 0); flying = 1; sound.flap();
  yield* tween(D, (t) => { const s = soft(t); robin.position.lerpVectors(a, b, s); robin.position.y += Math.sin(s * Math.PI) * (0.25 + d * 0.12); }); flying = 0; pine.attach(robin); robin.rotation.set(0, face, 0); }
/** Shake the tree: it rocks, and lumps of snow drop off it. */
let rock = 0; function shake(k = 1) { rock = k; for (let n = 0; n < 30 * k; n++) { const i = Math.floor(R(1, TIERS - 2)); const a = R(0.4, 2.8); const v = world(PERCH(i, a, R(0.5, 1))).project(camera); const l = lumps[lumpAt]; lumpAt = (lumpAt + 1) % NL; Object.assign(l, { x: v.x, y: v.y, vx: R(-0.05, 0.05), vy: R(0, 0.1), s: R(5, 11), t: 0, life: R(1.0, 1.8) }); } }
// ---- the story, told a piece at a time ---------------------------------------------------------------------------------------------------------------------
let over = false; let nights = 0; let tale = null; let rest = null;
function first() { ink.uniforms.uSnow.value = 1; paint.uniforms.uDusk.value = 0; fall = 1; for (const b of berries) { b.visible = false; b.scale.setScalar(0.001); } star.visible = false; star.scale.setScalar(0.001); bunny.visible = false; prints.visible = false; pine.rotation.set(0, 0, 0); spin = 0;
  scene.attach(robin); robin.position.set(-3, 5, 1); robin.visible = false; }
function* tell() {
  over = false; const again = nights++ > 0; const skip = again ? 0 : +(q.get('act') || 0); $('title').classList.add('gone'); goal = null;
  if (again) { sound.song(0); yield* tween(0.9, (t) => { paint.uniforms.uDusk.value = 0.5 + t; }); first(); yield 0.2; yield* tween(1, (t) => { paint.uniforms.uDusk.value = 1.5 * (1 - soft(t)); }); paint.uniforms.uDusk.value = 0; }
  if (skip < 2) {
    robin.visible = false; yield 0.5; say('下雪了。'); yield 2.6; say('雪地里，站着一棵小松树。'); yield 3.0; say('它一个朋友也没有。'); yield 2.8;
    say('咦，谁来了？'); robin.visible = true; robin.position.set(upright() ? -2.4 : -4.2, 4.6, 1.0); sound.tweet(); yield* fly(HOME, -0.9, 2.0); sound.tweet(); say('是一只小红鸟！'); sound.song(1); yield 2.8;
  } else { robin.visible = true; robin.position.copy(HOME); pine.attach(robin); robin.rotation.set(0, -0.9, 0); sound.song(1); }
  if (skip < 3) {
    say('雪压得小松树，弯下了腰。'); yield 2.8; say('点点小松树，抖一抖。'); yield* press(() => world(V(0, 1.5, 0.7))); shake(1); sound.shake(); yield* tween(1.2, (t) => { ink.uniforms.uSnow.value = 1 - 0.65 * soft(t); }); say('雪抖掉啦！'); yield 2.0;
  } else ink.uniforms.uSnow.value = 0.35;
  if (skip < 4) {
    say('小红鸟衔来一颗红果子。'); yield 2.6; say('点点树枝，把它挂上。'); const [i0, a0] = SPOTS[0]; yield* press(() => world(berries[0].position)); yield* fly(PERCH(i0 + 1, a0 - 0.15), -0.7);
    berries[0].visible = true; sound.berry(0); yield* tween(0.45, (t) => { berries[0].scale.setScalar(Math.max(0.001, bounce(t))); }); say('再挂几颗。'); sound.song(2);
    for (let k = 1; k < berries.length; k++) { const [i, a] = SPOTS[k]; yield* fly(PERCH(i + 1, a - 0.15), -0.7, 0.55); berries[k].visible = true; sound.berry(k); yield* tween(0.3, (t) => { berries[k].scale.setScalar(Math.max(0.001, bounce(t))); }); }
    yield* fly(HOME, -0.9); say('真好看！'); yield 1.8;
  } else for (const b of berries) { b.visible = true; b.scale.setScalar(1); }
  if (skip < 5) {
    prints.visible = true; say('雪地上，有一串小脚印。'); yield 2.6; say('点点小脚印。'); yield* press(() => TRACK[3].clone().add(V(0, 0.05, 0)));
    bunny.visible = true; bunny.position.copy(TRACK[0]).add(V(-0.6, 0, 0)); bunny.rotation.y = 0.03; const path = [...TRACK.slice(1).filter((_, i) => i % 2 === 0), SEAT];
    for (const p of path) { const a = bunny.position.clone(); sound.hop(); yield* tween(0.34, (t) => { bunny.position.lerpVectors(a, p, t); bunny.position.y = Math.sin(t * Math.PI) * 0.16; }); yield 0.08; }
    bunny.rotation.y = -0.85; say('小兔子也来做客了。'); sound.tweet(); yield 2.8;
  } else { prints.visible = true; bunny.visible = true; bunny.position.copy(SEAT); bunny.rotation.y = -0.85; }
  if (skip < 6) {
    say('最后，在树顶放一颗星星。'); yield* press(() => world(star.position)); yield* fly(V(0.12, HIGH + 0.05, 0.1), -1.2, 1.0); star.visible = true; sound.star(); yield* tween(0.6, (t) => { star.scale.setScalar(Math.max(0.001, bounce(t))); }); yield 0.4; yield* fly(HOME, -0.9); say('亮晶晶的！'); yield 1.6;
  } else { star.visible = true; star.scale.setScalar(1); }
  if (skip < 7) {
    say('转一转小松树，听它唱歌。'); yield* press(() => world(V(0, 1.2, 0.7))); sound.song(3); sound.wind(0.5); let was = 0; yield* tween(7, (t) => { const s = soft(t) * Math.PI * 4; spin = 0; pine.rotation.y += s - was; was = s; }); say('叮叮，咚咚——'); yield 2.4;
  }
  say('雪停了。'); yield* tween(2.5, (t) => { fall = 1 - t; paint.uniforms.uDusk.value = 0.55 * soft(t); }); sound.wind(0.2); say('小松树，再也不孤单了。'); yield 3.2; say('晚安，小松树。'); yield 4.0; over = true; quiet(); yield 0.4; $('again').hidden = false;
}
const begin = () => { tale = tell(); rest = null; };
function run(dt) { if (!tale) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tale.next(); if (r.done) tale = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); begin(); });
const mark = $('ring');
// as a still picture, or before the story starts, the bird is already on her branch, as the tree was first painted
pine.attach(robin); robin.rotation.set(0, -0.9, 0);
function step(dt) {
  time += dt; patience += dt; if (hush > 0 && (hush -= dt) <= 0) quiet(); run(dt); if (auto) { if (!tale && !over && time > 2) begin(); if (goal && patience > 1.4) goal = null; }
  if (!hold) spin *= Math.exp(-dt * 1.5); pine.rotation.y += spin * dt; rock = Math.max(0, rock - dt * 0.7); pine.rotation.z = Math.sin(time * 21) * 0.045 * rock * rock; pine.rotation.x = Math.sin(time * 17) * 0.02 * rock * rock;
  const w = robin.userData.wings; const beat = flying ? Math.sin(time * 30) * 0.9 : 0; w[0].rotation.x = -beat; w[1].rotation.x = beat; robin.children[1].rotation.z = Math.sin(time * 2.3) * 0.15;
  flakes.forEach((f, i) => { f.y -= f.v * dt; f.x += Math.sin(time * 0.8 + f.ph) * 0.006 * dt; if (f.y < -1.1) { f.y = 1.1; f.x = R(-1, 1); } sp.set([f.x, f.y, f.s], i * 3); sa[i] = 0.92 * fall; });
  lumps.forEach((l, i) => { const j = NS + i; if (l.t >= 1) { sa[j] = 0; return; } l.t = Math.min(1, l.t + dt / l.life); l.vy -= 0.9 * dt; l.x += l.vx * dt; l.y += l.vy * dt; sp.set([l.x, l.y, l.s], j * 3); sa[j] = 0.95 * (1 - l.t * l.t); });
  sg.attributes.position.needsUpdate = true; sg.attributes.aA.needsUpdate = true;
  const g = goal && patience > wait ? goal() : null; mark.classList.toggle('on', !!g); if (g) { look(); const [x, y] = spot(g); mark.style.transform = `translate(${x}px,${y}px)`; }
}
function draw() { paint.uniforms.uTime.value = time; look(); scene.updateMatrixWorld(); renderer.setRenderTarget(pic); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.setClearColor(0xf2efe8, 1); renderer.clear(); renderer.render(flat, flatCam); sound.tick(); }
// ---- a finger: a tap, or a drag sideways to turn the tree ------------------------------------------------------------------------------------------------------
function tap(x, y) {
  if (!tale && !over) { begin(); return; } const far = (p) => { const [a, b] = spot(p); return Math.hypot(x - a, y - b); }; const near = Math.max(64, Math.min(W, H) * 0.18);
  if (goal && far(goal()) < near) { goal = null; return; }
  if (robin.visible && far(robin.getWorldPosition(V()).add(V(0, 0.15, 0))) < 40) { sound.tweet(); return; }
  if (bunny.visible && far(bunny.position.clone().add(V(0, 0.3, 0))) < 40) { sound.hop(); return; }
  for (let k = 0; k < berries.length; k++) if (berries[k].visible && far(berries[k].getWorldPosition(V())) < 28) { sound.berry(k); return; }
  if (far(V(0, 1.4, 0.4)) < Math.min(W, H) * 0.25) { shake(0.4); sound.shake(0.4); return; } sound.tink();
}
canvas.addEventListener('pointerdown', (e) => { if (hold) return; sound.wake(); hold = { id: e.pointerId, x: e.clientX, far: 0 }; });
canvas.addEventListener('pointermove', (e) => { if (!hold || e.pointerId !== hold.id) return; const d = e.clientX - hold.x; hold.far += Math.abs(d); hold.x = e.clientX; spin = Math.max(-6, Math.min(6, spin + d * 0.05)); });
for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, (e) => { if (!hold || e.pointerId !== hold.id) return; const was = hold; hold = null; if (k === 'pointerup' && was.far < 12) tap(e.clientX, e.clientY); });
const button = $('note'); let offNow = false; function toggle() { offNow = !offNow; sound.wake(); sound.mute(offNow); button.classList.toggle('off', offNow); button.setAttribute('aria-pressed', String(!offNow)); } button.addEventListener('click', toggle);
addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) toggle(); if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') spin += e.code === 'ArrowLeft' ? -1.5 : 1.5; if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && document.activeElement?.tagName !== 'BUTTON') { sound.wake(); if (!tale && !over) begin(); else goal = null; } });
let t0 = 0; function tick(t) { requestAnimationFrame(tick); const gap = t0 ? (t - t0) / 1000 : 0.016; t0 = t; step(Math.min(0.05, gap)); draw(); }
for (let i = 0; i < 30; i++) step(1 / 30); look(); await document.fonts.load('24px Book', '松').catch(() => {}); requestAnimationFrame(tick);
window.__WALK__ = { step, draw, renderer, info: renderer.info, begin, sound, U: paint.uniforms, spot: (...a) => { look(); return spot(Array.isArray(a[0]) ? V(...a[0]) : V(...a)); }, get goal() { const g = goal && patience > wait ? goal() : null; return g ? [g.x, g.y, g.z] : null; }, get over() { return over; }, get said() { return line.classList.contains('on') ? line.textContent : ''; } };
