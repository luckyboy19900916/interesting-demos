// Six lotuses, six notes. Asleep until a ripple reaches them.
import * as THREE from 'three';
import { R, rnd, U, AIR, MOON, lit, glow } from './paint.js';
import { shore } from './garden.js';

export const COUNT = 6;
const uAt = { value: Array.from({ length: COUNT }, () => new THREE.Vector4(0, -9, 0, 0.4)) }; // x, y, z, size
const uHow = { value: Array.from({ length: COUNT }, () => new THREE.Vector4()) }; // how open, how bright, how tilted, unused
export const uFlower = { value: Array.from({ length: COUNT }, () => new THREE.Vector4()) }; // x, z, how bright: for the water

function petals() {
  const pos = []; const idx = []; const A = 6; const B = 10;
  for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { pos.push(i / A * 2 - 1, j / B, 0); if (i && j) { const k = j * (A + 1) + i; idx.push(k - A - 2, k - A - 1, k - 1, k - 1, k - A - 1, k); } }
  const each = []; for (let k = 0; k < COUNT; k++) [8, 8, 7, 5].forEach((n, ring) => { for (let i = 0; i < n; i++) each.push(k, ring / 3, (i + (ring % 2) * 0.5) / n * 6.2832 + R(-0.07, 0.07) + k, rnd()); });
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(each), 4)); g.instanceCount = each.length / 4;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { ...U, uAt, uHow },
    vertexShader: `attribute vec4 iP; uniform vec4 uAt[${COUNT}], uHow[${COUNT}]; uniform float uTime; varying vec3 vP, vN; varying vec4 vS;
      void main() {
        int k = int(iP.x + .5); vec4 at = uAt[k], how = uHow[k]; float ring = iP.y, s = position.y, w = position.x;
        float open = clamp(how.x * 1.5 - ring * .5, 0., 1.15); float len = mix(1., .74, ring) * (.93 + .14 * iP.w);
        // each petal is an arc that starts at the heart: folded it leans out and back in, open it lies down and lifts its tip
        float lean = mix(.86 - .40 * ring, mix(1.50, .46, ring) + .12 * (iP.w - .5), open), bend = mix(-1.50 + .70 * ring, mix(-.66, -.52, ring), open), th = lean + bend * s;
        float r = .05 + len * (cos(lean) - cos(th)) / bend, y = len * (sin(th) - sin(lean)) / bend;
        float W = len * (.335 * pow(max(0., sin(3.1416 * pow(s, .88))), .72) + .07 * (1. - s)), cup = mix(.75, .50, open);
        r -= cup * W * w * w * cos(th); y += cup * W * w * w * sin(th); float t = W * w;
        float c = cos(iP.z), n = sin(iP.z); vec3 p = vec3(r * c - t * n, y, r * n + t * c);
        float nr = cos(th), nt = 2. * cup * w; vec3 N = normalize(vec3(nr * c - nt * n, -sin(th), nr * n + nt * c));
        p.xz += p.y * how.z * vec2(1., .4); p.y += .03 - p.x * how.z * .5;
        vP = at.xyz + at.w * p; vN = N; vS = vec4(s, w, how.y, clamp(how.x, 0., 1.)); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
      }`,
    fragmentShader: `varying vec3 vP, vN; varying vec4 vS; ${AIR}
      void main() {
        float s = vS.x, w = vS.y, light = vS.z, open = vS.w; vec3 N = normalize(vN); float inside = step(dot(N, cameraPosition - vP), 0.); if (inside > .5) N = -N;
        vec3 base = mix(vec3(1., .95, .90), vec3(.99, .62, .73), smoothstep(.10, 1.05, s + .12 * abs(w))); base = mix(base, vec3(.95, .44, .60), (1. - inside) * .35 * smoothstep(.3, 1., s)); base *= .93 + .07 * sin(w * 24.) * (1. - s * .6);
        base = mix(mix(base, vec3(.78, .42, .62), .35), base, open); base = mix(base, vec3(.62, .72, .50), (1. - smoothstep(0., .30, s)) * (1. - inside) * .5);
        vec3 c = night(base, N, vP, .5, .6) * 1.18 + base * vec3(.15, .13, .19);
        // the light at its heart, through the petals
        vec3 warm = mix(vec3(1., .84, .56), vec3(1., .52, .50), smoothstep(0., .9, s)); c += base * warm * light * (inside > .5 ? .16 + 1.05 * exp(-s * 2.1) : .20 + .55 * exp(-s * 2.4)); c += vec3(1., .72, .42) * (1. - open) * .26 * exp(-s * 1.6);
        gl_FragColor = vec4(c, 1.);
      }` }));
  m.frustumCulled = false; return m;
}

function pads(count) {
  const pos = []; const nor = []; const uv = []; const idx = []; const N = 36; const M = 4;
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const a = 0.16 + i / N * (6.2832 - 0.32); const q = j / M; const r = q * (1 + 0.03 * Math.sin(a * 7)); const x = Math.cos(a) * r; const z = Math.sin(a) * r; pos.push(x, 0.05 * q ** 5 + 0.015 * Math.sin(a * 5) * q, z); nor.push(x * -0.10 * q, 1, z * -0.10 * q); uv.push(x, z); if (i && j) { const k = j * (N + 1) + i; idx.push(k - N - 2, k - N - 1, k - 1, k - 1, k - N - 1, k); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.InstancedMesh(g, lit({ vc: false, wrap: 0.3, side: THREE.DoubleSide, uniforms: { uFlower }, head: `uniform vec4 uFlower[${COUNT}];`,
    frag: `float rr = length(vUv), an = atan(vUv.y, vUv.x); float vein = smoothstep(.07, .0, abs(fract(an * 2.2282) - .5) * rr) * smoothstep(1., .3, rr); N = vec3(N.x, abs(N.y), N.z); base *= mix(vec3(.085, .20, .18), vec3(.13, .30, .23), rr) * (.86 + .28 * vn(vP.xz * 9.)) + vein * vec3(.05, .09, .05); base = mix(base, vec3(.34, .24, .25), smoothstep(.90, 1., rr) * .55);
      for (int i = 0; i < ${COUNT}; i++) { vec2 d = uFlower[i].xy - vP.xz; extra += (base * 2.2 + .04) * vec3(1., .60, .42) * uFlower[i].z * exp(-dot(d, d) * 3.2); }` }), count);
  m.frustumCulled = false; return m;
}

/** Lights that leave the flowers and go up to the moon. */
function motes(count = 40) {
  const p = new Float32Array(count * 3); const k = new Float32Array(count); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('iK', new THREE.BufferAttribute(k, 1)); const px = { value: 1 };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uPx: px }, vertexShader: 'attribute float iK; uniform float uPx; varying float vK; void main() { vK = iK; vec4 v = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; gl_PointSize = iK > .001 ? max(uPx * .34 / -v.z, uPx * .012) : 0.; }', fragmentShader: 'varying float vK; void main() { float d = length(gl_PointCoord - .5) * 2.; float a = exp(-d * d * 20.) + exp(-d * 4.) * .4; gl_FragColor = vec4(vec3(1., .80, .52) * a * vK * smoothstep(1., .7, d), 1.); }' }));
  m.frustumCulled = false; m.renderOrder = 22; const list = []; const goal = new THREE.Vector3();
  return { mesh: m, px, send(x, y, z) { if (list.length < count) list.push({ x, y, z, t: 0, a: R(0, 6.28), life: R(2.8, 3.6) }); },
    step(dt, camera) {
      let landed = 0; for (let i = list.length - 1; i >= 0; i--) if ((list[i].t += dt) > list[i].life) { list.splice(i, 1); landed++; }
      goal.copy(MOON).multiplyScalar(60).add(camera.position);
      for (let i = 0; i < count; i++) { const s = list[i]; if (!s) { k[i] = 0; continue; } const u = s.t / s.life; const e = u ** 3.4; const w = 0.22 * Math.sin(u * 3.14) * (1 + e * 6); p[i * 3] = s.x + (goal.x - s.x) * e + Math.sin(s.a + u * 7) * w; p[i * 3 + 1] = s.y + u * 0.9 + (goal.y - s.y - 0.9) * e; p[i * 3 + 2] = s.z + (goal.z - s.z) * e + Math.cos(s.a + u * 7) * w * 0.5; k[i] = Math.min(1, u * 9) * Math.min(1, (1 - u) * 7); }
      g.attributes.position.needsUpdate = g.attributes.iK.needsUpdate = true; return landed;
    } };
}

export function lotuses() {
  const above = new THREE.Group(); const below = new THREE.Group(); above.add(petals()); const fly = motes(); above.add(fly.mesh);
  const list = Array.from({ length: COUNT }, () => { const g = glow(1.1, 0xffc27a, 0); above.add(g); return { x: 0, z: 0, size: 0.4, open: 0, v: 0, want: 0, light: 0, dip: 0, dv: 0, shiver: 0, glow: g }; });
  const beds = []; for (let k = 0; k < COUNT; k++) { const a = R(0, 6.28); for (let i = 0; i < 4; i++) beds.push({ k, a: a + i * 1.55 + R(-0.3, 0.3), d: R(0.75, 1.25), r: R(0.52, 0.88), y: R(0.008, 0.016) }); }
  const strays = []; for (let i = 0; i < 12; i++) strays.push({ x: (i < 6 ? -1 : 1) * R(1.4, 5.5), d: R(0.5, 1.3), r: R(0.16, 0.30) });
  const leaf = pads(beds.length + strays.length); below.add(leaf); const o = new THREE.Object3D();
  return { above, below, list, px: fly.px,
    /** Where they float: [x, z, size] for each. */
    place(spots) {
      spots.forEach(([x, z, size], k) => Object.assign(list[k], { x, z, size })); let n = 0; const c = new THREE.Color();
      const put = (x, y, z, r) => { o.position.set(x, y, z); o.rotation.set(0, n * 2.4, 0); o.scale.set(r, r, r); o.updateMatrix(); leaf.setMatrixAt(n, o.matrix); leaf.setColorAt(n, c.setScalar(0.8 + (n * 0.618 % 1) * 0.45)); n++; };
      for (const b of beds) { const f = list[b.k]; put(f.x + Math.cos(b.a) * b.d * f.size, b.y, f.z + Math.sin(b.a) * b.d * f.size, b.r * f.size); } for (const s of strays) put(s.x, 0.01, shore(s.x) + s.d, s.r); leaf.instanceMatrix.needsUpdate = leaf.instanceColor.needsUpdate = true;
    },
    wake(k) { list[k].want = 1; }, sleep() { for (const f of list) f.want = 0; },
    sing(k, toMoon) { const f = list[k]; f.light = 1.8; f.dv -= 0.5; if (toMoon) fly.send(f.x, 0.3 * f.size + 0.1, f.z); },
    shake(k, by = 1) { list[k].shiver = Math.max(list[k].shiver, by); },
    step(dt, camera) {
      const t = U.uTime.value;
      list.forEach((f, k) => {
        f.v += ((f.want - f.open) * 8 - f.v * 4.2) * dt; f.open += f.v * dt; f.light += ((f.open > 0.4 ? 0.58 + 0.07 * Math.sin(t * 1.3 + k * 2) : 0) - f.light) * Math.min(1, dt * 1.5); f.dv += (-f.dip * 50 - f.dv * 3) * dt; f.dip += f.dv * dt; f.shiver = Math.max(0, f.shiver - dt * 0.9);
        const y = f.dip * 0.4 + Math.sin(t * 0.8 + k) * 0.008; const tilt = Math.sin(t * 0.7 + k * 1.7) * 0.04 + Math.sin(t * 15) * f.shiver * 0.13; uAt.value[k].set(f.x, y, f.z, f.size); uHow.value[k].set(Math.max(0, f.open), f.light, tilt, 0); uFlower.value[k].set(f.x, f.z, f.light, 0);
        f.glow.position.set(f.x, y + f.size * 0.32, f.z); f.glow.material.uniforms.uK.value = f.light * 0.62; f.glow.material.uniforms.uS.value = f.size * (2.4 + f.light * 1.2); f.glow.visible = f.light > 0.02;
      });
      return fly.step(dt, camera);
    } };
}
