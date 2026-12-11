// 《冰上的灯》 - a girl with a lantern skates over a frozen lake and draws a lamp on the ice, so that a lost gosling's mother can find it. After The North Shore, a game shown on X; the code and the drawing are our own.
import * as THREE from 'three';
import { U, HOURS } from './kit.js';
import { ice, ICE, strokes, Trail } from './ice.js';
import { land, isles, off } from './land.js';
import { girl, gosling, bird, fox, mother, star } from './folk.js';
import { flowers, shine, fish } from './rings.js';
import { bits, SPARK, HEART, RING, PUFF, ZED } from './fx.js';
import { Kit, SNOW, put } from './kit.js';
import { post } from './post.js';
import * as sound from './sound.js';

const q = new URLSearchParams(location.search); const auto = q.has('auto'); const $ = (id) => document.getElementById(id); const canvas = $('c'); const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z); const soft = (t) => t * t * (3 - 2 * t); const turnOf = (a) => Math.atan2(Math.sin(a), Math.cos(a)); const upright = () => innerHeight > innerWidth;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('still') }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
strokes(); const scene = new THREE.Scene(); const ground = land(); scene.add(ice, ground.group); const trail = new Trail(); scene.add(trail.mesh);
const her = girl(); const chick = gosling(); const pup = fox(); const mum = mother(); scene.add(her.group, chick.group, pup.group, mum.group);
const crows = [[-1.5, 1.3, -1.9, 0.95, 1.1], [1.45, 1.1, 2.75, 1.1, 0.4], [1.75, 2.0, -2.6, 0.9, 4.4]].map(([x, y, z, s, t]) => { const b = bird('#0c1226', '#080c1a', s * 0.62, false); b.home = V(x, y, z); b.t = t; scene.add(b.group); return b; });
const geese = Array.from({ length: 7 }, (_, i) => { const b = bird('#f4ecee', '#54465e', 0.72, true); b.i = i; scene.add(b.group); return b; });
const gem = star(); gem.mesh.visible = false; scene.add(gem.mesh); const specks = bits(); scene.add(specks.mesh);
const school = [fish(1.0), fish(0.6, [1.0, 0.62, 0.20]), fish(0.52, [1.0, 0.34, 0.20])]; for (const f of school) scene.add(f.mesh);
// the heap of snow the fox sleeps under
const ISLE = [-1.42, 1.35]; const heap = new Kit().add(new THREE.SphereGeometry(1, 24, 14), '#ffffff', put(0, 0.06, 0, [0.34, 0.24, 0.27]), SNOW).add(new THREE.SphereGeometry(1, 20, 12), '#ffffff', put(0.14, 0.12, 0.05, [0.19, 0.16, 0.18]), SNOW).mesh(); heap.position.set(ISLE[0], 0.11, ISLE[1]); heap.rotation.y = 0.5; scene.add(heap);

// ---- the hour: any mixture of the three -------------------------------------------------------------------------------------------------
const col = (h) => new THREE.Color(h); const mix = (a, b, t) => col(a).lerp(col(b), t); const names = ['dusk', 'blue', 'night']; let hour = q.has('hour') ? +q.get('hour') : 1; let hourTo = hour; let lampK = 1;
function tint(h) { const i = Math.min(1, Math.floor(h)); const t = h - i; const a = HOURS[names[i]]; const b = HOURS[names[i + 1]]; for (const k of ['uCA', 'uCB', 'uWA', 'uWB', 'uFog', 'uTint']) { const c = mix(a[k], b[k], t); U[k].value.set(c.r, c.g, c.b); } for (const [k, n] of [['ice0', 'uA'], ['ice1', 'uB'], ['ice2', 'uC'], ['glow', 'uHot']]) { const c = mix(a[k], b[k], t); ICE[n].value.set(c.r, c.g, c.b); } U.uSun.value.set(...a.sun).lerp(V(...b.sun), t).normalize(); lampK = a.lamp + (b.lamp - a.lamp) * t; U.uReach.value = a.reach + (b.reach - a.reach) * t; }
tint(hour);

// ---- the rings she is to skate: where, how big, how many flowers ----------------------------------------------------------------------------
const oval = (x, z, rx, rz, n, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * 6.2832; return [x + Math.sin(a) * rx, z + Math.cos(a) * rz]; }); const HX = 0; const HZ = -0.6; const heartAt = (t, s) => [HX + s * Math.sin(t) ** 3, HZ - s * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17];
/** The heart, with its flowers all the same way apart. */
function heart(n, s) { const fine = Array.from({ length: 400 }, (_, i) => heartAt(i / 400 * 6.2832 + Math.PI, s)); let all = 0; const run = fine.map((p, i) => { const o = fine[(i + 399) % 400]; if (i) all += Math.hypot(p[0] - o[0], p[1] - o[1]); return all; }); return Array.from({ length: n }, (_, i) => fine[run.findIndex((d) => d >= all * i / n)]); }
const RINGS = [{ x: 0.35, z: -0.35, pts: oval(0.35, -0.35, 0.86, 0.86, 10), in_: 0.8 }, { x: 0.4, z: 2.05, pts: oval(0.4, 2.05, 0.80, 0.80, 10), in_: 0.8 }, { x: ISLE[0], z: ISLE[1], pts: oval(ISLE[0], ISLE[1], 1.0, 0.80, 12), in_: 0.9 }, { x: HX, z: HZ, pts: heart(24, 1.6), in_: 0.9, heart: true }];
const glows = RINGS.map((r, i) => { const s = shine(r.x, r.z, i < 3 ? oval(r.x, r.z, i === 2 ? 1.0 : 0.86, i === 2 ? 0.8 : 0.86, 48) : heart(96, 1.6), i < 3 ? { hot: [1.0, 0.55, 0.30], rim: [1.3, 0.85, 0.40], fill: 0.45 } : { hot: [1.65, 0.50, 0.28], rim: [2.1, 1.35, 0.6] }); scene.add(s.mesh); return s; });
const row = flowers(); scene.add(row.mesh); const onIce = [ice, trail.mesh, ground.group.children[2], row.mesh, ...glows.map((g) => g.mesh), ...school.map((f) => f.mesh)];

// ---- shadows, mirror, camera ---------------------------------------------------------------------------------------------------------------
const SH = new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: new THREE.DepthTexture(2048, 2048, THREE.UnsignedIntType), depthBuffer: true }); SH.depthTexture.minFilter = SH.depthTexture.magFilter = THREE.NearestFilter; const shCam = new THREE.OrthographicCamera(-9, 9, 9, -9, 1, 46); const shMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
const MI = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }); const mCam = new THREE.PerspectiveCamera(); mCam.matrixAutoUpdate = mCam.matrixWorldAutoUpdate = false; const flip = new THREE.Matrix4().makeScale(1, -1, 1);
const film = post(renderer); const camera = new THREE.PerspectiveCamera(24, 1, 4, 80); const focus = V(0, 0, 0.75); let W = 1; let H = 1; let dpr = 1; let most = 1.75;
function size() { W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, q.has('still') ? 3 : most); const w = Math.round(W * dpr); const h = Math.round(H * dpr); renderer.setPixelRatio(1); renderer.setSize(w, h, false); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; film.resize(w, h, Math.max(1, dpr * 1.1 * Math.max(1, Math.min(W, H) / 620))); MI.setSize(w >> 1, h >> 1); ICE.uMir.value = MI.texture; ICE.uRes.value.set(w, h); specks.uPx.value = h / 2 / Math.tan(12 * Math.PI / 180); camera.aspect = W / H; camera.updateProjectionMatrix(); }
addEventListener('resize', size); size();
// what the camera is asked for, and what it has got to
const aim = { at: null, w: 0.6, pitch: 0.95, zoom: 1 }; const cam = { pitch: 0.95, zoom: 1, fx: 0, fz: 0.75 }; const wanted = () => { let x = me.x * 0.22; let z = 0.75 + (me.z + 0.4) * 0.30; if (aim.at) { x += (aim.at[0] - x) * aim.w; z += (aim.at[1] - z) * aim.w; } return [x, z]; }; const snap = () => { const [x, z] = wanted(); focus.x = x; focus.z = z; cam.pitch = aim.pitch; cam.zoom = aim.zoom; };

// ---- where everybody is --------------------------------------------------------------------------------------------------------------------
const path = new THREE.CatmullRomCurve3([[2.7, -0.9], [1.2, -1.45], [-0.25, -1.75], [-1.25, -1.05], [-1.15, -0.05], [-0.3, 0.45], [0.65, 0.2], [0.98, -0.55], [0.5, -1.15], [-0.12, -0.75], [-0.25, 0.4], [0.0, 1.7], [0.8, 2.2], [1.35, 1.3], [1.15, 0.2], [1.9, -0.9]].map(([x, z]) => V(x, 0, z)), true, 'centripetal'); const long = path.getLength();
const me = { x: 2.7, z: -0.9, way: -1.6, speed: 1.35, turn: 0, u: 0, hop: 0 }; const last = []; let finger = null; let idle = 0;
const S = { show: true, free: false, bound: null, after: 0, follow: true, pup: 'none', mumAt: 'none', flock: 'far', fu: 0, gem: 'none', woken: 0, aurora: 0, heart: 0, lampMore: 1, guest: 0, face: null };
const C = { x: 0, y: 0, z: 0, way: 0, spin: 0, shake: 0 }; const P = { x: ISLE[0], y: 0.13, z: ISLE[1], way: 0, hop: 0 };
let ring = null; let lit = []; let got = 0; let sprout = 0; let goal = null;
/** Where she should head for, when a finger is on the ice. Inside a ring she goes round it by herself. */
function lead() {
  let p = finger; if (!p && S.after > 0) p = S.bound; if (!p && !S.free) p = S.bound; if (!p) return null; if (!S.free || !ring) return p; let dx = p.x - ring.x; let dz = p.z - ring.z; const size = ring.heart ? 1.75 : 1.15; if (Math.hypot(dx, dz) > size) return p;
  let best = null; let least = 1e9; ring.pts.forEach(([x, z], i) => { if (lit[i]) return; const a = Math.abs(turnOf(Math.atan2(x - me.x, z - me.z) - me.way)); const d = Math.hypot(x - me.x, z - me.z) + a * 0.28; if (d < least) { least = d; best = [x, z]; } }); if (!best) return p; return { x: best[0] + (best[0] - ring.x) * 0.06, z: best[1] + (best[1] - ring.z) * 0.06, keen: true };
}
function move(dt) {
  const was = me.way;
  if (S.show) { me.u += dt * 1.35 / long; me.speed = 1.35; const p = path.getPointAt(me.u % 1); const t = path.getTangentAt(me.u % 1); me.x = p.x; me.z = p.z; me.way = Math.atan2(t.x, t.z); }
  else {
    const to = lead(); if (S.after > 0) S.after -= dt;
    if (to) { const dx = to.x - me.x; const dz = to.z - me.z; const d = Math.hypot(dx, dz); const a = turnOf(Math.atan2(dx, dz) - me.way); me.way += Math.max(-3.4, Math.min(3.4, a * 5)) * dt; const fast = to.keen ? 1.45 : Math.min(2.4, d * 1.6); me.speed += (fast * (0.25 + 0.75 * Math.max(0, Math.cos(a))) - me.speed) * Math.min(1, dt * 2.6); if (d < 0.14 && !to.keen) { me.speed *= Math.exp(-dt * 4); if (!S.free) S.bound = null; } } else me.speed *= Math.exp(-dt * 0.9); if (!S.free && S.face !== null && me.speed < 0.22) { me.way += turnOf(S.face - me.way) * Math.min(1, dt * 2.5); me.speed *= Math.exp(-dt * 5); }
    me.x += Math.sin(me.way) * me.speed * dt; me.z += Math.cos(me.way) * me.speed * dt; const bx = upright() ? 2.3 : 4.4; me.x = Math.max(-bx, Math.min(bx, me.x)); me.z = Math.max(-4.4, Math.min(3.9, me.z));
    for (const o of isles) { const d = off(o, me.x, me.z); if (d < 0.2) { const e = 0.02; const nx = off(o, me.x + e, me.z) - d; const nz = off(o, me.x, me.z + e) - d; const l = Math.hypot(nx, nz) || 1; me.x += nx / l * (0.2 - d); me.z += nz / l * (0.2 - d); } }
  }
  const turn = dt ? turnOf(me.way - was) / dt : 0; me.turn += (Math.max(-2, Math.min(2, turn)) - me.turn) * Math.min(1, dt * 6); trail.add(me.x, me.z, me.way); last.push([me.x, me.z, me.way]); if (last.length > 700) last.shift(); me.hop = Math.max(0, me.hop - dt * 2.2);
  her.group.position.set(me.x, Math.sin(me.hop * Math.PI) * 0.3, me.z); her.group.rotation.y = me.way; her.pose(time, Math.min(1, me.speed / 1.2), me.turn); sound.skate(Math.min(1, me.speed / 2), me.turn * 0.5);
}
/** The place on her tracks so far behind her. */
function behind(d) { let i = last.length - 1; for (; i > 0 && d > 0; i--) d -= Math.hypot(last[i][0] - last[i - 1][0], last[i][1] - last[i - 1][1]); return last[Math.max(0, i)] || [me.x, me.z, me.way]; }
const chase = (o, to, dt, k) => { const f = Math.min(1, dt * k); const dx = to[0] - o.x; const dz = to[1] - o.z; o.x += dx * f; o.z += dz * f; o.way += turnOf((Math.hypot(dx, dz) > 0.25 ? Math.atan2(dx, dz) : to[2]) - o.way) * Math.min(1, dt * 6); };
function others(dt) {
  if (S.follow) { chase(C, behind(S.show ? 1.45 : 0.95), dt, S.show ? 60 : 5); C.y += (0 - C.y) * Math.min(1, dt * 6); } if (chick.group.parent === scene) { chick.group.position.set(C.x + (C.shake > 0 ? Math.sin(time * 45) * 0.015 : 0), Math.max(0, C.y), C.z); chick.group.rotation.set(C.spin * 0.5, C.way + (S.follow ? Math.sin(time * 2.2) * 0.2 : 0) + C.spin, C.spin * 0.7); } chick.pose(time);
  if (S.pup === 'follow') chase(P, behind(1.85), dt, 4); P.hop = Math.max(0, P.hop - dt * 1.8); if (S.pup === 'follow') P.y += (0 - P.y) * Math.min(1, dt * 5); pup.group.visible = S.pup !== 'none'; pup.group.position.set(P.x, Math.max(0, P.y) + Math.sin(P.hop * Math.PI) * 0.45, P.z); pup.group.rotation.y = P.way; pup.pose(time, S.pup === 'follow' ? 1 : 0); heap.visible = heap.scale.x > 0.02; if (S.pup === 'none' && heap.visible) { const k = 1 + Math.sin(time * 1.7) * 0.05; heap.scale.set(2 - k, k, 2 - k); }
  mum.group.visible = S.mumAt === 'ice'; mum.pose(time);
  crows.forEach((b) => { const t = time * 0.35 + b.t * 3; b.group.visible = S.show; b.group.position.set(b.home.x + Math.sin(t) * 0.5, b.home.y + Math.sin(t * 1.7) * 0.15, b.home.z + Math.cos(t) * 0.35); b.group.rotation.y = t + 1.57; b.group.rotation.z = -0.25; b.flap(time * 9 + b.t * 5); });
  S.fu += dt; for (const b of geese) { const s = b.i - 3; const k = Math.abs(s); b.group.visible = true; b.group.rotation.z = 0; b.group.rotation.x = 0; const fl = time * 5 + b.i * 0.7;
    if (S.flock === 'far') { b.group.position.set(-2.4 + s * 0.85 + Math.sin(time * 0.2) * 0.4, 6.4, -3.6 + k * 0.62); b.group.rotation.y = 2.6; }
    else if (S.flock === 'cross') { b.group.position.set(0.1 + s * 0.55 + Math.sin(time * 0.7 + b.i) * 0.06, 4.6, 7.5 - S.fu * 1.9 + k * 0.50); b.group.rotation.y = Math.PI; }
    else if (S.flock === 'circle') { if (b.i === 3 && S.mumAt !== 'sky') { b.group.visible = S.mumAt === 'fly' || S.mumAt === 'down'; } else { const a = S.fu * 0.65 + b.i * 0.9; const far = 2.5 + 7 * Math.exp(-S.fu * 0.8); b.group.position.set(HX + Math.cos(a) * far * 0.95, 3.2 + b.i * 0.16 + 3 * Math.exp(-S.fu * 0.7), HZ + 1.5 + Math.sin(a) * far * 1.08); b.group.rotation.y = -a; b.group.rotation.z = 0.35; } }
    else if (S.flock === 'leave') { const f = Math.max(0, S.fu - 0.6); const a = S.fu * 0.65 + b.i * 0.9; const u = soft(Math.min(1, S.fu / 2.6)); const X = HX + s * 0.72; const Z = 1.2 + k * 0.6 - f * f * 0.28; const cx = HX + Math.cos(a) * 2.5; const cz = HZ + 1.5 + Math.sin(a) * 2.7; if (b.i !== 3 || S.mumAt === 'lead') { b.group.position.set(cx + (X - cx) * u, 3.4 + (4.4 - 3.4) * u, cz + (Z - cz) * u); if (b.i === 3) b.group.position.set(X, 1.4 + 3.0 * u, HZ + (Z - HZ) * u); b.group.rotation.y = Math.PI; if (b.i !== 3) b.group.rotation.y = -a + turnOf(Math.PI + a) * u; } if (Z < -13) b.group.visible = false; }
    else if (!(b.i === 3 && S.mumAt === 'down')) b.group.visible = false; b.flap(fl); }
  // the fish
  school.forEach((f, i) => { f.uSeen.value += ((S.woken >= 1 || (S.woken > 0 && i === 0) ? 1 : 0) - f.uSeen.value) * Math.min(1, dt * 1.6); f.uWake.value += ((S.woken >= 1 ? 1 : 0) - f.uWake.value) * Math.min(1, dt * 2); f.uSwim.value += dt * (S.woken >= 1 ? 9 : 1.2); if (S.woken >= 1) { const a = time * (0.9 - i * 0.12) + i * 2.1; const r = 0.75 + i * 0.22; const x = S.heart > 0.5 ? HX + Math.cos(a * 0.8) * 1.0 : me.x + Math.cos(a) * r; const z = S.heart > 0.5 ? HZ + Math.sin(a * 0.8) * 0.6 : me.z + 0.35 + Math.sin(a) * r; const ox = f.x; const oz = f.z; f.x += (x - f.x) * Math.min(1, dt * 1.5); f.z += (z - f.z) * Math.min(1, dt * 1.5); const v = Math.hypot(f.x - ox, f.z - oz); if (v > 1e-4) f.way += turnOf(Math.atan2(f.x - ox, f.z - oz) - f.way) * Math.min(1, dt * 4); } else { f.x = RINGS[0].x; f.z = RINGS[0].z; f.way = 0.9 + Math.sin(time * 0.4) * 0.15; } f.mesh.position.set(f.x, 0.005, f.z); f.mesh.rotation.y = f.way + Math.PI; });
  // the star
  const m = gem.mesh; m.visible = S.gem !== 'none'; if (S.gem === 'ice') { m.position.set(RINGS[1].x, 0.045, RINGS[1].z); m.rotation.set(-1.57, 0, 0.3); m.scale.setScalar(1.15); gem.glow.value += (0.15 + 0.12 * Math.sin(time * 2.2) - gem.glow.value) * Math.min(1, dt * 2); } else if (S.gem === 'lamp') { const l = her.lamp.getWorldPosition(V()); const a = time * 1.8; l.x += Math.cos(a) * 0.36; l.z += Math.sin(a) * 0.26; l.y += 0.28 + Math.sin(time * 2.6) * 0.05; m.position.lerp(l, Math.min(1, dt * 4)); m.rotation.set(-0.5, Math.sin(time * 1.3) * 0.6, Math.sin(time * 2) * 0.2); m.scale.setScalar(0.9); gem.glow.value += (1 - gem.glow.value) * Math.min(1, dt * 3); if (Math.random() < dt * 9) specks.add(SPARK, m.position.x, m.position.y, m.position.z, { vx: (Math.random() - 0.5) * 0.5, vy: -0.2, vz: (Math.random() - 0.5) * 0.5, life: 0.8, size: 0.06 }); }
}
// ---- the rings -------------------------------------------------------------------------------------------------------------------------------
function ringing(dt) {
  if (!ring) return; sprout += dt * 14; let left = 0; ring.pts.forEach(([x, z], i) => { const up = Math.max(0, Math.min(1, sprout - i)); if (!lit[i] && up >= 1 && S.free && Math.hypot(x - me.x, z - me.z) < 0.36) light(i); row.show(i, up * (lit[i] ? 1 : 0.95), lit[i] ? 1 : 0); if (!lit[i]) left++; });
  if (left && left <= (ring.heart ? 2 : 1) && got > 5) { ring.wait = (ring.wait ?? 0.35) - dt; if (ring.wait <= 0) { ring.wait = 0.2; light(lit.findIndex((v) => !v)); } }
}
function light(i) { const [x, z] = ring.pts[i]; lit[i] = true; sound.note(RINGS.indexOf(ring), got); got++; idle = 0; specks.add(RING, x, 0.05, z, { life: 0.7, size: 0.2, grow: 0.5, alpha: 0.7, col: [1.3, 0.95, 0.5] }); for (let k = 0; k < 5; k++) { const a = Math.random() * 6.28; specks.add(SPARK, x, 0.08, z, { vx: Math.cos(a) * 0.6, vy: 0.9 + Math.random() * 0.8, vz: Math.sin(a) * 0.6, pull: 1.6, life: 0.7 + Math.random() * 0.4, size: 0.07 }); } }
/** Waits until she has skated all the way round. */
function* round(n) {
  ring = RINGS[n]; ring.wait = undefined; lit = ring.pts.map(() => false); got = 0; sprout = 0; row.set(ring.pts); S.free = true; idle = 0; S.face = null; yield () => lit.every(Boolean); S.free = false; S.after = 0; const r = ring; const g = glows[n]; g.mesh.visible = true; g.to = 1; sound.done(n); quiet(); for (const [x, z] of r.pts) for (let k = 0; k < 3; k++) specks.add(SPARK, x, 0.1, z, { vx: (Math.random() - 0.5) * 0.5, vy: 1.0 + Math.random() * 1.6, vz: (Math.random() - 0.5) * 0.5, pull: 1.4, life: 1 + Math.random() * 0.6 });
  S.bound = r.heart ? { x: 0.72, z: -0.72 } : { x: r.x, z: r.z + ( r === RINGS[2] ? 0.78 : 0.62) }; S.face = r.heart ? -0.75 : 0; yield 0.9; ring = null; row.clear(); if (n < 3) g.to = 0.34;
}
/** Waits until she has come this near to somebody. */
function* reach(at, r) { goal = { at, r }; S.face = null; S.free = true; idle = 0; yield () => { const [x, z] = at(); return Math.hypot(x - me.x, z - me.z) < r; }; goal = null; S.free = false; S.after = 0; S.bound = null; sound.voice('girl'); }

// ---- words, and a story told a piece at a time ---------------------------------------------------------------------------------------------------
const line = $('say'); let hush = 0; function say(text, s = 0) { line.textContent = text; line.classList.add('on'); hush = s; } const quiet = () => { line.classList.remove('on'); hush = 0; };
let fade = 1; let over = false; let nights = 0; let tale = null; let rest = null; let asleep = null; let zed = 0;
const puffs = (x, y, z, n = 16, v = 1.1) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; const k = v * (0.3 + Math.random() * 0.8); specks.add(PUFF, x, y, z, { vx: Math.cos(a) * k, vy: 0.4 + Math.random() * k * 1.3, vz: Math.sin(a) * k, pull: 2.2, drag: 1.2, life: 0.7 + Math.random() * 0.6, size: 0.10 + Math.random() * 0.14, grow: 0.14 }); } }; const love = (x, y, z, n = 5) => { for (let i = 0; i < n; i++) specks.add(HEART, x + (Math.random() - 0.5) * 0.5, y + Math.random() * 0.2, z, { vx: (Math.random() - 0.5) * 0.35, vy: 0.45 + Math.random() * 0.4, life: 1.5 + Math.random() * 0.8 }); };
function* tween(T, f) { let t = 0; let was = time; while (t < 1) { t = Math.min(1, t + (time - was) / T); was = time; f(t); yield 0.001; } }
function reset() {
  Object.assign(S, { show: false, free: false, bound: null, after: 0, follow: false, pup: 'none', mumAt: 'none', flock: 'none', fu: 0, gem: 'none', woken: 0, aurora: 0, heart: 0, lampMore: 1, face: null }); Object.assign(C, { x: 0, y: -9, z: 0, way: 0, spin: 0, shake: 0 }); Object.assign(P, { x: ISLE[0], y: 0.13, z: ISLE[1], way: 0.5, hop: 0 }); for (const g of glows) { g.k.value = g.to = 0; g.mesh.visible = false; } for (const f of school) { f.uSeen.value = f.uWake.value = 0; } heap.scale.set(1, 1, 1); chick.group.scale.setScalar(1); scene.add(chick.group); mum.hug = 0; row.clear(); ring = goal = null; trail.pts.length = 0; last.length = 0; Object.assign(me, { x: 0.75, z: 1.0, way: 0.25, speed: 0, turn: 0 }); Object.assign(aim, { at: null, w: 0.6, pitch: 0.95, zoom: 1 }); sound.waltz(false); asleep = null;
}
function* tell() {
  over = false; nights++; const skip = nights === 1 ? +(q.get('act') || 0) : 0; $('title').classList.add('gone'); fade = 0; yield 1.0; reset(); hour = hourTo = skip > 4 ? 2 : skip > 3 ? 1.5 : skip > 1 ? 1 : 0; tint(hour); snap();
  if (skip < 2) {
    aim.at = [0, -0.4]; aim.w = 0.7; snap(); S.flock = 'cross'; S.fu = -0.4; fade = 1; yield 1.0; sound.honk(3); say('天快黑了，大雁都往南边飞。'); yield 1.5; sound.honk(2, 0.18); yield 1.1;
    sound.fall(); let i = 0; yield* tween(1.5, (t) => { C.x = 1.7 - 2.2 * t; C.z = -2.6 + 1.6 * t; C.y = 5 * (1 - t * t); C.way = -0.8; C.spin = t * 12.6; if ((i++) % 4 === 0) specks.add(PUFF, C.x, C.y, C.z, { life: 0.8, size: 0.12, alpha: 0.6 }); }); C.spin = 0; C.y = 0; sound.thump(); puffs(C.x, 0.1, C.z, 20); C.shake = 1; yield* tween(0.5, (t) => { C.x = -0.5 - 0.3 * soft(t); C.way = -0.8 + t * 1.6; }); C.shake = 0; C.way = 0.4; yield 0.6; sound.voice('sad'); say('咦，有一只小雁掉队了。'); yield 2.6; sound.voice('sad'); say('按住冰面，滑到它身边。'); yield* reach(() => [C.x, C.z], 0.66); quiet(); C.way = Math.atan2(me.x - C.x, me.z - C.z); sound.voice('peep'); love(C.x, 0.7, C.z); yield 1.0; say('别怕，我带你去找妈妈。'); yield 2.8; S.follow = true; S.flock = 'none'; aim.at = null;
  } else { S.follow = true; C.x = me.x; C.z = me.z - 0.6; C.y = 0; fade = 1; yield 0.6; }
  if (skip < 3) {
    hourTo = 1; aim.at = [RINGS[0].x * 0.6, RINGS[0].z + 0.5]; aim.w = 0.6; S.woken = 0.5; say('冰底下，有个影子在睡觉。'); yield 3.0; say('绕着它滑一圈，叫醒它。'); yield* round(0); S.woken = 1; sound.splash(); sound.voice('peep'); say('是一条小鱼！'); love(RINGS[0].x, 0.2, RINGS[0].z, 4); yield 2.6; say('它也来帮忙。'); yield 2.2;
  } else { S.woken = skip > 5 ? 0 : 1; for (const f of school) { f.x = me.x; f.z = me.z; } }
  if (skip < 4) {
    hourTo = 1.25; const r = RINGS[1]; aim.at = [r.x * 0.6, r.z - 0.6]; aim.w = 0.6; quiet(); yield 0.8; S.gem = 'fall'; sound.shoot(); let i = 0; yield* tween(1.1, (t) => { gem.mesh.position.set(r.x + 2.4 * (1 - t), 6 * (1 - t) + 0.05, r.z - 4.5 * (1 - t)); gem.mesh.rotation.z = t * 9; gem.glow.value = 1; specks.add(SPARK, gem.mesh.position.x, gem.mesh.position.y, gem.mesh.position.z, { life: 0.7, size: 0.12 }); }); S.gem = 'ice'; sound.clink(); puffs(r.x, 0.1, r.z, 18, 0.9); say('一颗星星掉下来，冻在冰里了。'); yield 3.0; say('绕着它滑一圈。'); yield* round(1); sound.clink(); puffs(r.x, 0.1, r.z, 12, 0.8); S.gem = 'lamp'; S.lampMore = 1.22; say('星星飞起来，灯更亮了。'); yield 3.0;
  } else S.gem = 'lamp';
  if (skip < 5) {
    hourTo = 1.5; aim.at = [ISLE[0] * 0.45, ISLE[1] - 0.2]; aim.w = 0.7; asleep = [ISLE[0] + 0.15, 0.55, ISLE[1]]; sound.voice('snore'); yield 1.0; say('小岛上的雪堆在打呼噜。'); sound.voice('snore'); yield 1.4; sound.voice('snore'); yield 1.4; say('绕着小岛滑一圈。'); yield* round(2); asleep = null; sound.rumble?.(); yield* tween(0.9, (t) => { heap.rotation.z = Math.sin(t * 40) * 0.10; heap.position.x = ISLE[0] + Math.sin(t * 50) * 0.02; }); sound.thump(); puffs(ISLE[0], 0.3, ISLE[1], 34, 1.5); heap.scale.setScalar(0.001); S.pup = 'isle'; P.hop = 1; P.way = Math.atan2(me.x - P.x, me.z - P.z); sound.voice('fox'); say('是小狐狸！'); yield 2.4; love(P.x, 0.9, P.z, 4); say('它也来帮忙。'); P.hop = 1; S.pup = 'follow'; yield 2.4;
  } else { heap.scale.setScalar(0.001); S.pup = 'follow'; P.x = me.x; P.z = me.z - 1; }
  hourTo = 2; aim.at = [0, -0.35]; aim.w = 0.8; quiet(); yield 0.6; S.flock = 'cross'; S.fu = 0; for (const b of geese) b.group.visible = true; sound.honk(2, 0.12, 1); say('天黑了。妈妈在天上找，找不到它。'); yield 3.6; say('画一颗最大的心，给妈妈看！'); yield* round(3);
  // the lamp is lit
  S.heart = 1; S.aurora = 1; sound.lamp(); aim.pitch = upright() ? 1.13 : 1.05; aim.zoom = upright() ? 1.10 : 1.12; aim.at = [0, upright() ? -0.1 : -0.3]; aim.w = 1; yield 1.0; say('冰上亮起一盏大灯。'); yield 3.2; S.flock = 'circle'; S.mumAt = 'sky'; S.fu = 0; sound.honk(3, 0.16, 1); yield 1.2; say('大雁看见啦！'); sound.honk(4, 0.24); yield 2.8; quiet();
  { S.mumAt = 'down'; const b = geese[3].group; const a = b.position.clone(); const w = b.rotation.y; yield* tween(2.2, (t) => { const k = soft(t); b.position.set(a.x + (-0.18 - a.x) * k, a.y + (0.35 - a.y) * k, a.z + (-0.98 - a.z) * k); b.rotation.set(-0.5 * Math.sin(t * Math.PI), w + turnOf(0.1 - w) * k, 0); }); S.mumAt = 'ice'; mum.group.position.set(-0.18, 0, -0.98); mum.group.rotation.y = 0.2; sound.flap(); puffs(-0.18, 0.2, -0.98, 26, 1.3); }
  yield 0.5; sound.honk(1, 0.26); S.follow = false; say('妈妈！'); { sound.voice('peep', 0.22); const a = { ...C }; const tx = -0.14; const tz = -0.44; const way = Math.atan2(tx - a.x, tz - a.z); C.way = way; yield* tween(1.1, (t) => { C.x = a.x + (tx - a.x) * t; C.z = a.z + (tz - a.z) * t; C.y = Math.abs(Math.sin(t * 12)) * 0.12; }); C.y = 0; C.way = Math.PI + 0.1; mum.hug = 1; sound.voice('peep', 0.22); love(-0.15, 0.9, -0.7, 9); } yield 1.6; say('小雁找到妈妈了。'); sound.waltz(true); love(-0.15, 1.0, -0.7, 6); yield 3.6;
  { mum.hug = 0; sound.flap(); puffs(-0.18, 0.2, -0.98, 20); const b = geese[3].group; b.add(chick.group); chick.group.position.set(0, 0.06, 0.02); chick.group.rotation.set(0, 0, 0); chick.group.scale.setScalar(0.72); C.x = 99; S.mumAt = 'lead'; S.flock = 'leave'; S.fu = 0; say('谢谢你们，春天再来玩！', 4.5); sound.honk(3, 0.22); yield 4.6; sound.honk(2, 0.12, 1); yield 1.6; }
  say('晚安。'); over = true; yield 3.4; quiet(); $('again').hidden = false;
}
const begin = () => { tale = tell(); rest = null; };
function on(dt) { if (!tale) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tale.next(); if (r.done) tale = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); begin(); });

let time = 0; let hint = 0;
function step(dt) {
  time += dt; if (hush > 0 && (hush -= dt) <= 0) quiet(); on(dt); if (auto) { if (!tale && !over && time > 5) begin(); if (S.free) { const p = ring ? [ring.x, ring.z] : goal?.at(); finger = p ? { x: p[0], z: p[1] } : null; } else finger = null; }
  move(dt); others(dt); ringing(dt); for (const g of glows) g.k.value += (g.to - g.k.value) * Math.min(1, dt * (g.to > g.k.value ? 1.8 : 0.8));
  if (Math.abs(hourTo - hour) > 0.001) { hour += Math.sign(hourTo - hour) * Math.min(Math.abs(hourTo - hour), dt * 0.16); tint(hour); } ICE.uAur.value += (S.aurora - ICE.uAur.value) * Math.min(1, dt * 0.6); U.uHeart.value.set(HX, HZ, 4.6, U.uHeart.value.w + (S.heart * 0.95 - U.uHeart.value.w) * Math.min(1, dt * 1.2)); film.fade.value += Math.sign(fade - film.fade.value) * Math.min(Math.abs(fade - film.fade.value), dt * 1.3); S.guest += (S.lampMore - S.guest) * Math.min(1, dt * 2);
  idle += dt; if (finger || me.speed > 0.5) idle = Math.min(idle, 1.5); if (S.free && idle > 3 && (hint -= dt) <= 0) { hint = 0.9; let p = goal?.at(); if (ring) { let d0 = 1e9; ring.pts.forEach(([x, z], i) => { const d = Math.hypot(x - me.x, z - me.z); if (!lit[i] && d < d0) { d0 = d; p = [x, z]; } }); } if (p) specks.add(RING, p[0], 0.1, p[1], { life: 1.3, size: 0.2, grow: 0.9, alpha: 0.9 }); }
  if (asleep && (zed -= dt) <= 0) { zed = 0.8; specks.add(ZED, ...asleep, { vx: 0.16, vy: 0.42, life: 1.8, size: 0.16, grow: 0.16 }); } specks.step(dt);
  const [x, z] = wanted(); const k = Math.min(1, dt * 1.2); focus.x += (x - focus.x) * k; focus.z += (z - focus.z) * k; cam.pitch += (aim.pitch - cam.pitch) * Math.min(1, dt * 0.8); cam.zoom += (aim.zoom - cam.zoom) * Math.min(1, dt * 0.8);
}
function look() { const tall = (W < H ? Math.max(9.6, 4.9 / (W / H)) : 7.4) * cam.zoom; const D = tall / 2 / Math.tan(12 * Math.PI / 180); camera.position.set(focus.x, Math.sin(cam.pitch) * D, focus.z + Math.cos(cam.pitch) * D); camera.lookAt(focus.x, 0, focus.z); camera.updateMatrixWorld(); U.uMid.value.copy(focus); return tall; }
function draw() {
  U.uTime.value = time; trail.draw(); ICE.uSky.value.set(time * 0.03, time * 0.01); const tall = look();
  scene.updateMatrixWorld(); const l = her.lamp.getWorldPosition(V()); l.y -= 0.2; U.uLamp.value.set(l.x, l.y, l.z, Math.min(1, lampK * S.guest) * (0.97 + 0.03 * Math.sin(time * 9) * Math.sin(time * 5.3)));
  const g = V(l.x, -l.y, l.z).project(camera); ICE.uGlow.value.set(g.x * 0.5 + 0.5, g.y * 0.5 + 0.5, 1.15 / tall * (0.8 + 0.2 * S.guest), lampK * (1 - 0.55 * S.heart));
  const seen = onIce.map((m) => m.visible); for (const m of onIce) m.visible = false; specks.mesh.visible = false; const up = geese.map((b) => b.group.visible);
  const s = U.uSun.value; shCam.position.set(focus.x + s.x * 22, s.y * 22, focus.z + s.z * 22); shCam.lookAt(focus.x, 0, focus.z); shCam.updateMatrixWorld(); U.uShM.value.multiplyMatrices(shCam.projectionMatrix, shCam.matrixWorldInverse); U.uSh.value = null; scene.overrideMaterial = shMat; renderer.setRenderTarget(SH); renderer.clear(); ground.twigs.visible = false; for (const b of geese) b.group.visible = false; renderer.render(scene, shCam); ground.twigs.visible = true; geese.forEach((b, i) => { b.group.visible = up[i]; }); scene.overrideMaterial = null; U.uSh.value = SH.depthTexture;
  mCam.projectionMatrix.copy(camera.projectionMatrix); mCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse); mCam.matrixWorldInverse.multiplyMatrices(camera.matrixWorldInverse, flip); mCam.matrixWorld.copy(mCam.matrixWorldInverse).invert(); U.uMirror.value = 1; renderer.setClearColor(0, 0); renderer.setRenderTarget(MI); renderer.clear(); renderer.render(scene, mCam); U.uMirror.value = 0; onIce.forEach((m, i) => { m.visible = seen[i]; }); specks.mesh.visible = true;
  renderer.setClearColor(0, 1); film.draw(scene, camera); sound.tick();
}

// ---- a finger -----------------------------------------------------------------------------------------------------------------------------------
const ray = new THREE.Raycaster(); const flat = new THREE.Plane(V(0, 1, 0), 0); const point = (x, y) => { ray.setFromCamera(new THREE.Vector2(x / W * 2 - 1, 1 - y / H * 2), camera); const p = V(); return ray.ray.intersectPlane(flat, p) ? { x: p.x, z: p.z } : null; }; let held = null;
canvas.addEventListener('pointerdown', (e) => { if (held !== null) return; held = e.pointerId; sound.wake(); if (!tale && !over) { begin(); return; } finger = point(e.clientX, e.clientY); idle = 0; if (over) S.free = true; });
canvas.addEventListener('pointermove', (e) => { if (e.pointerId === held && finger) finger = point(e.clientX, e.clientY); });
// a tap is enough: she goes on to where the finger was
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => { if (e.pointerId !== held) return; held = null; if (finger && S.free) { S.bound = finger; S.after = 1.8; } finger = null; });
const button = $('note'); let offNow = false; function toggle() { offNow = !offNow; sound.wake(); sound.mute(offNow); button.classList.toggle('off', offNow); button.setAttribute('aria-pressed', String(!offNow)); } button.addEventListener('click', toggle);
const keys = new Set(); addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) toggle(); if (/^Arrow/.test(e.code)) { keys.add(e.code); arrows(); e.preventDefault(); } if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && document.activeElement?.tagName !== 'BUTTON') { sound.wake(); if (!tale && !over) begin(); } }); addEventListener('keyup', (e) => { keys.delete(e.code); if (/^Arrow/.test(e.code)) arrows(); });
function arrows() { const x = keys.has('ArrowRight') - keys.has('ArrowLeft'); const z = keys.has('ArrowDown') - keys.has('ArrowUp'); finger = x || z ? { x: me.x + x * 2, z: me.z + z * 2, keys: true } : null; }

// a slow machine is given fewer dots to paint
let t0 = 0; let slow = 0; let count = 0; function tick(t) { requestAnimationFrame(tick); const gap = t0 ? (t - t0) / 1000 : 0.016; t0 = t; if (gap < 0.2) { slow += gap; if (++count === 90) { if (slow / 90 > 0.030 && most > 1) { most = Math.max(1, most - 0.25); size(); } slow = count = 0; } } if (finger?.keys) arrows(); step(Math.min(0.05, gap)); draw(); }
Object.assign(S, { guest: 1 }); for (let i = 0; i < 120; i++) step(1 / 60); snap(); look(); await document.fonts.load('24px Book', '冰').catch(() => {}); requestAnimationFrame(tick);
window.__WALK__ = { step, draw, me, S, renderer, info: renderer.info, begin, sound, spot: (x, z) => { const p = V(x, 0, z).project(camera); return [(p.x * 0.5 + 0.5) * W, (0.5 - p.y * 0.5) * H]; }, get ring() { return ring && { x: ring.x, z: ring.z, left: lit.filter((v) => !v).length, pts: ring.pts }; }, get goal() { return goal?.at(); }, get over() { return over; }, get said() { return line.classList.contains('on') ? line.textContent : ''; } };
