// 《嘘，小王子睡着了》 - a moonlit valley like a toy: a path winds up to a castle where somebody small has just fallen asleep, and up it, with a drum, a horn and cymbals, comes a band of small monsters. Towers that sing a lullaby put them to sleep, one by one. After a tower game shown on X; the code and the drawing are our own.
import * as THREE from 'three';
import { U, V, NOISE } from './kit.js';
import { land, path, lie, pad, KEEP } from './land.js';
import { castle, tower } from './castle.js';
import { monster, quilt } from './folk.js';
import { lens } from './post.js';
import { bits, SPARK, HEART, NOTE, ZED } from './fx.js';
import * as sound from './sound.js';

const q = new URLSearchParams(location.search); const auto = q.has('auto'); const $ = (id) => document.getElementById(id); const canvas = $('c'); const soft = (t) => t * t * (3 - 2 * t); const any = (a, b) => a + Math.random() * (b - a); const mix = (a, b, t) => a + (b - a) * t; const upright = () => innerHeight > innerWidth;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('still') }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
const scene = new THREE.Scene(); const cast = new THREE.Group(); const specks = bits(320); scene.add(cast, specks.mesh);

// ---- the way up, and the places on it ----------------------------------------------------------------------------------------------------------------
const onPath = (f, side = 0) => { const c = path.getPointAt(f); const t = path.getTangentAt(f); const x = c.x - t.z * side; const z = c.z + t.x * side; return V(x, lie(x, z), z); };
/** Which way someone on the path at `f` looks: mostly out of the picture, a little the way they are going. */
const facing = (f) => { const t = path.getTangentAt(f); return Math.max(-0.75, Math.min(0.75, Math.sin(Math.atan2(t.x, t.z)) * 0.8)); };
/** The places for towers, and how far up the path (0 at the bottom, 1 at the gate) the one who is to be put to sleep by each will get. */
const SPOTS = [['star', -2.0, 5.0, 0.44], ['lamp', 0.55, 2.25, 0.555], ['horn', -0.55, -0.75, 0.66]].map(([kind, x, z, f], i) => { const c = path.getPointAt(f); const t = path.getTangentAt(f); const side = Math.sign((x - c.x) * -t.z + (z - c.z) * t.x) || 1; return { kind, x, z, f, side, i, grow: 0, sing: 0, bounce: 0, noteT: 0, to: null }; });
/** The band: what each plays, its colour, its size, where it waits in the queue, and by which tower it falls asleep. */
const BAND = [['drum', 0xf08444, 1.12, 2, 0.395, 0], ['horn', 0x44b494, 1.04, 1, 0.36, 1], ['pans', 0xb070dc, 1.10, 2, 0.325, 2], ['doze', 0x6a8ce8, 0.95, 2, 0.83, -1]];
const band = BAND.map(([what, col, s, horns, queue, by], i) => { const sp = SPOTS[by]; const hold = sp ? sp.f : queue; const bedF = sp ? sp.f + 0.012 : queue; const bedSide = sp ? -sp.side * 0.72 : -0.70; const bed = onPath(bedF, bedSide); KEEP.push([bed.x, bed.z, 0.62]); return { what, col, s, queue, hold, bed, bedSide, by, i, f: queue, side: [-0.06, 0.10, -0.05, 0][i], k: 0, lie: 0, out: false, walking: 0, loud: 0, beat: 0, hit: 0, sq: 0, zed: any(0, 2), covered: 0, cover: 0, beatN: 0 }; });
// nothing may grow in front of a tower, or where the band waits
for (const s of SPOTS) KEEP.push([s.x, s.z + 0.9, 0.75], [s.x + 0.2, s.z + 1.7, 0.75], [s.x + 0.35, s.z + 2.5, 0.8]); for (const m of band) { const p = onPath(m.queue); KEEP.push([p.x, p.z, 0.6]); }
scene.add(land()); const home = castle(); scene.add(home.mesh);
const pads = SPOTS.map((s) => { const p = pad(s.x, s.z); scene.add(p); return p; }); const towers = SPOTS.map((s) => { const t = tower(s.kind, s.x, s.z); scene.add(t); s.light = t.userData.light; s.top = t.userData.top; return t; });
// ---- who comes ----------------------------------------------------------------------------------------------------------------------------------------
const BLOB = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vU; uniform float uPass; void main() { if (uPass > .5) discard; float r = length(vU - .5) * 2.; gl_FragColor = vec4(vec3(.02, .03, .10), smoothstep(1., .25, r) * .5); }' }); const BLOBG = new THREE.PlaneGeometry(0.95, 0.75).rotateX(-Math.PI / 2);
for (const m of band) { Object.assign(m, monster(m.col, m.what, { horns: BAND[m.i][3] })); m.group.scale.setScalar(m.s); cast.add(m.group); m.blob = new THREE.Mesh(BLOBG, BLOB); m.blob.renderOrder = 2; cast.add(m.blob); m.quilt = quilt([0xe8a0a8, 0xf2c46a, 0x8ac0e8, 0xf0d0f0][m.i]); m.quilt.visible = false; m.body.add(m.quilt); }
const top = (m) => m.group.position.clone().add(V(0, 0.62 * m.s, 0)); const WINDOW = home.window.clone().add(V(0, -0.1, 0.1)); const near = (v) => V(v.x, v.y, v.z).distanceTo(home.window); const NIGHTLIGHT = U.uLamp.value.reduce((a, b) => (near(b) < near(a) ? b : a));

// ---- the sky, hung up behind -------------------------------------------------------------------------------------------------------------------------------
const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { ...U, uMoon: { value: new THREE.Vector2(0.6, 0.5) }, uA: { value: 0.5 }, uStar: { value: 0 }, uShot: { value: 0 } }, vertexShader: 'varying vec2 vS; void main() { vS = position.xy; gl_Position = vec4(position.xy, .9999, 1.); }', fragmentShader: `varying vec2 vS; uniform float uTime, uPass, uA, uStar, uShot; uniform vec2 uMoon; ${NOISE}
  void main() { if (uPass > .5) discard; vec2 p = vec2(vS.x * uA, vS.y); float y = vS.y; vec3 c = mix(vec3(.22, .38, .70), vec3(.07, .12, .34), smoothstep(.35, 1.05, y)); vec2 m = p - uMoon * vec2(uA, 1.); float r = length(m); c += vec3(.55, .62, .70) * exp(-r * r * 14.) * .55 + vec3(.40, .52, .80) * exp(-r * 3.2) * .35; float cr = fbm(vec3(m * 16., 3.)); c = mix(c, vec3(1.02, .98, .86) * (.84 + .24 * cr), smoothstep(.132, .128, r));
    vec2 g = p * 26.; vec2 id = floor(g); vec2 f = fract(g) - .5 - (vec2(h2(id), h2(id + 9.)) - .5) * .7; float st = step(.86, h2(id + 3.)) * smoothstep(.09, .02, length(f)) * smoothstep(.45, .75, y) * smoothstep(.14, .3, r); c += st * (.6 + .4 * sin(uTime * 2. + h2(id) * 40.)) * (1. + uStar * 1.2);
    // and, at the very end, one that falls
    if (uShot > 0. && uShot < 1.) { vec2 a = vec2(-.55, .95); vec2 b = vec2(.35, .62); vec2 h = mix(a, b, uShot); vec2 d = normalize(b - a); vec2 e = vS - h; float along = dot(e, d); float off = length(e - d * along); c += vec3(1., .95, .8) * smoothstep(.006, .0, off) * smoothstep(-.32, 0., along) * step(along, 0.) * sin(uShot * 3.14) * 1.6; }
    for (int i = 0; i < 4; i++) { float k = float(i); float h = .88 - k * .13 + .16 * (vn(vec3(p.x * (2.4 + k) + k * 7.3, k, 0.)) - .5) + .10 * abs(fract(p.x * (2.1 + k * .6) + k * .37) - .5) + .02 * vn(vec3(p.x * 30., k, 1.)); float a = smoothstep(.006, -.006, y - h); vec3 far = mix(vec3(.24, .40, .72), vec3(.20, .34, .60), k / 3.) * (.80 + .35 * smoothstep(h - .30, h, y)); c = mix(c, far, a * .97); }
    gl_FragColor = vec4(c, 1.); }` })); back.frustumCulled = false; back.renderOrder = -50; scene.add(back);

const film = lens(renderer); const camera = new THREE.PerspectiveCamera(30, 1, 1, 90); let W = 1; let H = 1; let most = 1.5; let dpr = 1;
function size() { W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, q.has('still') ? 3 : most); const w = Math.round(W * dpr); const h = Math.round(H * dpr); renderer.setPixelRatio(1); renderer.setSize(w, h, false); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; film.resize(w, h, h * 0.011); camera.aspect = W / H; camera.updateProjectionMatrix(); back.material.uniforms.uA.value = W / H; film.band.set(...(W < H ? [0.20, 0.90] : [0.16, 0.90])); }
addEventListener('resize', size); size();
// the valley's shadows are drawn once, and again only when a tower has gone up; whoever moves has a soft dark patch under them instead
const SH = new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: new THREE.DepthTexture(2048, 2048, THREE.FloatType) }); SH.depthTexture.minFilter = SH.depthTexture.magFilter = THREE.NearestFilter; const shCam = new THREE.OrthographicCamera(-8, 8, 9.5, -9.5, 1, 46); shCam.position.copy(U.uL.value).multiplyScalar(20).add(V(0, 1, 1)); shCam.lookAt(0, 1, 1); shCam.updateMatrixWorld(); U.uShM.value.multiplyMatrices(shCam.projectionMatrix, shCam.matrixWorldInverse);
let shaded = false; function shadeAll() { U.uSh.value = null; U.uPass.value = 1; cast.visible = specks.mesh.visible = false; renderer.setRenderTarget(SH); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(scene, shCam); U.uPass.value = 0; U.uSh.value = SH.depthTexture; cast.visible = specks.mesh.visible = true; shaded = true; }

// ---- the camera ----------------------------------------------------------------------------------------------------------------------------------------
let time = 0; let yaw = 0; let to = 0; let hold = null; const view = { x: 0, y: 1.55, z: -0.6, k: 1 }; const aim = { p: null, k: 1 }; const RIGHT = V(); const UP = V();
const see = (p = null, k = 1.6) => { aim.p = p && p.clone(); aim.k = p ? k : 1; }; const ELEV = () => (upright() ? 0.44 : 0.36);
function look() { const up = upright(); const D = up ? 23.5 : 20.5; const E = ELEV(); const a = yaw + Math.sin(time * 0.16) * 0.025; camera.position.set(view.x + Math.sin(a) * Math.cos(E) * D, view.y + Math.sin(E) * D, view.z + Math.cos(a) * Math.cos(E) * D); camera.lookAt(view.x, view.y, view.z); camera.zoom = view.k; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); RIGHT.set(Math.cos(a), 0, -Math.sin(a)); UP.set(-Math.sin(a) * Math.sin(E), Math.cos(E), -Math.cos(a) * Math.sin(E)); }
function aimAt() { const up = upright(); if (!aim.p) return up ? V(0, 1.55, -0.60) : V(-1.5, 1.75, -1.5); const k = up ? aim.k : 1 + (aim.k - 1) * 0.7; const T = aim.p.clone(); if (up) T.addScaledVector(UP, -1.1 / k); else T.addScaledVector(RIGHT, -3.0 / k).addScaledVector(UP, -0.4 / k); return T; }
function spot(p) { const v = p.clone().project(camera); return [(v.x * 0.5 + 0.5) * W, (0.5 - v.y * 0.5) * H]; }

// ---- words, and things to press --------------------------------------------------------------------------------------------------------------------------
const line = $('say'); let hush = 0; function say(text, s = 0) { line.textContent = text; line.classList.add('on'); hush = s; } const quiet = () => { line.classList.remove('on'); hush = 0; };
let goal = null; let patience = 0; let wait = 0.5; let many = null; let manyAt = null; let picked = -1;
function* press(at) { goal = at; patience = 0; wait = 1.3; yield () => !goal; sound.pop(); }
/** Any one of these will do; the first is pointed out, but only to whoever has looked for a while. */
function* seek(list, where) { many = list; manyAt = where; picked = -1; goal = () => where(list[0]); patience = 0; wait = 3.2; yield () => !goal; const p = picked < 0 ? list[0] : picked; many = null; sound.pop(); return p; }
function* tween(T, f) { let t = 0; let was = time; while (t < 1) { t = Math.min(1, t + (time - was) / T); was = time; f(t); yield 0.001; } }
const love = (p, n = 5) => { for (let i = 0; i < n; i++) specks.add(HEART, p.x + any(-0.3, 0.3), p.y + any(0.1, 0.4), p.z + any(-0.1, 0.2), { vx: any(-0.2, 0.2), vy: any(0.3, 0.6), life: any(1.4, 2.2), size: 0.26 }); };
const spark = (p, n = 12, v = 0.9) => { for (let i = 0; i < n; i++) { const a = any(0, 6.28); specks.add(SPARK, p.x, p.y, p.z, { vx: Math.cos(a) * v, vy: Math.sin(a) * v + 0.4, vz: any(-0.3, 0.3), pull: 1.0, life: any(0.7, 1.3), size: any(0.14, 0.24) }); } };

// ---- what happens to them ----------------------------------------------------------------------------------------------------------------------------------
/** Up the path, playing all the way. */
function* walk(m, f, T) { m.out = true; m.walking = 1; const a = m.f; yield* tween(T, (t) => { m.f = mix(a, f, t < 0.85 ? t / 0.85 * 0.92 : 0.92 + (t - 0.85) / 0.15 * 0.08); }); }
/** A tower goes up where the ring was. */
function* raise(s) { pads[s.i].visible = false; sound.grow(); spark(V(s.x, s.top.y - 0.6, s.z), 16, 1.1); yield* tween(1.1, (t) => { s.grow = t; s.light.w = 1.5 * soft(t); }); shaded = false; }
const placed = (s) => { pads[s.i].visible = false; s.grow = 1; s.light.w = 1.5; shaded = false; };
/** Sleepiness comes on over `T`, from where it is to `k`. */
function* drowse(m, k, T) { const a = m.k; let yawned = false; yield* tween(T, (t) => { m.k = mix(a, k, t); if (!yawned && m.k > 0.55) { yawned = true; sound.yawn(m.what === 'horn' ? 1.1 : m.what === 'drum' ? 0.9 : 1); m.sq = 1; } }); }
function* lieDown(m) { m.walking = 0; m.loud = 0; yield* tween(1.3, (t) => { m.lie = soft(t); }); sound.snore(0.8); m.zed = 0.3; }
const asleep = (m) => { m.out = true; m.f = m.hold; m.k = 1; m.lie = 1; m.walking = 0; m.loud = 0; };
const singTo = (s, m, k = 1) => { s.sing = k; s.to = m; };

// ---- the story, told a piece at a time ---------------------------------------------------------------------------------------------------------------------
let over = false; let nights = 0; let tale = null; let rest = null; let stir = 0; let princeAsleep = true; let night = 0;
function first() { for (const s of SPOTS) { s.grow = 0; s.sing = 0; s.light.w = 0; s.to = null; pads[s.i].visible = true; } for (const m of band) { Object.assign(m, { f: m.queue, k: 0, lie: 0, out: false, walking: 0, loud: 0, covered: 0, cover: 0 }); m.quilt.visible = false; } asleep(band[3]); band[3].f = band[3].queue; for (const m of band.slice(0, 3)) { m.out = true; m.walking = 1; } stir = 0; princeAsleep = true; night = 0; U.uNight.value = 1; NIGHTLIGHT.w = 0.9; back.material.uniforms.uStar.value = 0; back.material.uniforms.uShot.value = 0; shaded = false; see(); }
function* tell() {
  over = false; const again = nights++ > 0; const skip = again ? 0 : +(q.get('act') || 0); $('title').classList.add('gone'); goal = many = null; const [drum, horn, pans, small] = band;
  if (again) { sound.song(0); yield* tween(0.9, (t) => { film.fade.value = 1 - soft(t); }); first(); yield 0.2; yield* tween(1, (t) => { film.fade.value = soft(t); }); }
  if (skip < 2) {
    yield 0.6; say('月亮出来了。'); yield 3.2; see(WINDOW, 2.0); say('城堡里，小王子刚刚睡着。'); yield 4.0; say('嘘——'); yield 2.8;
    for (const m of band.slice(0, 3)) { m.out = true; m.walking = 1; } see(onPath(0.36).add(V(0, 0.3, 0)), 1.5); yield 0.5; drum.loud = 1; say('咚！'); yield 0.9; pans.loud = 1; say('咚！锵！'); yield 0.9; horn.loud = 1; say('咚！锵！嘟——'); yield 1.4;
    say('山下来了一支小怪兽乐队。'); yield 3.6; say('它们不坏，就是太吵啦。'); yield 3.4; horn.loud = pans.loud = 0; see(small.bed.clone().add(V(0, 0.3, 0)), 2.0); say('最小的那个，走着走着就睡着了。'); yield 4.0;
  } else { for (const m of band.slice(0, 3)) { m.out = true; m.walking = 1; } }
  if (skip < 3) {
    see(); drum.loud = 1; say('咚咚咚，咚咚咚！'); yield* walk(drum, drum.hold, 2.6); see(WINDOW, 2.0); stir = 1; sound.stir(); say('小王子皱了皱眉头……'); yield 2.8; stir = 0;
    see(V(SPOTS[0].x, SPOTS[0].top.y - 0.4, SPOTS[0].z), 1.5); say('快，在这儿放一座小塔。'); yield* press(() => V(SPOTS[0].x, SPOTS[0].top.y - 0.9, SPOTS[0].z)); quiet(); yield* raise(SPOTS[0]); say('星星塔，会唱摇篮曲。'); sound.song(1); singTo(SPOTS[0], drum); yield 1.2;
    yield* drowse(drum, 1, 3.6); say('咚……咚…………'); drum.loud = 0.4; yield 1.2; yield* lieDown(drum); say('呼——第一个，睡着啦。'); SPOTS[0].sing = 0.3; yield 3.0;
  } else { placed(SPOTS[0]); asleep(drum); sound.song(1); SPOTS[0].sing = 0.3; }
  if (skip < 4) {
    see(); horn.loud = 1; say('嘟——嘟嘟！'); yield* walk(horn, horn.hold, 4.6); see(V(SPOTS[1].x, SPOTS[1].top.y - 0.4, SPOTS[1].z), 1.5); say('再放一座。'); yield* press(() => V(SPOTS[1].x, SPOTS[1].top.y - 0.9, SPOTS[1].z)); quiet(); yield* raise(SPOTS[1]); say('月亮灯亮了，暖暖的。'); sound.song(2); singTo(SPOTS[1], horn); yield 1.4;
    yield* drowse(horn, 1, 3.4); say('嘟……嘟…………'); horn.loud = 0.4; yield 1.0; yield* lieDown(horn); say('第二个，也睡着啦。'); SPOTS[1].sing = 0.3; yield 2.8;
  } else { placed(SPOTS[1]); asleep(horn); sound.song(2); SPOTS[1].sing = 0.3; }
  if (skip < 5) {
    see(); pans.loud = 1.2; say('锵！锵！锵！'); yield* walk(pans, pans.hold, 5.0); see(WINDOW, 2.0); stir = 1; sound.stir(); say('哎呀，小王子揉眼睛了！'); yield 2.6; stir = 0;
    see(V(SPOTS[2].x, SPOTS[2].top.y - 0.4, SPOTS[2].z), 1.5); say('快，放第三座！'); yield* press(() => V(SPOTS[2].x, SPOTS[2].top.y - 0.9, SPOTS[2].z)); quiet(); yield* raise(SPOTS[2]); sound.song(3); singTo(SPOTS[2], pans); say('小喇叭塔，也来唱。'); yield* drowse(pans, 0.3, 2.4);
    see(V(-0.3, 1.0, 1.7), 1.15); say('镲太响啦，一座塔不够。'); yield 3.0; say('点点三座小塔，一起唱！'); let left = [0, 1, 2]; let n = 0;
    while (left.length) { const i = yield* seek(left, (j) => V(SPOTS[j].x, SPOTS[j].top.y, SPOTS[j].z)); left = left.filter((j) => j !== i); n++; const s = SPOTS[i]; s.bounce = 1; singTo(s, pans, 1.4); sound.chime(n); sound.count(n); spark(s.top, 8, 0.6); say(['一座，', '两座，', '三座，一起唱！'][n - 1]); yield* drowse(pans, 0.3 + n * 0.2, 0.8); }
    sound.song(4); yield 1.2; say('锵……锵…………'); pans.loud = 0.4; yield* drowse(pans, 1, 1.6); yield* lieDown(pans); say('第三个，也睡着啦。'); for (const s of SPOTS) s.sing = 0.3; yield 3.0;
  } else { for (const s of SPOTS) { placed(s); s.sing = 0.3; } asleep(pans); sound.song(4); }
  if (skip < 6) {
    see(); say('夜里凉，给小怪兽们盖上被子吧。'); yield 1.0; let left = [0, 1, 2, 3]; let n = 0;
    while (left.length) { const i = yield* seek(left, (j) => top(band[j])); left = left.filter((j) => j !== i); n++; const m = band[i]; m.covered = 1; m.quilt.visible = true; m.sq = 1; sound.tuck(); love(top(m), 4); say(['盖好啦。', '再盖一个。', '还有一个。', '都盖好啦！'][n - 1]); yield 0.6; }
    yield 1.8;
  } else for (const m of band) { m.covered = m.cover = 1; m.quilt.visible = true; }
  // lights out
  see(WINDOW, 2.0); say('最后，帮小王子关上灯。'); yield* press(() => WINDOW); sound.click(); yield* tween(1.2, (t) => { night = t; }); say('晚安，小王子。'); yield 3.4; see(); yield 0.8; sound.shoot(); yield* tween(2.2, (t) => { back.material.uniforms.uShot.value = t; }); back.material.uniforms.uShot.value = 0; say('晚安，小怪兽们。'); yield 4.2; over = true; quiet(); yield 0.4; $('again').hidden = false;
}
const begin = () => { tale = tell(); rest = null; };
function on(dt) { if (!tale) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tale.next(); if (r.done) tale = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); begin(); });

const mark = $('ring'); let zedT = 0; let snoreT = 4; first();
function step(dt) {
  time += dt; patience += dt; if (hush > 0 && (hush -= dt) <= 0) quiet(); on(dt); if (auto) { if (!tale && !over && time > 2) begin(); if (goal && patience > 1.4) { if (many) picked = many[0]; goal = null; } }
  yaw += (to - yaw) * Math.min(1, dt * 4); if (!hold) to *= Math.exp(-dt * 0.8); const T = aimAt(); const c = Math.min(1, dt * 1.6); view.x += (T.x - view.x) * c; view.y += (T.y - view.y) * c; view.z += (T.z - view.z) * c; view.k += ((upright() ? aim.k : 1 + (aim.k - 1) * 0.7) - view.k) * c;
  // the towers
  for (const s of SPOTS) { const t = towers[s.i]; const g = s.grow; s.bounce *= Math.exp(-dt * 4); const pop = g < 1 ? soft(g) * (1 + Math.sin(g * Math.PI) * 0.25) : 1; t.visible = g > 0; t.scale.set(pop * (1 + s.bounce * 0.10 * Math.sin(time * 30)), Math.max(0.001, pop) * (1 - s.bounce * 0.08), pop * (1 + s.bounce * 0.10 * Math.sin(time * 30))); if (g >= 1 && s.sing > 0 && (s.noteT -= dt * s.sing) < 0) { s.noteT = 0.55; const from = s.top.clone().add(V(any(-0.15, 0.15), 0.1, 0.2)); const m = s.to && s.to.lie < 0.5 && s.sing > 0.5 ? top(s.to) : null; const v = m ? m.sub(from).multiplyScalar(0.55) : V(any(-0.15, 0.15), 0.5, 0); specks.add(NOTE, from.x, from.y, from.z, { vx: v.x, vy: v.y + 0.25, vz: v.z, life: m ? 1.9 : 2.4, size: any(0.26, 0.36) }); } }
  for (const p of pads) p.children[1].scale.setScalar(1 + 0.08 * Math.sin(time * 2));
  // the band
  for (const m of band) {
    m.group.visible = m.blob.visible = m.out; if (!m.out) continue; const p = onPath(m.f, m.side); if (m.lie > 0) p.lerp(m.bed, soft(m.lie)); const awake = 1 - m.k; const beat = time * 5 * (1 - m.k * 0.6) + m.i * 1.3; m.sq *= Math.exp(-dt * 5); m.hit *= Math.exp(-dt * 9);
    m.group.position.set(p.x, p.y + 0.03 + Math.abs(Math.sin(beat)) * 0.10 * m.walking * awake * (1 - m.lie), p.z); m.group.rotation.y = mix(facing(m.f), m.bedSide > 0 ? -0.35 : 0.35, soft(m.lie)); m.blob.position.set(p.x, lie(p.x, p.z) + 0.03, p.z); m.blob.scale.setScalar(m.s * (1 + m.lie * 0.25));
    const sx = m.s * (1 + 0.07 * m.sq); const sy = m.s * (1 - 0.10 * m.sq + 0.03 * Math.sin(time * 1.6 + m.i) * m.lie); m.group.scale.set(sx, sy, sx); m.body.rotation.set(0.10 * m.lie, 0, Math.sin(beat) * 0.10 * m.walking * awake * (1 - m.lie) + 0.16 * m.lie * (m.bedSide > 0 ? 1 : -1)); m.body.position.y = -0.06 * m.lie;
    m.awake.visible = m.k < 0.8 && (time * 0.37 + m.i * 0.29) % 1 < 0.975; m.shut.visible = !m.awake.visible;
    m.arms.forEach((a, j) => { const r = a.userData.rest; const play = m.loud * awake * m.hit; const sl = soft(m.lie); a.rotation.set(mix(r.x - (m.what === 'drum' ? play * 0.6 * (j ? 1 : 0.3) : 0), 0.9, sl), mix(r.y + (m.what === 'pans' ? play * 0.45 * (j ? -1 : 1) : 0), 0, sl), mix(r.z, 0, sl)); });
    if (m.loud > 0.05 && (m.beat -= dt) < 0) { const k = Math.min(1, m.loud) * awake; if (m.what === 'drum') { m.beat = 0.46 / Math.max(0.3, awake); sound.drum(k, m.beatN++ % 4 === 0 ? 1.2 : 0.8); } else if (m.what === 'horn') { m.beat = 0.62 / Math.max(0.3, awake); sound.horn(k, m.beatN++); } else { m.beat = 0.86 / Math.max(0.3, awake); sound.clash(k); } m.hit = 1; }
    if (m.lie > 0.9 && (m.zed -= dt) < 0) { m.zed = any(2.0, 2.8); const z = top(m); specks.add(ZED, z.x + 0.2, z.y + 0.25, z.z, { vx: 0.12, vy: 0.30, life: 2.8, size: 0.16, grow: 0.16 }); }
    if (m.covered) m.cover = Math.min(1, m.cover + dt * 2.5); const qk = soft(m.cover); m.quilt.scale.set(qk * 1.04, mix(0.4, 1, qk), qk * 1.04);
  }
  if (tale && !goal && (snoreT -= dt) < 0) { snoreT = any(3.5, 6); const sl = band.filter((m) => m.lie > 0.9); if (sl.length) sound.snore(0.5); }
  // the boy in the window
  if (princeAsleep && !stir && (zedT -= dt) < 0) { zedT = 1.6; const p = home.window; specks.add(ZED, p.x + 0.28, p.y + 0.15, p.z + 0.3, { vx: 0.10, vy: 0.26, life: 3.2, size: 0.20 * (1 - night * 0.3), grow: 0.20 }); }
  U.uNight.value = mix(1 + stir * 0.25 * Math.sin(time * 18), 0.12, night); NIGHTLIGHT.w = mix(0.9, 0.08, night); back.material.uniforms.uStar.value = night;
  specks.step(dt); const g = goal && patience > wait ? goal() : null; mark.classList.toggle('on', !!g); if (g) { look(); const [x, y] = spot(g); mark.style.transform = `translate(${x}px,${y}px)`; }
}
function draw() {
  U.uTime.value = time; look(); scene.updateMatrixWorld(); const m = V(upright() ? 1.5 : 2.6, home.top.y + (upright() ? 0.35 : -0.3), home.top.z - 1).project(camera); back.material.uniforms.uMoon.value.set(m.x, Math.min(m.y, upright() ? 0.83 : 0.6)); specks.uPx.value = renderer.domElement.height / 2 / Math.tan(15 * Math.PI / 180) * view.k;
  if (!shaded) shadeAll(); renderer.setClearColor(0x2a4478, 1); film.draw(scene, camera); sound.tick();
}

// ---- a finger -----------------------------------------------------------------------------------------------------------------------------------------------
function tap(x, y) {
  if (!tale && !over) { begin(); return; } const far = (p) => { const [a, b] = spot(p); return Math.hypot(x - a, y - b); }; const near = Math.max(64, Math.min(W, H) * 0.17);
  if (many) { const hit = many.map((i) => [far(manyAt(i)), i]).sort((a, b) => a[0] - b[0])[0]; if (hit && hit[0] < near) { picked = hit[1]; goal = null; return; } } else if (goal && far(goal()) < near) { goal = null; return; }
  for (const m of band) if (m.out && far(top(m)) < 48) { m.sq = 1; if (m.lie > 0.5) { sound.snore(0.7); const z = top(m); specks.add(ZED, z.x + 0.2, z.y + 0.25, z.z, { vx: 0.12, vy: 0.30, life: 2.4, size: 0.16, grow: 0.16 }); } else { m.hit = 1; if (m.what === 'drum') sound.drum(0.6); else if (m.what === 'horn') sound.horn(0.6); else sound.clash(0.5); } return; }
  for (const s of SPOTS) if (s.grow >= 1 && far(s.top) < 50) { s.bounce = 1; sound.chime(s.i); spark(s.top, 6, 0.5); return; }
  if (far(WINDOW) < 46) { sound.pop(); const p = home.window; specks.add(ZED, p.x + 0.28, p.y + 0.15, p.z + 0.3, { vx: 0.10, vy: 0.26, life: 3, size: 0.2, grow: 0.2 }); return; } sound.hop();
}
canvas.addEventListener('pointerdown', (e) => { if (hold) return; sound.wake(); hold = { id: e.pointerId, x: e.clientX, far: 0 }; }); canvas.addEventListener('pointermove', (e) => { if (!hold || e.pointerId !== hold.id) return; const d = e.clientX - hold.x; hold.x = e.clientX; hold.far += Math.abs(d); to = Math.max(-0.2, Math.min(0.2, to - d * 0.0012)); }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => { if (!hold || e.pointerId !== hold.id) return; const h = hold; hold = null; if (k === 'pointerup' && h.far < 14) { look(); tap(e.clientX, e.clientY); } });
const button = $('note'); let offNow = false; function toggle() { offNow = !offNow; sound.wake(); sound.mute(offNow); button.classList.toggle('off', offNow); button.setAttribute('aria-pressed', String(!offNow)); } button.addEventListener('click', toggle);
addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) toggle(); if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') to = Math.max(-0.2, Math.min(0.2, to + (e.code === 'ArrowLeft' ? -0.06 : 0.06))); if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && document.activeElement?.tagName !== 'BUTTON') { sound.wake(); if (!tale && !over) begin(); else if (goal) { if (many) picked = many[0]; goal = null; } } });

// a slow machine is given fewer dots to paint
let t0 = 0; let slow = 0; let n60 = 0; function tick(t) { requestAnimationFrame(tick); const gap = t0 ? (t - t0) / 1000 : 0.016; t0 = t; if (gap < 1) { slow += gap; if (++n60 === 60) { if (slow / 60 > 0.030 && most > 1) { most = Math.max(1, most - 0.25); size(); } slow = n60 = 0; } } step(Math.min(0.05, gap)); draw(); }
for (let i = 0; i < 60; i++) step(1 / 60); look(); await document.fonts.load('24px Book', '嘘').catch(() => {}); requestAnimationFrame(tick);
window.__WALK__ = { step, draw, renderer, info: renderer.info, begin, sound, view, aim, U, band, SPOTS, spot: (...a) => { look(); return spot(Array.isArray(a[0]) ? V(...a[0]) : V(...a)); }, get goal() { const g = goal && patience > wait ? goal() : null; return g ? [g.x, g.y, g.z] : null; }, get over() { return over; }, get said() { return line.classList.contains('on') ? line.textContent : ''; } };
