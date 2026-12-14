// 海上的大个子 — a stormy night at sea: a gentle giant built from shipwreck timber and stone stands in the waves,
// half a broken boat on his head and an orange gem in his chest; a child in a white raincoat waits on the nearest post.
import * as THREE from 'three';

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

const U = { uTime: { value: 0 }, uFlash: { value: 0 }, uCore: { value: CORE }, uCoreK: { value: 1 }, uFog: { value: FOG } };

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
  fragmentShader: `uniform float uTime, uFlash; uniform vec3 uFog; varying vec3 vD;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * n(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
  void main(){
    vec3 d = normalize(vD); float up = clamp(d.y, 0., 1.);
    vec3 c = mix(vec3(.07,.13,.21), vec3(.02,.04,.09), pow(up, .6));
    vec2 p = d.xz / (d.y + .25) * 1.6 + vec2(uTime * .03, uTime * .012);
    float cl = fbm(p); float cl2 = fbm(p * 2.1 + 3.);
    vec3 cloud = mix(vec3(.10,.17,.26), vec3(.24,.32,.42), cl2);
    c = mix(c, cloud, smoothstep(.38, .75, cl) * smoothstep(-.05, .2, d.y));
    // a soft patch where the moon hides behind the clouds
    float m = max(dot(d, normalize(vec3(-.45, .5, -.75))), 0.);
    c += vec3(.35,.45,.6) * pow(m, 30.) * (1. - smoothstep(.4, .8, cl) * .7) * .8;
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
  vertexShader: `uniform float uTime; varying vec3 vP; varying vec3 vN; varying float vH;
  const int NW = ${WAVES.length};
  vec4 W[NW] = vec4[NW](${WAVES.map((w) => `vec4(${w.map((x) => x.toFixed(3)).join(',')})`).join(',')});
  void main(){
    vec3 p = position; float hgt = 0.; vec2 g = vec2(0.);
    float fade = 1. - smoothstep(30., 70., length(p.xz));
    for (int i = 0; i < NW; i++){ vec2 dir = normalize(W[i].xy); float k = W[i].w, a = W[i].z * fade;
      float ph = dot(dir, p.xz) * k + uTime * sqrt(9.8 * k) * .55; hgt += a * sin(ph); g += a * k * cos(ph) * dir; }
    p.y += hgt; vH = hgt; vN = normalize(vec3(-g.x, 1., -g.y));
    vP = (modelMatrix * vec4(p, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
  fragmentShader: `uniform float uTime, uFlash, uCoreK; uniform vec3 uCore, uFog; varying vec3 vP; varying vec3 vN; varying float vH;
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
    vec3 M = normalize(vec3(-.45, .5, -.75));
    c += vec3(.5, .62, .8) * pow(max(dot(reflect(-M, N), V), 0.), 60.) * .6;
    float fn = n(vP.xz * 2.2 + uTime * .4) * .6 + n(vP.xz * 6.1 - uTime * .3) * .4;
    float foam = smoothstep(.2, .34, vH + (fn - .5) * .3) * smoothstep(.45, .75, fn);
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
  return y;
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
  return { arm, fist };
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
const boat = new THREE.Group(); boat.position.set(-11, 0, -14); scene.add(boat);
add(boat, blockGeo(1.6, .4, .6, 1.2, .02), wood, [0, .1, 0]);
add(boat, new THREE.CylinderGeometry(.03, .03, 1.2, 4), wood, [0, .8, 0]);
const boatGlow = glow('#ffd070', 1.4, .9); boatGlow.position.set(.5, .6, 0); boat.add(boatGlow);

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
  fragmentShader: `uniform float uFlash; varying float vA; void main(){ gl_FragColor = vec4(vec3(.62,.72,.85) + uFlash * .4, vA * .38); }`,
}));
rain.frustumCulled = false; scene.add(rain);

// ------------------------------------------------------------------ framing: the whole giant up top, the child at the bottom
const EYE = V(), LOOK = V();
function size() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  camera.aspect = w / h;
  if (w < h) { camera.fov = 56; EYE.set(2.6, 2.4, 12.2); LOOK.set(-.2, 3.4, -3); }
  else { camera.fov = 38; EYE.set(4.6, 2.6, 13.5); LOOK.set(-.8, 3.6, -3); }
  camera.updateProjectionMatrix();
}
addEventListener('resize', size); size();
let drag = 0, dragTo = 0, down = null;
canvas.addEventListener('pointerdown', (e) => { down = e.clientX; });
addEventListener('pointermove', (e) => { if (down !== null) { dragTo = Math.max(-1, Math.min(1, dragTo + (e.clientX - down) / innerWidth * 2)); down = e.clientX; } });
addEventListener('pointerup', () => { down = null; });

// ------------------------------------------------------------------ the loop
let time = 0, last = performance.now(), nextBolt = 3;
function frame(t) {
  const dt = Math.min(.05, (t - last) / 1000); last = t;
  step(dt); draw();
  if (!STILL) requestAnimationFrame(frame);
}
function step(dt) {
  time += dt; U.uTime.value = time;
  // lightning: two quick flashes now and then
  const since = time - nextBolt;
  let f = 0; if (since > 0) { f = Math.max(0, 1 - since * 7) + Math.max(0, .7 - Math.abs(since - .28) * 9); if (since > .7) nextBolt = time + R(6, 11); }
  U.uFlash.value = f; flash.intensity = f * 3;
  const breathe = Math.sin(time * .8);
  body.position.y = breathe * .04; head.rotation.z = Math.sin(time * .5) * .03;
  gem.rotation.y = Math.sin(time * .7) * .08;
  const pulse = .85 + .15 * Math.sin(time * 2.2);
  gemGlow.material.opacity = .75 * pulse; coreLight.intensity = 24 * pulse;
  for (const w of weeds) w.rotation.z = Math.sin(time * 1.4 + w.userData.ph) * .18;
  scarf.rotation.z = -.3 + Math.sin(time * 9) * .25;
  const ky = posts[0].userData.top + .02;
  kid.position.y = ky + Math.abs(Math.sin(time * 1.2)) * .0;
  lamp.rotation.z = Math.sin(time * 2.4) * .2;
  lamp.getWorldPosition(lantern.position);
  boat.position.y = waveAt(boat.position.x, boat.position.z, time) * .6 + .05; boat.rotation.z = Math.sin(time * 1.3) * .12;
  beam.rotation.y = time * .5;
  for (const f of foams) { f.position.y = waveAt(f.position.x, f.position.z, time) + .03; f.rotation.z = time * .1 + f.userData.ph; f.material.opacity = .55 + .2 * Math.sin(time * 1.7 + f.userData.ph); }
  drag += (dragTo - drag) * Math.min(1, dt * 4);
}
function draw() {
  camera.position.copy(EYE).applyAxisAngle(V(0, 1, 0), drag * .18);
  camera.lookAt(LOOK); camera.updateMatrixWorld();
  renderer.render(scene, camera);
}
if (STILL) { for (let i = 0; i < 60; i++) step(1 / 30); draw(); }
else requestAnimationFrame(frame);
window.__WALK__ = { step, draw, renderer, scene, camera, U };
