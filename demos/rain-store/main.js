// 《雨夜便利店》 - a shop that is open all night, in a box of rain. After @BilalGreyrat's convenience store on X; the code and the drawing are our own.
import * as THREE from 'three';
import { U } from './kit.js';
import { ground, shop, around, rain } from './street.js';
import { cat, bear } from './folk.js';
import { bloom } from './bloom.js';

const params = new URLSearchParams(location.search); const el = document.getElementById('c'); const phone = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600; const upright = () => innerHeight > innerWidth;
await document.fonts.load('40px Book', '星').catch(() => {});
const renderer = new THREE.WebGLRenderer({ canvas: el, antialias: false, powerPreference: 'high-performance' }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(32, 1, 1, 120); const post = bloom(renderer, { samples: phone ? 2 : 4, strength: 0.24, from: 1.0 });
const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, vertexShader: 'varying vec2 vU; void main() { vU = position.xy; gl_Position = vec4(position.xy, .9999, 1.); }', fragmentShader: 'varying vec2 vU; void main() { float y = vU.y * .5 + .5; vec3 c = mix(vec3(.098, .090, .175), vec3(.205, .190, .345), smoothstep(.1, .62, y)); c = mix(c, vec3(.150, .138, .265), smoothstep(.62, 1., y)); gl_FragColor = vec4(c, 0.); }' })); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

const town = new THREE.Group(); scene.add(town); const corner = around(); town.add(shop(), corner); const keeper = cat(); keeper.position.set(2.1, 0.16, -1.66); keeper.scale.setScalar(1.28); town.add(keeper); const child = bear(); child.position.set(-0.75, 0.0, 3.1); child.rotation.y = 0.25; child.scale.setScalar(1.3); town.add(child);
const wet = rain(phone ? 700 : 1100); scene.add(wet);
const mirror = new THREE.WebGLRenderTarget(4, 4, { colorSpace: THREE.NoColorSpace }); const under = new THREE.PerspectiveCamera(); const view = new THREE.Matrix4(); const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
const floor = ground(mirror.texture, view); scene.add(floor);

let dpr = Math.min(devicePixelRatio || 1, phone ? 1.75 : 2); const look = new THREE.Vector3(); const ahead = new THREE.Vector3(); let turn = 0; let want = 0;
function pose() { const t = U.uTime.value; const tall = upright(); const a = (tall ? 0.05 : 0.14) + turn + Math.sin(t * 0.1) * 0.03; const r = tall ? 22 : 24.5; const y = tall ? 8.6 : 8.4; look.set(tall ? 0.25 : -0.2, tall ? 1.95 : 2.1, 0); camera.position.set(look.x + Math.sin(a) * r, y, Math.cos(a) * r); camera.lookAt(look); camera.updateMatrixWorld(); }
function resize() { const tall = upright(); renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = tall ? 40.5 : Math.max(35, 60 / camera.aspect); camera.updateProjectionMatrix(); const w = Math.round(innerWidth * dpr); const h = Math.round(innerHeight * dpr); post.resize(w, h); mirror.setSize(w >> 1, h >> 1); }
addEventListener('resize', resize); resize();
function world(dt) { const t = (U.uTime.value += dt); turn += (want - turn) * Math.min(1, dt * 4); keeper.rotation.y = Math.sin(t * 0.7) * 0.12; keeper.position.y = 0.16 + Math.abs(Math.sin(t * 1.6)) * 0.015; child.rotation.z = Math.sin(t * 2.2) * 0.03; child.position.y = Math.abs(Math.sin(t * 2.2)) * 0.03; }
function frame() {
  pose(); scene.updateMatrixWorld(); camera.getWorldDirection(ahead); under.position.copy(camera.position); under.position.y *= -1; under.up.set(0, -1, 0); under.lookAt(camera.position.x + ahead.x, -(camera.position.y + ahead.y), camera.position.z + ahead.z); under.projectionMatrix.copy(camera.projectionMatrix); under.updateMatrixWorld(); under.matrixWorldInverse.copy(under.matrixWorld).invert(); view.copy(bias).multiply(under.projectionMatrix).multiply(under.matrixWorldInverse);
  floor.visible = wet.visible = corner.userData.base.visible = false; renderer.setRenderTarget(mirror); renderer.clear(); renderer.render(scene, under); floor.visible = wet.visible = corner.userData.base.visible = true; post.draw(scene, camera);
}
let held = null; el.addEventListener('pointerdown', (e) => { held = e.clientX; }); el.addEventListener('pointermove', (e) => { if (held === null) return; want = Math.max(-0.75, Math.min(0.75, want - (e.clientX - held) / innerWidth * 1.6)); held = e.clientX; }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { held = null; });
let last = 0; let slow = 0; let count = 0;
function tick(ms) { requestAnimationFrame(tick); const dt = Math.min(0.05, last ? (ms - last) / 1000 : 0.016); if (last && ms - last < 250 && !params.has('still')) { slow += ms - last; if (++count === 60) { if (slow / 60 > 27 && dpr > 0.75) { dpr = Math.max(0.75, dpr - 0.25); resize(); } slow = count = 0; } } last = ms; world(dt); frame(); }
requestAnimationFrame(tick);
window.__WALK__ = { info: renderer.info, step: world, set turn(v) { turn = want = v; }, child, keeper };
