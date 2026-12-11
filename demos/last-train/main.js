// 《末班地铁》 - a street at night, and all that goes on under it. After @diegocabezas01's city and subway in section, on X; the code and the drawing are our own.
import * as THREE from 'three';
import { U, bake } from './kit.js';
import { city, car, bus } from './city.js';
import { under, train } from './under.js';
import { bloom } from './bloom.js';

const params = new URLSearchParams(location.search); const el = document.getElementById('c'); const phone = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600; const upright = () => innerHeight > innerWidth;
await document.fonts.load('40px Book', '月').catch(() => {});
const renderer = new THREE.WebGLRenderer({ canvas: el, antialias: false, powerPreference: 'high-performance' }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(30, 1, 5, 120); const post = bloom(renderer, { samples: phone ? 2 : 4, strength: 0.36, from: 0.9 });
const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { uMoon: { value: new THREE.Vector4() } }, vertexShader: 'varying vec2 vU; void main() { vU = position.xy; gl_Position = vec4(position.xy, .9999, 1.); }', fragmentShader: 'varying vec2 vU; uniform vec4 uMoon; float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } void main() { vec3 c = mix(vec3(.020, .028, .052), vec3(.040, .060, .112), smoothstep(-.9, .5, vU.y)); c *= 1. - dot(vU, vU) * .22; vec2 a = vec2(uMoon.w, 1.); vec2 p = vU * a; vec2 g = p * 26.; vec2 i = floor(g); float r = h(i); vec2 o = fract(g) - .5 - (vec2(h(i + 3.), h(i + 7.)) - .5) * .7; c += vec3(.55, .62, .80) * step(.90, r) * smoothstep(.07, .0, length(o)) * (.3 + .7 * h(i + 1.)) * smoothstep(.1, .6, vU.y); vec2 m = (p - uMoon.xy * a) / uMoon.z; float d = length(m); float disc = smoothstep(1.03, .97, d); float bite = smoothstep(.97, 1.06, length(m - vec2(.46, .30))); c += vec3(.26, .24, .20) * exp(-d * 1.1) * .55; c = mix(c, vec3(1.05, .93, .66), disc * bite); gl_FragColor = vec4(c, 1.); }' })); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
const town = city(); const deep = under(); const t0 = performance.now(); bake(); const baked = performance.now() - t0; scene.add(town, deep);
const metro = train(); metro.position.set(0, -6.02, 0.1); scene.add(metro);
const traffic = [[car(0xf2b01e, true), -3.6, 2.2, 1.1], [car(0xb02a22), 3.4, 2.2, 1.1], [bus(), 5.6, 0.75, -0.8], [car(0xf2b01e, true), -6.4, 0.75, -0.8], [car(0xe8e6e0), 7.6, 2.2, 1.1], [car(0x2a3a5a), -1.0 - 6, 2.2, 1.1]].map(([m, x, z, v]) => { m.position.set(x, 0, z); m.rotation.y = v < 0 ? Math.PI : 0; if (v < 0) m.children.forEach((c) => { if (c.geometry.type === 'PlaneGeometry') { c.position.z = -0.41; c.rotation.y = Math.PI; } }); scene.add(m); return { m, x, z, v }; });

let dpr = Math.min(devicePixelRatio || 1, phone ? 1.75 : 2); const look = new THREE.Vector3(); let turn = 0; let want = 0;
function pose() { const t = U.uTime.value; const tall = upright(); const a = (tall ? -0.10 : -0.26) + turn + Math.sin(t * 0.09) * 0.03; const r = tall ? 41 : 36; look.set(tall ? -0.1 : 0, tall ? -1.7 : -1.75, 2); camera.position.set(look.x + Math.sin(a) * r, look.y + (tall ? 3.6 : 3.8), look.z + Math.cos(a) * r); camera.lookAt(look); camera.updateMatrixWorld(); }
function resize() { const tall = upright(); renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = tall ? Math.max(30, 15.2 / camera.aspect) : Math.max(33.5, 46 / camera.aspect); camera.updateProjectionMatrix(); sky.material.uniforms.uMoon.value.set(tall ? 0.30 : 0.60, tall ? 0.885 : 0.66, tall ? 0.052 : 0.085, camera.aspect); post.resize(Math.round(innerWidth * dpr), Math.round(innerHeight * dpr)); }
addEventListener('resize', resize); resize();
function world(dt) { U.uTime.value += dt; turn += (want - turn) * Math.min(1, dt * 4); if (!params.has('still')) for (const c of traffic) { c.m.position.x += c.v * dt; if (Math.abs(c.m.position.x) > 10) c.m.position.x = -Math.sign(c.v) * 10; } }
function frame() { pose(); post.draw(scene, camera); }
let held = null; el.addEventListener('pointerdown', (e) => { held = e.clientX; }); el.addEventListener('pointermove', (e) => { if (held === null) return; want = Math.max(-0.7, Math.min(0.7, want - (e.clientX - held) / innerWidth * 1.4)); held = e.clientX; }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { held = null; });
let last = 0; let slow = 0; let count = 0;
function tick(ms) { requestAnimationFrame(tick); const dt = Math.min(0.05, last ? (ms - last) / 1000 : 0.016); if (last && ms - last < 250 && !params.has('still')) { slow += ms - last; if (++count === 60) { if (slow / 60 > 27 && dpr > 0.75) { dpr = Math.max(0.75, dpr - 0.25); resize(); } slow = count = 0; } } last = ms; world(dt); frame(); }
requestAnimationFrame(tick);
window.__WALK__ = { info: renderer.info, step: world, baked, set turn(v) { turn = want = v; } };
