// 星星隧道 — a little ship with a bear at the controls flies home down a long tunnel of space-station rings;
// where panels are missing you can see the stars and a blue-green planet outside.
// On the way: a round door that opens like petals, three star sweets, a little robot who is lost, a stretch where
// the lamps are out, and at the end of the tunnel a small house on a rock where mother bear is waiting.
import * as THREE from 'three';
import * as sound from './sound.js';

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
const hemi = new THREE.HemisphereLight('#8ad0c8', '#1a3430', 1.8); scene.add(hemi);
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
const DARK0 = 20, DARK1 = 27;   // these rings' lamps are out until the headlight comes by
const darkLamps = []; for (let r = DARK0; r <= DARK1; r++) { const m = new THREE.InstancedMesh(segGeo, lampMat.clone(), SEG * 4); m.userData.n = 0; m.userData.ring = r; darkLamps.push(m); }
const lampFor = (r) => (r >= DARK0 && r <= DARK1 ? darkLamps[r - DARK0] : null);
const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
let ns = 0, nb = 0, nl = 0, nt = 0, nm = 0, nr = 0;
const put = (mesh, i, pos, rotZ, scale) => { e.set(0, 0, rotZ); q.setFromEuler(e); M.compose(pos, q, scale); mesh.setMatrixAt(i, M); };
const putLamp = (r, pos, rotZ, scale) => { const d = lampFor(r); if (d) put(d, d.userData.n++, pos, rotZ, scale); else put(lamps, nl++, pos, rotZ, scale); };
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
    if (s % 2 === 0) putLamp(r, V(Math.cos(a) * (rad - .02), Math.sin(a) * (rad - .02), z + (big ? 1.12 : .66)), a + Math.PI / 2, V(.28, .1, .06));
    for (let k = 0; k < 3; k++) if (R() < .6) {
      const a2 = a + R(-.08, .08), rr = rad + R(-.1, 1.2);
      putLamp(r, V(Math.cos(a2) * rr, Math.sin(a2) * rr, z + R(-.7, .7) * (big ? 1.6 : 1) + (R() < .5 ? .66 : -.66)), a2 + Math.PI / 2, V(R(.1, .24), .09, .09));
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
for (const [m, n] of [[segs, ns], [beams, nb], [lamps, nl], [teal, nt], [mods, nm], [braces, nr], ...darkLamps.map((d) => [d, d.userData.n])]) { m.count = n; m.instanceMatrix.needsUpdate = true; tunnel.add(m); }
// soft halos on the big rings' teal lamps
const halos = [];
for (let r = 0; r < RINGS; r += 4) for (let k = 0; k < 6; k++) {
  const a = k / 6 * Math.PI * 2 + .26; const g = glow('#40ffd8', 2.2, .35);
  g.position.set(Math.cos(a) * (RING_R - .4), Math.sin(a) * (RING_R - .4), -r * GAP + 1.3); g.userData.ring = r; tunnel.add(g); halos.push(g);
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

// ------------------------------------------------------------------ things along the way (they ride with the tunnel)
// a round door that opens like petals, with a light in the middle
const GATE_AT = 57;
const gate = new THREE.Group(); gate.position.z = -GATE_AT; tunnel.add(gate);
const stripes = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#9ab8b0'; g.fillRect(0, 0, w, h);
  for (let i = -8; i < 16; i++) { g.fillStyle = i % 2 ? '#2a2c26' : '#e0b830'; g.beginPath(); g.moveTo(i * 32, h); g.lineTo(i * 32 + 32, h); g.lineTo(i * 32 + 96, h - 64); g.lineTo(i * 32 + 64, h - 64); g.fill(); }
  g.strokeStyle = 'rgba(20,30,30,.7)'; g.lineWidth = 3; for (let y = 0; y < h - 64; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
});
const petalMat = new THREE.MeshStandardMaterial({ map: stripes, color: '#d8eee6', roughness: .5, metalness: .4, side: THREE.DoubleSide, emissive: '#0c2420' });
const petals = [];
for (let k = 0; k < 6; k++) {
  const a0 = k / 6 * Math.PI * 2; const p = new THREE.Mesh(new THREE.CircleGeometry(RING_R + .3, 10, a0, Math.PI / 3), petalMat);
  p.userData.mid = a0 + Math.PI / 6; gate.add(p); petals.push(p);
}
gate.add(new THREE.Mesh(new THREE.TorusGeometry(RING_R + .3, .45, 8, 48), dark));
const knobMat = new THREE.MeshStandardMaterial({ color: '#80e8ff', emissive: '#40c8ff', emissiveIntensity: 2.5 });
const knob = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .25, 24), knobMat); knob.rotation.x = Math.PI / 2; knob.position.z = .2; gate.add(knob);
const knobGlow = glow('#40c8ff', 3.2, .8); knobGlow.position.z = .4; gate.add(knobGlow);

// star sweets floating in the tunnel
const starShape = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .2 : .46; starShape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
const starGeo2 = new THREE.ExtrudeGeometry(starShape, { depth: .14, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2 }); starGeo2.center();
const STARS = [[82, -2.4, 1.6, '#ffd24a'], [98, 2.6, -1.0, '#ff8ab8'], [114, .2, 2.6, '#8ae8ff']];
const sweets = STARS.map(([d, x, y, c]) => {
  const g = new THREE.Group(); g.position.set(x, y, -d); tunnel.add(g);
  g.add(new THREE.Mesh(starGeo2, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .9, roughness: .3 })));
  const h = glow(c, 2.4, .7); g.add(h); g.userData = { home: g.position.clone(), got: false, eat: 0 }; return g;
});

// a little robot who has lost his way
const ROBOT_AT = 130;
const robot = new THREE.Group(); robot.position.set(2.4, .9, -ROBOT_AT); tunnel.add(robot);
const robotBody = new THREE.MeshStandardMaterial({ color: '#f2f0ea', roughness: .35, metalness: .2 });
robot.add(new THREE.Mesh(new THREE.SphereGeometry(.42, 20, 14), robotBody));
const visor = new THREE.Mesh(new THREE.SphereGeometry(.3, 18, 12, -Math.PI * .45, Math.PI * .9, Math.PI * .3, Math.PI * .4), new THREE.MeshStandardMaterial({ color: '#1a2a34', roughness: .2, metalness: .5 }));
visor.position.z = .14; visor.scale.set(1.15, 1, 1); robot.add(visor);
const robotEyes = [-.1, .1].map((x) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 6), new THREE.MeshBasicMaterial({ color: '#7cf8ff' })); m.position.set(x, .02, .43); robot.add(m); return m; });
const antenna = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .3, 4), dark); antenna.position.y = .52; robot.add(antenna);
const bulb = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff5a4a' })); bulb.position.y = .69; robot.add(bulb);
const bulbGlow = glow('#ff5a4a', .8, .8); bulbGlow.position.y = .69; robot.add(bulbGlow);
const jet = glow('#7cc8ff', .7, .8); jet.position.y = -.5; robot.add(jet);
for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.05, .2, 4, 6), robotBody); arm.position.set(s * .45, -.08, 0); arm.rotation.z = s * .6; robot.add(arm); }

// the ship's headlight: a soft cone of light, and a light that travels ahead of it
const beamGeo = new THREE.ConeGeometry(1.8, 1, 20, 1, true); beamGeo.translate(0, -.5, 0); beamGeo.rotateX(Math.PI / 2);
const headBeam = new THREE.Mesh(beamGeo, new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { uK: { value: 0 } },
  vertexShader: `varying float vL; varying vec3 vN, vV; void main(){ vL = clamp(-position.z, 0., 1.); vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform float uK; varying float vL; varying vec3 vN, vV; void main(){ float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.4); gl_FragColor = vec4(vec3(1., .95, .8) * .32 * uK * pow(1. - vL, 1.5) * edge, 1.); }`,
}));
headBeam.scale.set(1, 1, 14); headBeam.position.set(0, 0, -1.4); headBeam.visible = false;
const headLight = new THREE.PointLight('#fff4d8', 0, 22, 1.4); scene.add(headLight);

// home: a little round house on a rock at the end of the tunnel, a window with a warm light
const HOUSE_AT = 262;
const house = new THREE.Group(); house.position.set(0, -2.6, -HOUSE_AT); tunnel.add(house);
const rockMat = new THREE.MeshStandardMaterial({ color: '#8a7a6a', roughness: .95, flatShading: true });
const rockGeo = new THREE.DodecahedronGeometry(3.4, 1); rockGeo.scale(1.25, .55, 1.1);
const rock = new THREE.Mesh(rockGeo, rockMat); rock.position.y = -1.3; house.add(rock);
const cream = new THREE.MeshStandardMaterial({ color: '#f4ead4', roughness: .7 });
const roofMat = new THREE.MeshStandardMaterial({ color: '#d8503a', roughness: .6 });
const warm = new THREE.MeshStandardMaterial({ color: '#ffe0a0', emissive: '#ffb050', emissiveIntensity: 1.6 });
const hut = new THREE.Group(); hut.position.set(-.9, .3, -.4); house.add(hut);
const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
hut.add(at(new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, 1.5, 24), cream), 0, .75, 0));
hut.add(at(new THREE.Mesh(new THREE.SphereGeometry(1.4, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), roofMat), 0, 1.45, 0));
const windowMesh = new THREE.Mesh(new THREE.CircleGeometry(.36, 20), warm); windowMesh.position.set(.35, .95, 1.31); windowMesh.rotation.y = .25; hut.add(windowMesh);
const frameRing = new THREE.Mesh(new THREE.TorusGeometry(.38, .05, 6, 20), new THREE.MeshStandardMaterial({ color: '#7a4a2a' })); frameRing.position.copy(windowMesh.position); frameRing.rotation.y = .25; hut.add(frameRing);
const door = new THREE.Mesh(new THREE.PlaneGeometry(.5, .8), new THREE.MeshStandardMaterial({ color: '#7a4a2a', roughness: .8 })); door.position.set(-.45, .4, 1.27); door.rotation.y = -.35; hut.add(door);
const windowGlow = glow('#ffc070', 2.2, .7); windowGlow.position.set(.4, .95, 1.6); hut.add(windowGlow);
const mom = new THREE.Group(); mom.rotation.y = .25; mom.visible = false; hut.add(mom);
const momFur = new THREE.MeshStandardMaterial({ color: '#9a6a40', roughness: .9 });
mom.add(new THREE.Mesh(new THREE.SphereGeometry(.24, 14, 10), momFur));
for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), momFur); ear.position.set(s * .17, .19, 0); mom.add(ear); }
const momNose = new THREE.Mesh(new THREE.SphereGeometry(.08, 8, 6), new THREE.MeshStandardMaterial({ color: '#e8c8a0' })); momNose.position.set(0, -.05, .2); mom.add(momNose);
for (const s of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(.025, 6, 4), new THREE.MeshBasicMaterial({ color: '#1a1210' })); eye.position.set(s * .08, .05, .21); mom.add(eye); }
const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, .14, 24), new THREE.MeshStandardMaterial({ color: '#c8d0d6', roughness: .5, metalness: .4 })); pad.position.set(1.9, .15, .6); house.add(pad);
const padLights = []; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; const g = glow('#7cf8d8', .5, .8); g.position.set(1.9 + Math.cos(a) * 1.05, .3, .6 + Math.sin(a) * 1.05); house.add(g); padLights.push(g); }
const tree = new THREE.Mesh(new THREE.ConeGeometry(.45, 1.3, 8), new THREE.MeshStandardMaterial({ color: '#4aa060', roughness: .8, flatShading: true })); tree.position.set(-2.6, .9, .4); house.add(tree);
const mast = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.2, 4), dark); mast.position.set(-.9, 3.4, -.4); house.add(mast);
const mastGlow = glow('#ff7a5a', .9, .9); mastGlow.position.set(-.9, 4.05, -.4); house.add(mastGlow);

// ------------------------------------------------------------------ where the camera stands
const SHOTS = {
  chase: { p: [V(.3, 1.9, 6.4), V(.6, 0, -30), 68], l: [V(.9, 1.8, 6.6), V(-.4, -.2, -30), 48] },
  home: { p: [V(.6, 1.2, 5.2), V(-.2, -1.4, -14), 66], l: [V(1.2, 1.0, 5.4), V(-.4, -1.2, -14), 46] },
};
const eyeNow = V(), lookNow = V(); let fovNow = 60, shot = 'chase', snap = true, tall = true;
function size() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  camera.aspect = w / h; tall = w < h; snap = true;
}
addEventListener('resize', size); size();

// ------------------------------------------------------------------ the story's state
const S = {
  story: false, dist: 0, speed: 9,
  aim: V(0, -.35, 0),   // where the ship is steering to (x, y)
  open: 0,              // the door's petals
  light: 0,             // headlight
  lit: 0,               // how many of the dark rings have their lamps back
  friend: 0,            // the robot is with us
  mom: 0, landed: 0, night: 0,
};
const HOME = () => ({ story: true, dist: 0, speed: 1.5, aim: V(0, -.35, 0), open: 0, light: 0, lit: 0, friend: 0, mom: 0, landed: 0, night: 0 });
const worldOf = (o) => o.getWorldPosition(V());

// ------------------------------------------------------------------ the loop
let time = 0, buddy = null;
function step(dt) {
  time += dt; patience += dt;
  if (hush > 0 && (hush -= dt) <= 0) quiet();
  on_(dt);
  // on the cover the tunnel just loops; once the story starts, the ship really travels down it
  if (S.story) { S.dist += S.speed * dt; tunnel.position.z = S.dist; } else { S.dist = (time * 9) % (GAP * 4); tunnel.position.z = S.dist; }
  if (S.story) tunnel.rotation.z *= Math.max(0, 1 - dt * 1.5); else tunnel.rotation.z = time * .03;
  planet.material.uniforms.uTime.value = time;
  drag += (dragTo - drag) * Math.min(1, dt * 4);
  // the ship steers gently toward where it is going, and bobs
  const sway = S.story ? .25 : 1;
  const tx = S.aim.x + Math.sin(time * .7) * .5 * sway + drag * 1.2, ty = S.aim.y + Math.sin(time * 1.3) * .12;
  const vx = (tx - ship.position.x) * Math.min(1, dt * 2.5);
  ship.position.x += vx; ship.position.y += (ty - ship.position.y) * Math.min(1, dt * 2.5); ship.position.z += (S.aim.z - ship.position.z) * Math.min(1, dt * 2);
  ship.rotation.set(Math.sin(time * 1.3) * .04 - S.landed * .02, -drag * .15, -vx * 6 - Math.sin(time * .7) * .1 * sway);
  bear.rotation.y = Math.sin(time * .9) * .3 * (1 - S.mom * .7);
  const thrust = Math.min(1.4, .35 + S.speed / 9);
  for (const tr of trails) { tr.material.opacity = Math.max(0, tr.userData.op * thrust * (1 - S.landed)); }
  ship.getWorldPosition(engineLight.position); engineLight.position.z += 1.3; engineLight.intensity = 18 * thrust * (1 - S.landed * .8);
  // the door
  petals.forEach((p, k) => { const o = ease(S.open); p.position.set(Math.cos(p.userData.mid) * o * RING_R * 1.2, Math.sin(p.userData.mid) * o * RING_R * 1.2, 0); p.rotation.z = o * .5; });
  knob.visible = S.open < .4; knobGlow.visible = knob.visible; knobGlow.material.opacity = .55 + .35 * Math.sin(time * 4);
  // the star sweets turn; the ones caught fly into the ship
  for (const g of sweets) {
    const u = g.userData; g.rotation.y = time * 1.6; g.children[0].rotation.z = Math.sin(time * 2) * .2;
    if (u.eat > 0) { const w = worldOf(ship); const home_ = u.home.clone(); const inT = w.sub(tunnel.position); g.position.copy(home_.lerp(inT, ease(u.eat))); g.scale.setScalar(Math.max(.001, 1 - u.eat * .9)); }
    g.visible = u.eat < 1;
  }
  // the robot: lost and blinking, then flying along beside the ship
  bulb.visible = S.friend ? true : Math.sin(time * 6) > 0; bulbGlow.visible = bulb.visible; bulb.material.color.set(S.friend ? '#7cf8a0' : '#ff5a4a'); bulbGlow.material.color.set(bulb.material.color);
  robotEyes.forEach((m) => { m.scale.set(1, S.friend ? 1 : .45, 1); });
  if (S.friend > 0) { const bob = Math.sin(time * 2.1) * .12;
    if (shot === 'home') robot.position.lerp(house.position.clone().add(V(.55, 2.0 + bob, 1.5)), Math.min(1, dt * 1.5));
    else { buddy ??= worldOf(robot).sub(ship.position); buddy.lerp(V(1.05, .85 + bob, -1.8), Math.min(1, dt * 2 * S.friend)); robot.position.copy(ship.position).add(buddy).sub(tunnel.position); } robot.rotation.z = Math.sin(time * 2) * .15; }
  else { robot.rotation.z = Math.sin(time * 1.2) * .5; robot.position.y = .9 + Math.sin(time * 1.5) * .15; }
  // the dark stretch: lamps out until the headlight passes; the tunnel's light dims inside it
  const ringAtShip = S.dist / GAP;
  darkLamps.forEach((m, i) => { const r = DARK0 + i; const on = S.light > .5 && ringAtShip > r - 3.5 ? 1 : 0; const k = m.userData.k = (m.userData.k ?? 0) + (on - (m.userData.k ?? 0)) * Math.min(1, dt * 3); m.material.emissiveIntensity = 3 * k; m.material.color.setScalar(.15 + .85 * k); if (on && !m.userData.rang && S.story) { m.userData.rang = true; sound.ding(i); } });
  for (const g of halos) { const r = g.userData.ring; const dk = r >= DARK0 && r <= DARK1 && !(S.light > .5 && ringAtShip > r - 3.5); g.material.opacity = dk ? 0 : .3 + .12 * Math.sin(time * 3 + g.position.z); }
  const inDark = S.story ? Math.max(0, Math.min(1, (ringAtShip - DARK0 + 5) / 2, (DARK1 + 3 - ringAtShip) / 3)) : 0;
  const lampsBack = darkLamps.reduce((a, m) => a + (m.userData.k ?? 0), 0) / darkLamps.length;
  const dim = 1 - inDark * .88 * (1 - lampsBack); hemi.intensity = 1.8 * dim * (1 - S.night * .45); sun.intensity = 2.2 * (.15 + .85 * dim);
  headBeam.visible = S.light > 0; headBeam.material.uniforms.uK.value = S.light;
  headLight.intensity = 30 * S.light * (1 - S.landed); ship.localToWorld(headLight.position.set(0, 0, -5));
  // home
  const endK = S.story ? Math.max(0, Math.min(1, (RINGS * GAP - 8 - S.dist) / 22)) : 1; home.material.opacity = .85 * endK; home2.material.opacity = .25 * endK;
  windowGlow.material.opacity = .5 + .3 * S.mom + .1 * Math.sin(time * 2); mom.visible = S.mom > .01; mom.position.copy(windowMesh.position).add(V(Math.sin(.25), 0, Math.cos(.25)).multiplyScalar(-.3 + .42 * ease(S.mom))); mom.position.y -= .06; mom.rotation.z = Math.sin(time * 3) * .12 * S.mom;
  padLights.forEach((g, k) => { g.material.opacity = .4 + .5 * Math.max(0, Math.sin(time * 4 - k * .8)); });
  mastGlow.material.opacity = Math.sin(time * 3) > 0 ? .9 : .2;
  // the camera moves gently to each part of the story
  const [ce, cl, cf] = SHOTS[shot][tall ? 'p' : 'l']; const k = snap ? 1 : Math.min(1, dt * 1.2); snap = false;
  eyeNow.lerp(ce, k); lookNow.lerp(cl, k); fovNow += (cf - fovNow) * k;
  if (auto && !tale && !over && time > 2) begin();
  if (auto && goal && patience > 1.4) goal = null;
  const gl = goal && patience > wait ? spotOf(goal()) : null; mark.classList.toggle('on', !!gl); if (gl) mark.style.transform = `translate(${gl[0]}px,${gl[1]}px)`;
  sound.engine(S.speed / 9, S.landed); sound.play();
}
trails.forEach((t) => { t.userData.op = t.material.opacity; });
ship.add(headBeam);
function draw() {
  camera.fov = fovNow; camera.updateProjectionMatrix();
  camera.position.copy(eyeNow).add(V(drag * .8, 0, 0));
  camera.lookAt(lookNow); camera.updateMatrixWorld();
  renderer.render(scene, camera);
}
function spotOf(p) { const v = p.clone().project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }
const ease = (t) => t * t * (3 - 2 * t);

// ------------------------------------------------------------------ the story
const $ = (id) => document.getElementById(id);
const line = $('say'); let hush = 0;
function say(text, s = 0) { line.textContent = text; line.classList.add('on'); hush = s; }
const quiet = () => line.classList.remove('on');
let tale = null, rest = null, over = false, rounds = 0;
let goal = null, patience = 0, wait = .6;
function* press(at, w = 1.0) { goal = at; patience = 0; wait = w; yield () => !goal; sound.pop(); }
function* tween(T, f) { let t = 0, was = time; while (t < 1) { t = Math.min(1, t + (time - was) / T); was = time; f(t); yield .001; } }
/** Fly on down the tunnel and come to a gentle stop so that `to` is reached (the ship never goes faster than `top`). */
function* travel(to, top = 8) {
  let was = time;
  while (S.dist < to - .03) { const dt = time - was; was = time; const left = to - S.dist; S.speed = Math.min(top, S.speed + 5 * dt, Math.sqrt(2 * 3.2 * left) + .15); yield .001; }
  S.speed = 0;
}
/** Fly on without stopping until `to` is passed (speeding up to `top`). */
function* cruise(to, top = 8) {
  let was = time;
  while (S.dist < to) { const dt = time - was; was = time; S.speed = Math.min(top, S.speed + 5 * dt); yield .001; }
}
function* tell() {
  over = false; const again = rounds++ > 0; const skip = again ? 0 : +(Q.get('act') || 0);
  $('title').classList.add('gone'); goal = null; const from = S.dist; Object.assign(S, HOME()); S.dist = again ? 0 : from; shot = 'chase';
  for (const g of sweets) { g.userData.got = false; g.userData.eat = 0; g.position.copy(g.userData.home); g.scale.setScalar(1); }
  robot.position.set(2.4, .9, -ROBOT_AT); buddy = null; for (const m of darkLamps) { m.userData.k = 0; m.userData.rang = false; }
  sound.song(1);
  if (skip >= 1) { S.dist = GATE_AT - 12; S.speed = 0; }
  if (skip >= 2) { S.open = 1; S.dist = 76; sweets.forEach((g) => { g.userData.got = true; g.userData.eat = 1; }); S.friend = 1; S.dist = ROBOT_AT - 2; robot.position.set(2.4, .9, -ROBOT_AT); }
  if (skip >= 3) { S.light = 1; S.dist = HOUSE_AT - 30; }
  if (skip < 1) {
    say('小熊在太空站玩了一整天。'); yield 2.8;
    say('该回家了，家在隧道的那一头。'); yield 2.8;
    say('点点小熊，发动飞船！'); yield* press(() => worldOf(bear));
    sound.launch(); sound.song(2); say('呜——出发啦！'); yield* travel(GATE_AT - 12, 8);
  }
  if (skip < 2) {
    say('前面有一道圆门，关着呢。'); yield 2.2;
    say('点点门中间的灯，请它开门。'); yield* press(() => worldOf(knob));
    sound.door(); yield* tween(2.2, (t) => { S.open = t; }); say('门像花一样打开了！'); yield 1.2;
    yield* travel(STARS[0][0] - 9, 7.5);
    for (const [n, g] of sweets.entries()) {
      say(['看，一颗星星糖！点点它。', '又一颗！点点它。', '最后一颗！'][n]);
      if (n) yield* travel(STARS[n][0] - 9, 7.5);
      yield* press(() => worldOf(g));
      const [, x, y] = STARS[n]; S.aim.set(x * .55, y * .55 - .35, 0); S.speed = 3; yield .5;
      g.userData.got = true; sound.whoosh(); yield* tween(.7, (t) => { g.userData.eat = t; }); sound.collect(n);
      S.aim.set(0, -.35, 0); say(['收好了，一颗。', '两颗啦。', '三颗星星糖，带给妈妈！'][n]); yield 1.4;
    }
    yield* travel(ROBOT_AT - 9, 8);
    say('咦，有个小机器人在哭，它迷路了。'); sound.beep(true); yield 2.8;
    say('点点它，带它一起走。'); yield* press(() => worldOf(robot));
    sound.beep(false); yield* tween(1.5, (t) => { S.friend = t; }); say('小机器人笑了，跟在旁边飞。'); yield 2.4;
  }
  if (skip < 3) {
    yield* travel(DARK0 * GAP - 18, 7);
    say('前面的灯坏了，黑乎乎的。'); yield 2.4;
    say('点点小熊，打开飞船的大灯。'); yield* press(() => worldOf(bear));
    sound.lamp(); yield* tween(.6, (t) => { S.light = t; });
    say('大灯照到哪里，哪里的灯就亮起来。'); yield* cruise((DARK1 + 1) * GAP, 9);
    say('一圈一圈，都亮啦！'); yield* cruise((DARK1 + 5) * GAP, 10);
  }
  say('出口到了！'); sound.song(3); yield* travel(HOUSE_AT - 9.5, 10);
  shot = 'home'; S.aim.set(1.25, -.75, -1.2);
  say('小行星上的小房子，就是小熊的家。'); yield 3.0;
  say('点点窗户，跟妈妈说：我回来啦！'); yield* press(() => worldOf(windowMesh));
  sound.knock(); yield .4; sound.hello(); yield* tween(1.2, (t) => { S.mom = t; });
  say('妈妈探出头来：欢迎回家！'); yield 2.6;
  say('飞船慢慢降落在门口。'); S.aim.set(...worldOf(pad).add(V(0, .55, 0)).toArray()); S.aim.z = Math.min(S.aim.z, 0); sound.land(); yield* tween(3.0, (t) => { S.landed = ease(t); S.light = 1 - t; });
  sound.song(1, true); yield* tween(2.4, (t) => { S.night = ease(t); });
  say('三颗星星糖，一颗给妈妈，一颗给小机器人，一颗留给明天。'); yield 4.0;
  say('晚安，小熊。'); sound.chime(); yield 3.4;
  sound.song(0); over = true; quiet(); yield .4; $('again').hidden = false;
}
const begin = () => { tale = tell(); rest = null; };
function on_(dt) { if (!tale) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tale.next(); if (r.done) tale = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); begin(); });
const mark = $('ring'), auto = Q.has('auto');

// ------------------------------------------------------------------ a finger: tap to go on, drag a little to look around
let drag = 0, dragTo = 0, down = null, moved = 0;
canvas.addEventListener('pointerdown', (ev) => { down = ev.clientX; moved = 0; });
addEventListener('pointermove', (ev) => { if (down !== null) { const d = ev.clientX - down; moved += Math.abs(d); dragTo = Math.max(-1, Math.min(1, dragTo + d / innerWidth * 2)); down = ev.clientX; } });
canvas.addEventListener('pointerup', (ev) => { down = null; if (moved < 12) tap(ev.clientX, ev.clientY); });
function tap(cx, cy) {
  if (!tale && !over) { begin(); return; }
  const near = Math.max(64, Math.min(innerWidth, innerHeight) * .16); const far = (p) => { const [a, b] = spotOf(p); return Math.hypot(cx - a, cy - b); };
  if (goal && far(goal()) < near) { goal = null; return; }
  if (far(worldOf(bear)) < near * .7) { sound.giggle(); return; }
  if (S.friend && far(worldOf(robot)) < near * .7) { sound.beep(false); return; }
}
const button = $('note'); let offNow = false; function toggle() { offNow = !offNow; sound.wake(); sound.mute(offNow); button.classList.toggle('off', offNow); button.setAttribute('aria-pressed', String(!offNow)); } button.addEventListener('click', toggle);
addEventListener('keydown', (ev) => { if (ev.code === 'KeyM' && !ev.repeat) toggle(); if ((ev.code === 'Space' || ev.code === 'Enter') && !ev.repeat && document.activeElement?.tagName !== 'BUTTON') { sound.wake(); if (!tale && !over) begin(); else goal = null; } });

let last = performance.now();
function frame(t) { const dt = Math.min(.05, (t - last) / 1000); last = t; step(dt); draw(); if (!STILL) requestAnimationFrame(frame); window.__FRAME__ = (window.__FRAME__ || 0) + 1; }
await document.fonts.load('24px Book', '星').catch(() => {});
if (STILL) { for (let i = 0; i < 40; i++) step(1 / 30); draw(); }
else requestAnimationFrame(frame);
window.__WALK__ = {
  step, draw, renderer, scene, camera, begin, sound, S, info: renderer.info,
  spot: (x, y) => [x, y], get goal() { return goal && patience > wait ? spotOf(goal()) : null; },
  get over() { return over; }, get said() { return line.classList.contains('on') ? line.textContent : ''; },
};
