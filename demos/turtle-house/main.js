// 驮着家的老乌龟 — at the edge of a bamboo grove an old turtle lies asleep. On its mossy shell it carries a little red
// house with a red maple growing from the roof, and in the side of the shell there is a round wooden door. Wake the
// turtle, knock on the door, shake the maple, walk down to the pond to see the leaf boats, light the lanterns, say goodnight.
import * as THREE from 'three';
import * as sound from './sound.js';

const Q = new URLSearchParams(location.search);
const STILL = Q.has('still');
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let seed = 37; const R = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
const ease = (t) => t * t * (3 - 2 * t);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, t) => a + (b - a) * t;

// ------------------------------------------------------------------ renderer, camera, light
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: STILL });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const DAY = new THREE.Color('#2c4a30'), DUSK = new THREE.Color('#121c2c');
scene.background = DAY.clone(); scene.fog = new THREE.Fog(DAY.clone(), 26, 60);
const camera = new THREE.PerspectiveCamera(34, 1, .1, 200);
const hemi = new THREE.HemisphereLight('#eef6d8', '#28301c', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff2cc', 2.8); sun.position.set(-8, 13, 3); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 34 }); sun.shadow.bias = -.002; scene.add(sun);

function canvasTex(w, h, paint, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t; }
const glowTex = canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.2, 'rgba(255,255,255,.45)'); r.addColorStop(.55, 'rgba(255,255,255,.1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); }, false);
const glow = (color, size, op = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(size); return s; };
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .8, ...o });
const add = (parent, geo, mat, pos, rot = [0, 0, 0], shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.rotation.set(...rot); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; };

// ------------------------------------------------------------------ the ground: a square of meadow, earth below, dark water all round
const land = new THREE.Group(); scene.add(land);
const HALF = 4;
add(land, new THREE.BoxGeometry(HALF * 2, .35, HALF * 2), std('#5e8c3a'), [0, -.18, 0]);
add(land, new THREE.BoxGeometry(HALF * 2 - .05, .9, HALF * 2 - .05), std('#4a3424', { roughness: .95 }), [0, -.8, 0]);
const sea = add(scene, new THREE.PlaneGeometry(80, 80), std('#16301e', { roughness: .25, metalness: .35 }), [0, -1.1, 0], [-Math.PI / 2, 0, 0], false);
// the pond at the front corner
const POND = V(.5, .0, 2.85), POND_R = 1.0;
const pondMat = new THREE.MeshStandardMaterial({ color: '#4a8a7a', roughness: .12, metalness: .2, emissive: '#183a34', emissiveIntensity: 1 });
const pond = add(land, new THREE.CircleGeometry(POND_R, 40), pondMat, [POND.x, .012, POND.z], [-Math.PI / 2, 0, 0], false);
for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; const g = new THREE.DodecahedronGeometry(R(.12, .2), 0); add(land, g, std(['#8a8478', '#6e6a60'][i % 2], { flatShading: true }), [POND.x + Math.cos(a) * (POND_R + .05), .03, POND.z + Math.sin(a) * (POND_R + .05)], [R(0, 3), R(0, 3), 0]); }
// grass, moss and little flowers
const bushGeo = new THREE.IcosahedronGeometry(1, 1);
const bushes = new THREE.InstancedMesh(bushGeo, std('#ffffff', { roughness: .9 }), 340); bushes.castShadow = true; bushes.receiveShadow = true;
{ const M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); let n = 0;
  for (let i = 0; i < 520 && n < 340; i++) {
    const x = R(-HALF + .2, HALF - .2), z = R(-HALF + .2, HALF - .2);
    if (Math.hypot(x - POND.x, z - POND.z) < POND_R + .3) continue;
    if (Math.abs(x) < 2.5 && z > -3.7 && z < 2.1) continue;   // the turtle's path
    const edge = Math.max(Math.abs(x), Math.abs(z)) > HALF - .6; const s = R(.1, .22) * (edge ? 1.3 : 1);
    q.setFromAxisAngle(V(0, 1, 0), R(0, 6)); M.compose(V(x, s * .35, z), q, V(s, s * R(.6, 1), s)); bushes.setMatrixAt(n, M);
    bushes.setColorAt(n, c.set(['#4a7a2c', '#66943c', '#3a6a28', '#7aa848', '#58883a'][Math.floor(R(0, 5))])); n++;
  }
  bushes.count = n; land.add(bushes);
}
const flowers = []; for (let i = 0; i < 36; i++) { const x = R(-HALF + .3, HALF - .3), z = R(-HALF + .3, HALF - .3); if (Math.hypot(x - POND.x, z - POND.z) < POND_R + .2 || (Math.abs(x) < 2.4 && z > -3.6 && z < 2.1)) continue; flowers.push(add(land, new THREE.SphereGeometry(.06, 6, 4), std(['#fff4e8', '#ffd060', '#ffb0c0'][i % 3], { emissive: '#302010' }), [x, .22, z], [0, 0, 0], false)); }
// stones in the grass
for (let i = 0; i < 10; i++) { const a = R(0, 6.28); add(land, new THREE.DodecahedronGeometry(R(.12, .24), 0), std('#7a6e60', { flatShading: true }), [Math.cos(a) * R(2.2, 3.6), .05, Math.sin(a) * R(2.2, 3.6)], [R(0, 3), R(0, 3), 0]); }

// ------------------------------------------------------------------ bamboo behind
const bambooMat = std('#7aa040', { roughness: .6 }), knotMat = std('#5a7a2c'), leafMat = new THREE.MeshStandardMaterial({ color: '#8ac04a', roughness: .8, side: THREE.DoubleSide, emissive: '#1a3008' });
const leafGeo = new THREE.PlaneGeometry(.5, .1); leafGeo.translate(.25, 0, 0);
const bambooLeaves = new THREE.InstancedMesh(leafGeo, leafMat, 900); bambooLeaves.castShadow = true;
const stalks = [];
{ const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); let n = 0;
  const spots = []; for (let i = 0; i < 18; i++) { const back = i % 2; spots.push(back ? V(R(-3.8, 3.6), 0, R(-3.9, -3.4)) : V(R(-3.9, -3.3), 0, R(-3.2, 1.2))); }
  for (const p of spots) {
    const h = R(4.2, 6.2); const lean = V(R(-.15, .15), 1, R(-.15, .15)).normalize();
    const stalk = new THREE.Group(); stalk.position.copy(p); stalk.quaternion.setFromUnitVectors(V(0, 1, 0), lean); land.add(stalk); stalks.push({ g: stalk, p: R(0, 9) });
    add(stalk, new THREE.CylinderGeometry(.06, .08, h, 7), bambooMat, [0, h / 2, 0]);
    for (let y = .6; y < h; y += R(.5, .7)) add(stalk, new THREE.CylinderGeometry(.09, .09, .04, 7), knotMat, [0, y, 0], [0, 0, 0], false);
    for (let k = 0; k < 34 && n < 900; k++) { const y = R(h * .4, h); const at = V(0, y, 0).applyQuaternion(stalk.quaternion).add(p); e.set(R(-.6, .6), R(0, 6.28), R(-.9, -.2)); q.setFromEuler(e); const s = R(.8, 1.3); M.compose(at, q, V(s, s, s)); bambooLeaves.setMatrixAt(n, M); n++; }
  }
  bambooLeaves.count = n; land.add(bambooLeaves);
}
// slanting light through the grove
const shaftTex = canvasTex(64, 256, (g, w, h) => { const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(.3, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); const s = g.createLinearGradient(0, 0, w, 0); s.addColorStop(0, 'rgba(0,0,0,1)'); s.addColorStop(.5, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = s; g.fillRect(0, 0, w, h); }, false);
const shafts = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4 + i * .3, 14), new THREE.MeshBasicMaterial({ map: shaftTex, color: '#fff4c8', transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.position.set(-3 + i * 1.6, 5, -1 - i * .6); m.rotation.set(0, .7, .55); scene.add(m); shafts.push(m); }

// ------------------------------------------------------------------ the old turtle
const turtle = new THREE.Group(); turtle.rotation.y = -Math.PI / 2; turtle.scale.setScalar(1.6); land.add(turtle);
const START = V(0, 0, -1.5), STOP = V(0, 0, .05);
const skin = std('#c8b07a', { roughness: .8 }), skinDark = std('#8a7046', { roughness: .9 });
const shellTex = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#6a5a3e'; g.fillRect(0, 0, w, h); for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) { const cx = (x + (y % 2) * .5) * w / 8, cy = y * h / 4.2 + 20, r = 34; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .8); } g.closePath(); g.fillStyle = ['#8a7650', '#96825a', '#7e6c4a'][(x + y) % 3]; g.fill(); g.lineWidth = 7; g.strokeStyle = '#4a3a26'; g.stroke(); } });
const shellMat = new THREE.MeshStandardMaterial({ map: shellTex, roughness: .8 });
const SHELL_Y = .55;
const shellGeo = new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2); shellGeo.scale(1.3, .9, 1.05);
add(turtle, shellGeo, shellMat, [0, SHELL_Y, 0]);
add(turtle, new THREE.TorusGeometry(1, .1, 8, 40), skinDark, [0, SHELL_Y + .02, 0], [Math.PI / 2, 0, 0]).scale.set(1.32, 1.07, 1);
add(turtle, new THREE.CylinderGeometry(1, 1, .14, 32), std('#c8b888'), [0, SHELL_Y - .08, 0]).scale.set(1.25, 1, 1.0);
// legs: thick and wrinkled, stepping when it walks
const legs = [[.7, .65], [.7, -.65], [-.7, .65], [-.7, -.65]].map(([x, z], i) => { const g = new THREE.Group(); g.position.set(x, SHELL_Y - .05, z); turtle.add(g); const l = add(g, new THREE.CylinderGeometry(.2, .24, .55, 10), skin, [0, -.25, 0]); add(g, new THREE.SphereGeometry(.26, 10, 8), skin, [.05, -.5, 0]).scale.set(1.2, .5, 1.1); return { g, ph: i === 0 || i === 3 ? 0 : Math.PI }; });
add(turtle, new THREE.ConeGeometry(.12, .4, 8), skin, [-1.35, SHELL_Y - .05, 0], [0, 0, Math.PI / 2 + .3]);
// the head: tucked in under the shell when it sleeps, stretched out when awake
const neck = new THREE.Group(); neck.position.set(1.15, SHELL_Y - .02, 0); turtle.add(neck);
const neckTube = add(neck, new THREE.CylinderGeometry(.2, .24, .6, 12), skin, [.3, 0, 0], [0, 0, Math.PI / 2 + .25]);
const head = new THREE.Group(); head.position.set(.6, .15, 0); neck.add(head);
add(head, new THREE.SphereGeometry(.3, 20, 14), skin, [0, 0, 0]).scale.set(1.35, .95, 1);
add(head, new THREE.SphereGeometry(.2, 14, 10), skinDark, [.26, -.08, 0]).scale.set(1.1, .6, .9);
const ink = new THREE.MeshBasicMaterial({ color: '#1a1410' }), eyeWhite = std('#f4ecd8', { roughness: .4 });
const eyesOpen = [], eyesShut = [];
for (const s of [-1, 1]) {
  const e = new THREE.Group(); e.position.set(.15, .1, s * .24); e.scale.setScalar(1.4); head.add(e);
  add(e, new THREE.SphereGeometry(.075, 12, 8), eyeWhite, [0, 0, 0], [0, 0, 0], false);
  const pupil = add(e, new THREE.SphereGeometry(.045, 10, 8), ink, [.03, .01, s * .04], [0, 0, 0], false); eyesOpen.push(pupil);
  const lid = add(e, new THREE.SphereGeometry(.08, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), skinDark, [0, 0, 0], [0, 0, 0], false); eyesShut.push(lid);
}
const smile = add(head, new THREE.TorusGeometry(.12, .015, 4, 12, Math.PI * .6), ink, [.33, -.1, 0], [Math.PI / 2, 0, Math.PI * .7], false);

// ------------------------------------------------------------------ on the shell: moss, the red house, the maple
const mossy = new THREE.InstancedMesh(bushGeo, std('#ffffff', { roughness: .9 }), 46); mossy.castShadow = true;
{ const M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); let n = 0;
  for (let i = 0; i < 300 && n < 46; i++) { const a = R(0, 6.28), r = Math.sqrt(R(0, 1)) * .9; const x = Math.cos(a) * r * 1.3, z = Math.sin(a) * r * 1.05; if ((x > -.6 && x < .9 && z > -.55 && z < .55) || z < -.3 || x > .9) continue; const y = SHELL_Y + .9 * Math.sqrt(Math.max(0, 1 - r * r)); const s = R(.08, .16); q.setFromAxisAngle(V(0, 1, 0), R(0, 6)); M.compose(V(x, y, z), q, V(s, s * .7, s)); mossy.setMatrixAt(n, M); mossy.setColorAt(n, c.set(['#5a8a30', '#78a840', '#4a7a2c', '#8ab84a'][Math.floor(R(0, 4))])); n++; }
  mossy.count = n; turtle.add(mossy);
}
const house = new THREE.Group(); house.position.set(.15, SHELL_Y + .82, 0); turtle.add(house);
const red = std('#b03a28', { roughness: .65 }), wood = std('#6a4428', { roughness: .85 }), roofMat = std('#3a3434', { roughness: .7 });
add(house, new THREE.BoxGeometry(1.0, .12, .9), std('#7a6a58'), [0, 0, 0]);
add(house, new THREE.BoxGeometry(.86, .62, .74), red, [0, .37, 0]);
for (const x of [-.43, .43]) for (const z of [-.37, .37]) add(house, new THREE.CylinderGeometry(.04, .04, .66, 6), wood, [x, .37, z]);
const winMat = new THREE.MeshStandardMaterial({ color: '#4a3a30', roughness: .4, emissive: '#ffb050', emissiveIntensity: 0 });
const houseWins = [[-.2, -.375, 0], [.2, -.375, 0], [.43 + .005, 0, Math.PI / 2]].map(([x, z, r]) => add(house, new THREE.PlaneGeometry(.24, .24), winMat, [x, .4, z - (r ? 0 : .005)], [0, r || Math.PI, 0], false));
const roofGeo = new THREE.ConeGeometry(.82, .5, 4, 1, true); roofGeo.rotateY(Math.PI / 4); roofGeo.scale(1.25, 1, 1.15);
add(house, roofGeo, roofMat, [0, .93, 0]);
add(house, new THREE.BoxGeometry(1.5, .05, 1.35), roofMat, [0, .69, 0]);
// two lanterns at the front corners
const lanternMat = new THREE.MeshStandardMaterial({ color: '#f0c080', emissive: '#ff9a40', emissiveIntensity: .1, roughness: .5 });
const lanterns = [-.5, .5].map((x) => { const g = new THREE.Group(); g.position.set(x, .62, -.6); house.add(g); add(g, new THREE.CylinderGeometry(.005, .005, .14, 4), wood, [0, -.02, 0], [0, 0, 0], false); const body = add(g, new THREE.CylinderGeometry(.07, .07, .14, 8), lanternMat, [0, -.15, 0], [0, 0, 0], false); const halo = glow('#ffb060', .9, 0); halo.position.set(0, -.15, 0); g.add(halo); const l = new THREE.PointLight('#ffb060', 0, 3.5, 1.6); l.position.set(0, -.15, -.1); g.add(l); return { g, halo, l }; });
// the maple: a short crooked trunk out of the roof, and a crown of red leaves
const maple = new THREE.Group(); maple.position.set(0, 1.1, 0); house.add(maple);
const bark = std('#4a3428', { roughness: .9 });
const twigEnds = [];
function limb(from, to, r0, r1) { const c = new THREE.CatmullRomCurve3([from, from.clone().lerp(to, .5).add(V(R(-.1, .1), R(0, .1), R(-.1, .1))), to]); add(maple, new THREE.TubeGeometry(c, 8, r0, 6), bark, [0, 0, 0]); twigEnds.push(to); }
limb(V(0, -.2, 0), V(.05, .7, 0), .09, .06);
limb(V(.05, .6, 0), V(-.65, 1.05, .3), .05, .03);
limb(V(.05, .6, 0), V(.7, 1.0, -.2), .05, .03);
limb(V(.05, .6, 0), V(.1, 1.25, -.4), .05, .03);
limb(V(.05, .6, 0), V(0, 1.1, .5), .05, .03);
const LEAVES = 1700;
const leafCrown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .85, emissive: '#3a0a04', emissiveIntensity: .25, flatShading: true }), LEAVES); leafCrown.castShadow = true;
const crownAt = [];
{ const M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); const reds = ['#b8482a', '#c65a30', '#a03a22', '#cc6a38', '#b05028'];
  const centers = [...twigEnds.slice(1), V(.05, 1.05, 0)];
  for (let i = 0; i < LEAVES; i++) { const ctr = centers[i % centers.length]; const d = V(R(-1, 1), R(-.5, .8), R(-1, 1)).normalize().multiplyScalar(Math.pow(R(0, 1), .5) * .33); const p = ctr.clone().add(d); const s = R(.035, .07); q.setFromEuler(new THREE.Euler(R(0, 3), R(0, 3), 0)); M.compose(p, q, V(s, s * .7, s)); leafCrown.setMatrixAt(i, M); const up = clamp(d.y / .5 * .5 + .5); c.set(reds[Math.floor(R(0, 5))]).lerp(new THREE.Color('#7a5a44'), .25).lerp(new THREE.Color('#8a1a10'), (1 - up) * .55).lerp(new THREE.Color('#ffc060'), up * up * .4); leafCrown.setColorAt(i, c); crownAt.push(p); }
}
maple.add(leafCrown);
// the round wooden door in the side of the shell, hinged on its left, with a warm room behind it
const DOOR_AT = V(.2, SHELL_Y + .28, -1.0);
const doorway = add(turtle, new THREE.CircleGeometry(.33, 28), new THREE.MeshStandardMaterial({ color: '#2a1408', emissive: '#ff9040', emissiveIntensity: 0 }), [DOOR_AT.x, DOOR_AT.y, DOOR_AT.z - .005], [0, Math.PI, 0], false);
add(turtle, new THREE.TorusGeometry(.34, .05, 6, 28), wood, [DOOR_AT.x, DOOR_AT.y, DOOR_AT.z - .01], [0, 0, 0]);
const hinge = new THREE.Group(); hinge.position.set(DOOR_AT.x + .32, DOOR_AT.y, DOOR_AT.z - .03); turtle.add(hinge);
const doorMat = std('#c88a4a', { roughness: .7, emissive: '#3a1a08' });
const door = add(hinge, new THREE.CylinderGeometry(.31, .31, .05, 28), doorMat, [-.32, 0, 0], [Math.PI / 2, 0, 0]);
for (const dx of [-.14, 0, .14]) add(hinge, new THREE.BoxGeometry(.025, .56, .02), wood, [-.32 + dx, 0, -.03], [0, 0, 0], false); add(hinge, new THREE.BoxGeometry(.5, .03, .02), wood, [-.32, .12, -.035], [0, 0, 0], false);
add(hinge, new THREE.SphereGeometry(.06, 10, 8), std('#ffd050', { metalness: .5, roughness: .3, emissive: '#6a4a10' }), [-.5, 0, -.06], [0, 0, 0], false);
const roomLight = new THREE.PointLight('#ffa050', 0, 2.5, 1.5); roomLight.position.set(DOOR_AT.x, DOOR_AT.y, DOOR_AT.z - .3); turtle.add(roomLight);

// ------------------------------------------------------------------ the little mouse who lives behind the door
const mouse = new THREE.Group(); mouse.scale.setScalar(1.5); turtle.add(mouse);
const fur = std('#b8aca0', { roughness: .9 }), pink = std('#f0a0a8', { roughness: .8 });
const mBody = add(mouse, new THREE.SphereGeometry(.13, 14, 10), fur, [0, .12, 0]); mBody.scale.set(.9, 1.1, .9);
const mHead = new THREE.Group(); mHead.position.set(0, .29, -.04); mouse.add(mHead);
add(mHead, new THREE.SphereGeometry(.1, 14, 10), fur, [0, 0, 0]);
add(mHead, new THREE.SphereGeometry(.025, 8, 6), pink, [0, -.02, -.1], [0, 0, 0], false);
const mEars = [-1, 1].map((s) => { const e = new THREE.Group(); e.position.set(s * .08, .08, 0); mHead.add(e); add(e, new THREE.CircleGeometry(.065, 14), fur, [0, 0, 0], [0, 0, 0], false).material.side = THREE.DoubleSide; add(e, new THREE.CircleGeometry(.045, 14), pink, [0, 0, -.003], [0, Math.PI, 0], false); return e; });
const mEyes = [-1, 1].map((s) => add(mHead, new THREE.SphereGeometry(.026, 8, 6), ink, [s * .045, .025, -.088], [0, 0, 0], false));
const mArm = new THREE.Group(); mArm.position.set(.1, .23, -.04); mouse.add(mArm); add(mArm, new THREE.CapsuleGeometry(.028, .12, 4, 6), fur, [0, .09, 0]); add(mArm, new THREE.SphereGeometry(.035, 8, 6), pink, [0, .17, 0], [0, 0, 0], false);
add(mouse, new THREE.TorusGeometry(.12, .012, 4, 12, Math.PI), pink, [0, .06, .1], [0, Math.PI / 2, 0], false);
const IN_HOUSE = DOOR_AT.clone().add(V(0, -.22, .25)), ON_STEP = DOOR_AT.clone().add(V(0, -.22, -.2));

// ------------------------------------------------------------------ red leaves that fall into the pond and float as little boats
const LEAF = 36; const leafBoats = new THREE.InstancedMesh(new THREE.CircleGeometry(.11, 5), new THREE.MeshStandardMaterial({ color: '#e85a24', emissive: '#5a1a08', side: THREE.DoubleSide, roughness: .7 }), LEAF);
const boats = []; for (let i = 0; i < LEAF; i++) { const onPond = i < 14; const a = R(0, 6.28), r = onPond ? Math.sqrt(R(0, 1)) * (POND_R - .2) : R(.4, 2); boats.push({ from: V(), to: onPond ? V(POND.x + Math.cos(a) * r, .03, POND.z + Math.sin(a) * r) : V(R(-1.6, 1.8), .04, R(-2, 2.2)), delay: R(0, 1.2), spin: R(-1, 1), a, r, onPond }); }
scene.add(leafBoats);
// rings on the water
const ringTex = canvasTex(128, 128, (g, w) => { g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 6, 0, 7); g.stroke(); }, false);
const ripples = []; for (let i = 0; i < 6; i++) { const m = add(land, new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ringTex, color: '#e8fff4', transparent: true, opacity: 0, depthWrite: false }), [0, .03, 0], [-Math.PI / 2, 0, 0], false); ripples.push({ m, t: 9 }); }
let nextRipple = 0; function ripple(x, z) { const r = ripples[nextRipple++ % ripples.length]; r.m.position.set(x, .035, z); r.t = 0; }
// fireflies at dusk
const flies = []; for (let i = 0; i < 28; i++) { const g = glow('#e8ff90', .22, 0); scene.add(g); flies.push({ g, c: V(R(-3.5, 3.5), R(.4, 3.4), R(-3, 3.5)), p: R(0, 9), s: R(.5, 1.2) }); }

// ------------------------------------------------------------------ where the camera stands
const SHOTS = {
  wide: { p: [V(10.5, 9.6, 12.5), V(.1, 2.6, .2)], l: [V(14.5, 8.4, 14.5), V(-.4, 2.9, .3)] },
  hero: { p: [V(10.4, 5.4, 11.2), V(.45, 2.35, -.35)], l: [V(8.3, 3.7, 8.3), V(.15, 2.2, -.1)] },
  close: { p: [V(7.6, 5.0, 8.4), V(.2, 1.7, .6)], l: [V(8.2, 4.2, 8.2), V(-.2, 1.8, .6)] },
};
const eyeNow = V(), lookNow = V(); let shot = 'hero', snap = true, tall = true;
function size() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  camera.aspect = w / h; camera.fov = w < h ? 42 : 32; camera.updateProjectionMatrix(); tall = w < h; snap = true;
}
addEventListener('resize', size); size();

// ------------------------------------------------------------------ the story's state
const S0 = () => ({ wake: 0, blink: 0, knock: 0, open: 0, out: 0, shake: 0, fall: 0, walk: 0, dusk: 0, lamps: 0, sleep: 0, home: 0, wave: 0 });
const S = S0();

// ------------------------------------------------------------------ the loop
let time = 0;
const M4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), c4 = new THREE.Color();
function step(dt) {
  time += dt; patience += dt;
  if (hush > 0 && (hush -= dt) <= 0) quiet();
  on_(dt);
  drag += (dragTo - drag) * Math.min(1, dt * 4);
  // day turns to dusk
  const d = S.dusk; scene.background.copy(DAY).lerp(DUSK, d); scene.fog.color.copy(scene.background);
  hemi.intensity = mix(1.5, .95, d); sun.intensity = mix(2.8, .3, d); sun.color.set('#fff2cc').lerp(c4.set('#ff9a70'), d);
  shafts.forEach((m, i) => { m.material.opacity = (.13 + .05 * Math.sin(time * .5 + i)) * (1 - d); });
  stalks.forEach((s) => { s.g.rotation.z = Math.sin(time * .7 + s.p) * .015; });
  // the turtle: walks from its spot to the pond, legs stepping; the head comes out, blinks, goes in again
  const w = ease(S.walk); const pos = START.clone().lerp(STOP, w); const stepping = S.walk > 0 && S.walk < 1;
  turtle.position.copy(pos); turtle.position.y = stepping ? Math.abs(Math.sin(time * 5)) * .03 : 0;
  legs.forEach((l) => { l.g.rotation.z = stepping ? Math.sin(time * 5 + l.ph) * .35 : 0; });
  const out = mix(.6, 1, S.wake) * (1 - S.sleep * .35);
  neck.position.x = mix(.95, 1.15, out); neckTube.scale.set(1, mix(.3, 1, out), 1);
  head.position.set(mix(.18, .6, out), mix(-.05, .18, out) + Math.sin(time * 1.1) * .03 * out, 0); head.rotation.set(0, Math.sin(time * .6) * .15 * out, mix(-.2, .12, out) + (stepping ? Math.sin(time * 5) * .04 : 0));
  head.scale.setScalar(mix(.8, 1, out));
  const open = S.wake > .5 && S.sleep < .5 && (STILL || Math.sin(time * 1.9) < .985) && S.blink <= 0;
  eyesOpen.forEach((e) => { e.visible = open; }); eyesShut.forEach((e) => { e.visible = !open; e.rotation.x = 0; e.position.y = .01; });
  eyesShut.forEach((e) => { e.rotation.set(0, 0, open ? 0 : -.2); });
  smile.visible = S.wake > .5; S.blink = Math.max(0, S.blink - dt);
  // the door and the mouse
  hinge.rotation.y = -1.9 * ease(S.open) + Math.sin(time * 40) * .05 * S.knock; S.knock = Math.max(0, S.knock - dt * 2);
  doorway.material.emissiveIntensity = .4 + 1.4 * S.open + 1.2 * S.lamps; roomLight.intensity = 2.5 * S.open + 2 * S.lamps;
  mouse.visible = S.out > 0 && S.home < 1;
  mouse.position.copy(IN_HOUSE).lerp(ON_STEP, ease(S.out) * (1 - ease(S.home))); mouse.position.y += Math.abs(Math.sin(time * 3)) * .02 * S.out;
  mouse.rotation.y = Math.sin(time * .9) * .25; mArm.rotation.z = S.wave > 0 ? -.55 + Math.sin(time * 9) * .4 : -2.5; S.wave = Math.max(0, S.wave - dt);
  mHead.rotation.z = Math.sin(time * 1.7) * .12; mEyes.forEach((e) => { e.scale.y = S.sleep > .5 ? .2 : (!STILL && Math.sin(time * 2.6) > .96 ? .2 : 1); });
  // the maple shakes; leaves fall onto the pond and the grass and drift
  maple.rotation.z = Math.sin(time * 7) * .05 * S.shake + Math.sin(time * .9) * .01; S.shake = Math.max(0, S.shake - dt * .5);
  const top = turtle.localToWorld(V(.15, SHELL_Y + 2.4, 0)).sub(land.position);
  for (let i = 0; i < LEAF; i++) {
    const b = boats[i]; const k = clamp((S.fall * 2.2 - b.delay) / 1.0);
    if (k <= 0) { M4.makeScale(0, 0, 0); leafBoats.setMatrixAt(i, M4); continue; }
    let p;
    if (k < 1) { p = top.clone().add(V(Math.cos(b.a) * .5, 0, Math.sin(b.a) * .5)).lerp(b.to, k); p.y = mix(top.y, b.to.y, k * k) + Math.sin(k * 9 + i) * .08 * (1 - k); }
    else if (b.onPond) { const a = b.a + time * .12 * (b.spin > 0 ? 1 : -1); p = V(POND.x + Math.cos(a) * b.r, .03 + Math.sin(time * 2 + i) * .01, POND.z + Math.sin(a) * b.r); }
    else p = b.to.clone();
    q4.setFromEuler(e4.set(k < 1 ? time * 3 + i : -Math.PI / 2, k < 1 ? time * 2 : 0, time * .3 * b.spin + i)); M4.compose(p, q4, V(1, 1, 1)); leafBoats.setMatrixAt(i, M4);
  }
  leafBoats.instanceMatrix.needsUpdate = true;
  for (const r of ripples) { r.t += dt; const k = r.t / 1.8; r.m.material.opacity = k < 1 ? (1 - k) * .8 : 0; r.m.scale.setScalar(.2 + k * 1.6); }
  pondMat.emissiveIntensity = 1 + .6 * S.lamps;
  // lanterns, windows, fireflies
  lanternMat.emissiveIntensity = .1 + 2.6 * S.lamps; lanterns.forEach((l, i) => { l.halo.material.opacity = .9 * S.lamps; l.l.intensity = 3 * S.lamps; l.g.rotation.z = Math.sin(time * 1.3 + i) * .08; });
  winMat.emissiveIntensity = 1.8 * S.lamps;
  for (const f of flies) { f.g.position.set(f.c.x + Math.sin(time * f.s + f.p) * .6, f.c.y + Math.sin(time * f.s * 1.3 + f.p) * .3, f.c.z + Math.cos(time * f.s * .8 + f.p) * .6); f.g.material.opacity = S.lamps * (.5 + .5 * Math.sin(time * 3 + f.p * 2)); }
  flowers.forEach((f) => { f.material.emissiveIntensity = 1 + S.dusk * .5; });
  if (auto && !tale && !over && time > 2) begin();
  if (auto && goal && patience > 1.4) goal = null;
  const gl = goal && patience > wait ? spotOf(goal()) : (!tale && !over && time > 1.2 ? spotOf(world(head)) : null);
  mark.classList.toggle('on', !!gl); if (gl) { mark.style.transform = `translate(${gl[0]}px,${gl[1]}px)`; mark.style.setProperty('--d', ringD + 'px'); }
  let [ce, cl] = SHOTS[shot][tall ? 'p' : 'l'];
  if (shot === 'close') { const dw = doorSpot(); ce = dw.clone().add(tall ? V(8.0, 3.8, 4.6) : V(8.0, 3.2, 4.4)); cl = dw.clone().add(tall ? V(-.5, .9, .9) : V(-.7, .7, 1.1)); } const k = snap ? 1 : Math.min(1, dt * 1.1); snap = false;
  eyeNow.lerp(ce, k); lookNow.lerp(cl, k);
  sound.play();
}
function draw() {
  camera.position.copy(eyeNow).sub(lookNow).applyAxisAngle(V(0, 1, 0), drag * .5).add(lookNow); camera.lookAt(lookNow); camera.updateMatrixWorld();
  renderer.render(scene, camera);
}
function spotOf(p) { const v = p.clone().project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }
const world = (o) => o.getWorldPosition(V());
const doorSpot = () => turtle.localToWorld(DOOR_AT.clone().add(V(0, 0, -.05)));
const crownSpot = () => maple.localToWorld(V(.05, 1.0, 0));
const lanternSpot = () => lanterns[1].g.localToWorld(V(0, -.15, 0));

// ------------------------------------------------------------------ the story
const $ = (id) => document.getElementById(id);
const line = $('say'); let hush = 0;
function say(text, s = 0) { line.textContent = text; line.classList.add('on'); hush = s; }
const quiet = () => line.classList.remove('on');
let tale = null, rest = null, over = false, rounds = 0;
let goal = null, patience = 0, wait = .6;
let ringD = 84; function* press(at, d = 84, w = .8) { goal = at; ringD = d; patience = 0; wait = w; yield () => !goal; sound.pop(); }
function* tween(T, f) { let t = 0, was = time; while (t < 1) { t = Math.min(1, t + (time - was) / T); was = time; f(t); yield .001; } }
function* tell() {
  over = false; const again = rounds++ > 0; const skip = again ? 0 : +(Q.get('act') || 0);
  $('title').classList.add('gone'); goal = null; Object.assign(S, S0()); shot = 'hero';
  sound.song(1);
  if (skip >= 1) { S.wake = 1; S.open = 1; S.out = 1; sound.song(2); }
  if (skip >= 2) { S.fall = 1; S.walk = 1; sound.song(3); }
  if (skip < 1) {
    say('竹林边，住着一只很老很老的乌龟。'); yield 3.0;
    say('它背上，驮着一个小小的家。'); yield 2.6;
    say('点点老乌龟，叫醒它。'); yield* press(() => world(head));
    sound.yawn(); yield* tween(1.8, (t) => { S.wake = t; }); sound.song(2); say('老乌龟慢慢地，伸出了头。'); yield 2.4;
    shot = 'close'; say('壳上有一扇圆圆的木门。点点它，敲一敲。'); yield* press(doorSpot);
    sound.knock(); S.knock = 1; say('咚咚！'); yield .7; sound.creak(); yield* tween(1.0, (t) => { S.open = t; }); S.out = .01; yield* tween(.9, (t) => { S.out = t; }); sound.squeak(); S.wave = 1.6;
    say('咚咚。小老鼠探出头来：早上好！'); yield 2.8;
  }
  if (skip < 2) {
    shot = 'wide'; say('点点房顶上的红叶树，摇一摇。'); yield* press(crownSpot);
    sound.rustle(); S.shake = 1; yield* tween(2.4, (t) => { S.fall = t; }); sound.song(3); say('红叶子飘呀飘，落进了小池塘。'); yield 2.4;
    say('点点小池塘，带老乌龟去看看。'); yield* press(() => POND.clone().add(V(.3, 0, .2)));
    sound.steps(); say('老乌龟慢慢走，慢慢走……'); yield* tween(2.2, (t) => { S.walk = t; }); ripple(POND.x - .3, POND.z - .5); sound.plip();
    say('走到了池塘边。'); yield 1.6; ripple(POND.x + .2, POND.z + .1); sound.plip(); S.wave = 1.4; say('红叶子变成了小船，在水上转圈圈。'); yield 2.8;
  }
  say('太阳下山了。'); sound.crickets(); yield* tween(3.0, (t) => { S.dusk = t; });
  say('点点房子前的灯笼。'); yield* press(lanternSpot, 60);
  sound.lamps(); sound.song(4); yield* tween(1.4, (t) => { S.lamps = t; }); say('灯笼亮了，萤火虫也来了。'); yield 3.0;
  shot = 'close'; say('点点小老鼠，跟它说晚安。'); yield* press(() => world(mHead));
  sound.yawn(); S.wave = 3.2; say('小老鼠挥挥手：晚安！'); yield 3.0; yield* tween(1.2, (t) => { S.home = t; }); sound.creak(); yield* tween(1.0, (t) => { S.open = 1 - t; S.sleep = t; });
  say('小老鼠回屋睡觉了，老乌龟也闭上了眼睛。'); yield 3.0;
  shot = 'wide'; sound.song(1, true); sound.chime(); say('驮着家的老乌龟，晚安。'); yield 3.4;
  sound.song(0); over = true; yield .4; $('again').hidden = false;
}
const begin = () => { tale = tell(); rest = null; };
function on_(dt) { if (!tale) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tale.next(); if (r.done) tale = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); begin(); });
const mark = $('ring'), auto = Q.has('auto');

// ------------------------------------------------------------------ a finger: tap to go on, drag a little to turn the meadow
let drag = 0, dragTo = 0, down = null, moved = 0;
canvas.addEventListener('pointerdown', (ev) => { down = ev.clientX; moved = 0; });
addEventListener('pointermove', (ev) => { if (down !== null) { const d = ev.clientX - down; moved += Math.abs(d); dragTo = clamp(dragTo + d / innerWidth * 2, -1, 1); down = ev.clientX; } });
canvas.addEventListener('pointerup', (ev) => { down = null; if (moved < 12) tap(ev.clientX, ev.clientY); });
function tap(cx, cy) {
  if (!tale && !over) { begin(); return; }
  const near = Math.max(64, Math.min(innerWidth, innerHeight) * .16); const far = (p) => { const [a, b] = spotOf(p); return Math.hypot(cx - a, cy - b); };
  if (goal && far(goal()) < near) { goal = null; return; }
  if (S.wake > .5 && far(world(head)) < near * .7) { S.blink = .3; sound.pop(); return; }
  if (far(doorSpot()) < near * .6) { sound.knock(); S.knock = .6; return; }
  if (far(crownSpot()) < near * 1.1) { sound.rustle(); S.shake = Math.max(S.shake, .6); return; }
  const hit = new THREE.Raycaster(); hit.setFromCamera(new THREE.Vector2(cx / innerWidth * 2 - 1, 1 - cy / innerHeight * 2), camera);
  const on = hit.intersectObject(pond)[0]; if (on) { ripple(on.point.x - land.position.x, on.point.z - land.position.z); sound.plip(); }
}
const button = $('note'); let offNow = false; function toggle() { offNow = !offNow; sound.wake(); sound.mute(offNow); button.classList.toggle('off', offNow); button.setAttribute('aria-pressed', String(!offNow)); } button.addEventListener('click', toggle);
if (Q.has('mute')) toggle();
addEventListener('keydown', (ev) => { if (ev.code === 'KeyM' && !ev.repeat) toggle(); if ((ev.code === 'Space' || ev.code === 'Enter') && !ev.repeat && document.activeElement?.tagName !== 'BUTTON') { sound.wake(); if (!tale && !over) begin(); else goal = null; } });

let last = performance.now();
function frame(t) { const dt = Math.min(.05, (t - last) / 1000); last = t; step(dt); draw(); if (!STILL) requestAnimationFrame(frame); }
await document.fonts.load('24px Book', '龟').catch(() => {});
if (STILL) { for (let i = 0; i < 40; i++) step(1 / 30); draw(); step(0); draw(); }   // the second pass puts the ring where the camera now is
else requestAnimationFrame(frame);
window.__WALK__ = {
  step, draw, renderer, scene, camera, begin, sound, S,
  get goal() { return goal && patience > wait ? spotOf(goal()) : null; },
  get over() { return over; }, get said() { return line.classList.contains('on') ? line.textContent : ''; },
};
