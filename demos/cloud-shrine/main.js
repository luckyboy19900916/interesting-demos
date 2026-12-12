// 《云上的小神社》 - a small island afloat in the clouds, with a shrine, a pond that spills over its edge, cherry trees, and a fox who keeps the lanterns. After a garden shown on X; the code and the drawing are our own.
import * as THREE from 'three';
import { U, V, Kit, R, rnd, put, NOISE, MIST, LEAF, PLAIN, ROCK } from './kit.js';
import { island, water, tree, h, edge, POND } from './isle.js';
import { buildings, fox } from './shrine.js';
import { dots } from './post.js';

const q = new URLSearchParams(location.search); const canvas = document.querySelector('#c'); const PIX = Number(q.get('pix') || 1.5);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('still') }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
const scene = new THREE.Scene();
// ---- the island and what is on it ------------------------------------------------------------------------------------------------------------------------
scene.add(island(), water()); { const k = new Kit(); buildings(k); scene.add(k.mesh()); }
const fx = fox(); fx.position.set(0.62, h(0.62, 1.12), 1.12); fx.rotation.y = 1.35; fx.scale.setScalar(1.35); scene.add(fx);
// ---- the sky, other islands far off, and cloud --------------------------------------------------------------------------------------------------------------
const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 vD; void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 vD; uniform float uNight; ${NOISE} void main() { float y = vD.y; vec3 c = mix(vec3(.74, .78, .83), vec3(.55, .63, .74), smoothstep(-.05, .55, y)); c = mix(c, vec3(.86, .87, .88), smoothstep(.0, -.4, y) * .6); c += vec3(1., .95, .85) * pow(max(0., dot(vD, normalize(vec3(-.62, .66, .42)))), 6.) * .12; gl_FragColor = vec4(c, 1.); }` }));
sky.renderOrder = -10; scene.add(sky);
{ const k = new Kit(); for (const [x, y, z, s] of [[-26, -2, -34, 2.2], [24, 1, -40, 2.8]]) { k.add(new THREE.ConeGeometry(1.6 * s, 3.6 * s, 7, 3).rotateX(Math.PI), 0x6a6a64, put(x, y - 1.8 * s, z, 1, R(0, 3)), ROCK); k.add(new THREE.CylinderGeometry(1.6 * s, 1.5 * s, 0.4 * s, 7), 0x5a7442, put(x, y + 0.05 * s, z), LEAF); for (let i = 0; i < 3; i++) k.add(new THREE.IcosahedronGeometry(R(0.5, 0.8) * s, 1), i ? 0x587a40 : 0xe0bcc0, put(x + R(-0.8, 0.8) * s, y + R(0.6, 1.2) * s, z + R(-0.6, 0.6) * s, [1, 0.8, 1]), LEAF); } scene.add(k.mesh()); }
const puff = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uSeed: { value: 0 } }, vertexShader: 'varying vec2 vU; varying vec3 vP; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `varying vec2 vU; varying vec3 vP; uniform float uSeed, uTime; ${NOISE} void main() { vec2 p = vU - .5; float n = fbm(vec3(vU * vec2(3., 2.) + vec2(uTime * .02, 0.), uSeed)); float a = smoothstep(.5, .1, length(p * vec2(1., 1.7)) - (n - .5) * .45); a *= smoothstep(-.05, .25, vU.y) * .9; vec3 c = mix(vec3(.66, .70, .77), vec3(.98, .98, .98), smoothstep(.15, .75, vU.y + (n - .5) * .5)); gl_FragColor = vec4(c, min(1., a * 1.25)); }` });
const clouds = []; for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283 + R(-0.2, 0.2); const r = i < 8 ? R(0.5, 3.0) : R(4.5, 9.5); const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), puff.clone()); m.material.uniforms = { ...U, uSeed: { value: R(0, 50) } }; const s = i < 8 ? R(7, 10) : R(6, 11); m.scale.set(s, s * 0.55, 1); m.position.set(Math.cos(a) * r, i < 8 ? R(-6.5, -4.8) : R(-4.5, -1.5), Math.sin(a) * r); m.userData = { x: m.position.x, v: R(0.02, 0.06) }; m.renderOrder = 5; scene.add(m); clouds.push(m); }

const film = dots(renderer); const camera = new THREE.PerspectiveCamera(22, 1, 1, 200); let W = 1; let H = 1;
function size() { W = innerWidth; H = innerHeight; const dpr = Math.min(devicePixelRatio || 1, 3); renderer.setPixelRatio(1); renderer.setSize(Math.round(W * dpr), Math.round(H * dpr), false); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; film.resize(Math.round(W / PIX), Math.round(H / PIX)); camera.aspect = W / H; camera.updateProjectionMatrix(); }
addEventListener('resize', size); size();
// the island never moves, so its shadows are drawn once
const SH = new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: new THREE.DepthTexture(2048, 2048, THREE.FloatType) }); SH.depthTexture.minFilter = SH.depthTexture.magFilter = THREE.NearestFilter; const shCam = new THREE.OrthographicCamera(-6.5, 6.5, 6.5, -6.5, 1, 40); shCam.position.copy(U.uL.value).multiplyScalar(18); shCam.lookAt(0, 0, 0); shCam.updateMatrixWorld(); U.uShM.value.multiplyMatrices(shCam.projectionMatrix, shCam.matrixWorldInverse);
let shaded = false; let time = 0; let yaw = 0; let to = 0; let hold = null;
function step(dt) { time += dt; yaw += (to - yaw) * Math.min(1, dt * 3); if (!hold) to *= Math.exp(-dt * 0.5); for (const c of clouds) { c.position.x = c.userData.x + Math.sin(time * c.userData.v + c.userData.x) * 0.6; } fx.children[0].rotation.y = Math.sin(time * 0.6) * 0.08; }
function look() { const up = W < H; const a = 0.62 + yaw + Math.sin(time * 0.15) * 0.03; const e = up ? 0.58 : 0.52; const D = up ? 52 : 37; const T = up ? V(0.25, -0.6, 0.4) : V(-1.9, 1.0, 1.4); camera.position.set(T.x + Math.sin(a) * Math.cos(e) * D, T.y + Math.sin(e) * D, T.z + Math.cos(a) * Math.cos(e) * D); camera.lookAt(T); camera.updateMatrixWorld(); }
function draw() {
  U.uTime.value = time; look(); for (const c of clouds) c.quaternion.copy(camera.quaternion); sky.position.copy(camera.position); scene.updateMatrixWorld();
  if (!shaded) { shaded = true; U.uSh.value = null; U.uPass.value = 1; sky.visible = false; for (const c of clouds) c.visible = false; renderer.setRenderTarget(SH); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(scene, shCam); U.uPass.value = 0; U.uSh.value = SH.depthTexture; sky.visible = true; for (const c of clouds) c.visible = true; }
  film.band.set(...(W < H ? [0.34, 0.64] : [0.22, 0.78])); renderer.setClearColor(0xc8ccd0, 1); film.draw(scene, camera);
}
canvas.addEventListener('pointerdown', (e) => { hold = { x: e.clientX }; canvas.setPointerCapture(e.pointerId); }); canvas.addEventListener('pointermove', (e) => { if (!hold) return; to = Math.max(-0.5, Math.min(0.5, to + (e.clientX - hold.x) * 0.003)); hold.x = e.clientX; }); for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => { hold = null; });
let t0 = 0; function tick(t) { requestAnimationFrame(tick); const gap = t0 ? (t - t0) / 1000 : 0.016; t0 = t; step(Math.min(0.05, gap)); draw(); }
for (let i = 0; i < 30; i++) step(1 / 30); requestAnimationFrame(tick);
window.__WALK__ = { step, draw, renderer };
