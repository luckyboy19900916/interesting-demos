// Everything heard here is made on the spot: a quiet afternoon room with birds outside, soft paws, a mew for each cat, purring, and a tune on a music box that gains a voice with every cat that lies down in the sun. The tune is “Au clair de la lune”, an eighteenth-century French folk song, long in the public domain.
const LOUD = 1.5;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let muted = false;
const N = (n) => 440 * 2 ** ((n - 69) / 12); const KEY = 72;
function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(1.8, (t) => Math.pow(1 - t, 3.2)); wet = ctx.createGain(); wet.gain.value = 0.30; wet.connect(room).connect(out); hiss = noise(2); tune = ctx.createGain(); tune.gain.value = 0.0001; tune.connect(out); tune.connect(wet);
  // the hush of a warm room, rising and falling a very little
  const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.6; const g = ctx.createGain(); g.gain.value = 0.016; s.connect(f).connect(g).connect(out); s.start(); const o = ctx.createOscillator(); o.frequency.value = 0.07; const by = ctx.createGain(); by.gain.value = 0.006; o.connect(by).connect(g.gain); o.start();
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.005, into = out } = {}) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(into); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8, attack = 0.03, to = 0) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.1); }
/** A music-box tooth: a pure note with a faint metal ring over it. */
const tine = (n, vol, when = 0, dur = 1.5, into = out) => { const f = N(n); ring(f, dur, vol, when, { into, attack: 0.003 }); ring(f * 3.01, dur * 0.35, vol * 0.20, when, { into, attack: 0.003 }); ring(f * 5.43, 0.10, vol * 0.12, when, { into, attack: 0.002 }); };
/** A soft harp string, low down. */
const pluck = (n, vol, when = 0, dur = 1.6, into = out) => { const f = N(n); ring(f * 1.004, dur, vol, when, { into, attack: 0.003, to: f }); ring(f * 2.0, dur * 0.45, vol * 0.30, when, { into, attack: 0.003 }); ring(f * 3.02, dur * 0.2, vol * 0.12, when, { into, attack: 0.002 }); };
export const pop = () => ring(520, 0.16, 0.32, 0, { to: 980 });
/** A paw coming down on the rug. */
export const hop = (when = 0, k = 1) => { puff(650 + Math.random() * 250, 0.08, 0.28 * k, when, 1.1, 0.004); ring(170 + Math.random() * 40, 0.10, 0.52 * k, when, { to: 110, type: 'triangle' }); };
/** Many paws at once. */
export const patter = () => { for (let i = 0; i < 6; i++) hop(i * 0.09 + Math.random() * 0.03, 0.4); };
/** A cat landing in the sun and flopping down: a soft “pff”. */
export const flop = () => { puff(520, 0.34, 0.30, 0, 0.7, 0.012, 200); ring(120, 0.24, 0.36, 0, { to: 78 }); };
const PITCH = { black: 540, calico: 640, snow: 720, tabby: 500, kit: 920 };
/** A mew, a little different for each cat; `k` makes it softer, `long` stretches it into a yawn. */
export function meow(n = 'kit', k = 1, long = 1) {
  if (!ready()) return; const f = PITCH[n] || 700; const t = ctx.currentTime + 0.02; const dur = 0.5 * long * (n === 'kit' ? 0.8 : 1); const top = long > 1 ? 1.08 : 1.25;
  const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.86, t); o.frequency.linearRampToValueAtTime(f * top, t + dur * 0.3); o.frequency.exponentialRampToValueAtTime(f * 0.76, t + dur);
  const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 2.2; b.frequency.setValueAtTime(f * 1.5, t); b.frequency.linearRampToValueAtTime(f * 3.0, t + dur * 0.35); b.frequency.exponentialRampToValueAtTime(f * 1.3, t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.20 * k, t + 0.05); g.gain.setValueAtTime(0.20 * k, t + dur * 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(b).connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t + dur + 0.05);
}
/** A purr: low rumble that swells as the cats breathe in and out. */
export function purr(sec = 3.2) {
  if (!ready()) return; const t = ctx.currentTime; const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 280; lp.Q.value = 0.9;
  const am = ctx.createGain(); am.gain.value = 0.5; const lfo = ctx.createOscillator(); lfo.type = 'triangle'; lfo.frequency.value = 24; const depth = ctx.createGain(); depth.gain.value = 0.5; lfo.connect(depth).connect(am.gain);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); for (let i = 0; i < sec / 1.6; i++) { g.gain.exponentialRampToValueAtTime(0.8, t + i * 1.6 + 0.6); g.gain.exponentialRampToValueAtTime(0.25, t + i * 1.6 + 1.5); } g.gain.exponentialRampToValueAtTime(0.0001, t + sec + 0.4);
  s.connect(lp).connect(am).connect(g).connect(out); s.start(t); s.stop(t + sec + 0.5); lfo.start(t); lfo.stop(t + sec + 0.5);
}
/** The sun square full: a little run up the music box. */
export const full = () => [0, 4, 7, 12, 16, 19].forEach((n, i) => tine(KEY + 12 + n, 0.055, i * 0.09, 2.2));
/** A tap on nothing much: one bright note. */
export const dab = () => tine(KEY + 12 + [0, 2, 4, 7, 9][Math.floor(Math.random() * 5)], 0.085, 0, 1.2);
// ---- the tune ----------------------------------------------------------------------------------------------------------------------------------------
/** “Au clair de la lune”: [semitones from C, beats], and the chord under each half bar. */
const A = [[0, 1], [0, 1], [0, 1], [2, 1], [4, 2], [2, 2], [0, 1], [4, 1], [2, 1], [2, 1], [0, 4]];
const B = [[2, 1], [2, 1], [2, 1], [2, 1], [-3, 2], [-3, 2], [2, 1], [0, 1], [-1, 1], [-3, 1], [-5, 4]];
const MEL = [...A, ...A, ...B, ...A]; const TIMES = []; let LONG = 0; for (const [, d] of MEL) { TIMES.push(LONG); LONG += d; }
const PA = ['C', 'C', 'C', 'G', 'C', 'G', 'C', 'C']; const PROG = [...PA, ...PA, 'G', 'G', 'Am', 'Am', 'G', 'G', 'G', 'G', ...PA];
const CH = { C: [0, 4, 7], G: [-5, -1, 2], Am: [-3, 0, 4] }; const ROOT = { C: -24, G: -29, Am: -27 };
let parts = 0; let start = 0; let note = 0; let half = 0; let eighth = 0; const BEAT = 0.58;
/** 0: nothing. 1: the tune alone, then one more voice for each cat in the sun: a low string, soft chords, a harp, the tune again up high, a bell. */
export function song(k) { if (k && !parts) { start = 0; } parts = k; }
let birdAt = 0;
/** Called every frame: writes what is to be heard in the next moment. */
export function tick(vol = 0.40) {
  if (!ready()) return; const now = ctx.currentTime; const ahead = now + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.6);
  // birds, outside, now and then
  if (now > birdAt - 0.6) { birdAt = Math.max(birdAt, now) + 4 + Math.random() * 7; const f = 2600 + Math.random() * 900; const n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) ring(f * (1 + i * 0.04), 0.07, 0.012, birdAt - now + i * 0.11, { to: f * 1.35, attack: 0.006 }); }
  tune.gain.setTargetAtTime(parts ? vol : 0.0001, now, parts ? 0.4 : 0.9); if (!parts) return;
  if (!start) { start = now + 0.2; note = 0; half = 0; eighth = 0; } const atB = (i) => Math.floor(i / MEL.length) * LONG + TIMES[i % MEL.length]; const lag = now - (start + atB(note) * BEAT); if (lag > 0.4) start += lag + 0.1;
  const t0 = (b) => start + b * BEAT; const at = (b) => Math.max(0, t0(b) - now);
  while (t0(atB(note)) <= ahead) { const [n, d] = MEL[note % MEL.length]; const w = at(atB(note)); tine(KEY + n, 0.25, w, Math.max(1.3, d * BEAT * 2.2), tune); if (parts > 4) tine(KEY + 12 + n, 0.05, w + 0.01, 1.2, tune); note++; }
  while (t0(half * 2) <= ahead) { const c = PROG[half % PROG.length]; const w = at(half * 2); if (parts > 1 && (half % 2 === 0 || c !== PROG[(half + PROG.length - 1) % PROG.length])) pluck(KEY + ROOT[c], 0.09, w, 2.6, tune); if (parts > 2) for (const n of CH[c]) ring(N(KEY + n - 12), BEAT * 2.3, 0.018, w, { attack: 0.15, into: tune }); if (parts > 5 && half % 4 === 0) tine(KEY + 24 + CH[c][2], 0.03, w + BEAT, 1.8, tune); half++; }
  while (t0(eighth * 0.5) <= ahead) { if (parts > 3) { const c = PROG[Math.floor(eighth / 4) % PROG.length]; pluck(KEY - 12 + CH[c][[0, 1, 2, 1][eighth % 4]], 0.03, at(eighth * 0.5), 0.9, tune); } eighth++; }
}
