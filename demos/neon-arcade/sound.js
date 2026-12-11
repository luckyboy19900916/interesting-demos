// Everything heard here is made on the spot: the rain, the motor of the claw, small voices, and a tune the machines hum to themselves.
const LOUD = 1.7;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let muted = false; const beds = {}; let raining = 1; let hum = null;
const N = (n) => 440 * 2 ** ((n - 69) / 12);

function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(1.8, (t) => Math.pow(1 - t, 3)); wet = ctx.createGain(); wet.gain.value = 0.28; wet.connect(room).connect(out); hiss = noise(2);
  tune = ctx.createGain(); tune.gain.value = 0.0001; tune.connect(out); tune.connect(wet);
  const bed = (name, type, f, q, v) => { const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = ctx.createGain(); g.gain.value = v; s.connect(b).connect(g).connect(out); s.start(0, Math.random()); beds[name] = g; }; bed('low', 'lowpass', 340, 0.3, 0.030); bed('rain', 'bandpass', 2300, 0.35, 0.020 * raining); bed('roof', 'bandpass', 780, 0.6, 0.022 * raining);
  const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 96; const g = ctx.createGain(); g.gain.value = 0; o.connect(g).connect(out); o.start(); hum = { o, g };
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
/** How hard it rains, 0 to 1. */
export function rain(v) { raining = v; if (!ctx) return; beds.rain.gain.setTargetAtTime(0.020 * v, ctx.currentTime, 1.2); beds.roof.gain.setTargetAtTime(0.022 * v, ctx.currentTime, 1.2); }
/** The motor: how fast the claw goes sideways, and whether it is going up or down. */
export function motor(v, high = 0) { if (!hum || !ready()) return; hum.g.gain.setTargetAtTime(Math.min(0.022, v * 0.024 + (high ? 0.014 : 0)), ctx.currentTime, 0.04); hum.o.frequency.setTargetAtTime(96 + v * 40 + high * 44, ctx.currentTime, 0.06); }

function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.005, dry = true, into = out } = {}) { if (!ready()) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); if (dry) g.connect(into ?? out); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8) { if (!ready()) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * 0.5, dur + 0.1); }
const bell = (n, vol, when, dur = 1.2) => { const f = N(n); ring(f, dur, vol, when); ring(f * 2, dur * 0.6, vol * 0.3, when); ring(f * 4.07, dur * 0.25, vol * 0.14, when); };
const chip = (n, vol, when, dur = 0.14) => ring(N(n), dur, vol, when, { type: 'square' });
export const bells = (notes, gap = 0.1, vol = 0.14) => notes.forEach((n, i) => bell(n, vol, i * gap));
export const yes = () => bells([72, 76, 79, 84], 0.09, 0.12);
export const no = () => { ring(N(55), 0.22, 0.16, 0, { type: 'triangle' }); ring(N(52), 0.3, 0.16, 0.18, { type: 'triangle' }); };
export const pop = () => ring(420, 0.16, 0.4, 0, { to: 900 });
export const pat = () => puff(700 + Math.random() * 300, 0.07, 0.13);
export const shake = () => { for (let i = 0; i < 7; i++) puff(1500 + i * 90, 0.06, 0.10, i * 0.07, 1.2); };
export const press = () => { ring(180, 0.12, 0.3, 0, { to: 110 }); chip(72, 0.02, 0.02); chip(79, 0.02, 0.10); };
export const clamp = () => { puff(2600, 0.06, 0.14, 0, 2); puff(1800, 0.06, 0.14, 0.12, 2); ring(340, 0.14, 0.12, 0.12, { to: 220, type: 'triangle' }); };
export const caught = () => [76, 79, 84, 88].forEach((n, i) => chip(n, 0.028, i * 0.07, 0.16));
export const won = () => { [72, 76, 79, 84, 79, 84, 88].forEach((n, i) => chip(n, 0.028, i * 0.085, 0.18)); bells([84, 88, 91], 0.12, 0.10); };
export const slipped = () => { ring(520, 0.5, 0.13, 0, { to: 160, type: 'triangle' }); };
export const thump = () => { ring(150, 0.16, 0.3, 0, { to: 70 }); puff(420, 0.12, 0.2); };
export const chute = () => { for (let i = 0; i < 4; i++) ring(220 - i * 24, 0.1, 0.14, i * 0.09, { to: 110, type: 'triangle' }); puff(600, 0.14, 0.2, 0.38); };
export const game = (i = 0) => [[72, 76, 79], [67, 74, 79], [76, 74, 72], [79, 83, 86]][i % 4].forEach((n, j) => chip(n, 0.022, j * 0.07, 0.1));
export const cans = () => { ring(200, 0.1, 0.16, 0, { to: 120, type: 'triangle' }); puff(900, 0.1, 0.18, 0.3); ring(160, 0.16, 0.2, 0.32, { to: 80 }); };
export const roar = () => { ring(130, 0.6, 0.2, 0, { to: 82, type: 'sawtooth', attack: 0.1 }); puff(340, 0.6, 0.16); };
export const clear = () => bells([67, 72, 76, 79, 84, 88, 91], 0.11, 0.10);
const VOICE = { fox: [[700, 1050, 0.10], [900, 760, 0.14]], rabbit: [[620, 900, 0.12], [760, 980, 0.12]], mouse: [[1250, 1700, 0.09], [1400, 1900, 0.09], [1300, 1500, 0.1]], bear: [[300, 400, 0.15], [350, 270, 0.22]], cat: [[760, 1120, 0.16], [1080, 640, 0.30]], snore: [[240, 180, 0.4]] };
export const voice = (who, vol = 0.13) => { let w = 0; for (const [a, b, d] of VOICE[who]) { ring(a, d + 0.06, vol, w, { to: b, type: 'triangle', attack: 0.02 }); w += d + 0.05; } };

// ---- what the machines hum: a slow tune for a wet night ----------------------------------------------------------------------------------
const STEP = 60 / 84 / 2; const CHORDS = [[36, 64, 67, 71], [45, 60, 64, 67], [41, 60, 64, 69], [43, 59, 62, 67], [36, 64, 67, 71], [45, 60, 64, 67], [38, 60, 65, 69], [43, 59, 65, 67]];
const AIR = { 0: 76, 3: 79, 4: 84, 7: 83, 8: 81, 11: 79, 12: 76, 16: 77, 19: 81, 20: 84, 23: 81, 24: 79, 27: 77, 28: 74, 32: 76, 35: 79, 36: 84, 38: 86, 39: 88, 40: 86, 43: 84, 44: 81, 48: 77, 50: 81, 52: 79, 54: 77, 56: 74, 58: 76, 60: 79, 62: 83 };
let playing = false; let bright = false; let next = 0; let beat = 0; const key = (n, vol, when, dur) => { const f = N(n); for (const [m, v, d] of [[1, 1, dur], [3.98, 0.10, dur * 0.3]]) ring(f * m, d, vol * v, when, { into: tune, attack: 0.008 }); };
export function music(on) { playing = on; }
/** When the rain is over there are more notes in it. */
export function shine(on) { bright = on; }
/** Called every frame: writes the next few notes. */
export function tick(vol = 0.8) {
  if (!ready()) return; tune.gain.setTargetAtTime(playing ? vol : 0.0001, ctx.currentTime, 0.6); if (!playing) { next = 0; return; } if (next < ctx.currentTime) next = ctx.currentTime + 0.1;
  while (next < ctx.currentTime + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.4)) { const w = next - ctx.currentTime + (beat % 2 ? STEP * 0.18 : 0); const c = CHORDS[Math.floor(beat / 8) % 8]; const b = beat % 8; const at = beat % 64; const verse = bright || Math.floor(beat / 64) % 3 !== 1; if (b === 0) key(c[0] + 12, 0.10, w, 2.2); if (b === 5) key(c[0] + 19, 0.05, w, 1.0); if (b === 2 || b === 6) for (const n of c.slice(1)) key(n, 0.022, w, 1.1); if (AIR[at] && verse) key(AIR[at], 0.062, w, 1.4); if (bright || !verse) ring(N(c[1 + (beat % 3)] + 24), 0.22, 0.010, w, { type: 'triangle', into: tune }); next += STEP; beat++; }
}
