// 海上的大个子 — a stormy night at sea: a gentle giant built from shipwreck timber and stone stands in the waves,
// half a broken boat on his head and an orange gem in his chest; a child in a white raincoat waits on the nearest post.
// The storm puts his heart out. The child hops across the posts and gives it a little of the lantern's light; he wakes,
// lifts the child up, and lights the way home for a little boat that is lost. Then the clouds open and he sleeps, still glowing.
import * as THREE from 'three';
import * as sound from './sound.js';

const Q = new URLSearchParams(location.search);
const STILL = Q.has('still');
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let seed = 11; const R = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };

// ------------------------------------------------------------------ renderer, camera, light
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: STILL });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
const scene = new THREE.Scene();
const FOG = new THREE.Color('#0d1c2e');
scene.fog = new THREE.FogExp2(FOG, 0.028);
const camera = new THREE.PerspectiveCamera(46, 1, .1, 300);

const hemi = new THREE.HemisphereLight('#6a8ab8', '#0a1422', 1.25); scene.add(hemi);
const moon = new THREE.DirectionalLight('#9ab8dc', 1.5); moon.position.set(-6, 12, 8); scene.add(moon);
const GIANT = V(0, 0, -5);
const CORE = V(0, 3.1, -3.85);
const coreLight = new THREE.PointLight('#ff9a3c', 26, 16, 1.6); coreLight.position.copy(CORE).add(V(0, 0, .6)); scene.add(coreLight);
const KID = V(1.25, 1.02, 4.1);
const lantern = new THREE.PointLight('#ffcf70', 1.6, 4, 1.8); scene.add(lantern);
const flash = new THREE.DirectionalLight('#cfe0ff', 0); flash.position.set(4, 20, -10); scene.add(flash);
const fill = new THREE.DirectionalLight('#8ea4cc', .5); fill.position.set(3, 5, 10); scene.add(fill);

const MOON = V(-.298, .326, -.897).normalize();
moon.position.copy(MOON).multiplyScalar(14);
const U = { uTime: { value: 0 }, uFlash: { value: 0 }, uCore: { value: CORE }, uCoreK: { value: 1 }, uFog: { value: FOG }, uSea: { value: 1 }, uRain: { value: 1 }, uClear: { value: 0 }, uMoon: { value: MOON } };

// ------------------------------------------------------------------ painted textures (made here, no image files)
function canvasTex(w, h, paint, repeat = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 4;
  return t;
}
const plank = canvasTex(256, 256, (g, w, h) => {
  const rows = 6;
  for (let i = 0; i < rows; i++) {
    const y = i * h / rows, l = 34 + R(-6, 6);
    g.fillStyle = `hsl(${24 + R(-4, 4)} ${30 + R(-6, 6)}% ${l}%)`; g.fillRect(0, y, w, h / rows);
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(20,12,6,${R(.05, .16)})`; g.fillRect(R(0, w), y + R(0, h / rows), R(20, 90), R(1, 2)); }
    g.fillStyle = 'rgba(10,6,3,.7)'; g.fillRect(0, y, w, 3);
    const nx = R(0, w); g.fillRect(nx, y, 3, h / rows);
    g.fillStyle = 'rgba(30,24,18,.8)'; for (const x of [nx - 10, nx + 13]) { g.beginPath(); g.arc(x, y + h / rows / 2, 2.4, 0, 7); g.fill(); }
  }
  for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(70,110,80,${R(.06, .2)})`; g.beginPath(); g.arc(R(0, w), R(0, h), R(3, 14), 0, 7); g.fill(); }
});
const stone = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#4e5a66'; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 900; k++) { const l = R(26, 50); g.fillStyle = `hsla(${210 + R(-10, 10)},${R(6, 14)}%,${l}%,${R(.15, .4)})`; g.beginPath(); g.arc(R(0, w), R(0, h), R(2, 10), 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(16,20,26,.55)'; g.lineWidth = 2;
  for (let k = 0; k < 14; k++) { g.beginPath(); let x = R(0, w), y = R(0, h); g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += R(-30, 30); y += R(-30, 30); g.lineTo(x, y); } g.stroke(); }
  for (let k = 0; k < 50; k++) { g.fillStyle = `rgba(80,120,70,${R(.1, .3)})`; g.beginPath(); g.arc(R(0, w), R(0, h), R(4, 16), 0, 7); g.fill(); }
});
const glowTex = canvasTex(128, 128, (g, w) => {
  const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, w);
});
glowTex.colorSpace = THREE.NoColorSpace;

const wood = new THREE.MeshStandardMaterial({ map: plank, roughness: .85, color: '#c8b8a8' });
const wetWood = new THREE.MeshStandardMaterial({ map: plank, roughness: .55, color: '#a89888' });
const rock = new THREE.MeshStandardMaterial({ map: stone, roughness: .9, color: '#a8b8cc', flatShading: true });
const moss = new THREE.MeshStandardMaterial({ color: '#3f6a3a', roughness: 1, flatShading: true });
const weedMat = new THREE.MeshStandardMaterial({ color: '#2f6b3e', roughness: .8, side: THREE.DoubleSide });
const iron = new THREE.MeshStandardMaterial({ color: '#3a3d42', roughness: .6, metalness: .6 });
const glow = (color, size, op = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(size); return s; };

// ------------------------------------------------------------------ sky: storm clouds that light up with lightning
const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
  vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.); }`,
  fragmentShader: `uniform float uTime, uFlash, uClear; uniform vec3 uFog, uMoon; varying vec3 vD;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * n(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
  void main(){
    vec3 d = normalize(vD); float up = clamp(d.y, 0., 1.);
    vec3 c = mix(vec3(.07,.13,.21), vec3(.02,.04,.09), pow(up, .6));
    vec2 p = d.xz / (d.y + .25) * 1.6 + vec2(uTime * .03, uTime * .012);
    float cl = fbm(p); float cl2 = fbm(p * 2.1 + 3.);
    vec3 cloud = mix(vec3(.10,.17,.26), vec3(.24,.32,.42), cl2);
    // when the storm is over, stars come out between the last clouds
    vec2 sp = d.xz / (d.y + .3) * 110.; float st = step(.994, h(floor(sp))) * smoothstep(.05, .3, d.y) * (.5 + .5 * sin(uTime * 2. + h(floor(sp) + 3.) * 30.));
    c += vec3(.8,.85,1.) * st * uClear * .9;
    float cover = smoothstep(.38 + uClear * .3, .75 + uClear * .3, cl) * (1. - uClear * .55);
    c = mix(c, cloud * (1. - uClear * .25), cover * smoothstep(-.05, .2, d.y));
    // the moon: a soft patch behind the clouds, and when they open, a round bright moon
    float m = max(dot(d, uMoon), 0.);
    c += vec3(.35,.45,.6) * pow(m, 30.) * (1. - cover * .7) * (.8 - uClear * .35) + vec3(.3,.36,.5) * pow(m, 400.) * uClear * .8;
    c += vec3(1., .96, .84) * smoothstep(.9997, .99978, m) * mix(.3, .95, uClear) * (1. - cover * (1. - uClear) * .8);
    c += vec3(.55,.62,.8) * uFlash * (.25 + cl2 * .8) * smoothstep(-.1, .3, d.y);
    c = mix(uFog * (1. + uFlash * .6), c, smoothstep(-.02, .16, d.y));
    gl_FragColor = vec4(c, 1.);
  }`,
}));
sky.frustumCulled = false; scene.add(sky);

// ------------------------------------------------------------------ the sea
const WAVES = [[1, .25, .2, .75], [.6, .9, .14, 1.2], [-.4, 1, .09, 2.1], [.9, -.5, .05, 3.6], [.2, .7, .03, 5.8]];
const seaGeo = new THREE.PlaneGeometry(160, 160, 260, 260); seaGeo.rotateX(-Math.PI / 2);
const sea = new THREE.Mesh(seaGeo, new THREE.ShaderMaterial({
  uniforms: U, fog: false,
  vertexShader: `uniform float uTime, uSea; varying vec3 vP; varying vec3 vN; varying float vH;
  const int NW = ${WAVES.length};
  vec4 W[NW] = vec4[NW](${WAVES.map((w) => `vec4(${w.map((x) => x.toFixed(3)).join(',')})`).join(',')});
  void main(){
    vec3 p = position; float hgt = 0.; vec2 g = vec2(0.);
    float fade = (1. - smoothstep(30., 70., length(p.xz))) * uSea;
    for (int i = 0; i < NW; i++){ vec2 dir = normalize(W[i].xy); float k = W[i].w, a = W[i].z * fade;
      float ph = dot(dir, p.xz) * k + uTime * sqrt(9.8 * k) * .55; hgt += a * sin(ph); g += a * k * cos(ph) * dir; }
    p.y += hgt; vH = hgt; vN = normalize(vec3(-g.x, 1., -g.y));
    vP = (modelMatrix * vec4(p, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
  fragmentShader: `uniform float uTime, uFlash, uCoreK, uClear; uniform vec3 uCore, uFog, uMoon; varying vec3 vP; varying vec3 vN; varying float vH;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
  void main(){
    vec3 V = normalize(cameraPosition - vP);
    vec2 q = vP.xz * 1.7 + uTime * vec2(.3, .5);
    vec3 N = normalize(vN + vec3(n(q) - .5, 0., n(q + 9.) - .5) * .35);
    float fr = pow(1. - max(dot(N, V), 0.), 4.);
    vec3 deep = vec3(.015, .05, .09), shallow = vec3(.05, .16, .22);
    vec3 c = mix(deep, shallow, smoothstep(-.3, .35, vH));
    c += vec3(.10, .15, .24) * fr;
    // the gem's light lies on the water as a warm path
    vec3 L = uCore - vP; float dl = length(L); L /= dl;
    float sp = pow(max(dot(reflect(-L, N), V), 0.), 24.);
    c += vec3(1., .55, .2) * (sp * 1.6 + .35 / (1. + dl * dl * .1)) * uCoreK;
    c += vec3(.5, .62, .8) * pow(max(dot(reflect(-uMoon, N), V), 0.), 60. + uClear * 140.) * (.6 - uClear * .15);
    float fn = n(vP.xz * 2.2 + uTime * .4) * .6 + n(vP.xz * 6.1 - uTime * .3) * .4;
    float foam = smoothstep(.2, .34, vH + (fn - .5) * .3) * smoothstep(.45, .75, fn) * (1. - uClear * .6);
    c = mix(c, vec3(.55, .65, .72), foam * .6);
    c += vec3(.4, .5, .65) * uFlash * (.2 + fr);
    float dist = length(vP - cameraPosition);
    c = mix(c, uFog, 1. - exp(-dist * .026));
    gl_FragColor = vec4(c, 1.);
  }`,
}));
scene.add(sea);
function waveAt(x, z, t) {
  let y = 0;
  for (const [dx, dz, a, k] of WAVES) { const l = Math.hypot(dx, dz); y += a * Math.sin((dx / l * x + dz / l * z) * k + t * Math.sqrt(9.8 * k) * .55); }
  return y * U.uSea.value;
}

// ------------------------------------------------------------------ helpers for building blocky things
function blockGeo(w, h, d, taper = 1, jitter = .04) {
  const g = new THREE.BoxGeometry(w, h, d, 2, 2, 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), t = (y / h + .5);
    const k = 1 + (taper - 1) * t;
    p.setX(i, p.getX(i) * k + R(-jitter, jitter)); p.setZ(i, p.getZ(i) * k + R(-jitter, jitter)); p.setY(i, y + R(-jitter, jitter));
  }
  g.computeVertexNormals(); return g;
}
function add(parent, geo, mat, pos, rot = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.rotation.set(...rot); parent.add(m); return m;
}
const weeds = [];
function weed(parent, pos, len = 1, rotY = 0) {
  const g = new THREE.PlaneGeometry(.26, len, 1, 6); g.translate(0, -len / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = -y / len; p.setX(i, p.getX(i) * Math.max(0, 1 - t * t) + Math.sin(y * 4) * .05); p.setZ(i, t * t * .12); }
  const m = add(parent, g, weedMat, pos, [0, rotY, 0]); m.userData.ph = R(0, 6); weeds.push(m); return m;
}
const barnGeo = new THREE.TorusGeometry(.07, .03, 4, 6);
const barnMat = new THREE.MeshStandardMaterial({ color: '#dcdcd4', roughness: .8, flatShading: true });
function barnacles(parent, center, size, n) {
  for (let i = 0; i < n; i++) {
    const m = add(parent, barnGeo, barnMat, [center[0] + R(-size[0], size[0]), center[1] + R(-size[1], size[1]), center[2]], [0, 0, R(0, 1)]);
    m.scale.setScalar(R(.6, 1.4));
  }
}

// ------------------------------------------------------------------ the giant
const giant = new THREE.Group(); giant.position.copy(GIANT); giant.scale.setScalar(.9); scene.add(giant);
const body = new THREE.Group(); giant.add(body);
add(body, blockGeo(3.2, 3.6, 2.1, 1.18, .06), rock, [0, 2.9, 0]);
// ship ribs across the belly, and a plank chest plate around the gem
for (let i = 0; i < 4; i++) add(body, blockGeo(3.0 - i * .1, .28, .2, 1, .02), wetWood, [0, 1.6 + i * .42, 1.06 + i * .01], [0, 0, R(-.06, .06)]);
const plate = add(body, blockGeo(1.7, 1.7, .3, 1, .03), rock, [0, 3.45, 1.1], [0, 0, Math.PI / 4]);
const frameMat = new THREE.MeshStandardMaterial({ color: '#5a6270', roughness: .5, metalness: .5 });
for (let i = 0; i < 4; i++) {
  const a = i * Math.PI / 2;
  const bar = add(body, new THREE.BoxGeometry(1.32, .2, .2), frameMat, [Math.cos(a + Math.PI / 4) * .56, 3.45 + Math.sin(a + Math.PI / 4) * .56, 1.3], [0, 0, a - Math.PI / 4]);
  add(body, new THREE.SphereGeometry(.08, 8, 6), new THREE.MeshStandardMaterial({ color: '#c08840', roughness: .4, metalness: .7 }), [Math.cos(a) * .8, 3.45 + Math.sin(a) * .8, 1.36]);
}
const gem = add(body, new THREE.BoxGeometry(.95, .95, .14), new THREE.MeshStandardMaterial({ color: '#ffc050', emissive: '#ff9a28', emissiveIntensity: 2.2, roughness: .35 }), [0, 3.45, 1.3], [0, 0, Math.PI / 4]);
const gemGlow = glow('#ff9a40', 4.2, .9); gemGlow.position.set(0, 3.45, 1.6); body.add(gemGlow);
const gemGlow2 = glow('#ffd080', 1.4, 1); gemGlow2.position.set(0, 3.45, 1.7); body.add(gemGlow2);
barnacles(body, [-1, 1.8, 1.07], [.5, .4], 14); barnacles(body, [1.1, 4.1, 1.07], [.4, .3], 10);
// head, brow, glowing eyes and jaw
const head = new THREE.Group(); head.position.set(0, 5.35, .05); body.add(head);
add(head, blockGeo(1.9, 1.45, 1.6, .94, .05), rock, [0, 0, 0]);
add(head, blockGeo(2.0, .3, .5, 1, .03), rock, [0, .38, .62]);
add(head, blockGeo(1.5, .45, 1.3, 1, .03), rock, [0, -.78, .18]);
const eyeMat = new THREE.MeshStandardMaterial({ color: '#ffe080', emissive: '#ffc840', emissiveIntensity: 3 });
const eyes = [-.43, .43].map((x) => {
  const e = add(head, new THREE.BoxGeometry(.42, .2, .08), eyeMat, [x, .08, .81]);
  const g = glow('#ffcc50', 1.1, .8); g.position.set(x, .08, .95); head.add(g); e.userData.glow = g; return e;
});
// half a broken boat for a hat, with two snapped masts like antlers
const hat = new THREE.Group(); hat.position.set(0, .95, 0); hat.rotation.set(0, 0, -.08); head.add(hat);
const hull = add(hat, blockGeo(2.7, .55, 1.25, 1.2, .03), wetWood, [0, 0, 0]);
add(hat, blockGeo(.6, .5, .9, .8, .02), wetWood, [1.55, .22, 0], [0, 0, .5]);
add(hat, new THREE.BoxGeometry(2.9, .08, 1.45), wood, [0, .3, 0]);
for (const [x, a, l] of [[-.6, .35, 1.9], [.55, -.4, 1.5]]) {
  const mast = add(hat, new THREE.CylinderGeometry(.06, .09, l, 6), wood, [x, .3 + l / 2 * Math.cos(a), 0], [0, 0, a]);
  add(mast, new THREE.CylinderGeometry(.04, .04, .9, 5), wood, [0, l * .25, 0], [0, 0, Math.PI / 2 - a * .3]);
  const sail = add(mast, new THREE.PlaneGeometry(.55, .6, 3, 3), new THREE.MeshStandardMaterial({ color: '#9a9080', roughness: 1, side: THREE.DoubleSide }), [.3, l * .05, .02]);
  const sp = sail.geometry.attributes.position; for (let i = 0; i < sp.count; i++) sp.setZ(i, R(-.06, .06) + (sp.getY(i) < -.2 ? R(-.15, .1) : 0));
}
// shoulders and arms, hands resting in the sea
const arms = [-1, 1].map((s) => {
  const arm = new THREE.Group(); arm.position.set(s * 2.05, 4.3, 0); body.add(arm);
  add(arm, blockGeo(1.5, 1.25, 1.5, .9, .05), rock, [s * .25, 0, 0]);
  add(arm, blockGeo(1.05, 1.9, 1.05, .9, .05), rock, [s * .55, -1.35, .1], [0, 0, s * .12]);
  add(arm, blockGeo(1.15, 1.7, 1.15, 1.08, .05), wetWood, [s * .75, -2.95, .55], [-.35, 0, s * .05]);
  const fist = add(arm, blockGeo(1.45, 1.15, 1.4, 1, .07), rock, [s * .8, -4.05, 1.0]);
  add(arm, new THREE.BoxGeometry(1.2, .2, 1.2), moss, [s * .25, .66, 0]);
  weed(arm, [s * .9, -.5, .76], 1.1); weed(arm, [s * .3, -.6, .76], .8, .3); weed(arm, [s * .7, -2.2, .7], 1.2, -.2);
  barnacles(arm, [s * .8, -3.8, 1.71], [.4, .3], 9);
  const perch = new THREE.Object3D(); perch.position.set(s * .8, -3.46, 1.0); arm.add(perch);   // where a child can stand on the fist
  return { arm, fist, perch };
});
// a chain hanging from the right wrist down into the water
const linkGeo = new THREE.TorusGeometry(.13, .04, 6, 10);
for (let i = 0; i < 12; i++) {
  const t = i / 11, x = 2.9 + t * .9, y = 1.2 - t * 1.6 + Math.sin(t * 3) * .2, z = .9 + t * .5;
  add(body, linkGeo, iron, [x, y, z], [0, i % 2 ? Math.PI / 2 : 0, .9]);
}
weed(head, [-.7, -.9, .7], 1.0); weed(body, [-.9, 4.75, 1.08], 1.6, .1); weed(body, [.8, 4.7, 1.08], 1.3, -.1); weed(body, [-1.6, 3.2, 1.0], 1.1); weed(head, [.5, -.95, .75], .7, .4); weed(body, [-1.3, 4.5, 1.05], 1.4); weed(body, [1.4, 4.2, 1.06], 1.0, .2); weed(body, [.2, 2.4, 1.2], .9);
// rocks around his waist where the waves break
for (let i = 0; i < 9; i++) {
  const a = R(-.6, 3.7), r = R(1.6, 3.4);
  const m = add(giant, new THREE.DodecahedronGeometry(R(.4, .9), 0), rock, [Math.cos(a) * r, R(-.2, .2), Math.sin(a) * r * .6 + .5], [R(0, 3), R(0, 3), R(0, 3)]);
  m.scale.y = R(.5, .9);
}

// ------------------------------------------------------------------ the posts the child hops across
const capMat = new THREE.MeshStandardMaterial({ color: '#a8b4c0', roughness: .8, flatShading: true });
const POSTS = [[1.25, 4.1, .78], [-.45, 3.0, .95], [.7, 1.6, .62], [-.95, .45, 1.05], [-.1, -.9, .72]];
const posts = POSTS.map(([x, z, top], i) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.set(R(-.05, .05), R(0, 3), R(-.06, .06)); scene.add(g);
  const h = top + 2.5;
  add(g, blockGeo(.62, h, .62, 1, .02), wetWood, [0, top - h / 2, 0]);
  add(g, blockGeo(.78, .16, .78, 1, .025), capMat, [0, top + .02, 0]);
  add(g, new THREE.BoxGeometry(.68, .1, .68), new THREE.MeshStandardMaterial({ color: '#8a4a2a', roughness: .8 }), [0, top - .45, 0]);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + R(-.3, .3); weed(g, [Math.sin(a) * .4, top - .04, Math.cos(a) * .4], R(.35, .65), a); }
  barnacles(g, [R(-.1, .1), top - .7, .32], [.15, .2], 3);
  g.userData.top = top;
  return g;
});

// ------------------------------------------------------------------ the child in a white raincoat with a red scarf
const kid = new THREE.Group(); kid.position.copy(KID); kid.rotation.y = -.8; kid.scale.setScalar(1.45); scene.add(kid);
const coat = new THREE.MeshStandardMaterial({ color: '#e8ecee', roughness: .5 });
const red = new THREE.MeshStandardMaterial({ color: '#c8302a', roughness: .7 });
add(kid, new THREE.ConeGeometry(.17, .36, 10), coat, [0, .2, 0]);
add(kid, new THREE.CylinderGeometry(.045, .05, .12, 6), new THREE.MeshStandardMaterial({ color: '#3a2a22' }), [-.06, .02, 0]);
add(kid, new THREE.CylinderGeometry(.045, .05, .12, 6), new THREE.MeshStandardMaterial({ color: '#3a2a22' }), [.06, .02, 0]);
add(kid, new THREE.SphereGeometry(.11, 12, 10), new THREE.MeshStandardMaterial({ color: '#f0c8a8', roughness: .8 }), [0, .46, .01]);
const hood = add(kid, new THREE.SphereGeometry(.132, 16, 10, Math.PI * .68, Math.PI * 1.64, 0, Math.PI * .68), coat, [0, .47, -.012], [-.18, 0, 0]);
for (const x of [-.04, .04]) add(kid, new THREE.SphereGeometry(.017, 6, 4), new THREE.MeshBasicMaterial({ color: '#1a1210' }), [x, .475, .104]);
add(kid, new THREE.SphereGeometry(.02, 6, 4), new THREE.MeshBasicMaterial({ color: '#f09080' }), [.07, .44, .085]);
add(kid, new THREE.SphereGeometry(.02, 6, 4), new THREE.MeshBasicMaterial({ color: '#f09080' }), [-.07, .44, .085]);
add(kid, new THREE.TorusGeometry(.1, .035, 6, 12), red, [0, .36, 0], [Math.PI / 2, 0, 0]);
const scarf = add(kid, new THREE.BoxGeometry(.06, .2, .02), red, [.08, .3, -.1], [.4, 0, -.3]);
const lamp = new THREE.Group(); lamp.position.set(.21, .14, .08); kid.add(lamp);
add(lamp, new THREE.CylinderGeometry(.002, .002, .12, 3), iron, [0, .06, 0]);
add(lamp, new THREE.BoxGeometry(.08, .1, .08), new THREE.MeshStandardMaterial({ color: '#ffe0a0', emissive: '#ffb040', emissiveIntensity: 2.5 }), [0, -.03, 0]);
const lampGlow = glow('#ffc060', .8, .75); lamp.add(lampGlow); lampGlow.position.y = -.03;

// ------------------------------------------------------------------ far away: a lighthouse and a little boat that has lost its way
const tower = new THREE.Group(); tower.position.set(4.6, 0, -42); tower.scale.setScalar(.85); scene.add(tower);
add(tower, new THREE.DodecahedronGeometry(3, 0), rock, [0, -.8, 0]).scale.y = .5;
add(tower, new THREE.CylinderGeometry(.7, 1.05, 6, 10), new THREE.MeshStandardMaterial({ color: '#d8d4cc', roughness: .8 }), [0, 3.4, 0]);
for (const y of [2.2, 4.4]) add(tower, new THREE.CylinderGeometry(.92 - y * .05, .97 - y * .05, .7, 10), red, [0, y, 0]);
add(tower, new THREE.CylinderGeometry(.55, .55, .6, 10), new THREE.MeshStandardMaterial({ color: '#fff2c0', emissive: '#ffe090', emissiveIntensity: 2 }), [0, 6.7, 0]);
add(tower, new THREE.ConeGeometry(.75, .6, 10), red, [0, 7.3, 0]);
const towerGlow = glow('#ffe8a0', 5, .7); towerGlow.position.y = 6.7; tower.add(towerGlow);
const beamGeo = new THREE.ConeGeometry(1.3, 20, 20, 1, true); beamGeo.translate(0, -10, 0); beamGeo.rotateZ(Math.PI / 2);
const beam = add(tower, beamGeo, new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  vertexShader: `varying float vL; varying vec3 vN, vV; void main(){ vL = clamp(position.x / 20., 0., 1.); vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `varying float vL; varying vec3 vN, vV; void main(){ float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.5); gl_FragColor = vec4(vec3(1., .94, .7) * .16 * (1. - vL) * (1. - vL) * edge, 1.); }`,
}), [0, 6.7, 0]);
const boat = new THREE.Group(); boat.scale.setScalar(1.5); scene.add(boat);
const paint = new THREE.MeshStandardMaterial({ color: '#2f6a8a', roughness: .7 });
add(boat, blockGeo(1.7, .42, .66, 1.25, .02), paint, [0, .12, 0]);
add(boat, new THREE.BoxGeometry(1.9, .07, .86), wood, [0, .36, 0]);
add(boat, blockGeo(.36, .3, .5, .9, .01), paint, [.86, .3, 0], [0, 0, .35]);
add(boat, new THREE.BoxGeometry(.5, .38, .5), new THREE.MeshStandardMaterial({ color: '#e8e0d0', roughness: .8 }), [-.35, .58, 0]);
add(boat, new THREE.BoxGeometry(.62, .07, .62), red, [-.35, .8, 0]);
add(boat, new THREE.BoxGeometry(.04, .14, .3), new THREE.MeshStandardMaterial({ color: '#ffe8a8', emissive: '#ffc860', emissiveIntensity: 2 }), [-.1, .6, 0]);
add(boat, new THREE.CylinderGeometry(.03, .035, 1.3, 5), wood, [.3, 1.0, 0]);
const sailor = new THREE.Group(); sailor.position.set(.45, .4, .05); boat.add(sailor);
add(sailor, new THREE.ConeGeometry(.12, .32, 8), new THREE.MeshStandardMaterial({ color: '#f0c030', roughness: .6 }), [0, .16, 0]);
add(sailor, new THREE.SphereGeometry(.08, 10, 8), new THREE.MeshStandardMaterial({ color: '#f0c8a8', roughness: .8 }), [0, .38, 0]);
add(sailor, new THREE.CylinderGeometry(.05, .14, .07, 10), new THREE.MeshStandardMaterial({ color: '#f0c030', roughness: .6 }), [0, .45, 0]);
const boatLamp = add(boat, new THREE.BoxGeometry(.1, .12, .1), new THREE.MeshStandardMaterial({ color: '#ffe0a0', emissive: '#ffb040', emissiveIntensity: 2.5 }), [.3, 1.55, 0]);
const boatGlow = glow('#ffd070', 1.6, .9); boatGlow.position.set(.3, 1.55, 0); boat.add(boatGlow);
// the way the lost boat comes home along the giant's light: from far out on the left to the posts
const BOAT_PATH = new THREE.QuadraticBezierCurve3(V(-9.5, 0, -9), V(-7.5, 0, -.5), V(-3.2, 0, 1.4));

// ------------------------------------------------------------------ the heart's light thrown across the sea, like a lighthouse
const heartBeamGeo = new THREE.ConeGeometry(2.2, 1, 24, 1, true); heartBeamGeo.translate(0, -.5, 0); heartBeamGeo.rotateX(-Math.PI / 2);
const heartBeam = new THREE.Mesh(heartBeamGeo, new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { uK: { value: 0 } },
  vertexShader: `varying float vL; varying vec3 vN, vV; void main(){ vL = clamp(position.z, 0., 1.); vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform float uK; varying float vL; varying vec3 vN, vV; void main(){ float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.3); gl_FragColor = vec4(vec3(1., .66, .3) * .75 * uK * pow(1. - vL * .85, 1.6) * edge, 1.); }`,
}));
heartBeam.visible = false; scene.add(heartBeam);
const spark = new THREE.Group(); scene.add(spark); spark.visible = false;
const sparks = [0, 1, 2, 3].map((i) => { const g = glow(i ? '#ffc060' : '#fff0c0', i ? .6 - i * .1 : .9, i ? .7 - i * .15 : 1); spark.add(g); return g; });
const spray = [];
for (let i = 0; i < 40; i++) { const g = glow('#cfe0f0', .22, 0); g.material.blending = THREE.NormalBlending; scene.add(g); spray.push({ g, v: V(), life: 0 }); }
function splash(at, n = 24, up = 3) { let k = 0; for (const p of spray) { if (p.life > 0) continue; p.g.position.copy(at); p.v.set(R(-1.4, 1.4), R(up * .5, up), R(-1.4, 1.4)); p.life = 1; if (++k >= n) break; } }

// ------------------------------------------------------------------ white water where the waves break around things
const foamTex = canvasTex(128, 128, (g, w) => {
  g.filter = 'blur(1.5px)';
  for (let k = 0; k < 160; k++) {
    const a = R(0, 6.283), r = w * (.3 + R(-.08, .14));
    g.fillStyle = `rgba(255,255,255,${R(.25, .7)})`; g.beginPath(); g.arc(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r, R(3, 8), 0, 7); g.fill();
  }
});
foamTex.colorSpace = THREE.NoColorSpace;
const foams = [];
function foam(x, z, r) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 3, r * 3), new THREE.MeshBasicMaterial({ map: foamTex, color: '#b8ccd8', transparent: true, opacity: .7, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0, z); m.userData.ph = R(0, 6); scene.add(m); foams.push(m); return m;
}
for (const [x, z] of POSTS) foam(x, z, .42);
for (const s of [-1, 1]) foam(GIANT.x + s * 2.6 * .9, GIANT.z + 1.0, 1.0);
foam(GIANT.x, GIANT.z + .6, 1.9);

// ------------------------------------------------------------------ rain
const RAIN = 2600;
const rainGeo = new THREE.BufferGeometry();
const rp = new Float32Array(RAIN * 2 * 3), rs = new Float32Array(RAIN * 2);
for (let i = 0; i < RAIN; i++) {
  const x = R(-14, 14), y = R(0, 16), z = R(-16, 12);
  rp.set([x, y, z, x, y, z], i * 6); rs[i * 2] = 0; rs[i * 2 + 1] = 1;
}
rainGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rainGeo.setAttribute('tip', new THREE.BufferAttribute(rs, 1));
const rain = new THREE.LineSegments(rainGeo, new THREE.ShaderMaterial({
  uniforms: U, transparent: true, depthWrite: false, fog: false,
  vertexShader: `uniform float uTime; attribute float tip; varying float vA;
  void main(){ vec3 p = position; p.y = mod(p.y - uTime * 14., 16.); p.x += p.y * .18 + tip * .07; p.y += tip * .45;
    vec4 mv = viewMatrix * vec4(p, 1.); vA = (1. - tip * .7) * clamp(1. - (-mv.z) / 26., 0., 1.); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform float uFlash, uRain; varying float vA; void main(){ gl_FragColor = vec4(vec3(.62,.72,.85) + uFlash * .4, vA * .38 * uRain); }`,
}));
rain.frustumCulled = false; scene.add(rain);

// ------------------------------------------------------------------ where the camera stands for each part of the story
// [eye, look, fov] for a tall phone and for a wide screen
const SHOTS = {
  wide: { p: [V(2.6, 2.4, 12.2), V(-.2, 3.4, -3), 56], l: [V(4.6, 2.6, 13.5), V(-.8, 3.6, -3), 38] },
  posts: { p: [V(2.4, 2.8, 11), V(-.2, 2.6, -2.4), 56], l: [V(4.2, 2.8, 12.5), V(-.6, 3.2, -2.6), 38] },
  near: { p: [V(1.6, 3.4, 9.6), V(-.4, 3.5, -3), 56], l: [V(3.4, 3.4, 11.2), V(-.8, 3.7, -3), 38] },
  boat: { p: [V(3.6, 3.4, 14.2), V(-5.2, 2.4, -5), 64], l: [V(3.4, 3.2, 14.5), V(-3.6, 2.8, -4), 42] },
};
const EYE = V(), LOOK = V(), eyeNow = V(), lookNow = V(); let fovNow = 56, shot = 'wide', snap = true;
let tall = true;
function size() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  camera.aspect = w / h; tall = w < h; snap = true;
}
addEventListener('resize', size); size();

// ------------------------------------------------------------------ the story's state
const S = {
  heart: 1,       // how bright the gem is
  eyes: 1,        // eyes open
  awake: 1,       // head up
  lean: 0,        // bending forward to reach the posts
  reach: 0,       // how far the left hand has come to the posts (0: resting in the sea)
  lift: 0,        // and then up, to in front of his face
  look: 0,        // head turned toward the boat
  beam: 0,        // the light thrown to the boat
  boat: 0,        // how far along its way home the boat is
  lost: 1,        // the boat's lamp blinking for help
  storm: 1,       // 1: rain, waves, lightning; 0: calm and clear
  post: 0, hop: null, onHand: false, face: -.8,   // where the child is
  spark: -1,      // the lantern's light on its way to the gem
};
const HOME = () => ({ heart: 1, eyes: 1, awake: 1, lean: 0, reach: 0, lift: 0, look: 0, beam: 0, boat: 0, lost: 1, storm: 1, post: 0, hop: null, onHand: false, face: -.8, spark: -1 });
const postTop = (i) => V(POSTS[i][0], POSTS[i][2] + .02, POSTS[i][1]);
const gemAt = () => gem.getWorldPosition(V());
const lampAt = () => lamp.getWorldPosition(V());
const perchAt = () => arms[0].fist.getWorldPosition(V()).add(V(0, .66, 0));
const boatAt = () => boat.position.clone().add(V(0, .9, 0));
// the left arm swings from the shoulder so that the fist points where it should
const ARM0 = arms[0].fist.position.clone().normalize();
const qArm = new THREE.Quaternion(), qReach = new THREE.Quaternion(), qLift = new THREE.Quaternion();
function aim(q, world) {
  const a = arms[0].arm; const sh = a.getWorldPosition(V());
  const to = world.clone().sub(sh); body.updateMatrixWorld(); const inv = new THREE.Matrix4().copy(body.matrixWorld).invert();
  to.transformDirection(inv); q.setFromUnitVectors(ARM0, to.normalize());
}

// ------------------------------------------------------------------ the loop
let time = 0, nextBolt = 2.5, boltOn = true;
function step(dt) {
  time += dt; U.uTime.value = time; patience += dt;
  if (hush > 0 && (hush -= dt) <= 0) quiet();
  on_(dt);
  // lightning: two quick flashes now and then, and thunder after; none once the storm is over
  const since = time - nextBolt;
  let f = 0; if (since > 0) { f = Math.max(0, 1 - since * 7) + Math.max(0, .7 - Math.abs(since - .28) * 9); if (since > .7) { nextBolt = time + R(6, 11); if (boltOn) sound.thunder(R(.4, 1)); } }
  if (!boltOn || S.storm < .5) f = 0;
  U.uFlash.value = f; flash.intensity = f * 3;
  U.uSea.value = .35 + .65 * S.storm; U.uRain.value = S.storm; U.uClear.value = 1 - S.storm;
  hemi.intensity = 1.25 + (1 - S.storm) * .15; moon.intensity = 1.5 + (1 - S.storm) * .5; fill.intensity = .45 + 1.0 * (1 - S.heart);
  sound.weather(S.storm);
  // the giant breathes; his heart and eyes glow as bright as they are lit
  const breathe = Math.sin(time * (.6 + .2 * S.awake));
  body.position.y = breathe * .04;
  body.rotation.x = S.lean * .42;
  head.rotation.x = (1 - S.awake) * .32 - S.lean * .15; head.rotation.y = S.look * .5; head.rotation.z = Math.sin(time * .5) * .03 * S.awake;
  gem.rotation.y = Math.sin(time * .7) * .08;
  const pulse = .85 + .15 * Math.sin(time * 2.2);
  gem.material.emissiveIntensity = .12 + 2.1 * S.heart; gem.material.color.setRGB(.45 + .55 * S.heart, .4 + .35 * S.heart, .3 + .01 * S.heart);
  gemGlow.material.opacity = .75 * pulse * S.heart; gemGlow2.material.opacity = S.heart; coreLight.intensity = 24 * pulse * S.heart; U.uCoreK.value = S.heart;
  eyeMat.emissiveIntensity = .05 + 2.95 * S.eyes; for (const e of eyes) e.userData.glow.material.opacity = .8 * S.eyes;
  eyeMat.color.setRGB(.25 + .75 * S.eyes, .22 + .66 * S.eyes, .2 + .3 * S.eyes);
  // the left hand: out to the posts, then up to his face
  aim(qReach, V(-.75, .1, -1.7)); aim(qLift, V(-2.1, 2.7, -1.6));
  qArm.identity().slerp(qReach, S.reach).slerp(qLift, S.lift); arms[0].arm.quaternion.copy(qArm);
  for (const w of weeds) w.rotation.z = Math.sin(time * 1.4 + w.userData.ph) * .18;
  scarf.rotation.z = -.3 + Math.sin(time * 9) * .25 * (.4 + .6 * S.storm);
  // the child: on a post, in the air between two, or standing on the giant's hand
  giant.updateMatrixWorld(true);
  if (S.hop) { const { a, b, t } = S.hop; const p = a.clone().lerp(b, t); p.y += Math.sin(Math.PI * t) * (.9 + Math.abs(b.y - a.y) * .5); kid.position.copy(p); }
  else if (S.onHand) kid.position.copy(perchAt());
  else kid.position.copy(postTop(S.post));
  const turn = ((S.face - kid.rotation.y) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI; kid.rotation.y += turn * Math.min(1, dt * 8);
  lamp.rotation.z = Math.sin(time * 2.4) * .2 * (.4 + .6 * S.storm);
  lamp.getWorldPosition(lantern.position);
  // the lantern's light flying to the gem
  if (S.spark >= 0) {
    spark.visible = true; const a = lampAt(), b = gemAt().add(V(0, 0, .2));
    sparks.forEach((g, i) => { const t = Math.max(0, S.spark - i * .05); const p = a.clone().lerp(b, t); p.y += Math.sin(Math.PI * t) * 1.2; p.x += Math.sin(t * 9) * .15 * (1 - t); g.position.copy(p); });
  } else spark.visible = false;
  // the boat: lost out in the dark, then home along the light
  const bp = BOAT_PATH.getPoint(S.boat), bt = BOAT_PATH.getTangent(Math.min(.999, S.boat));
  boat.position.set(bp.x, waveAt(bp.x, bp.z, time) * .6 + .05, bp.z);
  boat.rotation.set(0, Math.atan2(-bt.z, bt.x) * (S.boat > .98 ? 1 : 1), Math.sin(time * 1.3) * .12 * (.4 + .6 * S.storm));
  const blink = S.lost ? (Math.sin(time * 5) > .2 ? 1 : .15) : 1; boatGlow.material.opacity = .9 * blink; boatLamp.material.emissiveIntensity = 2.5 * blink;
  sailor.rotation.z = S.lost ? 0 : Math.max(0, Math.sin(time * 6)) * .3;
  if (S.beam > 0) {
    heartBeam.visible = true; const g = gemAt().add(V(0, 0, .25)); heartBeam.position.copy(g); const to = boatAt(); heartBeam.lookAt(to);
    heartBeam.scale.set(1, 1, g.distanceTo(to) * 1.15); heartBeam.material.uniforms.uK.value = S.beam * pulse;
  } else heartBeam.visible = false;
  beam.rotation.y = time * .5;
  for (const f of foams) { f.position.y = waveAt(f.position.x, f.position.z, time) + .03; f.rotation.z = time * .1 + f.userData.ph; f.material.opacity = (.55 + .2 * Math.sin(time * 1.7 + f.userData.ph)) * (.4 + .6 * S.storm); }
  for (const p of spray) { if (p.life <= 0) { p.g.material.opacity = 0; continue; } p.life -= dt * .9; p.v.y -= 9.8 * dt; p.g.position.addScaledVector(p.v, dt); p.g.material.opacity = Math.max(0, p.life) * .8; if (p.g.position.y < -.2) p.life = 0; }
  // the camera moves gently to each part of the story
  const [e, l, fv] = SHOTS[shot][tall ? 'p' : 'l']; const k = snap ? 1 : Math.min(1, dt * 1.4); snap = false;
  eyeNow.lerp(e, k); lookNow.lerp(l, k); fovNow += (fv - fovNow) * k;
  drag += (dragTo - drag) * Math.min(1, dt * 4);
  if (auto && !tale && !over && time > 2) begin();
  if (auto && goal && patience > 1.4) goal = null;
  const gl = goal && patience > wait ? spotOf(goal()) : null; mark.classList.toggle('on', !!gl); if (gl) mark.style.transform = `translate(${gl[0]}px,${gl[1]}px)`;
  sound.play();
}
function draw() {
  camera.fov = fovNow; camera.updateProjectionMatrix();
  camera.position.copy(eyeNow).sub(lookNow).applyAxisAngle(V(0, 1, 0), drag * .16).add(lookNow);
  camera.lookAt(lookNow); camera.updateMatrixWorld();
  renderer.render(scene, camera);
}
/** Where a point in the world shows on the screen. */
function spotOf(p) { const v = p.clone().project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }

// ------------------------------------------------------------------ the story
const $ = (id) => document.getElementById(id);
const line = $('say'); let hush = 0;
function say(text, s = 0) { line.textContent = text; line.classList.add('on'); hush = s; }
const quiet = () => line.classList.remove('on');
let tale = null, rest = null, over = false, rounds = 0;
let goal = null, patience = 0, wait = .6;
function* press(at, w = 1.0) { goal = at; patience = 0; wait = w; yield () => !goal; sound.pop(); }
function* tween(T, f) { let t = 0, was = time; while (t < 1) { t = Math.min(1, t + (time - was) / T); was = time; f(t); yield .001; } }
const ease = (t) => t * t * (3 - 2 * t);
function* hop(to, onHand = false) {
  const a = kid.position.clone(); const b = onHand ? perchAt() : postTop(to);
  S.face = Math.atan2(b.x - a.x, b.z - a.z); sound.hop(); S.hop = { a, b, t: 0 };
  yield* tween(.62, (t) => { S.hop.t = t; if (onHand) S.hop.b = perchAt(); });
  S.hop = null; S.onHand = onHand; if (!onHand) S.post = to; sound.land(); splash(kid.position.clone(), 6, 1.4);
}
const faceGiant = () => { const p = kid.position; S.face = Math.atan2(-p.x, GIANT.z - p.z); };
const faceCamera = () => { const p = kid.position; S.face = Math.atan2(camera.position.x - p.x, camera.position.z - p.z); };

function* tell() {
  over = false; const again = rounds++ > 0; const skip = again ? 0 : +(Q.get('act') || 0);
  $('title').classList.add('gone'); goal = null; Object.assign(S, HOME()); boltOn = true; shot = 'wide';
  sound.song(1); sound.weather(1);
  if (skip < 1) {
    say('暴风雨的夜里，海上站着一个大个子。'); yield 3.2;
    say('轰隆隆！'); nextBolt = time; boltOn = true; yield .25; sound.thunder(1.2);
    yield* tween(1.8, (t) => { S.heart = Math.max(0, 1 - t * 1.2) * (t < .8 ? .6 + .4 * Math.sin(t * 40) : 1); S.eyes = 1 - ease(t); S.awake = 1 - ease(t); });
    S.heart = 0; sound.fizz(); sound.song(1, true);
    say('雨把他心里的光浇灭了，他睡着了。'); yield 3.2;
    say('提着灯的小孩说：我去把光送给他。'); faceGiant(); shot = 'posts'; yield 3.0;
    for (const [i, line_] of [[1, '点点下一根木桩，跳过去。'], [2, '再跳一根。']]) { say(line_); yield* press(() => postTop(i)); yield* hop(i); yield .3; }
    say('哗——一个大浪打过来！'); splash(postTop(2).add(V(.4, -.4, .4)), 30, 4); sound.wave(); yield 1.0;
    say('小孩抓紧了灯，站得稳稳的。'); yield 2.2;
    for (const [i, line_] of [[3, '跳！'], [4, '最后一根！']]) { say(line_); yield* press(() => postTop(i), .8); yield* hop(i); yield .3; }
    faceGiant();
  } else { S.heart = 0; S.eyes = 0; S.awake = 0; S.post = 4; shot = 'posts'; faceGiant(); sound.song(1, true); }
  if (skip < 2) {
    say('点点大个子的心，把灯里的光送给他。'); yield* press(gemAt);
    sound.spark(); S.spark = 0; yield* tween(1.3, (t) => { S.spark = t; }); S.spark = -1;
    sound.ignite(); yield* tween(2.2, (t) => { S.heart = ease(t) * (1 + .3 * Math.sin(t * 30) * (1 - t)); });
    S.heart = 1; sound.song(1);
    say('他的心亮起来了！'); yield 1.6;
    sound.rumble(); yield* tween(2.0, (t) => { S.eyes = ease(Math.min(1, t * 1.4)); S.awake = ease(t); });
    say('大个子醒了。'); sound.voice(); yield 2.4;
    say('他弯下腰，把手伸过来。'); shot = 'near'; sound.water(); yield* tween(2.4, (t) => { S.lean = ease(t); S.reach = ease(t); });
    say('点点他的手，跳上去。'); yield* press(() => perchAt());
    yield* hop(0, true); faceGiant();
    sound.rumble(.6); sound.water(); yield* tween(2.6, (t) => { S.lean = 1 - ease(t); S.lift = ease(t); });
    say('大个子把小孩托到胸前，轻轻地说：谢谢你。'); sound.voice(); sound.song(2); yield 3.4;
  } else { S.heart = 1; S.eyes = 1; S.awake = 1; S.lift = 1; S.reach = 1; S.onHand = true; shot = 'near'; faceGiant(); sound.song(2); }
  if (skip < 3) {
    say('看，远处有一条小船迷路了。'); shot = 'boat'; sound.horn(); yield 3.0;
    say('点点小船，给它照照路。'); yield* press(boatAt);
    sound.beam(); yield* tween(1.6, (t) => { S.look = ease(t); S.beam = ease(t); });
    S.lost = 0; sound.horn(); say('大个子心里的光，照亮了回家的路。'); sound.song(3);
    yield* tween(7.0, (t) => { S.boat = ease(t); S.look = 1 - .7 * ease(Math.max(0, t - .4) / .6); });
    say('小船回来了！船上的人挥挥手。'); sound.horn(); yield 2.8;
    yield* tween(1.4, (t) => { S.beam = 1 - t; S.look = .3 * (1 - t); });
  } else { S.boat = 1; S.lost = 0; sound.song(3); }
  shot = 'wide';
  say('点点天上的乌云，让月亮出来。'); yield* press(() => camera.position.clone().addScaledVector(MOON, 60), 1.2);
  sound.clear(); boltOn = false; yield* tween(4.0, (t) => { S.storm = 1 - ease(t); });
  say('雨停了，月亮出来了。'); yield 2.8;
  say('大个子把小孩送回木桩上。'); sound.water(); yield* tween(2.4, (t) => { S.lift = 1 - ease(t); S.lean = ease(t) * .9; });
  yield* hop(4); shot = 'posts'; yield .2;
  yield* tween(2.0, (t) => { S.lean = .9 * (1 - ease(t)); S.reach = 1 - ease(t); });
  say('小孩一根一根跳回来，回头挥挥手。'); yield* hop(3); yield .15; yield* hop(2); faceCamera(); sound.giggle(); yield 1.6;
  sound.song(1, true); say('晚安，大个子。'); yield* tween(3.0, (t) => { S.eyes = 1 - ease(t); S.awake = 1 - ease(t) * .6; S.heart = 1 - .3 * ease(t); });
  say('他睡着了，心里的光一直亮着。'); sound.chime(); yield 3.6;
  sound.song(0); over = true; quiet(); yield .4; $('again').hidden = false;
}
const begin = () => { tale = tell(); rest = null; };
function on_(dt) { if (!tale) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tale.next(); if (r.done) tale = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); begin(); });
const mark = $('ring'), auto = Q.has('auto');

// ------------------------------------------------------------------ a finger: tap to go on, drag a little to look around
let drag = 0, dragTo = 0, down = null, moved = 0;
canvas.addEventListener('pointerdown', (e) => { down = e.clientX; moved = 0; });
addEventListener('pointermove', (e) => { if (down !== null) { const d = e.clientX - down; moved += Math.abs(d); dragTo = Math.max(-1, Math.min(1, dragTo + d / innerWidth * 2)); down = e.clientX; } });
canvas.addEventListener('pointerup', (e) => { down = null; if (moved < 12) tap(e.clientX, e.clientY); });
function tap(cx, cy) {
  if (!tale && !over) { begin(); return; }
  const near = Math.max(64, Math.min(innerWidth, innerHeight) * .16); const far = (p) => { const [a, b] = spotOf(p); return Math.hypot(cx - a, cy - b); };
  if (goal && far(goal()) < near) { goal = null; return; }
  if (far(gemAt()) < near * .8) { sound.hum(); return; }
  if (far(kid.position.clone().add(V(0, .5, 0))) < near * .6) { sound.giggle(); return; }
  if (far(boatAt()) < near * .7) { sound.horn(); return; }
}
const button = $('note'); let offNow = false; function toggle() { offNow = !offNow; sound.wake(); sound.mute(offNow); button.classList.toggle('off', offNow); button.setAttribute('aria-pressed', String(!offNow)); } button.addEventListener('click', toggle);
addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) toggle(); if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && document.activeElement?.tagName !== 'BUTTON') { sound.wake(); if (!tale && !over) begin(); else goal = null; } });

let last = performance.now();
function frame(t) { const dt = Math.min(.05, (t - last) / 1000); last = t; step(dt); draw(); if (!STILL) requestAnimationFrame(frame); window.__FRAME__ = (window.__FRAME__ || 0) + 1; }
await document.fonts.load('24px Book', '海').catch(() => {});
if (STILL) { for (let i = 0; i < 60; i++) step(1 / 30); draw(); }
else requestAnimationFrame(frame);
window.__WALK__ = {
  step, draw, renderer, scene, camera, U, begin, sound, S, info: renderer.info,
  spot: (x, y) => [x, y], get goal() { const gl = goal && patience > wait ? spotOf(goal()) : null; return gl; },
  get over() { return over; }, get said() { return line.classList.contains('on') ? line.textContent : ''; },
};
