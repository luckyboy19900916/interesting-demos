// 《月亮船》 - a little wizard comes down a river of light in a boat made of the moon. After JungleSilicon's pixel splats (relayed on X by @BeyondTheBoxCN); the code and the drawing are our own.
import * as THREE from 'three';
import { U } from './kit.js';
import { river, spot, BOAT } from './river.js';
import { place } from './place.js';
import { boat, fish } from './folk.js';
import { post } from './post.js';

THREE.ColorManagement.enabled = false;
const params = new URLSearchParams(location.search); const el = document.getElementById('c'); const upright = () => innerHeight > innerWidth;
const renderer = new THREE.WebGLRenderer({ canvas: el, antialias: false, powerPreference: 'high-performance' }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = true;
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(30, 1, 2, 90); const film = post(renderer);
scene.add(river(), place()); const moon = boat(); const home = spot(BOAT.u); moon.position.copy(home); moon.scale.setScalar(1.0); scene.add(moon);
const school = [{ u: 0.60, v: -1.0, t: 0.1, dir: 1, col: 0xf08a4c }, { u: 0.655, v: -0.1, t: 0.55, dir: 1, col: 0xf08a4c }, { u: 0.665, v: -0.5, t: 0.64, dir: 1, col: 0xf6cd74 }].map((o) => { const m = fish(o.col); m.scale.setScalar(0.82); scene.add(m); return { ...o, m, at: spot(o.u, o.v) }; });

const FINE = +params.get('fine') || 176; let turn = 0; let want = 0; const look = new THREE.Vector3();
function resize() { const dpr = devicePixelRatio || 1; const px = Math.max(1, Math.round(Math.min(innerWidth, innerHeight) * dpr / (upright() ? FINE : FINE * 1.15))); const w = Math.ceil(innerWidth * dpr / px); const h = Math.ceil(innerHeight * dpr / px); renderer.setPixelRatio(1); renderer.setSize(w, h, false); el.style.width = `${w * px / dpr}px`; el.style.height = `${h * px / dpr}px`; film.resize(w, h); camera.aspect = w / h; const tall = upright(); camera.fov = tall ? Math.max(37, 2 * Math.atan(4.15 / 24 / camera.aspect) * 180 / Math.PI) : 27.5; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
function pose() { const t = U.uTime.value; const tall = upright(); const a = turn + (tall ? 0 : 0.5) + Math.sin(t * 0.16) * 0.05; const e = tall ? 0.56 : 0.42; const r = tall ? 24 : 30; look.set(tall ? 0 : -0.7, tall ? 0.9 : 1.15, tall ? -1.4 : -2.0); camera.position.set(look.x + Math.sin(a) * Math.cos(e) * r, look.y + Math.sin(e) * r, look.z + Math.cos(a) * Math.cos(e) * r); camera.lookAt(look); camera.updateMatrixWorld(); }
function world(dt) {
  const t = (U.uTime.value += dt); turn += (want - turn) * Math.min(1, dt * 4);
  moon.position.y = home.y + 0.06 + Math.sin(t * 1.5) * 0.07; moon.rotation.set(0, (upright() ? 0.12 : 0.45) + Math.sin(t * 0.5) * 0.10, Math.sin(t * 1.1) * 0.055); const { wizard, lamp } = moon.userData; lamp.rotation.z = -moon.rotation.z + Math.sin(t * 1.9) * 0.12; wizard.userData.head.rotation.set(-0.42 + Math.sin(t * 0.7) * 0.04, Math.sin(t * 0.43) * 0.25, Math.sin(t * 0.9) * 0.06);
  for (const f of school) { const k = ((t * 0.28 + f.t) % 1) / 0.42; f.m.visible = k < 1; f.m.position.set(f.at.x + (k - 0.5) * 1.5 * f.dir, f.at.y - 0.3 + Math.sin(Math.min(1, k) * Math.PI) * 1.35, f.at.z); f.m.rotation.set(0, upright() ? -0.3 : 0.2, (0.5 - k) * 1.2); }
}
function frame() { pose(); film.draw(scene, camera); }
let held = null; el.addEventListener('pointerdown', (e) => { held = e.clientX; }); el.addEventListener('pointermove', (e) => { if (held === null) return; want = Math.max(-0.5, Math.min(0.5, want - (e.clientX - held) / innerWidth * 1.3)); held = e.clientX; }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { held = null; });
let last = 0; function tick(ms) { requestAnimationFrame(tick); const dt = Math.min(0.05, last ? (ms - last) / 1000 : 0.016); last = ms; world(dt); frame(); }
requestAnimationFrame(tick);
window.__WALK__ = { info: renderer.info, step: world, set turn(v) { turn = want = v; }, BOAT };
