// 《末班地铁》 - a small rabbit goes to her grandmother's on the last train. After @diegocabezas01's city and subway in section, on X; the code and the drawing are our own.
import * as THREE from 'three';
import { U, bake, Kit, put, GLOW, METAL } from './kit.js';
import { city, car, bus } from './city.js';
import { under, train } from './under.js';
import { home, sky as heaven, HOME, STOPS, LONG, along } from './home.js';
import { Pal } from './folk.js';
import { PLACES, picture } from './cards.js';
import { air, HEART, STEAM, ZED, STAR } from './fx.js';
import { bloom } from './bloom.js';
import * as sound from './sound.js';

const params = new URLSearchParams(location.search); const auto = params.has('auto'); const $ = (id) => document.getElementById(id); const el = $('c'); const phone = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600; const upright = () => innerHeight > innerWidth;
await document.fonts.load('40px Book', '月').catch(() => {});
const renderer = new THREE.WebGLRenderer({ canvas: el, antialias: false, powerPreference: 'high-performance' }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(30, 1, 5, 120); const post = bloom(renderer, { samples: phone ? 2 : 4, strength: 0.36, from: 0.9 });
const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { uMoon: { value: new THREE.Vector4() }, uUp: { value: 0 } }, vertexShader: 'varying vec2 vU; void main() { vU = position.xy; gl_Position = vec4(position.xy, .9999, 1.); }', fragmentShader: 'varying vec2 vU; uniform vec4 uMoon; uniform float uUp; float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } void main() { vec3 c = mix(vec3(.020, .028, .052), vec3(.040, .060, .112), smoothstep(-.9, .5, vU.y)); c = mix(c, mix(vec3(.070, .085, .165), vec3(.030, .045, .115), smoothstep(-.8, 1., vU.y)), uUp); c *= 1. - dot(vU, vU) * .22; vec2 a = vec2(uMoon.w, 1.); vec2 p = vU * a; for (int l = 0; l < 2; l++) { vec2 g = p * (l == 0 ? 26. : 13.) + float(l) * 5.; vec2 i = floor(g); float r = h(i); vec2 o = fract(g) - .5 - (vec2(h(i + 3.), h(i + 7.)) - .5) * .7; c += vec3(.55, .62, .80) * step(l == 0 ? .90 - uUp * .12 : .93, r) * smoothstep(l == 0 ? .07 : .06, .0, length(o)) * (.3 + .7 * h(i + 1.)) * mix(smoothstep(.1, .6, vU.y) * (l == 0 ? 1. : 0.), 1., uUp); } vec2 m = (p - uMoon.xy * a) / uMoon.z; float d = length(m); float disc = smoothstep(1.03, .97, d); float bite = smoothstep(.97, 1.06, length(m - vec2(.46, .30))); c += vec3(.26, .24, .20) * exp(-d * 1.1) * .55; c = mix(c, vec3(1.05, .93, .66), disc * bite); gl_FragColor = vec4(c, 1.); }' })); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
const town = city(); const deep = under(); const island = home(); const t0 = performance.now(); bake(); const baked = performance.now() - t0; scene.add(town, deep, island); island.visible = false;
const metro = train(); const PLAT = -6; const HALL = -3; metro.position.set(0, -6.02, 0.1); scene.add(metro); const flyer = heaven(); flyer.group.visible = false; scene.add(flyer.group);
const traffic = [[car(0xf2b01e, true), -3.6, 2.2, 1.1], [car(0xb02a22), 3.4, 2.2, 1.1], [bus(), 5.6, 0.75, -0.8], [car(0xf2b01e, true), -6.4, 0.75, -0.8], [car(0xe8e6e0), 7.6, 2.2, 1.1], [car(0x2a3a5a), -1.0 - 6, 2.2, 1.1]].map(([m, x, z, v]) => { m.position.set(x, 0, z); m.rotation.y = v < 0 ? Math.PI : 0; if (v < 0) m.children.forEach((c) => { if (c.geometry.type === 'PlaneGeometry') { c.position.z = -0.41; c.rotation.y = Math.PI; } }); scene.add(m); return { m, x, z, v, hop: 0 }; });
const specks = air(); scene.add(specks.mesh);
const bar = new Kit(true); bar.rod([0, 0, 0], [0.27, -0.04, 0], 0.018, 0xe84a3a, METAL, 0.6); const arm = bar.mesh(); arm.position.set(-1.54, HALL + 0.32, 1.75); scene.add(arm); const slip = new Kit(true); slip.box(0, -0.07, 0, 0.26, 0.14, 0.012, 0xe84a3a); slip.box(-0.05, -0.05, 0.007, 0.10, 0.10, 0.004, 0xfff0d8); slip.box(0.07, -0.03, 0.007, 0.07, 0.02, 0.004, 0xfff0d8); slip.box(0.07, 0.01, 0.007, 0.07, 0.02, 0.004, 0xfff0d8); const ticket = slip.mesh(); ticket.visible = false; scene.add(ticket);
// who is in it
const hero = new Pal({ cape: 0xd8302a, coat: 0xf0e0c4, size: 1.2, basket: true, lantern: true }); const mouse = new Pal({ kind: 'mouse', fur: 0xa09aa8, coat: 0x2f7fb8, hat: 0xf0b43a, size: 1.02 }); const papa = new Pal({ kind: 'mouse', fur: 0x7a6a72, coat: 0x7a4a9a, size: 1.5 }); const granny = new Pal({ coat: 0x8a5aa8, fur: 0xeae4dc, glasses: true, size: 1.28 }); const pals = [hero, mouse, papa, granny]; for (const p of pals) scene.add(p.group); hero.onstep = () => { if (hero.group.visible) sound.pat(); };

// ---- the camera --------------------------------------------------------------------------------------------------------------------
// where it looks, how much of the world is across the page when upright and how much up it when lying down, and how far it goes round
const FAR = () => (upright() ? [-0.1, -1.7, 15.2, 0, 0] : [0, -1.75, 0, 21.6, 0]); let aim = FAR; const now = { x: 0, y: -1.7, w: 15.2, h: 21.6, turn: 0 };
const on_ = (p, dx = 0, dy = 0.7, w = 6.4, h = 6.6, turn = 0) => () => [p.at.x + dx, p.at.y + dy, w, h, turn];
let dpr = Math.min(devicePixelRatio || 1, phone ? 1.75 : 2); const look = new THREE.Vector3(); let turn = 0; let want = 0; let pace = 1.6; const moon = { x: 0.3, y: 0.885, r: 0.052 }; let above = 0;
function ease(dt) { const [x, y, w, h, t] = aim(); const k = 1 - Math.exp(-dt * pace); now.x += (x - now.x) * k; now.y += (y - now.y) * k; if (w) now.w *= (w / now.w) ** k; if (h) now.h *= (h / now.h) ** k; now.turn += (t - now.turn) * k * 0.6; const tall = upright(); const M = above ? (tall ? [0.40, 0.50, 0.15] : [0.64, 0.52, 0.2]) : tall ? [0.30, 0.885, 0.052] : [0.60, 0.66, 0.085]; const q = 1 - Math.exp(-dt * 0.9); moon.x += (M[0] - moon.x) * q; moon.y += (M[1] - moon.y) * q; moon.r += (M[2] - moon.r) * q; sky.material.uniforms.uUp.value += (above - sky.material.uniforms.uUp.value) * q; sky.material.uniforms.uMoon.value.set(moon.x, moon.y, moon.r, camera.aspect); }
function pose() { const t = U.uTime.value; const tall = upright(); const a = (tall ? -0.10 : -0.26) + turn + now.turn + Math.sin(t * 0.09) * 0.03; const r = tall ? 41 : 36; look.set(now.x, now.y, 2); camera.position.set(look.x + Math.sin(a) * r, look.y + (tall ? 3.6 : 3.8), look.z + Math.cos(a) * r); camera.lookAt(look); const half = tall ? now.w / camera.aspect / 2 : Math.max(now.h / 2, now.h * 0.72 / camera.aspect); camera.fov = 2 * Math.atan(half / r) * 180 / Math.PI; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); specks.px.value = flyer.uPx.value = Math.round(innerHeight * dpr) / (2 * Math.tan(camera.fov * Math.PI / 360)); }
function resize() { renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; post.resize(Math.round(innerWidth * dpr), Math.round(innerHeight * dpr)); }
addEventListener('resize', resize); resize();

// ---- words, and things to press -------------------------------------------------------------------------------------------------------
const line = $('say'); const shade = $('shade'); let hush = 0; function say(text, s = 0) { line.textContent = text; line.classList.add('on'); shade.classList.add('on'); hush = s; } const quiet = () => { line.classList.remove('on'); shade.classList.remove('on'); hush = 0; };
const tray = $('tray'); const cards = {}; for (const [k, p] of Object.entries(PLACES)) { const b = document.createElement('button'); b.style.setProperty('--dot', p.colour); b.setAttribute('aria-label', p.name); b.append(picture(document.createElement('canvas'), k)); b.addEventListener('click', () => pick(k)); tray.append(b); cards[k] = b; }
const bubble = $('want'); picture(bubble.querySelector('canvas'), 'granny'); const ringing = $('ring'); let asking = false; let chosen = null; let goal = null; let patience = 0;
const pick = (k) => { if (asking) { chosen = k; patience = 0; } };
/** Waits for a finger on a place. `at` may move: it is a list, or something that gives one. */
function* press(at, r = 62) { goal = { at: typeof at === 'function' ? at : () => at, r }; patience = 0; yield () => !goal; sound.pop(); }
const love = (p, n = 5) => { for (let i = 0; i < n; i++) specks.add(HEART, p.at.x + (Math.random() - 0.5) * 0.5, p.at.y + 0.9 * p.group.scale.x + Math.random() * 0.15, p.at.z + 0.2, { vx: (Math.random() - 0.5) * 0.4, vy: 0.45 + Math.random() * 0.4, life: 1.3 + Math.random() * 0.6, size: 0.20 + Math.random() * 0.10 }); };
const sparkle = (x, y, z, n = 10, v = 1.6) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; const s = v * (0.4 + Math.random() * 0.6); specks.add(STAR, x, y, z, { vx: Math.cos(a) * s, vy: Math.sin(a) * s + 0.4, life: 0.7 + Math.random() * 0.5, size: 0.16 + Math.random() * 0.14, pull: 1.2 }); } };

// ---- the train at the platform: where it is along the line, and where it is going
const metroAt = { x: 0, from: 0, to: 0, t: 1, T: 1, doors: 0, open: 0, way: 0 }; const depart = () => { Object.assign(metroAt, { from: metroAt.x, to: 26, t: 0, T: 4.6, way: 1 }); sound.roll(0.8); }; const arrive = () => { Object.assign(metroAt, { x: -26, from: -26, to: 0, t: 0, T: 4.4, way: -1 }); sound.roll(1); sound.brake(); };
let aboard = []; // who is on it, and where
let coaches = []; // and on the one that flies

function* trip() {
  over = false; nights++; const skip = nights === 1 ? +(params.get('act') || 0) : 0; sound.music(true); sound.place('street'); $('title').classList.add('gone'); shade.classList.remove('on');
  hero.put(-7.7, 0.1, 4.4, 0.5); mouse.put(5.3, PLAT + 0.24, 3.36, -0.1); mouse.nod(true); papa.put(4.35, -9.38, 3.9, 0.15); granny.put(HOME.x - 0.1, HOME.y, HOME.z + 0.75, -0.25);
  if (metroAt.x === 0) depart();
  if (skip < 2) {
    pace = 1.3; aim = on_(hero, 1.3, 1.5, 6.2, 6.6); say('夜深了，小兔子要去外婆家。'); yield 1.2; sound.voice('rabbit'); hero.jump(); yield 2.2; say('地铁口在哪儿？点一点。'); yield* press([-5.3, 0.75, 4.6]); quiet();
    hero.go([-6.1, 0.1, 4.2], [-5.5, 0.1, 4.2]); pace = 1.8; aim = on_(hero, 0.9, 0.9); yield () => !hero.busy; say('坐上扶梯，往下走。', 3); sound.place('under'); hero.after = 0.6; hero.go([-2.05, HALL + 0.04, 4.2, 1], [-2.45, HALL, 4.1]); yield () => !hero.busy;
  } else { hero.put(-2.45, HALL, 4.1); sound.place('under'); if (skip > 2) hero.put(1.95, PLAT, 4.4); Object.assign(now, { x: hero.at.x, y: hero.at.y, w: 6.4, h: 6.6 }); }
  if (skip < 3) {
    aim = on_(hero, -0.3, 0.55, 5.6, 5.4); hero.after = 0.1; hero.go([-3.1, HALL, 3.2], [-3.35, HALL, 1.0], [-3.79, HALL, -0.45]); yield () => !hero.busy; yield 0.3;
    asking = true; chosen = null; patience = 0; bubble.classList.add('on'); tray.classList.add('on'); line.classList.add('up'); sound.pop(); say('买一张票。哪一张去外婆家？'); for (;;) { yield () => chosen; const k = chosen; chosen = null; if (k === 'granny') break; sound.no(); say(k === 'frog' ? '那是青蛙池塘。' : '那是星星山。'); yield 1.5; say('找找戴眼镜的外婆。'); }
    asking = false; bubble.classList.remove('on'); tray.classList.remove('on'); line.classList.remove('up'); sound.ticket(); say('咔嗒，车票出来了！', 2.4); ticket.visible = true; yield* toss(ticket, [-3.79, HALL + 0.55, -0.95], () => [hero.at.x, hero.at.y + 1.25, hero.at.z + 0.3], 0.9, 0.5); sparkle(hero.at.x, hero.at.y + 1.25, hero.at.z + 0.3, 8, 0.9); hero.jump(); sound.voice('rabbit'); for (let k = 0; k < 18; k++) { ticket.position.set(hero.at.x, hero.at.y + 1.25 + hero.up, hero.at.z + 0.3); ticket.rotation.y += 0.2; yield 0.03; } ticket.visible = false; ticket.rotation.y = 0;
    hero.after = 0.2; hero.go([-3.0, HALL, 0.4], [-1.35, HALL, 0.95]); yield () => !hero.busy; say('把票贴上去，门就开了。'); yield* press([-1.45, HALL + 0.6, 2.1]); quiet(); ticket.visible = true; yield* toss(ticket, [hero.at.x, hero.at.y + 0.8, hero.at.z + 0.2], () => [-1.63, HALL + 0.5, 1.75], 0.45, 0.25); ticket.visible = false; sound.gate(); sparkle(-1.63, HALL + 0.55, 1.95, 6, 0.8); gated = 1; yield 0.5;
    hero.go([-1.35, HALL, 2.7], [-1.75, HALL, 3.9], [-1.6, HALL, 4.4]); yield () => !hero.busy; gated = 0; say('再坐一段扶梯。', 2.4); aim = on_(hero, 0.7, 0.6, 5.8, 5.6); hero.after = 0.2; hero.go([1.85, PLAT + 0.04, 4.4, 1], [2.2, PLAT, 4.3]); yield () => !hero.busy;
  }
  if (skip < 4) {
    aim = () => [3.9, PLAT + 0.75, 5.6, 5.2, 0]; say('咦，小老鼠睡着了。'); hero.after = 0.9; hero.go([4.4, PLAT, 4.0]); yield () => !hero.busy; sound.voice('snore', 0.24); yield 1.6; say('叫醒它，不然赶不上末班车了。'); for (let n = 0; n < 3; n++) { yield* press(() => [mouse.at.x, mouse.at.y + 0.5, mouse.at.z], 78); sound.voice(n < 2 ? 'snore' : 'yawn'); mouse.jump(1 + n * 0.5); if (n < 2) { say(['呼噜……再叫一声。', '嗯？快醒啦！'][n]); yield 0.6; } }
    mouse.nod(false); zed = 0; yield 0.5; mouse.jump(2.8); sound.voice('mouse'); say('哎呀，差点睡过头，谢谢你！'); love(mouse, 4); mouse.go([5.0, PLAT, 3.9]); mouse.after = -0.8; yield 2.2;
    say('听，车来了！'); arrive(); pace = 1.2; aim = () => [3.0, PLAT + 1.0, 7.2, 5.8, 0]; yield () => metroAt.t >= 1; sound.roll(0); sound.doors(true); metroAt.open = 1; yield 0.9; say('点车门，上车。'); yield* press([3.6, PLAT + 0.8, 1.2], 74); quiet();
    hero.after = 0; hero.go([3.45, PLAT, 2.6], [3.45, PLAT + 0.06, 1.0], [3.28, PLAT + 0.06, 0.62]); mouse.after = 0; mouse.go([4.4, PLAT, 2.9], [3.75, PLAT, 1.9], [3.75, PLAT + 0.06, 0.9], [3.95, PLAT + 0.06, 0.62]); yield () => !hero.busy && !mouse.busy; yield 0.4; metroAt.open = 0; sound.doors(false); say('关门啦，坐好哦。', 3); yield 1.6; aboard = [hero, mouse].map((p) => [p, p.at.x - metroAt.x]); depart(); aim = () => [Math.min(6.2, 3.0 + Math.max(0, metroAt.x) * 0.4), PLAT + 0.9, 7.2, 5.8, 0]; yield 4.2; aboard = []; sound.roll(0.35);
  }
  hero.group.visible = mouse.group.visible = false; sound.place('under');
  if (skip < 5) {
    // the first stop
    pace = 1.1; aim = () => [4.5, -8.3, 5.4, 4.2, 0]; say('第一站，小老鼠的家。'); yield 2.6; sound.roll(0); sound.doors(true); yield 0.9; mouse.group.visible = true; mouse.put(3.62, -7.4, 3.2, Math.PI); mouse.go([3.62, -9.38, 3.2, 1], [3.75, -9.38, 3.95]); mouse.after = 1.1; papa.face = -0.9; yield 1.0; sound.voice('papa'); papa.jump(2); yield () => !mouse.busy; mouse.jump(3); sound.voice('mouse'); say('爸爸！'); love(papa, 5); love(mouse, 5); sound.yes(); yield 0.7; papa.jump(2.4); yield 1.6; mouse.face = 0.3; papa.face = -0.1; say('小老鼠到家了。晚安。', 3); mouse.jump(2.4); yield 2.6;
  }
  // the second
  say('下一站，外婆家。'); sound.roll(0.4); hero.group.visible = false; flyer.group.visible = island.visible = true; flyer.s = -0.5; flyer.limit = -0.5; flyer.lit = 0; flyer.v = 0; for (const s of flyer.stars) s.userData.show = false; coaches = [[hero, 0.27]]; pace = 0.8; aim = () => [upright() ? 10.2 : 8.6, -3.2, 10.5, 10, 0.5]; yield 2.2; hero.group.visible = true; sound.place('sky'); sound.soar(true); above = 1; flyer.limit = 5.6; flyer.lit = 5.6; sound.burst(); sound.roll(0.3); sparkle(10.2, -5.0, 0.6, 14, 3); yield 0.9; sparkle(10.6, -5.0, 0.8, 10, 3); say('哇，地铁飞上天了！'); yield 2.0;
  aim = () => { const i = Math.min(STOPS.length - 1, next_); along(STOPS[i] * LONG, mark); const c = flyer.cars[0].position; const k = Math.min(0.36, 3 / (Math.hypot(c.x - mark.x, c.y - mark.y) + 0.01)); const z = (mark.z - 2) / 41; return [mark.x + (c.x - mark.x) * k, mark.y + (c.y - mark.y) * k + 0.3 - z * 3.6, 12, 10.5, [0.42, 0.28, 0.14, 0, -0.06, 0][i]]; }; pace = 1.9;
  for (let i = 0; i < STOPS.length; i++) { next_ = i; flyer.stars[i].userData.show = true; if (i === 0) say('点亮星星，给地铁铺一条路。'); if (i === 1) quiet(); if (i === 3) say('再点几颗，就快到啦。', 3); yield* press(() => flyer.stars[i].position.toArray(), 84); sound.lit(i); const p = flyer.stars[i].position; sparkle(p.x, p.y, p.z, 12, 1.8); flyer.lit = STOPS[i] * LONG + 0.6; flyer.limit = STOPS[i] * LONG; yield i ? 0.35 : 0.5; }
  flyer.lit = flyer.limit = LONG; quiet(); pace = 1.0; aim = () => [HOME.x - 0.55, HOME.y + 0.5, 7.0, 6.2, 0]; yield () => flyer.s > LONG - 0.05; sound.roll(0); sound.doors(true); say('外婆家到了。'); yield 1.1;
  coaches = []; hero.put(HOME.x - 2.5, HOME.y + 0.07, HOME.z + 0.85, 1.2); sparkle(hero.at.x, hero.at.y + 0.6, hero.at.z, 8, 1); sound.voice('rabbit'); yield 0.5; granny.face = -1.1; sound.voice('granny'); granny.jump(1.6); hero.speed = 2.1; hero.after = 1.2; hero.go([HOME.x - 1.4, HOME.y, HOME.z + 0.95], [HOME.x - 0.62, HOME.y, HOME.z + 0.85]); yield () => !hero.busy; hero.speed = 1.6; say('外婆！'); hero.jump(3); love(hero, 7); love(granny, 7); sound.yes(); yield 0.8; hero.jump(2.4); yield 2.0; hero.face = 0.5; granny.face = -0.4; say('饿了吧？胡萝卜汤还热着呢。'); sound.voice('granny'); yield 3.4;
  sound.soar(false); pace = 0.55; aim = () => (upright() ? [0, 1.6, 19, 0, 0] : [0, 2.0, 0, 31, 0]); above = 0; love(hero, 3); love(granny, 3); say('晚安，月亮湾。'); over = true; yield 4; $('again').hidden = false;
}
/** Carries something through the air. */
function* toss(m, a, to, T, high) { let t = 0; let was = U.uTime.value; while (t < 1) { t = Math.min(1, t + (U.uTime.value - was) / T); was = U.uTime.value; const b = to(); const e = t * t * (3 - 2 * t); m.position.set(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e + Math.sin(e * Math.PI) * high, a[2] + (b[2] - a[2]) * e); m.rotation.z = Math.sin(e * 6.28) * 0.3; m.scale.setScalar(0.6 + Math.sin(e * Math.PI) * 0.6 + 0.6 * e); yield 0.001; } }
let over = false; let nights = 0; let gated = 0; let zed = 1; let next_ = 0; const mark = new THREE.Vector3(); let bones = 0;
hero.put(-7.7, 0.1, 4.4, 0.5); mouse.put(5.3, PLAT + 0.24, 3.36, -0.1); mouse.nod(true); papa.put(4.35, -9.38, 3.9, 0.15); granny.put(HOME.x - 0.1, HOME.y, HOME.z + 0.75, -0.25);

// a story is a list of things to do, with a wait between one and the next: so many seconds, or until something is so
let tell = null; let rest = null; function begin() { tell = trip(); rest = null; }
function on(dt) { if (!tell) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tell.next(); if (r.done) tell = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); over = false; flyer.group.visible = island.visible = false; Object.assign(metroAt, { x: 0, from: 0, to: 0, t: 1 }); zed = 1; hero.group.visible = mouse.group.visible = true; begin(); });

let clacks = 0;
function world(dt) {
  const t = (U.uTime.value += dt); turn += (want - turn) * Math.min(1, dt * 4); if (hush > 0 && (hush -= dt) <= 0) quiet(); on(dt); ease(dt); patience += dt;
  if (!params.has('still')) for (const c of traffic) { c.m.position.x += c.v * dt; if (Math.abs(c.m.position.x) > 10) c.m.position.x = -Math.sign(c.v) * 10; } for (const c of traffic) { c.hop = Math.max(0, c.hop - dt * 3); c.m.position.y = Math.sin(c.hop * Math.PI) * 0.18; }
  { const m = metroAt; const was = m.x; if (m.t < 1) { m.t = Math.min(1, m.t + dt / m.T); m.x = m.from + (m.to - m.from) * (m.way > 0 ? m.t ** 2.4 : 1 - (1 - m.t) ** 2.4); clacks += Math.abs(m.x - was); if (m.t >= 1 && m.way > 0) sound.roll(0.0); } m.doors += (m.open - m.doors) * Math.min(1, dt * 5); metro.position.x = m.x; metro.userData.doors(m.doors); for (const [p, dx] of aboard) { p.at.x = m.x + dx; if (p.at.x > 8.2) p.group.visible = false; } }
  granny.group.visible = island.visible; if (flyer.group.visible) { const s = flyer.s; flyer.step(dt); clacks += (flyer.s - s) * 0.7; for (const [p, dx] of coaches) { const c = flyer.cars[0]; const facing = c.matrixWorld.elements[10] > 0 ? 1 : -1; c.updateMatrixWorld(); mark.set(dx, -0.02, facing * 0.27).applyMatrix4(c.matrixWorld); p.at.copy(mark); p.face = 0.2 * facing; p.group.visible = (mark.x > 9.9 || mark.y > -3.4) && Math.abs(c.matrixWorld.elements[0]) > 0.72; } }
  if (clacks > 2.1) { clacks = 0; sound.clack(flyer.group.visible ? 0.4 : 1); }
  arm.rotation.y += (gated * 1.35 - arm.rotation.y) * Math.min(1, dt * 6);
  for (const p of pals) p.step(dt); hero.group.rotation.z = 0; for (const [p] of coaches) { const e = flyer.cars[0].matrixWorld.elements; p.group.rotation.z = Math.atan2(e[1], Math.abs(e[0])) * Math.sign(e[0] || 1); } if (mouse.asleep && zed && (zed -= dt * 0.8) <= 0.05) { zed = 1; specks.add(ZED, mouse.at.x + 0.2, mouse.at.y + 0.7, mouse.at.z + 0.2, { vx: 0.12, vy: 0.35, life: 2, size: 0.15 }); } if (island.visible && Math.random() < dt * 1.6) specks.add(STEAM, HOME.x + 1.5, HOME.y + 2.1, HOME.z - 0.75, { vx: 0.12, vy: 0.4, life: 2.4, size: 0.28 });
  const L = U.uLamp.value; const on2 = hero.group.visible ? (coaches.length ? 1.1 : 0.32) : 0; L.w += (on2 - L.w) * Math.min(1, dt * 3); L.x = hero.at.x + Math.sin(hero.ry) * 0.2 + 0.2; L.y = hero.at.y + 0.35; L.z = hero.at.z + Math.cos(hero.ry) * 0.25;
  specks.step(dt); if (asking) for (const [k, b] of Object.entries(cards)) b.classList.toggle('hint', k === 'granny' && patience > 8);
  if (auto) { if (!tell && !over && t > 3) begin(); if (goal && patience > 1.7) goal = null; if (asking && patience > 3 && !chosen) pick('granny'); }
}
const tmp = new THREE.Vector3(); const spot = (x, y, z) => { tmp.set(x, y, z).project(camera); return [(tmp.x * 0.5 + 0.5) * innerWidth, (0.5 - tmp.y * 0.5) * innerHeight]; }; const place = (node, [x, y]) => { node.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; };
function frame() { pose(); scene.updateMatrixWorld(); if (asking) place(bubble, spot(hero.at.x, hero.at.y + 1.2, hero.at.z)); ringing.classList.toggle('on', !!goal); if (goal) place(ringing, spot(...goal.at())); post.draw(scene, camera); sound.tick(); }

// ---- a finger -----------------------------------------------------------------------------------------------------------------------
const close = (x, y, at, r) => { const [a, b] = spot(...at); return Math.hypot(x - a, y - b) < r; };
function tap(x, y) {
  if (!tell && !over) { begin(); return; }
  if (goal) { if (close(x, y, goal.at(), goal.r)) { goal = null; return; } }
  const scale = innerHeight / (2 * Math.tan(camera.fov * Math.PI / 360) * 40); const who = pals.find((p) => p.group.visible && close(x, y, [p.at.x, p.at.y + 0.45, p.at.z], Math.max(30, scale * 0.5))); if (who) { if (!who.asleep) { who.jump(2.4); love(who, 2); } sound.voice(who === hero ? 'rabbit' : who === granny ? 'granny' : who === papa ? 'papa' : who.asleep ? 'snore' : 'mouse'); return; }
  const c = traffic.find((q) => close(x, y, [q.m.position.x, 0.4, q.z], Math.max(24, scale * 0.6))); if (c) { c.hop = 1; sound.honk(); return; }
  if (close(x, y, [0.4, -8, 5], Math.max(34, scale * 1.4))) { sound.roar(); for (let i = 0; i < 5; i++) sparkle(-1.6 + i * 0.75, -8.1, 5.4, 3, 0.8); return; }
  if (close(x, y, [-0.4, -10.6, 4.6], Math.max(30, scale))) { sound.bells([84, 88, 91, 96, 100], 0.08, 0.08); sparkle(-0.4, -10.4, 5, 10, 1.2); }
}
let held = null; el.addEventListener('pointerdown', (e) => { sound.wake(); if (!held) held = { id: e.pointerId, x: e.clientX, x0: e.clientX, y0: e.clientY, drag: false }; });
el.addEventListener('pointermove', (e) => { if (!held || e.pointerId !== held.id) return; if (Math.hypot(e.clientX - held.x0, e.clientY - held.y0) > 14) held.drag = true; if (held.drag) want = Math.max(-0.6, Math.min(0.6, want - (e.clientX - held.x) / innerWidth * 1.2)); held.x = e.clientX; });
addEventListener('pointerup', (e) => { if (!held || e.pointerId !== held.id) return; const h = held; held = null; if (!h.drag) tap(e.clientX, e.clientY); }); addEventListener('pointercancel', () => { held = null; });
const button = $('note'); let off = false; function toggle() { off = !off; sound.wake(); sound.mute(off); button.classList.toggle('off', off); button.setAttribute('aria-pressed', String(!off)); } button.addEventListener('click', toggle);
addEventListener('keydown', (e) => { if (e.repeat) return; if (e.code === 'KeyM') toggle(); const n = '123'.indexOf(e.key); if (n >= 0) pick(Object.keys(PLACES)[n]); if (e.code === 'Space' || e.code === 'Enter') { if (document.activeElement?.tagName === 'BUTTON') return; if (!tell && !over) { sound.wake(); begin(); } else goal = null; } });

let last = 0; let slow = 0; let count = 0;
function tick(ms) { requestAnimationFrame(tick); const dt = Math.min(0.05, last ? (ms - last) / 1000 : 0.016); if (last && ms - last < 250 && !params.has('still')) { slow += ms - last; if (++count === 60) { if (slow / 60 > 27 && dpr > 0.75) { dpr = Math.max(0.75, dpr - 0.25); resize(); } slow = count = 0; } } last = ms; world(dt); frame(); }
Object.assign(now, (() => { const [x, y, w, h] = FAR(); return { x, y, w: w || 15.2, h: h || 21.6 }; })()); ease(0);
requestAnimationFrame(tick);
window.__WALK__ = { info: renderer.info, step: world, baked, hero, pals, begin, tap, pick, sound, flyer, spot: (...a) => spot(...a), get goal() { return goal?.at(); }, hit() { goal = null; }, get asking() { return asking; }, get over() { return over; }, get said() { return line.textContent; }, set turn(v) { turn = want = v; } };
