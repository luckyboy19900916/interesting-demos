// Everything heard here is made on the spot: wind in the grass, birds, the hum of an old machine, feet in the grass, water from a can, and little square-wave sounds from the screen, as old computers made. The tune is the “Ode to Joy” from Beethoven's Ninth Symphony (1824), long in the public domain, played as an old computer would.
const LOUD = 1.5;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let buzz = null; let muted = false;
const N = (n) => 440 * 2 ** ((n - 69) / 12); const KEY = 72;
function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(1.6, (t) => Math.pow(1 - t, 3)); wet = ctx.createGain(); wet.gain.value = 0.22; wet.connect(room).connect(out); hiss = noise(2); tune = ctx.createGain(); tune.gain.value = 0.0001; tune.connect(out); tune.connect(wet);
  // wind in the grass
  { const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.6; const g = ctx.createGain(); g.gain.value = 0.012; s.connect(f).connect(g).connect(out); s.start(); for (const [w, k, to] of [[0.09, 300, f.frequency], [0.06, 0.006, g.gain]]) { const o = ctx.createOscillator(); o.frequency.value = w; const by = ctx.createGain(); by.gain.value = k; o.connect(by).connect(to); o.start(); } }
  // the machine's hum, silent until it is switched on
  { const o = ctx.createOscillator(); o.frequency.value = 120; const o2 = ctx.createOscillator(); o2.frequency.value = 240; buzz = ctx.createGain(); buzz.gain.value = 0.0001; const k = ctx.createGain(); k.gain.value = 0.35; o.connect(buzz); o2.connect(k).connect(buzz); buzz.connect(out); o.start(); o2.start(); }
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.005, into = out, wob = 0, deep = 0, low = 0 } = {}) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); if (wob) { const l = ctx.createOscillator(); l.frequency.value = wob; const k = ctx.createGain(); k.gain.value = f * deep; l.connect(k).connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); } const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); if (low) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = low; b.Q.value = 2; o.connect(b).connect(g); } else o.connect(g); g.connect(into); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8, attack = 0.03, to = 0) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.1); }
/** A square wave, softened: the sound an old computer makes. */
const chip = (n, vol, when = 0, dur = 0.2, into = out) => ring(N(n), dur, vol, when, { type: 'square', low: 2400, attack: 0.004, into });
const bell = (n, vol, when = 0, dur = 1.4) => { const f = N(n); ring(f, dur, vol, when, { attack: 0.003 }); ring(f * 3.01, dur * 0.35, vol * 0.2, when, { attack: 0.002 }); };
export const pop = () => ring(420, 0.18, 0.30, 0, { to: 900 });
export const beep = () => { chip(KEY + 12, 0.085, 0, 0.09); chip(KEY + 19, 0.085, 0.1, 0.12); };
/** The screen coming on: a soft thump, a whine, and a little chord. */
export const boot = () => { ring(70, 0.3, 0.30, 0, { to: 45 }); ring(9000, 0.6, 0.006, 0.05, { to: 11000 }); [0, 4, 7, 12].forEach((n, i) => chip(KEY + n, 0.06, 0.35 + i * 0.09, 0.16)); };
export const step = () => puff(1300 + Math.random() * 500, 0.07, 0.2, 0, 1.2, 0.01);
export const pour = (D = 1.5) => { puff(2600, D + 0.3, 0.08, 0.25, 0.7, 0.2); for (let i = 0; i < D * 9; i++) { const f = 900 + Math.random() * 1400; ring(f, 0.05, 0.08, 0.4 + Math.random() * D, { to: f * 1.5, attack: 0.003 }); } };
/** Something growing, out in the patch: three notes going up, bright. */
export const grow = (k = 0) => [0, 4, 7, 12].forEach((n, i) => bell(KEY + [0, 2, 4][k % 3] + n, 0.05, i * 0.1, 1.2));
/** The sprout on the screen growing: the same, in square dots. */
export const sprout = () => [0, 4, 7, 12, 16].forEach((n, i) => chip(KEY + 12 + n, 0.055, i * 0.07, 0.1));
export const click = () => { ring(1800, 0.03, 0.22, 0, { type: 'square', low: 4000 }); ring(900, 0.04, 0.12, 0.05, { type: 'square', low: 3000 }); };
export const sunrise = () => { for (let i = 0; i < 12; i++) chip(KEY + [0, 2, 4, 7, 9, 12][i % 6] + (i > 5 ? 12 : 0), 0.04, i * 0.1, 0.14); };
export const bloom = () => { [0, 4, 7, 11, 14, 19].forEach((n, i) => bell(KEY + 12 + n, 0.045, i * 0.08, 1.8)); puff(5000, 1.2, 0.03, 0, 0.8, 0.4, 8000); };
export const flutter = () => { for (let i = 0; i < 8; i++) puff(1400, 0.06, 0.2, i * 0.09, 1.4, 0.01); chip(KEY + 24, 0.06, 0.2, 0.08); chip(KEY + 28, 0.06, 0.3, 0.08); };
export const chime = () => [0, 4, 7, 12].forEach((n, i) => bell(KEY + 12 + n, 0.05, i * 0.08, 1.4));
export const giggle = () => { for (let i = 0; i < 3; i++) ring(700 + i * 90, 0.09, 0.11, i * 0.12, { to: 980 + i * 90, type: 'triangle', attack: 0.01 }); };
export const rustle = () => puff(2200, 0.35, 0.2, 0, 0.6, 0.08, 1400);
// ---- the hum, and birds now and then ---------------------------------------------------------------------------------------------------------------------
let humming = 0; let birdAt = 3;
export function hum(k) { humming = k; if (buzz) buzz.gain.setTargetAtTime(k ? 0.008 : 0.0001, ctx.currentTime, 0.3); }
// ---- the tune -------------------------------------------------------------------------------------------------------------------------------------
/** “Ode to Joy”: [semitones from C, beats]; and a chord every two beats, C (0) or G (7). */
const A1 = [[4, 1], [4, 1], [5, 1], [7, 1], [7, 1], [5, 1], [4, 1], [2, 1], [0, 1], [0, 1], [2, 1], [4, 1]]; const A = [...A1, [4, 1.5], [2, 0.5], [2, 2]]; const A2 = [...A1, [2, 1.5], [0, 0.5], [0, 2]];
const B = [[2, 1], [2, 1], [4, 1], [0, 1], [2, 1], [4, 0.5], [5, 0.5], [4, 1], [0, 1], [2, 1], [4, 0.5], [5, 0.5], [4, 1], [2, 1], [0, 1], [2, 1], [-5, 2]];
const MEL = [...A, ...A2, ...B, ...A2]; const CA = [0, 0, 7, 7, 0, 0, 7, 7]; const CA2 = [0, 0, 7, 7, 0, 0, 7, 0]; const CB = [7, 0, 7, 0, 7, 0, 0, 7]; const CH = [...CA, ...CA2, ...CB, ...CA2]; const LOW = { 0: 0, 7: -5 };
const TIMES = []; let LONG = 0; for (const [, d] of MEL) { TIMES.push(LONG); LONG += d; } LONG += 4;
let parts = 0; let start = 0; let note = 0; let half = 0; const BEAT = 0.5;
/** 0: nothing. 1: the tune. 2: and a low note under it. 3: and the chord bubbling. */
export function song(k) { if (k && !parts) { start = 0; note = 0; half = 0; } parts = k; }
/** Called every frame: writes what is to be heard in the next moment. */
export function tick(vol = 0.50) {
  if (!ready()) return; const now = ctx.currentTime; const ahead = now + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.6);
  if (now > birdAt - 0.6) { birdAt = Math.max(birdAt, now) + 3 + Math.random() * 5; const f = 2600 + Math.random() * 1200; const t = birdAt - now; for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) ring(f * (1 + i * 0.06), 0.08, 0.025, t + i * 0.11, { to: f * 1.35, attack: 0.01 }); }
  tune.gain.setTargetAtTime(parts ? vol : 0.0001, now, parts ? 0.4 : 0.8); if (!parts) return;
  if (!start) { start = now + 0.2; note = 0; half = 0; } const atB = (i) => Math.floor(i / MEL.length) * LONG + TIMES[i % MEL.length]; const lag = now - (start + atB(note) * BEAT); if (lag > 0.4) start += lag + 0.1;
  const t0 = (b) => start + b * BEAT; const at = (b) => Math.max(0, t0(b) - now); const HALF = CH.length;
  while (t0(atB(note)) <= ahead) { const [n, d] = MEL[note % MEL.length]; chip(KEY + n, 0.29, at(atB(note)), Math.max(0.25, d * BEAT * 0.85), tune); note++; }
  const atH = (i) => Math.floor(i / HALF) * LONG + (i % HALF) * 2;
  while (t0(atH(half)) <= ahead) { const r = CH[half % HALF]; const b = atH(half); if (parts > 1) { ring(N(KEY - 24 + LOW[r]), 0.5, 0.30, at(b), { type: 'triangle', attack: 0.01, into: tune }); ring(N(KEY - 24 + LOW[r] + 7), 0.35, 0.19, at(b + 1), { type: 'triangle', attack: 0.01, into: tune }); }
    if (parts > 2) [0, 4, 7, 12].forEach((n, i) => chip(KEY - 12 + LOW[r] + n, 0.06, at(b + i * 0.5), 0.16, tune)); half++; }
  void humming;
}
