// 《借一点火》 - a little town on the side of a volcano, where a river of lava runs down between the houses. The sun is going down and every fire in town has gone out, so a small red dragon borrows a little fire from the lava and carries it from house to house; at the end she gives the last of it back to the fire bowl on the island in the lava. After a town shown on X; the code and the drawing are our own.
import * as THREE from 'three';
import { U, V, R } from './kit.js';
import { land, h, GLOWS, RIVER, toRiver } from './land.js';
import { town, dragon, HOUSES, SQUARE, SPRINGS, BRIDGE, BOWL } from './town.js';
import { dots } from './post.js';
import { bits, SPARK, PUFF, HEART, ZED, NOTE } from './fx.js';
import * as sound from './sound.js';

const q = new URLSearchParams(location.search); const $ = (id) => document.getElementById(id); const canvas = $('c'); const PIX = Number(q.get('pix') || 1.5); const auto = q.has('auto');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('still') }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
const scene = new THREE.Scene(); const soft = (t) => t * t * (3 - 2 * t); const mix = (a, b, t) => a + (b - a) * t;
// ---- the ground, the lava, the town, and the little dragon on the bridge ------------------------------------------------------------------------------------
const T = town(); scene.add(land(), T.mesh);
const SEAT = V(BRIDGE.x, BRIDGE.y, BRIDGE.z); const fire = dragon(); fire.position.copy(SEAT); fire.rotation.y = 0.35; fire.scale.setScalar(1.7); scene.add(fire);
const specks = bits(360); scene.add(specks.mesh);
// ---- lights: houses 1 to 17, the lamps 18, the fire in the square 19, the fire bowl 20, the dragon's lantern 21; on the ground, the lava (0 to 7), the fire (8), the bowl (9), the lantern (10) and the flying ember (11)
const on = U.uOn.value; const LP = U.uLP.value; const LK = U.uLK.value; const LAMPS = 18; const FIRE = 19; const BOWLG = 20; const LANTERN = 21;
GLOWS.forEach((p, i) => { LP[i].copy(p); LK[i] = 1.5; }); LP[8].set(SQUARE.x, h(SQUARE.x, SQUARE.z) + 0.4, SQUARE.z); LP[9].set(BOWL.x, BOWL.y + 0.2, BOWL.z);
let fireK = 0; let bowlK = 0; let lanternK = 0; let emberK = 0; const EMBER = V(0, -99, 0);

const film = dots(renderer); const camera = new THREE.PerspectiveCamera(13, 1, 10, 400); let W = 1; let H = 1; const upright = () => W < H;
function size() { W = innerWidth; H = innerHeight; const dpr = Math.min(devicePixelRatio || 1, 3); renderer.setPixelRatio(1); renderer.setSize(Math.round(W * dpr), Math.round(H * dpr), false); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; film.resize(Math.round(W / pix), Math.round(H / pix)); camera.aspect = W / H; camera.updateProjectionMatrix(); }
let pix = PIX; addEventListener('resize', size); size();
// the town never moves, so its shadows are drawn once (the dragon flies about, so she is left out of them)
const SH = new THREE.WebGLRenderTarget(4096, 4096, { depthTexture: new THREE.DepthTexture(4096, 4096, THREE.FloatType) }); SH.depthTexture.minFilter = SH.depthTexture.magFilter = THREE.NearestFilter;
const shCam = new THREE.OrthographicCamera(-15, 15, 15, -15, 1, 80); shCam.position.copy(U.uL.value).multiplyScalar(40).add(V(0, 0, -2)); shCam.lookAt(0, 0, -2); shCam.updateMatrixWorld(); U.uShM.value.multiplyMatrices(shCam.projectionMatrix, shCam.matrixWorldInverse);
// ---- the camera looks down on the town from high up and far away; it moves in a little on what the story is about -----------------------------------------------
let shaded = false; let time = 0; let yaw = 0; let to = 0; let hold = null; const WHOLE = V(-0.7, 1.8, -2.9); const view = { t: WHOLE.clone(), k: 1 }; const aim = { t: WHOLE.clone(), k: 1 };
/** Look at p (moved a little down the hill, so that it sits above the words), k times closer. */
const see = (p = null, k = 1) => { if (!p) { aim.t.copy(WHOLE); aim.k = 1; return; } aim.t.copy(p).add(V(0, 0, upright() ? 1.4 : 0)); aim.k = k; };
function look() { const up = upright(); const a = yaw + Math.sin(time * 0.12) * 0.01; const e = 0.86; const D = up ? 92 : 58; const t = view.t.clone().add((up ? V(0, 0, 0) : V(-4.6, 0, 2.6)).multiplyScalar(1 / view.k));
  camera.position.set(t.x + Math.sin(a) * Math.cos(e) * D, t.y + Math.sin(e) * D, t.z + Math.cos(a) * Math.cos(e) * D); camera.lookAt(t); camera.zoom = view.k; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }
function spot(p) { const v = p.clone().project(camera); return [(v.x * 0.5 + 0.5) * W, (0.5 - v.y * 0.5) * H]; }
// ---- words, and things to press --------------------------------------------------------------------------------------------------------------------------
const line = $('say'); let hush = 0; function say(text, s = 0) { line.textContent = text; line.classList.add('on'); hush = s; } const quiet = () => { line.classList.remove('on'); hush = 0; };
let goal = null; let patience = 0; let wait = 0.5;
function* press(at, w = 1.0) { goal = at; patience = 0; wait = w; yield () => !goal; sound.pop(); }
function* tween(D, f) { let t = 0; let was = time; while (t < 1) { t = Math.min(1, t + (time - was) / D); was = time; f(t); yield 0.001; } }
const love = (p, n = 5) => { for (let i = 0; i < n; i++) specks.add(HEART, p.x + R(-0.2, 0.2), p.y + R(0.1, 0.3), p.z + R(-0.15, 0.15), { vx: R(-0.12, 0.12), vy: R(0.3, 0.55), life: R(1.4, 2.2), size: 0.2 }); };
const spark = (p, n = 10, v = 0.7) => { for (let i = 0; i < n; i++) { const a = R(0, 6.28); specks.add(SPARK, p.x, p.y, p.z, { vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 + 0.5, vz: R(-0.3, 0.3), pull: 0.9, life: R(0.7, 1.3), size: R(0.08, 0.14), col: [1.7, 0.9, 0.35] }); } };
// ---- the dragon: flies from place to place with her lantern, gives fire, and at last curls up on the bridge ------------------------------------------------------
let napping = 0; let flying = 0; let lit = 0;
const LAMP = () => fire.localToWorld(V(0, 0.28, 0.26)); const face = (p) => { fire.rotation.y = Math.atan2(p.x - fire.position.x, p.z - fire.position.z); };
/** Turned so that she looks at p, but halfway round to the camera, so that she is seen from the side and not from behind. */
const half = (p) => { face(p); let a = fire.rotation.y; while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; fire.rotation.y = a * 0.55; };
function* fly(b) { const a = fire.position.clone(); const d = Math.hypot(b.x - a.x, b.z - a.z); const up = 0.8 + d * 0.12 + Math.max(0, b.y - a.y) * 0.4; face(b); flying = 1; sound.flap();
  yield* tween(0.7 + d * 0.11, (t) => { const s = soft(t); fire.position.lerpVectors(a, b, s); fire.position.y += Math.sin(s * Math.PI) * up; }); flying = 0; sound.hop(); }
/** A spark of fire flying in an arc from a to b, leaving a little trail behind. */
function* ember(a, b, D = 0.6) { const up = 0.5 + a.distanceTo(b) * 0.12; sound.fly(); let trail = 0;
  yield* tween(D, (t) => { EMBER.lerpVectors(a, b, t); EMBER.y += Math.sin(t * Math.PI) * up; emberK = 0.7; if ((trail -= 1) < 0) { trail = 1; specks.add(SPARK, EMBER.x, EMBER.y, EMBER.z, { vy: 0.1, life: 0.45, size: R(0.06, 0.1), col: [1.8, 0.9, 0.3] }); } }); emberK = 0; EMBER.set(0, -99, 0); }
/** House i gets its fire: the windows light, a puff of sparks, and a note that is one higher each time. */
function light(i) { on[i + 1] = 1; if (tale) sky.night = Math.min(0.85, sky.night + 0.03); sound.light(lit++); spark(T.walls[i], 7, 0.5); specks.add(NOTE, T.walls[i].x, T.walls[i].y + 0.9, T.walls[i].z, { vx: R(-0.1, 0.1), vy: 0.4, life: 1.6, size: 0.26 }); }
/** The fire goes on from house to house by itself. */
function* pass(from, list) { let a = from; for (const j of list) { yield* ember(T.walls[a], T.walls[j], 0.55); light(j); a = j; yield 0.12; } }
function* call(i, words) { see(T.walls[i], 1.7); const f = T.fronts[i]; yield* fly(f); half(T.walls[i]); sound.knock(); say(words); yield* press(() => T.walls[i]); yield* ember(LAMP(), T.walls[i], 0.45); light(i); love(T.walls[i], 4); }
// the spot on the island beside the fire bowl, clear of the lava
const ISLE = (() => { for (let r = 0.45; r < 1.4; r += 0.1) for (let a = 0; a < 6.28; a += 0.4) { const x = BOWL.x + Math.sin(a + 0.6) * r; const z = BOWL.z + Math.cos(a + 0.6) * r; const w = toRiver(x, z); if (w.d > w.w * 0.5 + 0.4 && Math.abs(h(x, z) - (BOWL.y - 0.86)) < 0.2) return V(x, h(x, z), z); } return V(BOWL.x, BOWL.y - 0.86, BOWL.z + 0.5); })();
const FIRESIDE = V(SQUARE.x + 0.6, h(SQUARE.x, SQUARE.z), SQUARE.z - 0.05); const CAMPFIRE = V(SQUARE.x, h(SQUARE.x, SQUARE.z) + 0.3, SQUARE.z);
const LAVA = (() => { const a = RIVER[13]; const b = RIVER[14]; return V((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); })();
// ---- the story, told a piece at a time ---------------------------------------------------------------------------------------------------------------------
let over = false; let nights = 0; let tale = null; let rest = null; const sky = { dusk: 0.3, night: 0, fast: 0 };
function first() { U.uDusk.value = sky.dusk = 0.3; U.uNight.value = sky.night = 0; for (let i = 1; i < 24; i++) on[i] = 0; fireK = bowlK = lanternK = 0; lit = 0; fire.position.copy(SEAT); fire.rotation.set(0, 0.35, 0); napping = 0; sound.dark(0); sound.fire(0); see(); }
/** Which houses get fire from which: the first two the dragon brings herself, and the rest of the town lights up when the clock strikes. */
const LEFT = [13, 7, 6]; const RIGHT = [14, 5, 3]; const LAST = [2, 1, 15, 16, 4, 12, 10, 11];
function* tell() {
  over = false; const again = nights++ > 0; const skip = again ? 0 : +(q.get('act') || 0); $('title').classList.add('gone'); goal = null;
  if (again) { sound.song(0); yield* tween(0.9, (t) => { film.fade.value = 1 - soft(t); }); first(); yield 0.2; yield* tween(1, (t) => { film.fade.value = soft(t); }); }
  if (skip < 2) {
    yield 0.5; say('火山脚下，有一个小镇。'); sound.song(1); yield 3.4; see(SEAT, 1.9); say('小火龙住在石桥边。'); sound.chirp(); yield 3.0;
    say('太阳要下山了，可是家家的火都熄了。'); sky.dusk = 0.8; sky.night = 0.5; yield 3.4; sound.dark(0.3); yield 0.6;
    say('小火龙提着灯笼，去岩浆河借一点火。'); half(LAVA); yield 2.6; say('点点岩浆。'); yield* press(() => LAVA);
    yield* tween(0.5, (t) => { fire.rotation.x = Math.sin(t * Math.PI) * 0.45; }); on[LANTERN] = 1; lanternK = 1.2; sound.catch_(); spark(LAMP(), 12, 0.6); say('借到啦！'); sound.chirp(); yield 1.8;
  } else { U.uDusk.value = sky.dusk = 0.8; U.uNight.value = sky.night = 0.5; on[LANTERN] = 1; lanternK = 1.2; sound.dark(0.3); }
  if (skip < 3) {
    yield* call(9, '点点房子，把火送过去。'); sound.song(2); say('「谢谢你，小火龙！」'); yield 1.6; say('火从这家，传到那家。'); yield* pass(9, LEFT); yield 1.0;
  } else for (const i of [9, ...LEFT]) light(i);
  if (skip < 4) {
    yield* call(8, '这边也等着呢。'); say('又亮了一家！'); yield* pass(8, RIGHT); yield 1.0;
  } else for (const i of [8, ...RIGHT]) light(i);
  if (skip < 5) {
    see(CAMPFIRE, 1.8); yield* fly(FIRESIDE); half(CAMPFIRE); say('广场的篝火，也要点起来。'); yield* press(() => CAMPFIRE); yield* ember(LAMP(), CAMPFIRE, 0.4);
    on[FIRE] = 1; sound.blaze(); sound.fire(1); spark(CAMPFIRE, 18, 0.9); yield* tween(0.8, (t) => { fireK = 1.4 * soft(t); }); say('呼——篝火烧旺了。'); yield 1.6; on[LAMPS] = 1; sound.lamps(); say('路灯也跟着亮了。'); yield 2.2;
  } else { on[FIRE] = on[LAMPS] = 1; fireK = 1.4; sound.fire(1); }
  if (skip < 6) {
    see(T.clock, 1.6); say('最后，去山坡上的钟楼。'); yield* fly(T.fronts[0]); half(T.walls[0]); say('点点钟楼。'); yield* press(() => T.clock); yield* ember(LAMP(), T.clock, 0.7); light(0); sound.bell(); sound.song(3);
    for (let i = 0; i < 3; i++) specks.add(NOTE, T.clock.x + R(-0.3, 0.3), T.clock.y + 0.6, T.clock.z, { vx: R(-0.2, 0.2), vy: 0.5, life: 2, size: 0.32 }); say('当——当——'); yield 1.4;
    see(null, 1); say('钟声一响，整个小镇都亮起来了！'); sky.dusk = 1; sky.night = 1; sky.fast = 1; yield 0.6; sound.dark(1);
    for (const i of LAST) { if (!on[i + 1]) light(i); yield 0.32; } yield 1.6; sky.fast = 0;
  } else { U.uDusk.value = sky.dusk = 1; U.uNight.value = sky.night = 1; sound.dark(1); sound.song(3); for (let i = 0; i < HOUSES.length; i++) on[i + 1] = 1; }
  if (skip < 7) {
    see(BOWL, 1.8); say('灯笼里还剩一点点火。'); yield* fly(ISLE); half(BOWL); yield 0.6; say('借来的火，还一点给火山吧。'); yield* press(() => V(BOWL.x, BOWL.y, BOWL.z));
    yield* ember(LAMP(), V(BOWL.x, BOWL.y, BOWL.z), 0.45); on[BOWLG] = 1; sound.catch_(); spark(V(BOWL.x, BOWL.y, BOWL.z), 14, 0.7); yield* tween(0.8, (t) => { bowlK = 0.9 * soft(t); }); burst = 2.5; sound.rumble(); say('「谢谢你，火山。」'); yield 3.0;
  } else { on[BOWLG] = 1; bowlK = 0.9; fire.position.copy(ISLE); }
  see(SEAT, 2.0); yield* fly(SEAT); fire.rotation.y = 0.35; say('小火龙也累了。'); yield 1.8; sound.yawn(); yield* tween(2.2, (t) => { napping = soft(t); }); yield 0.6;
  see(null, 1); say('晚安，火山小镇。'); yield 4.6; over = true; quiet(); yield 0.4; $('again').hidden = false;
}
let burst = 0;
const begin = () => { tale = tell(); rest = null; };
function run(dt) { if (!tale) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tale.next(); if (r.done) tale = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); begin(); });
const mark = $('ring'); let zed = 2; first();
// shown as a still picture, the town is as it was first drawn: an evening with some windows lit
if (q.has('still') && !auto) { const LIT = (q.get('lit') || '1,2,4,5,6,8,9').split(',').map(Number); for (let i = 1; i < 24; i++) on[i] = LIT.includes(i) || i >= LAMPS ? 1 : 0; fireK = 1.4; bowlK = 0.9; lanternK = 1.2; U.uDusk.value = Number(q.get('dusk') ?? 0.3); }
// ---- smoke from the chimneys of the houses that are lit, sparks off the lava and the fires, steam off the springs ------------------------------------------------
let puff = 0; let spit = 0; let steam = 0; let crackle = 0;
function step(dt) {
  time += dt; patience += dt; if (hush > 0 && (hush -= dt) <= 0) quiet(); run(dt); if (auto) { if (!tale && !over && time > 2) begin(); if (goal && patience > 1.4) goal = null; }
  yaw += (to - yaw) * Math.min(1, dt * 3); if (!hold) to *= Math.exp(-dt * 0.5); const c = Math.min(1, dt * 1.3); view.t.lerp(aim.t, c); view.k += (aim.k - view.k) * c;
  if (tale || over) { const e = Math.min(1, dt * (sky.fast ? 1.1 : 0.6)); U.uDusk.value += (sky.dusk - U.uDusk.value) * e; U.uNight.value += (sky.night - U.uNight.value) * e; }
  LP[10].copy(LAMP()); LK[10] = lanternK * (1 + Math.sin(time * 9) * 0.05); LK[8] = fireK * (1 + Math.sin(time * 7.3) * 0.06 + Math.sin(time * 13) * 0.04); LK[9] = bowlK * (1 + Math.sin(time * 6.1) * 0.05); LP[11].copy(EMBER); LK[11] = emberK;
  if ((puff -= dt) < 0) { puff = 0.35; HOUSES.forEach((o, i) => { if (!on[o.g] || Math.random() > 0.5) return; const p = T.chimneys[i]; specks.add(PUFF, p.x + R(-0.03, 0.03), p.y, p.z, { vx: 0.12, vy: 0.32, vz: -0.04, life: R(2.5, 3.5), size: R(0.1, 0.14), grow: 0.16, alpha: 0.22, col: [0.42, 0.38, 0.40] }); }); }
  burst = Math.max(0, burst - dt); if ((spit -= dt) < 0) { spit = burst > 0 ? 0.015 : 0.06; const s = RIVER[Math.floor(Math.random() * (RIVER.length - 3)) + 1]; specks.add(SPARK, s.x + R(-0.4, 0.4), s.y + 0.1, s.z + R(-0.4, 0.4), { vx: R(-0.08, 0.08), vy: R(0.3, 0.7) * (burst > 0 ? 2 : 1), vz: R(-0.08, 0.08), life: R(1.0, 2.2), size: R(0.04, 0.07) * (burst > 0 ? 1.6 : 1), col: [1.6, 0.6, 0.15] }); }
  if ((crackle -= dt) < 0) { crackle = 0.12; for (const [k, p] of [[fireK, CAMPFIRE], [bowlK, V(BOWL.x, BOWL.y, BOWL.z)]]) if (k > 0.3 && Math.random() < 0.7) specks.add(SPARK, p.x + R(-0.08, 0.08), p.y + 0.1, p.z + R(-0.08, 0.08), { vx: R(-0.06, 0.06), vy: R(0.4, 0.8), life: R(0.6, 1.2), size: R(0.04, 0.06), col: [1.7, 0.75, 0.2] }); }
  if ((steam -= dt) < 0) { steam = 0.5; for (const [x, z, r] of SPRINGS) specks.add(PUFF, x + R(-r, r) * 0.6, h(x, z) + 0.1, z + R(-r, r) * 0.6, { vx: 0.03, vy: 0.22, life: R(2.5, 3.5), size: R(0.1, 0.15), grow: 0.14, alpha: 0.2, col: [0.86, 0.86, 0.88] }); }
  // the dragon hops a little as she stands, beats her wings as she flies, and asleep lies down low and breathes
  const body = fire.children[0]; body.position.y = flying ? Math.sin(time * 18) * 0.03 : Math.abs(Math.sin(time * 2.2)) * 0.01 * (1 - napping); body.rotation.x = flying ? 0.25 : 0;
  fire.scale.set(1.7 * (1 + 0.15 * napping), 1.7 * (1 - 0.4 * napping + Math.sin(time * 1.6) * 0.012 * napping), 1.7 * (1 + 0.1 * napping));
  if (napping > 0.6 && (zed -= dt) < 0) { zed = 2.4; const p = fire.position.clone().add(V(0.15, 0.7, 0)); specks.add(ZED, p.x, p.y, p.z, { vx: 0.08, vy: 0.2, life: 3, size: 0.2, grow: 0.12 }); }
  specks.step(dt); const g = goal && patience > wait ? goal() : null; mark.classList.toggle('on', !!g); if (g) { look(); const [x, y] = spot(g); mark.style.transform = `translate(${x}px,${y}px)`; }
}
function draw() {
  U.uTime.value = time; look(); scene.updateMatrixWorld(); specks.uPx.value = film.low.height / 2 / Math.tan(camera.fov / 2 * Math.PI / 180) * view.k;
  if (!shaded) { shaded = true; U.uSh.value = null; U.uPass.value = 1; specks.mesh.visible = fire.visible = false; renderer.setRenderTarget(SH); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(scene, shCam); U.uPass.value = 0; U.uSh.value = SH.depthTexture; specks.mesh.visible = fire.visible = true; }
  film.band.set(...(upright() ? [0.07, 0.95] : [0.06, 0.96])); renderer.setClearColor(0x1c1824, 1); film.draw(scene, camera); sound.tick();
}
// ---- a finger -----------------------------------------------------------------------------------------------------------------------------------------------
function tap(x, y) {
  if (!tale && !over) { begin(); return; } const far = (p) => { const [a, b] = spot(p); return Math.hypot(x - a, y - b); }; const near = Math.max(64, Math.min(W, H) * 0.18);
  if (goal && far(goal()) < near) { goal = null; return; }
  if (far(fire.position.clone().add(V(0, 0.6, 0))) < 50) { if (napping > 0.5) sound.yawn(); else sound.chirp(); love(fire.position.clone().add(V(0, 0.8, 0)), 2); return; }
  for (let i = 0; i < HOUSES.length; i++) if (on[i + 1] && far(T.walls[i]) < 30) { sound.light(i); spark(T.walls[i], 5, 0.4); return; }
  if (RIVER.some((p) => far(V(p.x, p.y, p.z)) < 40)) { sound.blub(); return; } sound.whoosh();
}
canvas.addEventListener('pointerdown', (e) => { if (hold) return; sound.wake(); hold = { id: e.pointerId, x: e.clientX, far: 0 }; });
canvas.addEventListener('pointermove', (e) => { if (!hold || e.pointerId !== hold.id) return; const d = e.clientX - hold.x; hold.far += Math.abs(d); hold.x = e.clientX; to = Math.max(-0.35, Math.min(0.35, to + d * 0.002)); });
for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, (e) => { if (!hold || e.pointerId !== hold.id) return; const was = hold; hold = null; if (k === 'pointerup' && was.far < 12) tap(e.clientX, e.clientY); });
const button = $('note'); let offNow = false; function toggle() { offNow = !offNow; sound.wake(); sound.mute(offNow); button.classList.toggle('off', offNow); button.setAttribute('aria-pressed', String(!offNow)); } button.addEventListener('click', toggle);
addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) toggle(); if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') to = Math.max(-0.35, Math.min(0.35, to + (e.code === 'ArrowLeft' ? -0.08 : 0.08))); if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && document.activeElement?.tagName !== 'BUTTON') { sound.wake(); if (!tale && !over) begin(); else goal = null; } });
// a slow machine is given bigger dots, so fewer of them
let t0 = 0; let slow = 0; let n60 = 0; function tick(t) { requestAnimationFrame(tick); const gap = t0 ? (t - t0) / 1000 : 0.016; t0 = t; if (gap < 1) { slow += gap; if (++n60 === 60) { if (slow / 60 > 0.030 && pix < 3) { pix += 0.5; size(); } slow = n60 = 0; } } step(Math.min(0.05, gap)); draw(); }
for (let i = 0; i < 90; i++) step(1 / 30); look(); await document.fonts.load('24px Book', '火').catch(() => {}); requestAnimationFrame(tick);
window.__WALK__ = { step, draw, renderer, info: renderer.info, begin, sound, view, U, spot: (...a) => { look(); return spot(Array.isArray(a[0]) ? V(...a[0]) : V(...a)); }, get goal() { const g = goal && patience > wait ? goal() : null; return g ? [g.x, g.y, g.z] : null; }, get over() { return over; }, get said() { return line.classList.contains('on') ? line.textContent : ''; } };
