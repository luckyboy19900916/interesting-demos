// 《借一点火》 - a little town on the side of a volcano, where a river of lava runs down between the houses. At sunset a small red dragon carries fire from the lava to every house, and the windows light one by one. After a town shown on X; the code and the drawing are our own.
import * as THREE from 'three';
import { U, V, R } from './kit.js';
import { land, h, GLOWS, RIVER } from './land.js';
import { town, dragon, HOUSES, SQUARE, SPRINGS, BRIDGE } from './town.js';
import { dots } from './post.js';
import { bits, SPARK, PUFF } from './fx.js';

const q = new URLSearchParams(location.search); const $ = (id) => document.getElementById(id); const canvas = $('c'); const PIX = Number(q.get('pix') || 1.5);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('still') }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
const scene = new THREE.Scene(); const soft = (t) => t * t * (3 - 2 * t);
// ---- the ground, the lava, the town, and the little dragon on the bridge ------------------------------------------------------------------------------------
const T = town(); scene.add(land(), T.mesh);
const fire = dragon(); fire.position.set(BRIDGE.x, BRIDGE.y, BRIDGE.z); fire.rotation.y = 0.35; fire.scale.setScalar(1.7); scene.add(fire);
const specks = bits(320); scene.add(specks.mesh);
// ---- lights: the lava, the fire in the square, the fire bowl on the island, and the dragon's lantern; houses 1 to 12 have switches, the lamps 14 -----------------
const on = U.uOn.value; const LP = U.uLP.value; const LK = U.uLK.value;
GLOWS.forEach((p, i) => { LP[i].copy(p); LK[i] = 1.5; }); LP[8].set(SQUARE.x, h(SQUARE.x, SQUARE.z) + 0.4, SQUARE.z); LK[8] = 1.4; LP[9].set(-3.25, h(-3.25, -8.45) + 1.0, -8.45); LK[9] = 0.9; LK[10] = 0.8;
const LIT = (q.get('lit') || '1,2,4,5,6,8,9').split(',').map(Number); for (let i = 1; i < 16; i++) on[i] = LIT.includes(i) || i === 14 ? 1 : 0;
U.uDusk.value = Number(q.get('dusk') ?? 0.3);

const film = dots(renderer); const camera = new THREE.PerspectiveCamera(13, 1, 10, 400); let W = 1; let H = 1; const upright = () => W < H;
function size() { W = innerWidth; H = innerHeight; const dpr = Math.min(devicePixelRatio || 1, 3); renderer.setPixelRatio(1); renderer.setSize(Math.round(W * dpr), Math.round(H * dpr), false); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; film.resize(Math.round(W / pix), Math.round(H / pix)); camera.aspect = W / H; camera.updateProjectionMatrix(); }
let pix = PIX; addEventListener('resize', size); size();
// the town never moves, so its shadows are drawn once
const SH = new THREE.WebGLRenderTarget(4096, 4096, { depthTexture: new THREE.DepthTexture(4096, 4096, THREE.FloatType) }); SH.depthTexture.minFilter = SH.depthTexture.magFilter = THREE.NearestFilter;
const shCam = new THREE.OrthographicCamera(-15, 15, 15, -15, 1, 80); shCam.position.copy(U.uL.value).multiplyScalar(40).add(V(0, 0, -2)); shCam.lookAt(0, 0, -2); shCam.updateMatrixWorld(); U.uShM.value.multiplyMatrices(shCam.projectionMatrix, shCam.matrixWorldInverse);
// ---- the camera looks down on the town from high up and far away, so it is nearly flat ----------------------------------------------------------------------
let shaded = false; let time = 0; let yaw = 0; let to = 0; let hold = null; const WHOLE = V(-0.7, 1.8, -2.9); const view = { t: WHOLE.clone(), k: 1 };
function look() { const up = upright(); const a = yaw + Math.sin(time * 0.12) * 0.01; const e = 0.86; const D = up ? 92 : 58; const t = view.t.clone().add(up ? V(0, 0, 0) : V(-4.6, 0, 2.6));
  camera.position.set(t.x + Math.sin(a) * Math.cos(e) * D, t.y + Math.sin(e) * D, t.z + Math.cos(a) * Math.cos(e) * D); camera.lookAt(t); camera.zoom = view.k; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }
// ---- smoke from the chimneys of the houses that are lit, sparks off the lava, steam off the springs -------------------------------------------------------------
let puff = 0; let ember = 0; let steam = 0;
function step(dt) {
  time += dt; yaw += (to - yaw) * Math.min(1, dt * 3); if (!hold) to *= Math.exp(-dt * 0.5);
  LP[10].copy(fire.localToWorld(V(0, 0.3, 0.26))); LK[10] = 1.2 * (1 + Math.sin(time * 9) * 0.05); LK[8] = 1.4 * (1 + Math.sin(time * 7.3) * 0.06 + Math.sin(time * 13) * 0.04);
  if ((puff -= dt) < 0) { puff = 0.35; HOUSES.forEach((o, i) => { if (!on[o.g] || Math.random() > 0.5) return; const p = T.chimneys[i]; specks.add(PUFF, p.x + R(-0.03, 0.03), p.y, p.z, { vx: 0.12, vy: 0.32, vz: -0.04, life: R(2.5, 3.5), size: R(0.1, 0.14), grow: 0.16, alpha: 0.22, col: [0.42, 0.38, 0.40] }); }); }
  if ((ember -= dt) < 0) { ember = 0.06; const s = RIVER[Math.floor(Math.random() * (RIVER.length - 3)) + 1]; specks.add(SPARK, s.x + R(-0.4, 0.4), s.y + 0.1, s.z + R(-0.4, 0.4), { vx: R(-0.08, 0.08), vy: R(0.3, 0.7), vz: R(-0.08, 0.08), life: R(1.0, 2.2), size: R(0.04, 0.07), col: [1.6, 0.6, 0.15] }); }
  if ((steam -= dt) < 0) { steam = 0.5; for (const [x, z, r] of SPRINGS) specks.add(PUFF, x + R(-r, r) * 0.6, h(x, z) + 0.1, z + R(-r, r) * 0.6, { vx: 0.03, vy: 0.22, life: R(2.5, 3.5), size: R(0.1, 0.15), grow: 0.14, alpha: 0.2, col: [0.86, 0.86, 0.88] }); }
  fire.children[0].position.y = Math.abs(Math.sin(time * 2.2)) * 0.01; specks.step(dt);
}
function draw() {
  U.uTime.value = time; look(); scene.updateMatrixWorld(); specks.uPx.value = film.low.height / 2 / Math.tan(camera.fov / 2 * Math.PI / 180) * view.k;
  if (!shaded) { shaded = true; U.uSh.value = null; U.uPass.value = 1; specks.mesh.visible = false; renderer.setRenderTarget(SH); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(scene, shCam); U.uPass.value = 0; U.uSh.value = SH.depthTexture; specks.mesh.visible = true; }
  film.band.set(...(upright() ? [0.07, 0.95] : [0.06, 0.96])); renderer.setClearColor(0x1c1824, 1); film.draw(scene, camera);
}
canvas.addEventListener('pointerdown', (e) => { if (hold) return; hold = { id: e.pointerId, x: e.clientX }; });
canvas.addEventListener('pointermove', (e) => { if (!hold || e.pointerId !== hold.id) return; const d = e.clientX - hold.x; hold.x = e.clientX; to = Math.max(-0.35, Math.min(0.35, to + d * 0.002)); });
for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, (e) => { if (hold && e.pointerId === hold.id) hold = null; });
let t0 = 0; function tick(t) { requestAnimationFrame(tick); const gap = t0 ? (t - t0) / 1000 : 0.016; t0 = t; step(Math.min(0.05, gap)); draw(); }
for (let i = 0; i < 90; i++) step(1 / 30); look(); requestAnimationFrame(tick); void soft;
window.__WALK__ = { step, draw, renderer, info: renderer.info, U, view, begin() {}, spot: () => [0, 0], get goal() { return null; }, get over() { return false; }, get said() { return ''; } };
