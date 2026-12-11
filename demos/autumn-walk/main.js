// 《走进秋天》 - an oil painting you can walk into. After rewind02's walkable oil painting on X; the code is our own.
import * as THREE from 'three';
import { L, SUN, HILLS, KIND, ROWS, COLS, Strokes, height, plant, lightmap, brushes, paintbox, rnd } from './forest.js';
import { PETS } from './pets.js';
import * as sound from './sound.js';

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('c');
const phone = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
// an opaque canvas: stroke edges write alpha for multisampling, and the page must not show through them
const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true });
renderer.autoClear = true;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 140);
const sun = new THREE.Vector3(...SUN);

// ---- paint -----------------------------------------------------------------------------------------------------
const { trees, wood, crown, floor, fine, tiny } = plant(phone ? 0.75 : 1);
const tex = (t, o) => Object.assign(t, o, { needsUpdate: true });
const uPaint = tex(new THREE.DataTexture(paintbox(), COLS, ROWS), { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter });
const uBrush = tex(new THREE.CanvasTexture(brushes()), { anisotropy: 4, flipY: false, premultiplyAlpha: true });
const uLight = tex(new THREE.CanvasTexture(lightmap(trees)), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, flipY: false });
const shared = {
  uPaint: { value: uPaint }, uBrush: { value: uBrush }, uLight: { value: uLight }, uSun: { value: sun },
  uEye: { value: new THREE.Vector3() }, uMe: { value: new THREE.Vector3() }, uTime: { value: 0 }, uYaw: { value: 0 }, uGait: { value: 0 }, uWalk: { value: 0 },
  uHip: { value: 0.82 }, uHop: { value: 0.035 }, uBig: { value: 1 },
  uWave: { value: [0, 1, 2].map(() => new THREE.Vector3(0, 0, 0)) }, // each lost colour: where it came back, and how far it has spread
  uAir: { value: 0 }, uPet: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 0, 0)) },
};
const COMMON = /* glsl */`
  uniform sampler2D uPaint, uBrush, uLight; uniform vec3 uSun, uEye, uMe, uWave[3]; uniform vec4 uPet[3]; uniform float uTime, uYaw, uGait, uWalk, uAir;
  float hill(vec2 p) { return ${HILLS.map(([a, b, p, m]) => `${m.toFixed(3)} * sin((${a.toFixed(1)} * p.x + ${b.toFixed(1)} * p.y) * ${(6.28318530718 / L).toFixed(9)} + ${p.toFixed(3)})`).join(' + ')}; }
  float sunAt(vec2 p) {
    float s = texture2D(uLight, p / ${L.toFixed(1)}).r;
    vec2 d = p - uMe.xz; vec2 dir = -normalize(uSun.xz); float t = dot(d, dir); float side = length(d - dir * t);
    s *= 1.0 - smoothstep(0.42, 0.2, side) * smoothstep(-0.2, 0.0, t) * smoothstep(4.6, 2.5, t);
    for (int i = 0; i < 3; i++) { d = p - uPet[i].xz; t = dot(d, dir); side = length(d - dir * t); s *= 1.0 - uPet[i].w * smoothstep(0.48, 0.2, side) * smoothstep(-0.35, 0.0, t) * smoothstep(2.2, 1.0, t); }
    return s;
  }
  // before its colour comes back, the wood is a pencil drawing
  vec3 pencil(vec3 c) { float g = smoothstep(0.04, 0.92, dot(c, vec3(0.32, 0.53, 0.15))); return mix(vec3(0.29, 0.28, 0.33), vec3(0.955, 0.945, 0.915), g); }
  float back(int i, vec2 p) { return smoothstep(0.0, 5.0, uWave[i].z - distance(p, uWave[i].xy)); }
  vec3 tint(vec4 c, vec2 p) { float k = c.a < 0.4 ? 0.12 * uWave[0].z / (uWave[0].z + 5.0) + (back(0, p) + back(1, p) + back(2, p)) * 0.295 : c.a < 0.6 ? back(0, p) : c.a < 0.9 ? back(1, p) : back(2, p); return mix(pencil(c.rgb), c.rgb, clamp(k, 0.0, 1.0)); }
  // the air: honey towards the sun, lilac away from it
  vec3 air(vec3 dir) {
    float s = dot(dir, uSun); vec2 f = normalize(dir.xz + 1e-5); float h = dot(f, normalize(uSun.xz));
    vec3 c = mix(vec3(0.765, 0.715, 0.785), vec3(0.945, 0.865, 0.635), smoothstep(0.1, 0.95, h));
    c = mix(c, vec3(1.0, 0.94, 0.70), smoothstep(0.8, 0.99, s) * 0.85); c = mix(c, vec3(1.0, 0.995, 0.93), smoothstep(0.955, 0.998, s));
    c = mix(c, vec3(0.86, 0.90, 0.95), smoothstep(0.35, 0.85, dir.y) * 0.75); return mix(mix(vec3(0.80, 0.80, 0.82), vec3(0.965, 0.957, 0.935), smoothstep(-0.2, 0.9, h)), c, uAir);
  }
  float fog(float d) { return 1.0 - exp(-pow(d / 29.0, 1.9)); }
`;
const strokeMaterial = (figure = false) => new THREE.ShaderMaterial({
  uniforms: shared, side: THREE.DoubleSide, alphaToCoverage: true, defines: figure ? { FIGURE: 1 } : {},
  vertexShader: /* glsl */`
    attribute vec4 iOrg, iPos, iAxis, iLook; uniform float uSide, uNear, uHip, uHop, uBig;
    varying vec2 vUv; varying vec3 vCol; varying vec3 vWorld;
    ${COMMON}
    void main() {
      vec3 o = iOrg.xyz; vec3 p; vec3 a = iAxis.xyz; float w = iOrg.w; float shrink = 1.0;
      #ifdef FIGURE
        vec3 q = iPos.xyz; float part = o.x; // 0 body, 1 left leg, 2 right leg, 3 cape, 4 tail
        if (part > 0.5 && part < 2.5) { float sw = sin(uGait + (part > 1.5 ? 3.14159 : 0.0)) * 0.62 * uWalk; float c = cos(sw), s = sin(sw); if (uHip < 0.7) q.z += sw * 1.1 * max(0.0, uHip - q.y); else { q.y -= 0.82; q.yz = mat2(c, s, -s, c) * q.yz; a.yz = mat2(c, s, -s, c) * a.yz; q.y += 0.82; } }
        if (part > 3.5) { float k = max(0.0, q.z - 0.2); q.x += sin(uTime * 8.0) * 0.55 * k; q.y += sin(uTime * 4.0) * 0.06 * k; } else if (part > 2.5) { float k = smoothstep(1.4, 0.5, q.y); q.z += k * (0.10 + 0.22 * uWalk) + k * 0.05 * sin(uTime * 2.6 + q.x * 5.0 + q.y * 3.0); q.x += k * k * (0.10 + 0.05 * sin(uTime * 1.9 + q.y * 4.0) + 0.05 * uWalk * sin(uGait)); }
        q.y += abs(sin(uGait)) * uHop * uWalk; q *= uBig; a *= uBig; w *= uBig;
        float cy = cos(uYaw), sy = sin(uYaw); mat2 m = mat2(cy, sy, -sy, cy);
        q.xz = m * q.xz; a.xz = m * a.xz; p = uMe + q;
      #else
        o.xz = mod(o.xz - uEye.xz + uSide * 0.5, uSide) - uSide * 0.5 + uEye.xz;
        if (iPos.w < 0.0 && iOrg.y == 0.0) o.y = hill(o.xz);
        p = o + iPos.xyz;
        float ph = uTime * 1.7 + iLook.w * 6.28 + o.x * 0.35; p.xz += iAxis.w * vec2(sin(ph), cos(ph * 0.83)); a.xz += iAxis.w * 0.6 * sin(ph * 1.3);
        float d0 = distance(o.xz, uEye.xz);
        shrink = smoothstep(uSide * 0.5, uSide * 0.42, d0);
        if (uNear > 0.5) shrink = smoothstep(uSide * 0.5, uSide * 0.28, d0); else { float grow = uNear > 0.05 ? 0.055 : 0.012; w *= 1.0 + d0 * grow; a *= 1.0 + d0 * grow * 0.8; }
        if (uNear < -0.5) shrink *= smoothstep(3.0, 9.0, d0);
        shrink *= smoothstep(1.0, 2.4, distance(p, uEye));
        for (int i = 0; i < 3; i++) { float b = uWave[i].z - distance(p.xz, uWave[i].xy) - 1.5; shrink *= 1.0 + 0.7 * exp(-b * b * 0.35); }
      #endif
      vec3 view = normalize(uEye - p);
      vec3 side = cross(a, view); side = side / max(length(side), 1e-4) * w;
      vec3 at = p + (a * position.x + side * position.y) * shrink;
      if (iPos.w < 0.0) at.y += w * 0.35 * shrink;
      float sunlit = iPos.w;
      if (sunlit < 0.0) sunlit = sunAt(p.xz + (iLook.ww - 0.5) * 0.35);
      sunlit = smoothstep(0.32, 0.62, sunlit + (iLook.w - 0.5) * 0.22);
      float u = (floor(iLook.x * ${COLS}.0) + 0.5) / ${COLS}.0;
      vec4 dark = texture2D(uPaint, vec2(u, (iLook.y * 2.0 + 0.5) / ${ROWS}.0));
      vec4 lit = texture2D(uPaint, vec2(u, (iLook.y * 2.0 + 1.5) / ${ROWS}.0));
      #ifdef FIGURE
        vCol = mix(dark.rgb, lit.rgb, sunlit);
      #else
        vCol = mix(tint(dark, p.xz), tint(lit, p.xz), sunlit);
      #endif
      vCol = vCol * (0.93 + 0.14 * fract(iLook.w * 7.31));
      vUv = vec2((iLook.z + 0.5 + position.x * 0.5) / 4.0, 0.5 + position.y * 0.5);
      vWorld = at;
      gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
    }`,
  fragmentShader: /* glsl */`
    varying vec2 vUv; varying vec3 vCol; varying vec3 vWorld;
    ${COMMON}
    void main() {
      vec4 b = texture2D(uBrush, vUv);
      float al = (b.a - 0.45) / max(fwidth(b.a), 1e-3) + 0.5;
      if (al <= 0.02) discard;
      vec3 d = vWorld - uEye; float len = length(d);
      vec3 col = vCol * (0.80 + 0.40 * b.r / max(b.a, 0.2));
      col = mix(col, air(d / len), fog(len));
      gl_FragColor = vec4(col, clamp(al, 0.0, 1.0));
    }`,
});
const quad = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]);
function mesh(s, { side = L, near = 0, figure = false, own = {} } = {}) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(quad, 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  for (const [k, name] of [['org', 'iOrg'], ['pos', 'iPos'], ['axis', 'iAxis'], ['look', 'iLook']]) g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(s[k]), 4));
  g.instanceCount = s.n;
  const m = strokeMaterial(figure); m.uniforms = { ...shared, uSide: { value: side }, uNear: { value: near }, ...own };
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; scene.add(o); return o;
}
mesh(wood); mesh(crown, { near: 0.1 }); mesh(floor, { near: -1 }); mesh(fine, { side: 28, near: 1 }); mesh(tiny, { side: 12, near: 1 });

// trunks: a dark core under the strokes
{
  const g = new THREE.InstancedBufferGeometry(); const c = new THREE.CylinderGeometry(0.55, 1, 1, 9, 1, true); c.translate(0, 0.5, 0);
  g.index = c.index; g.attributes.position = c.attributes.position;
  g.setAttribute('iOrg', new THREE.InstancedBufferAttribute(new Float32Array(trees.flatMap((t) => [t.x, t.y, t.z, t.r])), 4));
  g.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array(trees.flatMap((t) => [t.lx, t.h, t.lz, t.birch ? 1 : 0])), 4));
  g.instanceCount = trees.length;
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: shared, vertexShader: `attribute vec4 iOrg, iPos; varying vec3 vWorld; varying vec3 vCol; ${COMMON}
    void main() { vec3 o = iOrg.xyz; o.xz = mod(o.xz - uEye.xz + ${L / 2}.0, ${L}.0) - ${L / 2}.0 + uEye.xz; float h = position.y * iPos.y;
      vec3 p = o + vec3(position.x * iOrg.w + iPos.x * h, h, position.z * iOrg.w + iPos.z * h); vWorld = p;
      float s = dot(normalize(position.xz), normalize(uSun.xz)); vCol = mix(mix(vec3(.16,.105,.155), vec3(.30,.21,.265), smoothstep(-.6,.6,s)), mix(vec3(.60,.58,.71), vec3(.83,.80,.83), smoothstep(-.4,.7,s)), iPos.w); vCol = tint(vec4(vCol, 0.25), p.xz);
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec3 vWorld; varying vec3 vCol; ${COMMON} void main() { vec3 d = vWorld - uEye; float l = length(d); gl_FragColor = vec4(mix(vCol, air(d / l), fog(l)), 1.0); }` }));
  o.frustumCulled = false; scene.add(o);
}
// the earth under the leaves
{
  const g = new THREE.PlaneGeometry(130, 130, 130, 130); g.rotateX(-Math.PI / 2);
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: shared, vertexShader: `varying vec3 vWorld; ${COMMON} void main() { vec3 p = position; p.xz += floor(uEye.xz); p.y = hill(p.xz) - 0.02; vWorld = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec3 vWorld; ${COMMON}
    float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
    void main() { vec3 d = vWorld - uEye; float l = length(d);
      vec2 cell = floor(vWorld.xz * vec2(3.0, 9.0)); float r = h2(cell);
      float s = smoothstep(0.3, 0.6, sunAt(vWorld.xz + (r - 0.5) * 0.4)); float u = (floor(r * ${COLS}.0) + 0.5) / ${COLS}.0;
      vec3 c = mix(tint(texture2D(uPaint, vec2(u, ${(KIND.earth * 2 + 0.5).toFixed(1)} / ${ROWS}.0)), vWorld.xz), tint(texture2D(uPaint, vec2(u, ${(KIND.earth * 2 + 1.5).toFixed(1)} / ${ROWS}.0)), vWorld.xz), s);
      gl_FragColor = vec4(mix(c, air(d / l), fog(l)), 1.0); }` }));
  o.frustumCulled = false; scene.add(o);
}
// the sky, laid on with a wide brush
{
  const o = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 20), new THREE.ShaderMaterial({ uniforms: shared, side: THREE.BackSide, depthWrite: false, vertexShader: `varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); }`,
    fragmentShader: `varying vec3 vDir; ${COMMON}
    float h1(float n) { return fract(sin(n * 91.7) * 43758.5); } float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
    // what the fog keeps of the trees behind: a rank of stems, and dabs of their leaves
    vec3 far(vec3 d, float az) {
      vec3 c = air(d);
      for (int k = 0; k < 3; k++) { float f = 26.0 + 20.0 * float(k); float x = (az + d.y * (0.02 + 0.03 * float(k))) * f; float i = floor(x); float r = h1(i + 31.0 * float(k)); float e = abs(fract(x) - 0.5 + (r - 0.5) * 0.5) * 2.0;
        c = mix(c, c * vec3(0.80, 0.76, 0.83), step(e, 0.16 + 0.26 * r) * step(0.3, r) * (0.75 - 0.2 * float(k)) * smoothstep(-0.12, -0.02, d.y)); }
      for (int k = 0; k < 3; k++) { vec2 g = vec2(az, d.y) * (30.0 + 17.0 * float(k)); g += 0.35 * sin(g.yx * 1.7 + float(k)); vec2 i = floor(g); float r = h2(i + float(k) * 17.0); vec2 q = fract(g) - 0.5 + (vec2(h2(i + 3.1), h2(i + 7.7)) - 0.5) * 0.5; float w = r * 6.28; q = mat2(cos(w), -sin(w), sin(w), cos(w)) * q;
        float n = sin(az * 5.0 + float(k) * 2.0) * 0.5 + sin(az * 13.0 + d.y * 9.0) * 0.5; vec3 p = r < 0.3 ? vec3(0.93, 0.62, 0.36) : r < 0.5 ? vec3(0.86, 0.45, 0.36) : r < 0.75 ? vec3(0.95, 0.82, 0.42) : vec3(0.66, 0.66, 0.42);
        c = mix(c, mix(c, p, 0.5), step(length(q * vec2(1.0, 2.0)), 0.42) * step(r, smoothstep(0.02, 0.30, d.y + n * 0.06) * 0.95)); }
      return c;
    }
    void main() { vec3 d = normalize(vDir); vec2 p = vec2(atan(d.x, -d.z) * 3.0 + d.y * 4.0, d.y * 18.0 - atan(d.x, -d.z) * 6.0); float b = texture2D(uBrush, vec2(fract(p.x * 0.25) * 0.2 + 0.02, fract(p.y * 0.12) * 0.7 + 0.15)).r;
      vec3 c = far(d, atan(d.x, -d.z)); gl_FragColor = vec4(mix(pencil(c), c, uAir) + (b - 0.5) * 0.04 * smoothstep(0.05, 0.3, d.y), 1.0); }` }));
  o.frustumCulled = false; o.renderOrder = -10; scene.add(o);
}
// shafts of light
{
  const n = 26; const at = []; for (let i = 0; i < n; i++) at.push(rnd() * 40, rnd() * 40, 0.35 + rnd() * 1.1, 0.4 + rnd() * 0.6);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(quad, 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('iAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.instanceCount = n;
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: shared, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 iAt; varying vec2 vUv; varying float vA; ${COMMON} void main() { vec2 o = mod(iAt.xy - uEye.xz + 20.0, 40.0) - 20.0 + uEye.xz; vec3 base = vec3(o.x, hill(o), o.y); vec3 a = normalize(vec3(uSun.x, uSun.y * 1.9, uSun.z)); vec3 mid = base + a * 5.5; vec3 side = normalize(cross(a, normalize(uEye - mid))) * iAt.z * (1.0 + position.x * 0.12);
      vec3 p = base + a * (position.x * 0.5 + 0.5) * 11.0 + side * position.y; vUv = position.xy; float d = distance(uEye.xz, o); vec3 dir = normalize(mid - uEye);
      vA = iAt.w * smoothstep(3.0, 8.0, d) * smoothstep(20.0, 13.0, d) * smoothstep(-0.2, 0.7, dot(normalize(dir.xz), normalize(uSun.xz))) * (0.8 + 0.2 * sin(uTime * 0.4 + iAt.x)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec2 vUv; varying float vA; uniform float uAir; void main() { float e = 1.0 - vUv.y * vUv.y; float t = smoothstep(-1.0, -0.2, vUv.x) * smoothstep(1.0, 0.3, vUv.x); gl_FragColor = vec4(mix(vec3(0.35), vec3(1.0, 0.86, 0.46), uAir) * e * e * t * vA * 0.30, 1.0); }` }));
  o.frustumCulled = false; o.renderOrder = 10; scene.add(o);
}
// leaves in the air
{
  const s = new Strokes(); const n = phone ? 70 : 110; const g0 = [];
  for (let i = 0; i < n; i++) { s.add([rnd() * 18, 0.01, rnd() * 18], [0, 0, 0], [0.085, 0, 0], 0.045, ['gold', 'amber', 'rust', 'amber', 'gold'][i % 5], { light: rnd() < 0.75 ? 0.9 : 0.2, brush: 1 }); }
  const o = mesh(s, { side: 18 }); o.material.vertexShader = o.material.vertexShader.replace('p = o + iPos.xyz;', `float life = fract(uTime * (0.045 + iLook.w * 0.03) + iLook.w * 7.7); float fl = uTime * 2.3 + iLook.w * 40.0;
    p = vec3(o.x + sin(fl * 0.5) * 0.5 + life * 1.6, hill(o.xz) + (1.0 - life) * 5.2, o.z + cos(fl * 0.41) * 0.5); a = 0.085 * normalize(vec3(cos(fl), sin(fl * 0.7) * 0.8, sin(fl)));`);
}

// ---- the walker ------------------------------------------------------------------------------------------------
{
  const s = new Strokes(); const R = (a, b) => a + (b - a) * rnd(); const part = (k) => [k, 1, 0];
  const lightOf = (x, z, hi = 1) => Math.max(0, Math.min(1, x * 0.75 - z * 0.35 + R(-0.35, 0.35))) * hi; // sun from front right
  // legs
  for (const k of [1, 2]) { const x = k === 1 ? -0.105 : 0.105; for (let i = 0; i < 16; i++) { const y = R(0.12, 0.82); s.add(part(k), [x + R(-0.06, 0.06), y, R(-0.06, 0.06)], [R(-0.01, 0.01), R(0.08, 0.16), R(-0.01, 0.01)], R(0.035, 0.05), 'cloth', { light: lightOf(x + 0.1, -0.2, 0.7), brush: 2 }); } for (let i = 0; i < 5; i++) s.add(part(k), [x + R(-0.04, 0.04), 0.06, R(-0.12, 0.05)], [0, 0.01, -0.09], 0.045, 'band', { light: 0.2, brush: 2 }); }
  // cape: shoulders to hem, flared, a little wider at the back; first a ground of dark paint, then the colour
  for (let layer = 0; layer < 2; layer++) for (let i = 0; i < (layer ? 190 : 150); i++) {
    const k = layer ? Math.pow(rnd(), 0.8) : (i + 0.5) / 150; const th = layer ? rnd() * 6.283 : i * 2.39996; const y = 1.43 - k * (0.80 + 0.09 * Math.sin(th * 3 + 1));
    const rx = (0.165 + 0.115 * Math.pow(k, 0.8)) * (1 + 0.08 * k * Math.sin(th * 6 + k * 2)); const rz = rx * 0.8; const x = Math.cos(th) * rx; const z = Math.sin(th) * rz;
    const l = R(0.08, 0.15);
    s.add(part(3), [x, y, z], [Math.cos(th) * l * 0.2 + R(-0.02, 0.02), -l, Math.sin(th) * l * 0.2], layer ? R(0.022, 0.042) : 0.075, 'cape', { light: layer ? lightOf(x * 3.4, z * 2.6) : 0, brush: layer ? 0 : 2 });
  }
  for (let i = 0; i < 26; i++) { const th = rnd() * 6.283; s.add(part(3), [Math.cos(th) * 0.12, R(1.40, 1.47), Math.sin(th) * 0.1], [Math.cos(th) * 0.1, -0.05, Math.sin(th) * 0.1], 0.045, 'cape', { light: lightOf(Math.cos(th), Math.sin(th)), brush: 2 }); }
  // head and hat
  for (let i = 0; i < 14; i++) s.add(part(0), [R(-0.06, 0.06), R(1.46, 1.58), R(-0.05, 0.06)], [0, 0.06, 0], 0.045, 'band', { light: 0.2, brush: 2 });
  for (let i = 0; i < 110; i++) { const th = i / 110 * 6.283 * 5; const r = R(0.11, 0.30); s.add(part(0), [Math.cos(th) * r, 1.60 - r * 0.10, Math.sin(th) * r], [-Math.sin(th) * 0.09, 0.0, Math.cos(th) * 0.09], 0.022, 'straw', { light: Math.sin(th) < 0.2 || Math.cos(th) > 0.4 ? R(0.5, 1) : R(0, 0.5), brush: 2 }); }
  for (let i = 0; i < 34; i++) { const th = i / 34 * 6.283; s.add(part(0), [Math.cos(th) * 0.115, 1.655, Math.sin(th) * 0.115], [0, 0.055, 0], 0.035, 'straw', { light: lightOf(Math.cos(th), Math.sin(th)), brush: 2 }); s.add(part(0), [Math.cos(th) * 0.128, 1.622, Math.sin(th) * 0.128], [-Math.sin(th) * 0.035, 0, Math.cos(th) * 0.035], 0.02, 'band', { light: 0.1, brush: 2 }); }
  for (let i = 0; i < 12; i++) s.add(part(0), [R(-0.07, 0.07), 1.71, R(-0.07, 0.07)], [0.06, 0, 0.02], 0.04, 'straw', { light: R(0.3, 1), brush: 2 });
  mesh(s, { figure: true });
}

// ---- the three, and the colours they kept ----------------------------------------------------------------------------
const line = document.getElementById('say'); const title = document.getElementById('title'); let hush = 0;
function say(text, ms = 3800) { line.textContent = text; line.classList.add('on'); clearTimeout(hush); hush = setTimeout(() => line.classList.remove('on'), ms); }
const pets = PETS.map((kind, i) => {
  const own = { uMe: { value: new THREE.Vector3(0, -50, 0) }, uYaw: { value: 0 }, uGait: { value: 0 }, uWalk: { value: 0 }, uHip: { value: kind.hip }, uHop: { value: kind.hop }, uBig: { value: kind.big } };
  return { ...kind, i, own, body: mesh(kind.make(), { figure: true, own }), state: 'away', x: 0, z: 0, yaw: 0, speed: 0, t: 0, up: 0 };
});
let turn = +(params.get('colors') || 0); // whose turn it is to be found
const apart = (a, b) => { const d = (a - b) % 6.28318; return d > 3.14159 ? d - 6.28318 : d < -3.14159 ? d + 6.28318 : d; };
const clear = (x, z, r) => trees.reduce((m, t) => { let dx = x - t.x; let dz = z - t.z; dx -= Math.round(dx / L) * L; dz -= Math.round(dz / L) * L; return Math.min(m, Math.hypot(dx, dz) - t.r - r); }, 9);
/** Put one somewhere ahead, in the open, where it can be seen. */
function place(pet, far) {
  const tall = innerHeight > innerWidth; let best = null;
  for (let k = 0; k < 60; k++) {
    const a = look.yaw + (tall ? (Math.random() < 0.5 ? -1 : 1) * (0.17 + Math.random() * 0.14) : -0.2 + (Math.random() < 0.5 ? -1 : 1) * (0.14 + Math.random() * 0.3)); const d = far * (0.85 + Math.random() * 0.4); const x = me.x + Math.sin(a) * d; const z = me.z - Math.cos(a) * d;
    const room = clear(x, z, 0.5); if (room < 0.3) continue; let score = Math.min(room, 1) - Math.abs(a - look.yaw) * 0.5;
    const from = camera.position; const y = height(x, z); for (let j = 1; j < 14; j++) { const u = j / 14; const px = from.x + (x - from.x) * u; const pz = from.z + (z - from.z) * u; if (u > 0.2 && clear(px, pz, 0.25) < 0) score -= 1; if (height(px, pz) + 0.15 > from.y + (y + 0.6 - from.y) * u) score -= 0.8; }
    if (!best || score > best.score) best = { x, z, score };
  }
  if (!best) best = { x: me.x + Math.sin(look.yaw) * far, z: me.z - Math.cos(look.yaw) * far };
  pet.x = best.x; pet.z = best.z; pet.state = 'wait'; pet.t = 0; pet.lost = 0; pet.speed = 0; pet.yaw = Math.atan2(me.x - pet.x, -(me.z - pet.z));
}
function wave(i, x, z, r = 0.01) { shared.uWave.value[i].set(x, z, r); }
for (let i = 0; i < Math.min(3, turn); i++) { wave(i, 0, 0, 1e4); pets[i].state = 'follow'; pets[i].x = pets[i].beside[0] * 1.4; pets[i].z = -1.5; }
let gap = 2.2; let ended = turn >= 3; let words = 0;
function story(dt) {
  // the one to be found next
  if (turn < 3) { const p = pets[turn]; if (p.state === 'away') { gap -= dt; if (gap < 0) { place(p, turn ? 14 : 9); if (turn) say(p.seek); sound.call(turn); } }
    else if (p.state === 'wait') { const d = Math.hypot(p.x - me.x, p.z - me.z); const off = Math.abs(apart(Math.atan2(p.x - me.x, -(p.z - me.z)), look.yaw)); p.lost = d > 26 || off > 1.2 ? p.lost + dt : 0; if (p.lost > 4) { place(p, 11); sound.call(turn); } else if (p.t > 9) { p.t = 0; sound.call(turn); }
      if (d < 2.3) { p.state = 'found'; p.t = 0; wave(turn, p.x, p.z); sound.found(turn); say(p.says); p.next = 1; } } }
  for (const p of pets) {
    p.t += dt; const u = p.own;
    if (p.state === 'wait') { p.yaw += apart(Math.atan2(me.x - p.x, -(me.z - p.z)), p.yaw) * Math.min(1, dt * 3); p.speed = 0; p.up = Math.max(0, Math.sin(p.t * 5)) * 0.12 * (p.t % 4 < 1.3 ? 1 : 0); }
    if (p.state === 'found') { p.yaw += dt * 9 * Math.max(0, 1 - p.t); p.up = Math.abs(Math.sin(p.t * 5.2)) * 0.8 * Math.max(0, 1 - p.t / 1.8); if (p.t > 1.8) { p.state = 'follow'; p.up = 0; turn = p.i + 1; gap = 5; if (turn === 3) words = 0; } }
    if (p.state === 'follow') {
      const c = Math.cos(me.yaw); const s = Math.sin(me.yaw); const bx = p.beside[0] * (innerHeight > innerWidth ? 0.84 : 1); const bz = p.beside[1] - 0.5 - me.speed * 0.62; const tx = me.x + bx * c - bz * s; const tz = me.z + bx * s + bz * c; const dx = tx - p.x; const dz = tz - p.z; const d = Math.hypot(dx, dz);
      const want = d > 0.35 ? Math.min(3.6, d * 1.6) : 0; p.speed += (want - p.speed) * Math.min(1, dt * 5); if (d > 14) { p.x = tx - Math.sin(me.yaw) * 5; p.z = tz + Math.cos(me.yaw) * 5; }
      if (p.speed > 0.12) { p.yaw += apart(Math.atan2(dx, -dz), p.yaw) * Math.min(1, dt * 7); p.x += dx / (d || 1) * p.speed * dt; p.z += dz / (d || 1) * p.speed * dt; } else p.yaw += apart(me.yaw, p.yaw) * Math.min(1, dt * 2);
      for (const t of trees) { let ex = p.x - t.x; let ez = p.z - t.z; ex -= Math.round(ex / L) * L; ez -= Math.round(ez / L) * L; const e = Math.hypot(ex, ez); const r = t.r + 0.3; if (e < r && e > 1e-3) { p.x += ex / e * (r - e); p.z += ez / e * (r - e); } }
    }
    u.uGait.value += Math.max(p.speed, 0) * dt * p.stride; u.uWalk.value += (Math.min(1, p.speed / 1.2) - u.uWalk.value) * Math.min(1, dt * 6); u.uYaw.value = p.yaw;
    u.uMe.value.set(p.x, p.state === 'away' ? -50 : height(p.x, p.z) + p.up, p.z); shared.uPet.value[p.i].set(p.x, 0, p.z, p.state === 'away' ? 0 : 1);
  }
  const w = shared.uWave.value; for (const v of w) if (v.z > 0 && v.z < 1e4) v.z = Math.min(1e4, v.z + dt * (2.5 + v.z * 0.85));
  const grown = (v) => Math.min(1, v.z / 45); const air = grown(w[0]) * 0.22 + grown(w[1]) * 0.58 + grown(w[2]) * 0.20; shared.uAir.value += (air - shared.uAir.value) * Math.min(1, dt * 1.2);
  if (!ended && turn >= 3) { words += dt; if (words > 2.2) { ended = true; say('秋天回来了。走吧，一起散步去！', 6000); sound.home(); } }
}

// ---- walking -----------------------------------------------------------------------------------------------------
const me = { x: 0, z: 0, yaw: +(params.get('yaw') || 0), speed: 0, face: 0 };
const look = { yaw: me.yaw, pitch: 0 }; const hold = { on: false, x: 0, y: 0 }; const keys = new Set();
me.face = me.yaw;
canvas.addEventListener('pointerdown', (e) => { sound.wake(); begin(); hold.on = true; hold.x = e.clientX; hold.y = e.clientY; canvas.setPointerCapture?.(e.pointerId); });
canvas.addEventListener('pointermove', (e) => { hold.x = e.clientX; hold.y = e.clientY; });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { hold.on = false; });
addEventListener('keydown', (e) => { if (e.code === 'KeyM') toggle(); else { sound.wake(); begin(); } keys.add(e.code); }); addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); hold.on = false; });

let begun = false; function begin() { if (begun) return; begun = true; title.classList.add('gone'); if (turn < 3) say('秋天的颜色不见了。我们去找找看。', 5000); }
const note = document.getElementById('note'); let off = false; function toggle() { off = !off; sound.wake(); sound.mute(off); note.classList.toggle('off', off); note.setAttribute('aria-pressed', String(!off)); }
note.addEventListener('click', toggle);
let still = 0; let foot = 0;
function step(dt) {
  let turnBy = 0; let go = 0;
  if (hold.on) { const k = (hold.x / innerWidth) * 2 - 1; turnBy = Math.sign(k) * Math.max(0, Math.abs(k) - 0.12) * 1.25; go = 1; }
  if (keys.has('ArrowUp') || keys.has('KeyW')) go = 1;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) turnBy -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) turnBy += 1;
  if (params.has('walk') || params.has('auto')) go = 1;
  // a nudge towards whoever is waiting, so that holding the middle of the screen is enough
  const goal = turn < 3 && pets[turn].state === 'wait' ? pets[turn] : null;
  if (goal && go && Math.abs(turnBy) < 0.3) { const a = apart(Math.atan2(goal.x - me.x, -(goal.z - me.z)), me.yaw); if (Math.abs(a) < (params.has('auto') ? 4 : 0.8)) turnBy += Math.max(-0.5, Math.min(0.5, a * 2)); }
  if (turn < 3 && pets[turn].state === 'found') go *= 0.15;
  still = go || !begun ? 0 : still + dt; if (still > 8 && turn < 3) { still = -20; say('按住屏幕，往前走。'); }
  me.yaw += turnBy * dt * 1.15;
  look.yaw += (me.yaw - look.yaw) * Math.min(1, dt * 2.2);
  me.face += (me.yaw + turnBy * 0.5 - me.face) * Math.min(1, dt * 5);
  me.speed += (go * 1.9 - me.speed) * Math.min(1, dt * 4);
  me.x += Math.sin(me.yaw) * me.speed * dt; me.z -= Math.cos(me.yaw) * me.speed * dt;
  for (const t of trees) { // trees do not step aside
    let dx = me.x - t.x; let dz = me.z - t.z; dx -= Math.round(dx / L) * L; dz -= Math.round(dz / L) * L;
    const d = Math.hypot(dx, dz); const r = t.r + 0.45; if (d < r && d > 1e-3) { me.x += dx / d * (r - d); me.z += dz / d * (r - d); }
  }
  story(dt); const b4 = Math.floor(shared.uGait.value / Math.PI);
  shared.uTime.value += dt; shared.uGait.value += me.speed * dt * 4.2; shared.uWalk.value = me.speed / 1.9; if (Math.floor(shared.uGait.value / Math.PI) !== b4 && me.speed > 0.4) sound.step(foot++); sound.tick(dt);
  shared.uMe.value.set(me.x, height(me.x, me.z), me.z); shared.uYaw.value = me.face;
  const tall = innerHeight > innerWidth; const back = tall ? 5.6 : 5.3; const up = tall ? 2.1 : 2.0;
  const sx = Math.sin(look.yaw); const cz = -Math.cos(look.yaw); const px = cz * -1; const pz = sx;
  const ox = tall ? 0.1 : 0.9;
  const ex = me.x - sx * back + px * ox; const ez = me.z - cz * back + pz * ox;
  camera.position.set(ex, Math.max(height(ex, ez) + 0.9, height(me.x, me.z) + up), ez);
  camera.lookAt(me.x + sx * 5 + px * ox, height(me.x, me.z) + (tall ? 1.15 : 0.95), me.z + cz * 5 + pz * ox);
  shared.uEye.value.copy(camera.position);
}
let dpr = Math.min(devicePixelRatio || 1, phone ? 1.5 : 1.75);
function resize() { renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = innerHeight > innerWidth ? 58 : 50; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
let last = 0; let slow = 0; let count = 0;
function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
  if (last && t - last < 250) { slow += t - last; if (++count === 60) { if (slow / 60 > 27 && dpr > 0.75) { dpr = Math.max(0.75, dpr - 0.25); resize(); } slow = count = 0; } }
  last = t; step(dt); renderer.render(scene, camera);
}
requestAnimationFrame(frame);
window.__WALK__ = { me, look, step, pets, camera, hold, wave: shared.uWave.value, get turn() { return turn; }, strokes: wood.n + crown.n + floor.n + fine.n + tiny.n, info: renderer.info };
