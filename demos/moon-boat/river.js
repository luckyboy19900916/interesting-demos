// The river of light: a ribbon whose curls are the contour lines of a drifting noise, with dabs and sparks carried along it.
import * as THREE from 'three';
import { U, DOTS, NOISE, rnd } from './kit.js';

const pts = [[0.15, 1.15, -9.4], [0.9, 1.05, -7.4], [1.2, 0.85, -5.2], [-0.5, 0.6, -2.9], [-1.5, 0.35, -0.4], [-0.5, 0.12, 2.4], [0.9, 0, 5.2], [0.8, -0.05, 8.2], [-1.0, -0.1, 11.5], [-2.4, -0.1, 15], [-2.1, -0.12, 18.5], [0.1, -0.15, 22], [1.8, -0.18, 26], [1.1, -0.2, 30], [-1.0, -0.2, 34], [-1.9, -0.2, 38], [-0.7, -0.2, 42], [1.0, -0.2, 46], [1.2, -0.2, 50], [0, -0.2, 54], [-1.4, -0.2, 58]];
export const path = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); path.arcLengthDivisions = 900;
export const LONG = path.getLength(); const ONCE = 27.5; export const BOAT = { s: { value: 15.2 }, at: { value: new THREE.Vector3() } };
const wide = (u) => { const k = u * LONG / ONCE; return 0.75 + 1.15 * Math.min(1, k * 1.5) + 0.35 * Math.min(1, k); };
/** How far down the river it is, from the gate, where the river has this z. */
export const down = (z) => { let a = 0; let b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (path.getPointAt(m).z < z) a = m; else b = m; } return a * LONG; };
/** A place on the river: `s` from the gate, `v` from -1 to 1 across. */
export const spot = (s, v = 0) => { const u = Math.max(0, Math.min(1, s / LONG)); const p = path.getPointAt(u); const t = path.getTangentAt(u); return new THREE.Vector3(p.x - t.z * v * wide(u), p.y, p.z + t.x * v * wide(u)); };

export function river() {
  const g = new THREE.Group(); const N = 420; const M = 14; const pos = []; const uv = []; const idx = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const v = j / M * 2 - 1; const p = spot(i / N * LONG, v); pos.push(p.x, p.y - v * v * 0.1, p.z); uv.push(i / N * LONG, v); if (i < N && j < M) { const a = i * (M + 1) + j; idx.push(a, a + 1, a + M + 1, a + 1, a + M + 2, a + M + 1); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  const water = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, blending: THREE.NoBlending, uniforms: { ...U, uLong: { value: LONG }, uBoat: BOAT.s, uAt: BOAT.at },
    vertexShader: 'varying vec2 vU; varying vec3 vP; uniform float uTime; void main() { vU = uv; vP = position; vec3 p = position; p.y += sin(uv.x * 1.1 - uTime * 1.2) * .05 + sin(uv.y * 3. + uTime) * .03; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
    fragmentShader: `varying vec2 vU; varying vec3 vP; uniform float uTime, uLong, uBoat; uniform vec3 uAt; ${DOTS} ${NOISE}
float lump(vec2 p) { return noise(p) * .65 + noise(p * 2.1 + 7.) * .35; }
void main() { float s = vU.x - uTime * .55, v = vU.y, t = uTime; float end = min(vU.x * .9, (uLong - vU.x) * .25);
  vec2 q = vec2(s * .55, v * 1.35); q += vec2(lump(q * 1.1 + t * .05), lump(q * 1.1 + 31. - t * .04)) * 1.5; float f = lump(q * 1.15);
  float edge = abs(v) + (lump(vec2(s * .7, v * 2. + 9.)) - .5) * .55;
  vec3 c = mix(vec3(.030, .19, .235), vec3(.070, .42, .43), smoothstep(.30, .62, f)); c = mix(c, vec3(.15, .63, .58), smoothstep(.60, .76, f) * .8);
  float st = noise(vec2(s * .42 + lump(q) * .8, v * 3.6 + 4.)); float mid = 1. - smoothstep(.15, .75, abs(v)); c = mix(c, vec3(.155, .27, .53), smoothstep(.48, .66, st) * mid); c = mix(c, vec3(.34, .58, .84), smoothstep(.68, .80, st) * mid);
  float l = f * 7.; float line = abs(fract(l) - .5) / max(min(fwidth(l), .22), .02); float curl = smoothstep(.36, .56, noise(q * .9 + 60.)); if (line < .7 && curl > .5) c = mix(vec3(.50, .72, .42), vec3(.93, .94, .58), smoothstep(.55, .9, curl));
  // the boat's own light on the water, and the way it came
  float d = vU.x - uBoat; float w = exp(-max(d, 0.) * .30) * smoothstep(-.1, .5, d); float lane = smoothstep(.20 + d * .035, .02, abs(v + sin(s * 2.2) * .05)); float foam = noise(vec2(s * 1.1, v * 13.)); if (w * lane * (foam + .25) > .22) c = vec3(.34, .66, .84); if (w * lane * (foam + .10) > .50) c = vec3(.86, .98, .92);
  vec2 o = vP.xz - uAt.xz; float r = length(o * vec2(.72, 1.)); float ring = abs(fract(r * 1.25 - t * .35) - .5); float near = exp(-r * r * .20); c += vec3(.46, .30, .06) * near * (.16 + .42 * step(.52, noise(vec2(o.x * 1.6, o.y * 7. - t * 1.5)))); if (ring < .05 && r > 1.0 && r < 2.9) c = mix(c, vec3(.62, .95, .86), .8 * smoothstep(2.9, 1.3, r));
  float gate = exp(-vU.x * .55); c += vec3(.04, .36, .44) * gate;
  float a = (1. - smoothstep(.50, 1.02, edge)) * smoothstep(0., 1.2, end); a *= .84 + .16 * smoothstep(.4, .7, f); a = max(a, near * .97 * (1. - smoothstep(.75, 1., edge)));
  if (a < dots(gl_FragCoord.xy)) discard; gl_FragColor = vec4(c, 0.); }` })); g.add(water);

  // dabs carried down the stream, and sparks that leave it
  const K = 256; const tex = new Float32Array(K * 4); for (let i = 0; i < K; i++) { const p = path.getPointAt(i / (K - 1)); tex.set([p.x, p.y, p.z, wide(i / (K - 1))], i * 4); } const road = new THREE.DataTexture(tex, K, 1, THREE.RGBAFormat, THREE.FloatType); road.minFilter = road.magFilter = THREE.NearestFilter; road.needsUpdate = true;
  const PATH = `uniform sampler2D uRoad; vec4 road(float u) { float x = clamp(u, 0., 1.) * ${K - 1}.; float i = min(floor(x), ${K - 2}.); return mix(texelFetch(uRoad, ivec2(int(i), 0), 0), texelFetch(uRoad, ivec2(int(i) + 1, 0), 0), x - i); }`;
  const many = 2200; const a = []; const b = []; for (let i = 0; i < many; i++) { const side = rnd() < 0.5 ? -1 : 1; const v = i < 1760 ? side * (0.72 + rnd() * rnd() * 0.75) : rnd(-0.7, 0.7); a.push(rnd(), v, rnd(), rnd()); b.push(i < 1760 ? rnd(0.10, 0.26) : rnd(0.2, 0.5), i < 1760 ? rnd(0.05, 0.10) : rnd(0.03, 0.06)); }
  const dg = new THREE.InstancedBufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); dg.setIndex([0, 1, 2, 0, 2, 3]); dg.instanceCount = many; dg.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(a), 4)); dg.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(b), 2));
  const dm = new THREE.Mesh(dg, new THREE.ShaderMaterial({ blending: THREE.NoBlending, uniforms: { ...U, uRoad: { value: road } }, vertexShader: `attribute vec4 aA; attribute vec2 aB; uniform float uTime; varying vec2 vU; varying vec4 vC; ${PATH}
void main() { vU = position.xy; float u = fract(aA.x + uTime * .0045 * (.7 + aA.z * .6)); vec4 p = road(u), n = road(u + .0023); vec3 t = normalize(n.xyz - p.xyz); float lift = .06 + pow(aA.w, 4.) * .35 + sin(uTime * 1.3 + aA.z * 40.) * .05; vec3 w = p.xyz + vec3(-t.z, 0., t.x) * aA.y * p.w + vec3(0., lift, 0.); vec4 m = modelViewMatrix * vec4(w, 1.); vec2 k = normalize((modelViewMatrix * vec4(t, 0.)).xy + 1e-4); vec2 q = position.xy * aB * 1.4; m.xy += k * q.x + vec2(-k.y, k.x) * q.y; gl_Position = projectionMatrix * m;
  float out_ = smoothstep(.6, 1.1, abs(aA.y)); vC.rgb = aA.z < .5 ? vec3(.05, .36, .37) : aA.z < .8 ? vec3(.12, .27, .48) : vec3(.30, .78, .68); if (out_ < .1) vC.rgb = aA.z < .6 ? vec3(.17, .40, .62) : vec3(.36, .66, .74); vC.a = (.95 - out_ * .5) * smoothstep(0., .022, u) * smoothstep(1., .96, u); }`,
    fragmentShader: `varying vec2 vU; varying vec4 vC; ${DOTS} void main() { float a = vC.a * exp(-dot(vU, vU) * 2.6) * 1.25; if (a < dots(gl_FragCoord.xy) + .02) discard; gl_FragColor = vec4(vC.rgb, 0.); }` })); dm.frustumCulled = false; g.add(dm);
  const some = 360; const c = []; for (let i = 0; i < some; i++) c.push(rnd(), rnd(-1.2, 1.2), rnd(), rnd()); const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(some * 3), 3)); sg.setAttribute('aA', new THREE.Float32BufferAttribute(c, 4));
  const sm = new THREE.Points(sg, new THREE.ShaderMaterial({ blending: THREE.NoBlending, uniforms: { ...U, uRoad: { value: road } }, vertexShader: `attribute vec4 aA; uniform float uTime; varying vec3 vC; varying float vK; ${PATH}
void main() { float k = fract(aA.z + uTime * (.06 + aA.w * .08)); float u = fract(aA.x + uTime * .004); vec4 p = road(u), n = road(u + .0023); vec3 t = normalize(n.xyz - p.xyz); vec3 w = p.xyz + vec3(-t.z, 0., t.x) * aA.y * p.w + vec3(sin(uTime * .8 + aA.w * 20.) * .2, k * (1.2 + aA.w * 2.2), 0.); gl_Position = projectionMatrix * modelViewMatrix * vec4(w, 1.); gl_PointSize = aA.w > .93 ? 2. : 1.; vK = k; vC = aA.w < .5 ? vec3(.20, .70, .64) : aA.w < .8 ? vec3(.46, .72, .92) : vec3(1., .95, .70); vC *= 1. - k * .7; }`, fragmentShader: `varying vec3 vC; varying float vK; void main() { if (vK > .96) discard; gl_FragColor = vec4(vC, 0.); }` })); sm.frustumCulled = false; g.add(sm);
  return g;
}
