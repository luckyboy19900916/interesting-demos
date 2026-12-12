// 《小猫挤一挤》 - one square of sun falls through the skylight onto the rug, and five cats of five shapes all want to sleep in it. After a cat-fitting game shown on X; the code and the drawing are our own.
import * as THREE from 'three';
import { U, V, R, GX, GZ, CELL, RUG_Y } from './kit.js';
import { room, blobs } from './room.js';
import { cat } from './cats.js';
import { glow } from './post.js';

const q = new URLSearchParams(location.search); const canvas = document.querySelector('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('still') }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xe8a070);
scene.add(room());
// ---- the cats: three already in the sun, two still waiting --------------------------------------------------------------------------------------------------
const cats = {}; const at = (name, col, row, ry = 0) => { const c = cat(name); const [ox, oz] = c.userData.o; c.position.set(GX + (col + ox) * CELL, RUG_Y, GZ + (row + oz) * CELL); c.rotation.y = ry; scene.add(c); cats[name] = c; return c; };
at('black', 3, 0); at('calico', 1, 0); at('snow', 0, 2);
const tb = at('tabby', 0, 0, 0.12); tb.position.set(-1.05, RUG_Y, 2.45);
const kt = at('kit', 0, 0, -0.25); kt.position.set(1.25, RUG_Y, 2.55);
scene.add(blobs([[-6.4, -1.3, 3.0, 3.0], [-9.8, -2.0, 3.0, 2.6], [5.7, -3.0, 2.6, 2.6], [6.0, 2.4, 2.8, 2.8], [3.75, -2.1, 2.2, 2.2], [-3.85, 0.4, 1.6, 1.6], [-2.7, 4.6, 2.0, 2.0], [2.3, 4.9, 1.0, 1.0], [3.2, 5.4, 1.0, 1.0], [-3.6, -6.3, 3.6, 3.2], [1.9, -5.9, 4.2, 1.6],
  [1.5, -0.9, 1.1, 4.3, RUG_Y + 0.004], [0.4, -1.4, 2.2, 3.3, RUG_Y + 0.004], [-1, 0.1, 2.2, 2.2, RUG_Y + 0.004], [-1.05, 2.45, 2.2, 2.2, RUG_Y + 0.004], [1.25, 2.55, 1.2, 1.2, RUG_Y + 0.004]]));
// ---- the haze in the sunbeam: a soft glow over the square, leaning up toward the skylight ----------------------------------------------------------------------
{ const L = U.uL.value; const haze = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vU; uniform float uPass, uSun; void main() { if (uPass > .5) discard; vec2 e = abs(vU - .5) * 2.; float a = smoothstep(1., .45, max(e.x, e.y)) * smoothstep(1.2, .2, length(e)); gl_FragColor = vec4(vec3(1., .78, .5) * a * .13 * uSun, 1.); }' }));
  const y = 1.6; haze.position.set(GX + 2 * CELL + L.x / L.y * y, y, GZ + 2 * CELL + L.z / L.y * y); haze.scale.set(7.5, 1, 7.5); haze.renderOrder = 8; scene.add(haze); }
// ---- dust in the sunbeam -------------------------------------------------------------------------------------------------------------------------------
const N = 90; const dust = new Float32Array(N * 4); for (let i = 0; i < N; i++) dust.set([R(GX, GX + 4 * CELL), R(GZ, GZ + 4 * CELL), R(0.3, 4.5), R(0, 6.28)], i * 4);
const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); dg.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(N), 1));
const motes = new THREE.Points(dg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uPx: { value: 1 } }, vertexShader: 'attribute float aT; uniform float uTime, uPx; varying float vA; void main() { vA = .5 + .5 * sin(uTime * 1.3 + aT); vec4 p = modelViewMatrix * vec4(position, 1.); gl_PointSize = uPx * 34. / -p.z; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float vA; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(1., .92, .72) * smoothstep(1., 0., d) * vA * .55, 1.); }' }));
motes.frustumCulled = false; motes.renderOrder = 9; scene.add(motes);

const film = glow(renderer); const camera = new THREE.PerspectiveCamera(30, 1, 1, 200); let W = 1; let H = 1;
function size() { W = innerWidth; H = innerHeight; const dpr = Math.min(devicePixelRatio || 1, 2); renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); film.resize(Math.round(W * dpr), Math.round(H * dpr)); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; camera.aspect = W / H; camera.updateProjectionMatrix(); motes.material.uniforms.uPx.value = H * dpr / 800; }
addEventListener('resize', size); size();
// the room never moves and the cats hardly do, so the shadows are drawn once and again only when a cat moves
const SH = new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: new THREE.DepthTexture(2048, 2048, THREE.FloatType) }); SH.depthTexture.minFilter = SH.depthTexture.magFilter = THREE.NearestFilter; const shCam = new THREE.OrthographicCamera(-6, 6, 6, -6, 1, 30); shCam.position.copy(U.uL.value).multiplyScalar(14).add(V(0, 0, -0.9)); shCam.lookAt(0, 0, -0.9); shCam.updateMatrixWorld(); U.uShM.value.multiplyMatrices(shCam.projectionMatrix, shCam.matrixWorldInverse);
let shaded = false; let time = 0;
function step(dt) {
  time += dt; for (const [i, c] of Object.values(cats).entries()) { const b = c.userData.body; const s = Math.sin(time * (1.4 + i * 0.13) + i * 1.7); b.scale.set(1 + s * 0.008, 1 + s * 0.03, 1 + s * 0.006); }
  const p = dg.attributes.position.array; for (let i = 0; i < N; i++) { const [x, z, h, t] = dust.subarray(i * 4, i * 4 + 4); const y = (h + time * 0.05 + Math.sin(time * 0.3 + t) * 0.2) % 4.5 + 0.3; const L = U.uL.value; p[i * 3] = x + (L.x / L.y) * y + Math.sin(time * 0.2 + t) * 0.15; p[i * 3 + 1] = y; p[i * 3 + 2] = z + (L.z / L.y) * y + Math.cos(time * 0.17 + t) * 0.15; dg.attributes.aT.array[i] = t; }
  dg.attributes.position.needsUpdate = true; dg.attributes.aT.needsUpdate = true;
}
function look() { const up = W < H; const e = 1.30; const tn = Math.tan(15 * Math.PI / 180); const D = up ? Math.max(7.6 / (2 * tn * camera.aspect), 13 / (2 * tn)) : Math.max(9.4 / (2 * tn), 15 / (2 * tn * camera.aspect)); const T = up ? V(0, 0, 0.55) : V(-2.3, 0, 0.25); camera.position.set(T.x, T.y + Math.sin(e) * D, T.z + Math.cos(e) * D); camera.lookAt(T); camera.updateMatrixWorld(); }
function draw() {
  U.uTime.value = time; look(); scene.updateMatrixWorld();
  if (!shaded) { shaded = true; U.uSh.value = null; U.uPass.value = 1; motes.visible = false; renderer.setRenderTarget(SH); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(scene, shCam); renderer.setRenderTarget(null); U.uPass.value = 0; U.uSh.value = SH.depthTexture; motes.visible = true; }
  film.draw(scene, camera);
}
let t0 = 0; function tick(t) { requestAnimationFrame(tick); const gap = t0 ? (t - t0) / 1000 : 0.016; t0 = t; step(Math.min(0.05, gap)); draw(); }
for (let i = 0; i < 30; i++) step(1 / 30); requestAnimationFrame(tick);
window.__WALK__ = { step, draw, renderer, cats };
