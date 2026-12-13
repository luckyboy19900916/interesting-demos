// 《旧电脑里的小芽》 - an old computer left in the long grass, gone yellow and grown over with moss. A girl finds it, and on its screen a sprout is waiting in a pot. Each time she waters the real plants round the machine, the sprout on the screen grows, until both of them flower. After a scene shown on X; the code and the drawing are our own.
import * as THREE from 'three';
import { U, V } from './kit.js';
import { ground, leaves, grass, moss, DOTS, h } from './patch.js';
import { machine, girl, screen, PC } from './things.js';
import { dots } from './post.js';
import { bits } from './fx.js';

const q = new URLSearchParams(location.search); const $ = (id) => document.getElementById(id); const canvas = $('c'); const PIX = Number(q.get('pix') || 1.5);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('still') }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
const scene = new THREE.Scene(); U.uDusk.value = 0; U.uL.value.set(-0.55, 0.72, 0.42).normalize(); for (let i = 0; i < 16; i++) U.uOn.value[i] = 1;
// ---- the patch, the machine and the girl -------------------------------------------------------------------------------------------------------------------
const scr = screen(); const pc = machine(scr); const GIRL = V(0.5, 0, 0.3); GIRL.y = h(GIRL.x, GIRL.z);
const kid = girl(); kid.position.copy(GIRL); kid.rotation.y = -0.75; kid.scale.setScalar(1.45); scene.add(ground(), pc.group, kid);
const near = (x, z, px, pz, r) => Math.hypot(x - px, z - pz) < r;
scene.add(leaves((x, y, z) => near(x, z, PC.x, PC.z, 0.7) || near(x, z, GIRL.x, GIRL.z, 0.45)));
scene.add(grass((x, z) => near(x, z, PC.x, PC.z, 0.58) || near(x, z, GIRL.x, GIRL.z, 0.38) || (z > GIRL.z && Math.abs(x - GIRL.x - (z - GIRL.z) * 0.5) < 0.22)));
scene.add(moss(pc.moss)); const specks = bits(120); scene.add(specks.mesh);

const film = dots(renderer); const camera = new THREE.PerspectiveCamera(18, 1, 2, 200); let W = 1; let H = 1; const upright = () => W < H;
function size() { W = innerWidth; H = innerHeight; const dpr = Math.min(devicePixelRatio || 1, 3); renderer.setPixelRatio(1); renderer.setSize(Math.round(W * dpr), Math.round(H * dpr), false); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; film.resize(Math.round(W / pix), Math.round(H / pix)); camera.aspect = W / H; camera.updateProjectionMatrix(); }
let pix = PIX; addEventListener('resize', size); size();
const SH = new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: new THREE.DepthTexture(2048, 2048, THREE.FloatType) }); SH.depthTexture.minFilter = SH.depthTexture.magFilter = THREE.NearestFilter;
const shCam = new THREE.OrthographicCamera(-4.5, 4.5, 4.5, -4.5, 1, 40); shCam.position.copy(U.uL.value).multiplyScalar(18); shCam.lookAt(0, 0, 0); shCam.updateMatrixWorld(); U.uShM.value.multiplyMatrices(shCam.projectionMatrix, shCam.matrixWorldInverse); DOTS.uShPx.value = 2048 / 9;
// ---- the camera: high, looking down on the patch as if it were a little island in the dark -----------------------------------------------------------------------
let shaded = false; let time = 0; let yaw = 0; let to = 0; let hold = null; const WHOLE = V(0, 0.5, -0.1); const view = { t: WHOLE.clone(), k: 1 };
function look() { const up = upright(); const a = 0.0 + yaw + Math.sin(time * 0.13) * 0.012; const e = 0.72; const D = up ? 39.5 : 18.5; const t = view.t.clone().add(up ? V(0, -1.0, 0) : V(-2.2, 0, 0));
  camera.position.set(t.x + Math.sin(a) * Math.cos(e) * D, t.y + Math.sin(e) * D, t.z + Math.cos(a) * Math.cos(e) * D); camera.lookAt(t); camera.zoom = view.k; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }
function step(dt) { time += dt; yaw += (to - yaw) * Math.min(1, dt * 3); if (!hold) to *= Math.exp(-dt * 0.5); kid.userData.body.position.y = Math.sin(time * 1.6) * 0.004; specks.step(dt); if (Math.floor(time * 4) !== Math.floor((time - dt) * 4)) scr.draw(Number(q.get('grow') ?? 0.25), 0, time); }
function draw() {
  U.uTime.value = time; look(); scene.updateMatrixWorld(); const px = film.low.height / 2 / Math.tan(camera.fov / 2 * Math.PI / 180) * view.k; specks.uPx.value = px; DOTS.uPx.value = px;
  if (!shaded) { shaded = true; U.uSh.value = null; U.uPass.value = 1; specks.mesh.visible = false; renderer.setRenderTarget(SH); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(scene, shCam); U.uPass.value = 0; U.uSh.value = SH.depthTexture; specks.mesh.visible = true; }
  film.band.set(...(upright() ? [0.2, 0.8] : [0.1, 0.9])); renderer.setClearColor(0x27302a, 1); film.draw(scene, camera);
}
canvas.addEventListener('pointerdown', (e) => { if (hold) return; hold = { id: e.pointerId, x: e.clientX }; });
canvas.addEventListener('pointermove', (e) => { if (!hold || e.pointerId !== hold.id) return; const d = e.clientX - hold.x; hold.x = e.clientX; to = Math.max(-0.5, Math.min(0.5, to + d * 0.003)); });
for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, (e) => { if (hold && e.pointerId === hold.id) hold = null; });
let t0 = 0; function tick(t) { requestAnimationFrame(tick); const gap = t0 ? (t - t0) / 1000 : 0.016; t0 = t; step(Math.min(0.05, gap)); draw(); }
for (let i = 0; i < 30; i++) step(1 / 30); look(); requestAnimationFrame(tick);
window.__WALK__ = { step, draw, renderer, info: renderer.info, U, view, begin() {}, spot: () => [0, 0], get goal() { return null; }, get over() { return false; }, get said() { return ''; } };
