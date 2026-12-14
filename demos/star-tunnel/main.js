// 星星隧道 — a little ship with a bear at the controls flies home down a long tunnel of space-station rings;
// where panels are missing you can see the stars and a blue-green planet outside.
import * as THREE from 'three';

const Q = new URLSearchParams(location.search);
const STILL = Q.has('still');
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let seed = 5; const R = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };

// ------------------------------------------------------------------ renderer, camera, light
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: STILL });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
const scene = new THREE.Scene();
const FOG = new THREE.Color('#0f3634');
scene.fog = new THREE.FogExp2(FOG, 0.014);
const camera = new THREE.PerspectiveCamera(60, 1, .1, 900);
scene.add(new THREE.HemisphereLight('#8ad0c8', '#1a3430', 1.8));
const sun = new THREE.DirectionalLight('#cfe8ff', 2.2); sun.position.set(30, 18, -10); scene.add(sun);
const engineLight = new THREE.PointLight('#7cc8ff', 18, 14, 1.6); scene.add(engineLight);

function canvasTex(w, h, paint, repeat = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 4;
  return t;
}
const glowTex = canvasTex(128, 128, (g, w) => {
  const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.22, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, w);
});
glowTex.colorSpace = THREE.NoColorSpace;
const glow = (color, size, op = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(size); return s; };
// metal panels: seams, rivets, hazard stripes
const panel = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#5f8a84'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 24; i++) { g.fillStyle = `hsla(${170 + R(-12, 12)},${R(14, 30)}%,${R(30, 48)}%,${R(.4, .9)})`; g.fillRect(R(0, w), R(0, h), R(30, 120), R(20, 80)); }
  g.strokeStyle = 'rgba(10,20,20,.8)'; g.lineWidth = 3;
  for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  for (let y = 0; y <= h; y += 85) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.fillStyle = 'rgba(20,30,30,.8)'; for (let x = 8; x < w; x += 32) for (const y of [6, h - 6]) { g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); }
  for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#20221c' : '#d8b030'; g.beginPath(); g.moveTo(i * 18, 200); g.lineTo(i * 18 + 18, 200); g.lineTo(i * 18 + 6, 226); g.lineTo(i * 18 - 12, 226); g.fill(); }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${R(.05, .2)})`; g.fillRect(R(0, w), R(0, h), R(1, 3), R(1, 3)); }
});
const metal = new THREE.MeshStandardMaterial({ map: panel, color: '#c8e8dc', roughness: .5, metalness: .45, emissive: '#0c2a26', emissiveIntensity: 1 });
const dark = new THREE.MeshStandardMaterial({ color: '#3a6460', roughness: .6, metalness: .5, emissive: '#081a18' });
const lampMat = new THREE.MeshStandardMaterial({ color: '#ffe8a0', emissive: '#ffc850', emissiveIntensity: 3 });
const tealLamp = new THREE.MeshStandardMaterial({ color: '#a0fff0', emissive: '#40ffd8', emissiveIntensity: 2.4 });

// ------------------------------------------------------------------ stars, a planet, a far sun
const starGeo = new THREE.BufferGeometry(); const sp = [];
for (let i = 0; i < 3000; i++) { const v = V(R(-1, 1), R(-1, 1), R(-1, 1)).normalize().multiplyScalar(600); sp.push(v.x, v.y, v.z); }
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#dfefff', size: 1.6, sizeAttenuation: false, fog: false })));
const planet = new THREE.Mesh(new THREE.SphereGeometry(90, 64, 48), new THREE.ShaderMaterial({
  fog: false, uniforms: { uTime: { value: 0 }, uSun: { value: V(.6, .35, .2).normalize() } },
  vertexShader: `varying vec3 vN, vP; void main(){ vN = normalize(mat3(modelMatrix) * normal); vP = position / 90.; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform float uTime; uniform vec3 uSun; varying vec3 vN, vP;
  float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float n(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(mix(h(i), h(i+vec3(1,0,0)), f.x), mix(h(i+vec3(0,1,0)), h(i+vec3(1,1,0)), f.x), f.y), mix(mix(h(i+vec3(0,0,1)), h(i+vec3(1,0,1)), f.x), mix(h(i+vec3(0,1,1)), h(i+vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * n(p); p *= 2.1; a *= .5; } return s; }
  void main(){
    vec3 N = normalize(vN); float l = max(dot(N, uSun), 0.);
    float land = smoothstep(.5, .56, fbm(vP * 3.));
    vec3 c = mix(vec3(.05, .2, .45), mix(vec3(.2, .45, .25), vec3(.55, .5, .35), fbm(vP * 9.)), land);
    float cl = smoothstep(.5, .75, fbm(vP * 4. + vec3(uTime * .01, 0., 0.)));
    c = mix(c, vec3(.95), cl * .8);
    c *= .08 + l * 1.1;
    float rim = pow(1. - max(dot(N, normalize(cameraPosition - vP * 90.)), 0.), 3.);
    c += vec3(.3, .6, 1.) * rim * (.25 + l) * .9;
    gl_FragColor = vec4(c, 1.);
  }`,
}));
planet.position.set(86, -50, -400); scene.add(planet);
const farSun = glow('#fff2d0', 70, .9); farSun.position.set(260, 140, -420); scene.add(farSun);

// ------------------------------------------------------------------ the tunnel: rings of panels, joined by long beams
const RING_R = 7.5, GAP = 7, RINGS = 34, SEG = 28;
const tunnel = new THREE.Group(); scene.add(tunnel);
const segGeo = new THREE.BoxGeometry(1, 1, 1);
const segs = new THREE.InstancedMesh(segGeo, metal, RINGS * SEG * 2);
const beams = new THREE.InstancedMesh(segGeo, dark, RINGS * 12);
const lamps = new THREE.InstancedMesh(segGeo, lampMat, RINGS * SEG * 4);
const mods = new THREE.InstancedMesh(segGeo, metal, RINGS * 8);
const braces = new THREE.InstancedMesh(segGeo, dark, RINGS * 24);
const teal = new THREE.InstancedMesh(segGeo, tealLamp, RINGS * 6);
const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
let ns = 0, nb = 0, nl = 0, nt = 0, nm = 0, nr = 0;
const put = (mesh, i, pos, rotZ, scale) => { e.set(0, 0, rotZ); q.setFromEuler(e); M.compose(pos, q, scale); mesh.setMatrixAt(i, M); };
for (let r = 0; r < RINGS; r++) {
  const z = -r * GAP;
  const big = r % 4 === 0;
  // a gap facing the planet in some rings so the outside shows through
  const hole = r % 4 !== 0 && r > 1 ? [R(-.75, -.45), R(.9, 1.4)] : null;
  for (let s = 0; s < SEG; s++) {
    const a = s / SEG * Math.PI * 2;
    if (hole && a > Math.PI * 2 + hole[0] - Math.PI * 2 && false) continue;
    let ang = a; if (ang > Math.PI) ang -= Math.PI * 2;
    if (hole && ang > hole[0] && ang < hole[0] + hole[1]) continue;
    const rad = RING_R + (big ? .3 : 0);
    const w = 2 * Math.PI * rad / SEG * 1.02;
    put(segs, ns++, V(Math.cos(a) * (rad + .5), Math.sin(a) * (rad + .5), z), a + Math.PI / 2, V(w, big ? 1.6 : 1.0, big ? 2.2 : 1.3));
    if (big) put(segs, ns++, V(Math.cos(a) * (rad + 1.7), Math.sin(a) * (rad + 1.7), z), a + Math.PI / 2, V(w * 1.15, .9, 3.0));
    if (s % 2 === 0) put(lamps, nl++, V(Math.cos(a) * (rad - .02), Math.sin(a) * (rad - .02), z + (big ? 1.12 : .66)), a + Math.PI / 2, V(.28, .1, .06));
    for (let k = 0; k < 3; k++) if (R() < .6) {
      const a2 = a + R(-.08, .08), rr = rad + R(-.1, 1.2);
      put(lamps, nl++, V(Math.cos(a2) * rr, Math.sin(a2) * rr, z + R(-.7, .7) * (big ? 1.6 : 1) + (R() < .5 ? .66 : -.66)), a2 + Math.PI / 2, V(R(.1, .24), .09, .09));
    }
  }
  for (let b = 0; b < 12; b++) {
    const a = (b + .5) / 12 * Math.PI * 2;
    let ang = a; if (ang > Math.PI) ang -= Math.PI * 2;
    if (hole && ang > hole[0] - .2 && ang < hole[0] + hole[1] + .2) continue;
    e.set(0, 0, a); q.setFromEuler(e); M.compose(V(Math.cos(a) * (RING_R + 1.2), Math.sin(a) * (RING_R + 1.2), z - GAP / 2), q, V(.5, .7, GAP)); beams.setMatrixAt(nb++, M);
  }
  if (r % 2 === 0) for (let k = 0; k < 6; k++) {
    const a = (k + .5) / 6 * Math.PI * 2 + (r % 4 ? .3 : 0);
    let ang = a; if (ang > Math.PI) ang -= Math.PI * 2;
    if (hole && ang > hole[0] - .25 && ang < hole[0] + hole[1] + .25) continue;
    put(mods, nm++, V(Math.cos(a) * (RING_R + .9), Math.sin(a) * (RING_R + .9), z), a + Math.PI / 2, V(2.2, 2.0, 2.8));
  }
  // cross-braces on the outside between this ring and the next
  for (let b = 0; b < 12; b++) {
    const a0 = (b + .5) / 12 * Math.PI * 2, a1 = (b + 1.5) / 12 * Math.PI * 2;
    let ang = (a0 + a1) / 2; if (ang > Math.PI) ang -= Math.PI * 2;
    if (hole && ang > hole[0] - .4 && ang < hole[0] + hole[1] + .4) continue;
    const rr = RING_R + 1.25;
    for (const dir of [0, 1]) {
      const p0 = V(Math.cos(a0) * rr, Math.sin(a0) * rr, z - (dir ? GAP : 0)), p1 = V(Math.cos(a1) * rr, Math.sin(a1) * rr, z - (dir ? 0 : GAP));
      const d = p1.clone().sub(p0), len = d.length(); d.normalize();
      const radial = p0.clone().add(p1).setZ(0).normalize(), side = new THREE.Vector3().crossVectors(d, radial).normalize();
      M.makeBasis(d, radial, side); M.scale(V(len, .22, .22)); M.setPosition(p0.clone().add(p1).multiplyScalar(.5)); braces.setMatrixAt(nr++, M);
    }
  }
  if (big) for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + .26; put(teal, nt++, V(Math.cos(a) * (RING_R - .1), Math.sin(a) * (RING_R - .1), z + 1.2), a + Math.PI / 2, V(.9, .12, .1)); }
}
for (const [m, n] of [[segs, ns], [beams, nb], [lamps, nl], [teal, nt], [mods, nm], [braces, nr]]) { m.count = n; m.instanceMatrix.needsUpdate = true; tunnel.add(m); }
// soft halos on the big rings' teal lamps
const halos = [];
for (let r = 0; r < RINGS; r += 4) for (let k = 0; k < 6; k++) {
  const a = k / 6 * Math.PI * 2 + .26; const g = glow('#40ffd8', 2.2, .35);
  g.position.set(Math.cos(a) * (RING_R - .4), Math.sin(a) * (RING_R - .4), -r * GAP + 1.3); tunnel.add(g); halos.push(g);
}
const home = glow('#fff0c8', 26, .85); home.position.set(0, 0, -RINGS * GAP); tunnel.add(home);
const home2 = glow('#80fff0', 60, .25); home2.position.set(0, 0, -RINGS * GAP - 5); tunnel.add(home2);
// little drifting lights far down the tunnel
const motes = [];
for (let i = 0; i < 40; i++) { const g = glow(i % 3 ? '#ffd890' : '#80fff0', R(.3, .7), .6); g.position.set(R(-5, 5), R(-5, 5), -R(0, RINGS * GAP)); tunnel.add(g); motes.push(g); }

// ------------------------------------------------------------------ the little ship, with a bear in the cockpit
const ship = new THREE.Group(); scene.add(ship);
const hullMat = new THREE.MeshStandardMaterial({ color: '#eef2f4', roughness: .35, metalness: .25 });
const trim = new THREE.MeshStandardMaterial({ color: '#e05a3a', roughness: .5 });
const hullGeo = new THREE.CapsuleGeometry(.36, 1.3, 6, 14); hullGeo.rotateX(Math.PI / 2);
const add = (parent, geo, mat, pos, rot = [0, 0, 0], sc) => { const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.rotation.set(...rot); if (sc) m.scale.set(...sc); parent.add(m); return m; };
add(ship, hullGeo, hullMat, [0, 0, 0], [0, 0, 0], [1, .8, 1]);
add(ship, new THREE.ConeGeometry(.3, .7, 14), hullMat, [0, 0, -1.25], [-Math.PI / 2, 0, 0]);
for (const s of [-1, 1]) {
  const wing = add(ship, new THREE.BoxGeometry(1.3, .07, .7), hullMat, [s * .85, -.08, .25], [0, s * .25, s * -.12]);
  add(wing, new THREE.BoxGeometry(.4, .075, .3), trim, [s * .45, .005, .1]);
  const pod = add(ship, new THREE.CylinderGeometry(.16, .2, .7, 12), new THREE.MeshStandardMaterial({ color: '#c8d0d6', roughness: .4, metalness: .5 }), [s * .5, -.12, .72], [Math.PI / 2, 0, 0]);
  const flame = glow('#7cc8ff', 1.1, 1); flame.position.set(s * .5, -.12, 1.15); ship.add(flame); pod.userData.flame = flame;
  const core = glow('#ffffff', .45, 1); core.position.set(s * .5, -.12, 1.1); ship.add(core);
}
// the cockpit bubble and the bear inside
const bubble = add(ship, new THREE.SphereGeometry(.36, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#a8e0ff', roughness: .05, metalness: .1, transparent: true, opacity: .22, depthWrite: false }), [0, .2, -.15], [0, 0, 0], [1, 1.25, 1.3]);
const fur = new THREE.MeshStandardMaterial({ color: '#b07848', roughness: .9 });
const bear = new THREE.Group(); bear.position.set(0, .36, -.12); ship.add(bear);
add(bear, new THREE.SphereGeometry(.2, 16, 12), fur, [0, 0, 0]);
for (const s of [-1, 1]) { add(bear, new THREE.SphereGeometry(.085, 10, 8), fur, [s * .15, .16, .02]); add(bear, new THREE.SphereGeometry(.045, 8, 6), new THREE.MeshStandardMaterial({ color: '#e8b890' }), [s * .15, .16, .07]); }
add(bear, new THREE.SphereGeometry(.07, 8, 6), new THREE.MeshStandardMaterial({ color: '#e8c8a0' }), [0, -.04, -.14]);
add(bear, new THREE.TorusGeometry(.13, .035, 6, 16), new THREE.MeshStandardMaterial({ color: '#ff6a4a' }), [0, -.15, 0], [Math.PI / 2, 0, 0]);
// the light trail behind the engines
const trailMat = new THREE.MeshBasicMaterial({ color: '#7cc8ff', transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
const trails = [];
for (const s of [-1, 1]) for (let k = 1; k <= 8; k++) { const g = glow('#7cc8ff', .85 - k * .07, .6 - k * .065); g.position.set(s * .5, -.12, 1.1 + k * .42); ship.add(g); trails.push(g); }

// ------------------------------------------------------------------ framing
const EYE = V(), LOOK = V();
function size() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  camera.aspect = w / h;
  if (w < h) { camera.fov = 68; EYE.set(.3, 1.9, 6.4); LOOK.set(.6, 0, -30); }
  else { camera.fov = 48; EYE.set(.9, 1.8, 6.6); LOOK.set(-.4, -.2, -30); }
  camera.updateProjectionMatrix();
}
addEventListener('resize', size); size();
let drag = 0, dragTo = 0, down = null;
canvas.addEventListener('pointerdown', (ev) => { down = ev.clientX; });
addEventListener('pointermove', (ev) => { if (down !== null) { dragTo = Math.max(-1, Math.min(1, dragTo + (ev.clientX - down) / innerWidth * 2)); down = ev.clientX; } });
addEventListener('pointerup', () => { down = null; });

// ------------------------------------------------------------------ the loop
let time = 0, last = performance.now();
const SPEED = 9;
function frame(t) {
  const dt = Math.min(.05, (t - last) / 1000); last = t;
  step(dt); draw();
  if (!STILL) requestAnimationFrame(frame);
}
function step(dt) {
  time += dt;
  tunnel.position.z = (time * SPEED) % (GAP * 4);
  tunnel.rotation.z = time * .03;
  planet.material.uniforms.uTime.value = time;
  drag += (dragTo - drag) * Math.min(1, dt * 4);
  const bank = Math.sin(time * .7) * .18 + drag * .4;
  ship.position.set(Math.sin(time * .7) * .5 + drag * 1.4, -.35 + Math.sin(time * 1.3) * .12, 0);
  ship.rotation.set(Math.sin(time * 1.3) * .04, -drag * .15, -bank);
  bear.rotation.y = Math.sin(time * .9) * .3;
  const flick = .9 + .1 * Math.sin(time * 40);
  for (const tr of trails) tr.material.opacity *= 1;
  ship.getWorldPosition(engineLight.position); engineLight.position.z += 1.3;
  for (const g of halos) g.material.opacity = .3 + .12 * Math.sin(time * 3 + g.position.z);
}
function draw() {
  camera.position.copy(EYE).add(V(drag * .8, 0, 0));
  camera.lookAt(LOOK); camera.updateMatrixWorld();
  renderer.render(scene, camera);
}
if (STILL) { for (let i = 0; i < 40; i++) step(1 / 30); draw(); }
else requestAnimationFrame(frame);
window.__WALK__ = { step, draw, renderer, scene, camera };
