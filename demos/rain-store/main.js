// 《雨夜便利店》 - a shop that is open all night, and who comes in out of the rain. After @BilalGreyrat's convenience store on X; the code and the drawing are our own.
import * as THREE from 'three';
import { U } from './kit.js';
import { ground, shop, around, rain } from './street.js';
import { cat, guest } from './folk.js';
import { FOOD, model, picture } from './food.js';
import { air, rainbow, HEART, STEAM, DROP, STAR } from './fx.js';
import { bloom } from './bloom.js';
import * as sound from './sound.js';

const params = new URLSearchParams(location.search); const auto = params.has('auto'); const $ = (id) => document.getElementById(id); const el = $('c'); const phone = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600; const upright = () => innerHeight > innerWidth;
await document.fonts.load('40px Book', '星').catch(() => {});
const renderer = new THREE.WebGLRenderer({ canvas: el, antialias: false, powerPreference: 'high-performance' }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(32, 1, 1, 120); const post = bloom(renderer, { samples: phone ? 2 : 4, strength: 0.24, from: 1.0 });
const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { uDawn: U.uDawn }, vertexShader: 'varying vec2 vU; void main() { vU = position.xy; gl_Position = vec4(position.xy, .9999, 1.); }', fragmentShader: 'varying vec2 vU; uniform float uDawn; void main() { float y = vU.y * .5 + .5; vec3 c = mix(vec3(.098, .090, .175), vec3(.205, .190, .345), smoothstep(.1, .62, y)); c = mix(c, vec3(.150, .138, .265), smoothstep(.62, 1., y)); vec3 d = mix(vec3(1., .80, .62), vec3(.98, .70, .64), smoothstep(.30, .62, y)); d = mix(d, vec3(.60, .62, .88), smoothstep(.55, 1.05, y)); gl_FragColor = vec4(mix(c, d, uDawn), 0.); }' })); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

const town = new THREE.Group(); scene.add(town); const corner = around(); town.add(shop(), corner); const keeper = cat(); const CAT = { x: 2.1, y: 0.16, z: -1.66 }; keeper.group.position.set(CAT.x, CAT.y, CAT.z); keeper.group.scale.setScalar(1.28); town.add(keeper.group);
const wet = rain(phone ? 700 : 1100); scene.add(wet); const specks = air(); scene.add(specks.mesh); const bow = rainbow(); scene.add(bow);
const mirror = new THREE.WebGLRenderTarget(4, 4, { colorSpace: THREE.NoColorSpace }); const under = new THREE.PerspectiveCamera(); const view = new THREE.Matrix4(); const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
const floor = ground(mirror.texture, view); scene.add(floor);

// ---- the camera --------------------------------------------------------------------------------------------------------------------
// how far, how high, and what it looks at; upright, and then lying down
const SHOTS = { far: [[22, 8.6, 0.25, 1.95], [24.5, 8.4, -0.2, 2.1]], near: [[18.6, 7.4, 0.15, 1.35], [17, 6.6, 0.1, 1.55]], sign: [[22, 7.4, 0.2, 1.75], [19.5, 6.4, 0.1, 2.2]], dawn: [[26.5, 8.6, 0.2, 2.2], [24, 7.4, 0.1, 2.6]] };
let dpr = Math.min(devicePixelRatio || 1, phone ? 1.75 : 2); const look = new THREE.Vector3(); const ahead = new THREE.Vector3(); let turn = 0; let want = 0; let shot = 'far'; const cam = [...SHOTS.far[upright() ? 0 : 1]];
function pose() { const t = U.uTime.value; const a = (upright() ? 0.05 : 0.14) + turn + Math.sin(t * 0.1) * 0.03; look.set(cam[2], cam[3], 0); camera.position.set(look.x + Math.sin(a) * cam[0], cam[1], Math.cos(a) * cam[0]); camera.lookAt(look); camera.updateMatrixWorld(); }
function resize() { const tall = upright(); renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = tall ? 40.5 : Math.max(35, 60 / camera.aspect); camera.updateProjectionMatrix(); const w = Math.round(innerWidth * dpr); const h = Math.round(innerHeight * dpr); post.resize(w, h); mirror.setSize(w >> 1, h >> 1); specks.px.value = h / (2 * Math.tan(camera.fov * Math.PI / 360)); }
addEventListener('resize', resize); resize();

// ---- words, and things to press -------------------------------------------------------------------------------------------------------
const line = $('say'); let hush = 0; function say(text, s = 0) { line.textContent = text; line.classList.add('on'); hush = s; } const quiet = () => { line.classList.remove('on'); hush = 0; };
const tray = $('tray'); const cards = {}; for (const k of Object.keys(FOOD)) { const b = document.createElement('button'); b.dataset.food = k; b.setAttribute('aria-label', FOOD[k].name); b.append(picture(document.createElement('canvas'), k)); b.addEventListener('click', () => pick(k)); tray.append(b); cards[k] = b; }
const bubble = $('want'); const wish = bubble.querySelector('canvas'); const ringing = $('ring');

// ---- the night -----------------------------------------------------------------------------------------------------------------------
const NAME = { bear: '小熊', rabbit: '小兔', fox: '小狐狸', frog: '小青蛙' };
const COMES = { bear: '叮咚！小熊来躲雨了。', rabbit: '小兔顶着叶子跑来了。', fox: '小狐狸的尾巴都湿透了。', frog: '小青蛙才不怕雨，它只是饿了。' };
const YUM = { bear: (v) => `呼，呼，真好${v}！`, rabbit: () => '肚子暖乎乎的。', fox: (v) => `好${v}！尾巴都干了。`, frog: (v) => `呱呱，真好${v}！` };
const ROW = { bear: [-1.5, 1.35], rabbit: [-0.62, 1.5], fox: [0.2, 1.3], frog: [1.02, 1.5], duckling: [1.62, 1.68], mother: [2.1, 1.3] }; const ASK = [-0.35, 2.95];
let guests = []; let asking = null; let chosen = null; let patience = 0; let lights = 0; let calling = false; let sign = 1; let dawn = 0; let wetness = 1; let nights = 0; let over = false; const flying = []; const tmp = new THREE.Vector3();
function enter(who, x, z) { const g = guest(who, who === 'duckling' ? 0.82 : who === 'bear' ? 1.3 : 1.22); g.x = x; g.z = z; scene.add(g.group); guests.push(g); g.step(0, U.uTime.value); return g; }
const far = () => (upright() ? 5.2 : 10.2);
function pick(k) { if (asking) { chosen = k; patience = 0; } }
const heart = (g, n = 4) => { for (let i = 0; i < n; i++) specks.add(HEART, g.x + (Math.random() - 0.5) * 0.7, g.tall * g.size + Math.random() * 0.2, g.z + 0.25, { vx: (Math.random() - 0.5) * 0.5, vy: 0.6 + Math.random() * 0.5, life: 1.3 + Math.random() * 0.6, size: 0.30 + Math.random() * 0.14 }); };
function serve(k, g) { const m = model(k); scene.add(m); flying.push({ m, t: 0, g, a: new THREE.Vector3(1.7, 1.5, -0.6) }); keeper.hop = 1; sound.whoosh(); }
function take(m, g) { scene.remove(m); g.group.add(m); m.position.set(0, g.who === 'frog' ? 0.44 : 0.46, 0.46); m.scale.setScalar(1); g.held = m; g.warm = true; g.cold = false; g.jump(3); heart(g, 5); sound.yes(guests.length - 1); sound.voice(g.who, 0.10); }

function* night() {
  over = false; nights++; const order = ['bear', 'rabbit', 'fox', 'frog']; const foods = ['bun', 'milk', 'rice', 'soup']; if (nights > 1) foods.sort(() => Math.random() - 0.5); const skip = +(params.get('act') || 0); sound.music(true); $('title').classList.add('gone'); shot = 'near';
  for (const [i, who] of order.entries()) {
    if (nights === 1 && i < skip) { const g = guests.find((q) => q.who === who) || enter(who, 0, 0); [g.x, g.z] = ROW[who]; g.warm = g.sheltered = true; g.cold = false; const m = model(foods[i]); g.group.add(m); m.position.set(0, 0.46, 0.46); g.held = m; continue; }
    const g = guests.find((q) => q.who === who) || enter(who, i % 2 ? far() : -far(), 3.1); sound.chime(); say(COMES[who]); g.go(...ASK, upright() ? 2.2 : 3.2); yield () => !g.to; g.jump(2); yield 0.9;
    const k = foods[i]; ask(g, k); say(`${NAME[who]}${FOOD[k].verb}${FOOD[k].name}。`); sound.voice(who); tray.classList.add('on');
    for (;;) { yield () => chosen; if (chosen === k) break; chosen = null; g.shake = 1; sound.no(); say('不是这个哦，再看看。'); patience = 4; yield 0.7; }
    answered(); serve(k, g); quiet(); yield () => g.warm; sound.munch(); say(YUM[who](FOOD[k].verb[1]), 2.6); yield 2.0; g.sheltered = true; g.go(...ROW[who]); yield 1.0;
  }
  // the one who does not want anything to eat
  yield 0.6; const d = enter('duckling', far(), 3.1); d.sad = true; say('咦，小鸭子怎么哭了？'); d.go(...ASK, upright() ? 1.7 : 3); yield () => !d.to; sound.voice('duckling'); yield 1.0; ask(d, 'mother'); say('它什么都不想吃。它想妈妈。'); for (let k = 0; k < 2; k++) { yield 1.4; sound.voice('duckling', 0.1); } yield 0.6;
  answered(); shot = 'sign'; say('点亮招牌，妈妈就能看见了。'); calling = true; lights = 0; yield 0.4;
  for (let n = 1; n <= 3; n++) { yield () => lights >= n; sign = 1 + n * 0.12; sound.lit(n); burst(n); patience = 0; say(['再亮一点！', '再亮一点点！', '看，谁来了？'][n - 1]); }
  calling = false; yield 1.1; const m = enter('mother', far(), 3.4); sound.voice('mother'); m.go(ASK[0] + 0.85, 3.0, upright() ? 2.6 : 4.4); d.sad = false; d.face = 0.9; d.jump(3); yield 0.7; d.jump(3); sound.voice('duckling', 0.1); yield () => !m.to; m.sheltered = true; d.go(ASK[0] + 0.36, 3.15, 2); m.face = -0.3; yield () => !d.to; d.face = 0.5; d.warm = m.warm = true; d.cold = m.cold = false; heart(d, 8); heart(m, 6); sound.yes(4); say('妈妈！'); d.jump(3); yield 0.5; d.jump(2.6); yield 2.4;
  sign = 1.08; d.face = m.face = 0; d.go(...ROW.duckling); m.go(...ROW.mother); yield () => !d.to && !m.to; yield 0.4;
  // morning
  shot = 'dawn'; line.classList.add('high'); wetness = 0; sound.rain(0); say('听，雨停了。', 3.4); yield 3.2; dawn = 1; sound.birds(); yield 1.6; say('天亮了，彩虹也来看大家。', 4.2); sound.bells([60, 64, 67, 72, 76, 79, 84], 0.13, 0.12); for (let k = 0; k < 6; k++) { for (const [i, g] of guests.entries()) if ((i + k) % 2) g.jump(2.6); keeper.hop = 1; yield 0.7; }
  sound.birds(); for (const g of guests) heart(g, 3); say('谢谢你，小店员。'); over = true; yield 2.5; $('again').hidden = false;
}
function ask(g, k) { asking = { g, k }; chosen = null; patience = 0; picture(wish, k); bubble.classList.add('on'); sound.pop(); }
function answered() { asking = null; chosen = null; bubble.classList.remove('on'); tray.classList.remove('on'); for (const c of Object.values(cards)) c.classList.remove('hint'); }
function burst(n) { for (let i = 0; i < 7 + n * 3; i++) { const x = 0.2 + (Math.random() - 0.5) * 6; specks.add(STAR, x, 3.9 + Math.random() * 0.8, 0.5, { vx: (x - 0.2) * 0.25, vy: 1.4 + Math.random() * 1.4, vz: 0.6, life: 1.3 + Math.random() * 0.5, size: 0.26 + Math.random() * 0.2, pull: 1.6 }); } }
function clean() { for (const g of guests) scene.remove(g.group); guests = []; answered(); quiet(); line.classList.remove('high'); calling = false; sign = wetness = 1; dawn = 0; sound.rain(1); $('again').hidden = true; tell = null; }
$('again').addEventListener('click', () => { clean(); enter('bear', -far(), 3.1); begin(); });

// a story is a list of things to do, with a wait between one and the next: so many seconds, or until something is so
let tell = null; let rest = null; function begin() { tell = night(); rest = null; }
function on(dt) { if (!tell) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tell.next(); if (r.done) tell = null; else rest = r.value; }

function world(dt) {
  const t = (U.uTime.value += dt); turn += (want - turn) * Math.min(1, dt * 4); const aim = SHOTS[shot][upright() ? 0 : 1]; for (let i = 0; i < 4; i++) cam[i] += (aim[i] - cam[i]) * (1 - Math.exp(-dt * 1.5)); if (hush > 0 && (hush -= dt) <= 0) quiet(); on(dt); patience += dt;
  U.uSign.value += ((sign + (calling ? Math.sin(t * 4) * 0.06 : 0)) - U.uSign.value) * Math.min(1, dt * 4); U.uShop.value += (1 + (sign - 1) * 0.6 - U.uShop.value) * Math.min(1, dt * 4); U.uDawn.value += Math.sign(dawn - U.uDawn.value) * Math.min(Math.abs(dawn - U.uDawn.value), dt * (dawn ? 0.22 : 2)); U.uRain.value += Math.sign(wetness - U.uRain.value) * Math.min(Math.abs(wetness - U.uRain.value), dt * 0.4); wet.visible = U.uRain.value > 0.01; bow.visible = U.uDawn.value > 0.05;
  keeper.hop = Math.max(0, (keeper.hop || 0) - dt * 2.4); keeper.group.rotation.y = Math.sin(t * 0.7) * 0.12; keeper.group.position.y = CAT.y + Math.abs(Math.sin(t * 1.6)) * 0.015 + Math.sin(keeper.hop * Math.PI) * 0.3; keeper.smile(keeper.hop > 0 || over);
  for (const g of guests) {
    g.step(dt, t, (q) => { if (q.z > 2) { sound.splash(q.who === 'duckling' ? 0.5 : 1); for (let i = 0; i < 2; i++) specks.add(DROP, q.x + (Math.random() - 0.5) * 0.4, 0.1, q.z + 0.2, { vx: (Math.random() - 0.5) * 1.2, vy: 1.3, life: 0.45, size: 0.13, pull: 6 }); } });
    if (g.warm && g.held && U.uDawn.value < 0.5) { g.puffs = (g.puffs || Math.random()) - dt; if (g.puffs <= 0) { g.puffs = 0.7 + Math.random() * 0.5; specks.add(STEAM, g.x + (Math.random() - 0.5) * 0.15, 0.85 * g.size, g.z + 0.55, { vy: 0.35, life: 1.5, size: 0.32 }); } }
    if (g.sad) { g.tears = (g.tears || 0.3) - dt; if (g.tears <= 0) { g.tears = 0.42; const s = Math.random() < 0.5 ? -1 : 1; specks.add(DROP, g.x + s * 0.17, 0.98 * g.size, g.z + 0.42, { vx: s * 0.5, vy: 0.9, life: 0.8, size: 0.20, pull: 4 }); } }
  }
  for (let i = flying.length - 1; i >= 0; i--) { const f = flying[i]; f.t = Math.min(1, f.t + dt / 0.95); const e = f.t * f.t * (3 - 2 * f.t); tmp.set(f.g.x, 0.46 * f.g.size, f.g.z + 0.5); f.m.position.lerpVectors(f.a, tmp, e); f.m.position.y += Math.sin(e * Math.PI) * 1.5; f.m.scale.setScalar(1.5 - 0.25 * f.t); f.m.rotation.y += dt * 5; if (Math.random() < dt * 22) specks.add(STAR, f.m.position.x, f.m.position.y, f.m.position.z, { vy: 0.2, life: 0.6, size: 0.16 }); if (f.t >= 1) { flying.splice(i, 1); f.m.rotation.y = 0; take(f.m, f.g); } }
  specks.step(dt); if (asking) for (const [k, b] of Object.entries(cards)) b.classList.toggle('hint', k === asking.k && patience > 7);
  if (auto) { if (!tell && !over && t > 2.5) begin(); if (asking && FOOD[asking.k] && patience > 2.2 && !chosen) pick(asking.k); if (calling && patience > 2.2) { patience = 0; lights++; } }
}
function place(node, x, y, z) { tmp.set(x, y, z).project(camera); node.style.transform = `translate(${((tmp.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px,${((0.5 - tmp.y * 0.5) * innerHeight).toFixed(1)}px)`; }
function frame() {
  pose(); scene.updateMatrixWorld(); if (asking) place(bubble, asking.g.x + (asking.g.cover && asking.g.dry > 0.5 ? 0.95 : 0), (asking.g.tall + 0.22) * asking.g.size, asking.g.z); ringing.classList.toggle('on', calling); if (calling) place(ringing, 0.2, 3.86, 0.3);
  camera.getWorldDirection(ahead); under.position.copy(camera.position); under.position.y *= -1; under.up.set(0, -1, 0); under.lookAt(camera.position.x + ahead.x, -(camera.position.y + ahead.y), camera.position.z + ahead.z); under.projectionMatrix.copy(camera.projectionMatrix); under.updateMatrixWorld(); under.matrixWorldInverse.copy(under.matrixWorld).invert(); view.copy(bias).multiply(under.projectionMatrix).multiply(under.matrixWorldInverse);
  const rainy = wet.visible; floor.visible = wet.visible = specks.mesh.visible = corner.userData.base.visible = false; renderer.setRenderTarget(mirror); renderer.clear(); renderer.render(scene, under); floor.visible = specks.mesh.visible = corner.userData.base.visible = true; wet.visible = rainy; post.draw(scene, camera); sound.tick(over ? 0.7 : 0.55);
}

// ---- a finger -----------------------------------------------------------------------------------------------------------------------
/** Is a finger on the box from a to b? */
function onBox(x, y, a, b, room = 14) { let x0 = 1e9; let x1 = -1e9; let y0 = 1e9; let y1 = -1e9; for (const px of [a[0], b[0]]) for (const py of [a[1], b[1]]) { tmp.set(px, py, (a[2] + b[2]) / 2).project(camera); const sx = (tmp.x * 0.5 + 0.5) * innerWidth; const sy = (0.5 - tmp.y * 0.5) * innerHeight; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); } return x > x0 - room && x < x1 + room && y > y0 - room && y < y1 + room; }
const ray = new THREE.Raycaster(); const flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); const hit = new THREE.Vector3();
function tap(x, y) {
  if (!tell && !over) { begin(); return; }
  if (calling && onBox(x, y, [-3.4, 3.2, 0.3], [3.8, 4.6, 0.3], 24)) { lights++; return; }
  const near = [...guests].sort((a, b) => b.z - a.z).find((g) => onBox(x, y, [g.x - 0.45, 0, g.z], [g.x + 0.45, g.tall * g.size, g.z], 8)); if (near) { near.jump(3.4); sound.voice(near.who); if (near.warm) heart(near, 2); return; }
  if (onBox(x, y, [1.5, 1.0, -1.6], [2.7, 2.1, -1.6], 6)) { keeper.hop = 1; sound.voice('cat'); return; }
  ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), camera); if (ray.ray.intersectPlane(flat, hit) && hit.z > 2 && hit.z < 5.2) { sound.plip(); for (let i = 0; i < 6; i++) specks.add(DROP, hit.x, 0.05, hit.z, { vx: Math.cos(i) * 0.9, vy: 1.4 + Math.random() * 0.6, vz: Math.sin(i) * 0.6, life: 0.55, size: 0.15, pull: 6 }); }
}
let held = null; el.addEventListener('pointerdown', (e) => { sound.wake(); if (!held) held = { id: e.pointerId, x: e.clientX, x0: e.clientX, y0: e.clientY, drag: false }; });
el.addEventListener('pointermove', (e) => { if (!held || e.pointerId !== held.id) return; if (Math.hypot(e.clientX - held.x0, e.clientY - held.y0) > 12) held.drag = true; if (held.drag) want = Math.max(-0.75, Math.min(0.75, want - (e.clientX - held.x) / innerWidth * 1.6)); held.x = e.clientX; });
addEventListener('pointerup', (e) => { if (!held || e.pointerId !== held.id) return; const h = held; held = null; if (!h.drag) tap(e.clientX, e.clientY); }); addEventListener('pointercancel', () => { held = null; });
const button = $('note'); let off = false; function toggle() { off = !off; sound.wake(); sound.mute(off); button.classList.toggle('off', off); button.setAttribute('aria-pressed', String(!off)); } button.addEventListener('click', toggle);
addEventListener('keydown', (e) => { if (e.repeat) return; if (e.code === 'KeyM') toggle(); const n = '1234'.indexOf(e.key); if (n >= 0) pick(Object.keys(FOOD)[n]); if (e.code === 'Space' || e.code === 'Enter') { if (document.activeElement?.tagName === 'BUTTON') return; if (!tell && !over) { sound.wake(); begin(); } else if (calling) lights++; } });

enter('bear', -0.75, 3.1).face = 0.25; if (params.get('act') === '5') { nights = 0; for (const who of ['duckling', 'mother']) enter(who, ...ROW[who]); for (const g of guests) { g.warm = g.sheltered = true; g.cold = false; if (ROW[g.who]) [g.x, g.z] = ROW[g.who]; } for (const who of ['rabbit', 'fox', 'frog']) { const g = enter(who, ...ROW[who]); g.warm = g.sheltered = true; g.cold = false; } dawn = 1; U.uDawn.value = 1; U.uRain.value = wetness = 0; shot = 'dawn'; over = true; $('title').classList.add('gone'); $('again').hidden = false; }
let last = 0; let slow = 0; let count = 0;
function tick(ms) { requestAnimationFrame(tick); const dt = Math.min(0.05, last ? (ms - last) / 1000 : 0.016); if (last && ms - last < 250 && !params.has('still')) { slow += ms - last; if (++count === 60) { if (slow / 60 > 27 && dpr > 0.75) { dpr = Math.max(0.75, dpr - 0.25); resize(); } slow = count = 0; } } last = ms; world(dt); frame(); }
requestAnimationFrame(tick);
window.__WALK__ = { info: renderer.info, step: world, pick, tap, begin, sound, get guests() { return guests; }, get asking() { return asking?.k; }, get calling() { return calling; }, get over() { return over; }, light() { lights++; }, set turn(v) { turn = want = v; } };
