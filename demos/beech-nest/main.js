// 鸟妈妈回家 — lying under tall beeches, looking up: sunlight comes down through the leaves in long rays,
// a nest sits on a low branch with three chicks peeking over the rim, and their mother glides home through the light.
import * as THREE from 'three';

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
  uFog: { value: new THREE.Color('#1c3836') }, uHaze: { value: new THREE.Color('#a8c0b0') },
};
const COMMON = /* glsl */`
uniform vec3 uSun, uEye, uFog, uHaze; uniform float uOcc, uTime;
vec3 fogged(vec3 c, vec3 wp) {
  vec3 d = wp - uEye; float dist = length(d); vec3 dir = d / dist;
  float f = 1. - exp(-dist * .022);
  vec3 fc = mix(uFog, uHaze, pow(max(dot(dir, uSun), 0.), 40.));
  return mix(c, fc, f * .7);
}`;

// ------------------------------------------------------------------ sky
const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: U,
  vertexShader: `varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position,1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP,1.); }`,
  fragmentShader: COMMON + `varying vec3 vP;
  void main(){
    vec3 dir = normalize(vP - uEye); float d = max(dot(dir, uSun), 0.);
    vec3 c = mix(vec3(.46,.62,.62), vec3(.92,.94,.84), smoothstep(.7, 1., d));
    c += vec3(1.,.96,.84) * (pow(d, 60.) * .9 + smoothstep(.9975, .9992, d) * 2.);
    if (uOcc > .5) c = vec3(1.,.95,.82) * (pow(d, 18.) * 1.5 + smoothstep(.996, .999, d) * 3. + .03);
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
    c += vec3(.9,.86,.6) * rim * max(dot(n, uSun) + .2, 0.) * .3;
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
    vec3 dark = mix(vec3(.010,.028,.022), vec3(.028,.058,.026), vT), lit = mix(vec3(.50,.62,.14), vec3(.80,.80,.22), vT);
    float sky = abs(normalize(vN).y) * .5 + .3;
    vec3 c = dark * (.6 + sky * .8) + lit * through * 1.5 + vec3(.10,.16,.04) * pow(max(dot(dir, uSun), 0.), 16.) * .6 * vT;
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
    vec3 c = uC * mix(.35, 1.05, sky) + vec3(1.,.9,.6) * rim * (.25 + uG) + uC * uG * .4;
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
    for (const sx of [-1, 1]) { const e2 = new THREE.Mesh(new THREE.SphereGeometry(.013, 8, 6), eye); e2.position.set(sx * .04, -.01, .07); c.add(e2); }
    const up = new THREE.Mesh(new THREE.ConeGeometry(.034, .07, 10), beak); up.rotation.x = Math.PI * .5 + .45; up.position.set(0, -.035, .085); c.add(up);
    const lo = new THREE.Mesh(new THREE.ConeGeometry(.03, .06, 10), beak); lo.rotation.x = Math.PI * .5 + 1.25; lo.position.set(0, -.065, .07); c.add(lo);
    const gape = new THREE.Mesh(new THREE.SphereGeometry(.024, 8, 6), mouth); gape.position.set(0, -.055, .07); c.add(gape);
    nest.add(c); c.lookAt(EYE); c.rotateX(.35); chicks.push(c);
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
    vec3 c = uC * (.45 + bar * .3) + vec3(.95,.62,.30) * (through * .06 + tipw * through * .5);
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
bird.scale.setScalar(1.25);

// ------------------------------------------------------------------ motes in the light
const NM = 900, mp = new Float32Array(NM * 3), ms = new Float32Array(NM);
for (let i = 0; i < NM; i++) { mp.set([R(-6, 6), R(2, 16), R(-12, 2)], i * 3); ms[i] = R(); }
const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3)); mg.setAttribute('aS', new THREE.BufferAttribute(ms, 1));
const motes = new THREE.Points(mg, new THREE.ShaderMaterial({
  uniforms: { ...U, uPx: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `attribute float aS; uniform float uPx; varying float vA; uniform vec3 uSun, uEye; uniform float uTime;
  void main(){ vec3 p = position + vec3(sin(uTime * .2 + aS * 30.) * .4, sin(uTime * .13 + aS * 9.) * .3, cos(uTime * .17 + aS * 20.) * .4);
    vec4 mv = viewMatrix * modelMatrix * vec4(p,1.); gl_Position = projectionMatrix * mv;
    vA = (.25 + .75 * pow(max(dot(normalize(p - uEye), uSun), 0.), 4.)) * (.4 + .6 * fract(aS * 7.));
    gl_PointSize = min(uPx * (1.5 + aS * 2.5) * 6. / -mv.z, 5. * uPx); }`,
  fragmentShader: `uniform float uOcc; varying float vA; void main(){ if (uOcc > .5) discard; float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1.,.95,.8) * vA * smoothstep(.5, .1, d), 1.); }`,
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
  uniforms: { tMain: { value: null }, tRay: { value: null }, uTime: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `uniform sampler2D tMain, tRay; uniform float uTime; varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
  void main(){ vec3 c = texture2D(tMain, vUv).rgb; vec3 r = texture2D(tRay, vUv).rgb;
    c += r * vec3(1.,.93,.76) * 1.7;
    c = c / (1. + c * .18);                                   // soft shoulder
    c = mix(c, c * vec3(.86,1.,1.02), .5);                    // teal shadows, like the film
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

// ------------------------------------------------------------------ the picture: where we look, where the mother flies
const LOOK = V(.15, 11.5, -5.2);
function frame(t) {
  U.uTime.value = t; finalMat.uniforms.uTime.value = t;
  const a = innerWidth / innerHeight;
  camera.position.copy(EYE); camera.lookAt(a < 1 ? LOOK : V(.15, 10.5, -6.4));
  // the mother glides a slow loop in the light, then (later) comes down to the nest
  const ang = t * .22 + 1.0, c = V(.6, 7.6, -4.4), p = V(c.x + Math.cos(ang) * 1.4, c.y + Math.sin(ang * 2) * .2, c.z + Math.sin(ang) * .9);
  bird.position.copy(p);
  { // she flies along her loop with her belly toward us, the way a bird overhead is seen
    const f = V(-Math.sin(ang + .1) * 1.4, 0, Math.cos(ang + .1) * .9).normalize(), up = p.clone().sub(EYE).normalize();
    up.addScaledVector(f, -up.dot(f)).normalize(); const x = up.clone().cross(f.clone().negate());
    bird.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, f.clone().negate())); bird.rotateZ(Math.sin(ang) * .12); }
  const flap = Math.sin(t * 5) * .5 * (.5 + .5 * Math.sin(t * .7)); wL.rotation.z = flap * .6 + .08; wR.rotation.z = -flap * .6 - .08;
  for (const [k, ch] of nest.userData.chicks.entries()) ch.position.y = .02 + Math.max(0, Math.sin(t * 6 + k * 2)) * .02;
  const sp = EYE.clone().addScaledVector(SUN, 100).project(camera); rayMat.uniforms.uSunUV.value.set(sp.x * .5 + .5, sp.y * .5 + .5);
  // pass 1: the bright sky behind black shapes; pass 2: blur it toward the sun
  U.uOcc.value = 1; renderer.setRenderTarget(rtOcc); renderer.render(scene, camera);
  U.uOcc.value = 0; quad.material = rayMat; rayMat.uniforms.tOcc.value = rtOcc.texture; renderer.setRenderTarget(rtRay); renderer.render(postScene, postCam);
  renderer.setRenderTarget(rtMain); renderer.render(scene, camera);
  quad.material = finalMat; finalMat.uniforms.tMain.value = rtMain.texture; finalMat.uniforms.tRay.value = rtRay.texture; renderer.setRenderTarget(null); renderer.render(postScene, postCam);
}
let t0 = performance.now();
function loop(now) {
  const t = STILL ? 4 : (now - t0) / 1000;
  frame(t); window.__FRAME__ = (window.__FRAME__ || 0) + 1;
  if (STILL && window.__FRAME__ >= 2) return;   // a still picture: draw it and rest
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
