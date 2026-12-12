// 《转一转，江南》 - a music box on a warm table. Wind it, and it plays; turn it, and a boat with a child in it goes along the river round its foot, to his grandmother's door. After a wish shown on X; the code and the drawing are our own.
import * as THREE from 'three';
import { U, V, Kit, LIGHT, R, rnd, pick, put, PLAIN, WOOD, GLAZE, TABLE } from './kit.js';
import { fan } from './fan.js';
import { town, water, bowl, boat, granny, around, onScreen, RIVER, LAMP, BRIDGE, DOOR, GRAN } from './town.js';
import { lens } from './post.js';
import { bits, SPARK, HEART, ZED, NOTE } from './fx.js';
import * as sound from './sound.js';

const q = new URLSearchParams(location.search); const auto = q.has('auto'); const $ = (id) => document.getElementById(id); const canvas = $('c'); const soft = (t) => t * t * (3 - 2 * t); const any = (a, b) => a + Math.random() * (b - a); const mix = (a, b, t) => a + (b - a) * t; const upright = () => innerHeight > innerWidth;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('still') }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
const scene = new THREE.Scene(); const spin = new THREE.Group(); scene.add(spin); const RIM = 3.02;
// ---- what goes round ------------------------------------------------------------------------------------------------------------------------------------
spin.add(town(), water()); const leaf = fan(); leaf.position.set(-0.22, 0.34, -0.42); leaf.rotation.x = -0.05; spin.add(leaf); const dish = bowl(); dish.position.set(-1.95, -0.95, 4.35); dish.scale.setScalar(1.75); scene.add(dish); const craft = boat(); spin.add(craft.group);
{ const k = new Kit(); k.add(new THREE.CylinderGeometry(0.20, 0.30, 0.10, 8), 0x8a4a2c, put(-0.22, 0.05, -0.46), WOOD); k.add(new THREE.CylinderGeometry(0.10, 0.16, 0.22, 8), 0x8a4a2c, put(-0.22, 0.18, -0.46), WOOD); spin.add(k.mesh()); }
// ---- the box ---------------------------------------------------------------------------------------------------------------------------------------------
const box = new THREE.Group(); scene.add(box);
{ const k = new Kit(); const ring = (r0, r1, y0, y1, c, w) => k.add(new THREE.CylinderGeometry(r1, r0, y1 - y0, 96, 1, true), c, put(0, (y0 + y1) / 2, 0), w); const brass = (r, y, t) => k.add(new THREE.TorusGeometry(r, t, 8, 110).rotateX(Math.PI / 2), 0xd8a850, put(0, y, 0), GLAZE);
  ring(3.30, 3.24, -0.95, -0.74, 0x7a3420, WOOD); k.add(new THREE.RingGeometry(3.02, 3.24, 96).rotateX(-Math.PI / 2), 0x8a3e26, put(0, -0.74, 0), WOOD); ring(3.02, 3.02, -0.74, -0.10, 0xefdfc6, GLAZE); ring(RIM, RIM + 0.07, -0.10, 0.0, 0x8a3e26, WOOD); brass(3.06, -0.11, 0.028); brass(3.04, -0.73, 0.034); k.add(new THREE.RingGeometry(RIM - 0.03, RIM + 0.07, 96).rotateX(-Math.PI / 2), 0xc8963f, put(0, 0.004, 0), GLAZE);
  for (let i = 0; i < 36; i++) { const a = i / 36 * 6.2832; const at = (u, v) => { const t = a + u / 3.02; return V(Math.sin(t) * 3.032, -0.42 + v, Math.cos(t) * 3.032); }; const n = V(Math.sin(a), 0, Math.cos(a)); const arc = (u0, v0, r, a0, a1, w) => { const p = []; for (let j = 0; j <= 8; j++) { const t = a0 + (a1 - a0) * j / 8; p.push(at(u0 + Math.cos(t) * r, v0 + Math.sin(t) * r)); } k.tube(p, p.map(() => w), 0xc05a3c, PLAIN, 5); }; if (i % 2) { for (const s of [0.14, 0.09, 0.045]) arc(0, -0.05, s, 0, Math.PI, 0.012); arc(-0.17, -0.05, 0.075, 0.2, Math.PI, 0.012); arc(0.17, -0.05, 0.075, 0, Math.PI - 0.2, 0.012); k.tube([at(-0.26, -0.055), at(0.26, -0.055)], [0.012, 0.012], 0xc05a3c, PLAIN, 5); } else { for (let j = 0; j < 5; j++) { const t = j * 1.2566 + 1.57; k.ball(...at(Math.cos(t) * 0.062, Math.sin(t) * 0.062).toArray(), 0.046, 0xd2553c, PLAIN, 1, [1, 1, 1], 8); } k.ball(...at(0, 0).addScaledVector(n, 0.03).toArray(), 0.032, 0xe0a848, PLAIN, 1, [1, 1, 1], 8); } }
  box.add(k.mesh()); }
// the winding key
const key = new THREE.Group(); { const k = new Kit(); k.add(new THREE.CylinderGeometry(0.05, 0.05, 0.34, 10).rotateX(Math.PI / 2), 0xd8a850, put(0, 0, 0.17), GLAZE); k.add(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 20).rotateX(Math.PI / 2), 0xd8a850, put(0, 0, 0.02), GLAZE); for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(0.13, 0.042, 8, 22), 0xd8a850, put(s * 0.15, 0, 0.36, [1.15, 0.9, 0.8]), GLAZE); key.add(k.mesh()); key.position.set(Math.sin(0.52) * 3.05, -0.43, Math.cos(0.52) * 3.05); key.rotation.y = 0.52; box.add(key); }
const MIR = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, colorSpace: THREE.NoColorSpace });
const lacquer = new THREE.Mesh(new THREE.CircleGeometry(RIM, 96).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { ...U, uM: { value: MIR.texture }, uRes: { value: new THREE.Vector2() }, uTurn: { value: 0 } }, vertexShader: 'varying vec3 vP; varying vec2 vO; void main() { vP = (modelMatrix * vec4(position, 1.)).xyz; vO = position.xz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }', fragmentShader: `varying vec3 vP; varying vec2 vO; uniform sampler2D uM; uniform vec2 uRes; uniform float uTurn; ${LIGHT}
  void main() { if (uFlip < 0.) discard; if (uPass > .5) { gl_FragColor = vec4(1.); return; } vec2 p = mat2(cos(uTurn), sin(uTurn), -sin(uTurn), cos(uTurn)) * vP.xz; float r = length(p); vec3 b = mix(vec3(.20, .085, .075), vec3(.15, .055, .055), fbm(vec3(p * 2., 1.)));
    // waves of gold, like the scales of a fish
    vec2 g = p / .34; float d = 9.; for (int j = 0; j < 3; j++) { vec2 c = vec2(floor(g.x + .5), floor(g.y * 2.) * .5 + float(j) * .5); c.x = floor(g.x + .5 * mod(floor(c.y * 2. + .5), 2.)) + .5 - .5 * mod(floor(c.y * 2. + .5), 2.); float l = length(g - c); if (l < .58 && g.y <= c.y + .58) { d = min(d, l); break; } } float ln = min(abs(d - .52), min(abs(d - .36), abs(d - .20))); float gold = smoothstep(.030, .012, ln) * .26; gold = max(gold * smoothstep(2.62, 2.55, r), smoothstep(.016, .008, abs(r - 2.72)) * .8); gold = max(gold, smoothstep(.012, .006, abs(r - 2.80)) * .6); b = mix(b, vec3(.86, .58, .26), gold);
    vec3 c = lit(b, vec3(0., 1., 0.), vP, .2); vec3 E = normalize(cameraPosition - vP); float fr = .20 + .55 * pow(1. - E.y, 3.); vec2 uv = gl_FragCoord.xy / uRes; vec3 m = texture2D(uM, uv).rgb * .6 + (texture2D(uM, uv + vec2(.003, .0)).rgb + texture2D(uM, uv - vec2(.003, .0)).rgb) * .2; c += m * fr * vec3(1., .86, .78); gl_FragColor = vec4(c, 1.); }` })); lacquer.position.y = 0.002; box.add(lacquer);
// ---- the table and what stands on it ---------------------------------------------------------------------------------------------------------------------
let table = null; { const k = new Kit(); k.add(new THREE.PlaneGeometry(70, 60).rotateX(-Math.PI / 2), 0xffffff, put(0, -0.95, -14), TABLE); const m = k.mesh(); scene.add(m); table = m; scene.add(around()); }
// ---- petals ----------------------------------------------------------------------------------------------------------------------------------------------
const petals = Array.from({ length: 18 }, () => { const k = new Kit(); k.fan([V(0, 0, 0), V(0.05, 0.02, 0.03), V(0.055, 0.02, 0.10), V(0, 0.0, 0.13), V(-0.055, 0.02, 0.10), V(-0.05, 0.02, 0.03)], V(0, 1, 0), pick([0xd9443a, 0xe86a58, 0xf2b09a]), [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5], PLAIN); const m = k.mesh(); scene.add(m); return { m, x: R(-2.6, 3.0), z: R(-0.6, 1.8), y: R(0, 1), v: R(0.06, 0.12), a: R(0, 6.28) }; });

const specks = bits(200); scene.add(specks.mesh);
const gran = granny(); gran.group.scale.setScalar(1.1); gran.group.visible = false; spin.add(gran.group);
/** Where the plum branch hangs lowest, on the fan. */
const TIP = V(2.42, 1.32, 0.46);

const film = lens(renderer); const camera = new THREE.PerspectiveCamera(24, 1, 1, 120); let W = 1; let H = 1; let most = 1.5;
function size() { W = innerWidth; H = innerHeight; const dpr = Math.min(devicePixelRatio || 1, q.has('still') ? 3 : most); const w = Math.round(W * dpr); const h = Math.round(H * dpr); renderer.setPixelRatio(1); renderer.setSize(w, h, false); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; film.resize(w, h, h * 0.009); MIR.setSize(Math.round(w * 0.6), Math.round(h * 0.6)); lacquer.material.uniforms.uRes.value.set(w, h); camera.aspect = W / H; camera.updateProjectionMatrix(); }
addEventListener('resize', size); size();
// the shadows are drawn again only when something that casts them has moved
const SH = new THREE.WebGLRenderTarget(1024, 1024, { depthTexture: new THREE.DepthTexture(1024, 1024, THREE.FloatType) }); SH.depthTexture.minFilter = SH.depthTexture.magFilter = THREE.NearestFilter; const shCam = new THREE.OrthographicCamera(-6.2, 6.2, 5.6, -5.6, 1, 40); shCam.position.copy(U.uL.value).multiplyScalar(18).add(V(0.4, 0, -0.8)); shCam.lookAt(0.4, 0, -0.8); shCam.updateMatrixWorld(); U.uShM.value.multiplyMatrices(shCam.projectionMatrix, shCam.matrixWorldInverse);

// ---- the boat stays in front, and the river goes round under it -------------------------------------------------------------------------------------------
const TH = []; for (let i = 0; i <= 200; i++) { const p = RIVER.getPointAt(i / 200); TH.push(Math.atan2(p.x, p.z)); }
function fOf(th) { if (th <= TH[0]) return 0; if (th >= TH[200]) return 1; let i = 0; while (TH[i + 1] < th) i++; return (i + (th - TH[i]) / (TH[i + 1] - TH[i])) / 200; }
const thB = Math.atan2(BRIDGE.x, BRIDGE.z);
/** How far round the box is turned, for each place the story stops at. */
const STOP = { cover: 0.1, home: 1.48, lamp: 0.62, under: -(thB - 0.48), out: -(thB + 0.36), end: -0.98 };

// ---- the camera ------------------------------------------------------------------------------------------------------------------------------------------
let time = 0; let turn = Number(q.get('turn') || STOP.cover); let speed = 0; let vel = 0; let hold = null; let glideTo = null; let lane = null;
const view = { k: 0 }; const aim = { k: 0 };
function look() { const up = upright(); const k = view.k; const a = Math.sin(time * 0.2) * 0.02; const D = up ? mix(32, 13, k) : mix(21, 12, k); const E = up ? mix(0.42, 0.25, k) : mix(0.34, 0.24, k); const T = up ? V(0, mix(0.72, 0.95, k), mix(0, 1.7, k)) : V(mix(-1.7, -2.2, k), mix(1.35, 0.80, k), mix(0, 1.5, k)); camera.position.set(T.x + Math.sin(a) * Math.cos(E) * D, T.y + Math.sin(E) * D, T.z + Math.cos(a) * Math.cos(E) * D); camera.lookAt(T); camera.updateMatrixWorld(); }
function spot(p) { const v = p.clone().project(camera); return [(v.x * 0.5 + 0.5) * W, (0.5 - v.y * 0.5) * H]; }
const at = (o, p = V()) => o.localToWorld(p.clone());

// ---- words, and things to press --------------------------------------------------------------------------------------------------------------------------
const line = $('say'); let hush = 0; function say(text, s = 0) { line.textContent = text; line.classList.add('on'); hush = s; } const quiet = () => { line.classList.remove('on'); hush = 0; };
let goal = null; let patience = 0; let wait = 0.5;
function* press(where, w = 1.0) { goal = where; patience = 0; wait = w; yield () => !goal; sound.pop(); }
function* tween(T, f) { let t = 0; let was = time; while (t < 1) { t = Math.min(1, t + (time - was) / T); was = time; f(t); yield 0.001; } }
const love = (p, n = 5) => { for (let i = 0; i < n; i++) specks.add(HEART, p.x + any(-0.15, 0.15), p.y + any(0.05, 0.2), p.z + any(-0.05, 0.1), { vx: any(-0.1, 0.1), vy: any(0.2, 0.4), life: any(1.4, 2.2), size: 0.16 }); };
const spark = (p, n = 12, v = 0.6, col) => { for (let i = 0; i < n; i++) { const a = any(0, 6.28); specks.add(SPARK, p.x, p.y, p.z, { vx: Math.cos(a) * v, vy: Math.sin(a) * v + 0.3, vz: any(-0.2, 0.2), pull: 0.8, life: any(0.7, 1.3), size: any(0.08, 0.14), ...(col ? { col } : {}) }); } };
// where things are, as the story needs them
const keyAt = () => at(key, V(0, 0, 0.36)); const kidAt = () => at(craft.child, V(0, 0.24, 0.02)); const lampAt = () => at(spin, LAMP); const tipAt = () => at(leaf, TIP); const doorAt = () => at(spin, DOOR); const granAt = () => at(gran.group, V(0, 0.34, 0)); const moonAt = () => onScreen(1.30, 0.875); const rimAt = () => V(0, -0.30, RIM + 0.10); const dishAt = () => at(dish, V(0, 0.26, 0));

// ---- what it does ------------------------------------------------------------------------------------------------------------------------------------------
let wound = 0; let spring = 0; let duck = 0; let hop = 0; let sleep = 0; let waving = 0; let walk = -1;
/** One turn of the key. */
function* wind(i) { sound.wind(i); const a = wound; yield* tween(0.45, (t) => { wound = a + soft(t) * 2.1; }); spark(keyAt(), 6, 0.4); }
/** Turning the box, by a finger or by itself, between two stops: the hint shows until it is done. */
function* travel(to) { lane = { a: turn, b: to }; goal = rimAt; patience = 0; wait = 1.2; yield () => Math.abs(turn - to) < 0.003; turn = to; lane = null; goal = null; glideTo = null; speed = 0; }
function* swing(to) { glideTo = to; yield () => glideTo === null; }

// ---- the story, told a piece at a time ---------------------------------------------------------------------------------------------------------------------
let over = false; let rounds = 0; let tale = null; let rest = null;
function first() { turn = STOP.cover; speed = vel = 0; glideTo = null; lane = null; spring = 0; wound = 0; duck = sleep = waving = 0; walk = -1; aim.k = 0; U.uDusk.value = 0; U.uWake.value = 1; U.uMoon.value = 0; U.uLamp.value.set(0, 0, 0); gran.group.visible = false; craft.sprig.visible = false; sound.speed(0); sound.dark(0); sound.again(); }
function* tell() {
  over = false; const again = rounds++ > 0; const skip = again ? 0 : +(q.get('act') || 0); $('title').classList.add('gone'); goal = null;
  if (again) { yield* tween(0.9, (t) => { film.fade.value = 1 - soft(t); }); first(); yield 0.2; yield* tween(1, (t) => { film.fade.value = soft(t); }); }
  aim.k = 0.4;
  if (skip < 2) {
    yield 0.8; say('八音盒里，藏着一个江南小镇。'); yield 3.4; say('拧三下发条，听它唱歌。');
    for (let i = 0; i < 3; i++) { yield* press(keyAt, i ? 0.3 : 0.8); yield* wind(i); }
    spring = 1; say('叮——咚——小镇醒啦！'); yield 2.0; aim.k = 1; yield 1.0;
  } else { spring = 1; wound = 6.3; aim.k = 1; }
  if (skip < 3) {
    say('阿宝要划着小船，去外婆家。'); yield* swing(STOP.home); hop = 1; sound.giggle(); yield 1.6;
    say('转一转八音盒，小船就往前走。'); yield* travel(STOP.lamp);
    say('天快黑了，路灯还没亮。'); yield 2.6; say('点一点，点亮路灯。'); yield* press(lampAt); sound.ding(); yield* tween(0.6, (t) => { U.uLamp.value.x = soft(t); }); spark(lampAt(), 10, 0.5); say('路灯亮啦！'); yield 2.2;
  } else { turn = STOP.lamp; U.uLamp.value.x = 1; }
  if (skip < 4) {
    say('再转一转，接着走。'); yield* travel(STOP.under);
    say('前面的桥洞，好矮呀。'); yield 2.6; say('点点阿宝，让他低下头。'); yield* press(kidAt); sound.duck(); yield* tween(0.4, (t) => { duck = soft(t); }); say('低头——'); sound.swish(); yield* swing(STOP.out); yield* tween(0.4, (t) => { duck = 1 - soft(t); }); hop = 1; sound.giggle(); say('钻过去啦！'); yield 2.0;
  } else { turn = STOP.out; }
  if (skip < 5) {
    say('外婆家就在前面。'); yield* swing(STOP.end); yield 0.6;
    say('外婆家门口的梅花开了。'); yield 2.8; say('摘一枝，送给外婆。'); yield* press(tipAt); sound.pick(); petalsFrom(tipAt()); craft.sprig.visible = true; yield* tween(0.4, (t) => { craft.sprig.scale.setScalar(Math.max(0.01, soft(t))); }); yield 1.4;
    say('咚咚咚，敲敲门。'); yield* press(doorAt); sound.knock(); yield 0.9; yield* tween(0.5, (t) => { U.uLamp.value.y = soft(t); }); gran.group.visible = true; walk = 0; yield* tween(1.3, (t) => { walk = t; }); walk = -1; sound.hum(); say('“阿宝来啦！”'); waving = 1; yield 2.6; waving = 0; love(granAt(), 6); sound.chime(); say('“外婆，送你一枝梅花。”'); yield 3.2;
  } else { turn = STOP.end; craft.sprig.visible = true; craft.sprig.scale.setScalar(1); U.uLamp.value.y = 1; gran.group.visible = true; walk = -1; placeGran(1); }
  if (skip < 6) {
    say('太阳下山了。'); aim.k = upright() ? 0.3 : 0.12; yield* tween(5, (t) => { U.uDusk.value = soft(t); sound.dark(soft(t)); }); yield 0.4;
    say('月亮呢？点一点屏风。'); yield* press(moonAt); sound.twinkle(); yield* tween(1.4, (t) => { U.uMoon.value = soft(t); }); say('月亮出来啦。'); yield 3.0;
  } else { U.uDusk.value = 1; U.uMoon.value = 1; sound.dark(1); aim.k = upright() ? 0.3 : 0.12; }
  say('发条慢慢松了……'); yield* tween(7, (t) => { spring = 1 - soft(t); U.uWake.value = 1 - 0.7 * soft(t); }); spring = 0; yield 0.6;
  say('小镇睡着了。'); sleep = 1; yield 3.0; say('晚安，江南。'); yield 4.0; over = true; quiet(); yield 0.4; $('again').hidden = false;
}
const begin = () => { tale = tell(); rest = null; };
function on(dt) { if (!tale) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tale.next(); if (r.done) tale = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); begin(); });
function placeGran(t) { const a = V(2.22, 0.04, 0.30); gran.group.position.lerpVectors(a, GRAN, t); gran.group.position.y += Math.abs(Math.sin(t * Math.PI * 4)) * 0.03 * (t < 1 ? 1 : 0); gran.group.rotation.y = 1.15; }
/** A puff of petals from somewhere, as when a sprig is picked. */
function petalsFrom(p) { for (let i = 0; i < 6; i++) { const e = petals[i]; e.burst = { x: p.x, y: p.y, z: p.z, vx: any(-0.5, 0.5), vy: any(0.2, 0.7), vz: any(-0.2, 0.5), t: 0 }; } }

// ---- every frame -----------------------------------------------------------------------------------------------------------------------------------------
let notes = 0; let ticked = 0; let zed = 0; let shadowed = 99; let castAgain = true; const mark = $('ring'); const hand = $('hand'); first(); turn = Number(q.get('turn') || STOP.cover);
function step(dt) {
  time += dt; patience += dt; if (hush > 0 && (hush -= dt) <= 0) quiet(); on(dt); if (auto) { if (!tale && !over && time > 2) begin(); if (goal && patience > 1.4) { if (lane) glideTo = lane.b; goal = null; } }
  view.k += (aim.k - view.k) * Math.min(1, dt * 1.2);
  // the box, turning
  const was = turn;
  if (glideTo !== null) { const d = glideTo - turn; const v = Math.sign(d) * Math.min(Math.abs(d) * 2.2 + 0.08, 0.75); turn += v * dt; if (Math.abs(glideTo - turn) < 0.004 || Math.sign(glideTo - turn) !== Math.sign(d)) { turn = glideTo; glideTo = null; } }
  else if (!hold) { turn += speed * dt; speed *= Math.exp(-dt * (lane ? 3 : 0.9)); }
  if (lane) { const lo = Math.min(lane.a, lane.b); const hi = Math.max(lane.a, lane.b); if (turn <= lo) { turn = lo; speed = 0; } if (turn >= hi) { turn = hi; speed = 0; } if (!hold && Math.abs(turn - lane.b) < 0.03) turn = lane.b; if (!goal && glideTo === null && !hold) { goal = rimAt; patience = 0.6; } }
  vel += ((turn - was) / Math.max(dt, 1e-3) - vel) * Math.min(1, dt * 8); ticked += Math.abs(turn - was); if (ticked > 0.09) { ticked = 0; sound.detent(); }
  // the music box: it goes as fast as it is wound, and quicker while it turns
  const rate = spring * (1 + Math.min(1.4, Math.abs(vel) * 1.1)); sound.speed(rate); wound -= dt * rate * 0.18;
  key.children[0].rotation.z = -wound; notes += dt / 0.27 * rate; if (notes > 2) { notes -= 2; const a = any(-1.0, 1.0); specks.add(NOTE, Math.sin(a) * 3.15, 0.1, Math.cos(a) * 3.15, { vx: any(-0.12, 0.12), vy: any(0.35, 0.55), life: any(2.0, 2.8), size: any(0.30, 0.40), drag: 0.3 }); }
  // the boat: always at the front of the box
  const f = Math.max(0.015, Math.min(0.985, fOf(-turn))); const c = RIVER.getPointAt(f); const tg = RIVER.getTangentAt(f); craft.group.position.set(c.x, 0.075 + Math.sin(time * 1.3) * 0.008, c.z); craft.group.rotation.set(Math.sin(time * 1.1) * 0.03, Math.atan2(-tg.z, tg.x), 0);
  hop *= Math.exp(-dt * 3); const ch = craft.child; ch.position.y = 0.10 - 0.15 * duck + Math.abs(Math.sin(hop * 9)) * hop * 0.05; ch.rotation.x = 0.40 * duck + 0.25 * sleep * (1 + 0.05 * Math.sin(time)); ch.rotation.z = Math.sin(time * 1.7) * 0.04 * (1 - sleep);
  if (sleep && (zed -= dt) < 0) { zed = 2.0; const p = kidAt(); specks.add(ZED, p.x + 0.1, p.y + 0.1, p.z, { vx: 0.06, vy: 0.16, life: 2.6, size: 0.14, grow: 0.08 }); }
  // grandmother
  if (walk >= 0) placeGran(walk); gran.wave.rotation.z = waving ? 2.5 + Math.sin(time * 9) * 0.35 : gran.wave.rotation.z * Math.exp(-dt * 4);
  // petals: falling, or thrown up by a hand
  for (const p of petals) { if (p.burst) { const b = p.burst; b.t += dt; b.vy -= dt * 0.9; b.vx *= Math.exp(-dt); b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; p.m.position.set(b.x, b.y, b.z); p.m.rotation.set(time * 3 + p.a, p.a, time * 2); p.m.scale.setScalar(Math.min(1, (2.4 - b.t) * 2)); if (b.t > 2.4) p.burst = null; continue; } const k = (p.y + time * p.v) % 1; const x = p.x + Math.sin(time * 0.7 + p.a) * 0.25 - k * 0.5; const z = p.z + Math.cos(time * 0.6 + p.a) * 0.2; const y = 4.2 - k * 4.4; p.m.position.set(x, Math.hypot(x, z) < RIM ? Math.max(0.03, y) : y, z); p.m.rotation.set(time * 0.9 + p.a, p.a + time * 0.5, Math.sin(time + p.a)); p.m.scale.setScalar(Math.min(1, k * 8) * Math.min(1, (1 - k) * 8)); }
  if (Math.abs(turn - shadowed) > 0.0015 || walk >= 0) castAgain = true;
  specks.step(dt); const g = goal && patience > wait ? goal() : null; mark.classList.toggle('on', !!g); hand.classList.toggle('on', !!g && !!lane); if (g) { look(); const [x, y] = spot(g); mark.style.transform = hand.style.transform = `translate(${x}px,${y}px)`; }
}
function draw() {
  U.uTime.value = time; look(); spin.rotation.y = turn; lacquer.material.uniforms.uTurn.value = turn; scene.updateMatrixWorld(); const k = view.k; film.band.set(...(upright() ? [mix(0.18, 0.12, k), mix(0.80, 0.86, k)] : [mix(0.12, 0.08, k), mix(0.92, 0.95, k)]));
  specks.uPx.value = renderer.domElement.height / 2 / Math.tan(camera.fov / 2 * Math.PI / 180);
  if (castAgain || q.has('still')) { castAgain = false; shadowed = turn; table.visible = false; specks.mesh.visible = false; for (const p of petals) p.m.visible = false; U.uSh.value = null; U.uPass.value = 1; renderer.setRenderTarget(SH); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(scene, shCam); U.uPass.value = 0; U.uSh.value = SH.depthTexture; table.visible = true; specks.mesh.visible = true; for (const p of petals) p.m.visible = true; }
  // everything on the box upside down, for the lacquer to give back
  box.visible = false; U.uFlip.value = -1; spin.scale.y = -1; spin.updateMatrixWorld(true); renderer.setRenderTarget(MIR); renderer.setClearColor(0xb08a78, 1); renderer.clear(); renderer.render(spin, camera); spin.scale.y = 1; spin.updateMatrixWorld(true); U.uFlip.value = 1; box.visible = true;
  const n = U.uDusk.value; renderer.setClearColor(new THREE.Color(mix(0.90, 0.22, n), mix(0.68, 0.22, n), mix(0.58, 0.33, n)), 1); film.draw(scene, camera); sound.tick();
}

// ---- a finger -----------------------------------------------------------------------------------------------------------------------------------------------
const free = () => !tale || over || !!lane;
function tap(x, y) {
  if (!tale && !over) { begin(); return; } const far = (p) => { const [a, b] = spot(p); return Math.hypot(x - a, y - b); }; const near = Math.max(70, Math.min(W, H) * 0.20);
  if (goal && far(goal()) < near) { if (lane) glideTo = lane.b; goal = null; return; }
  if (far(kidAt()) < 45) { hop = 1; sound.giggle(); return; } if (gran.group.visible && far(granAt()) < 50) { love(granAt(), 3); sound.hum(); return; }
  if (far(dishAt()) < 60) { sound.plop(); spark(dishAt(), 8, 0.5, [0.7, 1.1, 1.3]); return; } if (far(tipAt()) < 60) { sound.pick(); petalsFrom(tipAt()); return; }
  if ((!tale || over) && far(keyAt()) < 50) { sound.wind(0); wound += 1; }
}
canvas.addEventListener('pointerdown', (e) => { if (hold) return; sound.wake(); hold = { id: e.pointerId, x: e.clientX, far: 0, t: performance.now() }; if (free() && glideTo === null) speed = 0; });
canvas.addEventListener('pointermove', (e) => { if (!hold || e.pointerId !== hold.id) return; const dx = e.clientX - hold.x; hold.x = e.clientX; hold.far += Math.abs(dx); if (hold.far < 14 || !free()) return; if (lane) { glideTo = null; goal = null; } const d = dx * 0.006; turn += d; const n = performance.now(); speed = Math.max(-4, Math.min(4, d / Math.max(0.008, (n - hold.t) / 1000) * 0.5 + speed * 0.5)); hold.t = n; });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => { if (!hold || e.pointerId !== hold.id) return; const h = hold; hold = null; if (k === 'pointerup' && h.far < 14) { look(); tap(e.clientX, e.clientY); } });
const button = $('note'); let offNow = false; function toggle() { offNow = !offNow; sound.wake(); sound.mute(offNow); button.classList.toggle('off', offNow); button.setAttribute('aria-pressed', String(!offNow)); } button.addEventListener('click', toggle);
addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) toggle(); if ((e.code === 'ArrowLeft' || e.code === 'ArrowRight') && free()) speed += e.code === 'ArrowLeft' ? -0.6 : 0.6; if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && document.activeElement?.tagName !== 'BUTTON') { sound.wake(); if (!tale && !over) begin(); else if (goal) { if (lane) glideTo = lane.b; goal = null; } } });

// a slow machine is given fewer dots to paint
let t0 = 0; let slow = 0; let n60 = 0; function tick(t) { requestAnimationFrame(tick); const gap = t0 ? (t - t0) / 1000 : 0.016; t0 = t; if (gap < 1) { slow += gap; if (++n60 === 60) { if (slow / 60 > 0.030 && most > 1) { most = Math.max(1, most - 0.25); size(); } slow = n60 = 0; } } step(Math.min(0.05, gap)); draw(); }
for (let i = 0; i < 60; i++) step(1 / 60); look(); await document.fonts.load('24px Book', '江').catch(() => {}); requestAnimationFrame(tick);
window.__WALK__ = { step, draw, renderer, info: renderer.info, begin, sound, view, U, spot: (...a) => { look(); return spot(Array.isArray(a[0]) ? V(...a[0]) : V(...a)); }, get goal() { const g = goal && patience > wait ? goal() : null; return g ? [g.x, g.y, g.z] : null; }, get turning() { return !!lane; }, get over() { return over; }, get said() { return line.classList.contains('on') ? line.textContent : ''; } };
