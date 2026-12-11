// Small things in the air: hearts, steam, drops, stars. And a rainbow.
import * as THREE from 'three';
import { U, AIR } from './kit.js';

const OVER = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
export const HEART = 0; export const STEAM = 1; export const DROP = 2; export const STAR = 3;
export function air(n = 90) {
  const pos = new Float32Array(n * 3); const how = new Float32Array(n * 3).fill(1); const g = new THREE.BufferGeometry(); const A = new THREE.BufferAttribute(pos, 3); const B = new THREE.BufferAttribute(how, 3); A.setUsage(THREE.DynamicDrawUsage); B.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', A); g.setAttribute('aHow', B); const px = { value: 1 };
  const mesh = new THREE.Points(g, new THREE.ShaderMaterial({ ...OVER, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uPx: px }, vertexShader: 'attribute vec3 aHow; uniform float uPx; varying vec2 vH; void main() { vH = aHow.xz; vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; gl_PointSize = aHow.y * uPx / -v.z; }',
    fragmentShader: `varying vec2 vH; void main() { vec2 p = (gl_PointCoord * 2. - 1.) * vec2(1., -1.); float k = vH.x, t = vH.y; float fade = smoothstep(1., .65, t); vec4 c = vec4(0.); vec3 ink = vec3(.14, .10, .22);
      if (k < .5) { p.y += .18; p *= 1.12; float a = abs(atan(p.x, p.y) / 3.14159); float r = length(p); float d = (13. * a - 22. * a * a + 10. * a * a * a) / (6. - 5. * a); float e = r - d; c = vec4(mix(vec3(1., .40, .50), ink, smoothstep(-.17, -.13, e)), smoothstep(.0, -.05, e) * fade); }
      else if (k < 1.5) c = vec4(vec3(.98, .96, .95), smoothstep(1., .1, length(p)) * .42 * fade * smoothstep(0., .2, t));
      else if (k < 2.5) { float l = length(p - vec2(0., -.2)) - (.5 - .42 * smoothstep(-.1, .95, p.y)); c = vec4(vec3(.62, .84, 1.), smoothstep(.03, -.03, l) * .9 * fade); }
      else { float a = atan(p.x, p.y); float r = length(p); float w = abs(mod(a / 6.28318 * 5. + .5, 1.) - .5) * 2.; float e = r - mix(.92, .44, w); c = vec4(mix(vec3(1.5, 1.2, .5), ink, smoothstep(-.17, -.12, e)), smoothstep(0., -.05, e) * fade); }
      if (c.a < .01) discard; gl_FragColor = c; }` })); mesh.frustumCulled = false; mesh.renderOrder = 14;
  const all = Array.from({ length: n }, () => ({ t: 1 })); let at = 0;
  return { mesh, px,
    add(kind, x, y, z, { vx = 0, vy = 0.7, vz = 0, life = 1.4, size = 0.3, pull = 0 } = {}) { Object.assign(all[at], { kind, x, y, z, vx, vy, vz, life, size, pull, t: 0 }); at = (at + 1) % n; },
    step(dt) { all.forEach((s, i) => { if (s.t >= 1) { how[i * 3 + 1] = 0; return; } s.t = Math.min(1, s.t + dt / s.life); s.vy -= s.pull * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; pos[i * 3] = s.x + (s.kind < 2 ? Math.sin(s.t * 6 + i) * 0.05 : 0); pos[i * 3 + 1] = s.y; pos[i * 3 + 2] = s.z; how[i * 3] = s.kind; how[i * 3 + 1] = s.t >= 1 ? 0 : s.size * Math.min(1, s.t * 8) * (s.kind === 1 ? 1 + s.t : 1); how[i * 3 + 2] = s.t; }); A.needsUpdate = B.needsUpdate = true; } };
}
export function rainbow() {
  const m = new THREE.Mesh(new THREE.RingGeometry(4.35, 5.65, 80, 1, 0, Math.PI), new THREE.ShaderMaterial({ ...OVER, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: U, vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vP; ${AIR} void main() { float r = (length(vP) - 4.35) / 1.3; float b = floor(r * 6.); vec3 c = b < 1. ? vec3(.62, .50, .92) : b < 2. ? vec3(.38, .62, .95) : b < 3. ? vec3(.42, .82, .62) : b < 4. ? vec3(1., .86, .42) : b < 5. ? vec3(1., .64, .40) : vec3(.96, .44, .48); float grown = smoothstep(0., .04, uDawn * 1.1 - .06 - atan(max(0., vP.y), vP.x) / 3.14159); float f = smoothstep(0., .05, r) * smoothstep(1., .95, r) * smoothstep(.0, 1.2, vP.y) * grown; gl_FragColor = vec4(c, f * .62); }` })); m.frustumCulled = false; m.renderOrder = 7; m.position.set(0.15, 0.9, -5.3); return m;
}
