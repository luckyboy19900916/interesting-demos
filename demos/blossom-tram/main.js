// 开进花树的电车 — long ago an old red tram drove up here and stopped; a blossom tree grew up beside it and over it,
// and now the whole hilltop floats in the sky, mossy, with a stream running down in steps. A little fox sleeps on
// the roof. Ring the bell, shake the tree, wake the fox, watch the stream, and when it gets dark switch on the lamps.
import * as THREE from 'three';
import * as sound from './sound.js';

const Q = new URLSearchParams(location.search);
const STILL = Q.has('still');
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let seed = 21; const R = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
const ease = (t) => t * t * (3 - 2 * t);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, t) => a + (b - a) * t;

// ------------------------------------------------------------------ renderer, camera, light
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: STILL });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const DAY = new THREE.Color('#203c3a'), DUSK = new THREE.Color('#141a30');
scene.background = DAY.clone(); scene.fog = new THREE.Fog(DAY.clone(), 30, 70);
const camera = new THREE.PerspectiveCamera(34, 1, .1, 200);
const hemi = new THREE.HemisphereLight('#e8f0d8', '#2a3020', 1.6); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0d8', 2.6); sun.position.set(-6, 12, 7); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 }); sun.shadow.bias = -.002; scene.add(sun);

function canvasTex(w, h, paint, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t; }
const glowTex = canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.2, 'rgba(255,255,255,.45)'); r.addColorStop(.55, 'rgba(255,255,255,.1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); }, false);
const glow = (color, size, op = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(size); return s; };
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .8, ...o });
const add = (parent, geo, mat, pos, rot = [0, 0, 0], shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.rotation.set(...rot); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; };

// ------------------------------------------------------------------ the floating hilltop: a mossy top, cliffs of rock below
const land = new THREE.Group(); scene.add(land);
const moss = std('#5a8a3a'), moss2 = std('#7aa848'), cliff = std('#6a5446', { flatShading: true }), cliff2 = std('#4a3c36', { flatShading: true });
{
  const top = new THREE.CylinderGeometry(4.6, 4.3, .5, 8, 1); top.rotateY(Math.PI / 8); const p = top.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * R(.92, 1.06), p.getY(i), p.getZ(i) * R(.92, 1.06)); top.computeVertexNormals();
  add(land, top, moss, [0, -.25, 0]);
  for (let i = 0; i < 9; i++) { const g = new THREE.DodecahedronGeometry(R(1.4, 2.2), 0); g.scale(1, R(1.2, 1.8), 1); const a = i / 9 * Math.PI * 2; add(land, g, i % 2 ? cliff : cliff2, [Math.cos(a) * R(2, 3.1), R(-2.2, -1.2), Math.sin(a) * R(2, 3.1)], [R(0, 3), R(0, 3), 0]); }
  for (let i = 0; i < 4; i++) { const g = new THREE.DodecahedronGeometry(R(1.2, 1.8), 0); g.scale(1, 1.6, 1); add(land, g, cliff2, [R(-1.2, 1.2), R(-4, -3), R(-1.2, 1.2)], [R(0, 3), R(0, 3), 0]); }
  add(land, new THREE.ConeGeometry(1.4, 2.6, 6), cliff2, [0, -5.4, 0], [Math.PI, 0, 0]);
}
// moss and little bushes, lots of them
const bushGeo = new THREE.IcosahedronGeometry(1, 1);
const bushes = new THREE.InstancedMesh(bushGeo, std('#ffffff', { roughness: .9 }), 260); bushes.castShadow = true; bushes.receiveShadow = true;
{ const M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); let n = 0;
  for (let i = 0; i < 260; i++) {
    const a = R(0, Math.PI * 2), r = Math.sqrt(R(.05, 1)) * 4.3; let x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(z - .3) < 1.0 && x > -2.6 && x < 1.9) continue;   // not where the tram stands
    if (x > 1.6 && z > .9 && z < 2.6) continue;   // nor in the stream
    const s = R(.12, .34) * (r > 3.4 ? 1.25 : 1); q.setFromAxisAngle(V(0, 1, 0), R(0, 6)); M.compose(V(x, s * .4, z), q, V(s, s * R(.6, 1), s)); bushes.setMatrixAt(n, M);
    bushes.setColorAt(n, c.set(['#3e6a2a', '#56843a', '#2e5a26', '#6a9640', '#48763a'][Math.floor(R(0, 5))])); n++;
  }
  // a skirt of hanging moss down the cliffs
  for (let i = 0; i < 60 && n < 260; i++) { const a = R(0, Math.PI * 2), r = R(3.9, 4.5); q.setFromAxisAngle(V(0, 1, 0), R(0, 6)); const s = R(.25, .45); M.compose(V(Math.cos(a) * r, R(-1.2, -.2), Math.sin(a) * r), q, V(s, s * 1.6, s)); bushes.setMatrixAt(n, M); bushes.setColorAt(n, c.set(R() < .5 ? '#4a7a30' : '#3a5a28')); n++; }
  bushes.count = n; land.add(bushes);
}
// little flowers in the moss
const flowers = []; for (let i = 0; i < 40; i++) { const a = R(0, 6.28), r = R(1, 4.2); const f = add(land, new THREE.SphereGeometry(.07, 6, 4), std(['#fff4e8', '#ffd0e0', '#ffe080'][i % 3], { emissive: '#302010' }), [Math.cos(a) * r, .35, Math.sin(a) * r], [0, 0, 0], false); flowers.push(f); }

// ------------------------------------------------------------------ the stream: down the right side in steps, into the sky
const waterMat = new THREE.MeshStandardMaterial({ color: '#8ad8f0', roughness: .15, metalness: .1, emissive: '#1a4a5a', transparent: true, opacity: .9 });
const STEPS = [];
for (let i = 0; i < 7; i++) {
  const x = 2.4 + i * .42, y = .02 - i * .55, z = 1.7 + i * .25;
  const st = add(land, new THREE.BoxGeometry(.9, .12, 1.0), cliff, [x, y - .08, z], [0, 0, 0]);
  const w = add(land, new THREE.BoxGeometry(.8, .05, .9), waterMat, [x, y + .01, z], [0, 0, 0], false);
  const fall = add(land, new THREE.PlaneGeometry(.75, .55), new THREE.MeshBasicMaterial({ color: '#e8fbff', transparent: true, opacity: .75, side: THREE.DoubleSide }), [x + .45, y - .27, z + .12], [0, Math.PI / 2 - .5, 0], false);
  STEPS.push({ w, fall, x, y, z });
}
const foam = []; for (let i = 0; i < 24; i++) { const g = glow('#e8fbff', .25, .6); land.add(g); foam.push({ g, k: R(0, 1), s: R(.3, .6) }); }
const fishy = new THREE.Group(); land.add(fishy); fishy.visible = false;
{ const b = add(fishy, new THREE.SphereGeometry(.12, 10, 8), std('#ff8a4a', { emissive: '#401808' }), [0, 0, 0]); b.scale.set(1.6, 1, .7); const t = add(fishy, new THREE.ConeGeometry(.09, .16, 4), b.material, [-.22, 0, 0], [0, 0, Math.PI / 2]); }

// ------------------------------------------------------------------ the tram
const tram = new THREE.Group(); tram.position.set(-.4, .05, .3); tram.rotation.y = -.08; land.add(tram);
const red = std('#b8382e', { roughness: .6 }), cream = std('#f0e2c4', { roughness: .7 }), darkMetal = std('#3a3430', { roughness: .5, metalness: .5 }), roofMat = std('#7a6a5a', { roughness: .8 });
const winMat = new THREE.MeshStandardMaterial({ color: '#6a8aa0', roughness: .1, metalness: .2, emissive: '#ffb860', emissiveIntensity: 0 });
const TL = 3.6, TW = 1.25, TH = 1.25;
add(tram, new THREE.BoxGeometry(TL, TH * .45, TW), red, [0, .55, 0]);
add(tram, new THREE.BoxGeometry(TL, TH * .55, TW * .98), cream, [0, 1.12, 0]);
add(tram, new THREE.BoxGeometry(TL * 1.02, .06, TW * 1.04), red, [0, .82, 0]);
const roofGeo = new THREE.CylinderGeometry(TW * .62, TW * .62, TL * 1.04, 16, 1, false, -Math.PI / 2 - .9, 1.8); roofGeo.rotateZ(Math.PI / 2); roofGeo.scale(1, .5, 1);
add(tram, roofGeo, roofMat, [0, 1.32, 0]);
const windows = [];
for (const s of [-1, 1]) for (let i = 0; i < 6; i++) windows.push(add(tram, new THREE.PlaneGeometry(.42, .42), winMat, [-TL / 2 + .4 + i * .56, 1.13, s * (TW / 2 * .98 + .005)], [0, s > 0 ? 0 : Math.PI, 0], false));
// front end: a big window, the headlamp, the little bell on the roof
add(tram, new THREE.PlaneGeometry(.9, .5), winMat, [TL / 2 + .005, 1.13, 0], [0, Math.PI / 2, 0], false);
const lampMat = new THREE.MeshStandardMaterial({ color: '#ffe8b0', emissive: '#ffc060', emissiveIntensity: .1 });
const headlamp = add(tram, new THREE.SphereGeometry(.11, 12, 8), lampMat, [TL / 2 + .02, .55, 0], [0, 0, 0], false);
const headGlow = glow('#ffc060', 1.6, 0); headGlow.position.set(TL / 2 + .15, .55, 0); tram.add(headGlow);
const headLight = new THREE.SpotLight('#ffd890', 0, 8, .6, .6, 1.2); headLight.position.set(TL / 2 + .1, .55, 0); headLight.target.position.set(TL / 2 + 4, -.2, 0); tram.add(headLight, headLight.target);
const bellGroup = new THREE.Group(); bellGroup.position.set(TL / 2 - .3, 1.62, 0); bellGroup.scale.setScalar(1.7); tram.add(bellGroup);
add(bellGroup, new THREE.CylinderGeometry(.03, .03, .16, 6), darkMetal, [0, .06, 0]);
const bellCup = add(bellGroup, new THREE.SphereGeometry(.11, 14, 10, 0, Math.PI * 2, 0, Math.PI * .6), std('#ffc840', { metalness: .6, roughness: .3, emissive: '#7a5010' }), [0, .1, 0], [Math.PI, 0, 0]);
for (const x of [-1.1, 1.1]) for (const s of [-1, 1]) add(tram, new THREE.CylinderGeometry(.22, .22, .1, 14), darkMetal, [x, .2, s * .5], [Math.PI / 2, 0, 0]);
// two rails, half hidden in the moss
for (const s of [-1, 1]) add(land, new THREE.BoxGeometry(6, .05, .06), darkMetal, [-.4, .02, .3 + s * .5], [0, -.08, 0], false);
// roof moss: little clumps on the roof that turn pink when the petals fall
const roofMoss = new THREE.InstancedMesh(bushGeo, std('#ffffff', { roughness: .9 }), 40); { const M = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < 40; i++) { const s = R(.12, .22); M.compose(V(R(-TL / 2 + .2, TL / 2 - .2), 1.58 + s * .3, R(-.35, .35)), q, V(s, s * .6, s)); roofMoss.setMatrixAt(i, M); roofMoss.setColorAt(i, new THREE.Color('#6a9a3a')); } } tram.add(roofMoss);

// ------------------------------------------------------------------ the blossom tree: a twisting trunk, big pink clouds of flowers
const tree = new THREE.Group(); tree.position.set(.2, 0, -1.4); land.add(tree);
const bark = std('#5a3a2a', { roughness: .9 });
const branchTo = [];
function limb(from, to, r0, r1) { const c = new THREE.CatmullRomCurve3([from, from.clone().lerp(to, .5).add(V(R(-.3, .3), R(0, .3), R(-.3, .3))), to]); const g = new THREE.TubeGeometry(c, 12, r0, 8); const p = g.attributes.position; const n = p.count; for (let i = 0; i < n; i++) { const t = Math.floor(i / 9) / 12; const k = mix(1, r1 / r0, t); const ctr = c.getPoint(t); p.setXYZ(i, ctr.x + (p.getX(i) - ctr.x) * k, ctr.y + (p.getY(i) - ctr.y) * k, ctr.z + (p.getZ(i) - ctr.z) * k); } g.computeVertexNormals(); add(tree, g, bark, [0, 0, 0]); branchTo.push(to); }
limb(V(0, 0, 0), V(.2, 2.6, .2), .45, .3);
limb(V(.2, 2.5, .2), V(-1.8, 3.8, 1.2), .28, .1);
limb(V(.2, 2.5, .2), V(1.9, 3.6, .9), .26, .1);
limb(V(.2, 2.5, .2), V(.4, 4.3, -.6), .25, .1);
limb(V(.1, 1.6, .1), V(-2.2, 2.5, -.4), .2, .08);
limb(V(.1, 1.2, .1), V(2.3, 2.0, -.5), .18, .07);
const roots = [[-.9, .6], [.8, .5], [.2, -.9]]; for (const [x, z] of roots) limb(V(0, .6, 0), V(x, -.1, z), .2, .08);
// flowers: many small soft balls in five pinks, clustered around the branch ends
const BLOOM = 1500;
const bloomMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .9, emissive: '#5a2038', emissiveIntensity: .38 });
const blooms = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), bloomMat, BLOOM); blooms.castShadow = true;
const bloomAt = []; { const M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); const pinks = ['#f8b8cc', '#f4a0bc', '#ffd4e0', '#ec8cae', '#ffe4ec'];
  const centers = [...branchTo.slice(1, 6), V(.3, 3.3, .3), V(-.8, 3.4, .6), V(1, 3.2, .4)];
  for (let i = 0; i < BLOOM; i++) { const ctr = centers[i % centers.length]; const d = V(R(-1, 1), R(-.6, .8), R(-1, 1)).normalize().multiplyScalar(Math.pow(R(0, 1), .5) * 1.25); const p = ctr.clone().add(d); const s = R(.07, .16); q.setFromEuler(new THREE.Euler(R(0, 3), R(0, 3), 0)); M.compose(p, q, V(s, s, s)); blooms.setMatrixAt(i, M); const up = clamp(d.y / 1.25 * .5 + .5); const tint = (i % centers.length) % 3; c.set(pinks[Math.floor(R(0, 5))]).lerp(new THREE.Color(['#c85c88', '#d87898', '#b8507c'][tint]), (1 - up) * .7).lerp(new THREE.Color('#fff4f6'), up * up * .55); if (R() < .06) c.set('#7aa04a'); blooms.setColorAt(i, c); bloomAt.push(p.clone().add(tree.position)); }
}
tree.add(blooms);
// petals drifting down
const PET = 140; const petals = new THREE.InstancedMesh(new THREE.PlaneGeometry(.08, .06), new THREE.MeshBasicMaterial({ color: '#ffd0de', side: THREE.DoubleSide, transparent: true, opacity: .95 }), PET);
const pet = []; for (let i = 0; i < PET; i++) pet.push({ p: V(R(-4, 4), R(-2, 5), R(-4, 4)), v: V(R(-.2, .2), -R(.15, .35), R(-.1, .1)), r: V(R(0, 6), R(0, 6), R(0, 6)), w: R(1, 3), live: i < 30 });
scene.add(petals);

// ------------------------------------------------------------------ the little fox
const fox = new THREE.Group(); fox.scale.setScalar(1.7); tram.add(fox);
const furMat = std('#e07a30', { roughness: .85 }), whiteFur = std('#fff4e8', { roughness: .85 }), ink = new THREE.MeshBasicMaterial({ color: '#201410' });
const foxBody = add(fox, new THREE.SphereGeometry(.26, 16, 12), furMat, [0, .2, 0]); foxBody.scale.set(1.3, .8, 1);
const foxHead = new THREE.Group(); foxHead.position.set(.3, .3, 0); fox.add(foxHead);
add(foxHead, new THREE.SphereGeometry(.17, 16, 12), furMat, [0, 0, 0]);
add(foxHead, new THREE.ConeGeometry(.09, .2, 10), whiteFur, [.17, -.04, 0], [0, 0, -Math.PI / 2]);
add(foxHead, new THREE.SphereGeometry(.03, 8, 6), ink, [.27, -.03, 0]);
const ears = [-1, 1].map((s) => add(foxHead, new THREE.ConeGeometry(.07, .16, 4), furMat, [-.02, .16, s * .09], [s * .25, 0, 0]));
const eyes = [-1, 1].map((s) => { const e = add(foxHead, new THREE.SphereGeometry(.028, 8, 6), ink, [.12, .05, s * .09], [0, 0, 0], false); return e; });
const shut = [-1, 1].map((s) => { const e = add(foxHead, new THREE.TorusGeometry(.03, .008, 4, 8, Math.PI), ink, [.13, .04, s * .09], [0, Math.PI / 2, Math.PI], false); return e; });
const tailGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-.25, .15, 0), V(-.5, .2, .2), V(-.35, .22, .45), V(0, .2, .45)]), 16, .1, 8);
const foxTail = add(fox, tailGeo, furMat, [0, 0, 0]);
const tailTip = add(fox, new THREE.SphereGeometry(.1, 10, 8), whiteFur, [0, .2, .45]);
const ROOF_SPOT = V(-.9, 1.58, 0), WINDOW_SPOT = V(TL / 2 - .5, .02, TW / 2 + .4);

// fireflies at dusk
const flies = []; for (let i = 0; i < 30; i++) { const g = glow('#e8ff90', .22, 0); scene.add(g); flies.push({ g, c: V(R(-4, 4), R(.3, 3.5), R(-3, 4)), p: R(0, 9), s: R(.5, 1.2) }); }
// lanterns along the tram's side come on at dusk
const winLights = [V(-.8, 1.2, 1.5), V(.8, 1.2, 1.5)].map((p) => { const l = new THREE.PointLight('#ffb860', 0, 5, 1.6); l.position.copy(p); tram.add(l); return l; });

// ------------------------------------------------------------------ where the camera stands
const SHOTS = {
  wide: { p: [V(13.6, 10.4, 18.6), V(.2, .4, .2)], l: [V(13.6, 6.4, 18.6), V(-.6, -.9, 1.6)] },
  close: { p: [V(6.6, 4.4, 10.4), V(.6, 1.0, .8)], l: [V(8.4, 3.6, 10.2), V(.6, .7, .9)] },
};
const eyeNow = V(), lookNow = V(); let shot = 'wide', snap = true, tall = true;
function size() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  camera.aspect = w / h; camera.fov = w < h ? 42 : 32; camera.updateProjectionMatrix(); tall = w < h; snap = true;
}
addEventListener('resize', size); size();

// ------------------------------------------------------------------ the story's state
const S0 = () => ({ bell: 0, ring: 0, shake: 0, pink: 0, awake: 0, sneeze: 0, down: 0, flow: 0, jump: 0, dusk: 0, lamps: 0, sleep: 0 });
const S = S0();

// ------------------------------------------------------------------ the loop
let time = 0;
const M4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), c4 = new THREE.Color();
function step(dt) {
  time += dt; patience += dt;
  if (hush > 0 && (hush -= dt) <= 0) quiet();
  on_(dt);
  drag += (dragTo - drag) * Math.min(1, dt * 4);
  land.position.y = Math.sin(time * .5) * .12; land.rotation.y = Math.sin(time * .2) * .03;
  // day turns to dusk
  const d = S.dusk; scene.background.copy(DAY).lerp(DUSK, d); scene.fog.color.copy(scene.background);
  hemi.intensity = mix(1.6, .85, d); sun.intensity = mix(2.6, .35, d); sun.color.set('#fff0d8').lerp(c4.set('#ffb080'), d);
  // the tram: bell swings, lamp, windows
  bellCup.rotation.z = Math.sin(time * 18) * .5 * S.ring; S.ring = Math.max(0, S.ring - dt * .8);
  lampMat.emissiveIntensity = .1 + 2.4 * S.bell + 1.5 * S.lamps; headGlow.material.opacity = .9 * Math.max(S.bell * .6, S.lamps); headLight.intensity = 10 * Math.max(S.bell * .4, S.lamps);
  winMat.emissiveIntensity = 1.6 * S.lamps; winLights.forEach((l) => { l.intensity = 4 * S.lamps; });
  tram.position.y = .05 + Math.abs(Math.sin(time * 30)) * .015 * S.ring;
  // the tree shakes in the wind; petals fall; the roof goes pink
  tree.rotation.z = Math.sin(time * 6) * .03 * S.shake + Math.sin(time * .8) * .006; tree.rotation.x = Math.sin(time * 5) * .02 * S.shake; S.shake = Math.max(0, S.shake - dt * .35);
  for (let i = 0; i < 40; i++) roofMoss.setColorAt(i, c4.set('#6a9a3a').lerp(new THREE.Color(i % 3 ? '#ffc0d4' : '#ffe0ea'), clamp(S.pink * 1.6 - (i % 7) / 10))); roofMoss.instanceColor.needsUpdate = true;
  const liveN = 30 + Math.floor(110 * Math.min(1, S.shake * 1.5));
  for (let i = 0; i < PET; i++) {
    const p = pet[i]; if (!p.live && i < liveN) { p.live = true; const b = bloomAt[Math.floor(R(0, bloomAt.length))]; p.p.copy(b); }
    if (!p.live) { M4.makeScale(0, 0, 0); petals.setMatrixAt(i, M4); continue; }
    p.p.addScaledVector(p.v, dt); p.p.x += Math.sin(time * p.w + i) * dt * .3 + S.shake * dt * .8; p.r.x += dt * p.w; p.r.y += dt;
    if (p.p.y < -3) { const b = bloomAt[Math.floor(R(0, bloomAt.length))]; p.p.copy(b); if (i >= liveN) p.live = false; }
    q4.setFromEuler(e4.set(p.r.x, p.r.y, p.r.z)); M4.compose(p.p.clone().add(land.position), q4, V(1, 1, 1)); petals.setMatrixAt(i, M4);
  }
  petals.instanceMatrix.needsUpdate = true;
  // the fox: asleep curled on the roof; wakes; hops down to the window; at night curls up behind the glass
  const awake = S.awake * (1 - S.sleep);
  const where = ROOF_SPOT.clone().lerp(WINDOW_SPOT, ease(S.down)); where.y += Math.sin(Math.PI * clamp(S.down)) * .8;
  fox.position.copy(where); fox.rotation.y = mix(-.5, .9, ease(S.down)) + Math.sin(time * .7) * .05 * awake;
  foxHead.position.set(mix(.18, .3, awake), mix(.2, .38, awake), mix(.22, 0, awake)); foxHead.rotation.set(0, mix(-1.2, 0, awake) + Math.sin(time * 1.3) * .2 * awake, mix(-.4, .15, awake) + S.sneeze * .5);
  foxBody.scale.set(1.3, mix(.7, .85, awake), 1); foxTail.rotation.y = mix(0, -.6, awake) + Math.sin(time * 3) * .2 * awake; tailTip.position.set(mix(0, -.18, awake), .2, mix(.45, .3, awake));
  eyes.forEach((e) => { e.visible = awake > .5 && Math.sin(time * 2.3) < .96; }); shut.forEach((e) => { e.visible = !(awake > .5 && Math.sin(time * 2.3) < .96); });
  ears.forEach((e, i) => { e.rotation.x = (i ? 1 : -1) * (.25 + Math.max(0, Math.sin(time * 7)) * .3 * S.bell * (1 - S.awake)); });
  S.sneeze = Math.max(0, S.sneeze - dt * 3);
  // the stream: foam runs down the steps; a fish jumps
  for (const f of foam) { f.k = (f.k + dt * f.s * (.4 + S.flow)) % 1; const i = Math.min(STEPS.length - 1, Math.floor(f.k * STEPS.length)); const st = STEPS[i]; const u = f.k * STEPS.length - i; f.g.position.set(st.x + u * .4 - .2, st.y + .05 - u * .05, st.z + Math.sin(f.k * 40) * .3).add(land.position); f.g.material.opacity = (.85 * S.flow) * (1 - S.dusk * .5); }
  waterMat.emissiveIntensity = .3 + S.flow * 2.2; waterMat.color.set('#5a8a98').lerp(c4.set('#9ae4ff'), S.flow);
  STEPS.forEach((st, i) => { st.fall.material.opacity = S.flow * (.7 + .25 * Math.sin(time * 8 + i)); st.fall.visible = S.flow > .02; });
  fishy.visible = S.jump > 0 && S.jump < 1; if (fishy.visible) { const st = STEPS[3]; const u = S.jump; fishy.position.set(st.x - .3 + u * .8, st.y + Math.sin(Math.PI * u) * 1.1, st.z); fishy.rotation.z = Math.cos(Math.PI * u) * 1.2; }
  // fireflies
  for (const f of flies) { f.g.position.set(f.c.x + Math.sin(time * f.s + f.p) * .6, f.c.y + Math.sin(time * f.s * 1.3 + f.p) * .3, f.c.z + Math.cos(time * f.s * .8 + f.p) * .6).add(land.position); f.g.material.opacity = S.dusk * (.5 + .5 * Math.sin(time * 3 + f.p * 2)); }
  flowers.forEach((f, i) => { f.material.emissiveIntensity = 1 + S.dusk * .5; });
  bloomMat.emissiveIntensity = .6 + S.dusk * .9 + S.lamps * .4;
  if (auto && !tale && !over && time > 2) begin();
  if (auto && goal && patience > 1.4) goal = null;
  const gl = goal && patience > wait ? spotOf(goal()) : (!tale && !over && time > 1.2 ? spotOf(tramFront()) : null);
  mark.classList.toggle('on', !!gl); if (gl) mark.style.transform = `translate(${gl[0]}px,${gl[1]}px)`;
  const [ce, cl] = SHOTS[shot][tall ? 'p' : 'l']; const k = snap ? 1 : Math.min(1, dt * 1.1); snap = false;
  eyeNow.lerp(ce, k); lookNow.lerp(cl, k);
  sound.play();
}
function draw() {
  camera.position.copy(eyeNow).sub(lookNow).applyAxisAngle(V(0, 1, 0), drag * .5).add(lookNow); camera.lookAt(lookNow); camera.updateMatrixWorld();
  renderer.render(scene, camera);
}
function spotOf(p) { const v = p.clone().project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }
const world = (o) => o.getWorldPosition(V());
const tramFront = () => tram.localToWorld(V(TL / 2 - .35, 1.0, TW / 2));

// ------------------------------------------------------------------ the story
const $ = (id) => document.getElementById(id);
const line = $('say'); let hush = 0;
function say(text, s = 0) { line.textContent = text; line.classList.add('on'); hush = s; }
const quiet = () => line.classList.remove('on');
let tale = null, rest = null, over = false, rounds = 0;
let goal = null, patience = 0, wait = .6;
function* press(at, w = .8) { goal = at; patience = 0; wait = w; yield () => !goal; sound.pop(); }
function* tween(T, f) { let t = 0, was = time; while (t < 1) { t = Math.min(1, t + (time - was) / T); was = time; f(t); yield .001; } }
function* tell() {
  over = false; const again = rounds++ > 0; const skip = again ? 0 : +(Q.get('act') || 0);
  $('title').classList.add('gone'); goal = null; Object.assign(S, S0()); shot = 'wide';
  sound.song(1);
  if (skip >= 1) { S.bell = 1; S.pink = 1; S.awake = 1; sound.song(2); }
  if (skip >= 2) { S.down = 1; S.flow = 1; sound.song(3); }
  if (skip < 1) {
    say('很久以前，一辆小电车开上了这座山。'); yield 3.0;
    say('它停在这里，旁边长出了一棵大花树。'); yield 3.0;
    say('点点小电车，摇摇它的铃铛。'); yield* press(tramFront);
    sound.bell(); S.ring = 1; yield* tween(.8, (t) => { S.bell = t; }); sound.song(2); say('叮叮！车灯闪了一下。车顶上，有一只耳朵动了动。'); yield* tween(3.6, (t) => { S.bell = (1 - t * t * t) * (Math.sin(t * 28) > 0 ? 1 : .15); }); S.bell = 0;
    say('点点大花树，摇一摇。'); yield* press(() => tree.localToWorld(V(.3, 3.3, .3)));
    sound.gust(); S.shake = 1; say('花瓣像雨一样落下来。'); yield* tween(2.4, (t) => { S.pink = t; });
    say('一片花瓣，落在了小狐狸的鼻子上……'); yield 2.2;
    sound.sneeze(); S.sneeze = 1; say('阿嚏！'); yield* tween(1.2, (t) => { S.awake = t; }); say('小狐狸醒了。'); yield 1.8;
  }
  if (skip < 2) {
    shot = 'close'; say('点点小狐狸，跟它玩。'); yield* press(() => world(foxBody).lerp(world(foxHead), .5));
    sound.hop(); sound.giggle(); yield* tween(1.4, (t) => { S.down = t; }); sound.song(3); say('它跳下车顶，趴到了车窗下面。'); yield 2.4;
    shot = 'wide'; say('小狐狸口渴了。点点小溪。'); yield* press(() => STEPS[0].w.getWorldPosition(V()).add(V(-.15, 0, 0)));
    sound.stream(); yield* tween(1.0, (t) => { S.flow = t; }); say('小溪一级一级，哗啦啦流下去。'); yield 1.0;
    sound.plop(); yield* tween(1.2, (t) => { S.jump = t; }); S.jump = 0; sound.giggle(); say('一条小鱼跳了出来！'); yield 2.2;
  }
  say('太阳下山了。'); sound.crickets(); yield* tween(3.0, (t) => { S.dusk = t; });
  say('点点车灯，把灯打开。'); yield* press(() => world(headlamp));
  sound.lamps(); sound.song(4); yield* tween(1.4, (t) => { S.lamps = t; }); say('电车的窗户，一格一格亮了。萤火虫也来了。'); yield 3.2;
  shot = 'close'; say('点点小狐狸，跟它说晚安。'); yield* press(() => world(foxBody));
  sound.yawn(); yield* tween(1.8, (t) => { S.sleep = t; }); say('小狐狸在亮亮的窗下蜷成一团，睡着了。'); yield 2.8;
  shot = 'wide'; sound.song(1, true); say('花树下的电车，今晚也有人陪了。'); yield 3.4;
  sound.chime(); say('晚安。'); yield 2.4;
  sound.song(0); over = true; yield .4; $('again').hidden = false;
}
const begin = () => { tale = tell(); rest = null; };
function on_(dt) { if (!tale) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tale.next(); if (r.done) tale = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); begin(); });
const mark = $('ring'), auto = Q.has('auto');

// ------------------------------------------------------------------ a finger: tap to go on, drag a little to turn the hill
let drag = 0, dragTo = 0, down = null, moved = 0;
canvas.addEventListener('pointerdown', (ev) => { down = ev.clientX; moved = 0; });
addEventListener('pointermove', (ev) => { if (down !== null) { const d = ev.clientX - down; moved += Math.abs(d); dragTo = clamp(dragTo + d / innerWidth * 2, -1, 1); down = ev.clientX; } });
canvas.addEventListener('pointerup', (ev) => { down = null; if (moved < 12) tap(ev.clientX, ev.clientY); });
function tap(cx, cy) {
  if (!tale && !over) { begin(); return; }
  const near = Math.max(64, Math.min(innerWidth, innerHeight) * .16); const far = (p) => { const [a, b] = spotOf(p); return Math.hypot(cx - a, cy - b); };
  if (goal && far(goal()) < near) { goal = null; return; }
  if (far(world(foxHead)) < near * .6) { sound.giggle(); S.sneeze = .6; return; }
  if (far(world(bellGroup)) < near * .6) { sound.bell(); S.ring = 1; return; }
  if (far(tree.localToWorld(V(.3, 3.3, .3))) < near * 1.2) { sound.gust(); S.shake = Math.max(S.shake, .6); return; }
  if (far(STEPS[3].w.getWorldPosition(V())) < near) { sound.plop(); }
}
const button = $('note'); let offNow = false; function toggle() { offNow = !offNow; sound.wake(); sound.mute(offNow); button.classList.toggle('off', offNow); button.setAttribute('aria-pressed', String(!offNow)); } button.addEventListener('click', toggle);
if (Q.has('mute')) toggle();
addEventListener('keydown', (ev) => { if (ev.code === 'KeyM' && !ev.repeat) toggle(); if ((ev.code === 'Space' || ev.code === 'Enter') && !ev.repeat && document.activeElement?.tagName !== 'BUTTON') { sound.wake(); if (!tale && !over) begin(); else goal = null; } });

let last = performance.now();
function frame(t) { const dt = Math.min(.05, (t - last) / 1000); last = t; step(dt); draw(); if (!STILL) requestAnimationFrame(frame); }
await document.fonts.load('24px Book', '车').catch(() => {});
if (STILL) { for (let i = 0; i < 40; i++) step(1 / 30); draw(); step(0); draw(); }   // the second pass puts the ring where the camera now is
else requestAnimationFrame(frame);
window.__WALK__ = {
  step, draw, renderer, scene, camera, begin, sound, S,
  get goal() { return goal && patience > wait ? spotOf(goal()) : null; },
  get over() { return over; }, get said() { return line.classList.contains('on') ? line.textContent : ''; },
};
