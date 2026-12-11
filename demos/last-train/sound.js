// Everything heard here is made on the spot: the street, the hum under it, a train, and a slow waltz on a musical box.
const LOUD = 1.7;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let muted = false; const beds = {}; let here = 'street';
const N = (n) => 440 * 2 ** ((n - 69) / 12);
const LEVEL = { street: { low: 0.050, air: 0.010, hum: 0 }, under: { low: 0.014, air: 0.004, hum: 0.05 }, sky: { low: 0.004, air: 0.014, hum: 0 } };

function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(2.2, (t) => Math.pow(1 - t, 3)); wet = ctx.createGain(); wet.gain.value = 0.32; wet.connect(room).connect(out); hiss = noise(2);
  tune = ctx.createGain(); tune.gain.value = 0.0001; tune.connect(out); tune.connect(wet);
  const bed = (name, type, f, q, v) => { const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = ctx.createGain(); g.gain.value = v; s.connect(b).connect(g).connect(out); s.start(0, Math.random()); beds[name] = { g, b }; }; const L = LEVEL[here]; bed('low', 'lowpass', 360, 0.3, L.low); bed('air', 'bandpass', 1500, 0.4, L.air); bed('hum', 'bandpass', 120, 1.2, L.hum); bed('roll', 'lowpass', 420, 0.4, 0.0001);
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
/** Where we are: 'street', 'under' or 'sky'. */
export function place(name) { if (name === here) return; here = name; if (!ctx) return; for (const [k, v] of Object.entries(LEVEL[name])) beds[k].g.gain.setTargetAtTime(v, ctx.currentTime, 0.8); }
/** How fast the train goes, 0 to 1. */
export function roll(v) { if (beds.roll && ready()) beds.roll.g.gain.setTargetAtTime(Math.max(0.0001, v * 0.16), ctx.currentTime, 0.15); }

function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.005, dry = true, into = out } = {}) { if (!ready()) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); if (dry) g.connect(into ?? out); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8) { if (!ready()) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * 0.5, dur + 0.1); }
const bell = (n, vol, when, dur = 1.4) => { const f = N(n); ring(f, dur, vol, when); ring(f * 2, dur * 0.6, vol * 0.3, when); ring(f * 4.07, dur * 0.25, vol * 0.14, when); };
export const bells = (notes, gap = 0.1, vol = 0.14) => notes.forEach((n, i) => bell(n, vol, i * gap));
export const yes = () => bells([72, 77, 81, 84], 0.09, 0.12);
export const no = () => { ring(N(55), 0.22, 0.16, 0, { type: 'triangle' }); ring(N(52), 0.3, 0.16, 0.18, { type: 'triangle' }); };
export const pop = () => ring(420, 0.16, 0.4, 0, { to: 900 });
export const pat = () => puff(520 + Math.random() * 200, 0.06, 0.16);
export const ticket = () => { for (let i = 0; i < 4; i++) puff(2600, 0.04, 0.12, i * 0.07, 2); bells([84, 88], 0.1, 0.12); };
export const gate = () => { ring(1568, 0.16, 0.12, 0); ring(2093, 0.3, 0.12, 0.14); puff(700, 0.2, 0.16, 0.3); };
/** Two notes as the doors open, the other way about as they close. */
export const doors = (open) => { bells(open ? [72, 79] : [79, 76, 72], 0.28, 0.15); puff(900, 0.5, 0.12, open ? 0.5 : 0.9); };
export const brake = () => { ring(1900, 1.6, 0.012, 0.6, { to: 1500, attack: 0.5 }); puff(1400, 0.6, 0.12, 2.3); };
export const honk = () => { for (const w of [0, 0.22]) { ring(392, 0.16, 0.09, w, { type: 'triangle' }); ring(494, 0.16, 0.09, w, { type: 'triangle' }); } };
export const roar = () => { ring(92, 0.9, 0.22, 0, { to: 60, type: 'sawtooth', attack: 0.15 }); puff(300, 0.9, 0.2); };
export const lit = (i) => { bells([77, 79, 81, 84, 86, 89].slice(i, i + 1), 0, 0.2); bells([65, 69, 72, 77].map((n) => n + 12), 0.06, 0.05); };
export const burst = () => { puff(500, 1.2, 0.26); bells([65, 72, 77, 81, 84, 89], 0.07, 0.11); };
/** One turn of the wheels over a gap in the rail. */
export const clack = (v = 1) => { for (const w of [0, 0.11]) { ring(96, 0.12, 0.10 * v, w, { to: 52 }); puff(1100, 0.05, 0.05 * v, w); } };
const VOICE = { rabbit: [[620, 900, 0.12], [760, 980, 0.12]], mouse: [[1250, 1700, 0.09], [1400, 1900, 0.09], [1300, 1500, 0.1]], snore: [[190, 130, 0.5]], yawn: [[700, 1100, 0.2], [1000, 620, 0.3]], papa: [[330, 440, 0.14], [390, 300, 0.2]], granny: [[430, 580, 0.16], [520, 400, 0.24]] };
export const voice = (who, vol = 0.13) => { let w = 0; for (const [a, b, d] of VOICE[who]) { ring(a, d + 0.06, vol, w, { to: b, type: 'triangle', attack: 0.02 }); w += d + 0.05; } };

// ---- the waltz ----------------------------------------------------------------------------------------------------------------------------
const BEAT = 60 / 92; const CHORDS = [[41, 57, 60, 65], [38, 57, 62, 65], [46, 58, 62, 65], [48, 55, 58, 64], [41, 57, 60, 65], [45, 57, 60, 64], [43, 58, 62, 67], [48, 58, 60, 64]];
const AIR = { 0: 69, 2: 72, 3: 77, 5: 76, 6: 74, 8: 77, 9: 72, 12: 69, 14: 72, 15: 76, 17: 77, 18: 79, 20: 74, 21: 72, 24: 81, 26: 79, 27: 77, 29: 74, 30: 77, 32: 79, 33: 76, 34: 74, 35: 72, 36: 77, 38: 76, 39: 72, 41: 69, 42: 70, 43: 74, 44: 79, 45: 76, 47: 72 };
let playing = false; let high = false; let next = 0; let beat = 0; const key = (n, vol, when, dur) => { const f = N(n); for (const [m, v, d] of [[1, 1, dur], [3.98, 0.12, dur * 0.3]]) ring(f * m, d, vol * v, when, { into: tune, attack: 0.008 }); };
export function music(on) { playing = on; }
/** Up in the sky there are more notes in it. */
export function soar(on) { high = on; }
/** Called every frame: writes the next few notes. */
export function tick(vol = 0.8) {
  if (!ready()) return; tune.gain.setTargetAtTime(playing ? vol : 0.0001, ctx.currentTime, 0.6); if (!playing) { next = 0; return; } if (next < ctx.currentTime) next = ctx.currentTime + 0.1;
  while (next < ctx.currentTime + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.4)) { const w = next - ctx.currentTime; const c = CHORDS[Math.floor(beat / 3) % 8]; const b = beat % 3; const at = beat % 48; if (Number.isInteger(beat)) { if (b === 0) key(c[0], 0.11, w, 2.0); else for (const n of c.slice(1)) key(n, 0.026, w, 1.0); if (AIR[at] && (high || Math.floor(beat / 48) % 2 === 0 || at < 24)) key(AIR[at] + 12, 0.068, w, 1.6); } if (high) key([c[1], c[2], c[3]][(beat * 2) % 3] + 24, 0.020, w, 0.7); next += BEAT / 2; beat += 0.5; }
}
