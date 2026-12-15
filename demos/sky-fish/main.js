// 天上的大鱼 — a little city floats in the night sky like a block of toys: a tall red lattice tower, a five-roofed
// pagoda, small houses with bright signs. The lights go out one by one; a big glowing fish swims down out of the
// stars to look for whoever is still awake. One window is still lit: 小米. She rides the fish once round the city,
// the fish's tail scatters stars, and she comes home to bed.
import * as THREE from 'three';
import * as sound from './sound.js';

const Q = new URLSearchParams(location.search);
const STILL = Q.has('still');
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let seed = 11; const R = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
const ease = (t) => t * t * (3 - 2 * t);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

// ------------------------------------------------------------------ renderer, camera, light
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: STILL });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
const scene = new THREE.Scene();
const SKY = new THREE.Color('#0d1434');
scene.background = SKY; scene.fog = new THREE.Fog(SKY, 30, 80);
const camera = new THREE.PerspectiveCamera(34, 1, .1, 300);
const hemi = new THREE.HemisphereLight('#7a88d8', '#1a1430', 1.4); scene.add(hemi);
const moonLight = new THREE.DirectionalLight('#b8c8ff', 1.4); moonLight.position.set(-8, 14, 6); scene.add(moonLight);

function canvasTex(w, h, paint, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t; }
const glowTex = canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.2, 'rgba(255,255,255,.45)'); r.addColorStop(.55, 'rgba(255,255,255,.1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); }, false);
const glow = (color, size, op = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(size); return s; };

// ------------------------------------------------------------------ sky: stars, a moon, clouds
const starGeo = new THREE.BufferGeometry(); const sp = []; const starTwinkle = [];
for (let i = 0; i < 900; i++) { const a = R(0, Math.PI * 2), y = R(-.25, 1); const v = V(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)).multiplyScalar(90); sp.push(v.x, v.y, v.z); }
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
const starMat = new THREE.PointsMaterial({ color: '#dfe6ff', size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: .8 });
scene.add(new THREE.Points(starGeo, starMat));
const moonTex = canvasTex(256, 256, (g, w) => { g.fillStyle = '#fff4d0'; g.beginPath(); g.arc(128, 128, 90, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(165, 105, 80, 0, 7); g.fill(); });
const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, fog: false, transparent: true })); moon.scale.setScalar(9); scene.add(moon);
const moonHalo = glow('#c8d4ff', 26, .25); scene.add(moonHalo);
const cloudTex = canvasTex(256, 128, (g, w, h) => { for (let i = 0; i < 14; i++) { const x = R(50, w - 50), y = R(45, h - 30), r = R(18, 40); const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }, false);
const clouds = [];
for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, color: i % 3 ? '#5a64a8' : '#8a7ab8', transparent: true, opacity: .3, depthWrite: false })); const a = i / 12 * Math.PI * 2; s.position.set(Math.cos(a) * R(7, 11), R(-6, -3), Math.sin(a) * R(7, 11)); s.scale.set(R(7, 11), R(3, 4.5), 1); s.userData = { a, r: Math.hypot(s.position.x, s.position.z), y: s.position.y }; scene.add(s); clouds.push(s); }
// the cloud you tap to fly up: a big soft one beside the city
const puffTex = canvasTex(256, 160, (g, w, h) => { const puffs = [[70, 100, 46], [128, 78, 60], [190, 100, 48], [100, 118, 40], [160, 120, 42]]; for (const [x, y, r] of puffs) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.7, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }, false);
const CLOUD_TALL = V(2.4, 10.4, 2.2), CLOUD_WIDE = V(9.2, 7.4, 3.2);
const bigCloud = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: '#d4cbff', transparent: true, opacity: .95, depthWrite: false })); bigCloud.scale.set(4.4, 2.75, 1); bigCloud.position.copy(CLOUD_TALL); scene.add(bigCloud);

// ------------------------------------------------------------------ the city on its floating slab
const city = new THREE.Group(); scene.add(city);
const slab = new THREE.Mesh(new THREE.BoxGeometry(9.8, .7, 9.8), new THREE.MeshStandardMaterial({ color: '#2a2e4a', roughness: .8 })); slab.position.y = -.35; city.add(slab);
const rockGeo = new THREE.ConeGeometry(6.2, 4.6, 8, 3); rockGeo.rotateX(Math.PI); { const p = rockGeo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > -2.2 && y < 2.2) p.setXYZ(i, p.getX(i) * R(.8, 1.15), y, p.getZ(i) * R(.8, 1.15)); } rockGeo.computeVertexNormals(); }
const rock = new THREE.Mesh(rockGeo, new THREE.MeshStandardMaterial({ color: '#3a3050', roughness: .95, flatShading: true })); rock.position.y = -3.0; rock.rotation.y = .4; city.add(rock);
for (let i = 0; i < 40; i++) { const t = i / 40 * 4; const side = Math.floor(t), u = t - side; const e = 4.85; const [x, z] = [[-e + u * 2 * e, e], [e, e - u * 2 * e], [e - u * 2 * e, -e], [-e, -e + u * 2 * e]][side]; const g = glow('#ffd890', .5, .8); g.position.set(x, .05, z); city.add(g); }
// streets: three lanes of dark road with little lamps
const road = new THREE.MeshStandardMaterial({ color: '#1a1c2c', roughness: .9 });
const STREET_X = [-1.6, 2.6], STREET_Z = [-.4];
for (const x of STREET_X) { const m = new THREE.Mesh(new THREE.BoxGeometry(.7, .02, 9.6), road); m.position.set(x, .01, 0); city.add(m); }
for (const z of STREET_Z) { const m = new THREE.Mesh(new THREE.BoxGeometry(9.6, .021, .7), road); m.position.set(0, .01, z); city.add(m); }

// windows: one big texture of lit and dark windows; each face is mapped by its real size so windows stay the same size
const winTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  const cols = 16, rows = 24;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { if (R() < .38) continue; g.fillStyle = R() < .75 ? `hsl(${R(32, 48)},90%,${R(55, 75)}%)` : `hsl(${R(180, 210)},80%,${R(60, 80)}%)`; g.fillRect(i * w / cols + 8, j * h / rows + 5, w / cols - 16, h / rows - 11); }
});
winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;
const SCALE_U = 1 / 4, SCALE_V = 1 / 6;   // the texture covers 4 units across and 6 units up
function boxFor(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv; const o = R(0, 8);
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k; const u = uv.getX(i), v = uv.getY(i);
    if (f === 2 || f === 3) uv.setXY(i, .5 / 512, .5 / 512);   // roofs and floors: no windows
    else uv.setXY(i, (u * (f < 2 ? d : w)) * SCALE_U + o, (v * h - .15) * SCALE_V + o * .7);
  }
  return g;
}
const WALLS = ['#4a4a78', '#5a4a6e', '#3e5a74', '#6a5070', '#48506a'];
const winMats = [0, 1, 2, 3].map((k) => new THREE.MeshStandardMaterial({ color: WALLS[k], roughness: .7, emissive: '#ffffff', emissiveMap: winTex, emissiveIntensity: 1.4 }));
const signColors = ['#ff5aa8', '#40e8ff', '#ffd24a', '#ff7a40', '#a070ff'];
const signs = [];
const signShapes = canvasTex(256, 64, (g) => {
  // four little picture signs, no letters: a fish, a cup, a star, a cat face
  g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 5;
  g.beginPath(); g.ellipse(32, 32, 18, 10, 0, 0, 7); g.moveTo(50, 32); g.lineTo(60, 22); g.lineTo(60, 42); g.closePath(); g.stroke();
  g.strokeRect(80, 20, 22, 26); g.beginPath(); g.arc(106, 33, 7, -1.5, 1.5); g.stroke();
  g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 9 : 20; g.lineTo(160 + Math.cos(a) * r, 34 + Math.sin(a) * r); } g.closePath(); g.stroke();
  g.beginPath(); g.arc(224, 36, 16, 0, 7); g.moveTo(210, 26); g.lineTo(212, 12); g.lineTo(220, 22); g.moveTo(238, 26); g.lineTo(236, 12); g.lineTo(228, 22); g.stroke();
}, false);
const houses = [];
const taken = (x, z) => STREET_X.some((s) => Math.abs(x - s) < .75) || STREET_Z.some((s) => Math.abs(z - s) < .75) || (Math.hypot(x - .5, z + 2.6) < 1.6) || (Math.hypot(x + 3.4, z - 3.2) < 1.1) || (Math.abs(x - 1.1) < .6 && Math.abs(z - 3.3) < .6);
for (let gx = -4.2; gx <= 4.25; gx += 1.05) for (let gz = -4.2; gz <= 4.25; gz += 1.05) {
  if (taken(gx, gz)) continue;
  const back = clamp((-gz - gx + 8) / 16);
  const w = R(.7, .95), d = R(.7, .95), h = R(.5, 1.2) + back * R(.5, 2.6);
  const m = new THREE.Mesh(boxFor(w, h, d), winMats[Math.floor(R(0, 4))]); m.position.set(gx + R(-.05, .05), h / 2, gz + R(-.05, .05)); city.add(m); houses.push(m);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w * .5, .12, d * .5), new THREE.MeshStandardMaterial({ color: '#2a2a44' })); roof.position.set(m.position.x + R(-.1, .1), h + .06, m.position.z + R(-.1, .1)); city.add(roof);
  if (R() < .45) {
    const c = signColors[Math.floor(R(0, signColors.length))]; const k = Math.floor(R(0, 4));
    const t = signShapes.clone(); t.repeat.set(.25, 1); t.offset.set(k * .25, 0); t.needsUpdate = true;
    const s = new THREE.Mesh(new THREE.PlaneGeometry(.55, .55), new THREE.MeshBasicMaterial({ map: t, color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    const face = R() < .5; s.position.set(m.position.x + (face ? w / 2 + .01 : 0), R(.35, Math.max(.4, h - .35)), m.position.z + (face ? 0 : d / 2 + .01)); s.rotation.y = face ? Math.PI / 2 : 0; city.add(s);
    const sg = glow(c, 1.1, .35); sg.position.copy(s.position); city.add(sg); signs.push({ s, sg, phase: R(0, 9), flick: R() < .3 });
  }
}

// the tower: red lattice, four legs leaning in, two decks, a needle on top; its lamps light up floor by floor
const TOWER = V(.5, 0, -2.6); const TOWER_H = 6.4;
const beamGeo = new THREE.BoxGeometry(1, 1, 1);
const towerMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const towerBits = []; const ends = [];
const legAt = (y) => { const k = 1 - y / TOWER_H; return .85 * k ** 1.6 + .07; };
const Mx = new THREE.Matrix4();
function bar(a, b, r) { const d = b.clone().sub(a); const len = d.length(); const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()); Mx.compose(a.clone().add(b).multiplyScalar(.5), q, V(r, len, r)); towerBits.push({ m: Mx.clone(), y: (a.y + b.y) / 2 }); }
const LV = 14;
for (let i = 0; i < LV; i++) {
  const y0 = i / LV * TOWER_H, y1 = (i + 1) / LV * TOWER_H; const r0 = legAt(y0), r1 = legAt(y1);
  const c = (r, y) => [V(-r, y, -r), V(r, y, -r), V(r, y, r), V(-r, y, r)];
  const A = c(r0, y0), B = c(r1, y1);
  for (let k = 0; k < 4; k++) { bar(A[k], B[k], .07); bar(A[k], B[(k + 1) % 4], .025); bar(B[k], B[(k + 1) % 4], .035); }
}
bar(V(0, TOWER_H, 0), V(0, TOWER_H + 1.3, 0), .05);
const tower = new THREE.InstancedMesh(beamGeo, towerMat, towerBits.length); towerBits.forEach((b, i) => tower.setMatrixAt(i, b.m)); tower.position.copy(TOWER); city.add(tower);
tower.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(towerBits.length * 3), 3);
for (const y of [2.3, 4.1]) { const r = legAt(y) + .12; const deck = new THREE.Mesh(new THREE.BoxGeometry(r * 2, .28, r * 2), new THREE.MeshStandardMaterial({ color: '#e8e0f0', emissive: '#ffe0b0', emissiveIntensity: 0 })); deck.position.set(TOWER.x, y, TOWER.z); deck.userData.y = y; city.add(deck); ends.push(deck); }
const towerGlow = glow('#ff9a50', 7, 0); towerGlow.position.set(TOWER.x, 3, TOWER.z); city.add(towerGlow);
const tip = glow('#ff4a3a', .9, 1); tip.position.set(TOWER.x, TOWER_H + 1.35, TOWER.z); city.add(tip);

// the pagoda: five roofs, a lantern at every corner
const PAGODA = V(-3.4, 0, 3.2);
const pagoda = new THREE.Group(); pagoda.position.copy(PAGODA); city.add(pagoda);
const pagodaWall = new THREE.MeshStandardMaterial({ color: '#c84a3a', roughness: .6, emissive: '#3a0a08' });
const pagodaRoof = new THREE.MeshStandardMaterial({ color: '#2a3a4a', roughness: .5 });
const lanterns = [];
for (let i = 0; i < 5; i++) {
  const w = .9 - i * .12, y = .25 + i * .52;
  const wall = new THREE.Mesh(new THREE.BoxGeometry(w * .75, .42, w * .75), pagodaWall); wall.position.y = y; pagoda.add(wall);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(w * .28, w * .9, .16, 4, 1), pagodaRoof); roof.rotation.y = Math.PI / 4; roof.position.y = y + .28; pagoda.add(roof);
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const l = glow('#ff7040', .32, .9); l.position.set(sx * w * .62, y + .17, sz * w * .62); pagoda.add(l); lanterns.push(l); }
}
const spire = new THREE.Mesh(new THREE.CylinderGeometry(.02, .04, .6, 6), new THREE.MeshStandardMaterial({ color: '#d8b050', metalness: .6, roughness: .3 })); spire.position.y = 3.0; pagoda.add(spire);

// little cars: two lights each, gliding along the streets
const cars = [];
for (let i = 0; i < 10; i++) { const along = i % 3; const g = glow(i % 2 ? '#fff0c0' : '#ff6a50', .32, .9); city.add(g); cars.push({ g, along, lane: along === 2 ? STREET_Z[0] : STREET_X[along], t: R(0, 1), v: R(.05, .09) * (i % 2 ? 1 : -1) }); }

// 小米's house at the front, with her window facing us
const HOME = V(1.1, 0, 3.3); const HOME_H = 1.9;
const home = new THREE.Mesh(boxFor(.95, HOME_H, .95), new THREE.MeshStandardMaterial({ color: '#7a6a9a', roughness: .7, emissive: '#000000' })); home.position.set(HOME.x, HOME_H / 2, HOME.z); city.add(home);
const homeRoof = new THREE.Mesh(new THREE.ConeGeometry(.78, .55, 4), new THREE.MeshStandardMaterial({ color: '#c85a4a', roughness: .6 })); homeRoof.rotation.y = Math.PI / 4; homeRoof.position.set(HOME.x, HOME_H + .27, HOME.z); city.add(homeRoof);
const WIN = V(HOME.x, 1.35, HOME.z + .48);
const winLight = new THREE.Mesh(new THREE.PlaneGeometry(.38, .42), new THREE.MeshBasicMaterial({ color: '#ffd88a' })); winLight.position.copy(WIN); city.add(winLight);
const winGlow = glow('#ffc870', 1.6, .6); winGlow.position.copy(WIN).add(V(0, 0, .1)); city.add(winGlow);
const shutters = [-1, 1].map((s) => { const p = new THREE.Mesh(new THREE.BoxGeometry(.2, .44, .03), new THREE.MeshStandardMaterial({ color: '#4a6a8a' })); p.geometry.translate(s * .1, 0, 0); p.position.set(WIN.x + s * .2, WIN.y, WIN.z + .02); city.add(p); return p; });
// 小米 herself: round head, short black hair with a little bun, star pyjamas
const kid = new THREE.Group(); city.add(kid);
const skin = new THREE.MeshStandardMaterial({ color: '#ffd8b8', roughness: .7 });
const pj = new THREE.MeshStandardMaterial({ color: '#7ab8f0', roughness: .7, emissive: '#102030' });
const head = new THREE.Mesh(new THREE.SphereGeometry(.13, 16, 12), skin); head.position.y = .3; kid.add(head);
const hair = new THREE.Mesh(new THREE.SphereGeometry(.137, 16, 12, 0, Math.PI * 2, 0, Math.PI * .55), new THREE.MeshStandardMaterial({ color: '#2a1e1a', roughness: .8 })); hair.position.set(0, .32, -.02); hair.rotation.x = .45; kid.add(hair);
const bun = new THREE.Mesh(new THREE.SphereGeometry(.055, 10, 8), hair.material); bun.position.set(0, .44, -.04); kid.add(bun);
for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.018, 8, 6), new THREE.MeshBasicMaterial({ color: '#1a1010' })); e.position.set(s * .045, .31, .12); kid.add(e); const ch = new THREE.Mesh(new THREE.SphereGeometry(.022, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff9aa0' })); ch.position.set(s * .08, .27, .1); kid.add(ch); }
const body = new THREE.Mesh(new THREE.CylinderGeometry(.08, .13, .26, 12), pj); body.position.y = .1; kid.add(body);
const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.03, .14, 4, 8), pj); arm.geometry.translate(0, .08, 0); arm.position.set(.1, .16, 0); kid.add(arm);
const kidGlow = glow('#ffe0b0', .9, .25); kidGlow.position.y = .25; kid.add(kidGlow);
const kidLight = new THREE.PointLight('#ffe8c8', 2.5, 1.6, 1.5); kidLight.position.set(0, .35, .5); kid.add(kidLight);

// ------------------------------------------------------------------ the big fish
const fish = new THREE.Group(); scene.add(fish);
const FL = 3.4;
const fishMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uGlow: { value: 1 }, uFog: { value: SKY } },
  vertexShader: `uniform float uTime; varying vec3 vP, vN, vV; varying float vD;
    void main(){ vec3 p = position; float t = clamp((1.7 - p.x) / 3.4, 0., 1.);
      p.z += sin(p.x * 1.6 - uTime * 3.2) * .18 * t * t;
      vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(p, 1.); vV = -mv.xyz; vD = length(mv.xyz); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform float uTime, uGlow; uniform vec3 uFog; varying vec3 vP, vN, vV; varying float vD;
    void main(){
      float t = clamp((1.7 - vP.x) / 3.4, 0., 1.);
      vec3 c = vec3(1., .9, .84);
      float pt = sin(vP.x * 2.2 + 1.3) * sin(vP.z * 4. + vP.y * 3. + .5) + .45 * sin(vP.x * 5.1 + vP.y * 2.) + .2;
      c = mix(c, vec3(1., .32, .22), smoothstep(.05, .2, pt) * step(-.15, vP.y));
      c = mix(c, vec3(1., .42, .5), t * .35);
      vec2 s = vec2(vP.x * 5.5 + (mod(floor(vP.y * 7.), 2.) * .5), vP.y * 7.);
      float sc = smoothstep(.35, .5, length(fract(s) - .5));
      c *= 1. - sc * .16 * (1. - t * .5);
      float fres = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.);
      c += vec3(1., .6, .8) * fres * .45;
      c *= (.5 + .25 * uGlow);
      c = mix(c, uFog, smoothstep(30., 80., vD));
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
{
  // a koi: a round blunt head, a thick front, a long taper to the tail
  const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40; let r; if (t >= .68) { const u = (t - .68) / .32; r = .6 * Math.sqrt(Math.max(0, 1 - u * u)); } else { const u = (.68 - t) / .68; r = .07 + .53 * (1 - u ** 1.8); } pts.push(new THREE.Vector2(Math.max(.001, r), t * FL - FL / 2)); }
  const g = new THREE.LatheGeometry(pts, 32); g.rotateZ(-Math.PI / 2); g.scale(1, .9, .72);   // head toward +x
  fish.add(new THREE.Mesh(g, fishMat));
}
const finMat = new THREE.MeshBasicMaterial({ color: '#ff7aa0', transparent: true, opacity: .6, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
const fan = (w, h, n = 7) => { const s = new THREE.Shape(); s.moveTo(0, 0); for (let i = 0; i <= n; i++) { const a = -h / 2 + h * i / n; s.quadraticCurveTo(-w * .8, a + h / n * .5 * (i % 2 ? 1 : -1), -w, a); s.lineTo(-w, a); } s.lineTo(0, 0); return new THREE.ShapeGeometry(s); };
const tail = new THREE.Mesh(fan(1.8, 2.2), finMat); tail.position.x = -FL / 2 + .1; fish.add(tail);
const dorsal = new THREE.Mesh(fan(1.1, .26, 4), finMat); dorsal.rotation.z = -.05; dorsal.position.set(.55, .5, 0); fish.add(dorsal);
const fins = [-1, 1].map((s) => { const f = new THREE.Mesh(fan(.6, .45, 4), finMat); f.position.set(.6, -.3, s * .36); f.rotation.set(s * 1.2, 0, .5); fish.add(f); return f; });
for (const s of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(.12, 14, 10), new THREE.MeshBasicMaterial({ color: '#2a1420' })); eye.position.set(1.15, .1, s * .37); fish.add(eye); const sh = new THREE.Mesh(new THREE.SphereGeometry(.04, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' })); sh.position.set(1.22, .15, s * .45); fish.add(sh); }
const fishGlow = glow('#ff8ab0', 6, .3); fish.add(fishGlow);
const fishLight = new THREE.PointLight('#ff9ac8', 6, 9, 1.5); fish.add(fishLight);
const SEAT = V(.1, .55, 0);   // where 小米 sits on its back
// bubbles and stars that come from the fish
const sparks = []; function spark(at, color, n, up = .8, life = 1.6, size = .3) { for (let i = 0; i < n; i++) { const g = glow(color, size, 1); g.position.copy(at); scene.add(g); sparks.push({ g, v: V(R(-.5, .5), R(.2, up), R(-.5, .5)), life, age: 0, size }); } }
const newStars = [];

// ------------------------------------------------------------------ where the camera stands
const SHOTS = {
  wide: { p: [V(18.5, 22.5, 26), V(-.4, 1.8, 0)], l: [V(19, 15.5, 23), V(-.4, 2.2, 0)] },
  home: { p: [V(3.4, 3.4, 10.2), V(1.1, 2.4, 3.3)], l: [V(5.8, 3.9, 13.4), V(.9, 2.2, 2.8)] },
};
const eyeNow = V(), lookNow = V(); let shot = 'wide', snap = true, tall = true;
function size() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  camera.aspect = w / h; camera.fov = w < h ? 40 : 32; camera.updateProjectionMatrix(); tall = w < h; snap = true;
}
addEventListener('resize', size); size();

// ------------------------------------------------------------------ the story's state
const S0 = () => ({ dark: 0, tower: 0, open: 0, kid: 0, ride: 0, fly: 0, back: 0, bed: 0, night: 0, near: 0 });
const S = S0();
const ORBIT = { c: V(0, 6.2, 0), r: 6.4 };
let orbitR = () => (tall ? 4.4 : 6.4);
// on the cover the fish waits up and to the left of the city, facing across it
let fishScale = 1, fishAt = V(), fishTo = V(-3.4, 8.4, 3.4), fishK = 1, heading = Math.PI / 4, orbitA = 2.2;

// ------------------------------------------------------------------ the loop
let time = 0;
const col = new THREE.Color();
function step(dt) {
  time += dt; patience += dt;
  if (hush > 0 && (hush -= dt) <= 0) quiet();
  on_(dt);
  drag += (dragTo - drag) * Math.min(1, dt * 4);
  // the sky
  moon.position.set(-30, 30, -40); moonHalo.position.copy(moon.position);
  for (const c of clouds) { c.userData.a += dt * .01; c.position.set(Math.cos(c.userData.a) * c.userData.r, c.userData.y + Math.sin(time * .2 + c.userData.a * 3) * .2, Math.sin(c.userData.a) * c.userData.r); }
  bigCloud.position.copy(tall ? CLOUD_TALL : CLOUD_WIDE); bigCloud.position.y += Math.sin(time * .6) * .15;
  // the city's lights: windows go out as the night goes on; 小米's stays on until bedtime
  const lightsOn = 1 - S.dark * .82;
  winMats.forEach((m, k) => { m.emissiveIntensity = 1.4 * clamp(lightsOn * 1.4 - k * .1 * S.dark); });
  for (const s of signs) { const on = clamp(1 - S.dark * 1.3 + .3) * (s.flick ? (Math.sin(time * 9 + s.phase) > -.6 ? 1 : .25) : 1); s.s.material.opacity = .9 * on; s.sg.material.opacity = .32 * on; }
  lanterns.forEach((l, i) => { l.material.opacity = .9 * (.4 + .6 * lightsOn) * (.85 + .15 * Math.sin(time * 3 + i)); });
  for (const c of cars) { c.t = (c.t + c.v * dt * (1 - S.dark * .6) + 1) % 1; const u = c.t * 9.4 - 4.7; if (c.along === 2) c.g.position.set(u, .08, c.lane + (c.v > 0 ? .15 : -.15)); else c.g.position.set(c.lane + (c.v > 0 ? .15 : -.15), .08, u); c.g.material.opacity = .9 * (1 - S.dark * .7); }
  // the tower: lamps light up from the bottom; then it softly breathes
  const lit = S.tower * (TOWER_H + 1.5);
  towerBits.forEach((b, i) => { const on = clamp((lit - b.y) * 2); col.set('#4a1810').lerp(col.clone().set(b.y > TOWER_H ? '#ffffff' : '#ff8a3a'), on); col.multiplyScalar(1 + on * (.4 + .2 * Math.sin(time * 2 + b.y))); tower.setColorAt(i, col); });
  tower.instanceColor.needsUpdate = true;
  ends.forEach((d) => { d.material.emissiveIntensity = 1.4 * clamp((lit - d.userData.y) * 2); });
  towerGlow.material.opacity = .45 * S.tower; tip.material.opacity = Math.sin(time * 3) > 0 ? 1 : .3;
  // 小米's window, shutters, and 小米
  const winOn = 1 - S.bed; winLight.material.color.set('#3a3048').lerp(col.set('#ffd88a'), winOn); winGlow.material.opacity = .6 * winOn * (1 + .3 * S.near);
  shutters.forEach((p, i) => { p.rotation.y = (i ? -1 : 1) * -ease(S.open) * 1.9; });
  kid.visible = S.kid > .01;
  if (S.ride < .01 || S.back >= 1) { kid.position.copy(WIN).add(V(0, -.33 + .12 * ease(S.kid) - .2 * S.bed, -.2 + .28 * ease(S.kid) - .2 * S.bed)); kid.rotation.set(0, 0, 0); arm.rotation.z = -.4 - (S.kid > .9 && S.ride < .01 && S.bed < .1 ? 1.6 + Math.sin(time * 8) * .5 : 0); }
  // the fish: round and round the city, or off to where the story sends it
  orbitA += dt * .22 * (fishTo ? .3 : 1);
  const orbit = V(Math.cos(orbitA) * orbitR(), ORBIT.c.y + Math.sin(time * .7) * .4, Math.sin(orbitA) * orbitR());
  if (!tale && !over && !rounds && fishTo) fishTo.copy(tall ? V(-.2, 9.8, .2) : V(4.6, 7.2, -1.4));
  const want = fishTo ? orbit.clone().lerp(fishTo, ease(fishK)) : orbit;
  if (snap) fishAt.copy(want);
  const vel = want.clone().sub(fishAt); fishAt.lerp(want, Math.min(1, dt * 2.2));
  if (vel.lengthSq() > 1e-4) { const d = ((Math.atan2(-vel.z, vel.x) - heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI; heading += d * Math.min(1, dt * 2.5); }
  fishScale += ((shot === 'home' ? .5 : 1.3) - fishScale) * Math.min(1, dt * 1.5); fish.scale.setScalar(fishScale);
  fish.position.copy(fishAt); fish.rotation.set(0, heading, Math.sin(time * .9) * .06 + clamp(vel.y * 3, -.3, .3));
  fishMat.uniforms.uTime.value = time; fishMat.uniforms.uGlow.value = 1 + .5 * S.fly;
  tail.rotation.y = Math.sin(time * 3.2) * .35; dorsal.rotation.x = Math.sin(time * 2.1) * .15; fins.forEach((f, i) => { f.rotation.y = Math.sin(time * 4 + i * 3) * .4; });
  fishGlow.material.opacity = .35 + .2 * S.fly;
  if (S.ride > .01 && S.back < 1) { const seat = fish.localToWorld(SEAT.clone()).sub(city.position); const from = WIN.clone().add(V(0, -.21, .08)); kid.position.copy(from.lerp(seat, ease(Math.min(S.ride, 1 - S.back)))); kid.rotation.set(0, heading - Math.PI / 2, 0); arm.rotation.z = -1.8 + Math.sin(time * 5) * .3; }
  // sparks: bubbles rise and fade; stars from the tail drift up and stay in the sky
  for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.age += dt; s.g.position.addScaledVector(s.v, dt); s.v.multiplyScalar(1 - dt * .6); const k = s.age / s.life; s.g.material.opacity = 1 - k; s.g.scale.setScalar(s.size * (1 + k * .5)); if (k >= 1) { scene.remove(s.g); sparks.splice(i, 1); } }
  for (const s of newStars) { s.g.position.lerp(s.to, Math.min(1, dt * .5)); s.g.material.opacity = .9 * (.7 + .3 * Math.sin(time * 4 + s.p)); }
  starMat.opacity = .8 + .2 * S.fly;
  if (auto && !tale && !over && time > 2) begin();
  if (auto && goal && patience > 1.4) goal = null;
  const gl = goal && patience > wait ? spotOf(goal()) : (!tale && !over && time > 1.2 ? spotOf(fish.position) : null);
  mark.classList.toggle('on', !!gl); if (gl) mark.style.transform = `translate(${gl[0]}px,${gl[1]}px)`;
  // the camera eases between the whole city and 小米's window
  const [ce, cl] = SHOTS[shot][tall ? 'p' : 'l']; const k = snap ? 1 : Math.min(1, dt * 1.1); snap = false;
  eyeNow.lerp(ce, k); lookNow.lerp(cl, k);
  sound.play();
}
function draw() {
  camera.position.copy(eyeNow).applyAxisAngle(V(0, 1, 0), drag * .5); camera.lookAt(lookNow); camera.updateMatrixWorld();
  renderer.render(scene, camera);
}
function spotOf(p) { const v = p.clone().project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }
const world = (o) => o.getWorldPosition(V());

// ------------------------------------------------------------------ the story
const $ = (id) => document.getElementById(id);
const line = $('say'); let hush = 0;
function say(text, s = 0) { line.textContent = text; line.classList.add('on'); hush = s; }
const quiet = () => line.classList.remove('on');
let tale = null, rest = null, over = false, rounds = 0;
let goal = null, patience = 0, wait = .6;
function* press(at, w = .8) { goal = at; patience = 0; wait = w; yield () => !goal; sound.pop(); }
function* tween(T, f) { let t = 0, was = time; while (t < 1) { t = Math.min(1, t + (time - was) / T); was = time; f(t); yield .001; } }
/** Send the fish to a place (or back to circling with null), taking T seconds. */
function* swim(to, T = 2.2) { if (to) { fishTo = to.clone(); yield* tween(T, (t) => { fishK = t; }); } else { yield* tween(T, (t) => { fishK = 1 - t; }); fishTo = null; } }
function* tell() {
  over = false; const again = rounds++ > 0; const skip = again ? 0 : +(Q.get('act') || 0);
  $('title').classList.add('gone'); goal = null; Object.assign(S, S0()); fishTo = null; fishK = 0; shot = 'wide';
  for (const s of newStars) scene.remove(s.g); newStars.length = 0;
  sound.song(1);
  if (skip >= 1) { S.dark = 1; S.tower = 1; sound.song(2); }
  if (skip >= 2) { S.open = 1; S.kid = 1; S.ride = 1; sound.song(3); }
  if (skip >= 3) { S.fly = 1; sound.song(4); }
  if (skip < 1) {
    say('夜深了，小城里的灯，一盏一盏关了。'); yield* tween(3.2, (t) => { S.dark = t; });
    say('天上，游来一条会发光的大鱼。'); yield 2.6;
    say('点点大鱼，跟它打个招呼。'); yield* press(() => fish.position.clone());
    sound.hum(); spark(fish.position.clone().add(V(1.6, .2, 0).applyAxisAngle(V(0, 1, 0), heading)), '#c8f0ff', 8, 1.2, 1.8, .35); sound.bubbles(); sound.song(2);
    say('大鱼在找还没睡着的小朋友。'); yield 3.0;
    say('点点高高的铁塔，帮它照一照。'); yield* press(() => V(TOWER.x, 4.4, TOWER.z));
    sound.climb(); yield* tween(2.2, (t) => { S.tower = t; }); say('铁塔从下到上，亮起来了！'); yield 2.4;
  }
  if (skip < 2) {
    shot = 'home'; say('看，还有一扇窗亮着。点点它。'); S.near = 1; yield* press(() => WIN.clone());
    sound.creak(); yield* tween(1.0, (t) => { S.open = t; }); S.kid = .01; yield* tween(1.0, (t) => { S.kid = t; }); sound.giggle();
    say('是小米！她还没睡着呢。'); yield 2.6;
    say('点点大鱼，请它游过来。'); yield* swim(WIN.clone().add(V(.6, -.55, .8)), 2.6);
    yield* press(() => fish.position.clone());
    sound.hum(); say('大鱼弯下身子，小米爬了上去。'); yield* tween(1.6, (t) => { S.ride = t; }); sound.giggle(); yield 1.0;
  }
  if (skip < 3) {
    shot = 'wide'; say('点点大云朵，飞上去！'); fishTo = null; fishK = 0; yield .6; yield* press(() => bigCloud.position.clone());
    sound.whoosh(); sound.song(4);
    say('大鱼带着小米，绕着小城飞了一大圈。');
    let n = 0; yield* tween(6.0, (t) => { S.fly = Math.sin(Math.PI * t) * .8 + t * .2; ORBIT.c.y = 6.2 + Math.sin(Math.PI * t) * 2.5; if (t * 12 > n) { n++; const at = fish.localToWorld(V(-1.9, 0, 0)); spark(at, '#fff4c0', 2, .4, 1.2, .25); const g = glow('#fff4d8', R(.25, .45), .9); g.position.copy(at); scene.add(g); newStars.push({ g, to: at.clone().add(V(R(-3, 3), R(4, 9), R(-3, 3))), p: R(0, 9) }); sound.sparkle(); } });
    ORBIT.c.y = 6.2; say('大鱼的尾巴，撒下了好多星星。'); yield 3.0;
  }
  shot = 'home'; say('该回家睡觉了。点点小米的窗户。'); yield* press(() => WIN.clone());
  say('大鱼送小米回家。'); yield* swim(WIN.clone().add(V(.6, -.55, .8)), 1.3); yield* tween(.9, (t) => { S.back = t; }); S.ride = 0; say('小米爬回窗里，跟大鱼挥挥手。'); yield 1.6;
  sound.yawn(); say('小米打了个大大的哈欠。'); yield 2.4;
  sound.click(false); yield* tween(1.2, (t) => { S.bed = t; S.open = 1 - t; }); S.kid = 0; S.back = 0;
  say('晚安，小米。晚安，大鱼。'); sound.song(1, true); shot = 'wide'; yield* swim(null, 2.4); sound.chime(); yield 2.4;
  sound.song(0); over = true; yield .4; $('again').hidden = false;
}
const begin = () => { tale = tell(); rest = null; };
function on_(dt) { if (!tale) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tale.next(); if (r.done) tale = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); begin(); });
const mark = $('ring'), auto = Q.has('auto');

// ------------------------------------------------------------------ a finger: tap to go on, drag a little to turn the city
let drag = 0, dragTo = 0, down = null, moved = 0;
canvas.addEventListener('pointerdown', (ev) => { down = ev.clientX; moved = 0; });
addEventListener('pointermove', (ev) => { if (down !== null) { const d = ev.clientX - down; moved += Math.abs(d); dragTo = clamp(dragTo + d / innerWidth * 2, -1, 1); down = ev.clientX; } });
canvas.addEventListener('pointerup', (ev) => { down = null; if (moved < 12) tap(ev.clientX, ev.clientY); });
function tap(cx, cy) {
  if (!tale && !over) { begin(); return; }
  const near = Math.max(64, Math.min(innerWidth, innerHeight) * .16); const far = (p) => { const [a, b] = spotOf(p); return Math.hypot(cx - a, cy - b); };
  if (goal && far(goal()) < near) { goal = null; return; }
  if (far(fish.position) < near) { sound.bubbles(); spark(fish.position.clone(), '#c8f0ff', 5, 1, 1.4, .3); return; }
  if (kid.visible && far(world(head)) < near * .6) { sound.giggle(); return; }
  if (far(V(TOWER.x, 4, TOWER.z)) < near * .7) { sound.climb(); return; }
  if (far(PAGODA.clone().add(V(0, 1.4, 0))) < near * .7) { sound.click(true); lanterns.forEach((l) => { l.scale.setScalar(.5); setTimeout(() => l.scale.setScalar(.32), 300); }); }
}
const button = $('note'); let offNow = false; function toggle() { offNow = !offNow; sound.wake(); sound.mute(offNow); button.classList.toggle('off', offNow); button.setAttribute('aria-pressed', String(!offNow)); } button.addEventListener('click', toggle);
if (Q.has('mute')) toggle();
addEventListener('keydown', (ev) => { if (ev.code === 'KeyM' && !ev.repeat) toggle(); if ((ev.code === 'Space' || ev.code === 'Enter') && !ev.repeat && document.activeElement?.tagName !== 'BUTTON') { sound.wake(); if (!tale && !over) begin(); else goal = null; } });

let last = performance.now();
function frame(t) { const dt = Math.min(.05, (t - last) / 1000); last = t; step(dt); draw(); if (!STILL) requestAnimationFrame(frame); }
await document.fonts.load('24px Book', '鱼').catch(() => {});
if (STILL) { for (let i = 0; i < 40; i++) step(1 / 30); draw(); step(0); draw(); }   // the second pass puts the ring where the camera now is
else requestAnimationFrame(frame);
window.__WALK__ = {
  step, draw, renderer, scene, camera, begin, sound, S,
  get goal() { return goal && patience > wait ? spotOf(goal()) : null; },
  get over() { return over; }, get said() { return line.classList.contains('on') ? line.textContent : ''; },
};
