// 《独钓寒江雪》 - a block of winter river, and a panda fishing in it for what turns out to be the plug. After @gofelixpy's post on X; the code is our own.
import * as THREE from 'three';
import { T, LEVEL, HALF, HOLE, R, rnd, ground, inland, block, rocks, firs, weather, texture } from './land.js';
import { cabin, jetty, boat, extras, halo, LAMPS } from './things.js';
import { tide } from './tide.js';
import { bake } from './bake.js';
import * as sound from './sound.js';

const params = new URLSearchParams(location.search);
const el = document.getElementById('c');
const phone = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
const renderer = new THREE.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 120);
{ const c = document.createElement('canvas'); c.width = c.height = 512; const q = c.getContext('2d'); const g = q.createRadialGradient(256, 230, 20, 256, 256, 370); g.addColorStop(0, '#0d3450'); g.addColorStop(0.45, '#082437'); g.addColorStop(1, '#04111c'); q.fillStyle = g; q.fillRect(0, 0, 512, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }

// ---- light: a cold moon behind, a blue night all round; the warmth comes from the lamps ------------------------------
scene.add(new THREE.HemisphereLight(0x8fb4e6, 0x3a3f58, 0.8));
const moon = new THREE.DirectionalLight(0xb9cdf5, 1.5); moon.position.set(-9, 15, 5); moon.castShadow = true; moon.shadow.mapSize.setScalar(phone ? 1024 : 2048); Object.assign(moon.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 45 }); moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.03; scene.add(moon);

const wood = firs([[-5.9, -7.2, 5.0], [-2.7, -7.3, 6.4], [-0.9, -6.3, 4.6], [1.5, -7.0, 6.6], [3.5, -6.6, 4.7], [5.2, -6.9, 5.2], [6.9, -6.5, 3.9], [0.3, -7.6, 5.2], [-7.2, -6.0, 3.6], [4.4, -7.6, 4.0]]); scene.add(block(), rocks(), wood);
const home = cabin(); home.position.set(-3.5, ground(-3.5, -4.6) - 0.02, -4.7); home.rotation.y = 0.12; scene.add(home);
const dock = jetty(); scene.add(dock); const bits = extras(scene);
const skiff = boat(); skiff.group.position.set(2.5, 0.06, -0.9); skiff.group.rotation.set(0, -0.32, 0, 'YXZ'); scene.add(skiff.group);
// where it comes to rest when there is no river under it
const seat = (() => { const p = skiff.group.position; const [c, n] = [Math.cos(0.32), Math.sin(0.32)]; const bow = ground(p.x + c * 1.1, p.z + n * 1.1); const stern = ground(p.x - c * 1.1, p.z - n * 1.1); const right = ground(p.x - n * 0.4, p.z + c * 0.4); const left = ground(p.x + n * 0.4, p.z - c * 0.4); return { y: Math.max((bow + stern) / 2, ground(p.x, p.z)) + 0.15, pitch: Math.atan2(bow - stern, 2.2), roll: -Math.atan2(right - left, 0.8) * 0.5 }; })();

// ---- float, line ----------------------------------------------------------------------------------------------------
const floatAt = new THREE.Vector3(4.55, 0, 2.0);
const bob = new THREE.Group(); { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.16, 8), new THREE.MeshStandardMaterial({ color: 0xd8202a, emissive: 0x501010 })); a.position.y = 0.06; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 8), new THREE.MeshStandardMaterial({ color: 0xffffff })); b.position.y = 0.16; bob.add(a, b); bob.position.copy(floatAt); scene.add(bob); }
const lineGeo = new THREE.BufferGeometry(); lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(20 * 3), 3)); const fishing = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xe8e2d0, transparent: true, opacity: 0.55 })); fishing.frustumCulled = false; scene.add(fishing);

// ---- the water --------------------------------------------------------------------------------------------------------
const rings = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -99, 0)); let ringN = 0;
const splash = (x, z, k = 1) => { rings[ringN++ % rings.length].set(x, z, T.value, k); };
const lamps = [new THREE.Vector3(), new THREE.Vector3(-0.05, 1.32, -2.75), new THREE.Vector3(-2.9, 1.9, -3.4)];
const bedMap = (() => { const N = 128; const d = new Uint16Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) d[j * N + i] = THREE.DataUtils.toHalfFloat(ground((i + 0.5) / N * HALF * 2 - HALF, (j + 0.5) / N * HALF * 2 - HALF)); const t = new THREE.DataTexture(d, N, N, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
const wu = { uTime: T, uRing: { value: rings }, uLamp: { value: lamps }, uBed: { value: bedMap }, uHole: { value: HOLE }, uWhirl: { value: 0 }, uRush: { value: 0 } };
const water = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, HALF * 2, 90, 90).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, uniforms: wu,
  vertexShader: 'varying vec3 vWp; uniform vec2 uHole; uniform float uWhirl; void main() { vWp = (modelMatrix * vec4(position, 1.0)).xyz; vec2 d = vWp.xz - uHole; vWp.y -= uWhirl * 0.62 * exp(-dot(d, d) * 2.4); gl_Position = projectionMatrix * viewMatrix * vec4(vWp, 1.0); }',
  fragmentShader: /* glsl */`
    varying vec3 vWp; uniform float uTime, uWhirl, uRush; uniform vec4 uRing[8]; uniform vec3 uLamp[3]; uniform sampler2D uBed; uniform vec2 uHole;
    float hs(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
    float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      vec3 V = normalize(cameraPosition - vWp); vec2 p = vWp.xz; vec2 g = vec2(0.0);
      for (int i = 0; i < 7; i++) { float f = float(i); float a = f * 2.399 + 0.4; vec2 d = vec2(cos(a), sin(a)); float k = 1.3 + f * 0.95; g += d * cos(dot(d, p) * k + uTime * (0.7 + 0.23 * f) + f * 1.7 + 0.6 * sin(p.yx * 0.9 + f).x) * 0.022; }
      for (int i = 0; i < 4; i++) { float f = float(i); float a = f * 1.9 + 1.1; vec2 d = vec2(cos(a), sin(a)); g += d * cos(dot(d, p) * (6.5 + f * 2.3) + uTime * (1.6 + 0.4 * f) + 1.5 * sin(p.y * 1.3 + p.x * 0.7 + f)) * 0.016; }
      g *= 0.62 + 0.9 * uRush;
      float shine = 0.0, warm = 0.0;
      for (int i = 0; i < 8; i++) { vec4 r = uRing[i]; float age = uTime - r.z; if (age > 7.0) continue; vec2 d = p - r.xy; float l = length(d) + 1e-3; float front = age * 1.15;
        float w = sin((l - front) * 11.0) * smoothstep(front + 0.12, front - 0.1, l) * exp(-max(0.0, front - l) * 1.5) * exp(-age * 0.85) * r.w * 1.25; g += d / l * w * 0.62; shine += max(0.0, w) * 0.5; }
      // the river going down the hole
      float foam = 0.0; { vec2 d = p - uHole; float l = length(d) + 1e-3; float a = atan(d.y, d.x); float s = exp(-l * 0.8) * uWhirl; float arm = sin(a * 3.0 + l * 4.5 + uTime * 7.0); g += (d / l * 0.55 + vec2(-d.y, d.x) / l * 0.25) * arm * s; foam += s * smoothstep(0.15, 1.0, arm) * (0.35 + 0.65 * vn(vec2(a * 4.0, l * 8.0 - uTime * 4.0))) * smoothstep(0.1, 0.4, l); }
      vec3 N = normalize(vec3(-g.x, 1.0, -g.y)); float F = 0.025 + 0.975 * pow(1.0 - max(0.0, dot(N, V)), 5.0); vec3 Rr = reflect(-V, N);
      vec3 col = mix(vec3(0.02, 0.05, 0.08), vec3(0.06, 0.13, 0.19), Rr.y) * F * 1.2; float near = 0.0;
      for (int i = 0; i < 3; i++) { vec3 D = uLamp[i] - vWp; near += exp(-length(D) * 0.75); float al = dot(D, Rr); if (al < 0.0) continue; vec3 q = D - Rr * al; float d = length(q * vec3(1.0, 0.30, 1.0)); float s = i == 0 ? 0.36 : i == 1 ? 0.40 : 0.6; float k = i == 2 ? 0.30 : i == 1 ? 0.85 : 1.0;
        float e = (exp(-d * d / (s * s)) * 1.7 + exp(-d / (s * 1.5)) * 0.34) * k * (1.0 - 0.45 * uRush); col += vec3(1.0, 0.47, 0.11) * e; warm += e; }
      col += vec3(1.0, 0.45, 0.09) * shine * exp(-distance(p, uLamp[0].xz) * 0.38) * 1.9 + vec3(0.20, 0.34, 0.38) * shine * 0.25;
      float alpha = clamp(F * 0.75 + warm * 0.75, 0.0, 0.9);
      // where it laps at the land
      float depth = vWp.y - texture2D(uBed, p / ${(HALF * 2).toFixed(1)} + 0.5).r; float n = vn(p * 2.6 + uTime * 0.25) * 0.6 + vn(p * 8.0 - uTime * 0.4) * 0.4; float wide = 0.10 + 0.05 * sin(uTime * 0.9 + p.x * 0.7) + 0.32 * uRush;
      foam += smoothstep(wide, wide * 0.25, depth + (n - 0.5) * wide * 1.3) * (0.34 * smoothstep(-2.0, -1.0, vWp.y) + 0.6 * uRush) * (0.55 + 0.45 * vn(p * 15.0));
      foam += uRush * smoothstep(0.66, 0.80, vn(p * vec2(5.4, 8.2) + vec2(uTime * 0.6, uTime * 1.1)) * 0.65 + vn(p * 17.0) * 0.35) * 0.5;
      foam = clamp(foam, 0.0, 0.92); col = mix(col, vec3(0.40, 0.49, 0.58) + vec3(0.75, 0.34, 0.08) * near * 0.7, foam); alpha = max(alpha, foam);
      gl_FragColor = vec4(col, alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
water.renderOrder = 5; scene.add(water);
// the cut faces of the water
{
  const pos = []; const top = []; const idx = []; const N = 60;
  for (const [x0, z0, dx, dz] of [[-HALF, HALF, 1, 0], [HALF, HALF, 0, -1], [-HALF, -HALF, 0, 1]]) for (let i = 0; i <= N; i++) { const x = x0 + dx * i / N * HALF * 2; const z = z0 + dz * i / N * HALF * 2; const b = pos.length / 3; const y = Math.min(0, ground(x, z)); pos.push(x, y, z, x, y, z); top.push(1, 0); if (i) idx.push(b - 2, b - 1, b, b, b - 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('top', new THREE.Float32BufferAttribute(top, 1)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uLevel: LEVEL }, vertexShader: 'attribute float top; uniform float uLevel; varying float vY; void main() { vec3 p = position; p.y = mix(p.y, max(p.y, uLevel), top); vY = p.y - uLevel; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }', fragmentShader: 'varying float vY; void main() { float e = smoothstep(-0.05, 0.0, vY); gl_FragColor = vec4(mix(vec3(0.10, 0.20, 0.24), vec3(0.55, 0.75, 0.78), e), 0.20 + 0.28 * e); }' })); m.renderOrder = 6; m.frustumCulled = false; scene.add(m);
}

// ---- koi -----------------------------------------------------------------------------------------------------------------
const koi = []; {
  const body = new THREE.SphereGeometry(0.13, 12, 8); body.scale(2.1, 0.62, 0.75); const tail = new THREE.ConeGeometry(0.1, 0.2, 4); tail.rotateZ(-Math.PI / 2); tail.scale(1, 0.25, 1); tail.translate(-0.34, 0, 0);
  [0xe8632a, 0xf2e6d8, 0xe23b22, 0xf0a038, 0xefe4d4].forEach((c, i) => { const m = weather(new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.22, roughness: 0.5 })); const g = new THREE.Group(); const t = new THREE.Mesh(tail, m); g.add(new THREE.Mesh(body, m), t); scene.add(g); koi.push({ g, t, r: R(1.1, 2.6), a: R(0, 6.28), s: R(0.16, 0.3) * (i % 2 ? 1 : -1), cx: R(0.5, 3.5), cz: R(1.8, 4), y: R(-0.75, -0.35), dash: 0 }); });
}
// ---- two white birds --------------------------------------------------------------------------------------------------------
const birds = []; { const mat = new THREE.MeshStandardMaterial({ color: 0xe9edf5, roughness: 0.8, side: THREE.DoubleSide }); for (let i = 0; i < 2; i++) { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), mat); b.scale.set(2.6, 0.8, 0.8); const n = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.4, 6), mat); n.rotation.z = -1.4; n.position.set(0.38, 0.05, 0); g.add(b, n); const w = [-1, 1].map((s) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([0.14, 0, 0, -0.16, 0, 0, -0.02, 0.06, s * 0.5, -0.22, 0.02, s * 0.46, -0.16, 0.04, s * 0.95], 3)); q.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]); q.computeVertexNormals(); const m = new THREE.Mesh(q, mat); g.add(m); return [m, s]; }); scene.add(g); birds.push({ g, w, r: 5.6 + i * 1.7, h: 3.0 + i * 0.9, a: i * 2.6 + 2.2 }); } }
// ---- snow ---------------------------------------------------------------------------------------------------------------------
{
  const n = phone ? 900 : 1600; const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([R(-10, 10), R(0, 9), R(-10, 10)], i * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: T, uPx: { value: 1 } }, vertexShader: 'uniform float uTime, uPx; varying float vA; void main() { vec3 p = position; float s = 0.35 + fract(p.x * 7.31) * 0.4; p.y = mod(p.y - uTime * s, 9.0); p.x += sin(uTime * 0.6 + p.z * 3.0) * 0.35; p.z += cos(uTime * 0.5 + p.x * 2.0) * 0.3; vA = smoothstep(0.0, 0.4, p.y) * smoothstep(9.0, 7.0, p.y); vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = uPx * (0.035 + 0.03 * fract(p.x * 3.7 + 0.2)) / -v.z; }', fragmentShader: 'varying float vA; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(0.93, 0.96, 1.0, smoothstep(0.5, 0.15, d) * 0.85 * vA); }' }));
  m.frustumCulled = false; m.renderOrder = 8; scene.add(m); scene.userData.snow = m.material.uniforms.uPx;
}

// ---- smoke from the chimney ---------------------------------------------------------------------------------------------------
const smoke = []; { const t = texture(64, 64, (q) => { const g = q.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(190,205,225,.5)'); g.addColorStop(1, 'rgba(190,205,225,0)'); q.fillStyle = g; q.fillRect(0, 0, 64, 64); }); home.updateMatrixWorld(); const from = home.localToWorld(new THREE.Vector3(-0.9, 3.3, -0.35)); for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.renderOrder = 7; scene.add(s); smoke.push({ s, from, k: i / 7 }); } }

// ---- words: the poem at the start, a line now and then -----------------------------------------------------------------------
const line = document.getElementById('say'); const poem = document.getElementById('poem'); let hush = 0;
function say(text) { line.textContent = text; line.classList.add('on'); clearTimeout(hush); hush = setTimeout(() => line.classList.remove('on'), 3600); }
if (!params.has('poem')) setTimeout(() => poem.classList.add('gone'), 7000);

const tipOf = (v) => skiff.rig.localToWorld(v.copy(skiff.tip));
bake(home); bake(dock); bake(bits); bake(skiff.group, [skiff.rig]); bake(wood);
const river = tide({ scene, skiff, bob, floatAt, tipOf, splash, say });

// ---- looking round: drag to turn, pinch or wheel to come closer, tap the water for a ring ----------------------------------------
const NEAR = params.has('view') ? params.get('view') === 'near' : innerHeight > innerWidth; // a phone opens on the boat
const aim = { yaw: Math.PI / 4 + (NEAR ? -0.05 : 0), pitch: 0.56, dist: 1, look: NEAR ? new THREE.Vector3(2.15, 0.25, -0.8) : new THREE.Vector3(0.4, 0.0, 0.1) }; const FAR = NEAR ? 2.5 : 1.25; const now = { yaw: aim.yaw, pitch: aim.pitch, dist: aim.dist }; let arrive = 0;
if (!params.has('still')) { now.dist = NEAR ? 2.4 : 1.2; now.yaw -= 0.35; arrive = 6; } // the whole of it first, then in to the boat
let idle = 0; let quiet = 0; const fingers = new Map(); let moved = 0; let pinch = 0;
const ray = new THREE.Raycaster(); const flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); const hit = new THREE.Vector3();
el.addEventListener('pointerdown', (e) => { sound.wake(); arrive = Math.min(arrive, 1.5); poem.classList.add('gone'); fingers.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; pinch = 0; el.setPointerCapture?.(e.pointerId); });
el.addEventListener('pointermove', (e) => { const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f[0]; const dy = e.clientY - f[1]; f[0] = e.clientX; f[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy); idle = 0;
  if (fingers.size === 1) { if (moved < 10) return; aim.yaw -= dx * 0.006; aim.pitch = Math.min(1.2, Math.max(0.22, aim.pitch + dy * 0.004)); } else { const [a, b] = [...fingers.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) aim.dist = Math.min(FAR, Math.max(0.36, aim.dist * pinch / d)); pinch = d; } });
const up = (e) => { const was = fingers.delete(e.pointerId); if (was && e.type === 'pointerup' && moved < 10) touch(e.clientX, e.clientY); };
addEventListener('pointerup', up); addEventListener('pointercancel', up);
el.addEventListener('wheel', (e) => { e.preventDefault(); aim.dist = Math.min(FAR, Math.max(0.36, aim.dist * Math.exp(e.deltaY * 0.001))); }, { passive: false });
const spot = new THREE.Vector3();
function touch(x, y) {
  quiet = 0;
  const pick = (p, r) => { spot.copy(p).project(camera); return spot.z < 1 && Math.hypot((spot.x + 1) / 2 * innerWidth - x, (1 - spot.y) / 2 * innerHeight - y) < r; };
  if (river.touch(pick)) return;
  skiff.who.getWorldPosition(hit).y += 0.4; const p2 = bob.position.clone(); p2.y += 0.1;
  if (pick(p2, 48) || pick(hit, 46)) return river.pull();
  for (const l of LAMPS) if (pick(l.light.getWorldPosition(hit), 40)) { for (const o of LAMPS) if (o.light.getWorldPosition(new THREE.Vector3()).distanceTo(hit) < 1.5) o.flare = 1; sound.chime(); return; }
  ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), camera); flat.constant = -LEVEL.value;
  if (!ray.ray.intersectPlane(flat, hit) || Math.max(Math.abs(hit.x), Math.abs(hit.z)) > HALF || ground(hit.x, hit.z) > LEVEL.value) return;
  splash(hit.x, hit.z, 1); sound.drop(); sound.next(0.45, 0.06); for (const k of koi) if (Math.hypot(k.g.position.x - hit.x, k.g.position.z - hit.z) < 2.6) k.dash = 1;
}
const note = document.getElementById('note'); let off = false; const toggle = () => { off = !off; sound.wake(); sound.mute(off); note.classList.toggle('off', off); note.setAttribute('aria-pressed', String(!off)); };
note.addEventListener('click', toggle); addEventListener('keydown', (e) => { if (e.code === 'KeyM') toggle(); if (e.code === 'Space') { sound.wake(); river.pull(); } });

let dpr = Math.min(devicePixelRatio || 1, phone ? 1.75 : 2);
function resize() { renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); scene.userData.snow.value = innerHeight * dpr / (2 * Math.tan(camera.fov * Math.PI / 360)); }
addEventListener('resize', resize); resize();
let nextBob = 0.5; let nextNote = 3; let auto = params.has('auto') ? 2.5 : Infinity; if (params.get('tide') === 'low') river.empty(); const tip = new THREE.Vector3(); const v = new THREE.Vector3(); const bend = new THREE.Vector3(skiff.tip.z, 0, -skiff.tip.x).normalize(); const look = new THREE.Vector3();
function step(dt) {
  const t = (T.value += dt); idle += dt;
  if (t > auto) { auto = Infinity; river.pull(); }
  river.step(dt); const level = LEVEL.value; const low = river.low; water.position.y = level; wu.uWhirl.value = river.whirl; wu.uRush.value += (river.rush - wu.uRush.value) * Math.min(1, dt * 4);
  // the boat floats, until it sits
  const aground = Math.min(1, Math.max(0, (seat.y + 0.3 - level - 0.05) / 0.3)); const afloat = 1 - aground; const lively = 1 + river.rush * 1.6;
  skiff.group.position.y = Math.max(level + 0.05 + Math.sin(t * 1.1) * 0.025 * lively, seat.y); skiff.group.rotation.z = Math.sin(t * 0.9) * 0.018 * afloat * lively + seat.pitch * aground; skiff.group.rotation.x = Math.sin(t * 0.7 + 1) * 0.03 * afloat * lively + seat.roll * aground;
  skiff.rig.quaternion.setFromAxisAngle(bend, river.dip); skiff.group.updateMatrixWorld();
  lamps[0].copy(skiff.lantern).applyMatrix4(skiff.group.matrixWorld);
  for (const l of LAMPS) { l.flare = Math.max(0, l.flare - dt * 0.8); const f = 1 + l.flare * 1.3 + 0.03 * Math.sin(t * 9 + l.power); l.light.intensity = l.power * f; l.glow.scale.setScalar(l.size * (1 + l.flare * 0.5)); }
  bob.rotation.z = Math.sin(t * 1.7) * 0.15; quiet += dt; if (river.state !== 'calm') quiet = 0; const call = quiet > 9 && quiet % 6 < 1.4; // nobody has thought of the float: it fidgets
  if (call) bob.position.y -= 0.08 * Math.abs(Math.sin(t * 9)); if (quiet > 9 && quiet - dt <= 9) say('拉一拉红浮标。');
  if (t > nextBob) { if (river.state === 'calm') splash(floatAt.x, floatAt.z, call ? 1.3 : 0.9); nextBob = t + (call ? 0.7 : 2.4); }
  if (t > nextNote) { sound.next(0.22); nextNote = t + 2.6 + Math.random() * 3.4; }
  tipOf(tip); const taut = river.state === 'calm' || river.state === 'back' ? 0.28 : 0.03; const a = lineGeo.attributes.position; for (let i = 0; i < 20; i++) { const k = i / 19; v.lerpVectors(tip, bob.position, k); v.y -= Math.sin(k * Math.PI) * taut * (1 - k * 0.4); if (v.y < level + 0.02) v.y = Math.max(level + 0.02, v.y + 0.02); a.setXYZ(i, v.x, v.y, v.z); } a.needsUpdate = true;
  // the koi go down to the last pool with the water
  const huddle = Math.min(1, low * 1.5); for (const k of koi) { k.dash = Math.max(0, k.dash - dt * 0.7); k.a += k.s * dt * (1 + k.dash * 7); const r = k.r * (1 - 0.66 * huddle); const x = k.cx + (5.0 - k.cx) * huddle + Math.cos(k.a) * r; const z = k.cz + (5.2 - k.cz) * huddle + Math.sin(k.a) * r * 0.8; k.g.position.set(x, Math.max(ground(x, z) + 0.12, level + k.y * (1 - 0.65 * huddle)), z); k.g.rotation.y = -k.a - Math.sign(k.s) * Math.PI / 2; k.t.rotation.y = Math.sin(t * (6 + k.dash * 12)) * 0.5; }
  for (const o of smoke) { o.k = (o.k + dt * 0.11) % 1; o.s.position.copy(o.from); o.s.position.x += Math.sin(o.k * 5 + t * 0.2) * 0.2 + o.k * 0.5; o.s.position.y += o.k * 2.2; o.s.scale.setScalar(0.3 + o.k * 0.9); o.s.material.opacity = Math.sin(o.k * 3.14) * 0.35; }
  for (const b of birds) { b.a += dt * 0.14; b.g.position.set(Math.cos(b.a) * b.r - 1, b.h + Math.sin(t * 0.6 + b.r) * 0.3, Math.sin(b.a) * b.r * 0.8); b.g.rotation.y = -b.a - Math.PI / 2; for (const [m, s] of b.w) m.rotation.x = -s * (0.15 + Math.sin(t * 3.2 + b.r) * 0.45); }
  arrive = Math.max(0, arrive - dt); const k = Math.min(1, dt * (arrive > 0 ? 0.25 + 0.55 * (6 - arrive) / 6 : 5)); for (const n of ['yaw', 'pitch', 'dist']) now[n] += (aim[n] - now[n]) * k; if (idle > 6 && !params.has('still')) aim.yaw += Math.sin(t * 0.12) * dt * 0.02;
  const tall = innerHeight > innerWidth; const far = (tall ? Math.max(36, 19.5 / camera.aspect) : 40) * now.dist * (NEAR ? 0.46 : 1 - 0.03 * low); look.copy(aim.look); look.y -= low * (NEAR ? 1.25 : 0.5);
  camera.position.set(Math.sin(now.yaw) * Math.cos(now.pitch), Math.sin(now.pitch), Math.cos(now.yaw) * Math.cos(now.pitch)).multiplyScalar(far).add(look); camera.lookAt(look);
}
let last = 0; let slow = 0; let count = 0; let beat = 0;
function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, last ? (ms - last) / 1000 : 0.016);
  if (last && ms - last < 250 && !params.has('still')) { slow += ms - last; if (++count === 60) { if (slow / 60 > 27 && dpr > 0.75) { dpr = Math.max(0.75, dpr - 0.25); resize(); } slow = count = 0; } }
  last = ms; step(dt); if (beat++ % 3 === 0) renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera);
}
requestAnimationFrame(frame);
window.__WALK__ = { strokes: 0, splash, aim, river, level: LEVEL, time: T, touch, step, koi, rings, camera, info: renderer.info };
