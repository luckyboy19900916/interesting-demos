// The record player: the box it stands in, the record, the arm, and the horn.
import * as THREE from 'three';
import { Heap, U, AIR, put, rod, glow } from './paint.js';

export const RADIUS = 5; export const RINGS = [{ r: 3.6, n: 32 }, { r: 2.58, n: 16 }]; export const uSlots = { uStart: { value: 0 }, uHint: { value: 0 } };
export function box() {
  // a box that is nearly round, a little longer on the arm's side
  const rim = (a) => { const c = Math.cos(a); const s = Math.sin(a); const n = 3.1; const q = Math.pow(Math.abs(c) ** n + Math.abs(s) ** n, -1 / n); return [c * q * 5.72 + 0.28, s * q * 5.45]; };
  const prof = [[2.6, -0.02], [0.16, -0.02], [0.06, -0.045], [0.01, -0.10], [0, -0.2], [0, -0.95], [0.03, -1.08], [0.12, -1.17], [0.3, -1.2], [5, -1.2]]; const N = 128; const pos = []; const idx = [];
  prof.forEach(([inset, y], j) => { for (let i = 0; i <= N; i++) { const a = i / N * 6.28318; const [x, z] = rim(a); const l = Math.hypot(x, z); const k = (l - inset) / l; pos.push(x * k, y, z * k); if (i && j) { const b = j * (N + 1) + i; idx.push(b - N - 2, b - N - 1, b - 1, b - 1, b - N - 1, b); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); { const n = g.attributes.normal; const p = g.attributes.position; for (let i = 0; i < n.count; i++) if (n.getX(i) * p.getX(i) + n.getZ(i) * p.getZ(i) + (p.getY(i) > -0.05 ? n.getY(i) * 20 : 0) < 0 && p.getY(i) > -1.15) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); }
  const group = new THREE.Group(); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: 'varying vec3 vP, vN; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP, vN; ${AIR} void main() { vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.) N = -N; vec3 c = dusk(vec3(.050, .085, .135), N, vP, .12); float y = vP.y; float side = smoothstep(.4, -.4, N.y); float f = pow(1. - max(0., dot(N, V)), 2.2);
      float left = smoothstep(.7, -.8, N.x); c += vec3(.02, .16, .30) * side * (.10 + .55 * smoothstep(-.35, .0, y) * (.35 + .65 * left)); c += vec3(.05, .34, .60) * side * exp(-abs(y + 1.06) * 16.) * .35; c += vec3(.03, .18, .32) * f * side * .9; float top = smoothstep(.6, .95, N.y); float rr = length(vP.xz); c += vec3(.10, .50, .90) * exp(-(rr - 5.) * 5.) * step(5., rr) * .22 * top; gl_FragColor = vec4(c, 1.); }` })); m.frustumCulled = false; group.add(m);
  const h = new Heap(); for (const [x, z] of [[-3.6, 3.2], [3.9, 3.2], [-3.6, -3.2], [3.9, -3.2]]) h.add(new THREE.CylinderGeometry(0.46, 0.42, 0.34, 28), 0x2a2c48, put(x, -1.36, z)); group.add(h.mesh());
  // the ring of light round the record
  const ring = new THREE.Mesh(new THREE.TorusGeometry(RADIUS + 0.06, 0.032, 8, 180).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(0., .03, 0.), 1.); }', fragmentShader: 'varying vec3 vP; uniform float uTime; void main() { vec2 d = normalize(vP.xz); float k = .16 + 1.0 * pow(max(0., dot(d, normalize(vec2(-.85, .55))) * .5 + .5), 3.) + .35 * pow(max(0., dot(d, normalize(vec2(.1, 1.)))), 3.) + .22 * pow(max(0., dot(d, normalize(vec2(.9, -.5)))), 4.); gl_FragColor = vec4(mix(vec3(.03, .34, .80), vec3(.55, .88, 1.), smoothstep(.3, 1.3, k)) * k * 1.45, 1.); }' })); group.add(ring);
  return group;
}

export function record(mirror, view) {
  return new THREE.Mesh(new THREE.CircleGeometry(RADIUS, 160).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { ...U, ...uSlots, uMirror: { value: mirror }, uView: { value: view } },
    vertexShader: 'varying vec3 vP; varying vec2 vL; varying vec4 vM; uniform mat4 uView; void main() { vL = position.xz; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vM = uView * w; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP; varying vec2 vL; varying vec4 vM; uniform sampler2D uMirror; uniform float uStart, uHint; ${AIR}
      float pip(float r, float a, float ring, float n) { float f = (uStart - a) / 6.28318 * n; float d = length(vec2((fract(f + .5) - .5) * 6.28318 / n * ring, r - ring)); return exp(-d * d * 420.) + exp(-d * d * 60.) * .25; }
      float arc(float r, float a, float r0, float a0, float a1, float tail) { float x = mod(a - a0 + 6.28318, 6.28318) / (a1 - a0); if (x > 1.) return 0.; float q = r - r0 - .05 * sin(a * 3. + r0 * 9.); return (exp(-q * q * 900.) * 1.3 + exp(-abs(q) * 16.) * .30 + exp(-abs(q) * 4.5) * .07) * smoothstep(0., tail, x) * smoothstep(1., .72, x); }
      void main() {
        float r = length(vL), a = atan(vL.y, vL.x); vec2 w = normalize(vP.xz + 1e-4); vec3 V = normalize(cameraPosition - vP); vec3 T = vec3(-w.y, 0., w.x); float groove = .6 + .4 * sin(r * 190.) * smoothstep(.9, .3, fwidth(r) * 60.); float band = .75 + .5 * vn(vec2(r * 14., 3.)); float gap = smoothstep(.0, .02, abs(r - 4.06)) * smoothstep(.0, .015, abs(r - 2.15));
        vec3 c = vec3(.006, .014, .022) + vec3(.010, .030, .042) * smoothstep(5., 0., r);
        // the fan of light that lies across every record
        for (int i = 0; i < 3; i++) { vec3 L = i == 0 ? normalize(vec3(-.45, .55, -.75)) : i == 1 ? normalize(vec3(.75, .55, -.45)) : normalize(vec3(-.2, .7, .75)); vec3 H = normalize(L + V); float k = sqrt(max(0., 1. - pow(dot(T, H), 2.))); c += (i == 2 ? vec3(.02, .06, .09) : vec3(.06, .25, .33)) * pow(k, 80.) * groove * band * .75 * smoothstep(.2, 1.2, r); }
        c *= mix(.55, 1., gap);
        // water: the town upside down in it
        vec2 p = vP.xz; vec2 q = vM.xy / vM.w; float still = smoothstep(4.3, 3.6, r); vec2 wob = (vec2(vn(p * 3. + uTime * .5), vn(p * 3.4 - uTime * .45 + 7.)) - .5) * .010 * still; float F = .10 + .75 * pow(1. - max(0., V.y), 3.2); vec3 m = vec3(0.); for (int i = 0; i < 5; i++) { float t = (float(i) - 2.); m += texture2D(uMirror, q + wob + vec2(0., t * .0045)).rgb * (i == 2 ? .30 : i == 1 || i == 3 ? .22 : .13); } c += m * F * mix(.55, .95, still);
        // the wake of light
        float l = arc(r, a, 1.92, -.10, 1.95, .5) + arc(r, a, 2.30, .25, 1.85, .4) * .55 + arc(r, a, 1.55, .9, 2.9, .5) * .5; l *= .70 + .6 * vn(vec2(a * 9. - uTime * 1.2, r * 7.)); c += AMBER * l * 1.05;
        // a pip of light wherever a house could stand
        c += vec3(.16, .50, .72) * (pip(r, a, 3.6, 32.) + pip(r, a, 2.58, 16.) * .8) * (.22 + uHint * .75);
        // the label, and the lamp on the needle
        float lab = smoothstep(.50, .49, r); c = mix(c, vec3(.10, .045, .018) + vec3(.35, .16, .05) * smoothstep(.02, .0, abs(r - .40)), lab); c = mix(c, vec3(.35, .42, .5), smoothstep(.06, .05, r));
        vec2 d = p - uNeedle.xz; c += AMBER * uNeedle.w * (.55 * exp(-dot(d, d) * 9.) + .16 * exp(-dot(d, d) * 1.6)); d = p - uMouth.xz; c += AMBER * uMouth.w * .06 * exp(-dot(d, d) * .6);
        c += vec3(.04, .32, .62) * exp(-(5. - r) * 7.) * (.18 + .8 * pow(max(0., dot(w, normalize(vec2(-.85, .55))) * .5 + .5), 2.));
        gl_FragColor = vec4(c, 1.);
      }` }));
}

export function arm() {
  const h = new Heap(); const P = [5.62, 1.22, -0.95]; const tip = [2.62, 0.36, 3.78]; const dir = new THREE.Vector3(...tip).sub(new THREE.Vector3(...P)).normalize(); const along = (t, dy = 0) => [P[0] + dir.x * t, P[1] + dir.y * t + dy, P[2] + dir.z * t]; const steel = 0x4a72b0; const dark = 0x1c2c60;
  h.add(new THREE.CylinderGeometry(0.40, 0.46, 0.5, 30), dark, put(P[0], 0.24, P[2])); h.add(new THREE.CylinderGeometry(0.15, 0.2, 0.7, 16), dark, put(P[0], 0.72, P[2])); h.add(new THREE.BoxGeometry(0.34, 0.2, 0.46), 0x20346c, put(P[0], 1.06, P[2], 1, 0.6)); h.add(new THREE.CylinderGeometry(0.2, 0.2, 0.16, 20), dark, put(P[0], 1.22, P[2]));
  h.add(rod(along(-0.2), along(5.55), 0.062, 0.040, 12), steel); h.add(rod(along(-0.25), along(-0.5), 0.10, 0.10, 14), dark); h.add(rod(along(-0.42), along(-1.15), 0.25, 0.25, 22), 0x18285e); h.add(rod(along(-1.18), along(-1.28), 0.2, 0.2, 22), 0x2a4288); h.add(rod(along(-0.62), along(-0.68), 0.262, 0.262, 22), 0x3c5cae);
  const q = Math.atan2(dir.x, dir.z); const head = along(5.72, -0.02); h.add(new THREE.BoxGeometry(0.26, 0.10, 0.62), 0x24386e, put(...head, 1, q, 0.14)); h.add(new THREE.BoxGeometry(0.12, 0.16, 0.2), dark, put(head[0], head[1] - 0.1, head[2], 1, q)); h.add(rod([head[0] + dir.x * 0.12, head[1] - 0.1, head[2] + dir.z * 0.12], [head[0] + dir.x * 0.2, 0.03, head[2] + dir.z * 0.2], 0.035, 0.012, 8), 0xffffff, put(0, 0, 0), 4, 2.6);
  const g = new THREE.Group(); g.add(h.mesh()); const tipAt = [head[0] + dir.x * 0.2, 0.06, head[2] + dir.z * 0.2]; U.uNeedle.value.set(tipAt[0], 0.2, tipAt[2], 1); const l = glow(1.1, 0xff9a4a, 0.8); l.position.set(...tipAt); g.add(l); return { group: g, tip: tipAt };
}

/** The horn: a morning glory of thin brass, dark outside, lit from its throat. */
export function horn() {
  const L = 1.75; const N = 64; const M = 26; const pos = []; const uv = []; const idx = []; const r = (t) => 0.055 + 0.17 * t + 0.98 * Math.pow(t, 3.0);
  for (let j = 0; j <= M; j++) { const t = j / M; for (let i = 0; i <= N; i++) { const a = i / N * 6.28318; const k = r(t) * (1 + 0.030 * Math.cos(a * 12) * t ** 4); pos.push(Math.cos(a) * k, t * L - 0.16 * t ** 6, Math.sin(a) * k); uv.push(i / N, t); if (i && j) { const b = j * (N + 1) + i; idx.push(b - N - 2, b - N - 1, b - 1, b - 1, b - N - 1, b); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); { const n = g.attributes.normal; const p = g.attributes.position; for (let i = 0; i < n.count; i++) if (n.getX(i) * p.getX(i) + n.getZ(i) * p.getZ(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); }
  const bell = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: 'varying vec3 vP, vN; varying vec2 vUv; uniform float uOpen; void main() { vUv = uv; float k = uOpen; vec4 w = modelMatrix * vec4(position * k, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP, vN; varying vec2 vUv; ${AIR} void main() { vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float t = vUv.y; vec3 c; float rib = .5 + .5 * cos(vUv.x * 6.28318 * 12.); if (dot(N, V) > 0.) { c = dusk(vec3(.10, .20, .30), N, vP, .35); c += vec3(.10, .35, .55) * pow(1. - dot(N, V), 2.5) * .6; } else { N = -N; c = dusk(vec3(.070, .062, .060), N, vP, .22); c += mix(vec3(.78, .34, .11), vec3(1., .52, .20), exp(-t * 3.)) * (2.2 * exp(-t * 5.) + .62 * exp(-t * 1.5) * (.62 + .38 * rib) + .05) * uMouth.w; c *= .80 + .20 * rib; } c += vec3(.20, .48, .72) * smoothstep(.972, 1., t) * .6; gl_FragColor = vec4(c, 1.); }` })); bell.frustumCulled = false;
  const group = new THREE.Group(); const lean = new THREE.Group(); lean.rotation.z = -0.86; lean.position.set(0.1, 0.62, 0); lean.add(bell); group.add(lean); const h = new Heap(); h.add(new THREE.CylinderGeometry(0.34, 0.40, 0.14, 24), 0x2a4458, put(0, 0.07, 0)); for (let k = 0; k < 3; k++) { const a = k / 3 * 6.283 + 0.4; h.add(rod([Math.cos(a) * 0.30, 0.12, Math.sin(a) * 0.30], [0.08, 0.60, 0], 0.03, 0.022, 6), 0x46708c, put(0, 0, 0)); } h.add(new THREE.SphereGeometry(0.11, 16, 10), 0x46708c, put(0.1, 0.62, 0)); group.add(h.mesh());
  const core = glow(1.7, 0xffb066, 0.9); core.position.set(0, 0.5, 0); lean.add(core); return { group, lean, L, core };
}
