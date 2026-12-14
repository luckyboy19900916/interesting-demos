// 鸟妈妈回家 — lying under tall beeches, looking up: sunlight comes down through the leaves in long rays,
// a nest sits on a low branch with three chicks peeking over the rim, and their mother glides home through the light.
import * as THREE from 'three';
import * as sound from './sound.js';

const Q = new URLSearchParams(location.search);
const STILL = Q.has('still');
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let seed = 7; const R = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
const mix = (a, b, t) => a + (b - a) * t;

// ------------------------------------------------------------------ renderer, camera, shared light
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: STILL });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const scene = new THREE.Scene();
const EYE = V(0, 1.4, 0);
const camera = new THREE.PerspectiveCamera(72, 1, .1, 200);
camera.position.copy(EYE);
const SUN = V(.2, 1, -.42).normalize();
const U = {
  uSun: { value: SUN }, uEye: { value: EYE }, uOcc: { value: 0 }, uTime: { value: 0 },
  uLit: { value: 1 }, uDusk: { value: 0 }, uNight: { value: 0 }, uCloud: { value: .45 },
  uFog: { value: new THREE.Color('#1c3836') }, uHaze: { value: new THREE.Color('#a8c0b0') },
};
const COMMON = /* glsl */`
uniform vec3 uSun, uEye, uFog, uHaze; uniform float uOcc, uTime, uLit, uDusk, uNight, uCloud;
vec3 fogged(vec3 c, vec3 wp) {
  vec3 d = wp - uEye; float dist = length(d); vec3 dir = d / dist;
  float f = 1. - exp(-dist * .022);
  vec3 haze = mix(uHaze, vec3(.86,.62,.42), uDusk) * mix(1., .16, uNight) * mix(.72, 1., uLit);
  vec3 fc = mix(uFog * mix(1., .35, uNight), haze, pow(max(dot(dir, uSun), 0.), 40.));
  return mix(c, fc, f * .7);
}`;

// ------------------------------------------------------------------ sky
const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: U,
  vertexShader: `varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position,1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP,1.); }`,
  fragmentShader: COMMON + `varying vec3 vP;
  void main(){
    vec3 dir = normalize(vP - uEye); float d = max(dot(dir, uSun), 0.);
    // a small cloud that can sit in front of the sun: when it does, the rays go out by themselves
    vec2 p = dir.xz - uSun.xz - vec2(uCloud, 0.); float cl = 0.;
    for (int i = 0; i < 7; i++) { float fi = float(i); vec2 o = vec2(fi * .075 - .225, sin(fi * 2.3) * .03 + step(1.5, fi) * step(fi, 4.5) * .04); cl = max(cl, smoothstep(.12 + .025 * sin(fi * 5.), .05, length((p - o) * vec2(1., 1.4)))); }
    float sunK = (1. - cl * .93) * mix(.2, 1., uLit);
    vec3 sunc = mix(vec3(1.,.96,.84), vec3(1.,.68,.38), uDusk) * (1. - uNight);
    vec3 skyc = mix(mix(vec3(.46,.62,.62), vec3(.60,.50,.44), uDusk), vec3(.03,.05,.09), uNight);
    vec3 c = mix(skyc, mix(vec3(.92,.94,.84), vec3(.96,.74,.52), uDusk), smoothstep(.7, 1., d) * (1. - uNight));
    c += sunc * (pow(d, 60.) * .9 + smoothstep(.9975, .9992, d) * 2.) * sunK;
    vec3 cloudc = mix(vec3(.80,.82,.80), vec3(.86,.62,.50), uDusk) * mix(1., .1, uNight) + sunc * pow(d, 30.) * cl * (1. - cl) * 3.;
    c = mix(c, cloudc, cl * .96);
    if (uOcc > .5) c = sunc * (pow(d, 18.) * 1.5 + smoothstep(.996, .999, d) * 3. + .03) * sunK * mix(1., .65, uDusk);
    gl_FragColor = vec4(c, 1.);
  }`,
}));
sky.frustumCulled = false; scene.add(sky);

// ------------------------------------------------------------------ wood: trunks and branches share one bark shader
const barkMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: `varying vec3 vP, vN; void main(){ vP = (modelMatrix * vec4(position,1.)).xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * vec4(vP,1.); }`,
  fragmentShader: COMMON + `varying vec3 vP, vN;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  void main(){
    if (uOcc > .5) { gl_FragColor = vec4(0.,0.,0.,1.); return; }
    vec3 n = normalize(vN);
    // smooth grey beech bark, faint dark rings here and there
    float ring = smoothstep(.93, 1., h(vec2(floor(vP.y * 3.), floor(atan(vP.z, vP.x) * 4.))));
    vec3 base = mix(vec3(.30,.33,.31), vec3(.42,.44,.40), h(floor(vP.xz * 6.) + floor(vP.y * 2.)) * .5) * (1. - ring * .35);
    float sky = n.y * .5 + .5;
    vec3 c = base * mix(vec3(.03,.05,.05), vec3(.22,.30,.30), sky);
    vec3 v = normalize(uEye - vP); float rim = pow(1. - max(dot(n, v), 0.), 3.);
    c += vec3(.9,.86,.6) * rim * max(dot(n, uSun) + .2, 0.) * .3 * uLit * (1. - uNight);
    gl_FragColor = vec4(fogged(c, vP), 1.);
  }`,
});
function merge(list) {
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0;
  for (const g of list) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; g.dispose(); }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(P, 3)); m.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return m;
}
// a limb from a to b, tapering r0 -> r1
function limb(a, b, r0, r1, seg = 8) {
  const len = a.distanceTo(b), g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, true).toNonIndexed();
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  g.applyQuaternion(q); const mid = a.clone().add(b).multiplyScalar(.5); g.translate(mid.x, mid.y, mid.z); return g;
}
const TREES = [
  { x: 2.6, z: -3.9, r: .42 }, { x: -3.2, z: -2.4, r: .5 }, { x: -1.4, z: -7.5, r: .38 }, { x: 4.8, z: -8.6, r: .46 },
  { x: -5.6, z: -9.2, r: .44 }, { x: 1.2, z: -13, r: .36 }, { x: 6.5, z: -2.0, r: .52 }, { x: -6.8, z: 1.6, r: .55 },
  { x: 3.6, z: 2.6, r: .5 }, { x: -2.0, z: 4.2, r: .48 },
];
for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2 + R(-.15, .15), d = R(13, 22); TREES.push({ x: Math.cos(a) * d, z: Math.sin(a) * d - 4, r: R(.4, .6), far: 1 }); }
const wood = [], tips = [];   // tips: where the leaves gather
for (const T of TREES) {
  const lean = V(R(-.06, .06), 1, R(-.06, .06)).normalize(); let p = V(T.x, -.5, T.z); const H = R(26, 32), steps = 6;
  for (let k = 0; k < steps; k++) {
    const q = V(T.x, -.5, T.z).addScaledVector(lean, H * (k + 1) / steps).add(V(Math.sin(k * 1.7 + T.x) * .25, 0, Math.cos(k * 1.3 + T.z) * .25));
    wood.push(limb(p, q, T.r * (1 - k / steps * .8), T.r * (1 - (k + 1) / steps * .8), 14)); p = q;
  }
  const nb = 7 + Math.floor(R(0, 4));
  for (let b = 0; b < nb; b++) {
    const y = mix(T.far ? 4 : 7, H - 3, b / nb) + R(-1, 1), a = R(0, Math.PI * 2), base = V(T.x, y, T.z).addScaledVector(lean, 0);
    const dir = V(Math.cos(a), R(.6, 1.3), Math.sin(a)).normalize(), L = R(3, 6.5), end = base.clone().addScaledVector(dir, L);
    wood.push(limb(base, end, T.r * .32, .05, 7));
    for (let s = 0; s < 3; s++) {
      const from = base.clone().lerp(end, R(.4, .9)), d2 = dir.clone().add(V(R(-.8, .8), R(-.1, .5), R(-.8, .8))).normalize(), e2 = from.clone().addScaledVector(d2, R(1.4, 3));
      wood.push(limb(from, e2, .06, .02, 5)); tips.push([e2, R(1.2, 2.2), T.far ? .3 : 1]);
    }
    tips.push([end, R(1.6, 2.6), T.far ? .3 : 1]);
  }
}
// the low branch that holds the nest, reaching in front of us from the first tree
const NEST = V(.55, 4.9, -3.15);
{ const T = TREES[0], base = V(T.x, 4.35, T.z), elbow = V(1.6, 4.65, -3.5), out = V(-.6, 5.25, -2.8);
  wood.push(limb(base, elbow, .2, .13, 9), limb(elbow, NEST.clone().add(V(0, -.12, 0)), .13, .1, 9), limb(NEST.clone().add(V(0, -.12, 0)), out, .1, .04, 7));
  wood.push(limb(elbow, V(1.9, 5.8, -2.6), .06, .02, 5), limb(V(.1, 5.0, -3.0), V(-.5, 5.7, -3.6), .05, .02, 5));
  tips.push([V(1.9, 5.8, -2.6), 1.0], [V(-.6, 5.3, -2.8), .9], [V(-.5, 5.7, -3.6), .8]); }
scene.add(new THREE.Mesh(merge(wood), barkMat));

// ------------------------------------------------------------------ leaves: one instanced card each, glowing where the sun shines through
const NL = 80000, leafGeo = new THREE.PlaneGeometry(1, 1);
const leafMat = new THREE.ShaderMaterial({
  uniforms: U, side: THREE.DoubleSide,
  vertexShader: `attribute float aT; uniform float uTime; varying vec2 vUv; varying vec3 vP, vN; varying float vT;
  void main(){ vUv = uv; vT = aT; vec4 w = modelMatrix * instanceMatrix * vec4(position,1.);
    w.xyz += vec3(sin(uTime * 1.3 + w.y * .7 + aT * 6.), 0., cos(uTime * 1.1 + w.x * .6)) * .025 * smoothstep(3., 10., w.y);
    vP = w.xyz; vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * vec3(0.,0.,1.)); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: COMMON + `varying vec2 vUv; varying vec3 vP, vN; varying float vT;
  void main(){
    vec2 p = vUv - .5; float w = .30 * (1. - p.y * .55) * smoothstep(-.52, -.35, p.y);
    if (abs(p.x) > w * sqrt(max(0., 1. - pow(p.y / .5, 2.))) + .01) discard;
    if (uOcc > .5) { gl_FragColor = vec4(0.,0.,0.,1.); return; }
    vec3 dir = normalize(vP - uEye); float through = pow(max(dot(dir, uSun), 0.), 70.);
    vec3 dark = mix(vec3(.010,.028,.022), vec3(.028,.058,.026), vT), lit = mix(mix(vec3(.50,.62,.14), vec3(.80,.80,.22), vT), vec3(.95,.55,.18), uDusk * .7);
    float sky = abs(normalize(vN).y) * .5 + .3, L = (.16 + .84 * uLit) * (1. - uNight);
    vec3 c = dark * (.6 + sky * .8) * mix(1., .5, uNight) + lit * through * 1.5 * L + vec3(.10,.16,.04) * pow(max(dot(dir, uSun), 0.), 16.) * .6 * vT * L;
    c *= 1. - smoothstep(.0, .5, abs(p.x)) * .25; c += .025 * (1. - smoothstep(0., .02, abs(p.x)));
    gl_FragColor = vec4(fogged(c, vP), 1.);
  }`,
});
const leaves = new THREE.InstancedMesh(leafGeo, leafMat, NL);
{
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = V(), aT = new Float32Array(NL); let i = 0;
  const total = tips.reduce((a, t) => a + (t[2] ?? 1), 0);
  for (const [c, r, wgt = 1] of tips) for (let k = 0, per = Math.floor(NL * wgt / total); k < per && i < NL; k++, i++) {
    const u = V(R(-1, 1), R(-.5, .6), R(-1, 1)); if (u.length() > 1) { k--; i--; continue; }
    const p = c.clone().addScaledVector(u, r); e.set(R(-1.4, 1.4), R(0, 6.3), R(-1.4, 1.4)); q.setFromEuler(e);
    const sz = R(.26, .4) * (c.y < 8 ? .85 : 1.6); s.set(sz * .62, sz, sz);
    m.compose(p, q, s); leaves.setMatrixAt(i, m); aT[i] = R();
  }
  leaves.count = i; leafGeo.setAttribute('aT', new THREE.InstancedBufferAttribute(aT, 1));
}
leaves.frustumCulled = false; scene.add(leaves);

// ------------------------------------------------------------------ the nest and the three chicks, seen from below
const plain = (col, glow = 0) => new THREE.ShaderMaterial({
  uniforms: { ...U, uC: { value: new THREE.Color(col) }, uG: { value: glow } },
  vertexShader: `varying vec3 vP, vN; void main(){ vP = (modelMatrix * vec4(position,1.)).xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * vec4(vP,1.); }`,
  fragmentShader: COMMON + `uniform vec3 uC; uniform float uG; varying vec3 vP, vN;
  void main(){ if (uOcc > .5) { gl_FragColor = vec4(0.,0.,0.,1.); return; }
    vec3 n = normalize(vN), v = normalize(uEye - vP); float sky = n.y * .5 + .5, rim = pow(1. - max(dot(n, v), 0.), 2.5);
    vec3 c = (uC * mix(.35, 1.05, sky) + vec3(1.,.9,.6) * rim * (.25 + uG) + uC * uG * .4) * mix(.8, 1., uLit) * mix(1., .45, uNight);
    gl_FragColor = vec4(fogged(c, vP), 1.); }`,
});
const nest = new THREE.Group(); nest.position.copy(NEST); scene.add(nest);
{
  const twigs = [];
  for (let k = 0; k < 90; k++) {
    const a = R(0, Math.PI * 2), r = R(.2, .3), y = R(-.12, .06), a2 = a + R(.5, 1.2), r2 = r + R(-.05, .05);
    twigs.push(limb(V(Math.cos(a) * r, y, Math.sin(a) * r), V(Math.cos(a2) * r2, y + R(-.04, .04), Math.sin(a2) * r2), .014, .01, 4));
  }
  const bowl = new THREE.SphereGeometry(.27, 16, 8, 0, Math.PI * 2, Math.PI * .5, Math.PI * .5).toNonIndexed(); bowl.scale(1, .55, 1);
  twigs.push(bowl);
  nest.add(new THREE.Mesh(merge(twigs), plain('#5a4630')));
  const fluff = plain('#b8a888', .15), beak = plain('#f0b030', .5), mouth = plain('#e05a3a', .3), eye = plain('#101010');
  const chicks = [];
  for (let k = 0; k < 3; k++) {
    const c = new THREE.Group(), toEye = Math.atan2(EYE.z - NEST.z, EYE.x - NEST.x), a = toEye + (k - 1) * .62;
    c.position.set(Math.cos(a) * .28, .02, Math.sin(a) * .28); c.scale.setScalar(1.55);
    const head = new THREE.Mesh(new THREE.SphereGeometry(.085, 16, 12), fluff); c.add(head);
    const eyes = []; for (const sx of [-1, 1]) { const e2 = new THREE.Mesh(new THREE.SphereGeometry(.013, 8, 6), eye); e2.position.set(sx * .04, -.01, .07); c.add(e2); eyes.push(e2); }
    const up = new THREE.Mesh(new THREE.ConeGeometry(.034, .07, 10), beak); up.rotation.x = Math.PI * .5 + .45; up.position.set(0, -.035, .085); c.add(up);
    const lo = new THREE.Mesh(new THREE.ConeGeometry(.03, .06, 10), beak); lo.rotation.x = Math.PI * .5 + 1.25; lo.position.set(0, -.065, .07); c.add(lo);
    const gape = new THREE.Mesh(new THREE.SphereGeometry(.024, 8, 6), mouth); gape.position.set(0, -.055, .07); c.add(gape);
    nest.add(c); c.lookAt(EYE); c.rotateX(.35); c.userData = { lo, gape, eyes, lo0: lo.rotation.x, q0: c.quaternion.clone() }; chicks.push(c);
  }
  nest.userData.chicks = chicks;
}

// ------------------------------------------------------------------ mother bird: body, tail fan and two fingered wings
const bird = new THREE.Group(); scene.add(bird);
const featherMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uC: { value: new THREE.Color('#2e1c10') } }, side: THREE.DoubleSide,
  vertexShader: `varying vec3 vP; varying vec2 vQ; void main(){ vQ = position.xz; vP = (modelMatrix * vec4(position,1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP,1.); }`,
  fragmentShader: COMMON + `uniform vec3 uC; varying vec3 vP; varying vec2 vQ;
  void main(){ if (uOcc > .5) { gl_FragColor = vec4(0.,0.,0.,1.); return; }
    vec3 dir = normalize(vP - uEye); float through = pow(max(dot(dir, uSun), 0.), 8.);
    float bar = .5 + .5 * sin(length(vQ) * 46.);
    float tipw = smoothstep(.55, .8, length(vQ) / .85);
    vec3 c = (uC * (.45 + bar * .3) + vec3(.95,.62,.30) * (through * .06 + tipw * through * .5) * uLit) * mix(1., .45, uNight);
    gl_FragColor = vec4(fogged(c, vP), 1.); }`,
});
function wing(side) {
  const s = new THREE.Shape(); const f = side;
  s.moveTo(0, .1); s.quadraticCurveTo(.25 * f, .19, .6 * f, .14);
  for (let k = 0; k < 6; k++) { const x = (.64 + k * .035) * f, y = .12 - k * .055; s.lineTo(x + .2 * f, y - .015); s.lineTo(x + .03 * f, y - .04); }
  for (let k = 0; k < 6; k++) { const x = (.56 - k * .1) * f; s.lineTo(x, -.2 + k * .006); s.lineTo(x - .05 * f, -.165 + k * .01); }
  s.lineTo(0, -.1);
  const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); if (f < 0) g.scale(1, 1, 1);
  const m = new THREE.Mesh(g, featherMat); return m;
}
const wL = wing(-1), wR = wing(1); bird.add(wL, wR);
{ const body = new THREE.Mesh(new THREE.SphereGeometry(.1, 16, 12), plain('#4a3220', 0)); body.scale.set(.9, .8, 2.4); bird.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.075, 14, 10), plain('#4a3220', 0)); head.position.set(0, .02, -.27); bird.add(head);
  const t = new THREE.Shape(); t.moveTo(-.04, 0); t.lineTo(-.16, .26); t.quadraticCurveTo(0, .32, .16, .26); t.lineTo(.04, 0);
  const tg = new THREE.ShapeGeometry(t); tg.rotateX(Math.PI / 2); const tail = new THREE.Mesh(tg, featherMat); tail.position.z = .16; bird.add(tail); }
{ const bk = new THREE.Mesh(new THREE.ConeGeometry(.026, .08, 8), plain('#d8b048', .3)); bk.rotation.x = -Math.PI / 2; bk.position.set(0, .0, -.35); bird.add(bk);
  const worm = new THREE.Mesh(new THREE.TorusGeometry(.035, .011, 6, 12, Math.PI * 1.3), plain('#e07a6a', .4)); worm.position.set(.0, -.02, -.4); worm.rotation.set(.3, 0, .5); bird.add(worm); bird.userData.worm = worm; }
bird.scale.setScalar(1.25);

// ------------------------------------------------------------------ motes in the light
const NM = 900, mp = new Float32Array(NM * 3), ms = new Float32Array(NM);
for (let i = 0; i < NM; i++) { mp.set([R(-6, 6), R(2, 16), R(-12, 2)], i * 3); ms[i] = R(); }
const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3)); mg.setAttribute('aS', new THREE.BufferAttribute(ms, 1));
const motes = new THREE.Points(mg, new THREE.ShaderMaterial({
  uniforms: { ...U, uPx: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `attribute float aS; uniform float uPx; varying float vA; uniform vec3 uSun, uEye; uniform float uTime, uLit, uNight;
  void main(){ vec3 p = position + vec3(sin(uTime * .2 + aS * 30.) * .4, sin(uTime * .13 + aS * 9.) * .3, cos(uTime * .17 + aS * 20.) * .4);
    vec4 mv = viewMatrix * modelMatrix * vec4(p,1.); gl_Position = projectionMatrix * mv;
    vA = (.25 + .75 * pow(max(dot(normalize(p - uEye), uSun), 0.), 4.)) * (.4 + .6 * fract(aS * 7.)) * (.3 + .7 * uLit);
    vA = mix(vA, smoothstep(.55, 1., sin(uTime * 1.7 + aS * 40.)) * 1.4 * step(.55, fract(aS * 3.)), uNight);
    gl_PointSize = min(uPx * (1.5 + aS * 2.5) * 6. / -mv.z * (1. + uNight * 1.2), 6. * uPx); }`,
  fragmentShader: `uniform float uOcc, uNight; varying float vA; void main(){ if (uOcc > .5) discard; float d = length(gl_PointCoord - .5); gl_FragColor = vec4(mix(vec3(1.,.95,.8), vec3(.72,1.,.32), uNight) * vA * smoothstep(.5, .1, d), 1.); }`,
}));
motes.frustumCulled = false; scene.add(motes);

// ------------------------------------------------------------------ light rays: blur the bright sky toward the sun, then lay it over the picture
let W = 1, H = 1, rtMain, rtOcc, rtRay;
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); const postScene = new THREE.Scene(); postScene.add(quad); const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const rayMat = new THREE.ShaderMaterial({
  uniforms: { tOcc: { value: null }, uSunUV: { value: new THREE.Vector2() }, uAspect: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `uniform sampler2D tOcc; uniform vec2 uSunUV; varying vec2 vUv;
  void main(){ vec2 d = (vUv - uSunUV) / 72. * .96; vec2 uv = vUv - d * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233))) * 43758.5453); vec3 s = vec3(0.); float w = 1.;
    for (int i = 0; i < 72; i++) { uv -= d; s += texture2D(tOcc, uv).rgb * w; w *= .975; }
    gl_FragColor = vec4(s / 30., 1.); }`,
});
const finalMat = new THREE.ShaderMaterial({
  uniforms: { tMain: { value: null }, tRay: { value: null }, uTime: { value: 0 }, uDusk: U.uDusk, uNight: U.uNight },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `uniform sampler2D tMain, tRay; uniform float uTime, uDusk, uNight; varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
  void main(){ vec3 c = texture2D(tMain, vUv).rgb; vec3 r = texture2D(tRay, vUv).rgb;
    c += r * mix(vec3(1.,.93,.76), vec3(1.,.66,.36), uDusk) * 1.7;
    c = c / (1. + c * .18);                                   // soft shoulder
    c = mix(c, c * vec3(.86,1.,1.02), .5);                    // teal shadows, like the film
    c *= mix(vec3(1.), vec3(1.06,.88,.70), uDusk * (1. - uNight));
    c *= mix(vec3(1.), vec3(.46,.54,.76), uNight);
    float v = smoothstep(1.1, .3, length((vUv - .5) * vec2(1., 1.1))); c *= mix(.45, 1., v);
    c += (h(vUv * 911. + uTime) - .5) * .018;
    gl_FragColor = vec4(pow(max(c, 0.), vec3(1. / 2.2)), 1.); }`,
});

function size() {
  const dpr = Math.min(devicePixelRatio || 1, 2); W = Math.round(innerWidth * dpr); H = Math.round(innerHeight * dpr);
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); canvas.style.width = innerWidth + 'px'; canvas.style.height = innerHeight + 'px';
  const a = innerWidth / innerHeight; camera.aspect = a; camera.fov = a < 1 ? 74 : 52; camera.updateProjectionMatrix();
  for (const r of [rtMain, rtOcc, rtRay]) r && r.dispose();
  rtMain = new THREE.WebGLRenderTarget(W, H, { samples: 4 });
  rtOcc = new THREE.WebGLRenderTarget(W >> 1, H >> 1); rtRay = new THREE.WebGLRenderTarget(W >> 1, H >> 1);
  motes.material.uniforms.uPx.value = H / 900;
}
addEventListener('resize', size); size();

// ------------------------------------------------------------------ where we look
const LOOK = V(.15, 11.5, -5.2);
function look() { camera.position.copy(EYE); camera.lookAt(innerWidth < innerHeight ? LOOK : V(.15, 10.5, -6.4)); camera.updateMatrixWorld(); }
function spot(p) { look(); const v = p.clone().project(camera); return [(v.x * .5 + .5) * innerWidth, (.5 - v.y * .5) * innerHeight]; }

// ------------------------------------------------------------------ the mother: circling, leaving, coming home, feeding, keeping them warm
const sm = (t) => t * t * (3 - 2 * t), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const PERCH = NEST.clone().add(V(-.36, .3, .06)), COVER = NEST.clone().add(V(0, .32, .08)), FAR = V(4, 38, -26), HIGH = V(.9, 9.2, -5.6);   // seen from below, she has to sit a little high and in front, or the branch hides her
const AWAY = V(NEST.x - EYE.x, 0, NEST.z - EYE.z).normalize();   // from us toward the nest, along the ground
const chicks = nest.userData.chicks, chickAt = (k) => chicks[k].getWorldPosition(V());
const B = { mode: 'loop', u: 0, from: V(), lean: 0, k: -1 };
const M4 = new THREE.Matrix4();
/** A bird overhead, flying along f with her belly toward us. */
function bellyUp(p, f) { const up = p.clone().sub(EYE).normalize(); up.addScaledVector(f, -up.dot(f)).normalize(); const x = up.clone().cross(f.clone().negate()); return new THREE.Quaternion().setFromRotationMatrix(M4.makeBasis(x, up, f.clone().negate())); }
/** Sitting level, head toward a point. */
function sitting(p, toward) { const f = toward.clone().sub(p); f.y = 0; f.normalize(); const up = V(0, 1, 0), x = up.clone().cross(f.clone().negate()); return new THREE.Quaternion().setFromRotationMatrix(M4.makeBasis(x, up, f.clone().negate())); }
function orbit(t, c, r) { const ang = t * .22 + 1.0; return [V(c.x + Math.cos(ang) * r * 1.4, c.y + Math.sin(ang * 2) * .2, c.z + Math.sin(ang) * r * .9), V(-Math.sin(ang + .1) * 1.4, 0, Math.cos(ang + .1) * .9).normalize(), ang]; }
const bez = (a, b, c, d, u) => { const v = 1 - u; return a.clone().multiplyScalar(v * v * v).addScaledVector(b, 3 * v * v * u).addScaledVector(c, 3 * v * u * u).addScaledVector(d, u * u * u); };
const C1 = V(3.4, 10, -6.5), C2 = PERCH.clone().add(V(1.5, 1.0, -.9));
function poseBird(t) {
  let p, q, s = 1.25, fold = 0, flare = 0, droop = 0, bank = 0, flap = Math.sin(t * 5) * .5 * (.5 + .5 * Math.sin(t * .7));
  bird.visible = B.mode !== 'away'; if (!bird.visible) return;
  if (B.mode === 'loop' || B.mode === 'leave') {
    const [o, f, ang] = orbit(t, V(.6, 7.6, -4.4), 1); p = o; q = bellyUp(p, f); bank = Math.sin(ang) * .12;
    if (B.mode === 'leave') { const u = sm(B.u); p.lerp(FAR, u * u); s = 1.25 * (1 - u * .4); flap = Math.sin(t * 9) * .6; }
  } else if (B.mode === 'high') {
    const [o, f, ang] = orbit(t * 1.3, HIGH, 1.5), u = sm(B.u); p = FAR.clone().lerp(o, u); q = bellyUp(p, u < 1 ? o.clone().sub(FAR).normalize().lerp(f, u).normalize() : f); bank = Math.sin(ang) * .15;
  } else if (B.mode === 'fly') {
    const u = B.u, e = sm(u); p = bez(B.from, C1, C2, PERCH, e);
    const f = bez(B.from, C1, C2, PERCH, Math.min(1, e + .01)).sub(p); if (f.lengthSq() < 1e-8) f.copy(AWAY); f.normalize();
    q = bellyUp(p, f).slerp(sitting(PERCH, NEST), sm(clamp((u - .76) / .24, 0, 1)));
    s = 1.25 + .2 * sm(clamp((u - .55) / .45, 0, 1)); flap = u < .62 ? Math.sin(t * 8) * .6 : Math.sin(t * 3) * .12;
    flare = .55 * sm(clamp((u - .8) / .1, 0, 1)); fold = sm(clamp((u - .93) / .07, 0, 1));
  } else if (B.mode === 'perch') {
    p = PERCH.clone(); const at = B.k >= 0 ? chickAt(B.k) : NEST; if (B.lean > 0) p.lerp(at.clone().add(V(0, .16, 0)), .42 * B.lean); q = sitting(p, at); s = 1.45; fold = 1;
  } else {   // 'cover'
    const u = sm(B.u); p = PERCH.clone().lerp(COVER, u); p.y += Math.sin(u * Math.PI) * .25; q = sitting(PERCH, NEST).slerp(sitting(COVER, COVER.clone().sub(AWAY)), u); s = 1.45; fold = 1 - u; droop = u;
  }
  bird.position.copy(p); bird.quaternion.copy(q); if (bank) bird.rotateZ(bank); if (B.mode === 'perch' && B.lean > 0) bird.rotateX(-.55 * B.lean); bird.scale.setScalar(s);
  const fz = mix(mix(flap * .6 + .08, -.9, flare), .14, fold);
  wL.rotation.z = mix(fz, .8, droop); wR.rotation.z = -wL.rotation.z; wL.scale.x = wR.scale.x = mix(mix(1, .3, fold), .85, droop);
  bird.userData.worm.visible = S.worm > 0 && (B.mode === 'perch' || (B.mode === 'fly' && B.u > .3));
}

// ------------------------------------------------------------------ the story's state
const S = { cloud: .45, dusk: 0, night: 0, cheep: [-9, -9, -9], full: [0, 0, 0], sleep: 0, worm: 0 };
let time = 0, tale = null, rest = null, over = false, rounds = 0;
const cover = () => !tale && !over;
const lit = () => .26 + .74 * sm(clamp((S.cloud - .05) / .2, 0, 1));
function poseChicks(t) {
  for (const [k, c] of chicks.entries()) {
    const ud = c.userData, a = time - S.cheep[k], ch = a >= 0 && a < 1.3 ? Math.sin(a / 1.3 * Math.PI) : 0, awake = 1 - S.sleep;
    c.position.y = .02 + Math.max(0, Math.sin(t * 6 + k * 2)) * .02 * awake * (S.full[k] ? .4 : 1) + ch * .035 * Math.abs(Math.sin(a * 22));
    ud.gape.scale.setScalar(1 + ch * 1.1); ud.lo.rotation.x = ud.lo0 + ch * .55;
    c.quaternion.copy(ud.q0); c.rotateX(-ch * .25 + S.sleep * .3);
    for (const e of ud.eyes) e.scale.y = Math.max(.12, 1 - S.sleep);
  }
}

// ------------------------------------------------------------------ words, and things to press
const $ = (id) => document.getElementById(id);
const line = $('say'); let hush = 0; function say(text, s = 0) { line.textContent = text; line.classList.add('on'); hush = s; } const quiet = () => { line.classList.remove('on'); hush = 0; };
let goal = null, patience = 0, wait = .6;
function* press(at, w = 1.0) { goal = at; patience = 0; wait = w; yield () => !goal; sound.pop(); }
function* tween(T, f) { let t = 0, was = time; while (t < 1) { t = Math.min(1, t + (time - was) / T); was = time; f(t); yield .001; } }
const NESTAT = () => NEST.clone().add(V(0, .05, .1)), SUNAT = () => EYE.clone().addScaledVector(SUN, 60), BIRDAT = () => bird.position.clone(), CHICK = (k) => () => chickAt(k);
function* feed(k, line2) {
  B.k = k; yield* tween(.55, (t) => { B.lean = sm(t); }); S.cheep[k] = time; S.worm--; sound.feed(k); say(line2);
  yield .5; yield* tween(.6, (t) => { B.lean = 1 - sm(t); }); S.full[k] = 1; B.k = -1;
}
function reset() { Object.assign(S, { cloud: .45, dusk: 0, night: 0, cheep: [-9, -9, -9], full: [0, 0, 0], sleep: 0, worm: 0 }); Object.assign(B, { mode: 'loop', u: 0, lean: 0, k: -1 }); }
function* tell() {
  over = false; const again = rounds++ > 0, skip = again ? 0 : +(Q.get('act') || 0); $('title').classList.add('gone'); goal = null; reset(); sound.song(1);
  if (skip < 1) {
    B.mode = 'leave'; sound.wings(6); say('鸟妈妈飞出去找虫子了。'); yield* tween(2.8, (t) => { B.u = t; }); B.mode = 'away';
    say('三只小鸟在窝里，等呀等。'); yield 2.8;
    say('小鸟饿了，点点鸟窝。'); yield* press(NESTAT); S.cheep = [time, time + .15, time + .3]; sound.cheep(3);
    say('叽叽！叽叽！妈妈快回来！'); yield 2.8;
    say('一朵云飘过来，遮住了太阳。'); yield* tween(3.0, (t) => { S.cloud = mix(.45, 0, sm(t)); });
    say('林子里一下子暗了。点点太阳，请云让一让。'); yield* press(SUNAT); sound.shine(); sound.song(2);
    say('阳光一道一道照下来。'); yield* tween(2.6, (t) => { S.cloud = mix(0, .45, sm(t)); }); yield 1.0;
  } else { B.mode = 'away'; sound.song(2); }
  if (skip < 2) {
    B.mode = 'high'; B.u = 0; S.worm = 3; say('看，光里飞来一只鸟！'); yield* tween(3.0, (t) => { B.u = t; });
    say('是鸟妈妈吗？点点她。'); yield* press(BIRDAT); sound.call(); yield .5; S.cheep = [time, time + .2, time + .1]; sound.cheep(3);
    say('是妈妈！她转着圈飞下来。'); B.from = bird.position.clone(); B.mode = 'fly'; B.u = 0; sound.wings(10); yield* tween(5.0, (t) => { B.u = t; });
    B.mode = 'perch'; sound.land(); sound.song(3); say('鸟妈妈回家了！她叼回来三条小虫。'); yield 3.0;
    say('先喂喂哪一只？点它。'); yield* press(CHICK(2)); yield* feed(2, '啊呜！');
    say('再喂喂这一只。'); yield* press(CHICK(1)); yield* feed(1, '啊呜！');
    say('最小的那只，嘴张得最大。'); yield* press(CHICK(0)); yield* feed(0, '啊呜！');
    say('大家都吃饱了。'); yield 2.4;
  } else { B.mode = 'perch'; S.full = [1, 1, 1]; sound.song(3); }
  say('太阳下山了，光变成了金色。'); yield* tween(5.5, (t) => { S.dusk = sm(t); });
  say('点点鸟妈妈，天要黑了。'); yield* press(BIRDAT); sound.hush(); B.mode = 'cover'; B.u = 0; yield* tween(1.6, (t) => { B.u = t; });
  say('鸟妈妈张开翅膀，把小鸟盖得暖暖的。'); yield* tween(3.6, (t) => { S.night = sm(t); S.sleep = sm(clamp(t * 1.4 - .3, 0, 1)); });
  say('萤火虫亮起来了。晚安，小鸟。'); sound.chime(); yield 3.4; sound.song(0); over = true; quiet(); yield .4; $('again').hidden = false;
}
const begin = () => { tale = tell(); rest = null; };
function on_(dt) { if (!tale) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tale.next(); if (r.done) tale = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); begin(); });
const mark = $('ring'), auto = Q.has('auto');
function step(dt) {
  time += dt; patience += dt; if (hush > 0 && (hush -= dt) <= 0) quiet(); on_(dt);
  if (auto) { if (!tale && !over && time > 2) begin(); if (goal && patience > 1.4) goal = null; }
  U.uTime.value = time; finalMat.uniforms.uTime.value = time; U.uCloud.value = S.cloud; U.uLit.value = lit(); U.uDusk.value = S.dusk; U.uNight.value = S.night;
  poseBird(time); poseChicks(time);
  sound.dark(S.night); sound.tick();
  const gl = goal && patience > wait ? goal() : null; mark.classList.toggle('on', !!gl); if (gl) { const [x, y] = spot(gl); mark.style.transform = `translate(${x}px,${y}px)`; }
}
function draw() {
  look();
  const sp = EYE.clone().addScaledVector(SUN, 100).project(camera); rayMat.uniforms.uSunUV.value.set(sp.x * .5 + .5, sp.y * .5 + .5);
  // pass 1: the bright sky behind black shapes; pass 2: blur it toward the sun
  U.uOcc.value = 1; renderer.setRenderTarget(rtOcc); renderer.render(scene, camera);
  U.uOcc.value = 0; quad.material = rayMat; rayMat.uniforms.tOcc.value = rtOcc.texture; renderer.setRenderTarget(rtRay); renderer.render(postScene, postCam);
  renderer.setRenderTarget(rtMain); renderer.render(scene, camera);
  quad.material = finalMat; finalMat.uniforms.tMain.value = rtMain.texture; finalMat.uniforms.tRay.value = rtRay.texture; renderer.setRenderTarget(null); renderer.render(postScene, postCam);
}

// ------------------------------------------------------------------ a finger
function tap(cx, cy) {
  if (cover()) { begin(); return; }
  const far = (p) => { const [a, b] = spot(p); return Math.hypot(cx - a, cy - b); }, near = Math.max(64, Math.min(innerWidth, innerHeight) * .18);
  if (goal && far(goal()) < near) { goal = null; return; }
  for (const k of [0, 1, 2]) if (far(chickAt(k)) < 30 && S.sleep < .5) { S.cheep[k] = time; sound.cheep(1); return; }
  if (bird.visible && far(bird.position) < 50) { sound.call(.6); return; }
}
canvas.addEventListener('pointerup', (e) => tap(e.clientX, e.clientY));
const button = $('note'); let offNow = false; function toggle() { offNow = !offNow; sound.wake(); sound.mute(offNow); button.classList.toggle('off', offNow); button.setAttribute('aria-pressed', String(!offNow)); } button.addEventListener('click', toggle);
addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) toggle(); if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && document.activeElement?.tagName !== 'BUTTON') { sound.wake(); if (cover()) begin(); else goal = null; } });

let last = 0;
function loop(now) {
  requestAnimationFrame(loop); const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now;
  if (STILL && window.__FRAME__ >= 2 && !tale) return;   // a still picture of the cover: draw it and rest
  step(STILL && !tale ? 0 : dt); draw(); window.__FRAME__ = (window.__FRAME__ || 0) + 1;
}
if (STILL) time = 4;
await document.fonts.load('24px Book', '鸟').catch(() => {});
requestAnimationFrame(loop);
window.__WALK__ = { step, draw, renderer, info: renderer.info, begin, sound, S, B, spot: (...a) => spot(Array.isArray(a[0]) ? V(...a[0]) : V(...a)), get goal() { const g = goal && patience > wait ? goal() : null; return g ? [g.x, g.y, g.z] : null; }, get over() { return over; }, get said() { return line.classList.contains('on') ? line.textContent : ''; } };
