// 《等末班车》 - a snowy night, one street lamp, a bus stop at the edge of the wood, and a little rabbit on the bench waiting for the last bus to bring her mother home. You help her keep her lantern bright, catch a snowflake, and hold the lantern up so the driver sees her; the bus comes, and when it pulls away her mother is there. Then the two of them go home through the snow. After an eight-colour pixel picture shown on X; the code and the drawing are our own.
import * as THREE from 'three';
import { U, V, R, LAMP } from './kit.js';
import { stop, bunny, lantern, bus, prints, ground, PATH } from './stop.js';
import { eight } from './post.js';
import { bits, SPARK, HEART, PUFF } from './fx.js';
import * as sound from './sound.js';

const q = new URLSearchParams(location.search); const $ = (id) => document.getElementById(id); const canvas = $('c'); const PIX = Number(q.get('pix') || 2); const auto = q.has('auto');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('still') }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
const scene = new THREE.Scene(); const soft = (t) => t * t * (3 - 2 * t); const any = R; const mix = (a, b, t) => a + (b - a) * t;
// the night sky: lightest low down, behind the trees, so they stand out dark against it
const sky = new THREE.Mesh(new THREE.SphereGeometry(60, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 vD; void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 vD; void main() { gl_FragColor = vec4(mix(vec3(.115, .165, .170), vec3(.030, .046, .050), smoothstep(.02, .30, vD.y)), 1.); }' })); sky.renderOrder = -10; scene.add(sky);
scene.add(stop());
// ---- the ones who move: the little rabbit and her lantern, her mother, and the bus ---------------------------------------------------------------------------------
const SEAT = V(0.95, 0.5, -0.35); const BENCH = V(1.34, 0.6, -0.36); const UP = V(1.16, 1.06, -0.18);
const kid = bunny(); scene.add(kid); const mum = bunny(true); scene.add(mum); const lamp = lantern(); scene.add(lamp); const coach = bus(); scene.add(coach);
const MEET = V(1.38, 0, 1.12); const MUM = V(0.75, 0, 1.0); const HUG = MUM.clone().add(V(0.27, 0, 0.15)); const ROAD = 2.65; const STOPX = 0.9;
const on = (o, p, ry = 0) => { o.position.set(p.x, p.y || ground(p.x, p.z), p.z); o.rotation.y = ry; };
U.uLan.value = new THREE.Vector3(); let held = 0; // 0: on the bench, 1: held up high, 2: carried
// ---- falling snow: a dot or two each, brighter near the lamp ------------------------------------------------------------------------------------------------
const NS = 2600; const pos = new Float32Array(NS * 3); const seed = new Float32Array(NS); for (let i = 0; i < NS; i++) { pos.set([R(-9, 9), R(0, 7), R(-8, 9)], i * 3); seed[i] = R(0, 1); }
const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('aS', new THREE.BufferAttribute(seed, 1));
const flakes = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uPx: { value: 1 } }, vertexShader: `attribute float aS; uniform float uTime, uPx; uniform vec3 uLamp; varying float vB; void main() { vec3 p = position; float sp = .45 + aS * .5; p.y = mod(p.y - uTime * sp, 7.) - .2; p.x += sin(uTime * .7 + aS * 20.) * .25 + uTime * .12; p.x = mod(p.x + 9., 18.) - 9.; vec4 v = modelViewMatrix * vec4(p, 1.); float d = length(p - uLamp); vB = .30 + 1.6 / (1. + d * d * .35); gl_PointSize = clamp(uPx * 6. / -v.z, 1., 3.); gl_Position = projectionMatrix * v; }`, fragmentShader: 'varying float vB; void main() { gl_FragColor = vec4(vec3(.85, .95, .9) * vB, 1.); }' }));
flakes.frustumCulled = false; flakes.renderOrder = 5; scene.add(flakes);
// one big snowflake, the one to catch
const big = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uPx: { value: 1 }, uA: { value: 0 }, uTime: U.uTime }, vertexShader: 'uniform float uPx, uA; void main() { vec4 v = modelViewMatrix * vec4(position, 1.); gl_PointSize = uPx * .30 / -v.z; gl_Position = uA > .01 ? projectionMatrix * v : vec4(2., 2., 2., 1.); }', fragmentShader: 'uniform float uA, uTime; void main() { vec2 p = gl_PointCoord * 2. - 1.; float a = atan(p.y, p.x) + uTime * .5; float r = length(p); float arm = abs(sin(a * 3.)); float s = step(r, .95) * (step(.82, arm) + step(r, .3)); gl_FragColor = vec4(vec3(1.2, 1.3, 1.25), min(1., s) * uA); }' }));
big.frustumCulled = false; big.renderOrder = 21; scene.add(big); const bigAt = V();
// the lamp's light in the falling snow: a soft round glow
const halo = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
{ const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(60,84,80,1)'); gr.addColorStop(0.3, 'rgba(22,32,31,1)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); halo.material.map = new THREE.CanvasTexture(c); }
halo.position.copy(LAMP); halo.scale.setScalar(4.2); halo.renderOrder = 6; scene.add(halo);
const specks = bits(160); scene.add(specks.mesh);
// footprints, laid one hop at a time
const PRINT = [prints(false), prints(true)]; const trail = new THREE.Group(); scene.add(trail); const paint = coach.children[0].material;
const step_ = (who, p, ry) => { const m = new THREE.Mesh(PRINT[who === mum ? 1 : 0], paint); m.position.set(p.x, ground(p.x, p.z), p.z); m.rotation.y = ry; m.frustumCulled = false; trail.add(m); };

const film = eight(renderer); const camera = new THREE.PerspectiveCamera(40, 1, 0.2, 80); let W = 1; let H = 1;
function size() { W = innerWidth; H = innerHeight; const dpr = Math.min(devicePixelRatio || 1, 3); renderer.setPixelRatio(1); renderer.setSize(Math.round(W * dpr), Math.round(H * dpr), false); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; const w = Math.round(W / PIX); const h = Math.round(H / PIX); film.resize(w, h); flakes.material.uniforms.uPx.value = h / 240; camera.aspect = W / H; camera.fov = W < H ? 42 : 30; camera.updateProjectionMatrix(); }
addEventListener('resize', size); size();
// the lamp's shadows: a camera at the lamp looking straight down; drawn again only when something moves
const SH = new THREE.WebGLRenderTarget(1024, 1024, { depthTexture: new THREE.DepthTexture(1024, 1024, THREE.FloatType) }); SH.depthTexture.minFilter = SH.depthTexture.magFilter = THREE.NearestFilter;
const shCam = new THREE.PerspectiveCamera(130, 1, 0.3, 12); shCam.position.copy(LAMP).add(V(0, -0.02, 0)); shCam.up.set(0, 0, -1); shCam.lookAt(LAMP.x, 0, LAMP.z); shCam.updateMatrixWorld(); U.uShM.value.multiplyMatrices(shCam.projectionMatrix, shCam.matrixWorldInverse);
// ---- the camera: it looks at what the story is about, a little closer or further ------------------------------------------------------------------------------
let dirty = true; const moved = () => { dirty = true; }; let time = 0; let yaw = 0; let to = 0; let hold = null;
const WIDE = () => (W < H ? V(0.35, 1.75, 0.5) : V(-0.6, 1.5, 0.3)); const view = { t: WIDE(), k: 1 }; const aim = { t: null, k: 1 }; const see = (t = null, k = 1) => { aim.t = t ? t.clone() : null; aim.k = k; };
function look() { const up = W < H; const T = view.t; const D = up ? 11.8 : 11.5; const a = (up ? -0.42 : -0.50) + yaw; const e = up ? 0.13 : 0.11; camera.position.set(T.x + Math.sin(a) * Math.cos(e) * D, T.y + Math.sin(e) * D, T.z + Math.cos(a) * Math.cos(e) * D); camera.lookAt(T); camera.zoom = view.k; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }
function spot(p) { const v = p.clone().project(camera); return [(v.x * 0.5 + 0.5) * W, (0.5 - v.y * 0.5) * H]; }
// ---- words, and things to press --------------------------------------------------------------------------------------------------------------------------
const line = $('say'); let hush = 0; function say(text, s = 0) { line.textContent = text; line.classList.add('on'); hush = s; } const quiet = () => { line.classList.remove('on'); hush = 0; };
let goal = null; let patience = 0; let wait = 0.5;
function* press(at, w = 1.0) { goal = at; patience = 0; wait = w; yield () => !goal; sound.pop(); }
function* tween(T, f) { let t = 0; let was = time; while (t < 1) { t = Math.min(1, t + (time - was) / T); was = time; f(t); yield 0.001; } }
const WARM = [0.9, 0.42, 0.15]; const love = (p, n = 6) => { for (let i = 0; i < n; i++) specks.add(HEART, p.x + any(-0.15, 0.15), p.y + any(0.05, 0.2), p.z + any(-0.1, 0.1), { vx: any(-0.12, 0.12), vy: any(0.2, 0.4), life: any(1.6, 2.4), size: 0.13, col: [0.9, 0.32, 0.18] }); };
const spark = (p, n = 10, v = 0.5) => { for (let i = 0; i < n; i++) { const a = any(0, 6.28); specks.add(SPARK, p.x, p.y, p.z, { vx: Math.cos(a) * v, vy: Math.sin(a) * v + 0.25, vz: any(-0.2, 0.2), pull: 0.6, life: any(0.7, 1.3), size: any(0.05, 0.09), col: WARM }); } };
const fall = () => { for (let i = 0; i < 26; i++) specks.add(PUFF, any(-0.3, 2.2), 2.45, any(0.4, 0.75), { vx: any(-0.1, 0.1), vy: any(-0.6, 0), vz: any(0, 0.2), pull: 3.5, life: any(0.8, 1.3), size: any(0.06, 0.14), col: [0.85, 0.95, 0.9] }); };
const nose = () => kid.localToWorld(V(-0.02, 0.45, 0.17));
// ---- how rabbits get about: hop, hop, hop, leaving prints ------------------------------------------------------------------------------------------------------
function* hopTo(who, b, ry = null, T = 0.32, h = 0.14, mark = true) { const a = who.position.clone(); const r0 = who.rotation.y; const r1 = ry === null ? Math.atan2(b.x - a.x, b.z - a.z) : ry; yield* tween(T, (t) => { who.position.lerpVectors(a, b, t); who.position.y += Math.sin(t * Math.PI) * h; who.rotation.y = mix(r0, r1, Math.min(1, t * 2)); moved(); }); who.userData.squash = 1; if (mark && b.y < 0.2) { step_(who, b, r1); sound.crunch(0, who === mum ? 1.2 : 0.7); } }
/** Both go home along the path, side by side, the little one hopping about twice to her mother's once; the story goes on telling while they walk. */
const WAY = [V(0.85, 0, 1.15), V(-0.4, 0, 1.9), V(-1.6, 0, 3.6), PATH[1].clone(), PATH[0].clone()]; const LONG = []; { let all = 0; for (let i = 1; i < WAY.length; i++) { all += WAY[i].distanceTo(WAY[i - 1]); LONG.push(all); } }
const along = (d) => { let i = 0; while (i < LONG.length - 1 && d > LONG[i]) i++; const s0 = i ? LONG[i - 1] : 0; const f = Math.min(1, (d - s0) / (LONG[i] - s0)); const dir = WAY[i + 1].clone().sub(WAY[i]).normalize(); return [WAY[i].clone().lerp(WAY[i + 1], f), dir]; };
let walking = null;
function walk(dt) {
  const w = walking; w.t += dt; w.d += 0.62 * dt; w.tk += dt * 3.0; w.tm += dt * 1.8;
  const go = (who, side, ph, h) => { const [p, dir] = along(w.d); p.addScaledVector(V(dir.z, 0, -dir.x), side); p.lerp(w.from.get(who), Math.max(0, 1 - w.t / 0.6)); p.y = ground(p.x, p.z) + Math.sin((ph % 1) * Math.PI) * h; who.position.copy(p); who.rotation.y = Math.atan2(dir.x, dir.z); return p; };
  const pk = go(kid, -0.22, w.tk, 0.12); const pm = go(mum, 0.22, w.tm, 0.10);
  if (Math.floor(w.tk) !== w.nk) { w.nk = Math.floor(w.tk); step_(kid, pk.clone().setY(0), kid.rotation.y); sound.crunch(0, 0.6); } if (Math.floor(w.tm) !== w.nm) { w.nm = Math.floor(w.tm); step_(mum, pm.clone().setY(0), mum.rotation.y); sound.crunch(0.02, 1.1); }
  moved(); if (w.t >= w.T) { walking = null; kid.visible = mum.visible = lamp.visible = false; U.uLanK.value = 0; }
}
// ---- the bus: it comes from the right along the road, stops in front of the shelter, and goes off to the left ------------------------------------------------------
let busX = 40; const busAt = (x) => { busX = x; coach.position.set(x, 0, ROAD); U.uBus.value.copy(coach.position); U.uBusOn.value = Math.abs(x) < 30 ? 1 : 0; coach.visible = Math.abs(x) < 30; moved(); };
// ---- the story, told a piece at a time ---------------------------------------------------------------------------------------------------------------------
let over = false; let runs = 0; let tale = null; let rest = null; let shiver = 0; let catching = false;
function first() { on(kid, SEAT, 0); kid.rotation.z = mum.rotation.z = 0; walking = null; kid.visible = lamp.visible = true; held = 0; mum.visible = false; busAt(40); sound.engine(0); U.uLanK.value = 1; trail.clear(); big.material.uniforms.uA.value = 0; catching = false; shiver = 0; see(); moved(); }
function* tell() {
  over = false; const skip = runs++ > 0 ? 0 : +(q.get('act') || 0); $('title').classList.add('gone'); goal = null;
  sound.song(0); yield* tween(0.8, (t) => { film.fade.value = 1 - soft(t); }); first(); U.uLanK.value = 0.45; yield 0.3; yield* tween(1, (t) => { film.fade.value = soft(t); });
  if (skip < 2) {
    yield 0.4; say('下雪了。天很黑，夜很深。'); sound.song(1); yield 3.4; see(V(1.0, 0.85, -0.3), 2.1); say('小兔在车站，等妈妈坐末班车回家。'); yield 3.6;
    say('好冷呀。点点灯笼，让它亮一点。'); shiver = 1; yield* press(() => U.uLan.value.clone(), 1.0); shiver = 0; sound.glow(); spark(U.uLan.value, 12, 0.45); yield* tween(1.4, (t) => { U.uLanK.value = mix(0.45, 1.25, soft(t)); }); say('暖和多了。'); yield 2.2;
  } else { sound.song(1); U.uLanK.value = 1.25; see(V(1.0, 0.85, -0.3), 2.1); }
  if (skip < 3) {
    say('雪花一片一片落下来。'); catching = true; bigAt.set(0.55, 1.9, -0.05); big.material.uniforms.uA.value = 1; yield 2.6; say('点点雪花，帮小兔接住一片。'); yield* press(() => bigAt.clone(), 1.0);
    sound.flake(); const a = bigAt.clone(); catching = false; yield* tween(0.9, (t) => { bigAt.lerpVectors(a, nose(), soft(t)); }); say('凉凉的……'); yield 1.2; big.material.uniforms.uA.value = 0; sound.sneeze(); yield 0.36; kid.userData.squash = 1.6; say('阿嚏！'); yield 0.3; sound.slide(); fall(); yield 2.2;
  }
  if (skip < 4) {
    see(); say('末班车怎么还不来呀……'); yield 3.0; busAt(30); say('咦，那边亮起来了！'); yield* tween(3.4, (t) => { busAt(mix(30, 12, soft(t))); sound.engine(0.2 + 0.4 * t, 0.6 * (1 - t)); }); sound.engine(0.6, 0); kid.rotation.y = 0.9;
    say('是末班车！举起灯笼，让司机看见。'); yield* press(() => U.uLan.value.clone(), 1.0); held = 1; spark(UP, 10, 0.5); sound.toot();
    yield 0.4; sound.engine(0.9, 0.7); yield* tween(4.2, (t) => { const s = 1 - (1 - t) * (1 - t); busAt(mix(12, STOPX, s)); sound.engine(0.9 - 0.3 * t, 0.7 * (1 - t)); if (t > 0.6 && !tell.braked) { tell.braked = 1; sound.brake(); } }); tell.braked = 0;
    sound.engine(0.5, 0); say('车停了。'); yield 1.2; sound.doors(); say('噗嗤——车门开了。'); held = 2; U.uLanK.value = 0.8; on(kid, MEET, -1.3); mum.visible = true; on(mum, MUM, 1.1); yield 2.2;
    sound.doors(); yield 0.6; sound.engine(1, 0.8); yield* tween(4.0, (t) => { busAt(STOPX - 22 * t * t); sound.engine(1 - 0.85 * t, 0.8); }); busAt(40); sound.engine(0);
  } else { held = 2; U.uLanK.value = 0.8; on(kid, MEET, -1.3); mum.visible = true; on(mum, MUM, 1.1); }
  if (skip < 5) {
    see(V(1.0, 0.7, 1.0), 1.9); say('妈妈！'); sound.song(2); yield 2.0; say('抱一抱妈妈。'); yield* press(() => mum.position.clone().add(V(0, 0.75, 0)), 1.0);
    yield* hopTo(kid, HUG.clone().setY(ground(HUG.x, HUG.z)), -1.0, 0.3, 0.12, false); yield* tween(0.35, (t) => { mum.rotation.y = mix(1.1, 0.05, soft(t)); kid.rotation.z = mum.rotation.z = 0.12 * soft(t); }); sound.hug(); love(mum.position.clone().add(V(0.15, 0.9, 0.08)), 7); mum.userData.squash = 0.8; say('妈妈的怀里，暖暖的。'); sound.song(3); yield 3.0;
  } else { sound.song(3); on(kid, HUG, -1.0); mum.rotation.y = 0.05; }
  say('我们回家吧。'); yield 2.0; const road = V(-0.4, 0.1, 1.9); say('点点小路，提着灯笼回家。'); yield* press(() => road.clone().setY(ground(road.x, road.z) + 0.1), 1.0);
  see(); kid.rotation.z = mum.rotation.z = 0; walking = { t: 0, T: 11, d: 0, tk: 0, tm: 0, nk: 0, nm: 0, from: new Map([[kid, kid.position.clone()], [mum, mum.position.clone()]]) }; yield 3.4; say('雪地上，多了一串大大的脚印，'); yield 3.0; say('和一串小小的脚印。'); yield 3.4; say('晚安。'); sound.song(0); yield 3.6; over = true; quiet(); yield 0.4; $('again').hidden = false;
}
const begin = () => { tale = tell(); rest = null; };
function on_(dt) { if (!tale) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tale.next(); if (r.done) tale = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); begin(); });
const mark = $('ring'); first();
function step(dt) {
  time += dt; patience += dt; if (hush > 0 && (hush -= dt) <= 0) quiet(); on_(dt); if (auto) { if (!tale && !over && time > 2) begin(); if (goal && patience > 1.4) goal = null; }
  yaw += (to - yaw) * Math.min(1, dt * 3); if (!hold) to *= Math.exp(-dt * 0.5); const c = Math.min(1, dt * 1.3); if (walking) walk(dt); view.t.lerp(aim.t || WIDE(), c); view.k += (aim.k - view.k) * c;
  // the rabbits breathe, shiver in the cold, and squash a little when they land
  for (const who of [kid, mum]) { const u = who.userData; u.squash = Math.max(0, (u.squash || 0) - dt * 4); const k = Math.sin(Math.min(1, u.squash) * Math.PI * 0.5) * (u.squash > 1 ? 1.4 : 1); const s = Math.sin(time * 2.2 + (who === mum ? 1 : 0)) * 0.015; const sh = who === kid ? Math.sin(time * 40) * 0.012 * shiver : 0; u.body.scale.set(1 + k * 0.10, 1 - k * 0.14 + s, 1 + k * 0.08); u.body.position.x = sh; }
  // the lantern: on the bench, held up and swinging, or carried along
  const L = U.uLan.value; if (held === 0) L.copy(BENCH); else if (held === 1) L.copy(UP).add(V(Math.sin(time * 3) * 0.04, Math.abs(Math.cos(time * 3)) * 0.02, 0)); else L.copy(kid.localToWorld(V(0.17, 0.27, 0.06))).add(V(0, Math.sin(time * 5) * 0.015, 0));
  lamp.position.copy(L); lamp.rotation.z = held === 1 ? Math.sin(time * 3) * 0.2 : 0;
  // the big snowflake drifts down slowly and waits in front of her, turning
  if (catching) { bigAt.y = Math.max(1.12, bigAt.y - dt * 0.3); bigAt.x = 0.55 + Math.sin(time * 0.9) * 0.12 + Math.min(0.35, (1.9 - bigAt.y) * 0.5); bigAt.z = -0.05 + Math.cos(time * 0.7) * 0.05; }
  big.geometry.attributes.position.array.set([bigAt.x, bigAt.y, bigAt.z]); big.geometry.attributes.position.needsUpdate = true;
  specks.step(dt); const g = goal && patience > wait ? goal() : null; mark.classList.toggle('on', !!g); if (g) { look(); const [x, y] = spot(g); mark.style.transform = `translate(${x}px,${y}px)`; }
}
function draw() {
  U.uTime.value = time; look(); sky.position.copy(camera.position); scene.updateMatrixWorld();
  if (dirty) { dirty = false; U.uSh.value = null; U.uPass.value = 1; flakes.visible = halo.visible = sky.visible = specks.mesh.visible = big.visible = false; renderer.setRenderTarget(SH); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(scene, shCam); U.uPass.value = 0; U.uSh.value = SH.depthTexture; flakes.visible = halo.visible = sky.visible = specks.mesh.visible = big.visible = true; }
  const px = film.low.height / 2 / Math.tan(camera.fov / 2 * Math.PI / 180) * view.k; specks.uPx.value = px; big.material.uniforms.uPx.value = px;
  film.draw(scene, camera); sound.tick();
}
// ---- a finger -----------------------------------------------------------------------------------------------------------------------------------------------
function tap(x, y) {
  if (!tale && !over) { begin(); return; } const far = (p) => { look(); const [a, b] = spot(p); return Math.hypot(x - a, y - b); }; const near = Math.max(64, Math.min(W, H) * 0.16);
  if (goal && far(goal()) < near) { goal = null; return; }
  if (far(kid.position.clone().add(V(0, 0.4, 0))) < 50) { kid.userData.squash = 0.8; sound.crunch(0, 0.5); love(kid.position.clone().add(V(0, 0.7, 0)), 2); return; }
  if (far(U.uLan.value) < 40) { spark(U.uLan.value, 6, 0.35); sound.dab(); return; } sound.dab();
}
canvas.addEventListener('pointerdown', (e) => { if (hold) return; sound.wake(); hold = { id: e.pointerId, x: e.clientX, far: 0 }; });
canvas.addEventListener('pointermove', (e) => { if (!hold || e.pointerId !== hold.id) return; const d = e.clientX - hold.x; hold.far += Math.abs(d); hold.x = e.clientX; to = Math.max(-0.3, Math.min(0.3, to + d * 0.002)); });
for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, (e) => { if (!hold || e.pointerId !== hold.id) return; const was = hold; hold = null; if (k === 'pointerup' && was.far < 12) tap(e.clientX, e.clientY); });
const button = $('note'); let offNow = false; function toggle() { offNow = !offNow; sound.wake(); sound.mute(offNow); button.classList.toggle('off', offNow); button.setAttribute('aria-pressed', String(!offNow)); } button.addEventListener('click', toggle);
addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) toggle(); if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') to = Math.max(-0.3, Math.min(0.3, to + (e.code === 'ArrowLeft' ? -0.1 : 0.1))); if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && document.activeElement?.tagName !== 'BUTTON') { sound.wake(); if (!tale && !over) begin(); else goal = null; } });
let t0 = 0; function tick(t) { requestAnimationFrame(tick); const gap = t0 ? (t - t0) / 1000 : 0.016; t0 = t; step(Math.min(0.05, gap)); draw(); }
for (let i = 0; i < 30; i++) step(1 / 30); look(); await document.fonts.load('24px Book', '兔').catch(() => {}); requestAnimationFrame(tick);
window.__WALK__ = { step, draw, renderer, info: renderer.info, begin, sound, U, spot: (...a) => { look(); return spot(Array.isArray(a[0]) ? V(...a[0]) : V(...a)); }, get goal() { const g = goal && patience > wait ? goal() : null; return g ? [g.x, g.y, g.z] : null; }, get over() { return over; }, get said() { return line.classList.contains('on') ? line.textContent : ''; } };
