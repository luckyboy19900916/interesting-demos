// 《唱片小镇》 - a town that stands up out of a record, and is the tune on it. After @Rainandust's Nocturne on X; the code is our own.
import * as THREE from 'three';
import { U } from './paint.js';
import { house, reshape, heightOf, bridge, boat, FLOORS } from './town.js';
import { box, record, arm, horn, RADIUS, RINGS, uSlots } from './deck.js';
import { dark, ribbon, meteors, lanterns } from './sky.js';
import { bloom } from './bloom.js';
import * as sound from './sound.js';

const params = new URLSearchParams(location.search); const auto = params.has('auto'); const el = document.getElementById('c'); const phone = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600; const upright = () => innerHeight > innerWidth;
const renderer = new THREE.WebGLRenderer({ canvas: el, antialias: false, powerPreference: 'high-performance' }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(30, 1, 1, 120); const night = dark(); scene.add(night);
const post = bloom(renderer, { samples: phone ? 2 : 4, strength: 0.62, from: 0.8 });

const disc = new THREE.Group(); scene.add(disc); const trumpet = horn(); trumpet.group.position.set(-1.05, 0, -0.15); trumpet.group.rotation.y = 0.35; disc.add(trumpet.group);
const ship = boat(); ship.scale.setScalar(0.86); disc.add(ship); const span = bridge(); span.position.set(-0.42, 0, 1.22); span.rotation.y = -1.9; disc.add(span); ship.own.uUp.value = span.own.uUp.value = 0;
const needle = arm(); scene.add(needle.group); const song = ribbon(); scene.add(song.group); const falling = meteors(); scene.add(falling.group); const lamps = lanterns(); scene.add(lamps.mesh);
const mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, colorSpace: THREE.NoColorSpace }); const under = new THREE.PerspectiveCamera(); const view = new THREE.Matrix4(); const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
const below = new THREE.Group(); scene.add(below); const turning = new THREE.Group(); turning.add(record(mirror.texture, view)); below.add(box(), turning); // not in the mirror

let dpr = Math.min(devicePixelRatio || 1, phone ? 1.75 : 2); const look = new THREE.Vector3(); let drift = 0;
function pose() { drift = Math.sin(U.uTime.value * 0.13) * 0.5; if (upright()) { camera.position.set(5.2 + drift * 0.6, 9.2, 20.2); look.set(0.1, 2.5, 0); } else { camera.position.set(drift, 5.5, 18.6); look.set(0.3, 1.25, 0); } camera.lookAt(look); camera.updateMatrixWorld(); }
function resize() { const tall = upright(); renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = tall ? 37.5 : Math.max(30, 50 / camera.aspect); camera.updateProjectionMatrix(); const w = Math.round(innerWidth * dpr); const h = Math.round(innerHeight * dpr); post.resize(w, h); mirror.setSize(w >> 1, h >> 1); night.material.uniforms.uShape.value.set(Math.min(1.6, camera.aspect), 1); lamps.px.value = h / (2 * Math.tan(camera.fov * Math.PI / 360)); if (tall) song.uReach.value.set(5.6, 6.1, 1.0, 6.6); else song.uReach.value.set(7.0, 2.9, 1, 0); }
addEventListener('resize', resize); resize();

// ---- words ---------------------------------------------------------------------------------------------------------------------
const line = document.getElementById('say'); const title = document.getElementById('title'); let hush = 0;
function say(text, ms = 4200) { line.textContent = text; line.classList.add('on'); clearTimeout(hush); hush = setTimeout(() => line.classList.remove('on'), ms); }

// ---- the town, which is also the tune -----------------------------------------------------------------------------------------------
const TAU = Math.PI * 2; const AT = Math.atan2(needle.tip[2], needle.tip[0]); const START = AT - 0.35; uSlots.uStart.value = START; const away = (a) => ((a % TAU) + TAU * 1.5) % TAU - Math.PI;
const places = RINGS.map(({ n }) => Array(n).fill(null));
// the half that is there already, and the other half, if nobody builds it: the slot, and how many floors
const CALL = [{ 0: 3, 2: 4, 3: 5, 4: 6, 6: 5, 8: 4, 10: 3, 11: 2, 12: 3 }, { 0: 1, 2: 5, 4: 3, 6: 5 }]; const ANSWER = [[0, 16, 3], [0, 18, 4], [1, 8, 1], [0, 19, 5], [0, 20, 4], [0, 22, 3], [1, 10, 4], [0, 24, 2], [0, 26, 3], [1, 12, 4], [0, 27, 2], [0, 28, 1], [1, 14, 1]];
function plant(ring, i, floors, wait = 0) {
  const { r, n } = RINGS[ring]; const a = START - i / n * TAU; const mesh = house(floors, i % 2); const size = ring ? 0.92 : 1; mesh.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); mesh.rotation.y = -a - Math.PI / 2 + Math.sin(i * 12.9) * 0.1; mesh.scale.setScalar(size); mesh.own.uUp.value = 0; disc.add(mesh);
  return (places[ring][i] = { ring, i, a, r, floors, mesh, size, up: 0, v: 0, want: 1, wait, beat: 0, was: 0 });
}
const all = () => places[0].concat(places[1]).filter(Boolean); const gone = [];
function raise(h) { if (h.floors >= FLOORS) { places[h.ring][h.i] = null; h.want = 0; gone.push(h); sound.knock(false); return; } h.floors++; reshape(h.mesh, h.floors, h.i % 2); h.up = 0.72; h.v = 2; sing(h, 0.8); }
function sing(h, loud = 1) { h.beat = 1; thrill = Math.min(1.6, thrill + 0.45); if (h.ring) sound.pluck(h.floors - 1, 0.7 * loud); else sound.tine(h.floors - 1, 0.30 * loud); if (built >= 10 && act) { spot3.set(h.mesh.position.x, heightOf(h.floors) * h.size + 0.3, h.mesh.position.z).applyMatrix4(disc.matrixWorld); lamps.send(spot3.x, spot3.y, spot3.z); } }
const spot3 = new THREE.Vector3(); let thrill = 0; let built = 0; let mine = 0; let act = false;
const FIRSTS = { 1: ['转到唱针底下，它就唱歌。'], 3: ['再点一下房子。楼越高，音越高。'], 5: ['小船来听歌了。'], 8: ['小桥也搭好了。'], 10: ['天灯飞起来了。'], 13: ['这是你写的歌。真好听！', 6000] };
function build(ring, i) {
  const n = RINGS[ring].n; let floors = 3; for (let k = 1; k < 5; k++) { const q = places[ring][(i - k + n) % n]; if (q) { floors = Math.max(1, Math.min(5, q.floors + (Math.random() < 0.5 ? -1 : 1))); break; } }
  mine++; const h = plant(ring, i, floors); sound.knock(true); sing(h, 0.7); counted(); return h;
}
function counted() { built++; const w = FIRSTS[built]; if (w) { if (built === 13 && mine < 4) say('一首歌写好了。真好听！', 6000); else say(...w); } if (built === 13) { thrill = 1.6; sound.flourish(); } if (built === 3) buttons.hidden = false; keep(); }

// the tune is written in the address, so that it can be sent to somebody
const digits = () => places.map((p) => p.map((h) => (h ? h.floors : 0)).join('')).join('.');
function keep() { if (act) history.replaceState(null, '', '#' + digits()); }
function load(text) { const m = /^#?([0-6]{32})\.([0-6]{16})$/.exec(text); if (!m) return false; [m[1], m[2]].forEach((t, ring) => [...t].forEach((c, i) => { if (+c) plant(ring, i, +c, 0.4 + i * 0.05 * (ring + 1)); })); return true; }
const sent = load(location.hash); if (sent) title.querySelector('small').textContent = '朋友送你一座会唱歌的小镇'; else CALL.forEach((c, ring) => Object.entries(c).forEach(([i, f]) => plant(ring, +i, f, 0.5 + i * 0.09 * (ring + 1))));
if (sent) built = 13;

function begin() { if (act) return; act = true; title.classList.add('gone'); if (sent) { buttons.hidden = false; say('点点空地，接着盖吧。'); } else say('小镇只盖了一半。点点空地，把它盖完吧。', 5500); }
const buttons = document.getElementById('more');
document.getElementById('fresh').addEventListener('click', () => { for (const h of all()) { places[h.ring][h.i] = null; h.want = 0; gone.push(h); } built = Math.max(built, 13); sound.knock(false); say('一张新唱片。点点看，写一首歌吧。'); keep(); });
document.getElementById('send').addEventListener('click', async () => { keep(); const url = location.href; try { if (navigator.share) await navigator.share({ title: '唱片小镇', text: '我写了一首歌，住在一座小镇里。', url }); else { await navigator.clipboard.writeText(url); say('链接抄好了，发给朋友听吧。'); } } catch { /* they thought better of it */ } });

let spin = +(params.get('spin') || 0); const PACE = TAU / 32 / 0.36; let pace = PACE; let idle = 0; let grow = 0; let patience = 0;
function world(dt) {
  const t = (U.uTime.value += dt); idle += dt; pace += ((held?.drag ? pace : PACE) - pace) * Math.min(1, dt * 1.5); if (!held?.drag) spin += pace * dt; disc.rotation.y = turning.rotation.y = -spin; disc.updateMatrixWorld(true);
  for (const h of all()) { const d = away(h.a + spin - AT); if (h.was && Math.abs(d) < 0.6 && Math.sign(d) !== Math.sign(h.was) && h.up > 0.5) { sing(h); } h.was = d || 1e-6; }
  for (let i = gone.length - 1; i >= 0; i--) if (gone[i].up < 0.03) { disc.remove(gone[i].mesh); gone[i].mesh.material.dispose(); gone.splice(i, 1); }
  for (const h of all().concat(gone)) { if ((h.wait -= dt) > 0) continue; h.v += ((h.want - h.up) * 130 - h.v * (h.want ? 10 : 24)) * dt; h.up = Math.max(0, h.up + h.v * dt); h.beat *= Math.exp(-dt * 2.2); h.mesh.own.uUp.value = h.up; h.mesh.own.uBeat.value = h.beat; }
  thrill *= Math.exp(-dt * 1.1); const rise = (m, on) => { const u = m.own.uUp; u.value += ((on ? 1 : 0) - u.value) * Math.min(1, dt * 2.5); m.visible = u.value > 0.02; }; rise(ship, built >= 5); rise(span, built >= 8);
  const a = -t * 0.16; ship.position.set(Math.cos(a) * 1.45, 0.02 + Math.sin(t * 1.3) * 0.012, Math.sin(a) * 1.45); ship.rotation.set(Math.sin(t * 0.9) * 0.03, -a - Math.PI / 2, 0);
  falling.step(dt, upright()); lamps.step(dt); grow += dt; uSlots.uHint.value += ((act && built < 3 ? 0.5 + 0.5 * Math.sin(t * 3) : act ? 0.12 : 0) - uSlots.uHint.value) * Math.min(1, dt * 3);
  // if a child only watches, the town goes on by itself
  if (auto && !act && grow > 2.5) begin(); if (act && !sent && built < 13 && idle > (auto ? 2 : 14)) { patience += dt; if (patience > (auto ? 1.1 : 3.5)) { patience = 0; const next = ANSWER.find(([r, i]) => !places[r][i]); if (next) { const h = plant(...next); sound.knock(true); sing(h, 0.7); counted(); } else counted(); } } else patience = auto ? 0 : 3;
}
const from = new THREE.Vector3(); const way = new THREE.Vector3(); const ahead = new THREE.Vector3();
function frame() {
  pose(); scene.updateMatrixWorld(); const k = Math.max(0, Math.min(1, (grow - 1) / 2)); U.uOpen.value = k < 1 ? 1 - Math.exp(-5 * k) * Math.cos(9 * k) : 1;
  from.set(0, 0.9, 0).applyMatrix4(trumpet.lean.matrixWorld); way.set(0, 1, 0).transformDirection(trumpet.lean.matrixWorld); U.uMouth.value.set(from.x + way.x * 0.9, from.y + way.y * 0.9, from.z + way.z * 0.9, k * (0.8 + thrill * 0.3)); song.uFrom.value.copy(from); way.y = 0; song.uWay.value.copy(way.normalize()); song.uRight.value.set(1, 0, 0).applyQuaternion(camera.quaternion);
  song.group.children.forEach((m, i) => { m.material.uniforms.uK.value = [1, 0.3, 0.16][i] * k * k * (0.66 + 0.36 * thrill); m.material.uniforms.uSize.value = [1, 0.86, 1.16][i] * (0.3 + 0.7 * k) * (0.9 + 0.1 * thrill); }); trumpet.core.material.uniforms.uK.value = k * (1 + 0.5 * thrill);
  camera.getWorldDirection(ahead); under.position.copy(camera.position); under.position.y *= -1; under.up.set(0, -1, 0); under.lookAt(camera.position.x + ahead.x, -(camera.position.y + ahead.y), camera.position.z + ahead.z); under.projectionMatrix.copy(camera.projectionMatrix); under.updateMatrixWorld(); under.matrixWorldInverse.copy(under.matrixWorld).invert(); view.copy(bias).multiply(under.projectionMatrix).multiply(under.matrixWorldInverse);
  below.visible = night.visible = falling.group.visible = false; renderer.setRenderTarget(mirror); renderer.clear(); renderer.render(scene, under); below.visible = night.visible = falling.group.visible = true; post.draw(scene, camera);
}

// ---- a hand on the record ----------------------------------------------------------------------------------------------------------
const ray = new THREE.Raycaster(); const flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); const hit = new THREE.Vector3(); const spot = new THREE.Vector2(); const p0 = new THREE.Vector3(); const p1 = new THREE.Vector3(); let held = null;
const touch = (x, y) => { ray.setFromCamera(spot.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), camera); return ray.ray.intersectPlane(flat, hit) ? Math.atan2(hit.z, hit.x) : null; };
/** The house under a finger, if there is one: the nearest of those whose middle line it is close to. */
function houseAt(x, y) {
  let best = null; let near = 1e9; for (const h of all()) { p0.set(h.mesh.position.x, 0.1, h.mesh.position.z).applyMatrix4(disc.matrixWorld); const d = p0.distanceTo(camera.position); p1.copy(p0); p1.y = heightOf(h.floors) * h.size; p0.project(camera); p1.project(camera); const ax = (p0.x * 0.5 + 0.5) * innerWidth; const ay = (0.5 - p0.y * 0.5) * innerHeight; const by = (0.5 - p1.y * 0.5) * innerHeight; const wide = 0.36 * innerHeight / (2 * Math.tan(camera.fov * Math.PI / 360) * d); if (Math.abs(x - ax) < Math.max(13, wide) && y < ay + wide * 0.5 && y > by - 4 && d < near) { near = d; best = h; } } return best;
}
function tap(x, y) {
  begin(); idle = 0; const h = houseAt(x, y); if (h) { raise(h); keep(); return; } const a = touch(x, y); if (a === null) return; const r = Math.hypot(hit.x, hit.z); if (r < 2.1) { thrill = 1.6; sound.flourish(); return; } if (r > 4.5) return;
  const ring = r < (RINGS[0].r + RINGS[1].r) / 2 ? 1 : 0; const n = RINGS[ring].n; const i = ((Math.round((START - (a - spin)) / TAU * n) % n) + n) % n; const there = places[ring][i]; if (there) { raise(there); keep(); } else build(ring, i);
}
el.addEventListener('pointerdown', (e) => { sound.wake(); if (held) return; const a = touch(e.clientX, e.clientY); held = { id: e.pointerId, x: e.clientX, y: e.clientY, a, r: a === null ? 99 : Math.hypot(hit.x, hit.z), t: e.timeStamp, drag: false }; });
el.addEventListener('pointermove', (e) => { if (!held || e.pointerId !== held.id) return; if (!held.drag && Math.hypot(e.clientX - held.x, e.clientY - held.y) > 12) { begin(); held.drag = held.r < RADIUS * 1.2; } if (!held.drag) return; idle = 0; const a = touch(e.clientX, e.clientY); if (a === null) return; const d = Math.max(-0.5, Math.min(0.5, away(a - held.a))); const gap = Math.max(8, e.timeStamp - held.t) / 1000; spin += d; pace = Math.max(-4, Math.min(4, d / gap)) * 0.6 + pace * 0.4; held.a = a; held.t = e.timeStamp; });
addEventListener('pointerup', (e) => { if (!held || e.pointerId !== held.id) return; const h = held; held = null; if (!h.drag && Math.hypot(e.clientX - h.x, e.clientY - h.y) <= 12) tap(e.clientX, e.clientY); }); addEventListener('pointercancel', () => { held = null; });
const button = document.getElementById('note'); let off = false; function toggle() { off = !off; sound.wake(); sound.mute(off); button.classList.toggle('off', off); button.setAttribute('aria-pressed', String(!off)); } button.addEventListener('click', toggle); addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) toggle(); });

if (params.has('full')) { grow = 9; act = true; built = 13; title.classList.add('gone'); for (const [r, i, f] of ANSWER) plant(r, i, f); }
let last = 0; let slow = 0; let count = 0;
function tick(ms) { requestAnimationFrame(tick); const dt = Math.min(0.05, last ? (ms - last) / 1000 : 0.016); if (last && ms - last < 250 && !params.has('still')) { slow += ms - last; if (++count === 60) { if (slow / 60 > 27 && dpr > 0.75) { dpr = Math.max(0.75, dpr - 0.25); resize(); } slow = count = 0; } } last = ms; world(dt); frame(); }
requestAnimationFrame(tick);
window.__WALK__ = { info: renderer.info, step: world, places, tap, digits, sound, get built() { return built; }, set spin(v) { spin = v; }, get spin() { return spin; } };
