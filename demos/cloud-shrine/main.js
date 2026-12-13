// 《云上的小神社》 - a small island afloat in the clouds, with a shrine, a pond that spills over its edge, cherry trees, and a fox who keeps the lanterns. At dusk you help the fox light them, ring the shrine bell to call the fireflies home out of the clouds, float the paper lanterns, and guide the last lost firefly back. After a garden shown on X; the code and the drawing are our own.
import * as THREE from 'three';
import { U, V, Kit, R, put, NOISE, LEAF, ROCK } from './kit.js';
import { island, water, h, POND, TOP } from './isle.js';
import { buildings, floaters, fox, LANTERNS, flame } from './shrine.js';
import { dots } from './post.js';
import { bits, SPARK, HEART, ZED } from './fx.js';
import * as sound from './sound.js';

const q = new URLSearchParams(location.search); const $ = (id) => document.getElementById(id); const canvas = $('c'); const PIX = Number(q.get('pix') || 1.5); const auto = q.has('auto');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('still') }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
const scene = new THREE.Scene(); const soft = (t) => t * t * (3 - 2 * t); const mix = (a, b, t) => a + (b - a) * t; const any = R;
// ---- the island and what is on it ------------------------------------------------------------------------------------------------------------------------
scene.add(island(), water()); { const k = new Kit(); buildings(k); scene.add(k.mesh()); }
const drift = new THREE.Group(); drift.position.set(POND.x - 0.2, 0, POND.z - 0.1); { const k = new Kit(); floaters(k); const m = k.mesh(); m.position.set(-(POND.x - 0.2), 0, -(POND.z - 0.1)); drift.add(m); } scene.add(drift);
const SEAT = V(0.62, h(0.62, 1.12), 1.12); const fx = fox(); fx.position.copy(SEAT); fx.rotation.y = 1.35; fx.scale.setScalar(1.35); scene.add(fx);
// ---- the sky, other islands far off, and cloud; all of it goes blue at night --------------------------------------------------------------------------------
const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 vD; void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 vD; uniform float uNight; ${NOISE} void main() { float y = vD.y; vec3 c = mix(vec3(.74, .78, .83), vec3(.55, .63, .74), smoothstep(-.05, .55, y)); c = mix(c, vec3(.86, .87, .88), smoothstep(.0, -.4, y) * .6); c += vec3(1., .95, .85) * pow(max(0., dot(vD, normalize(vec3(-.62, .66, .42)))), 6.) * .12; vec3 n = mix(vec3(.15, .18, .30), vec3(.08, .10, .20), smoothstep(-.05, .5, y)); n = mix(n, vec3(.20, .23, .36), smoothstep(.0, -.4, y) * .6); gl_FragColor = vec4(mix(c, n, uNight), 1.); }` }));
sky.renderOrder = -10; scene.add(sky);
{ const k = new Kit(); for (const [x, y, z, s] of [[-26, -2, -34, 2.2], [24, 1, -40, 2.8]]) { k.add(new THREE.ConeGeometry(1.6 * s, 3.6 * s, 7, 3).rotateX(Math.PI), 0x6a6a64, put(x, y - 1.8 * s, z, 1, R(0, 3)), ROCK); k.add(new THREE.CylinderGeometry(1.6 * s, 1.5 * s, 0.4 * s, 7), 0x5a7442, put(x, y + 0.05 * s, z), LEAF); for (let i = 0; i < 3; i++) k.add(new THREE.IcosahedronGeometry(R(0.5, 0.8) * s, 1), i ? 0x587a40 : 0xe0bcc0, put(x + R(-0.8, 0.8) * s, y + R(0.6, 1.2) * s, z + R(-0.6, 0.6) * s, [1, 0.8, 1]), LEAF); } scene.add(k.mesh()); }
const puff = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uSeed: { value: 0 } }, vertexShader: 'varying vec2 vU; varying vec3 vP; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `varying vec2 vU; varying vec3 vP; uniform float uSeed, uTime, uNight; ${NOISE} void main() { vec2 p = vU - .5; float n = fbm(vec3(vU * vec2(3., 2.) + vec2(uTime * .02, 0.), uSeed)); float a = smoothstep(.5, .1, length(p * vec2(1., 1.7)) - (n - .5) * .45); a *= smoothstep(-.05, .25, vU.y) * .9; float t = smoothstep(.15, .75, vU.y + (n - .5) * .5); vec3 c = mix(vec3(.66, .70, .77), vec3(.98, .98, .98), t); c = mix(c, mix(vec3(.12, .14, .26), vec3(.42, .47, .64), t), uNight); gl_FragColor = vec4(c, min(1., a * 1.25)); }` });
const clouds = []; for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283 + R(-0.2, 0.2); const r = i < 8 ? R(0.5, 3.0) : R(4.5, 9.5); const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), puff.clone()); m.material.uniforms = { ...U, uSeed: { value: R(0, 50) } }; const s = i < 8 ? R(7, 10) : R(6, 11); m.scale.set(s, s * 0.55, 1); m.position.set(Math.cos(a) * r, i < 8 ? R(-6.5, -4.8) : R(-4.5, -1.5), Math.sin(a) * r); m.userData = { x: m.position.x, v: R(0.02, 0.06) }; m.renderOrder = 5; scene.add(m); clouds.push(m); }
// ---- fireflies: out in the clouds until called, then home over the pond ----------------------------------------------------------------------------------------
const NF = 40; const LOST = 0; const LOSTAT = V(1.45, 0.25, 4.6); const flies = Array.from({ length: NF }, (_, i) => { const a = any(0, 6.28); const r = any(6, 10); const from = i === LOST ? LOSTAT.clone() : V(Math.cos(a) * r, any(-5.5, -3), Math.sin(a) * r); return { p: from.clone(), from, to: V(POND.x - 0.3 + any(-1.2, 1.0), any(0.95, 1.9), POND.z + any(-1.0, 0.8)), t: -1, dur: any(3.5, 6), wait: any(0, 2.5), ph: any(0, 6.28), nose: false }; });
const fpos = new Float32Array(NF * 3); const fglow = new Float32Array(NF); const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fpos, 3)); fg.setAttribute('aG', new THREE.BufferAttribute(fglow, 1));
const fmat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: { value: 1 } }, vertexShader: 'attribute float aG; uniform float uPx; varying float vG; void main() { vG = aG; vec4 v = modelViewMatrix * vec4(position, 1.); gl_PointSize = aG > 0. ? clamp(uPx * .12 / -v.z * max(1., aG), 2., 6.) : 0.; gl_Position = aG > 0. ? projectionMatrix * v : vec4(2., 2., 2., 1.); }', fragmentShader: 'varying float vG; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(1.7, 1.75, .75) * vG * smoothstep(1., .3, d), 1.); }' });
const fireflies = new THREE.Points(fg, fmat); fireflies.frustumCulled = false; fireflies.renderOrder = 8; scene.add(fireflies);
const specks = bits(160); scene.add(specks.mesh);

const film = dots(renderer); const camera = new THREE.PerspectiveCamera(22, 1, 1, 200); let W = 1; let H = 1;
const upright = () => W < H;
function size() { W = innerWidth; H = innerHeight; const dpr = Math.min(devicePixelRatio || 1, 3); renderer.setPixelRatio(1); renderer.setSize(Math.round(W * dpr), Math.round(H * dpr), false); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; film.resize(Math.round(W / pix), Math.round(H / pix)); camera.aspect = W / H; camera.updateProjectionMatrix(); }
let pix = PIX; addEventListener('resize', size); size();
// the island never moves, so its shadows are drawn once
const SH = new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: new THREE.DepthTexture(2048, 2048, THREE.FloatType) }); SH.depthTexture.minFilter = SH.depthTexture.magFilter = THREE.NearestFilter; const shCam = new THREE.OrthographicCamera(-6.5, 6.5, 6.5, -6.5, 1, 40); shCam.position.copy(U.uL.value).multiplyScalar(18); shCam.lookAt(0, 0, 0); shCam.updateMatrixWorld(); U.uShM.value.multiplyMatrices(shCam.projectionMatrix, shCam.matrixWorldInverse);
// ---- the camera: it looks at what the story is about, a little closer or further -----------------------------------------------------------------------------
let shaded = false; let time = 0; let yaw = 0; let to = 0; let hold = null; const WHOLE = V(0.25, 0.3, 0.4); const view = { t: WHOLE.clone(), k: 1 }; const aim = { t: WHOLE.clone(), k: 1 };
const see = (t = WHOLE, k = 1) => { aim.t.copy(t); aim.k = k; };
function look() { const up = upright(); const a = 0.62 + yaw + Math.sin(time * 0.15) * 0.03; const e = up ? 0.58 : 0.52; const D = up ? 52 : 37; const T = view.t.clone().add((up ? V(0, -0.9, 0) : V(-2.15, 0.7, 1.0)).multiplyScalar(1 / view.k));
  camera.position.set(T.x + Math.sin(a) * Math.cos(e) * D, T.y + Math.sin(e) * D, T.z + Math.cos(a) * Math.cos(e) * D); camera.lookAt(T); camera.zoom = view.k; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }
function spot(p) { const v = p.clone().project(camera); return [(v.x * 0.5 + 0.5) * W, (0.5 - v.y * 0.5) * H]; }
// ---- words, and things to press --------------------------------------------------------------------------------------------------------------------------
const line = $('say'); let hush = 0; function say(text, s = 0) { line.textContent = text; line.classList.add('on'); hush = s; } const quiet = () => { line.classList.remove('on'); hush = 0; };
let goal = null; let patience = 0; let wait = 0.5;
function* press(at, w = 1.0) { goal = at; patience = 0; wait = w; yield () => !goal; sound.pop(); }
function* tween(T, f) { let t = 0; let was = time; while (t < 1) { t = Math.min(1, t + (time - was) / T); was = time; f(t); yield 0.001; } }
const love = (p, n = 5) => { for (let i = 0; i < n; i++) specks.add(HEART, p.x + any(-0.15, 0.15), p.y + any(0.05, 0.2), p.z + any(-0.1, 0.1), { vx: any(-0.1, 0.1), vy: any(0.15, 0.35), life: any(1.4, 2.2), size: 0.13 }); };
const spark = (p, n = 10, v = 0.5) => { for (let i = 0; i < n; i++) { const a = any(0, 6.28); specks.add(SPARK, p.x, p.y, p.z, { vx: Math.cos(a) * v, vy: Math.sin(a) * v + 0.25, vz: any(-0.2, 0.2), pull: 0.6, life: any(0.7, 1.3), size: any(0.06, 0.11) }); } };
// ---- lights: each stone lantern has a switch (1 to 7); the shrine has 8, the paper lanterns 9 --------------------------------------------------------------------
const on = U.uOn.value; const lamp = new Array(8).fill(0); LANTERNS.forEach((_, i) => U.uLP.value[i].copy(flame(i))); U.uLP.value[7].set(-0.72, TOP + 0.75, -2.15);
/** Lantern i (0 to 6), the shrine (7) or the paper lanterns (8). */
function lit(i, v = 1) { on[i + 1] = v; if (i < 8) lamp[i] = v; }
// ---- the fox: hops from place to place, turns to look, and at last curls up --------------------------------------------------------------------------------------
let napping = 0; const NOSE = () => fx.localToWorld(V(0, 0.36, 0.23)); const face = (p) => { fx.rotation.y = Math.atan2(p.x - fx.position.x, p.z - fx.position.z); };
function* hops(...pts) { for (const [x, z] of pts) { const a = fx.position.clone(); const b = V(x, h(x, z), z); face(b); sound.hop(); yield* tween(0.42, (t) => { fx.position.lerpVectors(a, b, t); fx.position.y += Math.sin(t * Math.PI) * (0.22 + Math.max(0, b.y - a.y) * 0.9); }); yield 0.08; } }
// ---- the story, told a piece at a time ---------------------------------------------------------------------------------------------------------------------
let over = false; let nights = 0; let tale = null; let rest = null; let swarm = 0;
function first() { U.uNight.value = 0; sound.dark(0); for (let i = 1; i < 10; i++) on[i] = 0; lamp.fill(0); fx.position.copy(SEAT); fx.rotation.y = 1.35; napping = 0; swarm = 0; for (const f of flies) { f.t = -1; f.nose = false; f.wait = any(0, 2.5); f.p.copy(f.from); } see(); }
const swarmAt = () => V(POND.x - 0.3, 1.4, POND.z - 0.1);
function* tell() {
  over = false; const again = nights++ > 0; const skip = again ? 0 : +(q.get('act') || 0); $('title').classList.add('gone'); goal = null;
  if (again) { sound.song(0); yield* tween(0.9, (t) => { film.fade.value = 1 - soft(t); }); first(); yield 0.2; yield* tween(1, (t) => { film.fade.value = soft(t); }); }
  if (skip < 2) {
    yield 0.5; say('云海上，漂着一座小小的岛。'); sound.song(1); yield 3.4; see(V(0.6, 0.75, 1.3), 2.7); say('岛上住着一只小狐狸。'); sound.yip(); yield 3.0; say('它在等萤火虫回家。'); yield 3.0;
    say('太阳下山了。'); yield* tween(3.5, (t) => { U.uNight.value = 0.45 * soft(t); }); sound.dark(0.3);
    yield* hops([0.55, 1.5]); face(flame(0)); say('帮小狐狸点亮第一盏灯。'); yield* press(() => flame(0)); lit(0); sound.light(0); spark(flame(0)); say('亮了！'); yield 1.6;
  } else { U.uNight.value = 0.45; lit(0); fx.position.set(0.55, h(0.55, 1.5), 1.5); }
  if (skip < 3) {
    see(V(-0.4, 0.6, 0.4), 1.15); say('一盏接一盏，灯都亮起来了。'); yield 0.8; for (let i = 1; i < 7; i++) { lit(i); sound.light(i); spark(flame(i), 6, 0.35); yield 0.55; } yield 1.6;
  } else for (let i = 1; i < 7; i++) lit(i);
  if (skip < 4) {
    say('天黑了。萤火虫还没回来。'); yield* tween(3.5, (t) => { U.uNight.value = 0.45 + 0.55 * soft(t); }); sound.dark(1); sound.song(2);
    see(V(-0.45, 1.9, -1.8), 2.3); say('小狐狸跑上台阶，去摇神社的铃铛。'); yield* hops([0.15, 1.1], [-0.22, 0.6], [-0.2, 0.0], [-0.35, -0.9], [-0.5, -1.45], [-0.6, -1.75]); face(V(-0.72, 0, -2.95)); yield 0.4;
    say('点点铃铛，叫萤火虫回家。'); yield* press(() => V(-0.72, TOP + 0.95, -2.2)); sound.bell(); lit(7); say('叮铃——'); yield 1.8;
  } else { U.uNight.value = 1; sound.dark(1); sound.song(2); lit(7); fx.position.set(-0.6, h(-0.6, -1.75), -1.75); face(V(-0.72, 0, -2.95)); }
  if (skip < 5) {
    see(V(0.6, 0.2, 0.9), 1.0); sound.shimmer(); for (const f of flies) if (f !== flies[LOST]) f.t = 0; say('萤火虫从云里飞回来啦！'); yield 5.5;
    see(swarmAt().add(V(0, 0.4, 0)), 2.0); say('点点萤火虫，跟它们打个招呼。'); yield* press(swarmAt); sound.twinkle(); swarm = 1; say('它们排成了一颗心！'); yield 3.6; swarm = 0; yield 0.8;
  } else for (const f of flies) if (f !== flies[LOST]) { f.t = 1; f.p.copy(f.to); }
  if (skip < 6) {
    say('点点池塘，放小纸灯。'); yield* press(() => V(POND.x - 0.2, POND.y + 0.1, POND.z - 0.1)); sound.plop(); lit(8); spark(V(POND.x - 0.2, POND.y + 0.2, POND.z), 8, 0.4); say('纸灯漂呀漂。'); yield 3.2;
  } else lit(8);
  if (skip < 7) {
    see(V(1.0, 0.4, 2.6), 1.3); flies[LOST].t = -2; say('咦，云边还有一只小萤火虫，它迷路了。'); yield 3.4; say('点点它，给它照个路。'); yield* press(() => flies[LOST].p.clone()); sound.chime(); say('小萤火虫飞呀飞——'); see(V(-0.5, 1.9, -1.8), 2.2);
    const f = flies[LOST]; const a = f.p.clone(); const mid = a.clone().lerp(NOSE(), 0.5).add(V(0, 1.4, 0)); f.t = 3; yield* tween(3.4, (t) => { const s = soft(t); const b = NOSE(); f.p.set(mix(mix(a.x, mid.x, s), mix(mid.x, b.x, s), s), mix(mix(a.y, mid.y, s), mix(mid.y, b.y, s), s), mix(mix(a.z, mid.z, s), mix(mid.z, b.z, s), s)); }); f.nose = true; sound.yip(); love(NOSE()); say('落在了小狐狸的鼻子上。'); yield 3.2;
  }
  say('大家都回家了。'); yield 2.6; say('小狐狸打了个哈欠……'); sound.yawn(); yield* tween(2.4, (t) => { napping = soft(t); }); yield 0.6; say('晚安，云上的小岛。'); sound.song(0); yield 4.4; over = true; quiet(); yield 0.4; $('again').hidden = false;
}
const begin = () => { tale = tell(); rest = null; };
function on_(dt) { if (!tale) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tale.next(); if (r.done) tale = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); begin(); });
const mark = $('ring'); let zed = 2; first(); if (q.has('still') && !auto) for (let i = 1; i < 10; i++) on[i] = 1;
function step(dt) {
  time += dt; patience += dt; if (hush > 0 && (hush -= dt) <= 0) quiet(); on_(dt); if (auto) { if (!tale && !over && time > 2) begin(); if (goal && patience > 1.4) goal = null; }
  yaw += (to - yaw) * Math.min(1, dt * 3); if (!hold) to *= Math.exp(-dt * 0.5); const c = Math.min(1, dt * 1.4); view.t.lerp(aim.t, c); view.k += (aim.k - view.k) * c;
  for (const cl of clouds) cl.position.x = cl.userData.x + Math.sin(time * cl.userData.v + cl.userData.x) * 0.6;
  // the fox breathes; asleep, it lies down low
  const body = fx.children[0]; body.rotation.y = Math.sin(time * 0.6) * 0.08 * (1 - napping); fx.scale.set(1.35 * (1 + 0.15 * napping), 1.35 * (1 - 0.42 * napping + Math.sin(time * 1.6) * 0.01), 1.35 * (1 + 0.1 * napping));
  if (napping > 0.6 && (zed -= dt) < 0) { zed = 2.4; const p = fx.position.clone().add(V(0.1, 0.5, 0)); specks.add(ZED, p.x, p.y, p.z, { vx: 0.06, vy: 0.15, life: 3, size: 0.11, grow: 0.08 }); }
  // lantern light on the ground round each lantern grows with the dark
  for (let i = 0; i < 8; i++) U.uLK.value[i] = lamp[i] * (0.25 + 0.75 * U.uNight.value) * (i === 7 ? 1.8 : 1) * (1 + Math.sin(time * 7 + i * 3) * 0.04);
  drift.rotation.y += dt * 0.05 * on[9];
  // fireflies
  const L = swarmAt(); const right = V(1, 0, 0).applyQuaternion(camera.quaternion);
  flies.forEach((f, i) => {
    const p = f.p;
    if (f.nose) p.copy(NOSE()).add(V(0, 0.03, 0));
    else if (f.t === -2) p.copy(f.from).add(V(Math.sin(time * 0.9) * 0.25, Math.sin(time * 1.3) * 0.15, Math.cos(time * 0.7) * 0.2));
    else if (f.t >= 0 && f.t < 1) { if ((f.wait -= dt) < 0) { f.t = Math.min(1, f.t + dt / f.dur); const s = soft(f.t); const m = f.from.clone().lerp(f.to, 0.5).add(V(0, 2.2, 0)); p.set(mix(mix(f.from.x, m.x, s), mix(m.x, f.to.x, s), s), mix(mix(f.from.y, m.y, s), mix(m.y, f.to.y, s), s), mix(mix(f.from.z, m.z, s), mix(m.z, f.to.z, s), s)); } }
    else if (f.t >= 1 && f.t < 2) { let goalP = f.to.clone().add(V(Math.sin(time * 0.8 + f.ph) * 0.25, Math.sin(time * 1.1 + f.ph * 2) * 0.12, Math.cos(time * 0.6 + f.ph) * 0.25));
      if (swarm) { const a = i / NF * 6.283; const hx = 16 * Math.sin(a) ** 3 / 17; const hy = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17; goalP = L.clone().addScaledVector(right, hx * 0.9).add(V(0, hy * 0.9 + 0.45, 0)); }
      p.lerp(goalP, Math.min(1, dt * (swarm ? 3 : 1.2))); }
    fpos.set([p.x, p.y, p.z], i * 3); fglow[i] = f.t === -1 || (f.t >= 0 && f.t < 1 && f.wait > 0) ? 0 : (0.55 + 0.45 * Math.sin(time * 3.1 + f.ph * 5)) * (i === LOST ? 1.6 : 1) * (swarm && f.t >= 1 ? 1.8 : 1);
  }); fg.attributes.position.needsUpdate = true; fg.attributes.aG.needsUpdate = true;
  document.body.classList.toggle('night', U.uNight.value > 0.5); specks.step(dt); const g = goal && patience > wait ? goal() : null; mark.classList.toggle('on', !!g); if (g) { look(); const [x, y] = spot(g); mark.style.transform = `translate(${x}px,${y}px)`; }
}
function draw() {
  U.uTime.value = time; look(); for (const c of clouds) c.quaternion.copy(camera.quaternion); sky.position.copy(camera.position); scene.updateMatrixWorld();
  specks.uPx.value = film.low.height / 2 / Math.tan(camera.fov / 2 * Math.PI / 180) * view.k; fmat.uniforms.uPx.value = specks.uPx.value;
  if (!shaded) { shaded = true; U.uSh.value = null; U.uPass.value = 1; sky.visible = false; fireflies.visible = specks.mesh.visible = false; for (const c of clouds) c.visible = false; renderer.setRenderTarget(SH); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(scene, shCam); U.uPass.value = 0; U.uSh.value = SH.depthTexture; sky.visible = true; fireflies.visible = specks.mesh.visible = true; for (const c of clouds) c.visible = true; }
  film.band.set(...(upright() ? [0.34, 0.64] : [0.22, 0.78])); renderer.setClearColor(0xc8ccd0, 1); film.draw(scene, camera); sound.tick();
}
// ---- a finger -----------------------------------------------------------------------------------------------------------------------------------------------
function tap(x, y) {
  if (!tale && !over) { begin(); return; } const far = (p) => { const [a, b] = spot(p); return Math.hypot(x - a, y - b); }; const near = Math.max(64, Math.min(W, H) * 0.18);
  if (goal && far(goal()) < near) { goal = null; return; }
  if (far(fx.position.clone().add(V(0, 0.4, 0))) < 50) { if (napping > 0.5) sound.yawn(); else sound.yip(); love(NOSE(), 2); return; }
  for (let i = 0; i < 7; i++) if (lamp[i] && far(flame(i)) < 34) { sound.light(i); spark(flame(i), 6, 0.35); return; }
  if (far(V(POND.x - 0.2, POND.y, POND.z)) < 70) { sound.plop(); return; } sound.whoosh();
}
canvas.addEventListener('pointerdown', (e) => { if (hold) return; sound.wake(); hold = { id: e.pointerId, x: e.clientX, far: 0 }; });
canvas.addEventListener('pointermove', (e) => { if (!hold || e.pointerId !== hold.id) return; const d = e.clientX - hold.x; hold.far += Math.abs(d); hold.x = e.clientX; to = Math.max(-0.5, Math.min(0.5, to + d * 0.003)); });
for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, (e) => { if (!hold || e.pointerId !== hold.id) return; const was = hold; hold = null; if (k === 'pointerup' && was.far < 12) tap(e.clientX, e.clientY); });
const button = $('note'); let offNow = false; function toggle() { offNow = !offNow; sound.wake(); sound.mute(offNow); button.classList.toggle('off', offNow); button.setAttribute('aria-pressed', String(!offNow)); } button.addEventListener('click', toggle);
addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) toggle(); if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') to = Math.max(-0.5, Math.min(0.5, to + (e.code === 'ArrowLeft' ? -0.1 : 0.1))); if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && document.activeElement?.tagName !== 'BUTTON') { sound.wake(); if (!tale && !over) begin(); else goal = null; } });
// a slow machine is given bigger dots, so fewer of them
let t0 = 0; let slow = 0; let n60 = 0; function tick(t) { requestAnimationFrame(tick); const gap = t0 ? (t - t0) / 1000 : 0.016; t0 = t; if (gap < 1) { slow += gap; if (++n60 === 60) { if (slow / 60 > 0.030 && pix < 3) { pix += 0.5; size(); } slow = n60 = 0; } } step(Math.min(0.05, gap)); draw(); }
for (let i = 0; i < 30; i++) step(1 / 30); look(); await document.fonts.load('24px Book', '岛').catch(() => {}); requestAnimationFrame(tick);
window.__WALK__ = { step, draw, renderer, info: renderer.info, begin, sound, view, U, spot: (...a) => { look(); return spot(Array.isArray(a[0]) ? V(...a[0]) : V(...a)); }, get goal() { const g = goal && patience > wait ? goal() : null; return g ? [g.x, g.y, g.z] : null; }, get over() { return over; }, get said() { return line.classList.contains('on') ? line.textContent : ''; } };
