// 《太阳，等等我》 - a swamp at sunset, and a small hippo who has not yet said good night to the sun, running after it through the water; friends climb on on the way, and at the sea it says good night. After a hippo drawn by three models and shown on X; the code and the drawing are our own.
import * as THREE from 'three';
import { U, V, Kit, NOISE, SKY, R, rnd, put, FLAT } from './kit.js';
import { hippo, egret, duck, frog, log } from './hippo.js';
import { swamp } from './swamp.js';
import { beams } from './post.js';
import { bits, SPARK, HEART, ZED, NOTE } from './fx.js';
import * as sound from './sound.js';

const q = new URLSearchParams(location.search); const auto = q.has('auto'); const $ = (id) => document.getElementById(id); const canvas = $('c'); const soft = (t) => t * t * (3 - 2 * t); const any = (a, b) => a + Math.random() * (b - a); const mix = (a, b, t) => a + (b - a) * t; const upright = () => innerHeight > innerWidth;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('still') }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
const scene = new THREE.Scene(); const world = new THREE.Group(); scene.add(world); const specks = bits(260); scene.add(specks.mesh);
// ---- the wood, which goes by -------------------------------------------------------------------------------------------------------------------------------
const land = swamp(); world.add(land.far); const bands = land.layers.map((L) => ({ ...L, copies: [-1, 0, 1].map((n) => { const m = new THREE.Mesh(L.mesh.geometry, L.mesh.material); m.userData.n = n; world.add(m); return m; }) }));
let dist = 0; let run = 0; let runTo = 0; let ease = 2.5; const SPEED = 2.2; let atSea = false;
// ---- who is in it ----------------------------------------------------------------------------------------------------------------------------------------
const he = hippo(); he.group.rotation.y = -0.42; he.group.position.set(-0.25, 0, 0.2); world.add(he.group); const bird = egret(); bird.group.position.set(-0.42, 1.60, 0); bird.group.scale.setScalar(0.85); he.body.add(bird.group);
const duckling = Object.assign(duck(), { home: V(0.30, 0.62, 0), on: null, x: 99, z: 1.9 }); duckling.group.scale.setScalar(1.25); world.add(duckling.group);
const froggy = Object.assign(frog(), { home: V(0.18, 1.86, 0), on: null, x: 99, z: 1.65 }); froggy.group.scale.setScalar(1.35); world.add(froggy.group); const pad = new THREE.Group(); { const k = new Kit(); k.add(new THREE.CircleGeometry(0.62, 26, 0.3, 5.7).rotateX(-Math.PI / 2), 0x4c7a4c, put(0, 0.02, 0), 0); for (let j = 0; j < 10; j++) { const a = j * 0.628 * (j > 5 ? 1.5 : 1); k.ball(-0.32 + Math.cos(a) * 0.09, 0.08 + (j > 5 ? 0.05 : 0), 0.28 + Math.sin(a) * 0.09, 0.07, j > 5 ? 0xffe0d8 : 0xff9aa4, 0, 1, [0.7, 1.2, 0.7], 6); } pad.add(k.mesh()); } world.add(pad);
const wood = log(); world.add(wood); const things = [{ m: wood, x: 99, z: 0.45 }, { m: duckling.group, x: 99, z: 1.9, rider: duckling }, { m: pad, x: 99, z: 1.65, carry: froggy }];
// birds going home
const flock = [[-0.9, 6.2, -20, 0.34], [-1.7, 6.6, -22, 0.30], [-0.2, 6.7, -23, 0.28], [-2.4, 7.1, -24, 0.26]].map(([x, y, z, s]) => { const k = new Kit(); for (const e of [-1, 1]) k.fan([V(0, 0, 0), V(e * 0.5, 0.26, 0), V(e * 1.15, 0.10, 0), V(e * 0.5, 0.12, 0)], V(0, 0, 1), 0x4a1c34, [0, 1, 3, 1, 2, 3], FLAT); const m = k.mesh(); m.position.set(x, y, z); m.scale.setScalar(s); world.add(m); return m; });
// splashes
const crowns = [[-1.02, 0.50, 1], [0.86, 0.62, 0.9], [-0.1, 0.3, 1.5]].map(([x, z, s], j) => { const k = new Kit(); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832; const h = R(0.22, 0.52); const o = R(0.16, 0.24); const tip = V(Math.cos(a) * (o + h * 0.65), h, Math.sin(a) * (o + h * 0.65)); const p = [V(Math.cos(a) * o, -0.05, Math.sin(a) * o), V(Math.cos(a) * (o + h * 0.16), h * 0.5, Math.sin(a) * (o + h * 0.16)), tip]; k.tube(p, [0.060, 0.030, 0.006], new THREE.Color(1.35, 0.92, 0.56), FLAT, 6); if (i % 2) k.ball(tip.x * 1.12, tip.y * 1.12, tip.z * 1.12, 0.026, new THREE.Color(1.6, 1.1, 0.64), FLAT, 1, [1, 1, 1], 8); } const m = k.mesh(); m.position.set(x, 0, z); world.add(m); return { m, j, s, big: 0 }; });
const N = 340; const drops = Array.from({ length: N }, () => ({ foot: Math.floor(rnd() * 4), a: rnd(), v: R(0.5, 1.6), w: R(-2.4, 0.6), d: R(-0.9, 0.9), s: R(0.008, 0.034) })); const dg = new THREE.InstancedBufferGeometry(); { const s = new THREE.IcosahedronGeometry(1, 1); dg.setAttribute('position', s.attributes.position); const D = new Float32Array(N * 4); dg.setAttribute('iD', new THREE.InstancedBufferAttribute(D, 4)); dg.instanceCount = N; } const spray = new THREE.Mesh(dg, new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'attribute vec4 iD; varying vec3 vN; varying float vY; void main() { vN = normalize(position); vY = iD.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position * iD.w * vec3(1., 1.5, 1.) + iD.xyz, 1.); }', fragmentShader: 'varying vec3 vN; varying float vY; uniform float uSet; void main() { if (vY < 0.) discard; gl_FragColor = vec4(mix(mix(vec3(1.15, .70, .42), vec3(1.7, 1.25, .72), vN.y * .5 + .5), vec3(.7, .8, 1.2), uSet * .7), 1.); }' })); spray.frustumCulled = false; world.add(spray);

// ---- sky and water --------------------------------------------------------------------------------------------------------------------------------------
const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { ...U, uInv: { value: new THREE.Matrix4() }, uS: { value: new THREE.Vector2() }, uBig: { value: 0.06 }, uFace: { value: 0 }, uWink: { value: 0 }, uStars: { value: 0 }, uStar: { value: 0 }, uStarAt: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 vS; void main() { vS = position.xy; gl_Position = vec4(position.xy, .9999, 1.); }', fragmentShader: `varying vec2 vS; uniform mat4 uInv; uniform vec2 uS; uniform float uTime, uFlip, uBig, uSet, uFace, uWink, uStars, uStar; uniform vec2 uStarAt; ${NOISE} ${SKY}
  void main() { vec4 a = uInv * vec4(vS, 1., 1.); vec3 d = normalize(a.xyz / a.w - cameraPosition); d.y *= uFlip; vec2 p = vec2(d.x, d.y) / max(.2, -d.z); vec3 c = sky(p, uS); float r = length(p - uS); c = mix(c, mix(vec3(.30, .14, .34), vec3(.05, .05, .17), smoothstep(-.02, .30, p.y)), uSet * .9); float disc = smoothstep(uBig + .001, uBig - .001, r) * step(.0, p.y + .003); c = mix(c, mix(vec3(1.36, 1.14, .64), vec3(1.40, .84, .34), smoothstep(uS.y + .05, uS.y - .07, p.y)), disc);
    // when it is said good night to, it has a face
    if (uFace > 0. && uFlip > 0.) { vec2 f = (p - uS) / uBig; float ink = 0.; for (int i = 0; i < 2; i++) { float s = i == 0 ? -1. : 1.; vec2 e = f - vec2(s * .36, .16); float shut = i == 1 ? uWink : 0.; ink = max(ink, mix(smoothstep(.12, .09, length(e * vec2(1., 1.1))), smoothstep(.045, .02, abs(e.y + .04 * cos(e.x * 9.))) * step(abs(e.x), .14), shut)); } vec2 m = f - vec2(0., .02); ink = max(ink, smoothstep(.05, .025, abs(length(m) - .42)) * step(m.y, -.18)); vec2 ch = vec2(abs(f.x) - .55, f.y + .12); float blush = smoothstep(.16, .05, length(ch)); c = mix(c, vec3(1.45, .62, .42), blush * disc * uFace * .5); c = mix(c, vec3(.42, .14, .10), ink * disc * uFace); }
    // and when it has gone, the stars
    if (uStars > 0. || uStar > 0.) { vec2 g = p * 60.; vec2 id = floor(g); vec2 fr = fract(g) - .5 - (vec2(h2(id), h2(id + 9.)) - .5) * .7; float st = step(.93, h2(id + 3.)) * smoothstep(.10, .02, length(fr)) * smoothstep(.03, .12, p.y); c += vec3(1., .95, .85) * st * uStars * (.5 + .5 * sin(uTime * 2.5 + h2(id) * 40.)); vec2 o = p - uStarAt; float big = smoothstep(.010, .0, length(o)) + exp(-length(o) * 90.) * .6 + smoothstep(.0015, .0, abs(o.x)) * smoothstep(.04, .0, abs(o.y)) * .7 + smoothstep(.0015, .0, abs(o.y)) * smoothstep(.04, .0, abs(o.x)) * .7; c += vec3(1.3, 1.15, .8) * big * uStar * (.85 + .15 * sin(uTime * 4.)); }
    float cl = fbm(vec3(p.x * 4. + uTime * .004, p.y * 26., 1.)); c = mix(c, mix(vec3(1., .50, .30) * 1.02, vec3(.20, .13, .30), uSet), smoothstep(.56, .74, cl) * smoothstep(.05, .16, p.y) * smoothstep(.50, .22, p.y) * .55); c = mix(c, mix(vec3(.42, .14, .34), vec3(.09, .06, .18), uSet), smoothstep(.60, .78, fbm(vec3(p.x * 3., p.y * 20., 7.))) * smoothstep(.16, .30, p.y) * .5);
    float hill = .004 + .016 * vn(vec3(p.x * 11., 3., 0.)) + .006 * vn(vec3(p.x * 40., 5., 0.)); c = mix(c, mix(vec3(.80, .30, .24), vec3(.10, .07, .18), uSet), smoothstep(.002, -.002, p.y - hill) * .9); gl_FragColor = vec4(c, 1.); }` })); back.frustumCulled = false; back.renderOrder = -50; scene.add(back);
const MIR = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, colorSpace: THREE.NoColorSpace }); const RINGS = Array.from({ length: 8 }, (_, i) => new THREE.Vector4(0, 0, -9, 0));
const water = new THREE.Mesh(new THREE.PlaneGeometry(900, 620, 1, 1).rotateX(-Math.PI / 2).translate(0, 0, -290), new THREE.ShaderMaterial({ uniforms: { ...U, uM: { value: MIR.texture }, uRes: { value: new THREE.Vector2() }, uR: { value: RINGS }, uDist: { value: 0 } }, vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 vP; uniform sampler2D uM; uniform vec2 uRes; uniform vec4 uR[8]; uniform float uTime, uFlip, uSet, uDist; ${NOISE}
  void main() { if (uFlip < 0.) discard; vec2 p = vP.xz + vec2(uDist, 0.); float far = length(vP - cameraPosition); vec2 n = vec2(vn(vec3(p.x * 1.6, p.y * 5.5, uTime * .5)), vn(vec3(p.x * 2.1 + 9., p.y * 6.5, uTime * .6))) - .5; n += (vec2(vn(vec3(p.x * 5., p.y * 16., uTime * .9)), vn(vec3(p.x * 5. + 3., p.y * 16., uTime * .9))) - .5) * .5; float foam = 0.; for (int i = 0; i < 8; i++) { vec2 d = (vP.xz - uR[i].xy) * vec2(1., 1.25); float l = length(d); float a = uR[i].z; float w = l - a * 1.5; float k = exp(-w * w * 90.) * max(0., 1. - a) * uR[i].w; n += normalize(d + 1e-4) * k * 1.6; foam += k * .8; float w2 = l - a * .95; foam += exp(-w2 * w2 * 160.) * max(0., 1. - a) * uR[i].w * .6; }
    vec2 uv = gl_FragCoord.xy / uRes + n * vec2(.012, .030) * clamp(14. / far, .25, 1.4); vec3 c = texture2D(uM, uv).rgb; vec3 E = normalize(cameraPosition - vP); float fr = mix(.60, 1., pow(1. - E.y, 2.)); vec3 deep = mix(vec3(.20, .07, .18), vec3(.04, .04, .12), uSet); c = mix(deep, c * vec3(.98, .88, .92), fr); float dash = smoothstep(.62, .78, vn(vec3(p.x * 1.4, p.y * 9., uTime * .35))) * smoothstep(.0, .2, .2); float l = dot(c, vec3(.4, .4, .2)); c += vec3(1.1, .62, .28) * dash * smoothstep(.35, .75, l) * .25; c += mix(vec3(1.25, .80, .46), vec3(.55, .60, .95), uSet) * foam; c = mix(c, vec3(.20, .06, .16), smoothstep(2.2, 8., vP.z) * .55); gl_FragColor = vec4(c, 1.); }` })); water.frustumCulled = false; scene.add(water);

const film = beams(renderer); const camera = new THREE.PerspectiveCamera(30, 1, 1, 700); let W = 1; let H = 1; let most = 1.5;
function size() { W = innerWidth; H = innerHeight; const dpr = Math.min(devicePixelRatio || 1, q.has('still') ? 3 : most); const w = Math.round(W * dpr); const h = Math.round(H * dpr); renderer.setPixelRatio(1); renderer.setSize(w, h, false); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; film.resize(w, h); MIR.setSize(Math.round(w * 0.6), Math.round(h * 0.6)); water.material.uniforms.uRes.value.set(w, h); camera.aspect = W / H; camera.fov = W < H ? 30 : 24; camera.updateProjectionMatrix(); }
addEventListener('resize', size); size();

// ---- the camera, and where the sun is ---------------------------------------------------------------------------------------------------------------------
let time = 0; let yaw = 0; let to = 0; let hold = null; const view = { x: 0, y: 0, k: 1 }; const aim = { x: 0, y: 0, k: 1 }; let sunY = 0.105; let sunTo = 0.105;
const see = (x = 0, y = 0, k = 1) => { aim.x = x; aim.y = y; aim.k = k; }; const sky = back.material.uniforms;
function look() { const up = upright(); const a = yaw + Math.sin(time * 0.2) * 0.02; const D = up ? 17.5 : 13; const T = up ? V(view.x, 2.15 + view.y, 0) : V(-1.0 + view.x, 1.75 + view.y, 0); camera.position.set(T.x + Math.sin(a) * D, (up ? 2.95 : 2.3) + view.y, Math.cos(a) * D); camera.lookAt(T); camera.zoom = view.k; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }
/** A place in the sky (x and y as slopes from where we stand), as a point far off in the world. */
const skyAt = (s) => camera.position.clone().add(V(s.x, s.y, -1).multiplyScalar(60));
function spot(p) { const v = p.clone().project(camera); return [(v.x * 0.5 + 0.5) * W, (0.5 - v.y * 0.5) * H]; }

// ---- words, and things to press --------------------------------------------------------------------------------------------------------------------------
const line = $('say'); let hush = 0; function say(text, s = 0) { line.textContent = text; line.classList.add('on'); hush = s; } const quiet = () => { line.classList.remove('on'); hush = 0; };
let goal = null; let patience = 0; let wait = 0.5;
function* press(at, w = 1.0) { goal = at; patience = 0; wait = w; yield () => !goal; sound.pop(); }
function* tween(T, f) { let t = 0; let was = time; while (t < 1) { t = Math.min(1, t + (time - was) / T); was = time; f(t); yield 0.001; } }
const love = (p, n = 5) => { for (let i = 0; i < n; i++) specks.add(HEART, p.x + any(-0.3, 0.3), p.y + any(0.1, 0.4), p.z + any(-0.1, 0.2), { vx: any(-0.2, 0.2), vy: any(0.3, 0.6), life: any(1.4, 2.2), size: 0.30 }); };
const spark = (p, n = 12, v = 0.9) => { for (let i = 0; i < n; i++) { const a = any(0, 6.28); specks.add(SPARK, p.x, p.y, p.z, { vx: Math.cos(a) * v, vy: Math.sin(a) * v + 0.4, vz: any(-0.3, 0.3), pull: 1.0, life: any(0.7, 1.3), size: any(0.14, 0.24) }); } };
const at = (o) => o.getWorldPosition(V()); const top = () => at(he.head).add(V(-0.3, 0.6, 0)); const stopX = () => (upright() ? 1.55 : 2.5);

// ---- what it does ------------------------------------------------------------------------------------------------------------------------------------------
let hop = -1; let sleep = 0; let sq = 0; let wet = 0;
/** Up, and down with a splash. `far`: going on over something while in the air. */
function* jump(far = false) { sound.whoosh(); sound.grunt(1); hop = 0; const was = runTo; if (far) { runTo = 2.0; ease = 6; } yield* tween(far ? 1.05 : 0.8, (t) => { hop = t; }); hop = -1; sq = 1; land_(); if (far) { runTo = was; ease = 2.5; } }
function land_() { sound.splash(1); for (const c of crowns) c.big = 1; const p = at(he.group); for (let i = 0; i < 4; i++) ring(p.x + any(-1, 1), p.z + any(-0.3, 0.8)); wet = 1; }
let ringAt = 0; const ring = (x, z, k = 1) => RINGS[ringAt++ % 8].set(x, z, 0, k);
/** Something coming along the water, which the hippo stops for. */
function* arrive(t) { t.x = upright() ? 7 : 11; t.m.visible = true; runTo = 1; yield () => t.x < stopX() + 0.85; runTo = 0; ease = 2.5; yield () => run < 0.05; }
/** A friend climbs on. */
function* board(r, parent) { const a = at(r.group); r.on = 'up'; r.group.visible = true; if (r === duckling) things[1].done = true; world.attach(r.group); sound.hop(); yield* tween(0.85, (t) => { const b = parent.localToWorld(r.home.clone()); r.group.position.lerpVectors(a, b, t); r.group.position.y += Math.sin(t * Math.PI) * 1.2; r.group.rotation.y = mix(r.group.rotation.y, -0.42, t * 0.2); }); parent.attach(r.group); r.group.position.copy(r.home); r.group.rotation.set(0, 0, 0); r.on = parent; sq = 1; spark(at(r.group), 8, 0.6); love(at(r.group).add(V(0, 0.3, 0)), 3); }

// ---- the story, told a piece at a time ---------------------------------------------------------------------------------------------------------------------
let over = false; let nights = 0; let tale = null; let rest = null; let fire = 0;
function home(r) { world.attach(r.group); r.on = null; r.group.rotation.set(0, Math.PI * 0.8, 0); }
function first() { dist = 0; run = runTo = 0; ease = 2.5; hop = -1; sleep = 0; atSea = false; land.far.visible = true; for (const b of bands) for (const c of b.copies) c.visible = true; for (const t of things) { t.x = 99; t.m.visible = false; t.done = false; } home(duckling); home(froggy); froggy.group.position.set(0, 0, 0); pad.add(froggy.group); froggy.group.position.set(0.05, 0.03, -0.05); froggy.group.rotation.set(0, Math.PI * 0.85, 0); froggy.on = 'pad'; sunY = sunTo = 0.105; U.uSet.value = 0; sky.uFace.value = sky.uWink.value = sky.uStars.value = sky.uStar.value = 0; fire = 0; see(); }
/** Everything that is behind, gone: there is only water, as far as the sun. */
function sea() { atSea = true; land.far.visible = false; for (const b of bands) for (const c of b.copies) c.visible = false; for (const t of things) if (!t.done) t.m.visible = false; for (const r of RINGS) r.w = 0; }
function* tell() {
  over = false; const again = nights++ > 0; const skip = again ? 0 : +(q.get('act') || 0); $('title').classList.add('gone'); goal = null;
  if (again) { sound.song(0); yield* tween(0.9, (t) => { film.fade.value = 1 - soft(t); }); first(); yield 0.2; yield* tween(1, (t) => { film.fade.value = soft(t); }); }
  if (skip < 2) {
    yield 0.5; say('太阳要下山了。'); yield 3.2; say('小河马还没跟太阳说晚安呢！'); sq = 1; sound.grunt(); yield 3.6; say('太阳，等等我——'); sound.grunt(1); runTo = 1; yield 1.2; sound.song(1); sunTo = 0.09; yield 2.2;
    say('点点小河马，跳一下！'); yield* press(top, 0.6); yield* jump(); say('扑通！'); yield 2.6;
  } else { runTo = run = 1; sound.song(1); sunTo = sunY = 0.09; }
  if (skip < 3) { say('前面漂来一根大木头。'); yield* arrive(things[0]); say('跳过去！'); yield* press(top); yield* jump(true); say('跳过去啦！'); yield 2.4; } else runTo = run = 1;
  if (skip < 4) {
    say('水里有一只小鸭子。'); yield* arrive(things[1]); say('“我也想去看太阳！”'); sound.quack(); yield 2.4; say('点点小鸭子，带上它。'); yield* press(() => at(duckling.group).add(V(0, 0.4, 0))); sound.quack(1.2); yield* board(duckling, he.head); sound.song(2); say('坐稳啦！'); runTo = 1; sunTo = 0.075; yield 2.6;
  } else { yield* board(duckling, he.head); sound.song(2); runTo = run = 1; sunTo = sunY = 0.075; }
  if (skip < 5) {
    say('荷叶上蹲着一只小青蛙。'); yield* arrive(things[2]); say('“呱！也带上我！”'); sound.croak(); yield 2.4; yield* press(() => at(froggy.group).add(V(0, 0.4, 0))); sound.croak(); yield* board(froggy, he.body); sound.song(3); say('大家一起追太阳！'); runTo = 1; sunTo = 0.06; yield 2.8;
  } else { yield* board(froggy, he.body); sound.song(3); runTo = run = 1; sunTo = sunY = 0.06; }
  if (skip < 6) {
    say('太阳快落下去了！'); sunTo = 0.045; yield 2.6; say('点三下，快跑！');
    for (let i = 0; i < 3; i++) { yield* press(top, 0.5); runTo = 1 + 0.3 * (i + 1); sq = 1; sound.count(i + 1); sound.grunt(i); for (const c of crowns) c.big = 0.6; say(['快一点！', '再快一点！', '冲呀——'][i]); yield 0.5; } yield 3.2;
  }
  // the sea
  yield* tween(0.9, (t) => { film.fade.value = 1 - soft(t); }); sea(); runTo = run = 0.5; sunY = sunTo = 0.03; quiet(); yield 0.3; yield* tween(1.0, (t) => { film.fade.value = soft(t); }); runTo = 0; say('跑呀跑，跑到了大海边。'); yield 3.6;
  say('太阳，晚安！'); sound.grunt(); yield* press(() => skyAt(sky.uS.value)); sound.chime(); yield* tween(0.8, (t) => { sky.uFace.value = soft(t); }); say('太阳眨眨眼：“明天见！”'); sound.song(4); yield 0.6; yield* tween(0.35, (t) => { sky.uWink.value = Math.sin(t * Math.PI); }); yield 3.2;
  say('太阳回家睡觉了。'); sunTo = -0.08; yield* tween(4.5, (t) => { U.uSet.value = soft(t); sky.uFace.value = 1 - soft(Math.min(1, t * 2)); sky.uStars.value = soft(Math.max(0, t * 1.6 - 0.6)) * 0.4; }); sound.song(0); yield 0.6;
  say('点亮第一颗星星。'); yield* press(() => skyAt(sky.uStarAt.value)); sound.twinkle(); yield* tween(1.2, (t) => { sky.uStar.value = soft(t); }); say('一颗，两颗……满天星星。'); yield* tween(2.5, (t) => { sky.uStars.value = 0.4 + 0.6 * t; }); fire = 1; yield 1.6;
  say('小河马打了个哈欠……'); sound.yawn(); yield* tween(2.6, (t) => { sleep = soft(t); }); yield 0.8; say('晚安，小河马。'); yield 4.4; over = true; quiet(); yield 0.4; $('again').hidden = false;
}
const begin = () => { tale = tell(); rest = null; };
function on(dt) { if (!tale) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tale.next(); if (r.done) tale = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); begin(); });

let pace = 0; let last = -1; let zed = 2; let fireT = 0; const FEET = he.legs.map(() => V()); const mark = $('ring'); first();
function step(dt) {
  time += dt; patience += dt; if (hush > 0 && (hush -= dt) <= 0) quiet(); on(dt); if (auto) { if (!tale && !over && time > 2) begin(); if (goal && patience > 1.4) goal = null; }
  yaw += (to - yaw) * Math.min(1, dt * 4); if (!hold) to *= Math.exp(-dt * 0.8); const c = Math.min(1, dt * 1.6); for (const k of ['x', 'y', 'k']) view[k] += (aim[k] - view[k]) * c;
  run += (runTo - run) * Math.min(1, dt * ease); const go = SPEED * run * dt; dist += go; water.material.uniforms.uDist.value = dist; sunY += (sunTo - sunY) * Math.min(1, dt * 0.5);
  for (const b of bands) { const raw = -dist * b.k; const o = raw - b.P * Math.round(raw / b.P); for (const m of b.copies) m.position.x = o + m.userData.n * b.P; }
  for (const t of things) { if (t.done) continue; if (t.x > 90) { t.m.visible = false; continue; } t.x -= go; t.m.position.set(t.x, Math.sin(time * 2 + t.z) * 0.02, t.z); t.m.rotation.y = t.m === wood ? 0.15 : t.m === pad ? 0 : Math.PI * 0.85 + Math.sin(time * 1.5) * 0.15; if (t.x < -9) { t.x = 99; t.m.visible = false; } }
  // a run that bounds: hind legs together, then fore legs; standing still, it only breathes
  const r = Math.min(1, run); pace += dt * 8.6 * Math.max(run, 0) ** 0.7; const air = hop >= 0 ? Math.sin(hop * Math.PI) : 0; sq *= Math.exp(-dt * 5); wet *= Math.exp(-dt * 1.5);
  he.legs.forEach((l, i) => { const ph = pace + (i > 1 ? 2.3 : 0) + (i % 2 ? 0.5 : 0); const s = Math.sin(ph); l.p.rotation.z = s * 0.95 * r * (1 - air) + air * (i > 1 ? -0.7 : 0.7) + sleep * (i > 1 ? 1.2 : -1.2); l.p.position.y = 0.74 + Math.max(0, Math.cos(ph)) * 0.20 * r; FEET[i].set(0.02, -0.62, 0).applyMatrix4(l.p.matrixWorld); });
  const b = Math.sin(pace + 0.6); he.body.position.y = 0.10 + 0.14 * Math.max(0, b) * r + 0.02 * Math.sin(time * 1.4) * (1 - r); he.body.rotation.z = Math.sin(pace + 1.6) * 0.075 * r - air * 0.15 * (hop < 0.5 ? 1 : -1) * 0 + 0.05 * sleep; he.group.position.y = air * 1.35 - sleep * 0.55; he.group.scale.set(1 + 0.06 * sq, 1 - 0.08 * sq, 1 + 0.06 * sq);
  he.head.rotation.z = -0.02 + Math.sin(pace + 2.6) * 0.10 * r - 0.18 * sleep; he.chin.rotation.z = -0.22 - 0.08 * Math.sin(pace * 0.5) * r + 0.24 * sleep + (hop >= 0 ? -0.15 * air : 0); he.tail.rotation.z = Math.sin(pace) * 0.5 * r + Math.sin(time * 3) * 0.2 * (1 - r) * (1 - sleep); he.shut.visible = sleep > 0.5 || (time * 0.31) % 1 > 0.975;
  bird.group.position.y = 1.60 + Math.max(0, -b) * 0.10 * r; bird.wings.forEach((w, i) => { w.rotation.x = (i ? -1 : 1) * (r > 0.1 || air > 0 ? 0.55 + Math.sin(pace * 1.0 + 1) * 0.45 : 0.05); }); flock.forEach((m, i) => { m.position.x += dt * (0.05 - run * 0.3); if (m.position.x < -16) m.position.x += 30; m.scale.y = m.scale.x * (0.7 + 0.5 * Math.sin(time * 3 + i)); });
  duckling.wings.forEach((w, i) => { w.rotation.x = (i ? -1 : 1) * (duckling.on === 'up' ? 0.8 + Math.sin(time * 30) * 0.6 : 0.1 + Math.max(0, Math.sin(time * 6)) * 0.15 * r); }); if (duckling.on && duckling.on !== 'up') duckling.group.position.y = duckling.home.y + Math.abs(Math.sin(pace)) * 0.04 * r; if (froggy.on && froggy.on !== 'up' && froggy.on !== 'pad') froggy.group.position.y = froggy.home.y + Math.abs(Math.sin(pace + 1)) * 0.05 * r;
  // feet in the water
  const beat = Math.floor(pace / 3.1416); if (beat !== last && hop < 0 && r > 0.2) { last = beat; for (const j of beat % 2 ? [2, 3] : [0, 1]) ring(FEET[j].x, FEET[j].z, Math.min(1, run)); sound.plop(Math.min(1, run) * 0.8); } for (const g of RINGS) { g.z += dt * 0.85; g.x -= go; }
  for (const k of crowns) { k.big *= Math.exp(-dt * 2.2); const t = ((pace + (k.j % 2 ? 2.3 : 0)) / 6.2832) % 1; const w = k.j === 2 ? k.big : Math.max(r * (1 - air), k.big); const e = Math.sin(Math.min(1, t * 1.6) * 3.1416); const big = k.j === 2 ? Math.sin(Math.min(1, (1 - k.big) * 1.6) * 3.1416) * (k.big > 0.05 ? 1 : 0) : e; k.m.scale.set(k.s * (0.6 + t * 0.8) * (1 + k.big), k.s * Math.max(0.01, big * w), k.s * (0.6 + t * 0.8) * (1 + k.big)); k.m.visible = w > 0.03; }
  const D = dg.attributes.iD.array; const sp = Math.max(Math.min(1, run) * (1 - air), wet); drops.forEach((d, i) => { const t = (time * 1.5 + d.a) % 1; const x = [-1.05, -0.85, 0.75, 0.95][d.foot] + d.w * t * 0.9; const y = d.v * t * 3.1 - t * t * 4.4; D.set([x * 0.92 - 0.2, y * 0.8 * (0.5 + 0.5 * sp), 0.45 + d.d * (0.3 + t), d.s * (1 - t * 0.5) * (i / N < sp ? 1 : 0)], i * 4); }); dg.attributes.iD.needsUpdate = true;
  if (sleep > 0.6 && (zed -= dt) < 0) { zed = 2.2; const p = at(he.head).add(V(0.4, 0.8, 0.3)); specks.add(ZED, p.x, p.y, p.z, { vx: 0.12, vy: 0.3, life: 3, size: 0.24, grow: 0.2 }); }
  if (fire && (fireT -= dt) < 0) { fireT = 0.35; specks.add(SPARK, any(-4, 4), any(0.4, 2.6), any(-2, 3), { vx: any(-0.15, 0.15), vy: any(-0.05, 0.12), vz: any(-0.1, 0.1), life: any(2.5, 4), size: any(0.08, 0.14), col: [1.2, 1.5, 0.6] }); }
  specks.step(dt); const g = goal && patience > wait ? goal() : null; mark.classList.toggle('on', !!g); if (g) { look(); const [x, y] = spot(g); mark.style.transform = `translate(${x}px,${y}px)`; }
}
function draw() {
  U.uTime.value = time; look(); const up = upright(); const inv = sky.uInv.value; inv.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); const s = U.uSun.value; const dx = s.x - camera.position.x; const dz = camera.position.z - s.z; sky.uS.value.set(dx / dz - (up ? 0.012 : 0), sunY * (up ? 1 : 0.8)); sky.uBig.value = up ? 0.062 : 0.066; sky.uStarAt.value.set(sky.uS.value.x + (up ? -0.075 : -0.22), up ? 0.165 : 0.125); const sc = V(camera.position.x + dx, camera.position.y + sky.uS.value.y * dz, s.z).project(camera); film.sun.set(sc.x * 0.5 + 0.5, sc.y * 0.5 + 0.5);
  specks.uPx.value = renderer.domElement.height / 2 / Math.tan(camera.fov / 2 * Math.PI / 180) * view.k;
  // the world upside down, for the water to give back
  U.uFlip.value = -1; world.scale.y = -1; water.visible = false; specks.mesh.visible = false; scene.updateMatrixWorld(); renderer.setRenderTarget(MIR); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(scene, camera); U.uFlip.value = 1; world.scale.y = 1; water.visible = true; specks.mesh.visible = true; scene.updateMatrixWorld(); film.draw(scene, camera); sound.tick();
}

// ---- a finger -----------------------------------------------------------------------------------------------------------------------------------------------
function tap(x, y) {
  if (!tale && !over) { begin(); return; } const far = (p) => { const [a, b] = spot(p); return Math.hypot(x - a, y - b); }; const near = Math.max(70, Math.min(W, H) * 0.20);
  if (goal && far(goal()) < near) { goal = null; return; }
  if (far(at(bird.group)) < 40) { sound.chirp(); return; } if (duckling.group.visible && far(at(duckling.group)) < 40) { sound.quack(); return; } if (far(at(froggy.group)) < 40) { sound.croak(); return; } if (far(top()) < 90) { sq = 1; if (sleep > 0.5) sound.yawn(); else sound.grunt(); return; } sound.plop(1); const p = V(0, 0, 0); ring(any(-2, 2), any(1, 3));
}
canvas.addEventListener('pointerdown', (e) => { if (hold) return; sound.wake(); hold = { id: e.pointerId, x: e.clientX, far: 0 }; }); canvas.addEventListener('pointermove', (e) => { if (!hold || e.pointerId !== hold.id) return; const d = e.clientX - hold.x; hold.x = e.clientX; hold.far += Math.abs(d); to = Math.max(-0.16, Math.min(0.16, to - d * 0.001)); }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => { if (!hold || e.pointerId !== hold.id) return; const h = hold; hold = null; if (k === 'pointerup' && h.far < 14) { look(); tap(e.clientX, e.clientY); } });
const button = $('note'); let offNow = false; function toggle() { offNow = !offNow; sound.wake(); sound.mute(offNow); button.classList.toggle('off', offNow); button.setAttribute('aria-pressed', String(!offNow)); } button.addEventListener('click', toggle);
addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) toggle(); if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') to = Math.max(-0.16, Math.min(0.16, to + (e.code === 'ArrowLeft' ? -0.05 : 0.05))); if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && document.activeElement?.tagName !== 'BUTTON') { sound.wake(); if (!tale && !over) begin(); else goal = null; } });

// a slow machine is given fewer dots to paint
let t0 = 0; let slow = 0; let n60 = 0; function tick(t) { requestAnimationFrame(tick); const gap = t0 ? (t - t0) / 1000 : 0.016; t0 = t; if (gap < 1) { slow += gap; if (++n60 === 60) { if (slow / 60 > 0.030 && most > 1) { most = Math.max(1, most - 0.25); size(); } slow = n60 = 0; } } step(Math.min(0.05, gap)); draw(); }
for (let i = 0; i < 64; i++) { step(1 / 60); scene.updateMatrixWorld(); } look(); await document.fonts.load('24px Book', '河').catch(() => {}); requestAnimationFrame(tick);
window.__WALK__ = { step, draw, renderer, info: renderer.info, begin, sound, view, U, spot: (...a) => { look(); return spot(Array.isArray(a[0]) ? V(...a[0]) : V(...a)); }, get goal() { const g = goal && patience > wait ? goal() : null; return g ? [g.x, g.y, g.z] : null; }, get over() { return over; }, get said() { return line.classList.contains('on') ? line.textContent : ''; } };
