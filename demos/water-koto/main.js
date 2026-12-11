// 《水琴》 - a pond at night that is also an instrument, and a moon that cannot sleep. After @KanaWorks_AI's Suikin on X; the code is our own.
import * as THREE from 'three';
import { U, R, rnd, MOON } from './paint.js';
import { garden, leaves, shore } from './garden.js';
import { water, ring, inPond, shoal, floating, fireflies, drops } from './pond.js';
import { lotuses } from './lotus.js';
import * as sound from './sound.js';

const params = new URLSearchParams(location.search); const auto = params.has('auto');
const el = document.getElementById('c'); const phone = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
const renderer = new THREE.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = true;
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(40, 1, 0.3, 400);
scene.add(garden());
const bugs = fireflies(phone ? 30 : 46); scene.add(bugs.mesh);
const flowers = lotuses(); scene.add(flowers.above);

// a branch hanging into the picture from close by
const near = new THREE.Group(); { const list = []; for (let k = 0; k < 9; k++) { const cx = -k * 0.23; const cy = 0.05 * k + R(-0.1, 0.1); for (let i = 0; i < 26; i++) { const a = rnd() * 6.283; const q = Math.sqrt(rnd()) * 0.42; list.push([[cx + Math.cos(a) * q, cy + R(-0.12, 0.10) - q * 0.15, Math.sin(a) * q], R(0.045, 0.085), 0x2a1826, 0.9]); } } near.add(leaves(list)); near.rotation.z = -0.12; scene.add(near); }

// what only the eye above the water sees
const below = new THREE.Group(); scene.add(below); const koi = shoal(phone ? 8 : 10); below.add(koi.mesh); const fallen = floating(34); fallen.renderOrder = 6; below.add(fallen, flowers.below); const stars = drops(scene);
// the mirror: the same garden, seen from under the pond
const mirror = new THREE.WebGLRenderTarget(4, 4, { samples: 0, colorSpace: THREE.NoColorSpace }); const under = new THREE.PerspectiveCamera(); const view = new THREE.Matrix4(); const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
const pond = water(mirror.texture, view); pond.renderOrder = 5; below.add(pond);

const look = new THREE.Vector3(); const ahead = new THREE.Vector3(); let sway = 0;
const upright = () => innerHeight > innerWidth;
function pose(x, bob) { const tall = upright(); camera.position.set(x, (tall ? 2.35 : 2.25) + bob, tall ? 9.2 : 8.4); look.set(x * 0.3, tall ? 1.42 : 1.62, -6); camera.lookAt(look); camera.updateMatrixWorld(); }
function frame(dt) {
  const t = U.uTime.value; sway += (Math.sin(t * 0.11) * 0.18 - sway) * Math.min(1, dt); pose(sway, Math.sin(t * 0.17) * 0.05); near.rotation.x = Math.sin(t * 0.6) * 0.02;
  // mirror pass
  camera.getWorldDirection(ahead); under.position.copy(camera.position); under.position.y *= -1; under.up.set(0, -1, 0); under.lookAt(camera.position.x + ahead.x, -(camera.position.y + ahead.y), camera.position.z + ahead.z); under.projectionMatrix.copy(camera.projectionMatrix); under.updateMatrixWorld(); under.matrixWorldInverse.copy(under.matrixWorld).invert(); view.copy(bias).multiply(under.projectionMatrix).multiply(under.matrixWorldInverse);
  below.visible = false; near.visible = false; renderer.setRenderTarget(mirror); renderer.render(scene, under); renderer.setRenderTarget(null); below.visible = near.visible = true;
  renderer.render(scene, camera);
}
// where the flowers float, as parts of the screen: low notes on the left
const SPOTS = { tall: [[0.17, 0.765], [0.34, 0.705], [0.47, 0.835], [0.63, 0.725], [0.82, 0.835], [0.87, 0.705]], wide: [[0.13, 0.79], [0.26, 0.88], [0.42, 0.79], [0.60, 0.785], [0.75, 0.88], [0.88, 0.79]] };
let dpr = Math.min(devicePixelRatio || 1, phone ? 1.75 : 2);
function resize() {
  const tall = upright(); renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = tall ? 46 : 38; camera.updateProjectionMatrix(); mirror.setSize(Math.round(innerWidth * dpr * 0.6), Math.round(innerHeight * dpr * 0.6));
  bugs.px.value = flowers.px.value = innerHeight * dpr / (2 * Math.tan(camera.fov * Math.PI / 360)); near.position.set(tall ? -0.72 : -2.15, tall ? 4.15 : 3.45, tall ? 4.2 : 4.0);
  pose(0, 0); flowers.place(SPOTS[tall ? 'tall' : 'wide'].map(([u, v]) => { onWater(u * innerWidth, v * innerHeight); return [hit.x, Math.max(hit.z, shore(hit.x) + 0.9), (tall ? 0.36 : 0.46) * (0.85 + 0.2 * v)]; }));
}
const ray = new THREE.Raycaster(); const flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); const hit = new THREE.Vector3(); const spot = new THREE.Vector2();
/** Where a touch at px, py meets the water (in `hit`), or null for the sky. */
function onWater(px, py) { ray.setFromCamera(spot.set(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2), camera); return ray.ray.intersectPlane(flat, hit); }
addEventListener('resize', resize); resize();

// ---- words ---------------------------------------------------------------------------------------------------------------------
const line = document.getElementById('say'); const title = document.getElementById('title'); let hush = 0;
function say(text, ms = 4200) { line.textContent = text; line.classList.add('on'); clearTimeout(hush); hush = setTimeout(() => line.classList.remove('on'), ms); }

// ---- the story: wake the flowers, sing to the moon, good night -------------------------------------------------------------------
// 《茉莉花》, the folk song: which flower sings, and for how many beats
const SONG = [[2, 1], [2, .5], [3, .5], [4, .5], [5, .5], [5, .5], [4, .5], [3, 1], [3, .5], [4, .5], [3, 2], [3, 1], [3, 1], [3, 1], [2, .5], [3, .5], [4, 1], [4, 1], [3, 2], [2, 1], [1, .5], [2, .5], [3, 1], [2, .5], [1, .5], [0, 1], [0, .5], [1, .5], [0, 2]];
const COUNTED = ['一朵荷花醒了。', '两朵荷花醒了。', '三朵荷花醒了。', '四朵荷花醒了。', '五朵荷花醒了。', '六朵荷花都醒啦！'];
const BEAT = 0.66; const SPEED = 1.05; // how fast a ripple goes
const reach = () => (upright() ? 1.25 : 1.6); // how near a ripple has to start to wake a flower; from twice that it only stirs in its sleep
let act = 'wake'; let clock = 0; let begun = false; let at = 0; let wait = 0; let quiet = 0; let nudge = 0; const hits = [];
const mood = { awake: 1, yawn: 0, quilt: 0, glee: 0, blink: 3 };
function begin() { if (begun) return; begun = true; title.classList.add('gone'); say('月亮睡不着。点点水面，叫醒六朵荷花。', 5500); }
const go = (next) => { act = next; clock = 0; };

/** A ripple sets out; whatever flowers are near will hear of it. */
function ripple(x, z, k, real) { ring(x, z, k); if (k < 0.6) return; flowers.list.forEach((f, i) => { const d = Math.hypot(f.x - x, f.z - z); const far = reach(); if (d < far * 2) hits.push({ t: Math.max(0, d - 0.35) / SPEED, i, k: Math.exp(-d * 0.6), real, near: d < far }); }); }
function reached({ i, k, real, near }) {
  const f = flowers.list[i];
  if (act === 'wake' && !f.want) { if (!real || !near) { flowers.shake(i); return; } flowers.wake(i); flowers.sing(i, false); sound.flower(i, 0.55); bugs.flash.value = 1; mood.glee = 1; const n = flowers.list.filter((q) => q.want).length; say(COUNTED[n - 1], 2600); if (n === flowers.list.length) go('ready'); return; }
  flowers.shake(i, 0.5); if (!real || !near || act === 'song' || act === 'sleep' || act === 'ready') return; flowers.sing(i, false); sound.flower(i, 0.34 * k);
}
function note() { // the next of the song
  const [i, beats] = SONG[at++]; const f = flowers.list[i]; flowers.sing(i, true); sound.flower(i, 0.6); ring(f.x, f.z, 0.5); wait = beats * BEAT;
  if (at === 19) { say('月亮打了个哈欠。'); mood.yawning = 2.2; } if (at >= SONG.length) go('sleep');
}
function story(dt) {
  clock += dt; quiet += dt; for (let i = hits.length - 1; i >= 0; i--) if ((hits[i].t -= dt) <= 0) reached(hits.splice(i, 1)[0]);
  if (act === 'ready' && clock > 3) { go('song'); at = 0; wait = auto ? 0.5 : 2.5; quiet = 0; say('接着点，荷花唱歌给月亮听。', 5000); }
  if (act === 'song') { wait -= dt; if (wait <= 0 && (auto || quiet > 2.2)) note(); }
  if (act === 'sleep') { if (clock > 2 && clock - dt <= 2) { say('月亮盖上云被子，睡着了。', 5000); sound.lull(); document.body.classList.add('night'); } if (clock > 9) { go('free'); say('嘘，晚安。', 5000); } }
  if (act === 'wake' && begun && (nudge += dt) > 10) { nudge = -8; say('点点花苞旁边的水。'); }
  // the moon's face
  const asleep = act === 'sleep' || act === 'free'; const done = asleep ? 1 : act === 'song' ? at / SONG.length : 0; mood.blink -= dt; if (mood.blink < -0.14) mood.blink = R(2.5, 5); mood.yawning = Math.max(0, (mood.yawning || 0) - dt);
  const ease = (a, b, k) => a + (b - a) * Math.min(1, dt * k); mood.awake = ease(mood.awake, asleep ? 0 : 1 - 0.62 * done, asleep ? 1.1 : 2); mood.yawn = ease(mood.yawn, mood.yawning > 0.3 ? 1 : 0, 4); mood.quilt = ease(mood.quilt, asleep && clock + (act === 'free' ? 9 : 0) > 2 ? 1 : 0, 0.8); mood.glee = Math.max(0, mood.glee - dt * 0.8);
  U.uMood.value.set(mood.awake * (mood.blink < 0 ? 0.1 : 1) * (1 - 0.6 * mood.yawn), mood.yawn, mood.quilt, Math.min(1.2, mood.glee));
}
/** Woken again: the flowers close, and it all starts over. */
function again() { flowers.sleep(); hits.length = 0; go('wake'); nudge = 0; document.body.classList.remove('night'); say('月亮又醒啦！再哄一次吧。', 5000); sound.moon(); }

// ---- playing it ------------------------------------------------------------------------------------------------------------------
function drop(x, z, real = true) {
  const pitch = Math.max(0, Math.min(sound.TOP, Math.round((x / (upright() ? 1.7 : 4.5) * 0.5 + 0.5) * 7 + (3 - z) * 0.3)));
  stars.fall(x, z, () => { ripple(x, z, 1, real); koi.call(x, z); bugs.flash.value = Math.min(1, bugs.flash.value + 0.5); if (!real) return; sound.drop(1.3); if (act === 'song') note(); else sound.pluck(pitch, 0.42); });
}
function tap(px, py) {
  nudge = quiet = 0; U.uLook.value.set(px / innerWidth * 2 - 1, -1);
  const wet = onWater(px, py); if (ray.ray.direction.dot(MOON) > 0.9975) { if (act === 'free') again(); else { mood.glee = 1; mood.blink = 0; sound.moon(); } return; }
  if (!wet) return; const x = hit.x; let z = Math.min(hit.z, 6.5); if (!inPond(x, z)) z = shore(x) + 0.6;
  const f = flowers.list.find((q) => Math.hypot(q.x - x, q.z - z) < q.size * 1.5); drop(f ? f.x : x, f ? f.z + 0.12 : z);
}
const held = new Map(); el.addEventListener('pointerdown', (e) => { sound.wake(); begin(); idle = 0; held.set(e.pointerId, [e.clientX, e.clientY]); tap(e.clientX, e.clientY); });
el.addEventListener('pointermove', (e) => { const h = held.get(e.pointerId); if (h && Math.hypot(e.clientX - h[0], e.clientY - h[1]) > 64) { idle = 0; h[0] = e.clientX; h[1] = e.clientY; tap(e.clientX, e.clientY); } });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => held.delete(e.pointerId));
const button = document.getElementById('note'); let off = false; function toggle() { off = !off; sound.wake(); sound.mute(off); button.classList.toggle('off', off); button.setAttribute('aria-pressed', String(!off)); }
button.addEventListener('click', toggle);
// on a keyboard the top row is the six flowers
addEventListener('keydown', (e) => { if (e.repeat) return; if (e.code === 'KeyM') return toggle(); const k = 'asdfgh'.indexOf(e.key.toLowerCase()); const n = k >= 0 ? k : '123456'.indexOf(e.key); if (n < 0) return; sound.wake(); begin(); idle = nudge = quiet = 0; const f = flowers.list[n]; drop(f.x, f.z + 0.12); });

// nobody there: a light falls now and then, by a flower that is still asleep
let idle = 4; let next = 0.6; let turn = 0.8;
function alone(dt) {
  idle += dt; if (act !== 'song' && act !== 'ready' && idle > 4 && (next -= dt) < 0) { next = R(1.8, 3.2); const shut = act === 'wake' ? flowers.list.filter((f) => !f.want) : []; const f = shut[Math.floor(Math.random() * shut.length)]; const x = f ? f.x + R(0.5, 0.8) * (Math.random() < 0.5 ? -1 : 1) : R(-1.9, 1.9); const z = f ? f.z + R(-0.1, 0.5) : R(-1.5, 3.4); drop(x, inPond(x, z) ? z : shore(x) + 0.6, false); }
  if (auto && act === 'wake' && (turn -= dt) < 0) { begin(); turn = 1.5; idle = 0; const f = flowers.list.find((q) => !q.want); if (f) drop(f.x + 0.3, f.z + 0.35); }
}

// ?act=song|free starts part way
if (params.get('act')) { begin(); flowers.list.forEach((f, i) => { flowers.wake(i); f.open = 1; }); go(params.get('act') === 'song' ? 'ready' : 'sleep'); }

function world(dt) { const t = (U.uTime.value += dt); koi.step(dt); stars.step(dt); bugs.flash.value = Math.max(0, bugs.flash.value - dt * 0.7); mood.glee += 0.35 * flowers.step(dt, camera); U.uLook.value.x *= 1 - Math.min(1, dt * 0.3); alone(dt); story(dt); return t; }
let last = 0; let slow = 0; let count = 0;
function tick(ms) { requestAnimationFrame(tick); const dt = Math.min(0.05, last ? (ms - last) / 1000 : 0.016); if (last && ms - last < 250 && !params.has('still')) { slow += ms - last; if (++count === 60) { if (slow / 60 > 27 && dpr > 0.75) { dpr = Math.max(0.75, dpr - 0.25); resize(); } slow = count = 0; } } last = ms; world(dt); frame(dt); }
requestAnimationFrame(tick);
window.__WALK__ = { info: renderer.info, flowers, koi, drop, tap, mood, sound, get act() { return act; }, get at() { return at; }, step: world };
