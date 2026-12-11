// Everything heard here is made on the spot: wind on Mars, the creak of a swing, small voices, and a slow tune of our own.
const LOUD = 1.5;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let muted = false;
const N = (n) => 440 * 2 ** ((n - 69) / 12); const DEG = { 1: 0, 2: 2, 3: 4, 5: 7, 6: 9, 8: 12, 9: 14, 10: 16, '-5': -5, '-6': -3 }; const KEY = 67;
const SONG = [[3, 5, 6], [5, 3, 2], [3, 5, 8], [6, 0, 5], [6, 8, 9], [8, 6, 5], [3, 2, 3], [1, 0, 0]]; const ROOT = [0, -3, 0, 5, 5, 7, 2, 0];

function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(3.4, (t) => Math.pow(1 - t, 2.4)); wet = ctx.createGain(); wet.gain.value = 0.40; wet.connect(room).connect(out); hiss = noise(2); tune = ctx.createGain(); tune.gain.value = 0.0001; tune.connect(out); tune.connect(wet);
  const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 260; f.Q.value = 0.8; const g = ctx.createGain(); g.gain.value = 0.045; s.connect(f).connect(g).connect(out); s.start(); for (const [w, k, to] of [[0.09, 110, f.frequency], [0.06, 0.02, g.gain]]) { const o = ctx.createOscillator(); o.frequency.value = w; const by = ctx.createGain(); by.gain.value = k; o.connect(by).connect(to); o.start(); }
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.005, into = out, wob = 0, deep = 0 } = {}) { if (!ready()) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); if (wob) { const l = ctx.createOscillator(); l.frequency.value = wob; const k = ctx.createGain(); k.gain.value = f * deep; l.connect(k).connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); } const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(into); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8, attack = 0.03) { if (!ready()) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 0.5, dur + 0.1); }
const bell = (n, vol, when = 0, dur = 1.6, into = out) => { const f = N(n); ring(f, dur, vol, when, { into }); ring(f * 2, dur * 0.6, vol * 0.3, when, { into }); ring(f * 4.07, dur * 0.2, vol * 0.12, when, { into }); };
export const pop = () => ring(420, 0.18, 0.5, 0, { to: 900 });
export const creak = (k = 1) => { ring(310, 0.22, 0.13 * k, 0, { to: 420, type: 'sawtooth', attack: 0.05 }); ring(500, 0.16, 0.08 * k, 0.05, { to: 390, type: 'sawtooth', attack: 0.04 }); };
export const whee = () => { puff(800, 0.7, 0.26, 0, 0.6, 0.25); ring(520, 0.5, 0.14, 0, { to: 900, type: 'triangle', attack: 0.08 }); };
export const clop = (n = 4) => { for (let i = 0; i < n; i++) { ring(i % 2 ? 520 : 640, 0.07, 0.5, i * 0.17, { to: i % 2 ? 300 : 380, type: 'triangle' }); puff(1500, 0.04, 0.26, i * 0.17); } };
export const swoosh = () => { puff(600, 1.1, 0.42, 0, 0.6, 0.5); ring(900, 1.0, 0.14, 0, { to: 260, type: 'triangle', attack: 0.06 }); };
export const sand = (up = true) => { puff(900, 0.4, 0.5, 0, 0.5); puff(3000, 0.3, 0.18); ring(up ? 220 : 520, 0.22, 0.28, 0.03, { to: up ? 620 : 180 }); };
export const hop = () => ring(260 + Math.random() * 40, 0.16, 0.6, 0, { to: 540, type: 'triangle' });
export const thump = () => { puff(420, 0.25, 0.6, 0, 0.6); ring(140, 0.2, 0.6, 0, { to: 70 }); };
export const bells = () => [0, 4, 7, 12, 16].forEach((n, i) => bell(KEY + n, 0.06, i * 0.09));
export const glow = () => { [-12, -5, 0, 4, 7, 12, 16, 19].forEach((n, i) => bell(KEY + n, 0.055, i * 0.12, 2.6)); };
const VOICE = { kid: [[620, 900, 0.14, 'triangle'], [780, 1000, 0.18, 'triangle']], sigh: [[640, 420, 0.5, 'triangle']], hey: [[520, 820, 0.20, 'triangle'], [820, 1040, 0.28, 'triangle']], bean: [[420, 760, 0.16, 'square'], [560, 980, 0.18, 'square']], grape: [[900, 1500, 0.20, 'sine'], [1300, 800, 0.24, 'sine']], mint: [[700, 1000, 0.22, 'sine'], [860, 640, 0.30, 'sine']] };
export const voice = (who, vol = null) => { let w = 0; const alien = who in { bean: 1, grape: 1, mint: 1 }; for (const [a, b, d, type] of VOICE[who]) { ring(a, d + 0.08, vol ?? (type === 'square' ? 0.07 : 0.20), w, { to: b, type, attack: 0.02, wob: alien ? 22 : 0, deep: alien ? 0.06 : 0 }); w += d + 0.05; } };
// ---- the tune -------------------------------------------------------------------------------------------------------------------------------------
let playing = 0; let next = 0; let bar = 0; const BEAT = 0.62;
/** 0: none. 1: only the bells, far off. 2: all of it. */
export function song(k) { if (k && !playing) { bar = 0; next = 0; } playing = k; }
/** Called every frame: writes the next bar. */
export function tick(vol = 0.8) {
  if (!ready()) return; tune.gain.setTargetAtTime(playing === 2 ? vol : playing ? vol * 0.6 : 0.0001, ctx.currentTime, 0.6); if (!playing) return; if (next < ctx.currentTime) next = ctx.currentTime + 0.3;
  while (next < ctx.currentTime + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.7)) { const t = next - ctx.currentTime; const r = ROOT[bar % 8]; const third = r === -3 || r === 2 ? 3 : 4; SONG[bar % 8].forEach((d, i) => { if (!d) return; const n = KEY + DEG[d]; if (playing === 2) ring(N(n), BEAT * 1.25, 0.10, t + i * BEAT, { attack: 0.12, wob: 5.5, deep: 0.008, into: tune }); bell(n + 12, 0.06, t + i * BEAT, 1.5, tune); }); ring(N(KEY - 24 + r), BEAT * 3, 0.13, t, { type: 'triangle', attack: 0.05, into: tune }); for (const [i, n] of [[1, third], [2, 7]]) bell(KEY - 12 + r + n, 0.045, t + i * BEAT, 1.4, tune); next += BEAT * 3; bar++; }
}
