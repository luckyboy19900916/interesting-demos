// 《小猫挤一挤》 - one square of sun falls through the skylight onto the rug, and five cats of five shapes all want to sleep in it. They come one by one; you tap each, or drag it, into the place where it fits, until the square is full. Then the sun moves on a little, everyone shuffles after it, and they all fall asleep. After a cat-fitting game shown on X; the code and the drawing are our own.
import * as THREE from 'three';
import { U, V, R, GX, GZ, RUG_Y } from './kit.js';
import { room, blobs } from './room.js';
import { cat, doze } from './cats.js';
import { glow } from './post.js';
import { bits, SPARK, HEART, ZED } from './fx.js';
import * as sound from './sound.js';

const q = new URLSearchParams(location.search); const $ = (id) => document.getElementById(id); const canvas = $('c'); const auto = q.has('auto'); const still = q.has('still') && !auto;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('still') }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xe8a070); const soft = (t) => t * t * (3 - 2 * t); const any = R;
scene.add(room());
scene.add(blobs([[-6.4, -1.3, 3.0, 3.0], [-9.8, -2.0, 3.0, 2.6], [5.7, -3.0, 2.6, 2.6], [6.0, 2.4, 2.8, 2.8], [3.75, -2.1, 2.2, 2.2], [-3.85, 0.4, 1.6, 1.6], [-2.7, 4.6, 2.0, 2.0], [2.3, 4.9, 1.0, 1.0], [3.2, 5.4, 1.0, 1.0], [-3.6, -6.3, 3.6, 3.2], [1.9, -5.9, 4.2, 1.6]]));
// ---- where the sun square is: it can move, as the afternoon goes on ----------------------------------------------------------------------------------------------
const grid = U.uGrid.value; const SHIFT = [0.5, 0.9];
const mid = () => V(grid.x + 2 * grid.z, 0.55, grid.y + 2 * grid.z);
// ---- the cats: each has its place in the square, a place to wait, and a soft shadow under it ----------------------------------------------------------------------
const ORDER = ['black', 'calico', 'snow', 'tabby', 'kit'];
const HOME = { black: [3, 0], calico: [1, 0], snow: [0, 2], tabby: [0, 0], kit: [2, 3] };
const WAIT = { black: [0.1, 2.75, Math.PI / 2], calico: [0.2, 2.85, 0.15], snow: [0, 2.6, 0.3], tabby: [-1.05, 2.45, 0.12], kit: [1.25, 2.55, -0.25] };
const BLOB = { black: [1.1, 4.3, 0], calico: [2.2, 3.3, -0.1], snow: [2.2, 2.2, 0], tabby: [2.2, 2.2, 0], kit: [1.2, 1.2, 0] };
const shadowMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uPass: U.uPass, uA: { value: 1 } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vU; uniform float uPass, uA; void main() { if (uPass > .5) discard; float d = length(vU - .5) * 2.; gl_FragColor = vec4(.42, .16, .08, smoothstep(1., .2, d) * .32 * uA); }' });
const cats = {}; for (const n of ORDER) { const c = cat(n); scene.add(c); cats[n] = c; const [w, d, dx] = BLOB[n]; const b = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(dx, 0, 0), shadowMat.clone()); b.material.uniforms = { uPass: U.uPass, uA: { value: 1 } }; b.renderOrder = 1; scene.add(b); c.userData.blob = b; }
const home = (n) => { const [col, row] = HOME[n]; const [ox, oz] = cats[n].userData.o; return V(grid.x + (col + ox) * grid.z, RUG_Y, grid.y + (row + oz) * grid.z); };
const waitAt = (n) => V(WAIT[n][0], RUG_Y, WAIT[n][1]);
const top = (c) => c.position.clone().add(V(0, 0.5, 0));
let dirty = true; const moved = () => { dirty = true; };
function put(n, where) { const c = cats[n]; c.visible = where !== 'off'; if (where === 'in') { c.position.copy(home(n)); c.rotation.y = 0; } else if (where === 'wait') { c.position.copy(waitAt(n)); c.rotation.y = WAIT[n][2]; } c.userData.at = where; c.userData.ret = null; doze(c, false); moved(); }
// ---- the places still free, glowing faintly in the shape of the cat that fits there --------------------------------------------------------------------------------
const ghost = new THREE.Mesh(new THREE.PlaneGeometry(4, 4).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uMask: { value: new Array(16).fill(0) }, uA: { value: 0 } },
  vertexShader: 'varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `varying vec3 vP; uniform float uMask[16]; uniform float uA, uTime, uPass; uniform vec4 uGrid;
    float M(vec2 c) { if (c.x < 0. || c.y < 0. || c.x > 3.5 || c.y > 3.5) return 0.; return uMask[int(c.y) * 4 + int(c.x)]; }
    void main() { if (uPass > .5 || uA < .01) discard; vec2 g = (vP.xz - uGrid.xy) / uGrid.z; vec2 c = floor(g); vec2 f = g - c; if (M(c) < .5) discard;
      float d = 1.; if (M(c - vec2(1, 0)) < .5) d = min(d, f.x); if (M(c + vec2(1, 0)) < .5) d = min(d, 1. - f.x); if (M(c - vec2(0, 1)) < .5) d = min(d, f.y); if (M(c + vec2(0, 1)) < .5) d = min(d, 1. - f.y);
      float edge = smoothstep(.03, .0, abs(d - .075)) * step(.45, fract((g.x + g.y) * 2.6 - uTime * .5));
      float fill = smoothstep(.07, .13, d) * (.34 + .12 * sin(uTime * 3.));
      vec3 tint = mix(vec3(1., .74, .30), vec3(.50, .18, .08), edge); gl_FragColor = vec4(tint, max(fill, edge * .85) * uA); }` }));
ghost.renderOrder = 2; scene.add(ghost); let ghostTo = 0;
function show(n) { const m = ghost.material.uniforms.uMask.value; m.fill(0); if (n) { const [col, row] = HOME[n]; for (const [x, z] of cats[n].userData.cells) m[(row + z) * 4 + col + x] = 1; } ghostTo = n ? 1 : 0; }
// ---- the haze in the sunbeam: a soft glow over the square, leaning up toward the skylight ----------------------------------------------------------------------
const L = U.uL.value; const haze = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vU; uniform float uPass, uSun; void main() { if (uPass > .5) discard; vec2 e = abs(vU - .5) * 2.; float a = smoothstep(1., .45, max(e.x, e.y)) * smoothstep(1.2, .2, length(e)); gl_FragColor = vec4(vec3(1., .78, .5) * a * .13 * uSun, 1.); }' }));
haze.scale.set(7.5, 1, 7.5); haze.renderOrder = 8; scene.add(haze);
// ---- dust in the sunbeam -------------------------------------------------------------------------------------------------------------------------------
const ND = 90; const dust = new Float32Array(ND * 4); for (let i = 0; i < ND; i++) dust.set([R(0, 4), R(0, 4), R(0.3, 4.5), R(0, 6.28)], i * 4);
const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ND * 3), 3)); dg.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(ND), 1));
const motes = new THREE.Points(dg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uPx: { value: 1 } }, vertexShader: 'attribute float aT; uniform float uTime, uPx; varying float vA; void main() { vA = .5 + .5 * sin(uTime * 1.3 + aT); vec4 p = modelViewMatrix * vec4(position, 1.); gl_PointSize = uPx * 34. / -p.z; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float vA; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(1., .92, .72) * smoothstep(1., 0., d) * vA * .55, 1.); }' }));
motes.frustumCulled = false; motes.renderOrder = 9; scene.add(motes);
const specks = bits(200); scene.add(specks.mesh);

const film = glow(renderer); const camera = new THREE.PerspectiveCamera(30, 1, 1, 200); let W = 1; let H = 1; let cap = 2;
function size() { W = innerWidth; H = innerHeight; const dpr = Math.min(devicePixelRatio || 1, cap); renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); film.resize(Math.round(W * dpr), Math.round(H * dpr)); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; camera.aspect = W / H; camera.updateProjectionMatrix(); motes.material.uniforms.uPx.value = H * dpr / 800; specks.uPx.value = H * dpr / 2 / Math.tan(15 * Math.PI / 180); }
addEventListener('resize', size); size();
// the room never moves, so the shadows are drawn again only when a cat does
const SH = new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: new THREE.DepthTexture(2048, 2048, THREE.FloatType) }); SH.depthTexture.minFilter = SH.depthTexture.magFilter = THREE.NearestFilter; const shCam = new THREE.OrthographicCamera(-6, 6, 6, -6, 1, 30); shCam.position.copy(L).multiplyScalar(14).add(V(0, 0, -0.9)); shCam.lookAt(0, 0, -0.9); shCam.updateMatrixWorld(); U.uShM.value.multiplyMatrices(shCam.projectionMatrix, shCam.matrixWorldInverse);
// ---- the camera: straight down, nearly; it drifts after the sun square when that moves ---------------------------------------------------------------------------
let time = 0; const view = { k: 1 }; const aim = { k: 1 };
function look() { const up = W < H; const e = 1.30; const tn = Math.tan(15 * Math.PI / 180); const D = up ? Math.max(7.6 / (2 * tn * camera.aspect), 13 / (2 * tn)) : Math.max(9.4 / (2 * tn), 15 / (2 * tn * camera.aspect)); const T = (up ? V(0, 0, 0.55) : V(-2.3, 0, 0.25)).add(V(grid.x - GX, 0, grid.y - GZ).multiplyScalar(0.6));
  camera.position.set(T.x, T.y + Math.sin(e) * D, T.z + Math.cos(e) * D); camera.lookAt(T); camera.zoom = view.k; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }
function spot(p) { const v = p.clone().project(camera); return [(v.x * 0.5 + 0.5) * W, (0.5 - v.y * 0.5) * H]; }
const ray = new THREE.Raycaster(); const plane = new THREE.Plane(V(0, 1, 0), 0);
/** The point at height y under a finger. */
function under(x, y, h = RUG_Y) { look(); ray.setFromCamera(new THREE.Vector2(x / W * 2 - 1, 1 - y / H * 2), camera); plane.constant = -h; const p = V(); return ray.ray.intersectPlane(plane, p) ? p : null; }
// ---- words, and things to press --------------------------------------------------------------------------------------------------------------------------
const line = $('say'); let hush = 0; function say(text, s = 0) { line.textContent = text; line.classList.add('on'); hush = s; } const quiet = () => { line.classList.remove('on'); hush = 0; };
let goal = null; let patience = 0; let wait = 0.5; let ask = null;
function* press(at, w = 1.0) { goal = at; patience = 0; wait = w; yield () => !goal; sound.pop(); }
function* tween(T, f) { let t = 0; let was = time; while (t < 1) { t = Math.min(1, t + (time - was) / T); was = time; f(t); yield 0.001; } }
const love = (p, n = 5) => { for (let i = 0; i < n; i++) specks.add(HEART, p.x + any(-0.3, 0.3), p.y + any(0.1, 0.3), p.z + any(-0.2, 0.2), { vx: any(-0.15, 0.15), vy: any(0.3, 0.6), vz: any(-0.4, -0.1), life: any(1.4, 2.2), size: any(0.48, 0.6), col: [1.25, 0.34, 0.42] }); };
const spark = (p, n = 10, v = 0.9) => { for (let i = 0; i < n; i++) { const a = any(0, 6.28); specks.add(SPARK, p.x, p.y, p.z, { vx: Math.cos(a) * v, vy: any(0.3, 0.8), vz: Math.sin(a) * v, pull: 0.8, life: any(0.7, 1.3), size: any(0.22, 0.34), col: [1.35, 0.76, 0.24] }); } };
// ---- how cats move: little hops in from the edge, one big hop into the sun -------------------------------------------------------------------------------------
/** Cats come in from below the picture, hopping, all at once, to where they wait. */
function* walk(names) {
  const go = names.map((n) => { const c = cats[n]; const to = waitAt(n); const a = V(to.x * 0.6 + any(-0.5, 0.5), RUG_Y, 11.5); c.position.copy(a); c.rotation.y = WAIT[n][2]; c.visible = true; c.userData.at = 'wait'; return { c, a, to }; });
  const N = Math.ceil(Math.max(...go.map((g) => g.a.distanceTo(g.to))) / 1.6);
  for (let i = 0; i < N; i++) { sound.hop(); yield* tween(0.36, (t) => { for (const g of go) { g.c.position.lerpVectors(g.a, g.to, (i + t) / N); g.c.position.y = RUG_Y + Math.sin(t * Math.PI) * 0.4; } moved(); }); for (const g of go) g.c.userData.squash = 0.5; yield 0.06; }
}
/** A cat hops from wherever it is (waiting, or held in the air) into its place in the sun. */
function* settle(n) { const c = cats[n]; c.userData.ret = null; const a = c.position.clone(); const r0 = c.rotation.y; show(null); sound.hop(); yield* tween(0.7, (t) => { const s = soft(t); const to = home(n); c.position.lerpVectors(a, to, s); c.position.y = Math.max(RUG_Y, a.y + (to.y - a.y) * s + Math.sin(t * Math.PI) * 1.1); c.rotation.y = r0 * (1 - s); moved(); });
  c.userData.at = 'in'; c.userData.squash = 1; sound.flop(); sound.meow(n, 0.8); love(top(c), 4); }
/** Everyone in the square hops after the sun, one just after another. */
function* shuffle() { const from = ORDER.map((n) => cats[n].position.clone()); const T = 1.0; sound.patter(); yield* tween(T, (t) => { ORDER.forEach((n, i) => { const s = Math.max(0, Math.min(1, (t * T - i * 0.1) / (T - 0.4))); const c = cats[n]; c.position.lerpVectors(from[i], home(n), soft(s)); c.position.y = RUG_Y + Math.sin(s * Math.PI) * 0.5; }); moved(); }); for (const n of ORDER) cats[n].userData.squash = 1; sound.flop(); }
const inside = () => ORDER.filter((n) => cats[n].userData.at === 'in').length;
/** One cat's turn: it shows where it fits, waits for a finger, and goes. */
function* fit(n, ask_, done) { show(n); say(ask_); ask = n; yield* press(() => top(cats[n]), 1.2); ask = null; yield* settle(n); sound.song(1 + inside()); if (done) { say(done); yield 2.4; } }
// ---- the story, told a piece at a time ---------------------------------------------------------------------------------------------------------------------
let over = false; let runs = 0; let tale = null; let rest = null; let sleepy = false;
function first() { grid.x = GX; grid.y = GZ; for (const n of ORDER) put(n, 'off'); show(null); sleepy = false; view.k = aim.k = 1; }
function cover() { grid.x = GX; grid.y = GZ; for (const n of ['black', 'calico', 'snow']) put(n, 'in'); put('tabby', 'wait'); put('kit', 'wait'); }
function* tell() {
  over = false; const skip = runs++ > 0 ? 0 : +(q.get('act') || 0); $('title').classList.add('gone'); goal = null; ask = null;
  sound.song(0); yield* tween(0.8, (t) => { film.fade.value = 1 - soft(t); }); first(); yield 0.3; yield* tween(1, (t) => { film.fade.value = soft(t); });
  if (skip < 2) { yield 0.3; say('午后，天窗漏下一块方方的太阳。'); sound.song(1); yield 3.6; say('暖暖的，猫咪们都想来睡午觉。'); yield 3.0; } else sound.song(1);
  if (skip < 3) { say('小黑猫来了。'); yield* walk(['black']); sound.meow('black'); say('它长长的，像一根黑面条。'); yield 2.6; yield* fit('black', '帮它找个地方躺下吧。', '一竖条，正好！'); } else put('black', 'in');
  if (skip < 4) { say('三花猫来了，伸着一只小爪子。'); yield* walk(['calico']); sound.meow('calico'); yield 1.4; yield* fit('calico', '它想躺在哪儿呢？', '小爪子也晒到太阳啦。'); } else put('calico', 'in');
  if (skip < 5) { say('小白猫团成了一个圆球。'); yield* walk(['snow']); yield 1.6; yield* fit('snow', '帮它滚进太阳里。', '呼——它已经睡着了。'); } else put('snow', 'in');
  if (skip < 6) {
    say('灰猫和小橘猫也来了。'); yield* walk(['tabby', 'kit']); sound.meow('kit'); yield 1.0; say('可是，只剩一点点地方了……'); yield 2.8;
    yield* fit('tabby', '灰猫拐个弯，躺进角落里。', '尾巴绕一绕，正好！'); yield* fit('kit', '最后一格，留给最小的小橘猫。', null);
    sound.full(); for (const n of ORDER) love(top(cats[n]), 3); spark(mid(), 14, 1.4); say('一只不多，一只不少，太阳刚刚好。'); yield 3.6;
  } else { put('tabby', 'in'); put('kit', 'in'); sound.song(6); }
  if (skip < 7) {
    say('太阳慢慢地挪呀挪……'); const [a, b] = [grid.x, grid.y]; yield* tween(4.5, (t) => { grid.x = a + SHIFT[0] * soft(t); grid.y = b + SHIFT[1] * soft(t); }); say('哎呀，大家的头晒不到太阳了。'); sound.meow('tabby'); yield 2.8;
    say('点点小猫，一起挪一挪。'); yield* press(mid); yield* shuffle(); say('挤一挤，又都晒到太阳啦。'); yield 2.8;
  } else { grid.x = GX + SHIFT[0]; grid.y = GZ + SHIFT[1]; for (const n of ORDER) put(n, 'in'); }
  say('摸摸它们，说声午安。'); yield* press(mid); sound.purr(); aim.k = 1.12; say('呼噜……呼噜……'); for (const n of ORDER) { doze(cats[n]); yield 0.5; } sleepy = true; yield 2.2;
  say('五只小猫，一块太阳，挤一挤，睡得香香的。'); yield 4.0; say('午安。'); sound.song(0); yield 3.4; over = true; quiet(); yield 0.4; $('again').hidden = false;
}
const begin = () => { tale = tell(); rest = null; };
function on_(dt) { if (!tale) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tale.next(); if (r.done) tale = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); begin(); });
const mark = $('ring'); let zed = 1; let hold = null; cover();
function step(dt) {
  time += dt; patience += dt; if (hush > 0 && (hush -= dt) <= 0) quiet(); on_(dt); if (auto) { if (!tale && !over && time > 2) begin(); if (goal && patience > 1.4) goal = null; }
  view.k += (aim.k - view.k) * Math.min(1, dt * 0.8);
  ORDER.forEach((n, i) => { const c = cats[n]; const u = c.userData; const b = u.body; const s = Math.sin(time * (sleepy ? 1.1 : 1.4 + i * 0.13) + i * 1.7) * (sleepy ? 1.4 : 1); u.squash = Math.max(0, u.squash - dt * 3.5); const k = Math.sin(u.squash * Math.PI * 0.5);
    b.scale.set((1 + s * 0.008) * (1 + k * 0.08), (1 + s * 0.03) * (1 - k * 0.16), (1 + s * 0.006) * (1 + k * 0.06));
    // let go somewhere that is not its place: back it hops to where it waited
    if (u.ret) { u.ret.t = Math.min(1, u.ret.t + dt / 0.45); const to = waitAt(n); c.position.lerpVectors(u.ret.a, to, soft(u.ret.t)); c.position.y = Math.max(RUG_Y, u.ret.a.y * (1 - u.ret.t) + Math.sin(u.ret.t * Math.PI) * 0.4); c.rotation.y = u.ret.r + (WAIT[n][2] - u.ret.r) * soft(u.ret.t); moved(); if (u.ret.t >= 1) { u.ret = null; u.squash = 0.6; } }
    const bl = u.blob; bl.visible = c.visible; bl.position.set(c.position.x, RUG_Y + 0.004, c.position.z); bl.rotation.y = c.rotation.y; bl.material.uniforms.uA.value = 1 / (1 + Math.max(0, c.position.y - RUG_Y) * 2.5); });
  const gu = ghost.material.uniforms.uA; gu.value += (ghostTo - gu.value) * Math.min(1, dt * 4); ghost.position.set(grid.x + 2 * grid.z, RUG_Y + 0.012, grid.y + 2 * grid.z);
  haze.position.set(grid.x + 2 * grid.z + L.x / L.y * 1.6, 1.6, grid.y + 2 * grid.z + L.z / L.y * 1.6);
  const p = dg.attributes.position.array; for (let i = 0; i < ND; i++) { const [x, z, h, t] = dust.subarray(i * 4, i * 4 + 4); const y = (h + time * 0.05 + Math.sin(time * 0.3 + t) * 0.2) % 4.5 + 0.3; p[i * 3] = grid.x + x + (L.x / L.y) * y + Math.sin(time * 0.2 + t) * 0.15; p[i * 3 + 1] = y; p[i * 3 + 2] = grid.y + z + (L.z / L.y) * y + Math.cos(time * 0.17 + t) * 0.15; dg.attributes.aT.array[i] = t; }
  dg.attributes.position.needsUpdate = true; dg.attributes.aT.needsUpdate = true;
  if (sleepy && (zed -= dt) < 0) { zed = 1.1; const c = cats[ORDER[Math.floor(any(0, 5))]]; const s = c.position.clone().add(V(any(-0.3, 0.3), 0.7, any(-0.5, 0))); specks.add(ZED, s.x, s.y, s.z, { vx: 0.12, vy: 0.3, vz: -0.15, life: 2.6, size: 0.40, grow: 0.16, col: [0.55, 0.26, 0.16] }); }
  specks.step(dt); const dragging = hold && hold.cat && hold.far >= 12; const g = goal && patience > wait && !dragging ? goal() : null; mark.classList.toggle('on', !!g); if (g) { look(); const [x, y] = spot(g); mark.style.transform = `translate(${x}px,${y}px)`; }
}
function draw() {
  U.uTime.value = time; look(); scene.updateMatrixWorld();
  if (dirty) { dirty = false; U.uSh.value = null; U.uPass.value = 1; motes.visible = specks.mesh.visible = false; renderer.setRenderTarget(SH); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(scene, shCam); renderer.setRenderTarget(null); U.uPass.value = 0; U.uSh.value = SH.depthTexture; motes.visible = specks.mesh.visible = true; }
  film.draw(scene, camera); sound.tick();
}
// ---- a finger: tap to go on, or pick a cat up and put it down in its place -------------------------------------------------------------------------------------
const far = (p, x, y) => { look(); const [a, b] = spot(p); return Math.hypot(x - a, y - b); };
const near = () => Math.max(64, Math.min(W, H) * 0.16);
function onGhost(x, y) { const p = under(x, y); if (!p || !ask) return false; const cx = Math.floor((p.x - grid.x) / grid.z); const cz = Math.floor((p.z - grid.y) / grid.z); return cx >= 0 && cz >= 0 && cx < 4 && cz < 4 && ghost.material.uniforms.uMask.value[cz * 4 + cx] > 0.5; }
function tap(x, y) {
  if (!tale && !over) { begin(); return; }
  if (goal && (far(goal(), x, y) < near() || onGhost(x, y))) { goal = null; return; }
  for (const n of ORDER) { const c = cats[n]; if (c.visible && far(top(c), x, y) < 60) { if (sleepy) sound.purr(1.6); else sound.meow(n, 0.8); love(top(c), 2); c.userData.squash = 0.6; return; } }
  sound.dab(); const p = under(x, y); if (p) spark(p.setY(0.3), 5, 0.5);
}
canvas.addEventListener('pointerdown', (e) => { if (hold) return; sound.wake(); hold = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, cat: null }; if (ask && goal && !cats[ask].userData.ret && far(top(cats[ask]), e.clientX, e.clientY) < near()) hold.cat = ask; });
canvas.addEventListener('pointermove', (e) => { if (!hold || e.pointerId !== hold.id) return; hold.far += Math.hypot(e.clientX - hold.x, e.clientY - hold.y); hold.x = e.clientX; hold.y = e.clientY;
  if (hold.cat && hold.far >= 12 && hold.cat === ask) { const c = cats[hold.cat]; const p = under(e.clientX, e.clientY, RUG_Y + 0.7); if (p) { if (!hold.lift) { hold.lift = true; sound.meow(hold.cat, 0.6); } c.position.set(p.x, RUG_Y + 0.7, p.z); c.rotation.y += (0 - c.rotation.y) * 0.2; moved(); } } });
for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, (e) => { if (!hold || e.pointerId !== hold.id) return; const was = hold; hold = null;
  if (was.cat && was.lift) { const c = cats[was.cat]; const h = home(was.cat); if (was.cat === ask && Math.hypot(c.position.x - h.x, c.position.z - h.z) < 1.5) goal = null; else c.userData.ret = { a: c.position.clone(), r: c.rotation.y, t: 0 }; return; }
  if (k === 'pointerup' && was.far < 12) tap(e.clientX, e.clientY); });
const button = $('note'); let offNow = false; function toggle() { offNow = !offNow; sound.wake(); sound.mute(offNow); button.classList.toggle('off', offNow); button.setAttribute('aria-pressed', String(!offNow)); } button.addEventListener('click', toggle);
addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) toggle(); if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && document.activeElement?.tagName !== 'BUTTON') { sound.wake(); if (!tale && !over) begin(); else goal = null; } });
// a slow machine draws fewer pixels
let t0 = 0; let slow = 0; let n60 = 0; function tick(t) { requestAnimationFrame(tick); const gap = t0 ? (t - t0) / 1000 : 0.016; t0 = t; if (gap < 1) { slow += gap; if (++n60 === 60) { if (slow / 60 > 0.030 && cap > 1) { cap = Math.max(1, cap - 0.5); size(); } slow = n60 = 0; } } step(Math.min(0.05, gap)); draw(); }
for (let i = 0; i < 30; i++) step(1 / 30); look(); if (!still) await document.fonts.load('24px Book', '猫').catch(() => {}); requestAnimationFrame(tick);
window.__WALK__ = { step, draw, renderer, info: renderer.info, begin, sound, cats, U, spot: (...a) => { look(); return spot(Array.isArray(a[0]) ? V(...a[0]) : V(...a)); }, get goal() { const g = goal && patience > wait ? goal() : null; return g ? [g.x, g.y, g.z] : null; }, get over() { return over; }, get ask() { if (!ask) return null; look(); return [ask, ...spot(home(ask).add(V(0, 0.5, 0)))]; }, get said() { return line.classList.contains('on') ? line.textContent : ''; } };
