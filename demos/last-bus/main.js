// 《等末班车》 - a snowy night, one street lamp, a bus stop at the edge of the wood, and a little rabbit on the bench waiting for the last bus to bring her mother home. After an eight-colour pixel picture shown on X; the code and the drawing are our own.
import * as THREE from 'three';
import { U, V, R, LAMP, NOISE } from './kit.js';
import { stop } from './stop.js';
import { eight } from './post.js';

const q = new URLSearchParams(location.search); const canvas = document.querySelector('#c'); const PIX = Number(q.get('pix') || 2);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('still') }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
const scene = new THREE.Scene();
// the night sky: lightest low down, behind the trees, so they stand out dark against it
const sky = new THREE.Mesh(new THREE.SphereGeometry(60, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 vD; void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 vD; void main() { gl_FragColor = vec4(mix(vec3(.115, .165, .170), vec3(.030, .046, .050), smoothstep(.02, .30, vD.y)), 1.); }' })); sky.renderOrder = -10; scene.add(sky);
scene.add(stop());
// ---- falling snow: a dot or two each, brighter near the lamp ------------------------------------------------------------------------------------------------
const N = 2600; const pos = new Float32Array(N * 3); const seed = new Float32Array(N); for (let i = 0; i < N; i++) { pos.set([R(-9, 9), R(0, 7), R(-8, 9)], i * 3); seed[i] = R(0, 1); }
const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('aS', new THREE.BufferAttribute(seed, 1));
const flakes = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uPx: { value: 1 } }, vertexShader: `attribute float aS; uniform float uTime, uPx; uniform vec3 uLamp; varying float vB; void main() { vec3 p = position; float sp = .45 + aS * .5; p.y = mod(p.y - uTime * sp, 7.) - .2; p.x += sin(uTime * .7 + aS * 20.) * .25 + uTime * .12; p.x = mod(p.x + 9., 18.) - 9.; vec4 v = modelViewMatrix * vec4(p, 1.); float d = length(p - uLamp); vB = .30 + 1.6 / (1. + d * d * .35); gl_PointSize = clamp(uPx * 6. / -v.z, 1., 3.); gl_Position = projectionMatrix * v; }`, fragmentShader: 'varying float vB; void main() { gl_FragColor = vec4(vec3(.85, .95, .9) * vB, 1.); }' }));
flakes.frustumCulled = false; flakes.renderOrder = 5; scene.add(flakes);
// the lamp's light in the falling snow: a soft round glow
const halo = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
{ const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(60,84,80,1)'); gr.addColorStop(0.3, 'rgba(22,32,31,1)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); halo.material.map = new THREE.CanvasTexture(c); }
halo.position.copy(LAMP); halo.scale.setScalar(4.2); halo.renderOrder = 6; scene.add(halo);

const film = eight(renderer); const camera = new THREE.PerspectiveCamera(40, 1, 0.2, 80); let W = 1; let H = 1;
function size() { W = innerWidth; H = innerHeight; const dpr = Math.min(devicePixelRatio || 1, 3); renderer.setPixelRatio(1); renderer.setSize(Math.round(W * dpr), Math.round(H * dpr), false); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; const w = Math.round(W / PIX); const h = Math.round(H / PIX); film.resize(w, h); flakes.material.uniforms.uPx.value = h / 240; camera.aspect = W / H; camera.fov = W < H ? 42 : 30; camera.updateProjectionMatrix(); }
addEventListener('resize', size); size();
// the lamp's shadows: a camera at the lamp looking straight down, drawn once
const SH = new THREE.WebGLRenderTarget(1024, 1024, { depthTexture: new THREE.DepthTexture(1024, 1024, THREE.FloatType) }); SH.depthTexture.minFilter = SH.depthTexture.magFilter = THREE.NearestFilter;
const shCam = new THREE.PerspectiveCamera(130, 1, 0.3, 12); shCam.position.copy(LAMP).add(V(0, -0.02, 0)); shCam.up.set(0, 0, -1); shCam.lookAt(LAMP.x, 0, LAMP.z); shCam.updateMatrixWorld(); U.uShM.value.multiplyMatrices(shCam.projectionMatrix, shCam.matrixWorldInverse);
let shaded = false; let time = 0; let yaw = 0; let to = 0; let hold = null;
function step(dt) { time += dt; yaw += (to - yaw) * Math.min(1, dt * 3); if (!hold) to *= Math.exp(-dt * 0.5); }
function look() { const up = W < H; const T = up ? V(0.35, 1.75, 0.5) : V(-0.6, 1.5, 0.3); const D = up ? 11.8 : 11.5; const a = (up ? -0.42 : -0.50) + yaw; const e = up ? 0.13 : 0.11; camera.position.set(T.x + Math.sin(a) * Math.cos(e) * D, T.y + Math.sin(e) * D, T.z + Math.cos(a) * Math.cos(e) * D); camera.lookAt(T); camera.updateMatrixWorld(); }
function draw() {
  U.uTime.value = time; look(); sky.position.copy(camera.position); scene.updateMatrixWorld();
  if (!shaded) { shaded = true; U.uSh.value = null; U.uPass.value = 1; flakes.visible = false; halo.visible = false; sky.visible = false; renderer.setRenderTarget(SH); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(scene, shCam); U.uPass.value = 0; U.uSh.value = SH.depthTexture; flakes.visible = true; halo.visible = true; sky.visible = true; }
  film.draw(scene, camera);
}
canvas.addEventListener('pointerdown', (e) => { hold = { x: e.clientX }; canvas.setPointerCapture(e.pointerId); }); canvas.addEventListener('pointermove', (e) => { if (!hold) return; to = Math.max(-0.3, Math.min(0.3, to + (e.clientX - hold.x) * 0.002)); hold.x = e.clientX; }); for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => { hold = null; });
let t0 = 0; function tick(t) { requestAnimationFrame(tick); const gap = t0 ? (t - t0) / 1000 : 0.016; t0 = t; step(Math.min(0.05, gap)); draw(); }
for (let i = 0; i < 30; i++) step(1 / 30); requestAnimationFrame(tick);
window.__WALK__ = { step, draw, renderer };
