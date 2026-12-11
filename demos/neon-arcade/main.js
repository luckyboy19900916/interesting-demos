// 《星光游戏厅》 - a claw machine on a wet corner at night, and the small animals who come in out of the rain. After the rainy Tokyo arcade in @teddyaisi's four-model comparison on X; the code and the drawing are our own.
import * as THREE from 'three';
import { U, Kit, put, bake, METAL } from './kit.js';
import { shop, ground, rain, CLAW } from './shop.js';
import { machine } from './machine.js';
import { NAME, picture } from './toys.js';
import { Pal } from './folk.js';
import { air, HEART, ZED, STAR, DROP } from './fx.js';
import { bloom } from './bloom.js';
import * as sound from './sound.js';

const params = new URLSearchParams(location.search); const auto = params.has('auto'); const $ = (id) => document.getElementById(id); const el = $('c'); const phone = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600; const upright = () => innerHeight > innerWidth;
await document.fonts.load('40px Book', '星').catch(() => {});
const renderer = new THREE.WebGLRenderer({ canvas: el, antialias: false, powerPreference: 'high-performance' }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(20, 1, 5, 120); const post = bloom(renderer, { samples: phone ? 2 : 4, strength: 0.34, from: 0.95 });
const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { uClear: U.uClear, uTime: U.uTime, uMoon: { value: new THREE.Vector4() } }, vertexShader: 'varying vec2 vU; void main() { vU = position.xy; gl_Position = vec4(position.xy, .9999, 1.); }', fragmentShader: 'varying vec2 vU; uniform float uClear, uTime; uniform vec4 uMoon; float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } void main() { vec3 c = mix(vec3(.020, .016, .048), vec3(.052, .044, .110), smoothstep(-1., .6, vU.y)); c = mix(c, mix(vec3(.050, .040, .120), vec3(.045, .060, .170), smoothstep(-1., 1., vU.y)), uClear); c += vec3(.060, .020, .070) * exp(-dot(vU - vec2(0., .05), vU - vec2(0., .05)) * 1.6); vec2 a = vec2(uMoon.w, 1.); vec2 p = vU * a; for (int l = 0; l < 2; l++) { vec2 g = p * (l == 0 ? 24. : 12.) + float(l) * 5.; vec2 i = floor(g); float r = h(i); vec2 o = fract(g) - .5 - (vec2(h(i + 3.), h(i + 7.)) - .5) * .7; c += vec3(.75, .78, 1.) * step(l == 0 ? .84 : .90, r) * smoothstep(l == 0 ? .08 : .07, .0, length(o)) * (.45 + .55 * sin(uTime * (1. + r * 2.) + r * 60.)) * uClear; } vec2 m = (p - uMoon.xy * a) / uMoon.z; float d = length(m); float bite = smoothstep(.97, 1.06, length(m - vec2(.46, .30))); c += vec3(.30, .26, .22) * exp(-d * 1.1) * .5 * uClear; c = mix(c, vec3(1.05, .95, .70), smoothstep(1.03, .97, d) * bite * uClear); gl_FragColor = vec4(c, 1.); }' })); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
const M = machine(); const wet = rain(phone ? 500 : 800); scene.add(shop(), M.group, wet);
const mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, colorSpace: THREE.NoColorSpace }); const under = new THREE.PerspectiveCamera(); under.matrixWorldAutoUpdate = false; const view = new THREE.Matrix4(); const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1); const squash = new THREE.Matrix4().makeScale(1, 0.6, 1); // the lights are laid on the road a little short, so that the signs high up can be seen in it
const base = ground(mirror.texture, view); scene.add(base); const t0 = performance.now(); bake(); const baked = performance.now() - t0; const specks = air(); scene.add(specks.mesh);
// who is in it
const Y = CLAW.y; const keeper = new Pal({ kind: 'bear', fur: 0xb07a4e, coat: 0xf2c53c, size: 1.62, inner: 0xe0a878 }); const fox = new Pal({ kind: 'fox', fur: 0xe8843a, coat: 0x2f8a9a, size: 1.3, inner: 0x5a3424 }); const mouse = new Pal({ kind: 'mouse', fur: 0xb0aab8, coat: 0xe0485a, size: 1.16 }); const rabbit = new Pal({ kind: 'rabbit', fur: 0xf6efe6, coat: 0x7a6ae0, size: 1.3 }); const kitten = new Pal({ kind: 'cat', fur: 0xf0a04a, coat: 0xfff2df, size: 1.0, inner: 0xf4a8a0 }); const player = new Pal({ kind: 'cat', fur: 0x9aa0b4, coat: 0x3f7ac8, size: 1.35, inner: 0xe8a0a8 }); const pals = [keeper, fox, mouse, rabbit, kitten, player]; const VOICE = new Map([[player, 'cat'], [keeper, 'bear'], [fox, 'fox'], [mouse, 'mouse'], [rabbit, 'rabbit'], [kitten, 'cat']]); for (const p of pals) { scene.add(p.group); p.onstep = () => sound.pat(); }
const shelter = (() => { const k = new Kit(true); k.rod([0, 0, 0], [0, 0.86, 0], 0.012, 0xe8e4f0, METAL, 0.6, 8); for (let i = 0; i < 8; i++) k.add(new THREE.ConeGeometry(0.46, 0.22, 8, 1, true, i / 8 * 6.2832, 0.7854), i % 2 ? 0xfff0f4 : 0xe8384a, put(0, 0.90, 0)); k.ball(0, 1.02, 0, 0.022, 0xffd24a); const m = k.mesh(); m.position.set(0.20, 0.20, 0.10); m.visible = false; keeper.body.add(m); return m; })();
function home() { keeper.put(-0.95, Y, 1.35, 0.4); player.put(-1.83, Y + 0.41, 0.28, Math.PI); fox.put(-5.2, Y, 2.6, 1); mouse.put(-3.2, 0, 6.4, 3); rabbit.put(3.3, Y, -5.4, 0); kitten.put(2.75, Y + 0.14, 2.35, 0.5); kitten.nod(true); for (const p of [fox, mouse, rabbit]) { p.group.visible = false; p.held = null; p.after = undefined; for (const e of p.ears) e.visible = true; } shelter.visible = false; M.deal(); M.want = null; M.ready = false; M.slip = false; Object.assign(M.s, { state: 'rest', held: null, over: null, grip: 0 }); }

// ---- the camera --------------------------------------------------------------------------------------------------------------------
// the place it looks at, how much of the world is across the page when upright and how much up it when lying down, and from where
const FAR = () => (upright() ? [0, 2.75, 0.2, 9.5, 0, 0.60, 0.42] : [0, 2.85, 0.2, 0, 15.5, 0.60, 0.43]); const NEAR = () => (upright() ? [0.98, 1.22, 1.7, 3.05, 0, 0.30, 0.37] : [1.0, 1.50, 1.7, 0, 3.9, 0.30, 0.37]); const on_ = (p, dx = 0, dy = 0.8, w = 5.2, h = 5.4, a = 0.5, e = 0.36) => () => [p.at.x + dx, p.at.y + dy, p.at.z, w, h, a, e]; let aim = FAR; const now = [0, 2.75, 0.2, 9.5, 15.5, 0.6, 0.42];
let dpr = Math.min(devicePixelRatio || 1, phone ? 1.75 : 2); const look = new THREE.Vector3(); const ahead = new THREE.Vector3(); let turn = 0; let want = 0; let pace = 1.5;
function ease(dt) { const v = aim(); const k = 1 - Math.exp(-dt * pace); v.forEach((x, i) => { if (i === 3 || i === 4) { if (x) now[i] *= (x / now[i]) ** k; } else now[i] += (x - now[i]) * k; }); }
function pose() { const t = U.uTime.value; const tall = upright(); const r = 40; const a = now[5] + turn + Math.sin(t * 0.12) * 0.03; const e = now[6]; look.set(now[0], now[1], now[2]); camera.position.set(look.x + Math.sin(a) * Math.cos(e) * r, look.y + Math.sin(e) * r, look.z + Math.cos(a) * Math.cos(e) * r); camera.lookAt(look); const half = tall ? Math.max(now[3] / camera.aspect / 2, now[3] * 0.74) : Math.max(now[4] / 2, now[4] * 0.6 / camera.aspect); camera.fov = 2 * Math.atan(half / r) * 180 / Math.PI; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); specks.px.value = Math.round(innerHeight * dpr) / (2 * Math.tan(camera.fov * Math.PI / 360)); sky.material.uniforms.uMoon.value.set(tall ? 0.52 : 0.60, tall ? 0.80 : 0.62, tall ? 0.065 : 0.11, camera.aspect); }
function resize() { renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; const w = Math.round(innerWidth * dpr); const h = Math.round(innerHeight * dpr); post.resize(w, h); mirror.setSize(w >> 1, h >> 1); }
addEventListener('resize', resize); resize();

// ---- words, and things to press -------------------------------------------------------------------------------------------------------
const line = $('say'); const shade = $('shade'); let hush = 0; function say(text, s = 0) { line.textContent = text; line.classList.add('on'); shade.classList.add('on'); hush = s; } const quiet = () => { line.classList.remove('on'); shade.classList.remove('on'); hush = 0; };
const bubble = $('want'); const ringing = $('ring'); const grab = $('grab'); let goal = null; let patience = 0; let wish = null; let caught = false; let first = true;
/** Waits for a finger on a place. `at` may move: it is a list, or something that gives one. */
function* press(at, r = 62) { goal = { at: typeof at === 'function' ? at : () => at, r }; patience = 0; yield () => !goal; sound.pop(); }
const ask = (p, kind) => { picture(bubble.querySelector('canvas'), kind); wish = p; bubble.classList.add('on'); sound.pop(); }; const granted = () => { bubble.classList.remove('on'); };
const love = (p, n = 5) => { for (let i = 0; i < n; i++) specks.add(HEART, p.at.x + (Math.random() - 0.5) * 0.5, p.at.y + 0.9 * p.group.scale.x + Math.random() * 0.15, p.at.z + 0.2, { vx: (Math.random() - 0.5) * 0.4, vy: 0.45 + Math.random() * 0.4, life: 1.3 + Math.random() * 0.6, size: 0.20 + Math.random() * 0.10 }); };
const sparkle = (x, y, z, n = 10, v = 1.6) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; const s = v * (0.4 + Math.random() * 0.6); specks.add(STAR, x, y, z, { vx: Math.cos(a) * s, vy: Math.sin(a) * s + 0.4, life: 0.7 + Math.random() * 0.5, size: 0.14 + Math.random() * 0.12, pull: 1.2 }); } };
/** Shakes the rain off. */
const dry = (p) => { p.shaking = 0.8; sound.shake(); for (let i = 0; i < 22; i++) { const a = Math.random() * 6.28; specks.add(DROP, p.at.x, p.at.y + 0.3 + Math.random() * 0.5, p.at.z, { vx: Math.cos(a) * 1.3, vy: 0.6 + Math.random() * 1.3, vz: Math.sin(a) * 1.3, life: 0.5 + Math.random() * 0.4, size: 0.05 + Math.random() * 0.04, pull: 5 }); } };
/** Carries something through the air. */
function* toss(m, a, to, T, high) { let t = 0; let was = U.uTime.value; while (t < 1) { t = Math.min(1, t + (U.uTime.value - was) / T); was = U.uTime.value; const b = to(); const e = t * t * (3 - 2 * t); m.position.set(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e + Math.sin(e * Math.PI) * high, a[2] + (b[2] - a[2]) * e); m.rotation.set(0, e * 6.28, Math.sin(e * 6.28) * 0.4); m.scale.setScalar(1); yield 0.001; } }

M.say = (what, t) => {
  if (what === 'down') quiet(); if (what === 'shut') sound.clamp(); if (what === 'thump') sound.thump();
  if (what === 'up') sound.caught(); if (what === 'over') say('抓到了！', 1.6); if (what === 'won') { caught = true; sound.chute(); }
  if (what === 'miss') { sound.no(); say('差一点点，再来一次。', 2.6); } if (what === 'oops') { sound.slipped(); say('哎呀，滑掉了！再来一次。', 3); } if (what === 'no') { sound.no(); say(`这是${NAME[t.kind]}。要找${NAME[M.want]}。`, 3); }
};
const FLAP = [CLAW.x - 0.38, CLAW.y + 0.22, CLAW.z + CLAW.d / 2 + 0.1]; const STAND = [0.0, Y, 2.74];
/** Somebody wants a toy: the claw is the child's until that toy is out of the machine, and then it is handed over. */
function* fetch(p, kind, words, hat = false) {
  ask(p, kind); say(words); yield 2.6; p.face = 1.1; pace = 1.5; aim = NEAR; yield 1.0; if (first) say('拖动爪子，对准它，再按按钮。'); line.classList.add('up'); caught = false; M.want = kind; M.ready = true; patience = 0; grab.classList.add('on'); yield () => caught;
  const t = M.got; M.ready = false; first = false; grab.classList.remove('on'); line.classList.remove('up'); granted(); yield 0.25; t.taken = true; t.mesh.visible = true; aim = on_(p, 0.55, 0.85, 3.6, 3.9, 0.36); pace = 1.8; sound.won(); sparkle(...FLAP, 8, 1); p.face = 0.7; yield* toss(t.mesh, FLAP, () => [p.at.x, p.at.y + (hat ? 1.1 : 0.6), p.at.z + 0.15], 0.75, 0.8); p.hold(t.mesh, hat); p.face = 0.42; p.jump(2.6); sound.voice(VOICE.get(p)); love(p, 6); M.want = null;
}

function* night() {
  over = false; nights++; const skip = nights === 1 ? +(params.get('act') || 0) : 0; sound.music(true); sound.shine(false); sound.rain(1); raining = 1; $('title').classList.add('gone'); shade.classList.remove('on'); home();
  if (skip < 2) {
    pace = 0.9; aim = () => (upright() ? [0.2, 2.0, 1.0, 7.4, 0, 0.55, 0.40] : [0, 2.0, 1.0, 0, 9, 0.55, 0.40]); say('下雨的夜里，游戏厅还亮着。'); yield 1.6; keeper.jump(2.2); sound.voice('bear'); yield 2.0;
    lead = fox; fox.group.visible = true; fox.after = 0.5; fox.go([-2.4, Y, 2.75], STAND); pace = 1.2; say('小狐狸跑来了，身上都湿透了。'); yield 1.2; aim = on_(fox, 0.7, 0.9, 4.6, 4.8); yield () => !fox.busy; dry(fox); yield 1.3; sound.voice('fox'); fox.jump();
    yield* fetch(fox, 'star', '它想要一颗星星。'); say('给你！抱着就不冷了。'); yield 2.6; quiet(); fox.after = 0.5; fox.go([-1.2, Y, 2.85], [-2.25, Y, 2.5]); yield 1.0;
  } else { fox.group.visible = true; fox.put(-2.25, Y, 2.5, 0.5); fox.hold(M.toys.find((t) => t.kind === 'star' && (t.out = t.taken = true)).mesh); }
  if (skip < 3) {
    lead = mouse; mouse.group.visible = true; mouse.put(-3.2, 0, 5.8, 3); mouse.after = 0.5; mouse.speed = 1.9; mouse.go([-2.9, 0, 3.6], [-2.6, Y, 3.0], [-1.4, Y, 2.85], STAND); pace = 1.2; aim = () => [-1.2, 0.9, 3.0, 6.0, 5.8, 0.5, 0.38]; say('小老鼠也来了，没带伞。'); yield 2.0; aim = on_(mouse, 0.7, 0.8, 4.4, 4.6); yield () => !mouse.busy; dry(mouse); yield 1.3; sound.voice('mouse'); mouse.jump();
    M.slip = true; yield* fetch(mouse, 'octo', '它想要一只章鱼。', true); say('戴在头上，正好当雨帽！'); sound.yes(); yield 1.2; mouse.jump(3); yield 1.8; quiet(); mouse.after = 0.6; mouse.go([-1.2, Y, 2.9], [-2.8, Y, 2.75]); yield 1.0;
  } else { mouse.group.visible = true; mouse.put(-2.8, Y, 2.75, 0.6); mouse.hold(M.toys.find((t) => t.kind === 'octo' && (t.out = t.taken = true)).mesh, true); }
  if (skip < 4) {
    lead = rabbit; rabbit.group.visible = true; rabbit.put(3.3, Y, -3.4, 0); rabbit.after = 0.5; rabbit.speed = 2.0; rabbit.go([3.3, Y, 1.5], [2.35, Y, 1.9], [2.3, Y, 2.85], STAND); pace = 1.2; aim = () => [2.0, 1.2, 1.6, 6.4, 6.4, 0.72, 0.38]; say('小兔子从后街蹦过来了。'); yield 2.6; aim = on_(rabbit, 0.6, 0.9, 4.6, 4.8); yield () => !rabbit.busy; dry(rabbit); yield 1.3; sound.voice('rabbit'); rabbit.jump();
    yield* fetch(rabbit, 'dino', '它想要最厉害的恐龙。'); say('嗷呜！谁也不怕啦。'); sound.roar(); yield 0.8; rabbit.jump(3); yield 2.0; quiet(); rabbit.after = 0.4; rabbit.speed = 1.6; rabbit.go([-1.2, Y, 2.95], [-1.75, Y, 2.8]); yield 1.0;
  } else { rabbit.group.visible = true; rabbit.put(-1.75, Y, 2.8, 0.4); rabbit.hold(M.toys.find((t) => t.kind === 'dino' && (t.out = t.taken = true)).mesh); }
  // the last one
  lead = kitten; pace = 1.1; aim = on_(kitten, -0.5, 0.45, 3.8, 3.8, 0.55); say('咦，箱子里还有谁？'); sound.voice('snore', 0.1); yield 2.0; yield* press(() => [kitten.at.x, kitten.at.y + 0.45, kitten.at.z], 80); kitten.nod(false); kitten.jump(1.6); sound.voice('cat'); say('喵。是一只小猫。'); yield 2.4; ask(kitten, 'home'); sound.voice('cat'); say('它不要娃娃。'); yield 2.2; say('它想要一个家。'); yield 2.6;
  aim = () => [1.1, 1.0, 2.0, 5.8, 5.2, 0.5, 0.38]; say('快去叫店长！'); yield 1.5; yield* press(() => [keeper.at.x, keeper.at.y + 0.75, keeper.at.z], 78); sound.voice('bear'); keeper.jump(); yield 0.6; quiet(); shelter.visible = true; keeper.after = 0.9; keeper.go([-0.6, Y, 2.0], [0.1, Y, 2.75], [1.95, Y, 2.85]); yield () => !keeper.busy; granted(); sound.voice('bear'); say('来吧，以后这里就是你的家。'); yield 1.6; kitten.jump(2.2); sound.voice('cat'); kitten.after = 0.1; kitten.go([2.75, Y, 2.9], [2.42, Y, 2.95]); yield () => !kitten.busy; keeper.face = 0.5; kitten.face = 0.2; love(kitten, 7); love(keeper, 5); sound.yes(); yield 2.4;
  raining = 0; sound.rain(0); sound.clear(); shelter.visible = false; pace = 0.8; aim = () => (upright() ? [0.25, 1.35, 2.2, 4.6, 0, 0.46, 0.36] : [0.1, 1.35, 2.2, 0, 5.2, 0.46, 0.36]); say('雨停了。'); for (const [p, w] of [[keeper, [0.62, Y, 2.72]], [kitten, [1.12, Y, 2.92]], [fox, [-0.08, Y, 2.80]], [mouse, [-0.95, Y, 2.95]], [rabbit, [-0.60, Y, 2.62]]]) { p.after = 0.5; p.go(w); } yield 3.2; sound.shine(true); for (const [i, p] of pals.entries()) { p.jump(2.2 + (i % 3) * 0.4); love(p, 3); yield 0.18; } sound.won(); yield 1.6;
  pace = 0.5; aim = FAR; say('晚安，星光游戏厅。'); over = true; yield 4.5; $('again').hidden = false;
}
let lead = null; let over = false; let nights = 0; let raining = 1; let zed = 1; home();

// a story is a list of things to do, with a wait between one and the next: so many seconds, or until something is so
let tell = null; let rest = null; function begin() { tell = night(); rest = null; }
function on(dt) { if (!tell) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tell.next(); if (r.done) tell = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); begin(); });
function drop() { if (!M.ready || !M.idle) return; patience = 0; sound.press(); M.drop(); } for (const k of ['pointerdown', 'click']) grab.addEventListener(k, drop);

const toy = () => M.toys.find((t) => t.kind === M.want && !t.out); let dripped = 0;
function world(dt) {
  const t = (U.uTime.value += dt); turn += (want - turn) * Math.min(1, dt * 4); if (hush > 0 && (hush -= dt) <= 0) quiet(); on(dt); ease(dt); patience += dt; U.uRain.value += (raining - U.uRain.value) * Math.min(1, dt * 1.2); U.uClear.value += (1 - raining - U.uClear.value) * Math.min(1, dt * 0.6);
  M.hint = M.ready && M.idle && patience > 6; M.step(dt); const s = M.s; sound.motor(Math.min(1, Math.hypot(s.vx, s.vz)), s.state === 'down' ? 0.6 : s.state === 'up' ? 1 : 0); if (!M.ready && M.idle && !tell) M.s.tx = M.s.x;
  for (const p of pals) { p.step(dt); if (p.shaking > 0) { p.shaking -= dt; p.group.rotation.y += Math.sin(t * 42) * 0.4; p.group.rotation.z = Math.sin(t * 42) * 0.06; } else p.group.rotation.z = 0; }
  if (!player.busy && Math.random() < dt * 0.25) player.jump(1.4);
  { const L = U.uLamp.value; const p = lead; const all = !raining; const on2 = all ? 0.75 : p && p.group.visible && tell ? 0.5 : 0; L.w += (on2 - L.w) * Math.min(1, dt * 3); if (all) { L.x += (0.0 - L.x) * dt * 2; L.y += (1.5 - L.y) * dt * 2; } else if (p) { L.x = p.at.x + 0.35; L.y = p.at.y + 1.0; L.z = p.at.z + 0.8; } }
  if (kitten.asleep && (zed -= dt * 0.7) <= 0) { zed = 1; specks.add(ZED, kitten.at.x + 0.2, kitten.at.y + 0.7, kitten.at.z + 0.2, { vx: 0.12, vy: 0.35, life: 2, size: 0.14 }); }
  if (raining && (dripped += dt) > 0.25) { dripped = 0; specks.add(DROP, -4.2 + Math.random() * 6.3, 2.85, 1.42, { vy: -0.5, life: 0.75, size: 0.045, pull: 8 }); }
  specks.step(dt); const w = toy(); const over_ = w && M.s.over === w && Math.hypot(w.x - s.tx, w.z - s.tz) < 0.3; grab.classList.toggle('busy', M.ready && !M.idle); grab.classList.toggle('hint', !!(M.ready && M.idle && over_ && (first || patience > 4)));
  if (auto) { if (!tell && !over && t > 3) begin(); if (goal && patience > 1.7) goal = null; if (M.ready && M.idle && w) { if (patience > 1.4) M.aim(w.x, w.z); if (patience > 2.8) drop(); } }
}
const tmp = new THREE.Vector3(); const spot = (x, y, z) => { tmp.set(x, y, z).project(camera); return [(tmp.x * 0.5 + 0.5) * innerWidth, (0.5 - tmp.y * 0.5) * innerHeight]; }; const place = (node, [x, y]) => { node.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; };
function frame() {
  pose(); scene.updateMatrixWorld(); camera.getWorldDirection(ahead); under.position.copy(camera.position); under.position.y *= -1; under.up.set(0, -1, 0); under.lookAt(camera.position.x + ahead.x, -(camera.position.y + ahead.y), camera.position.z + ahead.z); under.projectionMatrix.copy(camera.projectionMatrix); under.updateMatrix(); under.matrixWorld.copy(under.matrix); under.matrixWorldInverse.copy(under.matrixWorld).invert(); view.copy(bias).multiply(under.projectionMatrix).multiply(under.matrixWorldInverse); under.matrixWorldInverse.multiply(squash);
  wet.visible = U.uRain.value > 0.02; base.visible = sky.visible = specks.mesh.visible = false; const w = wet.visible; wet.visible = false; renderer.setRenderTarget(mirror); renderer.setClearColor(0x05040c, 1); renderer.clear(); renderer.render(scene, under); base.visible = sky.visible = specks.mesh.visible = true; wet.visible = w; post.draw(scene, camera);
  if (wish) { const [x, y] = spot(wish.at.x, wish.at.y + (wish === kitten ? 0.85 : (wish === rabbit ? 1.1 : 0.98) * wish.group.scale.x), wish.at.z); const r = bubble.offsetWidth * 0.5 + 8; place(bubble, [Math.max(r, Math.min(innerWidth - r, x)), Math.max(r * 2.2, y)]); } const toyAt = M.ready && M.idle && (first || patience > 6) && !grab.classList.contains('hint') ? toy() : null; const at = goal ? goal.at() : toyAt ? [toyAt.x, toyAt.y + 0.2, toyAt.z] : null; ringing.classList.toggle('on', !!at); if (at) place(ringing, spot(...at)); sound.tick();
}

// ---- a finger -----------------------------------------------------------------------------------------------------------------------
const close = (x, y, at, r) => { const [a, b] = spot(...at); return Math.hypot(x - a, y - b) < r; }; const beam = new THREE.Raycaster(); const shelf = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(CLAW.y + 1.03 + 0.22)); const hit = new THREE.Vector3(); const dot = new THREE.Vector2();
/** The claw goes to the toy under the finger, or else to where the finger is over the heap. */
function point(x, y) {
  if (!M.ready || !M.idle) return; let best = null; let d0 = innerHeight / (2 * Math.tan(camera.fov * Math.PI / 360) * 40) * 0.24; for (const t of M.toys) { if (t.out) continue; const [a, b] = spot(t.x, t.y + 0.22, t.z); const d = Math.hypot(a - x, b - y) * (t.kind === M.want ? 0.75 : 1); if (d < d0) { d0 = d; best = t; } } if (best) { patience = Math.min(patience, 3); M.aim(best.x, best.z); return; }
  dot.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); beam.setFromCamera(dot, camera); if (beam.ray.intersectPlane(shelf, hit)) { if (Math.hypot(hit.x - M.s.tx, hit.z - M.s.tz) > 0.05) patience = Math.min(patience, 3); M.aim(hit.x, hit.z); }
}
const DESK = () => [CLAW.x + 0.3, CLAW.y + 0.92, CLAW.z + CLAW.d / 2 + 0.16];
function tap(x, y) {
  if (!tell && !over) { begin(); return; }
  if (goal && close(x, y, goal.at(), goal.r)) { goal = null; return; }
  const scale = innerHeight / (2 * Math.tan(camera.fov * Math.PI / 360) * 40); if (M.ready) { if (close(x, y, DESK(), Math.max(20, scale * 0.22))) drop(); return; }
  const who = pals.find((p) => p.group.visible && close(x, y, [p.at.x, p.at.y + 0.5, p.at.z], Math.max(28, scale * 0.5))); if (who) { if (!who.asleep) { who.jump(2.4); love(who, 2); } sound.voice(who.asleep ? 'snore' : VOICE.get(who)); return; }
  for (let i = 0; i < 4; i++) if (close(x, y, [-2.85 + i * 1.02, Y + 1.4, -0.5], Math.max(22, scale * 0.5))) { sound.game(i); sparkle(-2.85 + i * 1.02, Y + 1.6, -0.3, 6, 0.9); return; }
  if (close(x, y, [0.85, 6.8, 0.6], Math.max(40, scale * 1.1))) { sound.bells([79, 84, 88], 0.08, 0.1); sparkle(0.85, 7.2, 1, 12, 2); return; } if (close(x, y, [-1.2, 4.36, 0.9], Math.max(30, scale * 0.9)) || close(x, y, [0.6, 4.36, 0.9], Math.max(30, scale * 0.9))) { sound.won(); for (let i = 0; i < 4; i++) sparkle(-3 + i * 1.3, 4.4, 1, 4, 1.2); return; }
  if (close(x, y, [3.0, 1.1, -1.9], Math.max(26, scale * 0.8))) { sound.cans(); return; } if (close(x, y, [-3.7, 1.0, 1.4], Math.max(26, scale * 0.6))) { sound.cans(); sparkle(-3.7, 0.6, 1.6, 6, 0.9); }
}
let held = null; el.addEventListener('pointerdown', (e) => { sound.wake(); if (!held) { held = { id: e.pointerId, x: e.clientX, x0: e.clientX, y0: e.clientY, drag: false }; if (!close(e.clientX, e.clientY, DESK(), 24)) point(e.clientX, e.clientY); } });
el.addEventListener('pointermove', (e) => { if (!held || e.pointerId !== held.id) return; if (Math.hypot(e.clientX - held.x0, e.clientY - held.y0) > 14) held.drag = true; if (M.ready) { if (held.drag) point(e.clientX, e.clientY); } else if (held.drag) want = Math.max(-0.6, Math.min(0.5, want - (e.clientX - held.x) / innerWidth * 1.2)); held.x = e.clientX; });
addEventListener('pointerup', (e) => { if (!held || e.pointerId !== held.id) return; const h = held; held = null; if (!h.drag) tap(e.clientX, e.clientY); }); addEventListener('pointercancel', () => { held = null; });
const button = $('note'); let off = false; function toggle() { off = !off; sound.wake(); sound.mute(off); button.classList.toggle('off', off); button.setAttribute('aria-pressed', String(!off)); } button.addEventListener('click', toggle);
const KEYS = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] };
addEventListener('keydown', (e) => { const k = KEYS[e.code]; if (k && M.ready) { M.aim(M.s.tx + k[0], M.s.tz + k[1]); return; } if (e.repeat) return; if (e.code === 'KeyM') toggle(); if (e.code === 'Space' || e.code === 'Enter') { if (document.activeElement?.tagName === 'BUTTON') return; sound.wake(); if (!tell && !over) begin(); else if (goal) goal = null; else drop(); } });

let last = 0; let slow = 0; let count = 0;
function tick(ms) { requestAnimationFrame(tick); const dt = Math.min(0.05, last ? (ms - last) / 1000 : 0.016); if (last && ms - last < 250 && !params.has('still')) { slow += ms - last; if (++count === 60) { if (slow / 60 > 27 && dpr > 0.75) { dpr = Math.max(0.75, dpr - 0.25); resize(); } slow = count = 0; } } last = ms; world(dt); frame(); }
FAR().forEach((v, i) => { if (v) now[i] = v; });
requestAnimationFrame(tick);
window.__WALK__ = { info: renderer.info, step: world, baked, M, pals, sound, begin, tap, drop, spot: (...a) => spot(...a), get goal() { return goal?.at(); }, get wanted() { const t = M.ready && M.idle && toy(); return t ? [t.x, t.y + 0.22, t.z] : null; }, get over() { return over; }, get said() { return line.textContent; }, set turn(v) { turn = want = v; } };
