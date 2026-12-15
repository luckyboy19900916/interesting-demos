// 一串会唱歌的果子 — deep in a cave, over still water, big drop-shaped fruits hang from the vines, asleep.
// A little round fruit has fallen into the water and wants to get back up. It calls out; the child wakes the big
// fruits one by one and each one joins the song; the water sings it back; the far end of the cave lights up;
// and a stem bends down to lift the little one home. The water is a real mirror, broken into wobbling bands.
import * as THREE from 'three';
import * as sound from './sound.js';

const Q = new URLSearchParams(location.search);
const STILL = Q.has('still');
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let seed = 7; const R = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
const ease = (t) => t * t * (3 - 2 * t);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

// ------------------------------------------------------------------ renderer, camera, light
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: STILL });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
const FOG = new THREE.Color('#1c0d17');
scene.background = FOG; scene.fog = new THREE.FogExp2(FOG, 0.04);
const camera = new THREE.PerspectiveCamera(60, 1, .05, 120);
// everything above the water lives in `world`; the reflection is the same world drawn upside down
const world = new THREE.Group(); scene.add(world);
const hemi = new THREE.HemisphereLight('#9a6a98', '#2a1018', 2.2); world.add(hemi);
const fill = new THREE.PointLight('#c08098', 10, 16, 1.1); fill.position.set(0, 3.2, 4.5); world.add(fill);

// ------------------------------------------------------------------ a little noise for the cave walls
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let xf = x - xi, yf = y - yi, zf = z - zi;
  xf = xf * xf * (3 - 2 * xf); yf = yf * yf * (3 - 2 * yf); zf = zf * zf * (3 - 2 * zf);
  const l = (a, b, t) => a + (b - a) * t; const h = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return l(l(l(h(0, 0, 0), h(1, 0, 0), xf), l(h(0, 1, 0), h(1, 1, 0), xf), yf), l(l(h(0, 0, 1), h(1, 0, 1), xf), l(h(0, 1, 1), h(1, 1, 1), xf), yf), zf);
}
const fbm = (x, y, z) => { let s = 0, a = .5; for (let i = 0; i < 4; i++) { s += a * noise3(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= .5; } return s; };

function canvasTex(w, h, paint) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t; }
const glowTex = canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.2, 'rgba(255,255,255,.45)'); r.addColorStop(.55, 'rgba(255,255,255,.1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
const glow = (color, size, op = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(size); return s; };

// ------------------------------------------------------------------ the cave: a long rough tube of twisted strands, flattened where it meets the water
{
  const geo = new THREE.CylinderGeometry(1, 1, 72, 72, 110, true); geo.rotateX(Math.PI / 2); geo.translate(0, 0, -24);
  const p = geo.attributes.position; const col = new Float32Array(p.count * 3);
  const deep = new THREE.Color('#2a1420'), rust = new THREE.Color('#58262e'), pale = new THREE.Color('#7a4a58'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(y, x);
    const far = clamp(-z / 55);
    let r = (5.4 + .7 * Math.sin(z * .16 + 1) + .5 * Math.sin(z * .07)) * (1 - .3 * far);
    const n = fbm(Math.cos(a) * 1.6 + 3, Math.sin(a) * 1.6, z * .14);
    const strand = Math.sin(a * 46 + z * .9 + n * 9) * .5 + .5;
    r *= 1 + .32 * (n - .5); r += .1 * strand;
    // an arch every so often, like a doorway further in
    r -= .9 * Math.max(0, Math.sin(z * .32 + 2)) ** 8 * (Math.sin(a) > -.2 ? 1 : 0);
    let Y = Math.sin(a) * r * .82 + 1.0, X = Math.cos(a) * r;
    if (Y < -.35) Y = -.35 - (Y + .35) * .05;
    p.setXYZ(i, X, Y, z);
    c.copy(deep).lerp(rust, clamp(n * 1.5 - .25)).lerp(pale, strand ** 6 * .45 * (1 - far));
    c.multiplyScalar(.8 + .5 * clamp((Y + .3) / 5));
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  world.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, side: THREE.BackSide })));
}
// rocks at the water's edge near us
const rockMat = new THREE.MeshStandardMaterial({ color: '#7a4a4a', roughness: .95, emissive: '#1a0a0c' });
for (const [x, z, s] of [[-2.6, 2.4, 1.1], [2.9, 1.4, 1.3], [-3.4, -1.5, 1.4], [3.6, -5, 1.6], [-3.1, -7, 1.2]]) { const g = new THREE.DodecahedronGeometry(s, 1); g.scale(1.3, .5, 1); const m = new THREE.Mesh(g, rockMat); m.position.set(x, -.05, z); m.rotation.y = R(0, 3); world.add(m); }

// ------------------------------------------------------------------ vines across the roof
const vineMat = new THREE.MeshStandardMaterial({ color: '#5a2c24', roughness: .75, emissive: '#1a0806' });
const vine = (pts, r) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, r, 7), vineMat); world.add(m); return m; };
/** A vine from wall to wall that passes through `p`. */
const across = (p, r = .1, lean = 0) => vine([V(-6, p.y + .9 + R(0, .5), p.z + lean), V((p.x - 6) / 2, p.y + .25, p.z + lean / 2), V(p.x, p.y, p.z), V((p.x + 6) / 2, p.y + .3, p.z - lean / 2), V(6, p.y + 1 + R(0, .5), p.z - lean)], r);
for (const z of [2.5, -6.5, -12, -16, -21, -27, -33]) across(V(R(-1.5, 1.5), R(4.3, 5.3), z), R(.06, .14), R(-2, 2));
// two thick ropes that come down from the roof into the water
vine([V(-2.6, 6.2, -4.5), V(-3.2, 3.5, -2.2), V(-3.9, .6, .3), V(-4.1, -.4, 1.2)], .17);
vine([V(2.8, 6.0, -9), V(3.3, 3.2, -7), V(4.0, .5, -4.6), V(4.2, -.4, -4)], .15);

// ------------------------------------------------------------------ the fruits: drop-shaped, a net of cracks, a warm light inside
const dropGeo = (() => { const pts = []; const n = 28; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI; pts.push(new THREE.Vector2(Math.sin(a) * (.42 + .58 * (a / Math.PI) ** .8) * .5, -Math.cos(a) * .62)); } const g = new THREE.LatheGeometry(pts, 40); g.translate(0, -.62, 0); return g; })();   // top at 0, hangs down 1.24
const VORO = `
  vec3 h3(vec3 p){ p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453); }
  vec2 voro(vec3 x){ vec3 i = floor(x), f = fract(x); float d1 = 8., d2 = 8.;
    for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) for (int c = -1; c <= 1; c++) { vec3 g = vec3(a, b, c); vec3 r = g + h3(i + g) - f; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    return vec2(sqrt(d1), sqrt(d2)); }`;
function fruitMat(hue, scale = 3.4) {
  return new THREE.ShaderMaterial({
    uniforms: { uSmooth: { value: 0 }, uLit: { value: 0 }, uPulse: { value: 0 }, uTime: { value: 0 }, uHue: { value: new THREE.Color(hue) }, uFog: { value: FOG }, uSeed: { value: R(0, 50) }, uScale: { value: scale } },
    vertexShader: `varying vec3 vP, vN, vV; varying float vD; void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.); vV = -mv.xyz; vD = length(mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uSmooth, uLit, uPulse, uTime, uSeed, uScale; uniform vec3 uHue, uFog; varying vec3 vP, vN, vV; varying float vD; ${VORO}
    void main(){
      vec2 v = voro(vP * uScale + vec3(uSeed, uSeed * .7, uTime * .04));
      float crack = 1.;
      float cell = clamp(1. - v.x * 1.25, 0., 1.);
      vec2 w = voro(vP * uScale * 2.3 + vec3(3.1 + uSeed));
      float vein = 1. - (1. - smoothstep(.0, .03, w.y - w.x)) * .12 * (1. - uSmooth) * (1. - uLit);
      float fres = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.2);
      vec3 hot = mix(uHue, vec3(1., .95, .78), .55);
      vec3 lit = (uHue * (.45 + .7 * cell) + hot * cell * cell * .9) * crack * vein + uHue * fres * .9 + hot * .6 * (1. - fres) * (.6 + .4 * cell);
      float up = clamp(-vP.y / 1.2, 0., 1.);
      vec3 sleep = uHue * (.42 + .25 * up) * vein + uHue * fres * .55 + vec3(.06, .03, .0);
      vec3 c = mix(sleep, lit * 1.7, uLit) * (1. + uPulse * .6);
      c = mix(c, uFog, (1. - exp(-.05 * vD)) * .9);
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
}
const stemMat = new THREE.MeshStandardMaterial({ color: '#6a3a28', roughness: .7, emissive: '#1a0a06' });
const stemGeo = new THREE.CylinderGeometry(.025, .035, 1, 6); stemGeo.translate(0, -.5, 0);
const leafGeo = new THREE.SphereGeometry(.16, 10, 6); leafGeo.scale(1.2, .3, .6); leafGeo.translate(.17, 0, 0);
const leafMat = new THREE.MeshStandardMaterial({ color: '#6a9a50', roughness: .6, emissive: '#1a2a10' });
/** A fruit hanging from `top` on a stem of length `len`; `size` is about how tall the fruit is. */
function fruit(top, len, size, hue, light = true) {
  const g = new THREE.Group(); g.position.copy(top); world.add(g);
  const stem = new THREE.Mesh(stemGeo, stemMat); stem.scale.set(size * 1.4, len, size * 1.4); g.add(stem);
  const body = new THREE.Mesh(dropGeo, fruitMat(hue)); body.position.y = -len; body.scale.setScalar(size); g.add(body);
  for (const s of [-1, 1]) { const lf = new THREE.Mesh(leafGeo, leafMat); lf.scale.setScalar(size); lf.position.set(s * size * .1, -len + size * .02, 0); lf.rotation.set(0, 0, s * .9); g.add(lf); }
  const halo = glow(hue, size * 3.4, .12); halo.position.y = -len - size * .7; g.add(halo);
  const core = glow('#fff0c8', size * 1.1, 0); core.position.y = -len - size * .75; g.add(core);
  const f = { g, body, halo, core, len, size, hue: new THREE.Color(hue), lit: 0, pulse: 0, phase: R(0, 6), swing: 0, light: null };
  if (light) { f.light = new THREE.PointLight(hue, 0, 9, 1.4); f.light.position.y = -len - size * .7; g.add(f.light); }
  return f;
}
const centre = (f) => f.body.getWorldPosition(V()).add(V(0, -f.size * .7, 0));
// the three that wake up, near to far
const SING = [
  fruit(V(-1.05, 4.45, -1.3), 1.85, .72, '#ffb04a'),
  fruit(V(1.35, 4.75, -4.8), 1.75, .66, '#ff9a5c'),
  fruit(V(-.1, 4.85, -7.2), 1.6, .74, '#ffc85a'),
];
for (const f of SING) across(f.g.position, .11, R(-1, 1));
// many more further in, lit in rows at the end
const FAR = [];
for (let i = 0; i < 34; i++) { const z = -13 - i * .7 - R(0, 1); const x = R(-3.2, 3.2) * (1 - (-z - 11) / 50); const f = fruit(V(x, R(4.2, 5.4) - (-z - 11) * .03, z), R(.9, 2.2), R(.35, .7), ['#ffb04a', '#ff9a5c', '#ffc85a', '#ff8a6a'][i % 4], false); f.row = Math.floor(i / 6); FAR.push(f); }
for (let z = -12; z > -40; z -= 5) across(V(R(-1, 1), 5.2 - (-z - 11) * .03, z), .08, R(-2, 2));
// lights deep in the cave, for when the far fruits wake
const deepLights = [-15, -23, -32].map((z) => { const l = new THREE.PointLight('#ff9a50', 0, 16, 1.2); l.position.set(0, 3.2, z); world.add(l); return l; });

// ------------------------------------------------------------------ 豆豆, the little round fruit in the water, and the stem that will lift it home
const dou = new THREE.Group(); world.add(dou);
const douBody = new THREE.Mesh(new THREE.SphereGeometry(.21, 32, 24), fruitMat('#ffcf6a', 1.7)); douBody.material.uniforms.uSmooth.value = 1; douBody.material.uniforms.uLit.value = .75; dou.scale.setScalar(1.2); dou.add(douBody);
const ink = new THREE.MeshBasicMaterial({ color: '#2a1210' });
for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.026, 10, 8), ink); e.position.set(s * .075, .035, .19); e.scale.set(1, 1.3, .6); dou.add(e); const sh = new THREE.Mesh(new THREE.SphereGeometry(.008, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffffff' })); sh.position.set(s * .075 + .008, .047, .205); dou.add(sh); }
const smile = new THREE.Mesh(new THREE.TorusGeometry(.04, .009, 6, 14, Math.PI), ink); smile.rotation.z = Math.PI; smile.position.set(0, -.015, .2); dou.add(smile);
for (const s of [-1, 1]) { const ch = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ff6a7a', transparent: true, opacity: .55, depthWrite: false })); ch.scale.setScalar(.09); ch.position.set(s * .13, -.01, .17); dou.add(ch); }
const leaf = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 6), new THREE.MeshStandardMaterial({ color: '#7aa858', roughness: .6, emissive: '#1a3010' })); leaf.scale.set(1.3, .35, .7); leaf.position.set(.05, .22, 0); leaf.rotation.z = -.5; dou.add(leaf);
const douGlow = glow('#ffcf6a', 1.1, .35); dou.add(douGlow);
const douLight = new THREE.PointLight('#ffcf6a', 1.2, 3, 1.5); dou.add(douLight);
const DOU_AT = V(.5, .24, 1.2);
const spotGlow = glow('#ffe0a0', 1.2, 0); spotGlow.material.depthTest = false; world.add(spotGlow); let dripT = 0;
// its face is drawn only above the water: upside down in the reflection a smile would look like a frown
for (const m of dou.children) if (m !== douLight) m.layers.set(1);   // 豆豆 is left out of the mirror altogether: its glow touching its own reflection read as one long body
camera.layers.enable(1);
// its empty place on the vine, next to the first big fruit
const NOOK = V(-.5, 4.1, .6); across(NOOK, .1, 0);
const hookMat = new THREE.MeshStandardMaterial({ color: '#b07a48', roughness: .6, emissive: '#7a3a14', emissiveIntensity: .8 }); const hook = new THREE.Mesh(stemGeo, hookMat); world.add(hook);
const HOOK_HOME = NOOK.clone().add(V(0, -1.35, 0));
const hookTip = HOOK_HOME.clone();
const hookKnob = new THREE.Group(); world.add(hookKnob);
for (const sd of [-1, 1]) { const lf = new THREE.Mesh(leafGeo, leafMat); lf.scale.setScalar(.7); lf.rotation.set(0, sd > 0 ? 0 : Math.PI, -.5); hookKnob.add(lf); }
function placeHook() { const d = hookTip.clone().sub(NOOK); hook.position.copy(NOOK); hook.scale.set(1.2, d.length(), 1.2); hook.quaternion.setFromUnitVectors(V(0, -1, 0), d.normalize()); hookKnob.position.copy(hookTip); }

// specks floating in the warm air
const MOTES = 160; const moteGeo = new THREE.BufferGeometry(); const mp = new Float32Array(MOTES * 3); const mv = [];
for (let i = 0; i < MOTES; i++) { mp.set([R(-4, 4), R(.2, 5.5), R(-22, 3)], i * 3); mv.push(R(.02, .08)); }
moteGeo.setAttribute('position', new THREE.BufferAttribute(mp, 3));
const moteMat = new THREE.PointsMaterial({ map: glowTex, color: '#ffb070', size: .07, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false });
world.add(new THREE.Points(moteGeo, moteMat));

// ------------------------------------------------------------------ the water: a mirror of the world, broken into wobbling bands, with rings
const reflect = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
const RIPS = 4; const rips = Array.from({ length: RIPS }, () => new THREE.Vector4(0, 0, 99, 0)); let ripN = 0;
const water = new THREE.Mesh(new THREE.PlaneGeometry(16, 80), new THREE.ShaderMaterial({
  uniforms: { uRef: { value: reflect.texture }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uRip: { value: rips }, uFog: { value: FOG }, uWarm: { value: 0 } },
  vertexShader: `varying vec3 vW; varying float vD; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vec4 mv = viewMatrix * w; vD = length(mv.xyz); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform sampler2D uRef; uniform vec2 uRes; uniform float uTime, uWarm; uniform vec4 uRip[${RIPS}]; uniform vec3 uFog; varying vec3 vW; varying float vD;
  void main(){
    vec2 uv = gl_FragCoord.xy / uRes;
    float band = floor(vW.z * 2.6 + sin(vW.x * .9 + uTime * .3) * .6);
    float wob = sin(band * 1.73 + uTime * 1.2) * .5 + sin(band * 3.1 - uTime * .7) * .3;
    float ring = 0., bend = 0.;
    for (int i = 0; i < ${RIPS}; i++) { vec4 r = uRip[i]; float d = distance(vW.xz, r.xy); float k = exp(-r.z * .8) * r.w * step(0., r.z); float e = d - r.z * 1.4; ring += exp(-e * e * 18.) * k; bend += sin(e * 16.) * exp(-e * e * 3.) * k; }
    float s = 2.2 / (vD + 1.5);
    uv.x += (wob * .012 + bend * .02) * s; uv.y += (bend * .012 + abs(wob) * .004) * s;
    vec3 c = texture2D(uRef, uv).rgb * vec3(.8, .72, .82) + vec3(.035, .02, .03);
    c += vec3(1., .82, .6) * ring * (.22 + uWarm * .1);
    c += vec3(.02, .008, .016);
    c = mix(c, uFog, (1. - exp(-.035 * vD)) * .6);
    gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
}));
water.rotation.x = -Math.PI / 2; water.position.set(0, 0, -24); scene.add(water);
function ripple(x, z, s = 1) { rips[ripN].set(x, z, 0, s); ripN = (ripN + 1) % RIPS; }

// ------------------------------------------------------------------ where the camera stands
const SHOTS = { p: [V(.1, .6, 5.7), V(-.2, 2.25, -5), 64], l: [V(.2, .95, 6.4), V(-.1, 1.7, -5), 38] };
const eyeNow = V(), lookNow = V(); let fovNow = 60, tall = true;
function size() {
  const w = innerWidth, h = innerHeight; const pr = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  camera.aspect = w / h; tall = w < h;
  const bw = Math.round(w * pr), bh = Math.round(h * pr); reflect.setSize(Math.ceil(bw / 2), Math.ceil(bh / 2)); water.material.uniforms.uRes.value.set(bw, bh);
  const [e, l, f] = SHOTS[tall ? 'p' : 'l']; eyeNow.copy(e); lookNow.copy(l); fovNow = f;
}
addEventListener('resize', size); size();

// ------------------------------------------------------------------ the story's state
const S = { call: 0, hop: 0, wave: 0, lower: 0, grab: 0, carry: 0, night: 0, warm: 0, splash: 0 };
const HOME = () => ({ call: 0, hop: 0, wave: 0, lower: 0, grab: 0, carry: 0, night: 0, warm: 0, splash: 0 });

// ------------------------------------------------------------------ the loop
let time = 0;
function step(dt) {
  time += dt; patience += dt;
  if (hush > 0 && (hush -= dt) <= 0) quiet();
  on_(dt);
  drag += (dragTo - drag) * Math.min(1, dt * 4);
  const night = 1 - S.night * .6;
  // the fruits sway a little on their stems; the lit ones glow and light the walls
  for (const [i, f] of [...SING, ...FAR].entries()) {
    f.pulse = Math.max(0, f.pulse - dt * 1.5);
    const sw = Math.sin(time * .7 + f.phase) * .05 + f.swing * Math.sin(time * 6) * .12; f.swing = Math.max(0, f.swing - dt * .8);
    f.g.rotation.z = sw; f.g.rotation.x = Math.sin(time * .5 + f.phase * 2) * .03;
    const u = f.body.material.uniforms; u.uLit.value = f.lit * night; u.uPulse.value = f.pulse + (f.breathe ? .35 + .3 * Math.sin(time * 3) : 0); u.uTime.value = time;
    f.halo.material.opacity = (.2 + .5 * f.lit + .3 * f.pulse + (f.breathe ? .35 + .2 * Math.sin(time * 3) : 0)) * night; f.core.material.opacity = (.75 * f.lit + .3 * f.pulse) * night;
    if (f.light) f.light.intensity = (2.2 + 4.5 * f.lit + 3 * f.pulse) * night;
    if (i >= SING.length) f.lit += ((S.wave * 6 > f.row ? 1 : 0) - f.lit) * Math.min(1, dt * 2.5);
  }
  deepLights.forEach((l, k) => { l.intensity = 5 * clamp(S.wave * 3 - k) * night; });
  hemi.intensity = (2.6 + .3 * S.warm) * night;
  spotGlow.material.opacity = S.splash * .9; spotGlow.scale.setScalar(1.2 + (1 - S.splash) * 2.5); S.splash = Math.max(0, S.splash - dt * .3);
  hookMat.emissiveIntensity = .8 + (goal && S.lower > .5 && S.grab < .5 ? .8 + .6 * Math.sin(time * 4) : 0);
  if (S.carry === 0 && (dripT -= dt) < 0) { dripT = 2.4; ripple(DOU_AT.x, DOU_AT.z, .45); }
  // 豆豆 bobs on the water, hops when it calls, and once lifted hangs from the stem in its place
  const bob = Math.sin(time * 1.6) * .025;
  const hop = Math.sin(Math.PI * clamp(S.hop)) * .45;
  if (S.carry <= 0) {
    // the stem reaches down to the water and waits there
    hookTip.copy(HOOK_HOME).lerp(DOU_AT.clone().add(V(-.55, .3, 0)), ease(S.lower));
    dou.position.copy(DOU_AT).add(V(0, bob + hop, 0)).lerp(DOU_AT.clone().add(V(-.55, .03, 0)), ease(S.grab)); dou.rotation.set(0, -.35 + Math.sin(time * .9) * .15, Math.sin(time * 1.3) * .08);
  } else {
    const k = ease(S.carry); hookTip.copy(DOU_AT.clone().add(V(-.55, .3, 0))).lerp(HOOK_HOME, k);
    dou.position.copy(hookTip).add(V(0, -.27, 0)); dou.rotation.set(0, -.35 * (1 - k), Math.sin(time * 2.2) * .1 * (1 - k * .6));
  }
  placeHook();
  douGlow.material.opacity = (.3 + .4 * S.call) * night; douBody.material.uniforms.uLit.value = (.7 + .3 * S.call) * night; douBody.material.uniforms.uTime.value = time; douLight.intensity = (1 + 2 * S.call) * night;
  // specks drift upward and come round again
  for (let i = 0; i < MOTES; i++) { let y = mp[i * 3 + 1] + mv[i] * dt; if (y > 5.8) y = .2; mp[i * 3 + 1] = y; mp[i * 3] += Math.sin(time * .4 + i) * dt * .03; }
  moteGeo.attributes.position.needsUpdate = true; moteMat.opacity = (.35 + .3 * S.warm) * night;
  for (const r of rips) r.z += dt;
  water.material.uniforms.uTime.value = time; water.material.uniforms.uWarm.value = S.warm;
  if (auto && !tale && !over && time > 2) begin();
  if (auto && goal && patience > 1.4) goal = null;
  const gl = goal && patience > wait ? spotOf(goal()) : (!tale && !over && time > 1.2 ? spotOf(dou.getWorldPosition(V())) : null); mark.classList.toggle('on', !!gl); if (gl) { mark.style.transform = `translate(${gl[0]}px,${gl[1]}px)`; mark.style.setProperty('--d', (!tale || big) ? '120px' : '80px'); }
  sound.play();
}
function draw() {
  camera.fov = fovNow; camera.updateProjectionMatrix();
  camera.position.copy(eyeNow).add(V(drag * .7, 0, 0));
  camera.lookAt(lookNow.clone().add(V(drag * .3, 0, 0))); camera.updateMatrixWorld();
  // the reflection: the same world, upside down, seen from the same eye
  water.visible = false; world.scale.y = -1; world.updateMatrixWorld(); camera.layers.disable(1);
  renderer.setRenderTarget(reflect); renderer.render(scene, camera);
  world.scale.y = 1; world.updateMatrixWorld(); water.visible = true; camera.layers.enable(1);
  renderer.setRenderTarget(null); renderer.render(scene, camera);
}
function spotOf(p) { const v = p.clone().project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }

// ------------------------------------------------------------------ the story
const $ = (id) => document.getElementById(id);
const line = $('say'); let hush = 0;
function say(text, s = 0) { line.textContent = text; line.classList.add('on'); hush = s; }
const quiet = () => line.classList.remove('on');
let tale = null, rest = null, over = false, rounds = 0; let big = false;
let goal = null, patience = 0, wait = .6;
function* press(at, w = .8) { goal = at; patience = 0; wait = w; yield () => !goal; sound.pop(); }
function* tween(T, f) { let t = 0, was = time; while (t < 1) { t = Math.min(1, t + (time - was) / T); was = time; f(t); yield .001; } }
const WATER_AT = { p: V(-.25, 0, 2.9), l: V(-.15, 0, 1.7) }; const waterSpot = () => WATER_AT[tall ? 'p' : 'l'];
function* wakeFruit(i) {
  const f = SING[i]; f.breathe = false; sound.wakeUp(i); f.swing = 1; const c = centre(f); ripple(c.x, c.z, .8);
  yield* tween(1.3, (t) => { f.lit = ease(t); f.pulse = Math.sin(Math.PI * t); });
}
function* tell() {
  over = false; const again = rounds++ > 0; const skip = again ? 0 : +(Q.get('act') || 0);
  $('title').classList.add('gone'); goal = null; Object.assign(S, HOME());
  for (const f of [...SING, ...FAR]) { f.lit = 0; f.pulse = 0; f.breathe = false; }
  sound.song(1);
  if (skip >= 1) S.call = 1;
  if (skip >= 2) { SING.forEach((f) => { f.lit = 1; }); sound.song(4); }
  if (skip >= 3) { S.wave = 1; S.warm = 1; sound.song(5); }
  if (skip < 1) {
    say('山洞里，水静静的。'); yield 2.6;
    say('藤上垂着一串大果子，都睡着了。'); yield 3.0;
    say('小果子豆豆掉进了水里，它想回到藤上去。'); yield 3.4;
    say('点点豆豆，让它喊一声。'); big = true; yield* press(() => dou.getWorldPosition(V())); big = false;
    sound.call(); ripple(DOU_AT.x, DOU_AT.z, 1); say('喂——'); yield* tween(1.0, (t) => { S.hop = t; S.call = t; }); ripple(DOU_AT.x, DOU_AT.z, .8); sound.plink(1); yield .6;
  }
  if (skip < 2) {
    SING[0].breathe = true; SING[0].swing = 1.2; SING[0].pulse = .8; sound.note(0); say('最近的那颗大果子，好像动了一下。'); yield 2.4;
    say('点点大果子，把它叫醒。'); yield* press(() => centre(SING[0]));
    yield* wakeFruit(0); sound.song(2); say('它醒了，唱起歌来。'); yield 2.6;
    SING[1].breathe = true; say('右边那颗也想唱。点点它。'); yield* press(() => centre(SING[1]));
    yield* wakeFruit(1); sound.song(3); say('两颗一起唱。'); yield 2.2;
    SING[2].breathe = true; say('后面中间还有一颗，在睡觉呢。点点它。'); yield* press(() => centre(SING[2]));
    yield* wakeFruit(2); sound.song(4); say('三颗果子，唱成了一首歌。'); yield 2.8;
  }
  if (skip < 3) {
    say('水里也有三颗亮亮的果子。点点水面。'); yield* press(waterSpot);
    sound.swell(); const ws = waterSpot(); ripple(ws.x, ws.z, 1.6); spotGlow.position.copy(ws).add(V(0, .12, 0)); S.splash = 1; sound.song(5); say('水里的影子，也跟着唱。'); yield* tween(1.4, (t) => { S.warm = t * .5; });
    say('歌声传到了山洞深处……');
    let row = -1; yield* tween(4.5, (t) => { S.wave = t; S.warm = .5 + t * .5; const r = Math.floor(t * 6); if (r > row && r < 6) { row = r; sound.ding(r); const w2 = waterSpot(); ripple(w2.x * (1 - r / 6), w2.z + (-8 - w2.z) * r / 6, 1.4); } });
    say('整个山洞都亮起来了！'); yield 2.4;
  }
  say('藤上垂下一根细细的茎，像一只小手，伸到了水面上。'); sound.creak(); yield* tween(2.6, (t) => { S.lower = t; });
  say('点点细茎，让豆豆抓住它。'); yield* press(() => hookTip.clone());
  sound.plink(2); yield* tween(.6, (t) => { S.grab = t; }); sound.lift(); say('豆豆抓住了。嘿——咻！'); yield* tween(2.8, (t) => { S.carry = t; }); S.lower = 0; S.grab = 0;
  SING[0].swing = .6; sound.chime(); say('豆豆回到了藤上。'); yield 2.6;
  say('一串果子，一个也不少。'); yield 3.0;
  say('晚安，会唱歌的果子。'); sound.song(1, true); yield* tween(3.2, (t) => { S.night = ease(t); });
  sound.song(0); over = true; yield .4; $('again').hidden = false;
}
const begin = () => { tale = tell(); rest = null; };
function on_(dt) { if (!tale) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tale.next(); if (r.done) tale = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); S.carry = 0; begin(); });
const mark = $('ring'), auto = Q.has('auto');

// ------------------------------------------------------------------ a finger: tap to go on, drag a little to look around
let drag = 0, dragTo = 0, down = null, moved = 0;
canvas.addEventListener('pointerdown', (ev) => { down = ev.clientX; moved = 0; });
addEventListener('pointermove', (ev) => { if (down !== null) { const d = ev.clientX - down; moved += Math.abs(d); dragTo = clamp(dragTo + d / innerWidth * 2, -1, 1); down = ev.clientX; } });
canvas.addEventListener('pointerup', (ev) => { down = null; if (moved < 12) tap(ev.clientX, ev.clientY); });
const hitWater = new THREE.Plane(V(0, 1, 0), 0); const ray = new THREE.Raycaster();
function tap(cx, cy) {
  if (!tale && !over) { begin(); return; }
  const near = Math.max(64, Math.min(innerWidth, innerHeight) * .16); const far = (p) => { const [a, b] = spotOf(p); return Math.hypot(cx - a, cy - b); };
  if (goal && far(goal()) < near) { goal = null; return; }
  if (far(dou.getWorldPosition(V())) < near * .6) { sound.giggle(); S.hop = 0; let t = 0; const id = setInterval(() => { t += .05; S.hop = Math.min(1, t); if (t >= 1) { clearInterval(id); S.hop = 0; } }, 30); return; }
  const all = [...SING, ...FAR]; let best = null, bd = near * .55;
  for (const f of all) { const d = far(centre(f)); if (d < bd) { bd = d; best = f; } }
  if (best) { sound.note(all.indexOf(best)); best.pulse = 1; best.swing = .5; return; }
  ray.setFromCamera(new THREE.Vector2(cx / innerWidth * 2 - 1, 1 - cy / innerHeight * 2), camera); const p = ray.ray.intersectPlane(hitWater, V());
  if (p && p.z < 5) { ripple(p.x, p.z, .8); sound.plink(); }
}
const button = $('note'); let offNow = false; function toggle() { offNow = !offNow; sound.wake(); sound.mute(offNow); button.classList.toggle('off', offNow); button.setAttribute('aria-pressed', String(!offNow)); } button.addEventListener('click', toggle);
if (Q.has('mute')) toggle();
addEventListener('keydown', (ev) => { if (ev.code === 'KeyM' && !ev.repeat) toggle(); if ((ev.code === 'Space' || ev.code === 'Enter') && !ev.repeat && document.activeElement?.tagName !== 'BUTTON') { sound.wake(); if (!tale && !over) begin(); else goal = null; } });

let last = performance.now();
function frame(t) { const dt = Math.min(.05, (t - last) / 1000); last = t; step(dt); draw(); if (!STILL) requestAnimationFrame(frame); }
await document.fonts.load('24px Book', '果').catch(() => {});
if (STILL) { for (let i = 0; i < 40; i++) step(1 / 30); draw(); step(0); draw(); }   // the second pass puts the ring where the camera now is
else requestAnimationFrame(frame);
window.__WALK__ = {
  step, draw, renderer, scene, camera, begin, sound, S,
  get goal() { return goal && patience > wait ? spotOf(goal()) : null; },
  get over() { return over; }, get said() { return line.classList.contains('on') ? line.textContent : ''; },
};
