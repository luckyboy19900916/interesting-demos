// 《月亮船》 - the moon nods off and falls in the river of light, and a little wizard takes it home. After JungleSilicon's pixel splats (relayed on X by @BeyondTheBoxCN); the code and the drawing are our own.
import * as THREE from 'three';
import { U } from './kit.js';
import { river, spot, BOAT, LONG } from './river.js';
import { place, OPEN, MANY, NICHE, GATE } from './place.js';
import { boat, fish, star, SEAT } from './folk.js';
import { bits, drops, SPARK, HEART, ZED, RING, STAR } from './fx.js';
import { post } from './post.js';
import * as sound from './sound.js';

THREE.ColorManagement.enabled = false;
const params = new URLSearchParams(location.search); const auto = params.has('auto'); const $ = (id) => document.getElementById(id); const el = $('c'); const upright = () => innerHeight > innerWidth;
const renderer = new THREE.WebGLRenderer({ canvas: el, antialias: false, powerPreference: 'high-performance' }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = true;
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(30, 1, 2, 90); const film = post(renderer);
const land = place(); const isles = land.userData.isles; scene.add(river(), land); const moon = boat(); const { wizard, lamp, face } = moon.userData; scene.add(moon); const specks = bits(); scene.add(specks.mesh);
const school = [0xf08a4c, 0xf08a4c, 0xf6cd74].map((col, i) => { const m = fish(col); m.scale.setScalar(0.82); m.visible = false; scene.add(m); return { m, t: -i * 1.3 - 1, at: new THREE.Vector3(), dir: 1 }; });
const gifts = [0xffd880, 0xf49a94, 0xa4dcf0].map((col) => { const m = star(col); m.visible = false; scene.add(m); return { m, how: '', at: null }; });

// ---- along the river: the drops of light, one for every note --------------------------------------------------------------------------
const COVER = 15.2; const START = 64; const FROG = 48.2; const TURTLE = 30.2; const MUSH = 9.6; const DOOR = 2.6;
const notes = []; for (const [a, b] of [[START, FROG], [FROG, TURTLE], [TURTLE, MUSH]]) { const beat = (a - b - 2.6) / 15; for (let i = 0; i < 14; i++) { const s = a - 1.5 - beat * (i + (i > 6 ? 1 : 0)); notes.push({ s, v: Math.sin(i * 0.9 + notes.length * 0.1) * 0.34, on: true }); } } const row = drops(notes); scene.add(row.mesh); notes.forEach((n, i) => { n.at = spot(n.s, n.v); n.at.y += 0.45; row.set(i, n.at, false); });

// ---- the boat --------------------------------------------------------------------------------------------------------------------------
const S = { s: COVER, v: 0, to: COVER, tv: 0, vs: 0, limit: COVER, free: false, sky: null, bob: 0, quick: 1 }; let finger = null; let moved = 0;
/** Where on the river a finger points. */
function lead(x, y) { let best = S.s; let d0 = 1e9; for (let s = Math.max(0.5, S.s - 13); s < Math.min(LONG, S.s + 4); s += 0.3) { const p = spot(s); const [a, b] = onpage(p.x, p.y, p.z); const d = Math.hypot(a - x, b - y); if (d < d0) { d0 = d; best = s; } } const l = spot(best, -1); const r = spot(best, 1); const [lx, ly] = onpage(l.x, l.y, l.z); const [rx, ry] = onpage(r.x, r.y, r.z); const w = (rx - lx) ** 2 + (ry - ly) ** 2; S.tv = w ? Math.max(-0.5, Math.min(0.5, ((x - (lx + rx) / 2) * (rx - lx) + (y - (ly + ry) / 2) * (ry - ly)) / w * 2)) : 0; S.to = Math.max(S.limit, Math.min(S.s + 0.8, best)); }
function sail_(dt) {
  if (finger && S.free) lead(finger.x, finger.y); const want = S.free ? Math.max(-2.2 * S.quick, Math.min(0.9, (S.to - S.s) * 1.8)) : 0; S.vs += (want - S.vs) * Math.min(1, dt * 3); S.s = Math.max(S.limit, S.s + S.vs * dt); S.v += (S.tv - S.v) * Math.min(1, dt * 1.6); moved += Math.abs(S.vs) * dt; S.quick += (1 - S.quick) * dt * 0.35;
  for (const [i, n] of notes.entries()) if (n.on && S.sails && S.s < n.s + 0.45) { n.on = false; row.set(i, n.at, false); sound.note(i); MANY.value = Math.min(300, MANY.value + 3); twinkle(n.at.x, n.at.y, n.at.z, 8, [1, 0.9, 0.5]); specks.add(STAR, n.at.x, n.at.y, n.at.z, { vy: 2.4, life: 1.1, px: 7 }); S.bob = Math.max(S.bob, 0.25); }
}

// ---- the camera ------------------------------------------------------------------------------------------------------------------------
// the place it looks at, how high it stands, how far off, and how far round
let shy = 1; const along = () => { const p = spot(S.s); return upright() ? [p.x * 0.5 - 0.35 * Math.max(0, 1 - Math.abs(S.s - COVER) / 6), 0.9 + p.y * 0.5, Math.max(-1.4, p.z - 5.7) + shy * 1.1, 0.56, 24, 0] : [p.x * 0.6 - 1.15, 1.15 + p.y * 0.5, Math.max(-2, p.z - 6.3), 0.42, 30, 0.5]; };
const at_ = (isle) => () => { const p = spot(S.s); const q = isle.lamp; const x = isle.home ? isle.home[0] : 0; const z = isle.home ? isle.home[2] : 0; const a = Math.min(p.x - 1.9, q[0] + x - 1.0); const b = Math.max(p.x + 1.9, q[0] + x + 1.0); const m = (a + b) / 2; return upright() ? [m, 0.5 + p.y, (p.z + q[2] + z) / 2 + 0.2, 0.5, Math.max(19, (b - a) / 8.3 * 24), 0] : [m, 0.7 + p.y, (p.z + q[2] + z) / 2 - 0.4, 0.40, 22, 0.22]; };
const door = () => (upright() ? [0.1, 2.2, -5.6, 0.44, 21, 0] : [-0.2, 2.3, -6.6, 0.34, 25, 0.3]); const dusk = () => { const p = spot(START); return upright() ? [p.x - 0.35, 3.7, p.z - 3, 0.22, 20, 0] : [p.x - 0.6, 3.6, p.z - 3, 0.20, 25, 0.3]; }; let high = 10; const heaven = () => (upright() ? [0.1, high, -10.2, 0.10, 25, 0] : [0.1, high, -10.2, 0.08, 27, 0.2]);
let aim = along; const now = along(); let pace = 1.6; let turn = 0; let want = 0; let dark = 0; const look = new THREE.Vector3();
const FINE = +params.get('fine') || 176;
function resize() { const dpr = devicePixelRatio || 1; const px = Math.max(1, Math.round(Math.min(innerWidth, innerHeight) * dpr / (upright() ? FINE : FINE * 1.15))); const w = Math.ceil(innerWidth * dpr / px); const h = Math.ceil(innerHeight * dpr / px); renderer.setPixelRatio(1); renderer.setSize(w, h, false); el.style.width = `${w * px / dpr}px`; el.style.height = `${h * px / dpr}px`; film.resize(w, h); camera.aspect = w / h; const tall = upright(); camera.fov = tall ? Math.max(37, 2 * Math.atan(4.15 / 24 / camera.aspect) * 180 / Math.PI) : 27.5; camera.updateProjectionMatrix(); }
addEventListener('resize', () => { resize(); snap(); }); resize();
function ease(dt) { const v = aim(); const k = 1 - Math.exp(-dt * pace); v.forEach((x, i) => { now[i] += (x - now[i]) * k; }); } const snap = () => { aim().forEach((x, i) => { now[i] = x; }); };
function pose() { const t = U.uTime.value; const [x, y, z, e, r, round] = now; const a = round + turn + Math.sin(t * 0.16) * 0.05; look.set(x, y, z); camera.position.set(x + Math.sin(a) * Math.cos(e) * r, y + Math.sin(e) * r, z + Math.cos(a) * Math.cos(e) * r); camera.lookAt(look); camera.updateMatrixWorld(); }
const tmp = new THREE.Vector3(); const onpage = (x, y, z) => { tmp.set(x, y, z).project(camera); return [(tmp.x * 0.5 + 0.5) * innerWidth, (0.5 - tmp.y * 0.5) * innerHeight]; };

// ---- words, and things to press --------------------------------------------------------------------------------------------------------
const line = $('say'); let hush = 0; function say(text, s = 0) { line.textContent = text; line.classList.add('on'); hush = s; } const quiet = () => { line.classList.remove('on'); hush = 0; };
let goal = null; let patience = 0; let ringing = 0;
/** Waits for a finger on a place. */
function* press(at, r = 72) { goal = { at: typeof at === 'function' ? at : () => at, r }; patience = 0; ringing = 0; yield () => !goal; sound.pop(); }
/** The child takes the boat as far as this. */
function* sail(to) { S.limit = to; S.to = S.s; S.free = S.sails = true; patience = 0; pace = 1.6; aim = along; yield () => S.s <= to + 0.3; S.free = false; S.tv *= 0.5; }
const twinkle = (x, y, z, n, col, v = 1.6) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; const k = v * (0.35 + Math.random() * 0.65); specks.add(SPARK, x, y, z, { vx: Math.cos(a) * k, vy: Math.sin(a) * k + 0.6, vz: Math.sin(a * 3) * k * 0.4, life: 0.5 + Math.random() * 0.6, px: Math.random() < 0.3 ? 2 : 1, col, pull: 1.6 }); } };
const love = (x, y, z, n = 4) => { for (let i = 0; i < n; i++) specks.add(HEART, x + (Math.random() - 0.5) * 1.1, y + Math.random() * 0.4, z, { vx: (Math.random() - 0.5) * 0.5, vy: 0.7 + Math.random() * 0.5, life: 1.1 + Math.random() * 0.6 }); };
const spray = (x, y, z, n = 46) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; const k = 0.8 + Math.random() * 2.2; specks.add(SPARK, x + Math.cos(a) * 0.6, y, z + Math.sin(a) * 0.4, { vx: Math.cos(a) * k, vy: 2 + Math.random() * 4, vz: Math.sin(a) * k * 0.7, life: 0.7 + Math.random() * 0.6, px: Math.random() < 0.5 ? 2 : 1, pull: 8, col: Math.random() < 0.5 ? [0.64, 0.86, 0.94] : [0.84, 0.96, 0.86] }); } for (let i = 0; i < 3; i++) specks.add(RING, x, y, z, { life: 0.9 + i * 0.3, px: 8, grow: 34 + i * 12, col: [0.52, 0.86, 0.75] }); };
let chimes = 0; function kindle(o) { if (o.on) return; o.on = true; sound.light(chimes++); const h = o.home || [0, 0, 0]; twinkle(o.lamp[0] + h[0], o.lamp[1] + h[1], o.lamp[2] + h[2], 16, [1, 0.85, 0.5]); }
const lampOf = (o) => { const h = o.home || [0, 0, 0]; return [o.lamp[0] + h[0], o.lamp[1] + h[1], o.lamp[2] + h[2]]; };
/** Somebody gives a star, and it comes to fly round the boat. */
function give(i, x, y, z) { const g = gifts[i]; g.m.visible = true; g.m.position.set(x, y, z); g.how = 'boat'; sound.gift(); twinkle(x, y, z, 14, [1, 0.9, 0.6]); }
function* tween(T, f) { let t = 0; let was = U.uTime.value; while (t < 1) { t = Math.min(1, t + (U.uTime.value - was) / T); was = U.uTime.value; f(t); yield 0.001; } }
const soft = (t) => t * t * (3 - 2 * t);

/** Everything put back the way it is before the story. */
function reset() {
  for (const n of ['frog', 'turtle', 'mush', 'autumn', 'blue', 'rose', 'green']) { isles[n].on = false; isles[n].lit.value = 0; } isles.frog.who.userData.awake(0); isles.turtle.who.userData.up(0); isles.turtle.group.position.set(...isles.turtle.home); for (const m of isles.mush.small) { m.userData.face.userData.awake(0); m.userData.hop = 0; } face.userData.awake(0); for (const g of gifts) { g.m.visible = false; g.how = ''; } notes.forEach((n, i) => { n.on = true; row.set(i, n.at, true); }); OPEN.value = 0; opening = 0; MANY.value = 40; chimes = 0; moon.scale.setScalar(1); moon.visible = true; goal = null; S.sails = S.free = false; S.quick = 1; S.v = S.tv = 0; S.vs = 0; asleep = [];
  seat(); lamp.visible = true; sound.lullaby(false); }
const seat = () => { moon.add(wizard); wizard.position.copy(SEAT); wizard.rotation.y = 0; wizard.scale.setScalar(0.96); };
const go = (s) => { S.s = S.to = S.limit = s; S.vs = 0; S.sky = null; };

function* voyage() {
  over = false; nights++; const skip = nights === 1 ? +(params.get('act') || 0) : 0; $('title').classList.add('gone'); fade = 0; yield 0.9; reset(); shy = 0; go([START, START, FROG + 0.5, TURTLE + 0.5, DOOR + 5][Math.min(4, skip)]); aim = along;
  for (let i = 0; i < skip - 1 && i < 3; i++) { gifts[i].m.visible = true; gifts[i].how = 'boat'; kindle(isles[['frog', 'turtle', 'mush'][i]]); } for (const [i, n] of notes.entries()) if (n.s > S.s) { n.on = false; row.set(i, n.at, false); }
  if (skip < 2) {
    // the moon falls
    const p = spot(START); const up = [p.x + 0.2, p.y + 7.2, p.z - 5]; aim = dusk; pace = 1.2; S.sky = { x: up[0], y: up[1], z: up[2], rz: -0.55, k: 1 }; lamp.visible = false; scene.add(wizard); wizard.position.set(...isles.pier.top); wizard.rotation.y = 0.5; wizard.scale.setScalar(0.9); snap(); fade = 1; yield 0.8;
    say('月亮挂在天上，困得直打瞌睡。'); for (let i = 0; i < 3; i++) { sound.voice('snore'); asleep = [[up[0] + 0.6, up[1] + 1.6, up[2] + 0.4]]; yield 1.35; } quiet(); asleep = []; sound.fall(); wizard.rotation.y = 0.9;
    yield* tween(1.15, (t) => { const k = t * t; S.sky = { x: up[0] + (p.x - up[0]) * t, y: up[1] + (p.y - up[1]) * k - 0.2 * k, z: up[2] + (p.z - up[2]) * t, rz: -0.55 + t * 0.55 - Math.sin(t * Math.PI) * 1.0, k: 1 }; }); S.sky = null; S.bob = 1; sound.splash(); spray(p.x, p.y + 0.2, p.z); say('扑通！'); sound.voice('wizard'); aim = along; yield 1.9; face.userData.awake(0.6);
    say('它掉进星河，变成了一条小船。'); yield 2.8; say('点一点小船，跳上去！'); yield* press(() => [moon.position.x, moon.position.y + 0.4, moon.position.z], 90); quiet(); sound.hop(); const from = wizard.position.clone(); yield* tween(0.8, (t) => { const b = moon.position; wizard.position.set(from.x + (b.x - 0.05 - from.x) * soft(t), from.y + (b.y + 0.28 - from.y) * soft(t) + Math.sin(t * Math.PI) * 1.5, from.z + (b.z - from.z) * soft(t)); wizard.rotation.y = 0.9 * (1 - t); wizard.scale.setScalar(0.9 + 0.06 * t); }); seat(); lamp.visible = true; S.bob = 0.6; sound.plop(); twinkle(moon.position.x + 1.5, moon.position.y + 0.8, moon.position.z, 8, [1, 0.85, 0.5]); yield 1.4; sound.voice('wizard'); say('走，我送你回天上去。'); yield 2.8;
    say('按住前面的河水，船就跟着走。'); moved = 0; hush = 7;
    yield* sail(FROG + 0.2);
  } else { snap(); fade = 1; yield 0.8; }
  if (skip < 3) {
    const o = isles.frog; const w = o.who; aim = at_(o); pace = 1.4; say('黑漆漆的，谁在打呼噜？'); asleep = [[w.position.x + 0.3, w.position.y + 1.3, w.position.z + 0.3]]; sound.voice('snore'); yield 1.6; sound.voice('snore'); yield 1.2; say('点亮灯，看看是谁。'); yield* press(lampOf(o)); kindle(o); asleep = []; quiet(); yield 0.9; w.userData.awake(1); hopping = { m: w, y: w.position.y, t: 0, h: 0.8 }; sound.voice('frog'); say('呱！是小青蛙。'); yield 2.2; give(0, w.position.x, w.position.y + 1.2, w.position.z + 0.3); love(w.position.x, w.position.y + 1.2, w.position.z); say('它送给你们一颗星星。'); yield 2.8; quiet(); yield* sail(TURTLE + 0.2);
  }
  if (skip < 4) {
    const o = isles.turtle; aim = at_(o); pace = 1.4; say('这个小岛也黑漆漆的。'); yield 2.2; say('点亮它的灯吧。'); yield* press(lampOf(o)); kindle(o); quiet(); yield 1.0; sound.rumble(); shaking = 1.2; say('咦，小岛会动！'); yield 1.2; spray(o.home[0] - 1.6, o.home[1] + 0.2, o.home[2] + 0.9, 26); sound.splash(); yield* tween(1.0, (t) => { const k = soft(t); o.who.userData.up(k); o.group.position.y = o.home[1] + 0.35 * k; }); sound.voice('turtle'); say('原来是一只老乌龟。'); o.home[1] = o.group.position.y; yield 2.6; give(1, o.home[0] - 1.6, o.home[1] + 1.2, o.home[2] + 1.2); love(o.home[0] - 1.4, o.home[1] + 1.0, o.home[2] + 1); say('它也送了一颗星星。'); yield 2.6; say('坐稳啦，我推你们一把！', 3); sound.voice('turtle'); yield 1.2; sound.splash(); const b = moon.position; spray(b.x, b.y, b.z + 0.6, 30); S.quick = 2.6; S.bob = 0.8; S.limit = MUSH + 0.2; S.free = S.sails = true; S.to = S.s - 12; aim = along; yield 1.6; yield* sail(MUSH + 0.2); isles.turtle.home[1] -= 0.35;
  }
  if (skip < 5) {
    const o = isles.mush; aim = at_(o); pace = 1.4; say('蘑菇屋的灯也灭了。'); yield 2.2; yield* press(lampOf(o)); kindle(o); quiet(); yield 0.8; for (const [i, m] of o.small.entries()) { m.userData.face.userData.awake(1); m.userData.hop = 1; sound.voice('mush', 0.14, [1, 1.26, 1.5][i]); yield 0.35; } say('小蘑菇们都醒啦！'); for (const m of o.small) m.userData.hop = 1; yield 2.4; give(2, 2.0, 1.9, 0.1); love(2.2, 1.7, 0); say('最后一颗星星，送给你们。'); yield 2.8; quiet(); yield* sail(DOOR);
  }
  // the gate
  pace = 1.2; aim = door; say('星门到了，可是门关着。'); yield 2.8; say('把星星放上去。'); for (let i = 0; i < 3; i++) { yield* press(NICHE[i], 64); const g = gifts[i]; g.how = 'niche'; g.at = NICHE[i]; yield 0.55; sound.niche(i); twinkle(...NICHE[i], 14, [1, 0.9, 0.6]); } yield 0.4; opening = 1; sound.open(); shaking = 0.6; say('门开啦！'); twinkle(GATE.x, GATE.y + 2.2, GATE.z + 0.4, 40, [0.7, 0.95, 1], 4); yield 2.6; quiet();
  { S.free = S.sails = false; const a = moon.position.clone(); sound.whoosh(); yield* tween(2.0, (t) => { const k = soft(t); S.sky = { x: a.x + (GATE.x - a.x) * k, y: a.y + (GATE.y + 1.5 - a.y) * k, z: a.z + (GATE.z + 0.5 - a.z) * k, rz: Math.sin(t * 9) * 0.1, k: 1 - 0.55 * k * k }; opening = 1 + Math.max(0, t - 0.5) * 2.4; }); moon.visible = false; twinkle(GATE.x, GATE.y + 2.2, GATE.z + 0.6, 50, [0.9, 1, 1], 5); fade = 0; yield 1.0; }
  // and home
  moon.visible = true; lamp.visible = true; face.userData.awake(1); for (const g of gifts) g.how = 'boat'; opening = 1; S.sky = { x: 0.1, y: 5, z: -9.4, rz: 0, k: 1.9 }; high = 7; aim = heaven; snap(); pace = 0.9; high = 10.6; fade = 1; sound.lullaby(true); const tall = upright();
  yield* tween(4.2, (t) => { const k = soft(t); S.sky = { x: 0.1, y: 4.5 + 6.2 * k, z: -9.4, rz: -0.22 * k, k: 1.7 }; MANY.value = Math.max(MANY.value, 300 * k); }); say('月亮回到天上了。'); yield 4.0; say('这一次，有小巫师陪着它。'); love(0.1, 13, -9); yield 4.4; say(tall ? '晚安。' : '晚安。'); over = true; yield 3.5; $('again').hidden = false;
}
let over = false; let nights = 0; let fade = 1; let opening = 1; let asleep = []; let hopping = null; let shaking = 0; let zed = 0; let after = 0;

// a story is a list of things to do, with a wait between one and the next: so many seconds, or until something is so
let tell = null; let rest = null; function begin() { tell = voyage(); rest = null; }
function on(dt) { if (!tell) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tell.next(); if (r.done) tell = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); begin(); });

function world(dt) {
  const t = (U.uTime.value += dt); turn += (want - turn) * Math.min(1, dt * 4); if (hush > 0 && (hush -= dt) <= 0) quiet(); on(dt); patience += dt; sail_(dt); ease(dt); film.fade.value += Math.sign(fade - film.fade.value) * Math.min(Math.abs(fade - film.fade.value), dt * 1.4); OPEN.value += (opening - OPEN.value) * Math.min(1, dt * 2.5); S.bob *= Math.exp(-dt * 1.4); shaking = Math.max(0, shaking - dt);
  const p = spot(S.s, S.v); BOAT.s.value = S.s; if (S.sky) { const k = S.sky; moon.position.set(k.x, k.y + Math.sin(t * 1.1) * 0.05, k.z); moon.rotation.set(0, 0.1 + Math.sin(t * 0.4) * 0.08, k.rz + Math.sin(t * 0.8) * 0.03); moon.scale.setScalar(k.k); BOAT.at.value.set(0, -50, 999); } else { moon.position.set(p.x, p.y + 0.06 + Math.sin(t * 1.5) * 0.07 - Math.abs(Math.sin(t * 5)) * S.bob * 0.4, p.z); moon.rotation.set(0, (upright() ? 0.12 : 0.45) + Math.sin(t * 0.5) * 0.10 + S.vs * 0.10, Math.sin(t * 1.1) * 0.055 + Math.sin(t * 6) * S.bob * 0.22 + (S.tv - S.v) * 0.25); BOAT.at.value.copy(p); }
  lamp.rotation.z = -moon.rotation.z + Math.sin(t * 1.9) * 0.12; wizard.userData.head.rotation.set(-0.42 + Math.sin(t * 0.7) * 0.04, Math.sin(t * 0.43) * 0.25, Math.sin(t * 0.9) * 0.06);
  for (const [i, g] of gifts.entries()) if (g.m.visible) { const a = t * 0.9 + i * 2.0944; const k = moon.scale.x; const b = moon.position; if (g.how === 'niche') look.set(...g.at); else look.set(b.x + Math.cos(a) * 1.5 * k, b.y + (2.2 + Math.sin(t * 2 + i) * 0.12) * k, b.z + Math.sin(a) * 0.7 * k); g.m.position.lerp(look, Math.min(1, dt * (g.how === 'niche' ? 5 : 3))); g.m.rotation.set(0, Math.sin(t * 1.3 + i) * 0.5, Math.sin(t * 2 + i * 2) * 0.2); }
  for (const o of Object.values(isles)) o.lit.value += ((o.on || !tell && !over && nights === 0 ? 1 : 0) - o.lit.value) * Math.min(1, dt * 2.6); if (S.sails && !S.sky) for (const n of ['autumn', 'blue', 'rose', 'green']) if (!isles[n].on && Math.abs(isles[n].lamp[2] - p.z) < 1.6) kindle(isles[n]);
  if (hopping) { hopping.t += dt; const k = hopping.t / 0.5; hopping.m.position.y = hopping.y + Math.max(0, Math.sin(Math.min(1, k) * Math.PI)) * hopping.h; if (k >= 1) hopping = null; } for (const m of isles.mush.small) { m.userData.y ??= m.position.y; m.userData.hop = Math.max(0, (m.userData.hop || 0) - dt * 2); m.position.y = m.userData.y + Math.sin(m.userData.hop * Math.PI) * 0.45; } { const T = isles.turtle; const q = T.who.userData; T.group.position.x = T.home[0] + (shaking > 0 && aim !== door ? Math.sin(t * 40) * 0.06 : 0); q.head.rotation.set(0, Math.sin(t * 0.6) * 0.2, Math.sin(t * 0.8) * 0.06); for (const [i, f] of q.fins.entries()) f.rotation.z = Math.sin(t * 1.5 + i * 2) * 0.25; }
  if (asleep.length && (zed -= dt) <= 0) { zed = 0.75; for (const a of asleep) specks.add(ZED, ...a, { vx: 0.35, vy: 0.7, life: 1.5, col: [0.75, 0.78, 1] }); }
  if (goal && (ringing -= dt) <= 0) { ringing = 0.7; const a = goal.at(); specks.add(RING, ...a, { life: 1.4, px: 6, grow: 30, col: [1, 0.85, 0.5] }); } const q = S.free && patience > (moved < 1.5 ? 0.8 : 5) && Math.abs(S.vs) < 0.25; if (q && (after -= dt) <= 0) { after = 0.8; const a = spot(Math.max(S.limit, S.s - 4)); specks.add(RING, a.x, a.y, a.z, { life: 1.4, px: 8, grow: 34, col: [0.84, 0.96, 0.86] }); } if (Math.abs(S.vs) > 0.4) { patience = 0; if (Math.random() < dt * 14) specks.add(SPARK, p.x + (Math.random() - 0.5) * 2, p.y + 0.1, p.z + 0.4, { vx: (Math.random() - 0.5), vy: 0.7 + Math.random(), vz: 0.8, life: 0.6, pull: 3, col: [0.64, 0.86, 0.94] }); }
  for (const f of school) { if (f.t < 1 || S.free || !tell) f.t += dt / 1.5; if (f.t > 2.2 + f.dir * 0.4) { f.t = 0; f.dir = Math.random() < 0.5 ? -1 : 1; const s = S.s + 3.2 - Math.random() * (tell ? 9 : 2); f.at.copy(spot(Math.max(4, s), f.dir * (tell ? 0.35 + Math.random() * 0.3 : -0.1 - Math.random() * 0.5))); } const k = f.t; f.m.visible = k > 0 && k < 1 && !S.sky; const d = f.dir; f.m.position.set(f.at.x + (k - 0.5) * 1.5 * d, f.at.y - 0.3 + Math.sin(Math.max(0, Math.min(1, k)) * Math.PI) * 1.35, f.at.z); f.m.rotation.set(0, (upright() ? -0.3 : 0.2) + (d < 0 ? Math.PI : 0), (0.5 - k) * 1.2); }
  specks.step(dt); if (auto) { if (!tell && !over && t > 3) begin(); if (goal && patience > 1.5) goal = null; if (S.free) { S.to = Math.max(S.limit, S.s - 3); S.tv = Math.sin(t * 0.8) * 0.3; } }
}
function frame() { pose(); film.draw(scene, camera); sound.tick(); }

// ---- a finger -----------------------------------------------------------------------------------------------------------------------------
const close = (x, y, at, r) => { const [a, b] = onpage(...at); return Math.hypot(x - a, y - b) < r; };
function tap(x, y) {
  if (!tell && !over) { begin(); return; } if (goal && close(x, y, goal.at(), goal.r)) { goal = null; return; } if (S.free) return;
  if (moon.visible && close(x, y, [moon.position.x, moon.position.y + 0.9, moon.position.z], 56)) { sound.voice('wizard'); S.bob = 0.6; love(moon.position.x, moon.position.y + 2, moon.position.z, 2); }
  else if (isles.frog.on && close(x, y, isles.frog.who.position.toArray(), 60)) { sound.voice('frog'); hopping ??= { m: isles.frog.who, y: isles.frog.who.position.y, t: 0, h: 0.8 }; } else if (isles.mush.on && close(x, y, [2.4, 0.9, -0.3], 60)) { sound.voice('mush'); for (const m of isles.mush.small) m.userData.hop = 1; }
}
let held = null; el.addEventListener('pointerdown', (e) => { sound.wake(); if (held) return; held = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, drag: false }; finger = { x: e.clientX, y: e.clientY }; if (S.free) lead(e.clientX, e.clientY); });
el.addEventListener('pointermove', (e) => { if (!held || e.pointerId !== held.id) return; if (Math.hypot(e.clientX - held.x0, e.clientY - held.y0) > 14) held.drag = true; finger = { x: e.clientX, y: e.clientY }; if (!S.free && held.drag) want = Math.max(-0.45, Math.min(0.45, want - (e.clientX - held.x) / innerWidth * 1.2)); held.x = e.clientX; });
addEventListener('pointerup', (e) => { if (!held || e.pointerId !== held.id) return; const h = held; held = finger = null; want *= 0.5; if (!h.drag) tap(e.clientX, e.clientY); }); addEventListener('pointercancel', () => { held = finger = null; });
const button = $('note'); let off = false; function toggle() { off = !off; sound.wake(); sound.mute(off); button.classList.toggle('off', off); button.setAttribute('aria-pressed', String(!off)); } button.addEventListener('click', toggle);
addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) toggle(); if (S.free && (e.code === 'ArrowUp' || e.code === 'Space')) { S.to = Math.max(S.limit, S.s - 4); S.tv = 0; return; } if (S.free && e.code === 'ArrowLeft') S.tv = 0.4; if (S.free && e.code === 'ArrowRight') S.tv = -0.4; if (e.repeat) return; if (e.code === 'Space' || e.code === 'Enter') { if (document.activeElement?.tagName === 'BUTTON') return; sound.wake(); if (!tell && !over) begin(); else goal = null; } });

let last = 0; function tick(ms) { requestAnimationFrame(tick); const dt = Math.min(0.05, last ? (ms - last) / 1000 : 0.016); last = ms; world(dt); frame(); }
snap(); await document.fonts.load('24px Book', '月').catch(() => {});
requestAnimationFrame(tick);
window.__WALK__ = { info: renderer.info, step: world, S, isles, notes, sound, begin, tap, spot: (...a) => onpage(...a), along: (s, v) => { const p = spot(s, v); return onpage(p.x, p.y, p.z); }, get goal() { return goal?.at(); }, get over() { return over; }, get said() { return line.textContent; }, set turn(v) { turn = want = v; } };
