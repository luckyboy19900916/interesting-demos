// A frozen lake, seen from above. A girl skates over it with a lantern; a gosling follows her.
import * as THREE from 'three';
import { U, HOURS } from './kit.js';
import { ice, ICE, strokes, Trail } from './ice.js';
import { land, isles, off } from './land.js';
import { girl, gosling, bird } from './folk.js';
import { post } from './post.js';

const q = new URLSearchParams(location.search); const canvas = document.querySelector('#c'); const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('still') }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
strokes(); const scene = new THREE.Scene(); const ground = land(); scene.add(ice, ground.group); const trail = new Trail(); scene.add(trail.mesh);
const her = girl(); const chick = gosling(); scene.add(her.group, chick.group);
const crows = [[-1.5, 1.3, -1.9, 0.95, 1.1], [1.45, 1.1, 2.75, 1.1, 0.4], [1.75, 2.0, -2.6, 0.9, 4.4]].map(([x, y, z, s, t]) => { const b = bird('#0c1226', '#080c1a', s * 0.62, false); b.home = V(x, y, z); b.t = t; scene.add(b.group); return b; });
const geese = Array.from({ length: 7 }, (_, i) => { const b = bird('#e9dfe6', '#4a3d52', 0.95, true); b.i = i; scene.add(b.group); return b; });

// the hour: any mixture of the three
const col = (h) => new THREE.Color(h); const mix = (a, b, t) => col(a).lerp(col(b), t); const names = ['dusk', 'blue', 'night']; let hour = q.has('hour') ? +q.get('hour') : 1;
let lampK = 1;
function tell(h) { const i = Math.min(1, Math.floor(h)); const t = h - i; const a = HOURS[names[i]]; const b = HOURS[names[i + 1]]; for (const k of ['uCA', 'uCB', 'uWA', 'uWB', 'uFog', 'uTint']) { const c = mix(a[k], b[k], t); U[k].value.set(c.r, c.g, c.b); } for (const [k, n] of [['ice0', 'uA'], ['ice1', 'uB'], ['ice2', 'uC'], ['glow', 'uHot']]) { const c = mix(a[k], b[k], t); ICE[n].value.set(c.r, c.g, c.b); } U.uSun.value.set(...a.sun).lerp(V(...b.sun), t).normalize(); lampK = a.lamp + (b.lamp - a.lamp) * t; U.uReach.value = a.reach + (b.reach - a.reach) * t; }
tell(hour);

// the shadows
const SH = new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: new THREE.DepthTexture(2048, 2048, THREE.UnsignedIntType), depthBuffer: true }); SH.depthTexture.minFilter = SH.depthTexture.magFilter = THREE.NearestFilter; const shCam = new THREE.OrthographicCamera(-9, 9, 9, -9, 1, 46); const shMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
// the mirror
const MI = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }); const mCam = new THREE.PerspectiveCamera(); mCam.matrixAutoUpdate = mCam.matrixWorldAutoUpdate = false; const flip = new THREE.Matrix4().makeScale(1, -1, 1);
const film = post(renderer); const camera = new THREE.PerspectiveCamera(24, 1, 4, 80); const focus = V(0, 0, 0.75); let W = 1; let H = 1; let dpr = 1;
function size() { W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, q.has('still') ? 3 : 1.75); const w = Math.round(W * dpr); const h = Math.round(H * dpr); renderer.setPixelRatio(1); renderer.setSize(w, h, false); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; film.resize(w, h, Math.max(1, dpr * 1.1 * Math.max(1, Math.min(W, H) / 620))); MI.setSize(w >> 1, h >> 1); ICE.uMir.value = MI.texture; ICE.uRes.value.set(w, h); camera.aspect = W / H; camera.updateProjectionMatrix(); }
addEventListener('resize', size); size();

// where the girl is, and where she is bound
const path = new THREE.CatmullRomCurve3([[2.7, -0.9], [1.2, -1.45], [-0.25, -1.75], [-1.25, -1.05], [-1.15, -0.05], [-0.3, 0.45], [0.65, 0.2], [0.98, -0.55], [0.5, -1.15], [-0.12, -0.75], [-0.25, 0.4], [0.0, 1.7], [0.8, 2.2], [1.35, 1.3], [1.15, 0.2], [1.9, -0.9]].map(([x, z]) => V(x, 0, z)), true, 'centripetal'); const long = path.getLength();
const me = { x: 2.7, z: -0.9, way: -1.6, speed: 1.35, turn: 0, u: 0 }; const last = []; let finger = null; let free = false;
const ray = new THREE.Raycaster(); const ground0 = new THREE.Plane(V(0, 1, 0), 0); const touch = (e) => { ray.setFromCamera(new THREE.Vector2(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2), camera); const p = V(); if (ray.ray.intersectPlane(ground0, p)) finger = p; };
canvas.addEventListener('pointerdown', (e) => { free = true; canvas.setPointerCapture(e.pointerId); touch(e); document.querySelector('#title')?.classList.add('gone'); }); canvas.addEventListener('pointermove', (e) => { if (finger) touch(e); }); for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => { finger = null; });

let time = 0;
function step(dt) {
  time += dt; let turn = 0; const was = me.way;
  if (!free) { me.u += dt * me.speed / long; const p = path.getPointAt(me.u % 1); const t = path.getTangentAt(me.u % 1); me.x = p.x; me.z = p.z; me.way = Math.atan2(t.x, t.z); }
  else { if (finger) { const dx = finger.x - me.x; const dz = finger.z - me.z; const d = Math.hypot(dx, dz); let a = Math.atan2(dx, dz) - me.way; a = Math.atan2(Math.sin(a), Math.cos(a)); me.way += Math.max(-2.6, Math.min(2.6, a * 4)) * dt; me.speed += (Math.min(2.4, d * 1.6) * (0.35 + 0.65 * Math.max(0, Math.cos(a))) - me.speed) * Math.min(1, dt * 2.2); } else me.speed *= Math.exp(-dt * 0.7); me.x += Math.sin(me.way) * me.speed * dt; me.z += Math.cos(me.way) * me.speed * dt;
    for (const o of isles) { const d = off(o, me.x, me.z); if (d < 0.2) { const e = 0.02; const nx = off(o, me.x + e, me.z) - d; const nz = off(o, me.x, me.z + e) - d; const l = Math.hypot(nx, nz) || 1; me.x += nx / l * (0.2 - d); me.z += nz / l * (0.2 - d); } } }
  let dw = me.way - was; dw = Math.atan2(Math.sin(dw), Math.cos(dw)); turn = dt ? dw / dt : 0; me.turn += (Math.max(-2, Math.min(2, turn)) - me.turn) * Math.min(1, dt * 6);
  trail.add(me.x, me.z, me.way); last.push([me.x, me.z, me.way]); if (last.length > 400) last.shift();
  her.group.position.set(me.x, 0, me.z); her.group.rotation.y = me.way; her.pose(time, Math.min(1, me.speed / 1.2), me.turn);
  // the gosling slides along her tracks, a little way behind
  let left = 1.45; let i = last.length - 1; for (; i > 0 && left > 0; i--) left -= Math.hypot(last[i][0] - last[i - 1][0], last[i][1] - last[i - 1][1]); const c = last[i]; chick.group.position.set(c[0], 0, c[1]); chick.group.rotation.y = c[2] + Math.sin(time * 2.2) * 0.2; chick.pose(time);
  for (const b of crows) { const t = time * 0.35 + b.t * 3; b.group.position.set(b.home.x + Math.sin(t) * 0.5, b.home.y + Math.sin(t * 1.7) * 0.15, b.home.z + Math.cos(t) * 0.35); b.group.rotation.y = t + 1.57; b.group.rotation.z = -0.25; b.flap(time * 9 + b.t * 5); }
  geese.forEach((b) => { const k = Math.abs(b.i - 3); const s = b.i - 3; b.group.position.set(-2.4 + s * 0.85 + Math.sin(time * 0.2) * 0.4, 6.4, -3.6 + k * 0.62); b.group.rotation.y = 2.6; b.flap(time * 5 + b.i * 0.7); });
  focus.x += (me.x * 0.22 - focus.x) * Math.min(1, dt * 1.2); focus.z += (0.75 + (me.z + 0.4) * 0.30 - focus.z) * Math.min(1, dt * 1.2);
}
function draw() {
  U.uTime.value = time; trail.draw(); ICE.uSky.value.set(time * 0.03, time * 0.01);
  const tall = W < H ? Math.max(9.6, 4.9 / (W / H)) : 7.4; const pitch = 0.95; const D = tall / 2 / Math.tan(12 * Math.PI / 180); camera.position.set(focus.x, Math.sin(pitch) * D, focus.z + Math.cos(pitch) * D); camera.lookAt(focus.x, 0, focus.z); camera.updateMatrixWorld(); U.uMid.value.copy(focus);
  scene.updateMatrixWorld(); const l = her.lamp.getWorldPosition(V()); l.y -= 0.2; U.uLamp.value.set(l.x, l.y, l.z, lampK * (0.97 + 0.03 * Math.sin(time * 9) * Math.sin(time * 5.3)));
  const g = V(l.x, -l.y, l.z).project(camera); ICE.uGlow.value.set(g.x * 0.5 + 0.5, g.y * 0.5 + 0.5, 1.15 / tall, lampK);
  const hide = (on) => { ice.visible = trail.mesh.visible = on; ground.group.children[2].visible = on; };
  hide(false); const s = U.uSun.value; shCam.position.set(focus.x + s.x * 22, s.y * 22, focus.z + s.z * 22); shCam.lookAt(focus.x, 0, focus.z); shCam.updateMatrixWorld(); U.uShM.value.multiplyMatrices(shCam.projectionMatrix, shCam.matrixWorldInverse); U.uSh.value = null; scene.overrideMaterial = shMat; renderer.setRenderTarget(SH); renderer.clear(); ground.twigs.visible = false; for (const b of geese) b.group.visible = false; renderer.render(scene, shCam); ground.twigs.visible = true; for (const b of geese) b.group.visible = true; scene.overrideMaterial = null; U.uSh.value = SH.depthTexture;
  mCam.projectionMatrix.copy(camera.projectionMatrix); mCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse); mCam.matrixWorldInverse.multiplyMatrices(camera.matrixWorldInverse, flip); mCam.matrixWorld.copy(mCam.matrixWorldInverse).invert(); U.uMirror.value = 1; renderer.setClearColor(0, 0); renderer.setRenderTarget(MI); renderer.clear(); renderer.render(scene, mCam); U.uMirror.value = 0; hide(true);
  renderer.setClearColor(0, 1); film.draw(scene, camera);
}
for (let i = 0; i < 120; i++) step(1 / 60);
if (q.has('still')) { window.__WALK__ = { step, draw, me, tell: (h) => { hour = h; tell(h); }, renderer }; const f = () => { draw(); requestAnimationFrame(f); }; requestAnimationFrame(f); }
else { let t0 = performance.now(); const f = (t) => { const dt = Math.min(0.05, Math.max(0, (t - t0) / 1000)); t0 = t; step(dt); draw(); requestAnimationFrame(f); }; requestAnimationFrame(f); }
