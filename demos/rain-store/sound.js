// Everything heard here is made on the spot: rain on an awning, the bell on the door, and a slow tune on an old electric piano.
const LOUD = 1.9;
let ctx = null; let out = null; let wet = null; let falling = null; let tune = null; let hiss = null; let muted = false; let level = 1;
const N = (n) => 440 * 2 ** ((n - 69) / 12);

function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(1.8, (t) => Math.pow(1 - t, 3)); wet = ctx.createGain(); wet.gain.value = 0.28; wet.connect(room).connect(out); hiss = noise(1);
  falling = ctx.createGain(); falling.gain.value = level; falling.connect(out); tune = ctx.createGain(); tune.gain.value = 0.0001; const warm = ctx.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 1900; tune.connect(warm); warm.connect(out); warm.connect(wet);
  // the rain: a low wash, a soft hiss, and single drops on the awning
  const bed = noise(7); const d = bed.getChannelData(0); const sr = ctx.sampleRate; for (let i = 0; i < sr * 0.5; i++) { const k = i / (sr * 0.5); const j = d.length - Math.floor(sr * 0.5) + i; d[j] = d[j] * Math.sqrt(1 - k) + d[i] * Math.sqrt(k); }
  for (const [type, f, q, v] of [['lowpass', 520, 0.3, 0.050], ['bandpass', 2400, 0.4, 0.016], ['highpass', 6000, 0.3, 0.005]]) { const s = ctx.createBufferSource(); s.buffer = bed; s.loop = true; s.loopStart = 0.5; const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = ctx.createGain(); g.gain.value = v; s.connect(b).connect(g).connect(falling); s.start(0, 0.5 + Math.random() * 5); }
  const taps = ctx.createBuffer(1, sr * 5, sr); const p = taps.getChannelData(0); for (let k = 0; k < 130; k++) { const at = Math.floor(Math.random() * (p.length - 2400)); const f = 700 + Math.random() * 1500; const v = 0.03 + 0.10 * Math.random() ** 4; for (let i = 0; i < 2200; i++) p[at + i] += v * Math.exp(-i / 260) * Math.sin(6.283 * f * (1 + i * 0.00006) * i / sr); } const s = ctx.createBufferSource(); s.buffer = taps; s.loop = true; const g = ctx.createGain(); g.gain.value = 0.5; s.connect(g).connect(falling); s.start();
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
export function rain(v) { level = v; if (falling) falling.gain.setTargetAtTime(v, ctx.currentTime, 1.2); }

function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.005, dry = true } = {}) { if (!ready()) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); if (dry) g.connect(out); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0) { if (!ready()) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 0.8; const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * 0.5, dur + 0.05); }
const bell = (n, vol, when, dur = 1.4) => { const f = N(n); ring(f, dur, vol, when); ring(f * 2.0, dur * 0.6, vol * 0.3, when); ring(f * 4.07, dur * 0.25, vol * 0.14, when); };
export const bells = (notes, gap = 0.1, vol = 0.14) => notes.forEach((n, i) => bell(n, vol, i * gap));
/** The bell over the door. */
export const chime = () => bells([79, 76, 72, 76], 0.2, 0.15);
export const yes = (i = 0) => bells([72, 76, 79, 84].map((n) => n + [0, 2, 4, 5, 7][i % 5]), 0.09, 0.12);
export const no = () => { ring(N(55), 0.22, 0.16, 0, { type: 'triangle' }); ring(N(52), 0.3, 0.16, 0.18, { type: 'triangle' }); };
export const pop = () => ring(420, 0.14, 0.2, 0, { to: 900 });
export const whoosh = () => { puff(900, 0.35, 0.10); ring(300, 0.5, 0.08, 0, { to: 800, type: 'triangle', attack: 0.1 }); };
export const splash = (soft = 1) => puff(1500 + Math.random() * 800, 0.12, 0.05 * soft);
export const munch = () => { for (let i = 0; i < 3; i++) puff(700, 0.08, 0.16, i * 0.17); };
export const plip = () => ring(800 + Math.random() * 500, 0.16, 0.12, 0, { to: 1700 });
export const lit = (i) => { bells([67, 71, 74, 79, 83].slice(0, 2 + i), 0.07, 0.12); ring(N(43), 0.8, 0.12, 0, { attack: 0.08 }); };
const VOICE = { bear: [[160, 125, 0.3]], rabbit: [[620, 900, 0.12], [760, 980, 0.12]], fox: [[420, 620, 0.16], [520, 330, 0.18]], frog: [[190, 280, 0.12], [190, 290, 0.14]], duckling: [[980, 700, 0.14], [920, 640, 0.18]], mother: [[520, 360, 0.18], [500, 340, 0.18], [470, 300, 0.24]], cat: [[620, 480, 0.4]] };
export const voice = (who, vol = 0.14) => { let w = 0; for (const [a, b, d] of VOICE[who]) { ring(a, d + 0.06, vol, w, { to: b, type: who === 'duckling' || who === 'mother' ? 'sawtooth' : 'triangle', attack: 0.02 }); w += d + 0.05; } };
export const birds = () => { for (let k = 0; k < 5; k++) { const w = k * 0.9 + Math.random() * 0.4; const f = 2300 + Math.random() * 900; for (let i = 0; i < 3; i++) ring(f + i * 160, 0.11, 0.035, w + i * 0.12, { to: f * 1.22, attack: 0.02 }); } };

// ---- the tune ----------------------------------------------------------------------------------------------------------------------
const BEAT = 60 / 74; const CHORDS = [[41, 57, 60, 64, 67], [40, 55, 59, 62, 67], [38, 57, 60, 65, 69], [43, 55, 59, 64, 65], [41, 57, 60, 64, 67], [40, 55, 59, 62, 66], [38, 53, 57, 60, 64], [36, 55, 59, 64, 67]];
const AIR = { 0: 76, 1.5: 79, 3: 76, 4: 74, 6: 71, 8: 72, 9.5: 74, 11: 77, 12: 76, 14: 74, 16: 72, 17.5: 76, 19: 79, 20: 78, 22: 74, 24: 72, 25.5: 69, 27: 67, 28: 72, 30: 79 };
let playing = false; let next = 0; let beat = 0;
export function music(on) { playing = on; }
const key = (n, vol, when, dur) => { const f = N(n); const t = ctx.currentTime + when; for (const [m, v, d] of [[1, 1, dur], [2, 0.22, dur * 0.5], [3.01, 0.05, dur * 0.25]]) { const o = ctx.createOscillator(); o.frequency.value = f * m; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol * v, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(tune); o.start(t); o.stop(t + d + 0.05); } };
/** Called every frame: writes the next few notes. */
export function tick(vol = 0.5) {
  if (!ready()) return; tune.gain.setTargetAtTime(playing ? vol : 0.0001, ctx.currentTime, 0.8); if (!playing) { next = 0; return; } if (next < ctx.currentTime) { next = ctx.currentTime + 0.1; }
  while (next < ctx.currentTime + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.4)) { const w = next - ctx.currentTime; const c = CHORDS[Math.floor(beat / 4) % 8]; const b = beat % 4; if (b === 0) key(c[0], 0.17, w, 2.6); if (b === 0.5 || b === 2.5) c.slice(1).forEach((n, i) => key(n, b === 0.5 ? 0.062 : 0.045, w + i * 0.012, 1.9)); if (b === 3) key(c[0] + 12, 0.08, w, 0.7); const m = AIR[beat % 32]; if (m && Math.floor(beat / 32) % 2 === 1) key(m + 0, 0.085, w, 1.6); next += BEAT / 2; beat += 0.5; }
}
