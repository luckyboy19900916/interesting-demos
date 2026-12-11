// 《唱片小镇》 - a town that stands up out of a record. After @Rainandust's Nocturne on X; the code is our own.
import * as THREE from 'three';
import { U, HOUSES } from './paint.js';
import { town, boat } from './town.js';
import { box, record, arm, horn, RADIUS } from './deck.js';
import { dark, ribbon, meteors } from './sky.js';
import { bloom } from './bloom.js';

const params = new URLSearchParams(location.search); const el = document.getElementById('c'); const phone = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600; const upright = () => innerHeight > innerWidth;
const renderer = new THREE.WebGLRenderer({ canvas: el, antialias: false, powerPreference: 'high-performance' }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(30, 1, 1, 120); const night = dark(); scene.add(night);
const post = bloom(renderer, { samples: phone ? 2 : 4, strength: 0.62, from: 0.8 });

const disc = new THREE.Group(); scene.add(disc); const place = town(); disc.add(place.mesh);
const ship = boat(); disc.add(ship); const trumpet = horn(); trumpet.group.position.set(-1.05, 0, -0.15); trumpet.group.rotation.y = 0.35; disc.add(trumpet.group);
const needle = arm(); scene.add(needle.group); const sound = ribbon(); scene.add(sound.group); const falling = meteors(); scene.add(falling.group);
// what is not in the mirror
const mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, colorSpace: THREE.NoColorSpace }); const under = new THREE.PerspectiveCamera(); const view = new THREE.Matrix4(); const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
const below = new THREE.Group(); scene.add(below); const plate = record(mirror.texture, view); const turning = new THREE.Group(); turning.add(plate); below.add(box(), turning);

let dpr = Math.min(devicePixelRatio || 1, phone ? 1.75 : 2); const look = new THREE.Vector3(); let drift = 0;
function pose() { const t = U.uTime.value; drift = Math.sin(t * 0.13) * 0.5; if (upright()) { camera.position.set(5.2 + drift * 0.6, 9.2, 20.2); look.set(0.1, 2.5, 0); } else { camera.position.set(drift, 5.5, 18.6); look.set(0.3, 1.25, 0); } camera.lookAt(look); camera.updateMatrixWorld(); }
function resize() { const tall = upright(); renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = tall ? 37.5 : Math.max(30, 50 / camera.aspect); camera.updateProjectionMatrix(); const w = Math.round(innerWidth * dpr); const h = Math.round(innerHeight * dpr); post.resize(w, h); mirror.setSize(w >> 1, h >> 1); night.material.uniforms.uShape.value.set(Math.min(1.6, camera.aspect), 1); tall ? sound.uReach.value.set(5.6, 6.1, 1.0, 6.6) : sound.uReach.value.set(7.0, 2.9, 1, 0); }
addEventListener('resize', resize); resize();

const from = new THREE.Vector3(); const way = new THREE.Vector3(); const ahead = new THREE.Vector3(); const axis = new THREE.Vector3(0, 1, 0);
let spin = +(params.get('spin') || 0); let pace = 0.3; const PACE = 0.3; const pulse = U.uPulse.value; const at = Math.atan2(needle.tip[2], needle.tip[0]); const away = (a) => ((a % 6.28318) + 9.42478) % 6.28318 - 3.14159; const before = new Float32Array(HOUSES);
function world(dt) {
  const t = (U.uTime.value += dt); U.uGrow.value += dt; pace += ((held ? pace : PACE) - pace) * Math.min(1, dt * 1.5); spin += pace * dt; disc.rotation.y = turning.rotation.y = -spin;
  const a = 0.95 + Math.sin(t * 0.12) * 0.35; ship.position.set(Math.cos(a) * 1.55, 0.02 + Math.sin(t * 1.3) * 0.012, Math.sin(a) * 1.55); ship.rotation.set(Math.sin(t * 0.9) * 0.03, -a - Math.PI / 2 + 0.2, 0);
  for (const h of place.houses) { const d = away(h.a + spin - at); if (Math.abs(d) < 0.5 && Math.sign(d) !== Math.sign(before[h.id]) && before[h.id]) pulse[h.id] = 1; before[h.id] = d; } for (let i = 0; i < HOUSES; i++) pulse[i] *= Math.exp(-dt * 1.7);
  falling.step(dt, upright());
}
function frame() {
  pose(); scene.updateMatrixWorld();
  from.set(0, 0.9, 0).applyMatrix4(trumpet.lean.matrixWorld); way.set(0, 1, 0).transformDirection(trumpet.lean.matrixWorld); U.uMouth.value.set(from.x + way.x * 0.9, from.y + way.y * 0.9, from.z + way.z * 0.9, 1); sound.uFrom.value.copy(from); way.y = 0; sound.uWay.value.copy(way.normalize());
  const k = Math.max(0, Math.min(1, (U.uGrow.value - 2.6) / 2.4)); sound.uOut.value = 1; sound.group.children.forEach((m, i) => { m.material.uniforms.uK.value = [1, 0.3, 0.16][i] * k * k; m.material.uniforms.uSize.value = [1, 0.86, 1.16][i] * (0.3 + 0.7 * k); }); U.uMouth.value.w = k; trumpet.core.material.uniforms.uK.value = 1.3 * k;
  camera.getWorldDirection(ahead); under.position.copy(camera.position); under.position.y *= -1; under.up.set(0, -1, 0); under.lookAt(camera.position.x + ahead.x, -(camera.position.y + ahead.y), camera.position.z + ahead.z); under.projectionMatrix.copy(camera.projectionMatrix); under.updateMatrixWorld(); under.matrixWorldInverse.copy(under.matrixWorld).invert(); view.copy(bias).multiply(under.projectionMatrix).multiply(under.matrixWorldInverse);
  below.visible = night.visible = falling.group.visible = false; renderer.setRenderTarget(mirror); renderer.clear(); renderer.render(scene, under); below.visible = night.visible = falling.group.visible = true;
  post.draw(scene, camera);
}

// ---- a hand on the record ----------------------------------------------------------------------------------------------------------
const ray = new THREE.Raycaster(); const flat = new THREE.Plane(axis, 0); const hit = new THREE.Vector3(); const spot = new THREE.Vector2(); let held = null;
const touch = (e) => { ray.setFromCamera(spot.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera); return ray.ray.intersectPlane(flat, hit) ? Math.atan2(hit.z, hit.x) : null; };
el.addEventListener('pointerdown', (e) => { const a = touch(e); if (a === null || Math.hypot(hit.x, hit.z) > RADIUS * 1.15) return; held = { a, t: e.timeStamp, moved: 0 }; });
el.addEventListener('pointermove', (e) => { if (!held) return; const a = touch(e); if (a === null) return; const d = away(a - held.a); const gap = Math.max(8, e.timeStamp - held.t) / 1000; spin += d; pace = Math.max(-5, Math.min(5, d / gap)) * 0.6 + pace * 0.4; held.moved += Math.abs(d); held.a = a; held.t = e.timeStamp; });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { held = null; });

U.uGrow.value = params.has('grown') || params.has('still') && !params.has('grow') ? 30 : +(params.get('grow') || 0);
let last = 0; let slow = 0; let count = 0;
function tick(ms) { requestAnimationFrame(tick); const dt = Math.min(0.05, last ? (ms - last) / 1000 : 0.016); if (last && ms - last < 250 && !params.has('still')) { slow += ms - last; if (++count === 60) { if (slow / 60 > 27 && dpr > 0.75) { dpr = Math.max(0.75, dpr - 0.25); resize(); } slow = count = 0; } } last = ms; world(dt); frame(); }
requestAnimationFrame(tick);
window.__WALK__ = { info: renderer.info, step: world, place, get spin() { return spin; }, set spin(v) { spin = v; } };
