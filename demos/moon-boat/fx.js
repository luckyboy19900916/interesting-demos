// Small things, a few pixels each: sparks, hearts, rings, the sound of sleeping; and the drops of light that lie on the river.
import * as THREE from 'three';
import { U } from './kit.js';

export const SPARK = 0; export const HEART = 1; export const ZED = 2; export const RING = 3; export const STAR = 4;
const SHAPES = `bool out_(float kind, vec2 q, float px) { ivec2 i = ivec2(q);
  if (kind < .5) return false;
  if (kind < 1.5) { int r = i.y == 0 ? 54 : i.y < 3 ? 127 : i.y == 3 ? 62 : i.y == 4 ? 28 : i.y == 5 ? 8 : 0; return ((r >> (6 - i.x)) & 1) == 0; }
  if (kind < 2.5) { int r = i.y == 0 || i.y == 4 ? 31 : i.y == 1 ? 2 : i.y == 2 ? 4 : 8; return ((r >> (4 - i.x)) & 1) == 0; }
  if (kind < 3.5) return abs(length(q + .5 - px * .5) - px * .5 + 1.) > .75;
  vec2 d = abs(q - floor(px * .5)); return !(d.x + d.y < 1.5 || (px > 8. && d.x + d.y < 2.5) || (min(d.x, d.y) < .5 && d.x + d.y < floor(px * .5) + .5)); }`;
export function bits(n = 220) {
  const pos = new Float32Array(n * 3); const col = new Float32Array(n * 3); const how = new Float32Array(n * 2); const g = new THREE.BufferGeometry(); const A = new THREE.BufferAttribute(pos, 3); const B = new THREE.BufferAttribute(col, 3); const C = new THREE.BufferAttribute(how, 2); for (const a of [A, B, C]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', A); g.setAttribute('aCol', B); g.setAttribute('aHow', C);
  const mesh = new THREE.Points(g, new THREE.ShaderMaterial({ blending: THREE.NoBlending, depthTest: false, depthWrite: false, vertexShader: 'attribute vec3 aCol; attribute vec2 aHow; varying vec3 vC; varying vec2 vH; void main() { vC = aCol; vH = aHow; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = aHow.y; if (aHow.y < .5) gl_Position = vec4(2., 2., 2., 1.); }', fragmentShader: `varying vec3 vC; varying vec2 vH; ${SHAPES} void main() { if (out_(vH.x, floor(gl_PointCoord * vH.y), vH.y)) discard; gl_FragColor = vec4(vC, 0.); }` })); mesh.frustumCulled = false; mesh.renderOrder = 20;
  const all = Array.from({ length: n }, () => ({ t: 1 })); let at = 0;
  return { mesh,
    add(kind, x, y, z, { vx = 0, vy = 0, vz = 0, life = 1, px = kind === HEART ? 7 : kind === ZED ? 5 : 1, grow = 0, pull = 0, col = kind === HEART ? [0.96, 0.42, 0.46] : [1, 0.94, 0.66] } = {}) { Object.assign(all[at], { kind, x, y, z, vx, vy, vz, life, px, grow, pull, col, t: 0 }); at = (at + 1) % n; },
    step(dt) { all.forEach((s, i) => { if (s.t >= 1) { how[i * 2 + 1] = 0; return; } s.t = Math.min(1, s.t + dt / s.life); s.vy -= s.pull * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; pos.set([s.x, s.y, s.z], i * 3); const k = s.kind === SPARK || s.kind === RING ? 1 - s.t * 0.75 : 1; col.set([s.col[0] * k, s.col[1] * k, s.col[2] * k], i * 3); how[i * 2] = s.kind; how[i * 2 + 1] = s.t >= 1 || (s.kind === STAR && s.t > 0.5 && Math.floor(s.t * 16) % 2) ? 0 : Math.round(s.px + s.grow * s.t); }); A.needsUpdate = B.needsUpdate = C.needsUpdate = true; } };
}
/** Drops of light in a row: one for every note. */
export function drops(list) {
  const pos = new Float32Array(list.length * 3); const on = new Float32Array(list.length); const g = new THREE.BufferGeometry(); const A = new THREE.BufferAttribute(pos, 3); const B = new THREE.BufferAttribute(on, 1); g.setAttribute('position', A); g.setAttribute('aOn', B);
  const mesh = new THREE.Points(g, new THREE.ShaderMaterial({ blending: THREE.NoBlending, uniforms: U, vertexShader: 'attribute float aOn; uniform float uTime; varying float vK; varying float vP; void main() { vec3 p = position; p.y += sin(uTime * 2.4 + p.z * 1.7) * .10; vK = .5 + .5 * sin(uTime * 4. + p.z * 2.3); vP = vK > .45 ? 9. : 7.; gl_PointSize = vP; gl_Position = aOn > .5 ? projectionMatrix * modelViewMatrix * vec4(p, 1.) : vec4(2., 2., 2., 1.); }', fragmentShader: `varying float vK, vP; ${SHAPES} void main() { vec2 q = floor(gl_PointCoord * vP); if (out_(4., q, vP)) discard; vec2 d = abs(q - floor(vP * .5)); gl_FragColor = vec4(d.x + d.y < 1.5 ? vec3(1.3, 1.25, 1.1) : d.x + d.y < 2.5 ? vec3(1.1, .80, .74) : vec3(.96, .52, .56), 0.); }` })); mesh.frustumCulled = false;
  return { mesh, show(k) { on.fill(k ? 1 : 0); B.needsUpdate = true; }, set(i, p, k = true) { pos.set([p.x, p.y, p.z], i * 3); on[i] = k ? 1 : 0; A.needsUpdate = B.needsUpdate = true; } };
}
