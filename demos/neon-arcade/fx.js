// Small things in the air: hearts, stars, drops of water, and the sound of sleeping.
import * as THREE from 'three';

export const HEART = 0; export const STEAM = 1; export const ZED = 2; export const STAR = 3; export const DROP = 4;
export function air(n = 90) {
  const pos = new Float32Array(n * 3); const how = new Float32Array(n * 3).fill(1); const g = new THREE.BufferGeometry(); const A = new THREE.BufferAttribute(pos, 3); const B = new THREE.BufferAttribute(how, 3); A.setUsage(THREE.DynamicDrawUsage); B.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', A); g.setAttribute('aHow', B); const px = { value: 1 };
  const mesh = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uPx: px }, vertexShader: 'attribute vec3 aHow; uniform float uPx; varying vec2 vH; void main() { vH = aHow.xz; vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; gl_PointSize = aHow.y * uPx / -v.z; }',
    fragmentShader: `varying vec2 vH; float seg(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)); }
      void main() { vec2 p = (gl_PointCoord * 2. - 1.) * vec2(1., -1.); float k = vH.x, t = vH.y; float fade = smoothstep(1., .65, t); vec4 c = vec4(0.);
      if (k < .5) { p.y += .18; p *= 1.12; float a = abs(atan(p.x, p.y) / 3.14159); float r = length(p); float d = (13. * a - 22. * a * a + 10. * a * a * a) / (6. - 5. * a); c = vec4(vec3(1.15, .42, .50), smoothstep(.0, -.06, r - d) * fade); }
      else if (k < 1.5) c = vec4(vec3(.90, .88, .92), smoothstep(1., .1, length(p)) * .30 * fade * smoothstep(0., .2, t));
      else if (k < 2.5) { float d = min(min(seg(p, vec2(-.55, .6), vec2(.55, .6)), seg(p, vec2(.55, .6), vec2(-.55, -.6))), seg(p, vec2(-.55, -.6), vec2(.55, -.6))); c = vec4(vec3(1.1, 1.1, 1.2), smoothstep(.2, .13, d) * fade); }
      else if (k > 3.5) c = vec4(vec3(.55, .75, 1.1), smoothstep(1., .5, length(p)) * .8 * fade);
      else { float a = atan(p.x, p.y); float r = length(p); float w = abs(mod(a / 6.28318 * 5. + .5, 1.) - .5) * 2.; c = vec4(vec3(1.7, 1.3, .55), smoothstep(0., -.06, r - mix(.92, .40, w)) * fade); }
      if (c.a < .01) discard; gl_FragColor = c; }` })); mesh.frustumCulled = false; mesh.renderOrder = 14;
  const all = Array.from({ length: n }, () => ({ t: 1 })); let at = 0;
  return { mesh, px,
    add(kind, x, y, z, { vx = 0, vy = 0.7, vz = 0, life = 1.4, size = 0.3, pull = 0 } = {}) { Object.assign(all[at], { kind, x, y, z, vx, vy, vz, life, size, pull, t: 0 }); at = (at + 1) % n; },
    step(dt) { all.forEach((s, i) => { if (s.t >= 1) { how[i * 3 + 1] = 0; return; } s.t = Math.min(1, s.t + dt / s.life); s.vy -= s.pull * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; pos[i * 3] = s.x + (s.kind < 3 ? Math.sin(s.t * 6 + i) * 0.05 : 0); pos[i * 3 + 1] = s.y; pos[i * 3 + 2] = s.z; how[i * 3] = s.kind; how[i * 3 + 1] = s.t >= 1 ? 0 : s.size * Math.min(1, s.t * 8) * (s.kind === 1 ? 1 + s.t : s.kind === 2 ? 0.6 + s.t * 0.6 : 1); how[i * 3 + 2] = s.t; }); A.needsUpdate = B.needsUpdate = true; } };
}
