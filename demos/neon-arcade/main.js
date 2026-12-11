// 《星光游戏厅》 - a shop of games on a wet corner at night. After the rainy Tokyo arcade in @teddyaisi's four-model comparison on X; the code and the drawing are our own.
import * as THREE from 'three';
import { U, bake } from './kit.js';
import { shop, claw, ground, rain, CLAW } from './shop.js';
import { bloom } from './bloom.js';

const params = new URLSearchParams(location.search); const el = document.getElementById('c'); const phone = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600; const upright = () => innerHeight > innerWidth;
await document.fonts.load('40px Book', '星').catch(() => {});
const renderer = new THREE.WebGLRenderer({ canvas: el, antialias: false, powerPreference: 'high-performance' }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(20, 1, 5, 120); const post = bloom(renderer, { samples: phone ? 2 : 4, strength: 0.34, from: 0.95 });
const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, vertexShader: 'varying vec2 vU; void main() { vU = position.xy; gl_Position = vec4(position.xy, .9999, 1.); }', fragmentShader: 'varying vec2 vU; void main() { vec3 c = mix(vec3(.020, .016, .048), vec3(.052, .044, .110), smoothstep(-1., .6, vU.y)); c += vec3(.060, .020, .070) * exp(-dot(vU - vec2(0., .05), vU - vec2(0., .05)) * 1.6); gl_FragColor = vec4(c, 1.); }' })); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
const town = shop(); const grab = claw(); grab.position.set(CLAW.x + 0.1, CLAW.y + 2.38, CLAW.z + 0.1); scene.add(town, grab); const wet = rain(phone ? 500 : 800); scene.add(wet);
const mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, colorSpace: THREE.NoColorSpace }); const under = new THREE.PerspectiveCamera(); under.matrixWorldAutoUpdate = false; const view = new THREE.Matrix4(); const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1); const squash = new THREE.Matrix4().makeScale(1, 0.6, 1); // the lights are laid on the road a little short, so that the signs high up can be seen in it
const base = ground(mirror.texture, view); scene.add(base); bake();

let dpr = Math.min(devicePixelRatio || 1, phone ? 1.75 : 2); const look = new THREE.Vector3(); const ahead = new THREE.Vector3(); let turn = 0; let want = 0;
function pose() { const t = U.uTime.value; const tall = upright(); const a = 0.60 + turn + Math.sin(t * 0.12) * 0.04; const r = 40; const e = tall ? 0.42 : 0.43; look.set(0, tall ? 2.8 : 2.85, 0.2); camera.position.set(look.x + Math.sin(a) * Math.cos(e) * r, look.y + Math.sin(e) * r, look.z + Math.cos(a) * Math.cos(e) * r); camera.lookAt(look); camera.updateMatrixWorld(); }
function resize() { const tall = upright(); renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = tall ? Math.max(20, 13.4 / camera.aspect) : 22; camera.updateProjectionMatrix(); const w = Math.round(innerWidth * dpr); const h = Math.round(innerHeight * dpr); post.resize(w, h); mirror.setSize(w >> 1, h >> 1); }
addEventListener('resize', resize); resize();
function world(dt) { const t = (U.uTime.value += dt); turn += (want - turn) * Math.min(1, dt * 4); grab.position.x = CLAW.x + Math.sin(t * 0.6) * 0.42; grab.position.z = CLAW.z + 0.08 + Math.cos(t * 0.45) * 0.25; }
function frame() {
  pose(); scene.updateMatrixWorld(); camera.getWorldDirection(ahead); under.position.copy(camera.position); under.position.y *= -1; under.up.set(0, -1, 0); under.lookAt(camera.position.x + ahead.x, -(camera.position.y + ahead.y), camera.position.z + ahead.z); under.projectionMatrix.copy(camera.projectionMatrix); under.updateMatrix(); under.matrixWorld.copy(under.matrix); under.matrixWorldInverse.copy(under.matrixWorld).invert(); view.copy(bias).multiply(under.projectionMatrix).multiply(under.matrixWorldInverse); under.matrixWorldInverse.multiply(squash);
  base.visible = wet.visible = sky.visible = false; renderer.setRenderTarget(mirror); renderer.setClearColor(0x05040c, 1); renderer.clear(); renderer.render(scene, under); base.visible = wet.visible = sky.visible = true; post.draw(scene, camera);
}
let held = null; el.addEventListener('pointerdown', (e) => { held = e.clientX; }); el.addEventListener('pointermove', (e) => { if (held === null) return; want = Math.max(-0.6, Math.min(0.5, want - (e.clientX - held) / innerWidth * 1.4)); held = e.clientX; }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { held = null; });
let last = 0; let slow = 0; let count = 0;
function tick(ms) { requestAnimationFrame(tick); const dt = Math.min(0.05, last ? (ms - last) / 1000 : 0.016); if (last && ms - last < 250 && !params.has('still')) { slow += ms - last; if (++count === 60) { if (slow / 60 > 27 && dpr > 0.75) { dpr = Math.max(0.75, dpr - 0.25); resize(); } slow = count = 0; } } last = ms; world(dt); frame(); }
requestAnimationFrame(tick);
window.__WALK__ = { info: renderer.info, step: world, set turn(v) { turn = want = v; } };
