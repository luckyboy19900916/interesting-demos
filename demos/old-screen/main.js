// 《旧电脑里的小芽》 - an old computer left in the long grass, gone yellow and grown over with moss. A girl comes with her watering can, and on its screen a sprout is waiting in a pot. Each time she waters the real ground round the machine, flowers come up and the sprout on the screen grows, until a sun rises on the screen, both of them flower, and a butterfly flies out of it. After a scene shown on X; the code and the drawing are our own.
import * as THREE from 'three';
import { U, V, R } from './kit.js';
import { ground, leaves, grass, moss, DOTS, h } from './patch.js';
import { machine, girl, screen, clump, mossFlowers, butterfly, PC } from './things.js';
import { dots } from './post.js';
import { bits, SPARK, HEART, NOTE, LEAF } from './fx.js';
import * as sound from './sound.js';

const q = new URLSearchParams(location.search); const $ = (id) => document.getElementById(id); const canvas = $('c'); const PIX = Number(q.get('pix') || 1.5); const auto = q.has('auto');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('still') }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
const scene = new THREE.Scene(); U.uDusk.value = 0; U.uL.value.set(-0.55, 0.72, 0.42).normalize(); for (let i = 0; i < 16; i++) U.uOn.value[i] = 1; const soft = (t) => t * t * (3 - 2 * t);
// ---- the patch, the machine and the girl -------------------------------------------------------------------------------------------------------------------
const scr = screen(); const pc = machine(scr); const GIRL = V(0.5, 0, 0.3); GIRL.y = h(GIRL.x, GIRL.z);
const kid = girl(); kid.position.copy(GIRL); kid.rotation.y = -0.75; kid.scale.setScalar(1.45); scene.add(ground(), pc.group, kid);
const near = (x, z, px, pz, r) => Math.hypot(x - px, z - pz) < r;
scene.add(leaves((x, y, z) => near(x, z, PC.x, PC.z, 0.7) || near(x, z, GIRL.x, GIRL.z, 0.45)));
scene.add(grass((x, z) => near(x, z, PC.x, PC.z, 0.58) || near(x, z, GIRL.x, GIRL.z, 0.38) || (z > GIRL.z && Math.abs(x - GIRL.x - (z - GIRL.z) * 0.5) < 0.22)));
scene.add(moss(pc.moss)); const specks = bits(220); scene.add(specks.mesh);
// her shadow goes where she goes; the patch's own shadows are drawn once
const blob = new THREE.Mesh(new THREE.CircleGeometry(0.2, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false })); blob.scale.set(1.2, 1, 0.8); scene.add(blob);
// ---- what grows: two clumps of flowers on the ground, flowers in the moss on the machine, and the butterfly ------------------------------------------------------------
const SPOTS = [V(-0.2, 0, 0.62), V(1.05, 0, 1.05)]; for (const s of SPOTS) s.y = h(s.x, s.z); const STAND = [V(0.2, 0, 0.74), V(0.68, 0, 0.84), V(0.22, 0, -0.42)]; for (const s of STAND) s.y = h(s.x, s.z);
const beds = [clump(5, 0xff8aa8, 0xffd860, 0.3), clump(5, 0xfff2e4, 0xffc040, 1.7)]; beds.forEach((b, i) => { b.position.copy(SPOTS[i]); scene.add(b); });
const mf = mossFlowers(pc.top); scene.add(mf); const fly = butterfly(); fly.visible = false; fly.scale.setScalar(2.8); scene.add(fly);

const film = dots(renderer); const camera = new THREE.PerspectiveCamera(18, 1, 2, 200); let W = 1; let H = 1; const upright = () => W < H;
function size() { W = innerWidth; H = innerHeight; const dpr = Math.min(devicePixelRatio || 1, 3); renderer.setPixelRatio(1); renderer.setSize(Math.round(W * dpr), Math.round(H * dpr), false); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; film.resize(Math.round(W / pix), Math.round(H / pix)); camera.aspect = W / H; camera.updateProjectionMatrix(); }
let pix = PIX; addEventListener('resize', size); size();
const SH = new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: new THREE.DepthTexture(2048, 2048, THREE.FloatType) }); SH.depthTexture.minFilter = SH.depthTexture.magFilter = THREE.NearestFilter;
const shCam = new THREE.OrthographicCamera(-4.5, 4.5, 4.5, -4.5, 1, 40); shCam.position.copy(U.uL.value).multiplyScalar(18); shCam.lookAt(0, 0, 0); shCam.updateMatrixWorld(); U.uShM.value.multiplyMatrices(shCam.projectionMatrix, shCam.matrixWorldInverse); DOTS.uShPx.value = 2048 / 9;
// ---- the camera: high, looking down on the patch as if it were a little island in the dark; it moves in on what the story is about ---------------------------------------
let shaded = false; let time = 0; let yaw = 0; let to = 0; let hold = null; const WHOLE = V(0, 0.5, -0.1); const view = { t: WHOLE.clone(), k: 1 }; const aim = { t: WHOLE.clone(), k: 1 };
const see = (p = null, k = 1) => { if (!p) { aim.t.copy(WHOLE); aim.k = 1; return; } aim.t.copy(p); if (!upright()) aim.t.add(V(0, 0.3, -0.35)); aim.k = k; };
/** Lying on its side the screen is already close, so it moves in less. */
let zoom = 1; function look() { const up = upright(); zoom = up ? view.k : 1 + (view.k - 1) * 0.55; const a = yaw + Math.sin(time * 0.13) * 0.012; const e = 0.72; const D = up ? 39.5 : 18.5; const t = view.t.clone().add((up ? V(0, -1.0, 0) : V(-2.2, 0, 0)).multiplyScalar(1 / zoom));
  camera.position.set(t.x + Math.sin(a) * Math.cos(e) * D, t.y + Math.sin(e) * D, t.z + Math.cos(a) * Math.cos(e) * D); camera.lookAt(t); camera.zoom = zoom; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }
function spot(p) { const v = p.clone().project(camera); return [(v.x * 0.5 + 0.5) * W, (0.5 - v.y * 0.5) * H]; }
// ---- words, and things to press --------------------------------------------------------------------------------------------------------------------------
const line = $('say'); let hush = 0; function say(text, s = 0) { line.textContent = text; line.classList.add('on'); hush = s; } const quiet = () => { line.classList.remove('on'); hush = 0; };
let goal = null; let patience = 0; let wait = 0.5;
function* press(at, w = 1.0) { goal = at; patience = 0; wait = w; yield () => !goal; sound.pop(); }
function* tween(D, f) { let t = 0; let was = time; while (t < 1) { t = Math.min(1, t + (time - was) / D); was = time; f(t); yield 0.001; } }
const love = (p, n = 4) => { for (let i = 0; i < n; i++) specks.add(HEART, p.x + R(-0.12, 0.12), p.y + R(0.05, 0.15), p.z + R(-0.1, 0.1), { vx: R(-0.08, 0.08), vy: R(0.2, 0.35), life: R(1.4, 2.0), size: 0.11 }); };
const petals = (p, n = 10, col = [1.5, 0.75, 0.85]) => { for (let i = 0; i < n; i++) { const a = R(0, 6.28); specks.add(LEAF, p.x, p.y + 0.3, p.z, { vx: Math.cos(a) * 0.35, vy: R(0.3, 0.6), vz: Math.sin(a) * 0.35, pull: 0.5, drag: 1.2, life: R(1.4, 2.2), size: 0.07, col }); } };
const bounce = (t) => { const s = Math.min(1, t * 1.25); return 1 - Math.pow(1 - s, 3) + Math.sin(s * Math.PI) * 0.18; };
// ---- the girl: walks from place to place, tips her can, and is happy ----------------------------------------------------------------------------------------------
let walking = 0; const tip = kid.userData.tip; const face = (p) => { kid.rotation.y = Math.atan2(p.x - kid.position.x, p.z - kid.position.z); };
function* walk(b) { const a = kid.position.clone(); const d = Math.hypot(b.x - a.x, b.z - a.z); if (d < 0.02) return; face(b); walking = 1; let foot = 0;
  yield* tween(0.35 + d * 0.9, (t) => { kid.position.lerpVectors(a, b, soft(t)); if ((foot += 1) % 9 === 0) sound.step(); }); walking = 0; }
/** A clump comes up out of the ground with its flowers still closed, small and bright. */
function* sprout(b) { for (const m of b.userData.heads) m.visible = true; yield* tween(1.0, (t) => { const k = bounce(t); b.scale.setScalar(Math.max(0.001, 1.6 * k)); for (const m of b.userData.heads) m.scale.setScalar(Math.max(0.001, 0.5 * k)); }); }
/** Water from the spout in arcs to p, for D seconds. */
function* pour(p, D = 1.5) { sound.pour(D); let drip = 0; yield* tween(0.3, (t) => { tip.rotation.x = soft(t) * 0.85; });
  yield* tween(D, () => { if ((drip -= 1) < 0) { drip = 1; const s = kid.userData.spout(); const tf = 0.5; const T = p.clone().add(V(R(-0.12, 0.12), 0, R(-0.1, 0.1))); specks.add(SPARK, s.x, s.y, s.z, { vx: (T.x - s.x) / tf, vy: (T.y - s.y) / tf + 1.5 * tf, vz: (T.z - s.z) / tf, pull: 3, life: tf, size: R(0.07, 0.1), col: [0.6, 0.9, 1.6] }); } });
  yield* tween(0.3, (t) => { tip.rotation.x = (1 - soft(t)) * 0.85; }); }
// ---- the screen ----------------------------------------------------------------------------------------------------------------------------------------------
const ss = { grow: 0.15, droop: 1, bloom: 0, rain: 0, sun: 0, heart: 0, fly: 1, boot: 0, t: 0 }; let shown = -1; let heartFor = 0;
const SCREEN = pc.screenAt(); const OUT = SCREEN.clone().add(V(Math.sin(PC.ry), 0, Math.cos(PC.ry)).multiplyScalar(0.12));
function* growTo(v) { const a = ss.grow; yield* tween(1.2, (t) => { ss.grow = a + (v - a) * soft(t); }); }
// ---- the butterfly: sits on the screen until it flies out, then goes round the patch until it is called to the girl ---------------------------------------------------------
let free = 0; let homed = 0; let flyT = 0; const LOOP = (t) => V(Math.cos(t * 0.9) * 1.0 + 0.1, 1.35 + Math.sin(t * 1.8) * 0.18, Math.sin(t * 0.9) * 0.55 + 0.25); const HEAD = () => kid.localToWorld(V(0.03, 1.08, 0.02));
// ---- the story, told a piece at a time ---------------------------------------------------------------------------------------------------------------------
let over = false; let nights = 0; let tale = null; let rest = null; const sky = { dusk: 0 };
function first() { Object.assign(ss, { grow: 0.15, droop: 1, bloom: 0, rain: 0, sun: 0, heart: 0, fly: 1, boot: 0 }); shown = -1; for (const b of beds) { b.scale.setScalar(0.001); for (const m of b.userData.heads) { m.visible = false; m.scale.setScalar(0.001); } } mf.visible = false; mf.scale.y = 0.001;
  fly.visible = false; free = homed = 0; kid.position.copy(GIRL); kid.rotation.y = -0.75; tip.rotation.x = 0; U.uDusk.value = sky.dusk = 0; sound.hum(0); see(); }
function* tell() {
  over = false; const again = nights++ > 0; const skip = again ? 0 : +(q.get('act') || 0); $('title').classList.add('gone'); goal = null;
  if (again) { sound.song(0); yield* tween(0.9, (t) => { film.fade.value = 1 - soft(t); }); first(); yield 0.2; yield* tween(1, (t) => { film.fade.value = soft(t); }); }
  if (skip < 2) {
    yield 0.5; say('草丛里，躺着一台旧电脑。'); sound.song(1); yield 3.4; see(kid.position.clone().add(V(0, 0.7, 0)), 1.9); say('小雨提着小水壶，来给花草浇水。'); sound.giggle(); yield 3.2;
    see(SCREEN, 2.3); face(SCREEN); say('咦，电脑的屏幕闪了一下。'); for (let i = 0; i < 3; i++) { ss.boot = 0.3; yield 0.12; ss.boot = 0; yield 0.25; } yield 0.6;
    say('点点屏幕。'); yield* press(() => SCREEN); sound.boot(); sound.hum(1); yield* tween(0.7, (t) => { ss.boot = t; }); say('屏幕里，有一盆小小的芽。'); yield 2.8; say('它看起来渴了。'); yield 2.4;
  } else { ss.boot = 1; sound.hum(1); }
  if (skip < 3) {
    see(SPOTS[0].clone().add(V(0.2, 0.4, 0)), 2.0); say('点点空地，浇浇水。'); yield* press(() => SPOTS[0].clone().add(V(0, 0.08, 0))); yield* walk(STAND[0]); face(SPOTS[0]); ss.rain = 1; yield* pour(SPOTS[0]); ss.rain = 0;
    sound.grow(0); yield* sprout(beds[0]); ss.droop = 0; sound.sprout(); yield* growTo(0.42); say('地上长出了小花，屏幕里的小芽也长高了！'); sound.song(2); yield 2.8;
  } else { beds[0].scale.setScalar(1.6); for (const m of beds[0].userData.heads) { m.visible = true; m.scale.setScalar(0.5); } ss.droop = 0; ss.grow = 0.42; kid.position.copy(STAND[0]); }
  if (skip < 4) {
    see(SPOTS[1].clone().add(V(-0.2, 0.4, 0)), 2.0); say('再浇一浇这边。'); yield* press(() => SPOTS[1].clone().add(V(0, 0.08, 0))); yield* walk(STAND[1]); face(SPOTS[1]); ss.rain = 1; yield* pour(SPOTS[1]); ss.rain = 0;
    sound.grow(1); yield* sprout(beds[1]); sound.sprout(); yield* growTo(0.72); say('小芽又长出一片叶子。'); yield 2.4;
  } else { beds[1].scale.setScalar(1.6); for (const m of beds[1].userData.heads) { m.visible = true; m.scale.setScalar(0.5); } ss.grow = 0.72; kid.position.copy(STAND[1]); }
  if (skip < 5) {
    see(pc.top.clone().add(V(0.3, -0.3, 0)), 1.9); say('电脑顶上的青苔，也想喝水。'); yield* press(() => pc.top.clone()); yield* walk(STAND[2]); face(pc.top); ss.rain = 1; yield* pour(pc.top, 1.6); ss.rain = 0;
    sound.grow(2); mf.visible = true; yield* tween(1.0, (t) => { mf.scale.y = Math.max(0.001, bounce(t)); }); sound.sprout(); yield* growTo(1); say('小芽长得高高的。'); yield 2.4; face(SCREEN); say('可是，它还没有开花。'); yield 2.6;
  } else { mf.visible = true; mf.scale.y = 1; ss.grow = 1; kid.position.copy(STAND[2]); face(SCREEN); }
  if (skip < 6) {
    see(pc.button.clone().add(V(0, 0.15, 0)), 2.3); say('按一按电脑上的绿按钮。'); yield* press(() => pc.button.clone()); sound.click(); yield 0.3; sound.sunrise(); yield* tween(1.6, (t) => { ss.sun = soft(t); }); say('屏幕里，太阳出来了！'); sky.dusk = 0.25; yield 1.4;
    sound.bloom(); yield* tween(0.8, (t) => { ss.bloom = t; }); see(V(0.2, 0.7, 0.3), 1.35); say('小芽开花了，外面的花也开了！'); sound.song(3);
    for (const b of beds) { for (const m of b.userData.heads) m.visible = true; petals(b.position, 8, b === beds[0] ? [1.6, 0.8, 0.9] : [1.5, 1.45, 1.3]); }
    yield* tween(1.0, (t) => { for (const b of beds) b.userData.heads.forEach((m, i) => { m.scale.setScalar(0.5 + 0.5 * bounce(Math.max(0, Math.min(1, t * 1.6 - i * 0.12)))); }); }); yield 2.2;
  } else { ss.sun = 1; ss.bloom = 1; sky.dusk = 0.25; sound.song(3); for (const b of beds) for (const m of b.userData.heads) { m.visible = true; m.scale.setScalar(1); } }
  if (skip < 7) {
    see(SCREEN, 2.0); ss.fly = 0; yield 1.2; say('咦，屏幕里飞出一只小蝴蝶！'); sound.flutter(); yield* tween(1.0, (t) => { ss.fly = t; }); ss.fly = 1; fly.visible = true; fly.position.copy(OUT); free = 1; flyT = 0; see(V(0.1, 1.1, 0.25), 1.6); yield 3.0;
    say('点点小蝴蝶。'); yield* press(() => fly.position.clone(), 0.6); free = 0; sound.chime(); const a = fly.position.clone(); yield* tween(1.4, (t) => { fly.position.lerpVectors(a, HEAD(), soft(t)); fly.position.y += Math.sin(t * Math.PI) * 0.3; }); homed = 1; sound.giggle(); love(HEAD()); see(HEAD(), 2.0); say('它落在了小雨的头上。'); yield 2.6;
  } else { fly.visible = true; homed = 1; }
  see(null, 1); sky.dusk = 0.5; say('小雨和小芽，成了好朋友。'); yield 3.4; say('明天，再来浇水吧。'); yield 4.0; over = true; quiet(); yield 0.4; $('again').hidden = false;
}
const begin = () => { tale = tell(); rest = null; };
function run(dt) { if (!tale) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tale.next(); if (r.done) tale = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); begin(); });
const mark = $('ring'); first();
// shown as a still picture, the patch is as it was first drawn: the screen on, the sprout small
if (q.has('still') && !auto) Object.assign(ss, { boot: 1, droop: 0, grow: Number(q.get('grow') ?? 0.25) });
function step(dt) {
  time += dt; patience += dt; if (hush > 0 && (hush -= dt) <= 0) quiet(); run(dt); if (auto) { if (!tale && !over && time > 2) begin(); if (goal && patience > 1.4) goal = null; }
  yaw += (to - yaw) * Math.min(1, dt * 3); if (!hold) to *= Math.exp(-dt * 0.5); const c = Math.min(1, dt * 1.3); view.t.lerp(aim.t, c); view.k += (aim.k - view.k) * c; U.uDusk.value += (sky.dusk - U.uDusk.value) * Math.min(1, dt * 0.5);
  kid.userData.body.position.y = walking ? Math.abs(Math.sin(time * 11)) * 0.02 : Math.sin(time * 1.6) * 0.004; blob.position.set(kid.position.x + 0.06, kid.position.y + 0.012, kid.position.z - 0.04);
  // the butterfly
  if (fly.visible) { const w = fly.userData.wings; const beat = Math.sin(time * (homed ? 6 : 22)) * (homed ? 0.5 : 0.9); w[0].rotation.z = -beat; w[1].rotation.z = beat;
    if (free) { flyT += dt; const k = Math.min(1, flyT / 1.6); const p = LOOP(flyT + 0.4); const n = LOOP(flyT + 0.45); if (k < 1) p.lerpVectors(OUT, p, soft(k)); fly.position.lerp(p, Math.min(1, dt * 6)); fly.rotation.y = Math.atan2(n.x - p.x, n.z - p.z); }
    if (homed) { fly.position.copy(HEAD()); fly.rotation.y = kid.rotation.y; } }
  heartFor = Math.max(0, heartFor - dt); ss.heart = heartFor > 0 ? 1 : 0;
  const frame = Math.floor(time * 8); if (frame !== shown) { shown = frame; ss.t = time; scr.draw(ss); }
  specks.step(dt); const g = goal && patience > wait ? goal() : null; mark.classList.toggle('on', !!g); if (g) { look(); const [x, y] = spot(g); mark.style.transform = `translate(${x}px,${y}px)`; }
}
function draw() {
  U.uTime.value = time; look(); scene.updateMatrixWorld(); const px = film.low.height / 2 / Math.tan(camera.fov / 2 * Math.PI / 180) * zoom; specks.uPx.value = px; DOTS.uPx.value = px;
  if (!shaded) { shaded = true; U.uSh.value = null; U.uPass.value = 1; specks.mesh.visible = kid.visible = blob.visible = false; renderer.setRenderTarget(SH); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(scene, shCam); U.uPass.value = 0; U.uSh.value = SH.depthTexture; specks.mesh.visible = kid.visible = blob.visible = true; }
  film.band.set(...(upright() ? [0.2, 0.8] : [0.1, 0.9])); renderer.setClearColor(0x27302a, 1); film.draw(scene, camera); sound.tick();
}
// ---- a finger -----------------------------------------------------------------------------------------------------------------------------------------------
function tap(x, y) {
  if (!tale && !over) { begin(); return; } const far = (p) => { const [a, b] = spot(p); return Math.hypot(x - a, y - b); }; const near_ = Math.max(64, Math.min(W, H) * 0.18);
  if (goal && far(goal()) < near_) { goal = null; return; }
  if (fly.visible && far(fly.position) < 40) { sound.chime(); return; }
  if (far(kid.position.clone().add(V(0, 0.8, 0))) < 45) { sound.giggle(); love(kid.position.clone().add(V(0, 1.6, 0)), 2); return; }
  if (ss.boot >= 1 && far(SCREEN) < 40) { sound.beep(); heartFor = 1.2; return; }
  for (const b of beds) if (b.scale.x > 0.5 && far(b.position.clone().add(V(0, 0.4, 0))) < 40) { sound.grow(Math.floor(Math.random() * 3)); petals(b.position, 5, b === beds[0] ? [1.6, 0.8, 0.9] : [1.5, 1.45, 1.3]); return; }
  sound.rustle();
}
canvas.addEventListener('pointerdown', (e) => { if (hold) return; sound.wake(); hold = { id: e.pointerId, x: e.clientX, far: 0 }; });
canvas.addEventListener('pointermove', (e) => { if (!hold || e.pointerId !== hold.id) return; const d = e.clientX - hold.x; hold.far += Math.abs(d); hold.x = e.clientX; to = Math.max(-0.5, Math.min(0.5, to + d * 0.003)); });
for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, (e) => { if (!hold || e.pointerId !== hold.id) return; const was = hold; hold = null; if (k === 'pointerup' && was.far < 12) tap(e.clientX, e.clientY); });
const button = $('note'); let offNow = false; function toggle() { offNow = !offNow; sound.wake(); sound.mute(offNow); button.classList.toggle('off', offNow); button.setAttribute('aria-pressed', String(!offNow)); } button.addEventListener('click', toggle);
addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) toggle(); if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') to = Math.max(-0.5, Math.min(0.5, to + (e.code === 'ArrowLeft' ? -0.1 : 0.1))); if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && document.activeElement?.tagName !== 'BUTTON') { sound.wake(); if (!tale && !over) begin(); else goal = null; } });
// a slow machine is given bigger dots, so fewer of them
let t0 = 0; let slow = 0; let n60 = 0; function tick(t) { requestAnimationFrame(tick); const gap = t0 ? (t - t0) / 1000 : 0.016; t0 = t; if (gap < 1) { slow += gap; if (++n60 === 60) { if (slow / 60 > 0.030 && pix < 3) { pix += 0.5; size(); } slow = n60 = 0; } } step(Math.min(0.05, gap)); draw(); }
for (let i = 0; i < 30; i++) step(1 / 30); look(); await document.fonts.load('24px Book', '芽').catch(() => {}); requestAnimationFrame(tick); void NOTE;
window.__WALK__ = { step, draw, renderer, info: renderer.info, begin, sound, view, U, spot: (...a) => { look(); return spot(Array.isArray(a[0]) ? V(...a[0]) : V(...a)); }, get goal() { const g = goal && patience > wait ? goal() : null; return g ? [g.x, g.y, g.z] : null; }, get over() { return over; }, get said() { return line.classList.contains('on') ? line.textContent : ''; } };
