// The garden round the pond. Nothing here goes below the water: the pond is a mirror, and a mirror has no underneath.
import * as THREE from 'three';
import { R, rnd, pick, U, AIR, lit, Heap, at, leafTexture, glow, texture } from './paint.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Where the far bank meets the water, for each x. */
export const shore = (x) => -5.0 + 0.052 * x * x + 0.35 * Math.sin(x * 0.75 + 0.6) + 0.16 * Math.sin(x * 2.1);
export const bank = (x, d) => -0.05 + 0.34 * smooth(0, 0.8, d) + 0.75 * smooth(0.8, 6, d) + 0.5 * smooth(5, 14, d) + 0.10 * Math.sin(x * 0.9 + d) * smooth(0.5, 2, d);
const place = (x, d) => [x, bank(x, d), shore(x) - d];

export function sky() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(180, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); }',
    fragmentShader: `varying vec3 vD; ${AIR}
      uniform vec4 uMood; uniform vec2 uLook;
      void main() { vec3 d = normalize(vD); float y = d.y; vec3 c = mix(vec3(.275, .315, .500), vec3(.085, .115, .250), smoothstep(-.02, .34, y)); c = mix(c, vec3(.030, .042, .115), smoothstep(.28, .75, y));
        float a = acos(clamp(dot(d, uMoon), -1., 1.)); c += vec3(.42, .50, .78) * exp(-a * 5.2) * .62 + vec3(.80, .86, 1.0) * exp(-a * 22.) * .50;
        vec2 q = d.xz / (abs(y) + .12); float cl = fbm(q * vec2(.55, 1.5) + vec2(uTime * .012, 3.)); float bright = exp(-a * 3.4); float veil = smoothstep(.46, .80, cl) * smoothstep(.02, .14, y) * smoothstep(.75, .3, y); c = mix(c, mix(vec3(.13, .16, .29), vec3(.74, .79, .98), bright), veil * (.28 + .42 * bright));
        vec2 s = vec2(atan(d.x, -d.z), asin(y)) * 90.; vec2 i = floor(s); float r = h2(i); vec2 o = fract(s) - .5 - (vec2(h2(i + 7.), h2(i + 3.)) - .5) * .7; float tw = .6 + .4 * sin(uTime * (1. + r * 3.) + r * 40.); c += vec3(.85, .9, 1.) * step(.965, r) * smoothstep(.11 * (.4 + (r - .965) * 22.), 0., length(o)) * tw * (1. - veil) * smoothstep(.06, .2, y) * smoothstep(.05, .22, a);
        c += vec3(.80, .78, .70) * exp(-a * 9.) * uMood.w * .35;
        if (a < .2) {
          vec3 mx = normalize(cross(uMoon, vec3(0, 1, 0))); vec3 my = cross(mx, uMoon); vec2 q = vec2(dot(d, mx), dot(d, my)) / .046; float l = length(q), aw = uMood.x;
          float disc = smoothstep(1.015, .985, l); float sea = smoothstep(.42, .68, fbm(q * 1.25 + 8.)); vec3 m = mix(vec3(1., .985, .92), vec3(.84, .86, .90), sea * .55) * (1. - .12 * l * l); m += vec3(.05, .04, .01) * uMood.w;
          // a face, no more than is needed
          vec2 look = uLook * vec2(.07, .06) * smoothstep(.1, .5, aw); vec2 f = q - look; float side = sign(f.x); vec2 e = vec2(abs(f.x) - .33, f.y - .06); float soft = fwidth(q.y) * 1.2;
          float lidded = smoothstep(.045 + soft, .045 - soft, abs(e.y + .05 - e.x * e.x * 3.4)) * smoothstep(.17, .14, abs(e.x)); vec2 ey = e / vec2(.088, max(.02, .125 * aw)); float opened = smoothstep(1. + soft * 9., 1. - soft * 9., length(ey)); float eye = mix(lidded, opened, smoothstep(.14, .22, aw));
          float shine = smoothstep(.036 + soft, .036 - soft, length(vec2(f.x - side * .33 - .028, e.y - .048 * aw))) * step(.5, aw);
          float smile = smoothstep(.036 + soft, .036 - soft, abs(f.y + .27 - f.x * f.x * 2.6)) * smoothstep(.155, .125, abs(f.x)); float yawn = smoothstep(1. + soft * 8., 1. - soft * 8., length((f + vec2(0., .28)) / vec2(.105, max(.01, .15 * uMood.y)))); float mouth = mix(smile, yawn, smoothstep(.12, .25, uMood.y));
          vec2 ck = vec2(abs(f.x) - .55, f.y + .16) * vec2(1., 1.35); m = mix(m, vec3(1., .62, .55), .42 * exp(-dot(ck, ck) * 34.)); m = mix(m, vec3(.27, .27, .42), .88 * max(eye, mouth)); m = mix(m, vec3(1.), shine * eye);
          c = mix(c, m, disc * (1. - veil * .10));
          // the quilt: a bank of cloud drawn up under its chin
          if (uMood.z > .01) { vec2 z = q + vec2((uMood.z - 1.) * 3.2, (1. - uMood.z) * .5); float b = 9.; for (int i = 0; i < 8; i++) { float k = float(i); b = min(b, length((z - vec2(-1.75 + .5 * k, -.92 + .17 * sin(k * 2.3 + .6))) * vec2(1., 1.12)) - (.44 + .10 * sin(k * 3.7))); } b += (fbm(q * 2.6 + vec2(uTime * .06, 0.)) - .5) * .22;
            float a2 = smoothstep(.05, -.10, b) * smoothstep(-1.75, -1.05, z.y) * smoothstep(2.5, 1.5, abs(z.x)) * uMood.z; c = mix(c, mix(vec3(.46, .52, .76), vec3(.90, .93, 1.), smoothstep(-1.35, -.35, z.y + .35 * fbm(q * 2. + 4.) - b * .3)), a2); }
        }
        gl_FragColor = vec4(c, 1.); }` }));
  m.frustumCulled = false; m.renderOrder = -10; return m;
}
/** Hills, each rank paler than the one before it. */
export function hills() {
  const g = new THREE.Group();
  for (const [z, h, w, tone, k] of [[-62, 8.2, 0.060, 0x39456f, 3.1], [-46, 4.9, 0.085, 0x27315a, 8.4], [-33, 2.9, 0.12, 0x1a2342, 1.3]]) {
    const pos = []; const idx = []; const N = 160; for (let i = 0; i <= N; i++) { const x = (i / N - 0.5) * 150; const y = h * (0.62 + 0.30 * Math.sin(x * w + k) + 0.16 * Math.sin(x * w * 2.3 + k * 2) + 0.035 * Math.sin(x * w * 9 + k) + 0.03 * Math.sin(x * 2.6 + k) * Math.sin(x * 1.1)); pos.push(x, -0.5, z, x, Math.max(0.2, y), z); if (i) { const b = i * 2; idx.push(b - 2, b, b - 1, b - 1, b, b + 1); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
    g.add(new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uC: { value: new THREE.Color(tone) }, uH: { value: h } }, vertexShader: 'varying float vY; void main() { vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float vY; uniform vec3 uC; uniform float uH; void main() { gl_FragColor = vec4(mix(vec3(.250, .295, .480), uC, smoothstep(0.0, uH * 0.9, vY)), 1.0); }' })));
  }
  return g;
}
export function land() {
  const N = 150; const D = 46; const pos = []; const col = []; const idx = []; const c = new THREE.Color(); const e = new THREE.Color();
  for (let i = 0; i <= N; i++) for (let j = 0; j <= D; j++) { const x = (i / N - 0.5) * 60; const d = -0.1 + 20 * Math.pow(j / D, 1.8); pos.push(...place(x, d)); const n = Math.sin(x * 1.7 + d * 2) * Math.sin(x * 0.6 - d * 1.3); c.set(0x53543f).lerp(e.set(0x3f6138), smooth(0.2, 1.4, d + n * 0.3)).lerp(e.set(0x4d5c3c), 0.5 + 0.5 * n).multiplyScalar(R(0.8, 1.15)); col.push(c.r, c.g, c.b); if (i && j) { const b = i * (D + 1) + j; idx.push(b - D - 2, b - 1, b - D - 1, b - D - 1, b - 1, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, lit({ side: THREE.DoubleSide, wrap: 0.2, lamp: 1.5, frag: 'float big = fbm(vP.xz * .7); float gr = vn(vP.xz * 11.) * .5 + vn(vP.xz * 37.) * .5; base *= (.18 + .75 * gr) * (.35 + 1.0 * big); base = mix(base, base * vec3(1.25, .95, .6), smoothstep(.5, .7, big)); N = normalize(N + vec3(vn(vP.xz * 17.) - .5, 0., vn(vP.zx * 17.) - .5) * .9);' }));
}
function rock(h, x, y, z, s, moss = 0.6) {
  const geo = new THREE.SphereGeometry(1, 20, 14); const p = geo.attributes.position; const k = [R(0, 9), R(0, 9), R(0, 9)];
  for (let i = 0; i < p.count; i++) { const a = p.getX(i); const b = p.getY(i); const c = p.getZ(i); const n = Math.sin(a * 2.3 + k[0]) * Math.sin(b * 2.7 + k[1]) * Math.sin(c * 2.5 + k[2]); const f = 1 + 0.26 * n + 0.05 * Math.abs(Math.sin(a * 6 + k[1]) + Math.sin(c * 7 + k[2])); p.setXYZ(i, a * f, b * f, c * f); }
  geo.computeVertexNormals(); const green = new THREE.Color(0x587a35); const tmp = new THREE.Color();
  h.add(geo, pick([0x6e6a66, 0x7c7268, 0x66666c, 0x857867]), at(x, y, z, s, R(0, 6.3), R(-0.1, 0.1), R(-0.1, 0.1)), (v, n, c) => { const g = smooth(0.35, 0.8, n.y + 0.25 * Math.sin(v.x * 7) * Math.sin(v.z * 8)) * moss; tmp.copy(c).lerp(green, g).multiplyScalar(0.85 + 0.15 * Math.sin(v.x * 17 + v.y * 13)); if (v.y < -0.01) v.y = -0.01; return tmp; });
}
export function rocks() {
  const h = new Heap();
  for (let x = -15; x < 15;) { const s = R(0.28, 0.62); x += s * R(0.7, 1.15); const d = R(-0.18, 0.12); rock(h, x, R(0.0, 0.06), shore(x) - d, [s * R(1, 1.4), s * R(0.45, 0.75), s * R(0.7, 1)], R(0.1, 0.7)); }
  for (const [x, d, s] of [[-0.75, 1.7, 0.95], [0.95, 2.2, 0.75], [-4.0, 1.5, 0.9], [3.4, 1.2, 0.7], [6.4, 1.0, 1.1], [-6.8, 1.2, 1.0], [2.4, 3.6, 0.6]]) { const [a, b, c] = place(x, d); rock(h, a, b + s * 0.15, c, [s * 1.35, s * 0.72, s], 1); }
  for (const [x, z, s] of [[-2.75, -3.2, 0.5], [-2.2, -2.9, 0.28], [3.1, -3.4, 0.42]]) rock(h, x, 0.02, z, [s * 1.3, s * 0.6, s], 0.8); // out in the water
  // nothing below the surface: the mirror would show it
  for (let i = 1; i < h.pos.length; i += 3) if (h.pos[i] < -0.01) h.pos[i] = -0.01;
  return h.mesh(lit({ wrap: 0.05, lamp: 1.1, frag: 'vec2 rq = vP.xz * vec2(1.1, .9) + vP.y * vec2(1.7, -1.3); float gr = fbm(rq * 7.); float cr = abs(vn(rq * 3.1 + gr) - .5); base *= (.35 + 1.15 * gr) * (.55 + .45 * smoothstep(.0, .06, cr)); N = normalize(N + (vec3(vn(rq * 13.), vn(rq * 15. + 4.), vn(rq * 14. + 8.)) - .5) * .85); float damp = smoothstep(.16, .0, vP.y); base *= 1. - .45 * damp;' }));
}
/** A stone lantern: [x, how far inland, size, kind]. */
export function lanterns(list) {
  const g = new THREE.Group(); const h = new Heap(); const fire = new Heap(); const stone = 0x8b8680; const lathe = (pts, n = 6) => { const q = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), n).toNonIndexed(); q.computeVertexNormals(); return q; };
  const roof = lathe([[0.0, 0.34], [0.06, 0.31], [0.16, 0.20], [0.34, 0.08], [0.47, 0.06], [0.48, 0.02], [0.30, -0.02], [0.0, -0.02]]); const seat = lathe([[0, 0], [0.16, 0], [0.30, 0.09], [0.30, 0.14], [0, 0.14]]); const knob = lathe([[0, 0], [0.07, 0.02], [0.085, 0.08], [0.04, 0.16], [0, 0.2]], 8);
  list.forEach(([x, d, s, kind], i) => {
    const [px, py, pz] = place(x, d); const m = (y, sc = 1, ry = 0.3) => at(px, py + y * s, pz, s * sc, ry); let y = 0;
    if (kind === 'post') { h.add(new THREE.CylinderGeometry(0.22, 0.27, 0.12, 6), stone, m(0.06)); h.add(new THREE.CylinderGeometry(0.095, 0.12, 0.8, 10), stone, m(0.5)); h.add(new THREE.TorusGeometry(0.105, 0.025, 6, 12).rotateX(Math.PI / 2), stone, m(0.5)); y = 0.88; }
    else { for (let k = 0; k < 4; k++) { const a = k / 4 * 6.283 + 0.6; h.add(new THREE.CylinderGeometry(0.05, 0.075, 0.4, 7), stone, at(px + Math.cos(a) * 0.22 * s, py + 0.16 * s, pz + Math.sin(a) * 0.22 * s, s, 0, Math.sin(a) * 0.3, -Math.cos(a) * 0.3)); } y = 0.32; }
    h.add(seat, stone, m(y, kind === 'post' ? 0.9 : 1.15)); y += kind === 'post' ? 0.12 : 0.16;
    fire.add(new THREE.CylinderGeometry(0.155, 0.155, 0.27, 6, 1, true), 0xffffff, m(y + 0.135));
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + 0.3; h.add(new THREE.BoxGeometry(0.05, 0.27, 0.05), stone, at(px + Math.sin(a) * 0.168 * s, py + (y + 0.135) * s, pz + Math.cos(a) * 0.168 * s, s, a)); }
    y += 0.27; h.add(roof, stone, m(y + 0.02, kind === 'post' ? 0.95 : 1.35)); h.add(knob, stone, m(y + (kind === 'post' ? 0.32 : 0.45)));
    U.uLamp.value[i].set(px, py + (y - 0.12) * s, pz + 0.3 * s, 0.62 * s);
    const a = glow(2.5 * s, 0xffa452, 0.85); a.position.set(px, py + (y - 0.13) * s, pz + 0.22); g.add(a); const b = glow(0.75 * s, 0xffdca8, 0.9); b.position.copy(a.position); g.add(b);
  });
  g.add(h.mesh(lit({ wrap: 0.0, lamp: 0.26, frag: 'float gr = vn(vP.xy * 26. + vP.z * 19.); base *= .65 + .6 * gr; base = mix(base, vec3(.30, .40, .20), smoothstep(.3, .9, N.y) * smoothstep(.4, .7, vn(vP.xz * 8.)) * .7);' })));
  g.add(fire.mesh(new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vUv; uniform float uTime; void main() { float y = abs(vUv.y - .45) * 2.; float f = .94 + .06 * sin(uTime * 7. + sin(uTime * 3.1) * 2.); gl_FragColor = vec4(mix(vec3(1., .93, .72), vec3(1., .62, .24), smoothstep(.1, 1., y)) * f, 1.); }' })));
  return g;
}

// ---- maples --------------------------------------------------------------------------------------------------------------
const SWAY = 'float tp = instanceMatrix[3].x * 1.3 + instanceMatrix[3].z + instanceMatrix[3].y * 2.0; p.xz += 0.35 * sin(uTime * vec2(1.1, 0.9) + tp); p.y += 0.25 * sin(uTime * 1.7 + tp * 1.7);';
let leafMap = null;
export function leaves(list, { dark = 1 } = {}) { // [position, size, colour, flatness]
  leafMap ||= leafTexture();
  const geo = new THREE.PlaneGeometry(2, 2); const mat = lit({ vc: false, wrap: 0.85, side: THREE.DoubleSide, uniforms: { uLeaf: { value: leafMap } }, head: 'uniform sampler2D uLeaf;', vert: SWAY, frag: `if (texture2D(uLeaf, vUv).a < .45) discard; base *= ${dark.toFixed(2)};` });
  const m = new THREE.InstancedMesh(geo, mat, list.length); const o = new THREE.Object3D(); const c = new THREE.Color();
  list.forEach(([p, s, colour, flat], i) => { o.position.set(...p); o.rotation.set(-Math.PI / 2 + R(-1, 1) * flat, R(-1, 1) * flat, R(0, 6.28)); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(colour).multiplyScalar(R(0.72, 1.18))); });
  m.frustumCulled = false; return m;
}
const limb = (h, pts, r0, r1, colour) => { const c = new THREE.CatmullRomCurve3(pts); const t = new THREE.TubeGeometry(c, 14, 1, 7); const p = t.attributes.position; const q = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const k = Math.floor(i / 8) / 14; c.getPointAt(Math.min(1, k), q); const r = r0 + (r1 - r0) * k; p.setXYZ(i, q.x + (p.getX(i) - q.x) * r, q.y + (p.getY(i) - q.y) * r, q.z + (p.getZ(i) - q.z) * r); } h.add(t, colour); };
/** A maple: a short trunk, limbs that lean out, and leaves in flat drifts one above another. */
export function maple(h, list, x, d, size, tones, full = 1) {
  const [bx, by, bz] = place(x, d); const V = (a, b, c) => new THREE.Vector3(bx + a * size, by + b * size, bz + c * size); const bark = 0x5a4a48;
  const lean = R(-0.3, 0.3); const fork = [lean * 0.6, 0.75, 0]; limb(h, [V(0, -0.1, 0), V(lean * 0.2, 0.3, 0.04), V(...fork)], 0.12 * size, 0.085 * size, bark);
  const drift = (cx, cy, cz, rx) => { const n = Math.round(430 * full * rx * rx); for (let i = 0; i < n; i++) { const a = rnd() * 6.283; const q = Math.sqrt(rnd()) * rx; const dome = 0.26 * rx * (1 - q * q / (rx * rx)); list.push([[bx + (cx + Math.cos(a) * q) * size, by + (cy + dome * R(-0.1, 1.1) - 0.10 * q) * size, bz + (cz + Math.sin(a) * q * 0.9) * size], R(0.06, 0.105) * size ** 0.5, pick(tones), 0.75]); } };
  for (let k = 0, n = 6; k < n; k++) {
    const a = k / n * 6.283 + R(-0.3, 0.3); const reach = R(0.9, 1.45); const top = R(1.25, 2.1); const end = [fork[0] + Math.cos(a) * reach, top, Math.sin(a) * reach * 0.8]; const mid = [fork[0] + Math.cos(a) * reach * 0.45, 0.75 + (top - 0.75) * 0.65, Math.sin(a) * reach * 0.35];
    limb(h, [V(...fork), V(...mid), V(...end)], 0.06 * size, 0.014 * size, bark); drift(...end, R(0.62, 0.85)); drift(mid[0], mid[1] + 0.28, mid[2], R(0.5, 0.7));
    const o = [end[0] + Math.cos(a + 0.5) * 0.4, end[1] + R(-0.4, -0.12), end[2] + Math.sin(a + 0.5) * 0.35]; limb(h, [V(...mid), V((mid[0] + o[0]) / 2, (mid[1] + o[1]) / 2 + 0.08, (mid[2] + o[2]) / 2), V(...o)], 0.028 * size, 0.008 * size, bark); drift(...o, R(0.45, 0.62));
  }
  drift(fork[0], 2.25, 0, 0.85); drift(fork[0] + 0.2, 2.5, -0.1, 0.5);
}
/** A pine in cloud-pruned pads. */
export function pine(h, list, x, d, size) {
  const [bx, by, bz] = place(x, d); const V = (a, b, c) => new THREE.Vector3(bx + a * size, by + b * size, bz + c * size); const spine = [[0, 0, 0], [-0.35, 0.8, 0.1], [0.05, 1.5, 0], [-0.25, 2.3, 0.05], [0, 2.9, 0]]; limb(h, spine.map((p) => V(...p)), 0.14 * size, 0.04 * size, 0x4f443f);
  for (const [a, b, c, r] of [[-1.3, 0.95, 0.2, 0.75], [0.95, 1.35, 0.1, 0.8], [-1.0, 1.85, -0.1, 0.65], [0.75, 2.2, 0, 0.6], [-0.65, 2.65, 0, 0.5], [0.05, 3.1, 0, 0.55], [0.2, 1.75, 0.5, 0.5]]) { const s = spine.reduce((m, p) => (Math.abs(p[1] - b) < Math.abs(m[1] - b) ? p : m)); limb(h, [V(...s), V((s[0] + a) / 2, b - 0.02, (s[2] + c) / 2), V(a, b, c)], 0.045 * size, 0.015 * size, 0x4f443f); for (let i = 0; i < 420 * r; i++) { const t = rnd() * 6.283; const q = Math.sqrt(rnd()) * r; list.push([V(a + Math.cos(t) * q, b + 0.05 + (1 - q * q / r / r) * 0.22 * R(0.4, 1.1), c + Math.sin(t) * q * 0.8).toArray(), size, t]); } }
}
export function needles(list) {
  const map = texture(64, 64, (q) => { q.strokeStyle = '#fff'; q.lineWidth = 2; for (let i = 0; i < 22; i++) { const a = Math.PI + (i / 21) * Math.PI; q.beginPath(); q.moveTo(32, 60); q.lineTo(32 + Math.cos(a) * 30, 60 + Math.sin(a) * R(38, 54)); q.stroke(); } });
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.4, 0), lit({ vc: false, wrap: 0.9, side: THREE.DoubleSide, uniforms: { uLeaf: { value: map } }, head: 'uniform sampler2D uLeaf;', frag: 'if (texture2D(uLeaf, vUv).a < .35) discard; N = normalize(vec3(N.x * .3, 1., N.z * .3));' }), list.length); const o = new THREE.Object3D(); const c = new THREE.Color();
  list.forEach(([p, s, t], i) => { o.position.set(...p); o.rotation.set(R(-0.5, 0.5), R(0, 6.28), R(-0.5, 0.5)); o.scale.setScalar(0.15 * s * R(0.8, 1.3)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(pick([0x2c4a36, 0x223a2e, 0x3a583c])).multiplyScalar(R(0.8, 1.2))); }); m.frustumCulled = false; return m;
}
export function bamboo() {
  const g = new THREE.Group(); const stems = []; const blades = [];
  const grow = (x, d, h) => { const [a, b, c] = place(x, d); const lx = R(-0.05, 0.05); stems.push([a, b, c, h, lx, R(0.03, 0.062)]); for (let i = 0, n = Math.round(h * 6.5); i < n; i++) { const y = h * R(0.22, 1.0); const q = R(0.1, 0.95) * (0.5 + 0.7 * y / h); const t = rnd() * 6.28; blades.push([a + lx * y + Math.cos(t) * q, b + y - q * 0.25, c + Math.sin(t) * q, t]); } };
  for (let i = 0; i < 70; i++) grow(-R(3.9, 16), R(4.5, 13), R(8, 13)); for (let i = 0; i < 76; i++) grow(R(3.5, 16), R(4.5, 13), R(8, 13));
  const o = new THREE.Object3D(); const c = new THREE.Color();
  const a = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.8, 1, 1, 7, 1, true).translate(0, 0.5, 0), lit({ vc: false, wrap: 0.3, frag: 'float nd = abs(fract(vP.y * 1.9 + vC.r * 9.) - .5); base *= 1. - .45 * smoothstep(.47, .5, nd); base += vec3(.05, .07, .06) * smoothstep(.43, .46, nd) * (1. - smoothstep(.46, .48, nd));' }), stems.length);
  stems.forEach(([x, y, z, h, lx, r], i) => { o.position.set(x, y, z); o.rotation.set(0, 0, -lx); o.scale.set(r, h, r); o.updateMatrix(); a.setMatrixAt(i, o.matrix); a.setColorAt(i, c.set(0x35503f).multiplyScalar(R(0.5, 1.15))); });
  const b = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.05, 0.33).translate(0, -0.2, 0), lit({ vc: false, wrap: 0.9, side: THREE.DoubleSide, frag: 'float w = abs(vUv.x - .5) * 2.; if (w > 1.02 - abs(vUv.y - .65) * 1.6) discard;', vert: 'p.x += 0.05 * sin(uTime * 1.3 + instanceMatrix[3].x * 2.0 + instanceMatrix[3].y);' }), blades.length);
  blades.forEach(([x, y, z, t], i) => { o.position.set(x, y, z); o.rotation.set(R(-0.9, 0.9), t, R(-0.9, 0.9)); o.scale.setScalar(R(0.8, 1.5)); o.updateMatrix(); b.setMatrixAt(i, o.matrix); b.setColorAt(i, c.set(pick([0x3c5c50, 0x486a58, 0x33504a])).multiplyScalar(R(0.75, 1.2))); });
  a.frustumCulled = b.frustumCulled = false; g.add(a, b); return g;
}
/** Silver grass, as one sets out for the moon: arching blades, and plumes. */
export function susuki() {
  const blades = []; const plumes = [];
  for (const [x, z, n, s] of [[-3.05, shore(-3.05) + 0.1, 26, 1], [3.0, shore(3.0) + 0.05, 24, 1], [-5.6, shore(-5.6) - 0.1, 22, 1.1], [7.9, shore(7.9) - 0.1, 22, 1.1], [5.1, shore(5.1) + 0.05, 14, 0.8], [-0.35, shore(-0.35) - 0.3, 9, 0.5], [0.75, shore(0.75) - 0.25, 9, 0.55], [2.35, shore(2.35) - 0.2, 10, 0.6], [-2.5, shore(-2.5) - 0.3, 10, 0.6]]) for (let i = 0; i < n; i++) { const a = R(0, 6.28); const l = s * R(0.55, 1.15); blades.push([x + Math.cos(a) * 0.14 * s, z + Math.sin(a) * 0.12 * s, a, l, R(0.35, 0.95)]); if (s > 0.9 && i % 3 === 0) plumes.push([x + Math.cos(a) * 0.1, z + Math.sin(a) * 0.1, a, l * 1.35, R(0.2, 0.45)]); }
  const S = 7; const pos = []; const idx = []; for (let i = 0; i <= S; i++) { const t = i / S; pos.push(t, 0, -1 + t * 0.95, t, 0, 1 - t * 0.95); if (i) { const b = i * 2; idx.push(b - 2, b, b - 1, b - 1, b, b + 1); } } const uv = []; const nor = []; for (let i = 0; i < pos.length; i += 3) { uv.push(pos[i], 0.5); nor.push(0, 1, 0); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  // x along the blade, z across it; instanceColor.r carries how far it bows
  const bend = 'float t = position.x; float bow = instanceColor.r * 1.6 + 0.10 * sin(uTime * 1.1 + instanceMatrix[3].x * 2.0); float an = 1.45 - bow * t; p = vec3((cos(1.45) * t + bow * t * t * .5), t * (1. - .28 * bow * t), position.z * WIDTH); n = vec3(-.4, .7, .6); vC = vec3(COLOR);';
  const make = (list, width, colour, frag) => { const m = new THREE.InstancedMesh(geo, lit({ vc: false, wrap: 0.8, side: THREE.DoubleSide, vert: bend.replace('WIDTH', width).replace('COLOR', colour), frag }), list.length); const o = new THREE.Object3D(); const c = new THREE.Color(); list.forEach(([x, z, a, l, b], i) => { const d = shore(x) - z; o.position.set(x, Math.max(0.02, bank(x, Math.max(0, d))), z); o.rotation.set(0, a, 0); o.scale.setScalar(l); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setRGB(b, 0, 0)); }); m.frustumCulled = false; return m; };
  const g = new THREE.Group(); g.add(make(blades, '.014', '.34, .42, .24', ''), make(plumes, '(.008 + .06 * smoothstep(.55, .75, t) * smoothstep(1.02, .85, t))', '.80, .76, .70', 'if (vUv.x > .55 && vn(vec2(vP.x + vP.z, vP.y) * 90.) < .32) discard;')); return g;
}
/** Breath on the far bank. */
export function mist() {
  const g = new THREE.Group(); for (const [x, y, z, w, h, k] of [[0, 1.2, -9.5, 34, 2.6, 0.30], [-7, 1.5, -13, 30, 3.4, 0.34], [8, 1.5, -13.5, 30, 3.4, 0.34], [1, 1.9, -19, 60, 5, 0.42]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uK: { value: k }, uO: { value: x * 3.1 } }, vertexShader: 'varying vec2 vUv; varying vec3 vP; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `varying vec2 vUv; varying vec3 vP; uniform float uK, uO; ${AIR} void main() { vec2 q = vUv * 2. - 1.; float n = fbm(vec2(vP.x * .28 + uTime * .05 + uO, vP.y * .8)); float a = smoothstep(1., .2, abs(q.x)) * smoothstep(1., -.1, abs(q.y)) * smoothstep(.2, .75, n) * uK; gl_FragColor = vec4(vec3(.36, .42, .62), a); }` })); m.position.set(x, y, z); m.renderOrder = 3; g.add(m); } return g;
}
export function garden() {
  const g = new THREE.Group(); const wood = new Heap(); const red = []; const pines = [];
  maple(wood, red, 0.95, 3.0, 1.35, [0xd0364a, 0xb8283f, 0xe0563f, 0xc23a56, 0xe8743f, 0xa02540], 1.25);
  maple(wood, red, -4.6, 3.4, 1.25, [0xe0663a, 0xd0483c, 0xf08a44, 0xb8353f], 1.1); maple(wood, red, 8.4, 3.0, 1.25, [0xc8304a, 0xe06a40, 0xa82a48], 1); pine(wood, pines, 5.2, 2.6, 1.25);
  g.add(sky(), hills(), land(), rocks(), wood.mesh(lit({ wrap: 0.15, frag: 'base *= .7 + .6 * vn(vP.xy * vec2(26., 9.));' })), leaves(red), needles(pines), bamboo(), susuki(), mist(), lanterns([[-1.75, 0.75, 1.05, 'legs'], [1.72, 1.35, 1.12, 'post'], [4.1, 0.9, 0.9, 'legs']]));
  return g;
}
