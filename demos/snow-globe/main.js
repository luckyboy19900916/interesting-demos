// A snow globe on a dark wet table. Drag it and it turns; shake it and it snows.
import * as THREE from 'three';
import { U, bake } from './kit.js';
import { winter, MID, BALL } from './world.js';
import { globe, table, lights, G, UP } from './globe.js';
import { flakes } from './flakes.js';
import { bloom } from './bloom.js';

const q = new URLSearchParams(location.search); const canvas = document.querySelector('#c'); const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('still') }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
// the world inside, and the room outside: two pictures, the first shown in the glass of the second
const inside = new THREE.Scene(); const world = winter(); bake(); const snow = flakes(); inside.add(world.group, snow.mesh); const eye = new THREE.PerspectiveCamera(20, 1, 1, 200); const IN = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, colorSpace: THREE.NoColorSpace }); IN.texture.generateMipmaps = false;
const room = new THREE.Scene(); const ball = globe(); const top = table(); const far = lights(); room.add(far, top, ball.group); const camera = new THREE.PerspectiveCamera(26, 1, 0.5, 60);
const MI = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }); const mCam = new THREE.PerspectiveCamera(); mCam.matrixAutoUpdate = mCam.matrixWorldAutoUpdate = false; const flip = new THREE.Matrix4().makeScale(1, -1, 1); const film = bloom(renderer, { strength: 0.42, from: 1.05 });
let W = 1; let H = 1; let dpr = 1;
function size() { W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, q.has('still') ? 3 : 2); const w = Math.round(W * dpr); const h = Math.round(H * dpr); renderer.setPixelRatio(1); renderer.setSize(w, h, false); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; film.resize(w, h); MI.setSize(w >> 1, h >> 1); G.uMir.value = MI.texture; G.uRes.value.set(w, h); camera.aspect = W / H; camera.updateProjectionMatrix(); const n = Math.min(1400, Math.round(Math.min(w, h) * 1.05)); IN.setSize(n, n); G.uIn.value = IN.texture; }
addEventListener('resize', size); size();

let time = 0; let turn = -0.32; let spin = 0; const at = V(); const push = V(); let hold = null;
canvas.addEventListener('pointerdown', (e) => { hold = { x: e.clientX, y: e.clientY, t: performance.now() }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => { if (!hold) return; const dx = e.clientX - hold.x; const dy = e.clientY - hold.y; hold.x = e.clientX; hold.y = e.clientY; spin += dx * 0.02; push.x += dx * 0.02; push.y -= dy * 0.016; const k = Math.min(1, Math.hypot(dx, dy) / 40); if (k > 0.12) snow.stir(dx * 0.03, -dy * 0.03, 0, k * 0.9); });
for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => { hold = null; });
function step(dt) { time += dt; spin *= Math.exp(-dt * 3); turn += spin * dt; push.x += (-at.x * 120 - push.x * 9) * dt; push.y += (-at.y * 120 - push.y * 9) * dt; at.x = Math.max(-0.28, Math.min(0.28, at.x + push.x * dt)); at.y = Math.max(0, Math.min(0.30, at.y + push.y * dt)); snow.step(dt, time); const r = world.rabbit; r.position.y += (0.02 + Math.abs(Math.sin(time * 2.6)) * 0.10 - (r.position.y - (r.userData.y ??= r.position.y))) * 0.2; r.rotation.z = Math.sin(time * 2.6) * 0.04; }
function draw() {
  U.uTime.value = G.uTime.value = time; const tan = Math.tan(13 * Math.PI / 180); const D = Math.max(1.17 / (tan * Math.min(1, W / H)), 1.62 / tan); const lift = W < H ? 0.60 : 1.02; const tilt = 0.17; const look = V(0, lift + (W < H ? 0.05 : 0), 0); camera.position.set(0, look.y + Math.sin(tilt) * D, Math.cos(tilt) * D); camera.lookAt(look); camera.updateMatrixWorld();
  ball.group.position.copy(at); ball.group.rotation.z = -at.x * 0.35; ball.group.updateMatrixWorld(true); G.uMid.value.set(0, UP, 0).applyMatrix4(ball.group.matrixWorld);
  // the eye that looks into the globe
  const to = camera.position.clone().sub(G.uMid.value); const d = to.length(); const h = Math.asin(1 / d); G.uTan.value = Math.tan(h); eye.fov = 2 * h * 180 / Math.PI; eye.near = (d - 1.02) * BALL; eye.far = (d + 1.02) * BALL; eye.updateProjectionMatrix(); to.applyAxisAngle(V(0, 1, 0), -turn).multiplyScalar(BALL); eye.position.set(to.x, to.y + MID, to.z); eye.lookAt(0, MID, 0); eye.rotateZ(at.x * 0.35); eye.updateMatrixWorld(); snow.uPx.value = IN.height / (2 * Math.tan(h) * d * BALL) * 1.0;
  renderer.setClearColor(0, 0); renderer.setRenderTarget(IN); renderer.clear(); renderer.render(inside, eye);
  mCam.projectionMatrix.copy(camera.projectionMatrix); mCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse); mCam.matrixWorldInverse.multiplyMatrices(camera.matrixWorldInverse, flip); mCam.matrixWorld.copy(mCam.matrixWorldInverse).invert(); top.visible = false; renderer.setClearColor(0, 1); renderer.setRenderTarget(MI); renderer.clear(); renderer.state.setFrontFace ? 0 : 0; renderer.render(room, mCam); top.visible = true;
  renderer.setRenderTarget(film.hdr); renderer.clear(); film.draw(room, camera);
}
room.traverse((o) => { if (o.material) o.material.side = THREE.DoubleSide; });
for (let i = 0; i < 240; i++) step(1 / 60);
if (q.has('still')) window.__WALK__ = { step, draw, snow, renderer, set turn(v) { turn = v; } };
else { let t0 = performance.now(); const f = (t) => { const dt = Math.min(0.05, Math.max(0, (t - t0) / 1000)); t0 = t; step(dt); draw(); requestAnimationFrame(f); }; requestAnimationFrame(f); }
