// The pond: a mirror that remembers where it was touched, and the fish under it.
import * as THREE from 'three';
import { R, rnd, pick, U, AIR, glow } from './paint.js';
import { shore, leaves } from './garden.js';
import { uFlower, COUNT } from './lotus.js';

export const RINGS = 14;
export const rings = Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, -99, 0)); let n = 0;
export function ring(x, z, k = 1) { rings[n++ % RINGS].set(x, z, U.uTime.value, k); }
export const inPond = (x, z) => z > shore(x) + 0.15;

export function water(mirror, view) {
  return new THREE.Mesh(new THREE.PlaneGeometry(60, 26).rotateX(-Math.PI / 2).translate(0, 0, 4), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { ...U, uMirror: { value: mirror }, uView: { value: view }, uRing: { value: rings }, uFlower },
    vertexShader: 'varying vec3 vP; uniform mat4 uView; varying vec4 vM; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vM = uView * w; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP; varying vec4 vM; uniform sampler2D uMirror; uniform vec4 uRing[${RINGS}], uFlower[${COUNT}]; ${AIR}
      void main() {
        vec2 p = vP.xz; vec3 V = normalize(cameraPosition - vP); float dist = distance(cameraPosition, vP); vec2 g = vec2(0.); float gold = 0., crest = 0.;
        // the pond breathing: long slow swells, and a shiver here and there
        g += vec2(sin(p.x * .9 + p.y * 1.7 + uTime * .5), cos(p.y * 1.4 - p.x * .6 + uTime * .42)) * .006;
        float shiver = smoothstep(.45, .8, vn(p * .35 + uTime * .05)); g += (vec2(vn(p * vec2(3., 7.) + uTime * .45), vn(p * vec2(3.4, 7.6) - uTime * .4 + 9.)) - .5) * (.010 + .040 * shiver);
        for (int i = 0; i < ${RINGS}; i++) { vec4 r = uRing[i]; float age = uTime - r.z; if (age > 9. || age < 0.) continue; vec2 d = p - r.xy; float l = length(d) + 1e-3; vec2 u = d / l;
          float fade = r.w * exp(-age * .42) * smoothstep(9., 6., age);
          float x = l - age * 1.05; float w1 = exp(-x * x * 10. / (1. + age * .35)); float s = cos(x * 10.5 / (1. + age * .12)) * w1 * .34;
          float y = l - age * .62; s += cos(y * 17.) * exp(-y * y * 11.) * .20 * smoothstep(0., .5, age);
          float z = l - age * .33; s += cos(z * 24.) * exp(-z * z * 14.) * .12 * smoothstep(.3, .9, age) * smoothstep(5., 2., age);
          g += u * s * fade; crest += max(0., s - .03) * fade;
          gold += r.w * exp(-l * l * (2.2 + 5. * exp(-age * 2.))) * exp(-age * .75) * smoothstep(0., .12, age);
        }
        vec3 N = normalize(vec3(-g.x, 1., -g.y)); float c = max(.02, dot(N, V)); float F = .05 + .95 * pow(1. - c, 2.9);
        vec2 uv = vM.xy / vM.w; vec2 off = vec2(g.x * .5, g.y * .8) * (.12 + .9 / dist); float stretch = .0035 + .010 * smoothstep(20., 4., dist);
        vec3 refl = vec3(0.); for (int k = 0; k < 5; k++) { float t = (float(k) - 2.) * .5; refl += texture2D(uMirror, uv + off + vec2(0., t * stretch)).rgb * (k == 2 ? .34 : k == 1 || k == 3 ? .22 : .11); }
        vec3 deep = mix(vec3(.008, .034, .058), vec3(.012, .062, .085), smoothstep(14., 3., dist));
        // light in the water: what was dropped there, and the crests that pass
        vec3 lightIn = vec3(1.0, .70, .32) * gold * .85 + vec3(.60, .72, 1.0) * crest * crest * 1.5 + vec3(1., .62, .26) * crest * gold * 1.4;
        for (int i = 0; i < 3; i++) lightIn += vec3(1., .55, .22) * crest * .5 / (1. + dot(uLamp[i].xz - p, uLamp[i].xz - p) * .35);
        for (int i = 0; i < ${COUNT}; i++) { vec2 d = uFlower[i].xy - p; float q = dot(d, d); lightIn += vec3(1., .56, .42) * uFlower[i].z * (.20 * exp(-q * 1.8) + .16 * exp(-q * 9.)); }
        float murk = .62; float alpha = F + (1. - F) * murk; vec3 col = refl * F * 1.04 + deep * (1. - F) * murk + lightIn;
        gl_FragColor = vec4(col, clamp(alpha, 0., 1.));
      }`,
  }));
}

// ---- koi ------------------------------------------------------------------------------------------------------------------
function koiShape() {
  const pos = []; const uv = []; const idx = []; const S = 18; const V = 10; const wide = (t) => 0.135 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62) * 0.97 + 0.04), 0.8) * (1 - 0.35 * t) + 0.012;
  for (let i = 0; i <= S; i++) { const t = i / S; const r = wide(t); for (let k = 0; k <= V; k++) { const a = k / V * 6.2832; pos.push(0.5 - t * 0.86, Math.sin(a) * r * 0.85, Math.cos(a) * r); uv.push(t, 0.5 + 0.5 * Math.sin(a)); if (i && k) { const b = i * (V + 1) + k; idx.push(b - V - 2, b - 1, b - V - 1, b - V - 1, b - 1, b); } } }
  const fin = (pts) => { const b = pos.length / 3; for (const [x, y, z] of pts) { pos.push(x, y, z); uv.push(1.2, 0.8); } for (let i = 1; i < pts.length - 1; i++) idx.push(b, b + i, b + i + 1); };
  fin([[-0.33, 0, 0], [-0.46, 0.02, 0.10], [-0.62, 0.0, 0.19], [-0.53, 0, 0.03], [-0.50, 0, 0], [-0.53, 0, -0.03], [-0.62, 0, -0.19], [-0.46, 0.02, -0.10]]); // tail, spread flat so that it is seen from above
  for (const s of [-1, 1]) fin([[0.24, -0.02, s * 0.10], [0.20, -0.02, s * 0.27], [0.10, -0.02, s * 0.29], [0.12, -0.02, s * 0.12]]); fin([[0.14, 0.10, 0], [0.04, 0.17, 0], [-0.16, 0.10, 0], [-0.14, 0.07, 0]]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function shoal(count) {
  const geo = koiShape(); const kinds = [[0xfff4e6, 0xe8502c], [0xfff4e6, 0xe0382a], [0xffb03a, 0xffd27a], [0xf4f0ea, 0xd85a34], [0xff7a34, 0xfff0dc], [0xfff6ea, 0xf07038], [0xe9e2d4, 0xc83a30], [0xffc65a, 0xf7f0e0]];
  const col = new Float32Array(count * 3); const col2 = new Float32Array(count * 4); const c = new THREE.Color(); const fish = [];
  for (let i = 0; i < count; i++) { const k = kinds[i % kinds.length]; c.set(k[0]); col.set([c.r, c.g, c.b], i * 3); c.set(k[1]); col2.set([c.r, c.g, c.b, rnd() * 20], i * 4); fish.push({ x: R(-1.6, 1.6), z: R(-0.5, 4), a: R(0, 6.28), v: 0.3, y: R(-0.34, -0.16), s: R(0.72, 1.05), ph: R(0, 9), want: null, till: 0, turn: R(-0.4, 0.4) }); }
  geo.setAttribute('iA', new THREE.InstancedBufferAttribute(col, 3)); geo.setAttribute('iB', new THREE.InstancedBufferAttribute(col2, 4)); const swim = new THREE.InstancedBufferAttribute(new Float32Array(count * 2), 2); geo.setAttribute('iSwim', swim);
  const m = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, uRing: { value: rings } }, vertexShader: 'attribute vec3 iA; attribute vec4 iB; attribute vec2 iSwim; varying vec3 vA, vP, vN, vL; varying vec4 vB; varying vec2 vUv; void main() { vA = iA; vB = iB; vUv = uv; vec3 p = position; float t = clamp(.5 - p.x, 0., 1.1); p.z += sin(t * 4.2 - iSwim.x) * (.015 + .11 * t * t) * iSwim.y; if (uv.x > 1.1) p.z += sin(t * 4.2 - iSwim.x - .5) * .02; vL = position; vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.); vP = w.xyz; vN = normalize(mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vA, vP, vN, vL; varying vec4 vB; varying vec2 vUv; uniform vec4 uRing[${RINGS}]; ${AIR} void main() { vec2 q = vec2(vL.x * 4.2, vL.z * 5.) + vB.w; float m = smoothstep(.50, .56, vn(q) * .7 + vn(q * 2.3) * .3); vec3 c = mix(vA, vB.rgb, m); if (vUv.x > 1.1) c = mix(c, vec3(1., .97, .92), .55) * .85; vec3 n = normalize(vN); float l = .42 + .58 * max(0., n.y) + .25 * max(0., dot(n, uMoon)); c *= l * vec3(1.0, 1.08, 1.22);
        float g = 0.; for (int i = 0; i < ${RINGS}; i++) { float age = uTime - uRing[i].z; if (age > 6.) continue; g += uRing[i].w * exp(-distance(uRing[i].xy, vP.xz) * 1.5) * exp(-age * .6); } c += c * vec3(1., .66, .30) * g * 1.5; gl_FragColor = vec4(mix(c, vec3(.015, .06, .08), smoothstep(.1, 1.1, -vP.y)), 1.); }` }), count);
  m.frustumCulled = false; const o = new THREE.Object3D();
  return { mesh: m, fish,
    /** Light has fallen at x, z: those who can see it come. */
    call(x, z) { for (const f of fish) if (Math.hypot(f.x - x, f.z - z) < 4.5 && rnd() < 0.8) { f.want = [x + R(-0.5, 0.5), z + R(-0.4, 0.4)]; f.till = U.uTime.value + R(2.5, 5); } },
    step(dt) {
      const t = U.uTime.value;
      fish.forEach((f, i) => {
        let aim = f.a + f.turn * dt * 2; let v = 0.32;
        if (f.want && t < f.till) { const dx = f.want[0] - f.x; const dz = f.want[1] - f.z; const d = Math.hypot(dx, dz); aim = Math.atan2(-dz, dx); v = d > 0.6 ? 1.15 : 0.35; if (d < 0.35) { f.want = null; f.turn = R(-1, 1); } } else if (rnd() < dt * 0.3) f.turn = R(-0.5, 0.5);
        const tall = innerHeight > innerWidth; const mx = tall ? 1.5 : 4.2; if (Math.abs(f.x) > mx || f.z > (tall ? 4.4 : 4) || f.z < -1.5) aim = Math.atan2(-(1.2 - f.z), -f.x * 0.6);
        let da = (aim - f.a) % 6.2832; if (da > 3.1416) da -= 6.2832; if (da < -3.1416) da += 6.2832; f.a += Math.max(-2.2 * dt, Math.min(2.2 * dt, da)); f.v += (v - f.v) * Math.min(1, dt * 2.5); f.x += Math.cos(f.a) * f.v * dt; f.z -= Math.sin(f.a) * f.v * dt; f.ph += dt * (2.2 + f.v * 7);
        o.position.set(f.x, f.y + Math.sin(t * 0.6 + i) * 0.03, f.z); o.rotation.set(0, f.a, 0); o.scale.setScalar(f.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); swim.setXY(i, f.ph, 0.6 + f.v * 0.6);
      });
      m.instanceMatrix.needsUpdate = swim.needsUpdate = true;
    } };
}

// ---- leaves on the water ------------------------------------------------------------------------------------------------------
export function floating(count) {
  const at = []; for (let i = 0; i < count; i++) { let x; let z; do { x = R(-6, 6); z = R(-5.5, 6); } while (!inPond(x, z - 0.3)); if (rnd() < 0.45) { x = R(-3, 3); z = shore(x) + R(0.3, 1.6); } at.push([[x, 0.012, z], R(0.07, 0.13), pick([0xf0703a, 0xe04a38, 0xf09a44, 0xd43c44]), 0.06]); }
  return leaves(at, { dark: 0.95 });
}
// ---- fireflies ------------------------------------------------------------------------------------------------------------------
export function fireflies(count) {
  const p = new Float32Array(count * 4); for (let i = 0; i < count; i++) p.set([R(-6, 6), R(0.25, 1.7), R(-6.5, 2.5), rnd() * 100], i * 4); for (let i = 0; i < count; i += 2) p[i * 4] *= 0.4;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3)); g.setAttribute('iP', new THREE.BufferAttribute(p, 4)); const flash = { value: 0 }; const px = { value: 1 };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uFlash: flash, uPx: px }, vertexShader: 'attribute vec4 iP; uniform float uTime, uFlash, uPx; varying float vK; void main() { float s = iP.w; vec3 p = iP.xyz + vec3(sin(uTime * .31 + s) * .9 + sin(uTime * .83 + s * 2.) * .3, sin(uTime * .47 + s * 3.) * .28, cos(uTime * .37 + s * 1.7) * .8); vK = pow(max(0., sin(uTime * (.7 + fract(s) * .5) + s * 5.)), 3.) * .9 + uFlash * step(.35, fract(s * 7.)); vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = uPx * .30 / -v.z; }', fragmentShader: 'varying float vK; void main() { float d = length(gl_PointCoord - .5) * 2.; float a = exp(-d * d * 22.) * 1.2 + exp(-d * 4.5) * .35; gl_FragColor = vec4(vec3(.85, 1., .48) * a * vK * smoothstep(1., .7, d), 1.); }' }));
  m.frustumCulled = false; m.renderOrder = 21; return { mesh: m, flash, px };
}
/** A drop of light on its way down, then a soft star on the water. */
export function drops(scene, count = 8) {
  const list = Array.from({ length: count }, () => { const a = glow(0.75, 0xffc680, 0); const b = glow(0.2, 0xfff4dc, 0); scene.add(a, b); return { a, b, t: 9, x: 0, z: 0, hit: null, done: true }; }); let k = 0;
  return { fall(x, z, hit) { const d = list[k++ % count]; if (!d.done) d.hit?.(); Object.assign(d, { t: 0, x, z, hit, done: false }); },
    step(dt) { for (const d of list) { d.t += dt; const u = Math.min(1, d.t / 0.34); if (u >= 1 && !d.done) { d.done = true; d.hit?.(); } const y = u < 1 ? 1.5 * (1 - u * u) : 0.12 + 0.05 * Math.sin(d.t * 3); const k2 = u < 1 ? Math.min(1, d.t * 8) : Math.max(0, 1 - (d.t - 0.34) / 2.6); d.a.position.set(d.x, y, d.z); d.b.position.copy(d.a.position); d.a.material.uniforms.uK.value = k2 * 0.9; d.b.material.uniforms.uK.value = k2 * 1.4; d.a.visible = d.b.visible = k2 > 0.01; } } };
}
