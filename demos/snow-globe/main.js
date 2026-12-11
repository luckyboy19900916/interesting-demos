// 《摇一摇》 - a snow globe on a dark wet table. Shake it, and the season inside changes; a rabbit waits a year for its snowman. After a snow globe made with three.js and shown on X; the code and the drawing are our own.
import * as THREE from 'three';
import { U } from './kit.js';
import { place, lie, MID, BALL, SPOT } from './world.js';
import { globe, table, lights, wreath, G, UP } from './globe.js';
import { flakes } from './flakes.js';
import { bits, SPARK, HEART, PUFF } from './fx.js';
import { bloom } from './bloom.js';
import * as sound from './sound.js';

const q = new URLSearchParams(location.search); const auto = q.has('auto'); const $ = (id) => document.getElementById(id); const canvas = $('c'); const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z); const soft = (t) => t * t * (3 - 2 * t); const turnOf = (a) => Math.atan2(Math.sin(a), Math.cos(a)); const upright = () => innerHeight > innerWidth;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('still') }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
// the world inside, and the room outside: two pictures, the first shown in the glass of the second
const inside = new THREE.Scene(); const world = place(); const snow = flakes(); const specks = bits(); inside.add(world.group, snow.mesh, specks.mesh); const eye = new THREE.PerspectiveCamera(20, 1, 1, 200); const IN = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, colorSpace: THREE.NoColorSpace }); IN.texture.generateMipmaps = false;
const room = new THREE.Scene(); const ball = globe(); const top = table(); const far = lights(); room.add(far, top, ball.group); const camera = new THREE.PerspectiveCamera(26, 1, 0.5, 60);
const MI = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }); const mCam = new THREE.PerspectiveCamera(); mCam.matrixAutoUpdate = mCam.matrixWorldAutoUpdate = false; const flip = new THREE.Matrix4().makeScale(1, -1, 1); const film = bloom(renderer, { strength: 0.42, from: 1.05 });
let W = 1; let H = 1; let dpr = 1; let most = 2;
function size() { W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, q.has('still') ? 3 : most); const w = Math.round(W * dpr); const h = Math.round(H * dpr); renderer.setPixelRatio(1); renderer.setSize(w, h, false); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; film.resize(w, h); MI.setSize(w >> 1, h >> 1); G.uMir.value = MI.texture; G.uRes.value.set(w, h); camera.aspect = W / H; camera.updateProjectionMatrix(); const n = Math.min(1400, Math.round(Math.min(w, h) * 1.35)); IN.setSize(n, n); G.uIn.value = IN.texture; }
addEventListener('resize', size); size();

// ---- the seasons: the light inside, and what is round the foot -----------------------------------------------------------------------------
const LOOK = [
  { uSkyA: [0.040, 0.055, 0.100], uSkyB: [0.150, 0.205, 0.330], uKey: [0.27, 0.35, 0.52], uKeyD: [0.50, 0.62, 0.60], uFill: [0.10, 0.17, 0.30], uBgA: [0.060, 0.105, 0.165], uBgB: [0.110, 0.165, 0.225], uFootC: [0.62, 0.72, 0.88], uGlow: [1, 0.66, 0.32], uWhiteC: [0.86, 0.90, 0.96], day: 0 },
  { uSkyA: [0.15, 0.16, 0.15], uSkyB: [0.26, 0.30, 0.36], uKey: [0.34, 0.30, 0.27], uKeyD: [0.55, 0.70, 0.45], uFill: [0.12, 0.12, 0.20], uBgA: [0.60, 0.47, 0.50], uBgB: [0.24, 0.42, 0.62], uFootC: [0.30, 0.44, 0.17], uGlow: [0.95, 0.70, 0.66], uWhiteC: [1.0, 0.82, 0.88], uG1: [0.20, 0.42, 0.12], uG2: [0.36, 0.56, 0.18], day: 1 },
  { uSkyA: [0.14, 0.17, 0.15], uSkyB: [0.24, 0.32, 0.36], uKey: [0.34, 0.32, 0.24], uKeyD: [0.40, 0.85, 0.40], uFill: [0.10, 0.16, 0.22], uBgA: [0.50, 0.62, 0.58], uBgB: [0.08, 0.34, 0.60], uFootC: [0.20, 0.40, 0.14], uGlow: [0.80, 0.86, 0.50], uWhiteC: [0.92, 0.96, 0.72], uG1: [0.14, 0.36, 0.09], uG2: [0.28, 0.50, 0.13], day: 1 },
  { uSkyA: [0.14, 0.10, 0.10], uSkyB: [0.24, 0.19, 0.20], uKey: [0.38, 0.25, 0.14], uKeyD: [-0.55, 0.55, 0.60], uFill: [0.16, 0.10, 0.18], uBgA: [0.80, 0.44, 0.18], uBgB: [0.30, 0.20, 0.30], uFootC: [0.48, 0.34, 0.13], uGlow: [1.0, 0.56, 0.20], uWhiteC: [0.98, 0.70, 0.36], uG1: [0.46, 0.34, 0.10], uG2: [0.58, 0.40, 0.13], day: 1 },
];
const rings = [null, null, null, null]; const WREATH = [null, [[0x6fb04a, 0x8fca62, 0x4f9038], [0xffb4cc, 0xffd0de, 0xff9cbc], 0xffe07a], [[0x3f8a38, 0x5aa444, 0x2f7030], [0xffffff, 0xfff6d8], 0xffc22e], [[0xd9702a, 0xc84a24, 0xe8a032, 0xa83a20], [0xd02c24, 0xb02020], 0xffc22e, true]];
let now = -1;
/** The globe is in this season from now on. */
function season(n) {
  const s = world.season(n); U.uVol.value = s.vol; now = n; for (const [k, v] of Object.entries(LOOK[n])) if (Array.isArray(v)) { (U[k] || G[k]).value.set(...v); } U.uKeyD.value.normalize(); G.uCold.value = n ? 0 : 1; G.uDay.value = U.uSunny.value = LOOK[n].day; film.edge.value = n ? 1.9 : 1.05; ball.cold[1].visible = !n; if (WREATH[n] && !rings[n]) { rings[n] = wreath(...WREATH[n]); ball.group.add(rings[n]); } rings.forEach((m, i) => { if (m) m.visible = i === n; }); snow.sort(n); return s;
}
season(0);

// ---- the people in it ------------------------------------------------------------------------------------------------------------------------
const B = { m: world.rabbit, x: world.rabbit.userData.home[0], z: world.rabbit.userData.home[1], way: 0.18, to: 0.18, hop: 0, lean: 0, glad: 1 }; const K = world.carrot; const SEED = [SPOT[0] - 0.15, SPOT[1] + 0.25];
const manShow = (k) => world.parts.forEach((p, i) => p.scale.setScalar(i < k ? 1 : 0.001)); const turnTo = (x, z) => { B.to = Math.atan2(x - B.x, z - B.z); };
/** The carrot: how big, how far out of the ground (0 all in, 1 all out), and whether the leaves are on. */
const planted = (s, out, leaves = 1) => { K.visible = true; K.scale.setScalar(s); K.rotation.set(0, 0, 0); K.position.set(SEED[0], lie(...SEED) - 0.02 + out * 1.1 * s, SEED[1]); K.userData.top.visible = leaves > 0; K.userData.top.scale.setScalar(leaves || 1); K.userData.root.visible = out > 0.005 || s > 0.9; };
/** The rabbit hops to a place. */
function* hopTo(x, z) { const x0 = B.x; const z0 = B.z; const d = Math.hypot(x - x0, z - z0); const n = Math.max(1, Math.round(d / 0.7)); turnTo(x, z); for (let i = 0; i < n; i++) { sound.hop(); yield* tween(0.34, (t) => { const k = (i + t) / n; B.x = x0 + (x - x0) * k; B.z = z0 + (z - z0) * k; B.hop = Math.sin(t * Math.PI) * 0.42; }); } B.hop = 0; }
function* jump(n = 1, h = 0.45) { for (let i = 0; i < n; i++) { sound.hop(); yield* tween(0.36, (t) => { B.hop = Math.sin(t * Math.PI) * h; }); } B.hop = 0; }

// ---- shaking ---------------------------------------------------------------------------------------------------------------------------------
let time = 0; let turn = -0.32; let spin = 0; let face = -0.32; const at = V(); const push = V(); let hold = null; let shaking = false; let energy = 0; let whiteTo = 0; let idle = 0; let clink = 0;
/** The globe has been shaken this much. */
function shook(dx, dy, k) { push.x += dx * 0.02; push.y -= dy * 0.016; snow.stir(dx * 0.03, -dy * 0.03, 0, k); idle = 0; if (clink <= 0 && k > 0.2) { clink = 0.09; sound.jingle(Math.min(1, k)); } if (shaking) energy += (Math.abs(dx) + Math.abs(dy)) / (Math.min(W, H) * 2.4); }
/** Waits for a good shaking; the globe fills with flakes, and when they clear it is the next season. `set` puts things in their places meanwhile. */
function* shake(n, set) {
  shaking = true; energy = 0; idle = 0; $('hint').classList.add('on'); yield () => energy >= 1; shaking = false; quiet(); $('hint').classList.remove('on'); sound.whirl(n === 0 && nights ? 4 : n); sound.season(-1); G.uWhiteC.value.set(...LOOK[n].uWhiteC); yield* tween(1.0, (t) => { G.uWhite.value = Math.max(G.uWhite.value, t * t); snow.stir(Math.sin(time * 9) * 0.5, 0.2, 0, 0.25); push.x += Math.sin(time * 22) * 0.10 * (1 - t); }); G.uWhite.value = 1; yield 0.1; season(n); set(); view(); yield 0.35; energy = 0; sound.season(n === 0 ? 4 : n); yield* tween(1.7, (t) => { G.uWhite.value = 1 - soft(t); if (t < 0.5) snow.stir(Math.sin(time * 5) * 0.4, 0.1, 0, 0.08); });
}

// ---- the camera --------------------------------------------------------------------------------------------------------------------------------
const cam = { zoom: 1, x: 0, y: 0 }; const aim = { zoom: 1, x: 0, y: 0 }; const view = (zoom = upright() ? 1.60 : 1.36, x = upright() ? 0.05 : 0.08, y = upright() ? 0.36 : 0.04) => { aim.zoom = zoom; aim.x = x; aim.y = y; };
const R0 = V(); const F0 = V(); const U0 = V();
function look() {
  const tan = Math.tan(13 * Math.PI / 180); const D = Math.max(1.17 / (tan * Math.min(1, W / H)), 1.62 / tan) / cam.zoom; const lift = (W < H ? 0.65 : 1.02) + cam.y; const tilt = 0.17; camera.position.set(cam.x, lift + Math.sin(tilt) * D, Math.cos(tilt) * D); camera.lookAt(cam.x, lift, 0); camera.updateMatrixWorld();
  ball.group.position.copy(at); ball.group.rotation.z = -at.x * 0.35; ball.group.updateMatrixWorld(true); G.uMid.value.set(0, UP, 0).applyMatrix4(ball.group.matrixWorld);
  // the eye that looks into the globe
  const to = camera.position.clone().sub(G.uMid.value); const d = to.length(); const h = Math.asin(1 / d); G.uTan.value = Math.tan(h); eye.fov = 2 * h * 180 / Math.PI; eye.near = (d - 1.02) * BALL; eye.far = (d + 1.02) * BALL; eye.updateProjectionMatrix(); to.applyAxisAngle(V(0, 1, 0), -turn).multiplyScalar(BALL); eye.position.set(to.x, to.y + MID, to.z); eye.lookAt(0, MID, 0); eye.rotateZ(at.x * 0.35); eye.updateMatrixWorld(); snow.uPx.value = IN.height / (2 * Math.tan(h) * d * BALL); specks.uPx.value = IN.height / 2 / Math.tan(h);
}
/** Where something inside the globe is seen on the page. */
function spot(x, y, z) { const s = V(x, y, z).project(eye); const l = Math.min(1, Math.hypot(s.x, s.y)); const b = 0.90 + 0.10 * l * l; F0.copy(G.uMid.value).sub(camera.position); const d = F0.length(); F0.divideScalar(d); R0.crossVectors(F0, V(0, 1, 0)).normalize(); U0.crossVectors(R0, F0); const p = camera.position.clone().add(F0.clone().addScaledVector(R0, s.x / b * G.uTan.value).addScaledVector(U0, s.y / b * G.uTan.value).multiplyScalar(d)).project(camera); return [(p.x * 0.5 + 0.5) * W, (0.5 - p.y * 0.5) * H]; }

// ---- words, and things to press ------------------------------------------------------------------------------------------------------------------
const line = $('say'); let hush = 0; function say(text, s = 0) { line.textContent = text; line.classList.add('on'); hush = s; } const quiet = () => { line.classList.remove('on'); hush = 0; };
let goal = null; let patience = 0;
/** Waits for a finger on a place. */
function* press(at_) { goal = at_; patience = 0; yield () => !goal; sound.pop(); }
function* tween(T, f) { let t = 0; let was = time; while (t < 1) { t = Math.min(1, t + (time - was) / T); was = time; f(t); yield 0.001; } }
const love = (x, y, z, n = 5) => { for (let i = 0; i < n; i++) specks.add(HEART, x + (Math.random() - 0.5) * 0.7, y + Math.random() * 0.3, z, { vx: (Math.random() - 0.5) * 0.4, vy: 0.6 + Math.random() * 0.5, life: 1.5 + Math.random() * 0.7, size: 0.42 }); }; const spark = (x, y, z, n = 14, v = 1.4) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; specks.add(SPARK, x, y, z, { vx: Math.cos(a) * v, vy: 0.6 + Math.random() * v, vz: Math.sin(a) * v, pull: 2.2, life: 0.7 + Math.random() * 0.6, size: 0.16 }); } }; const puffs = (x, y, z, n, col, v = 1.2) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; specks.add(PUFF, x, y, z, { vx: Math.cos(a) * v * Math.random(), vy: 0.4 + Math.random() * 1.2, vz: Math.sin(a) * v * Math.random(), pull: 2.4, drag: 1, life: 0.6 + Math.random() * 0.5, size: 0.24, grow: 0.2, col }); } };

// ---- the story, told a piece at a time --------------------------------------------------------------------------------------------------------------
let over = false; let nights = 0; let tale = null; let rest = null; const home = () => { [B.x, B.z] = world.rabbit.userData.home; B.hop = B.lean = 0; B.glad = 1; B.to = B.way = 0.35; };
function first() { season(0); home(); manShow(6); world.man.visible = true; world.man.scale.setScalar(1); world.nose.scale.setScalar(1); world.left.visible = false; K.visible = false; world.can.visible = false; }
first(); view(1, 0, 0);
const SPOT3 = () => [SPOT[0], lie(...SPOT) + 1.1, SPOT[1]]; const SEED3 = () => [SEED[0], lie(...SEED) + 0.25, SEED[1]];
function* tell() {
  over = false; const again = nights++ > 0; const skip = again ? 0 : +(q.get('act') || 0); $('title').classList.add('gone'); goal = null;
  if (again) { G.uWhiteC.value.set(...LOOK[0].uWhiteC); sound.whirl(0); yield* tween(0.8, (t) => { G.uWhite.value = t; }); first(); sound.season(0); view(); yield* tween(1.2, (t) => { G.uWhite.value = 1 - soft(t); }); }
  face = 0.02; view(); sound.season(0); yield 1.4;
  if (skip < 2) {
    B.to = 1.0; say('小兔子堆了一个雪人。'); yield 0.5; yield* jump(2); yield 2.2; say('它们是最好的朋友。'); love((B.x + SPOT[0]) / 2, 2.6, 3.4, 7); sound.voice('glad'); yield* jump(2); yield 2.2; say('摇一摇，把春天摇出来！');
    yield* shake(1, () => { world.man.visible = false; world.left.visible = true; planted(0.55, 1); K.userData.top.visible = false; K.userData.root.visible = true; K.rotation.set(0, 0, 1.45); K.position.y = lie(...SEED) + 0.15; B.to = 0.35; B.glad = 0; });
  } else if (skip === 2) { world.man.visible = false; world.left.visible = true; season(1); planted(0.55, 1, 0); K.userData.root.visible = true; K.rotation.z = 1.45; K.position.y = lie(...SEED) + 0.15; sound.season(1); }
  if (skip < 3) {
    yield 0.6; say('春天来了，花都开了。'); yield 2.8; say('咦，雪人呢？'); sound.voice('huh'); B.to = 1.1; yield 1.1; B.to = -0.5; yield 1.1; B.to = 0.9; sound.voice('sad'); yield 1.0; say('雪人化了，只剩下胡萝卜鼻子。'); yield 3.4; say('点一点，把它种下去。'); yield* press(SEED3); quiet(); yield* hopTo(SEED[0] - 0.95, SEED[1] + 0.25); B.to = 1.4; sound.dig(); const y0 = K.position.y; yield* tween(0.8, (t) => { K.rotation.z = 1.45 * (1 - soft(t)); K.position.y = y0 + 0.42 * Math.sin(t * Math.PI) - (t > 0.5 ? (t - 0.5) * 0.9 : 0); if (Math.random() < 0.4) puffs(SEED[0], lie(...SEED) + 0.1, SEED[1], 1, [0.42, 0.28, 0.16]); }); planted(0.5, 0); sound.grow(); yield* tween(0.7, (t) => { planted(0.5 * (0.2 + 0.8 * t), 0); }); spark(SEED[0], lie(...SEED) + 0.2, SEED[1]); B.glad = 1; say('种下去，等一等。'); yield 2.8; say('摇一摇，把夏天摇出来！');
    yield* shake(2, () => { world.left.visible = false; planted(0.8, 0); B.x = SEED[0] - 1.15; B.z = SEED[1] + 0.2; B.way = B.to = 0.9; });
  } else if (skip === 3) { season(2); world.man.visible = false; planted(0.8, 0); sound.season(2); B.x = SEED[0] - 1.15; B.z = SEED[1] + 0.2; }
  if (skip < 4) {
    yield 0.6; say('夏天来了，小苗长高了。'); yield 2.8; world.can.visible = true; B.to = 1.3; say('它渴了，点点它，浇浇水。'); for (let i = 0; i < 3; i++) { yield* press(SEED3); sound.water(); const s0 = 0.8 + i * 0.2; yield* tween(1.0, (t) => { tip = Math.sin(t * Math.PI); if (t > 0.15 && t < 0.85) for (let j = 0; j < 2; j++) { const c = world.can.localToWorld(V(0.50, 0.42, 0)); specks.add(SPARK, c.x, c.y, c.z, { vx: (SEED[0] - c.x) * 1.4 + (Math.random() - 0.5) * 0.2, vy: 0.2, vz: (SEED[1] - c.z) * 1.4 + (Math.random() - 0.5) * 0.2, pull: 4, life: 0.6, size: 0.10, col: [0.55, 0.85, 1.25] }); } }); tip = 0; sound.grow(); yield* tween(0.5, (t) => planted(s0 + 0.2 * soft(t) + 0.06 * Math.sin(t * Math.PI), 0)); spark(SEED[0], lie(...SEED) + 0.5, SEED[1], 8); if (i === 0) quiet(); } say('咕咚，咕咚，长得真快！'); sound.voice('glad'); yield* jump(2); yield 2.0; world.can.visible = false; say('摇一摇，把秋天摇出来！');
    yield* shake(3, () => { planted(1.6, 0.14); world.can.visible = false; B.x = SEED[0] - 1.15; B.z = SEED[1] + 0.3; B.way = B.to = 1.2; });
  } else if (skip === 4) { season(3); world.man.visible = false; planted(1.6, 0.14); sound.season(3); B.x = SEED[0] - 1.15; B.z = SEED[1] + 0.3; }
  if (skip < 5) {
    yield 0.6; say('秋天来了，胡萝卜熟了。'); yield 2.8; say('一起拔！点一点，用力！'); for (let i = 0; i < 4; i++) { yield* press(() => [SEED[0], lie(...SEED) + 0.8, SEED[1]]); if (i === 0) quiet(); sound.pull(i); const a = 0.14 + i * 0.14; yield* tween(0.5, (t) => { const k = Math.sin(t * Math.PI); B.lean = -0.45 * k; planted(1.6, a + 0.14 * soft(t) + 0.05 * k); K.rotation.z = Math.sin(t * 25) * 0.06 * (1 - t); }); B.lean = 0; puffs(SEED[0], lie(...SEED) + 0.1, SEED[1], 5, [0.42, 0.28, 0.16]); }
    sound.uproot(); puffs(SEED[0], lie(...SEED) + 0.1, SEED[1], 26, [0.45, 0.30, 0.17], 2); const x0 = B.x; yield* tween(0.9, (t) => { planted(1.6, 0.7 + 0.45 * t); K.position.y += Math.sin(t * Math.PI) * 1.7; K.rotation.z = -t * 6.283 + 0.35 * t; B.x = x0 - 0.5 * soft(Math.min(1, t * 1.6)); B.lean = -0.9 * Math.sin(Math.min(1, t * 1.3) * Math.PI); }); B.lean = 0; sound.snow(0); say('哇，好大的胡萝卜！'); sound.voice('glad'); spark(SEED[0], 1.4, SEED[1], 22, 2); yield* jump(3); yield 1.6; say('摇一摇，冬天又要来啦！');
    yield* shake(0, () => { K.visible = true; K.scale.setScalar(0.8); K.rotation.set(0, 0, 1.35); K.position.set(-1.25, lie(-1.25, 4.1) + 0.22, 4.1); home(); B.to = 0.7; world.man.visible = true; manShow(0); });
  } else { world.man.visible = true; manShow(0); K.visible = true; K.scale.setScalar(0.8); K.rotation.set(0, 0, 1.35); K.position.set(-1.25, lie(-1.25, 4.1) + 0.22, 4.1); sound.season(4); }
  yield 0.6; say('下雪啦！'); yield* jump(2); yield 1.2; say('再堆一个雪人吧。'); for (let i = 0; i < 3; i++) { yield* press(() => [SPOT[0], lie(...SPOT) + 0.5 + i * 0.7, SPOT[1]]); if (i === 0) quiet(); sound.snow(i); const p = world.parts[i]; puffs(SPOT[0], lie(...SPOT) + 0.4 + i * 0.75, SPOT[1] + 0.4, 16, [0.9, 0.95, 1.05], 1.6); yield* tween(0.45, (t) => { const k = t < 0.6 ? soft(t / 0.6) * 1.12 : 1.12 - 0.12 * soft((t - 0.6) / 0.4); p.scale.set(k, k * (1 + 0.1 * Math.sin(t * 9)), k); }); p.scale.setScalar(1); }
  sound.snow(3); yield* tween(0.5, (t) => { for (const i of [3, 4]) { world.parts[i].scale.setScalar(Math.max(0.001, soft(t))); } }); spark(SPOT[0], 2.6, SPOT[1], 12); yield 0.6; say('还差一个鼻子。'); yield* press(() => [K.position.x, K.position.y, K.position.z]); sound.voice('glad'); { const a = K.position.clone(); const b = world.man.localToWorld(V(0, 1.97, 0.45)); yield* tween(0.9, (t) => { const k = soft(t); K.position.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + Math.sin(t * Math.PI) * 1.4, a.z + (b.z - a.z) * k); K.rotation.set(-1.4 * k, 0, 1.35 - 7.6 * k); K.scale.setScalar(0.8 - 0.35 * k); }); K.visible = false; world.parts[5].scale.setScalar(1.45); sound.uproot(); spark(b.x, b.y, b.z + 0.2, 24, 1.8); }
  yield 0.7; B.to = 0.9; say('雪人回来啦！'); love(SPOT[0] - 0.7, 2.7, SPOT[1] + 0.3, 12); sound.voice('glad'); yield* jump(3, 0.6); yield 2.2; love(SPOT[0] - 0.7, 2.7, SPOT[1] + 0.3, 8); view(1.12, 0, upright() ? 0.12 : 0); say('每年冬天，它们都会再见面。'); yield 4.6; over = true; yield 2.2; quiet(); face = -0.2; view(1, 0, 0); yield 0.6; $('again').hidden = false;
}
let tip = 0; const begin = () => { tale = tell(); rest = null; };
function on(dt) { if (!tale) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tale.next(); if (r.done) tale = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); begin(); });

const mark = $('ring');
function step(dt) {
  time += dt; clink -= dt; idle += dt; patience += dt; if (hush > 0 && (hush -= dt) <= 0) quiet(); on(dt);
  if (auto) { if (!tale && !over && time > 6) begin(); if (shaking) { const x = Math.sin(time * 11) * 26; shook(x, 0, Math.abs(x) / 40); } if (goal && patience > 1.4) goal = null; }
  // shown how: now and then it gives a little shake of its own
  if (shaking && idle > 2.4) { idle = 1.0; push.x += 1.6; snow.stir(0.5, 0.2, 0, 0.15); } if (shaking) G.uWhite.value += (Math.min(0.45, energy * 0.5) - G.uWhite.value) * Math.min(1, dt * 4);
  spin *= Math.exp(-dt * 3); turn += spin * dt; if (!hold && tale) turn += turnOf(face - turn) * Math.min(1, dt * 1.2); push.x += (-at.x * 120 - push.x * 9) * dt; push.y += (-at.y * 120 - push.y * 9) * dt; at.x = Math.max(-0.28, Math.min(0.28, at.x + push.x * dt)); at.y = Math.max(0, Math.min(0.30, at.y + push.y * dt)); snow.step(dt, time); specks.step(dt); for (const f of world.season(now).flies) f.userData.fly(time);
  const r = B.m; B.way += turnOf(B.to - B.way) * Math.min(1, dt * 7); const bounce = B.hop || Math.abs(Math.sin(time * 2.6)) * 0.07 * B.glad; r.position.set(B.x, lie(B.x, B.z) - 0.03 + bounce, B.z); r.rotation.set(B.lean, B.way, Math.sin(time * 2.6) * 0.04 * (0.3 + B.glad), 'YXZ'); if (world.can.visible) { const c = Math.cos(B.way); const s = Math.sin(B.way); world.can.position.set(B.x + s * 0.55 + c * 0.1, lie(B.x, B.z) + 0.75 + bounce, B.z + c * 0.55 - s * 0.1); world.can.rotation.set(0, B.way - 1.57, -tip * 0.7); } world.man.rotation.z = Math.sin(time * 1.3) * 0.015;
  if (K.visible && now === 2) K.userData.top.rotation.z = Math.sin(time * 1.7) * 0.06; const k = Math.min(1, dt * 1.3); cam.zoom += (aim.zoom - cam.zoom) * k; cam.x += (aim.x - cam.x) * k; cam.y += (aim.y - cam.y) * k;
  const g = goal && patience > 0.5 ? goal() : null; mark.classList.toggle('on', !!g); if (g) { look(); const [x, y] = spot(...g); mark.style.transform = `translate(${x}px,${y}px)`; }
}
function draw() {
  U.uTime.value = G.uTime.value = time; look();
  renderer.setClearColor(0, 0); renderer.setRenderTarget(IN); renderer.clear(); renderer.render(inside, eye);
  mCam.projectionMatrix.copy(camera.projectionMatrix); mCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse); mCam.matrixWorldInverse.multiplyMatrices(camera.matrixWorldInverse, flip); mCam.matrixWorld.copy(mCam.matrixWorldInverse).invert(); top.visible = false; renderer.setClearColor(0, 1); renderer.setRenderTarget(MI); renderer.clear(); renderer.render(room, mCam); top.visible = true;
  renderer.setRenderTarget(film.hdr); renderer.clear(); film.draw(room, camera); sound.tick();
}

// ---- a finger, or the phone itself ----------------------------------------------------------------------------------------------------------------
function tap(x, y) { if (!tale && !over) { begin(); return; } if (goal) { const [a, b] = spot(...goal()); if (Math.hypot(x - a, y - b) < Math.max(80, Math.min(W, H) * 0.24)) { goal = null; return; } } if (shaking) { energy += 0.22; push.x += (x > W / 2 ? 1 : -1) * 2.2; snow.stir(1, 0.5, 0, 0.5); sound.jingle(0.8); idle = 0; return; } const [a, b] = spot(B.x, 1, B.z); if (Math.hypot(x - a, y - b) < 60 && !B.hop) { sound.voice('glad'); love(B.x, 2.4, B.z, 2); } else { push.x += (x > W / 2 ? 1 : -1) * 1.2; snow.stir(0.6, 0.4, 0, 0.3); sound.jingle(0.5); } }
canvas.addEventListener('pointerdown', (e) => { if (hold) return; sound.wake(); hold = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }; });
canvas.addEventListener('pointermove', (e) => { if (!hold || e.pointerId !== hold.id) return; const dx = e.clientX - hold.x; const dy = e.clientY - hold.y; hold.x = e.clientX; hold.y = e.clientY; hold.far += Math.hypot(dx, dy); spin += dx * (shaking ? 0.006 : 0.02); shook(dx, dy, Math.min(1, Math.hypot(dx, dy) / 40) > 0.12 ? Math.min(1, Math.hypot(dx, dy) / 40) * 0.9 : 0); });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => { if (!hold || e.pointerId !== hold.id) return; const h = hold; hold = null; if (k === 'pointerup' && h.far < 14) { if (!tale && !over) feel(); tap(e.clientX, e.clientY); } });
let felt = null; function feel() { if (felt !== null || !globalThis.DeviceMotionEvent) return; felt = 0; const listen = () => { let x0 = 0; let y0 = 0; addEventListener('devicemotion', (e) => { const a = e.accelerationIncludingGravity; if (!a || a.x === null) return; const dx = (a.x - x0) * 3; const dy = (a.y - y0) * 3; x0 = a.x; y0 = a.y; const k = Math.hypot(dx, dy) / 40; if (felt++ > 3 && k > 0.4) shook(dx * 1.4, dy, Math.min(1, k)); }); }; const ask = DeviceMotionEvent.requestPermission; if (typeof ask === 'function') ask.call(DeviceMotionEvent).then((r) => { if (r === 'granted') listen(); }).catch(() => {}); else listen(); }
const button = $('note'); let offNow = false; function toggle() { offNow = !offNow; sound.wake(); sound.mute(offNow); button.classList.toggle('off', offNow); button.setAttribute('aria-pressed', String(!offNow)); } button.addEventListener('click', toggle);
addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) toggle(); if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') shook(e.code === 'ArrowLeft' ? -60 : 60, 0, 0.6); if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && document.activeElement?.tagName !== 'BUTTON') { sound.wake(); if (!tale && !over) begin(); else if (goal) goal = null; else shook(80, 0, 0.8); } });

room.traverse((o) => { if (o.material) o.material.side = THREE.DoubleSide; });
// a slow machine is given fewer dots to paint
let t0 = 0; let slow = 0; let count = 0; function tick(t) { requestAnimationFrame(tick); const gap = t0 ? (t - t0) / 1000 : 0.016; t0 = t; if (gap < 0.2) { slow += gap; if (++count === 90) { if (slow / 90 > 0.030 && most > 1) { most = Math.max(1, most - 0.25); size(); } slow = count = 0; } } step(Math.min(0.05, gap)); draw(); }
for (let i = 0; i < 240; i++) step(1 / 60); look(); await document.fonts.load('24px Book', '摇').catch(() => {}); requestAnimationFrame(tick);
window.__WALK__ = { step, draw, renderer, info: renderer.info, begin, sound, season, B, spot: (...a) => { look(); return spot(...a); }, get goal() { return goal?.(); }, get shaking() { return shaking; }, get energy() { return energy; }, get over() { return over; }, get said() { return line.classList.contains('on') ? line.textContent : ''; }, set turn(v) { turn = v; } };
