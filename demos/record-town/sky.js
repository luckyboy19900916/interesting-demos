// What is round the record: the dark, the ribbon of sound, and now and then a falling star.
import * as THREE from 'three';
import { U, AIR, R, rnd } from './paint.js';

export function dark() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { ...U, uShape: { value: new THREE.Vector2(1, 1) }, uHeart: { value: new THREE.Vector2(0.02, 0.10) } }, vertexShader: 'varying vec2 vU; void main() { vU = position.xy; gl_Position = vec4(position.xy, .9999, 1.); }',
    fragmentShader: `varying vec2 vU; uniform vec2 uShape, uHeart; ${AIR} void main() { vec2 p = (vU - uHeart) * uShape; float d = length(p * vec2(.85, 1.)); vec3 c = mix(vec3(.018, .100, .170), vec3(.004, .014, .036), smoothstep(0., 1.05, d + .10 * (fbm(p * 2.2) - .5))); c = mix(c, vec3(.002, .005, .014), smoothstep(.9, 1.9, d));
      vec2 q = vU * uShape * 34.; vec2 i = floor(q); float r = h2(i); vec2 o = fract(q) - .5 - (vec2(h2(i + 7.), h2(i + 3.)) - .5) * .8; c += vec3(.55, .75, 1.) * step(.94, r) * smoothstep(.07 * (.5 + (r - .94) * 14.), 0., length(o)) * (.25 + .25 * sin(uTime * (.6 + r * 2.) + r * 70.)) * smoothstep(-.1, .5, vU.y); gl_FragColor = vec4(c, 1.); }` }));
  m.frustumCulled = false; m.renderOrder = -10; return m;
}

/** Sound, seen: sheets that leave the horn narrow, open, arch over and come to a point. */
export function ribbon() {
  const A = 96; const B = 28; const pos = []; const idx = []; for (let j = 0; j <= A; j++) for (let i = 0; i <= B; i++) { pos.push(j / A, i / B * 3.2 - 1.6, 0); if (i && j) { const k = j * (B + 1) + i; idx.push(k - B - 2, k - B - 1, k - 1, k - 1, k - B - 1, k); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const group = new THREE.Group(); const own = { uFrom: { value: new THREE.Vector3() }, uWay: { value: new THREE.Vector3(1, 0, 0) }, uReach: { value: new THREE.Vector4(7.2, 3.6, 1, 0) }, uOut: { value: 1 }, uRight: { value: new THREE.Vector3(1, 0, 0) } };
  for (const [phase, size, strength] of [[0, 1, 1], [1.7, 0.86, 0.30], [3.6, 1.16, 0.16]]) {
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...U, ...own, uPhase: { value: phase }, uSize: { value: size }, uK: { value: strength } },
      vertexShader: `uniform float uTime, uPhase, uSize, uOut; uniform vec3 uFrom, uWay, uRight; uniform vec4 uReach; varying vec2 vU; vec3 spine(float s, float t, vec3 side) { float x = s * uReach.x * (1. - .14 * s) - uReach.w * pow(s, 2.4); float y = uReach.y * (mix(1.08 * sin(s * 2.25), sin(s * 1.7) * 1.02, step(.01, uReach.w)) + .07 * sin(s * 6. - t * 1.6) * s); return uFrom + uWay * x + vec3(0., 1., 0.) * y + side * (.55 * sin(s * 2.6 - t) * s + .25 * sin(uPhase * 3.) * s); }
      void main() { float s = position.x, v = position.y; float t = uTime * .55 + uPhase; vec3 side = normalize(cross(uWay, vec3(0., 1., 0.)));
        vec3 c = spine(s, t, side), on = normalize(spine(s + .02, t, side) - spine(s - .02, t, side)); vec3 rise = normalize(cross(side, on)); if (uReach.w > .01) { rise = normalize(uRight - on * dot(uRight, on)); side = normalize(cross(on, rise)); } 
        float open = uSize * 1.30 * uReach.z * pow(s, .85) * pow(max(0., 1. - s), .85) * 2.25 * (1. + .12 * sin(s * 7. - t * 1.3)); float tw = .5 * sin(s * 3.2 - t * .8) + .2; vec3 across = rise * cos(tw) + side * sin(tw); c -= on * .45 * (1. - v) * s * (1. - s); vU = vec2(s, v); gl_Position = projectionMatrix * viewMatrix * vec4(c + across * v * open, 1.); }`,
      fragmentShader: `varying vec2 vU; uniform float uK, uTime, uPhase; float h1(float x) { return fract(sin(x * 91.7) * 4375.5); } float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h1(i), h1(i + 1.), f); }
        void main() { float u = vU.x, v = vU.y; float in_ = smoothstep(1.04, .98, abs(v)); float top = exp(-abs(v - 1.) * (v > 1. ? 5.5 : 8.)), low = exp(-abs(v + 1.) * (v < -1. ? 9. : 10.)); float hot = exp(-pow((v - 1.) * 9., 2.)), warm = exp(-pow((v + 1.) * 12., 2.)); float m = clamp(v * .5 + .5, 0., 1.);
          vec3 c = vec3(.02, .36, .72) * top * .62 + vec3(.40, .09, .66) * low * .62 + vec3(.55, .90, 1.) * hot * (.16 + .80 * exp(-pow((u - .60) * 3.4, 2.))) + vec3(.85, .50, 1.) * warm * (.12 + .50 * exp(-pow((u - .70) * 4., 2.))); float silk = .55 + .6 * n1(v * 7. + u * 4. + uPhase * 5. - uTime * .2); c += mix(vec3(.34, .11, .58), vec3(.03, .30, .58), m) * in_ * .46 * silk * (.55 + .45 * smoothstep(0., .4, u)); c += vec3(.9, .85, 1.) * exp(-u * 12.) * in_ * .45;
          gl_FragColor = vec4(c * uK * smoothstep(0., .03, u) * smoothstep(1., .62, u) * (1. - smoothstep(1.2, 1.6, abs(v))), 1.); }` })); m.frustumCulled = false; m.renderOrder = 15; group.add(m);
  }
  return { group, ...own };
}

export function meteors(count = 4) {
  const group = new THREE.Group(); const list = Array.from({ length: count }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(-0.5, 0, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 }, uC: { value: new THREE.Color([0x9fc8ff, 0xd0a8ff, 0xffb080, 0x9fc8ff][i % 4]) } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vU; uniform float uK; uniform vec3 uC; void main() { float y = abs(vU.y - .5) * 2.; gl_FragColor = vec4(uC * uK * pow(vU.x, 2.5) * exp(-y * y * 6.) * 1.2, 1.); }' })); m.visible = false; group.add(m); return { m, wait: R(0, 3) + i * 0.8, t: 9 }; });
  return { group, step(dt, tall) { for (const s of list) { s.t += dt; if (s.t > 1.4) { s.m.visible = false; if ((s.wait -= dt) < 0) { s.wait = 2 + Math.random() * 4; s.t = 0; const left = Math.random() < 0.5; s.x = (left ? -1 : 1) * (tall ? R(1, 4) : R(4, 9)); s.y = R(5.5, 9); s.dx = -2.6; s.dy = -1.5; } continue; } const u = s.t / 1.4; s.m.visible = true; s.m.position.set(s.x + s.dx * u, s.y + s.dy * u, -5); s.m.rotation.z = Math.atan2(s.dy, s.dx); s.m.scale.set(1.3 * Math.sin(u * 3.14) + 0.1, 0.035, 1); s.m.material.uniforms.uK.value = Math.sin(u * 3.14); } } };
}

/** Paper lanterns that go up when the town sings. */
export function lanterns(count = 14) {
  const p = new Float32Array(count * 3); const k = new Float32Array(count); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('iK', new THREE.BufferAttribute(k, 1)); const px = { value: 1 };
  const mesh = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: px }, vertexShader: 'attribute float iK; uniform float uPx; varying float vK; void main() { vK = iK; vec4 v = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; gl_PointSize = iK > .001 ? uPx * 1.1 / -v.z : 0.; }',
    fragmentShader: 'varying float vK; void main() { vec2 q = (gl_PointCoord - .5) * 2.; q.y = -q.y; float w = mix(.15, .22, smoothstep(-.25, .25, q.y)); vec2 b = abs(q) - vec2(w - .05, .20); float d = length(max(b, 0.)) - .05; float body = smoothstep(.03, -.03, d); vec3 c = mix(vec3(1., .62, .26), vec3(1., .36, .16), smoothstep(-.25, .3, q.y)) * body * (.75 + .9 * exp(-dot(q - vec2(0., -.16), q - vec2(0., -.16)) * 30.)); c += vec3(1., .45, .18) * exp(-dot(q, q) * 6.) * .28 * smoothstep(1., .6, length(q)); gl_FragColor = vec4(c * vK, 1.); }' }));
  mesh.frustumCulled = false; mesh.renderOrder = 16; const list = [];
  return { mesh, px, send(x, y, z) { if (list.length < count) list.push({ x, y, z, t: 0, a: R(0, 6.28), up: R(0.40, 0.66), dx: R(-0.26, 0.26), dz: R(-0.16, 0.06) }); },
    step(dt) { for (let i = list.length - 1; i >= 0; i--) if ((list[i].t += dt) > 13) list.splice(i, 1); for (let i = 0; i < count; i++) { const s = list[i]; if (!s) { k[i] = 0; continue; } p[i * 3] = s.x + Math.sin(s.a + s.t * 0.5) * 0.35 * Math.min(1, s.t) + s.t * s.dx; p[i * 3 + 1] = s.y + s.up * s.t * (1 - 0.012 * s.t); p[i * 3 + 2] = s.z + Math.cos(s.a + s.t * 0.4) * 0.3 * Math.min(1, s.t) + s.t * s.dz; k[i] = Math.min(1, s.t * 1.2) * Math.min(1, (13 - s.t) / 3); } g.attributes.position.needsUpdate = g.attributes.iK.needsUpdate = true; } };
}
