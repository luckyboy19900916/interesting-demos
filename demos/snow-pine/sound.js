// Everything heard here is made on the spot: wind over the snow, a small bird, snow sliding off branches, a rabbit's hops, berries and a star, and a tune on a music box. The tune is “Silent Night” (Franz Gruber, 1818), long in the public domain.
const LOUD = 1.5;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let gust = null; let muted = false;
const N = (n) => 440 * 2 ** ((n - 69) / 12); const KEY = 72;
function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(2.8, (t) => Math.pow(1 - t, 2.6)); wet = ctx.createGain(); wet.gain.value = 0.38; wet.connect(room).connect(out); hiss = noise(2); tune = ctx.createGain(); tune.gain.value = 0.0001; tune.connect(out); tune.connect(wet);
  // wind over the snow, rising and falling
  const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 600; f.Q.value = 0.7; gust = ctx.createGain(); gust.gain.value = 0.016; s.connect(f).connect(gust).connect(out); s.start();
  for (const [w, k, to] of [[0.07, 260, f.frequency], [0.05, 0.007, gust.gain]]) { const o = ctx.createOscillator(); o.frequency.value = w; const by = ctx.createGain(); by.gain.value = k; o.connect(by).connect(to); o.start(); }
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.005, into = out } = {}) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(into); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8, attack = 0.03, to = 0) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.1); }
/** A music-box tooth: a clear note with a little metal in it. */
const tine = (n, vol, when = 0, dur = 1.6, into = out) => { const f = N(n); ring(f, dur, vol, when, { into, attack: 0.003 }); ring(f * 3.01, dur * 0.4, vol * 0.22, when, { into, attack: 0.003 }); ring(f * 6.27, 0.12, vol * 0.16, when, { into, attack: 0.002 }); };
export const pop = () => ring(420, 0.18, 0.30, 0, { to: 900 });
/** The bird: three quick notes, sliding up. */
export const tweet = () => { for (let i = 0; i < 3; i++) { const f = 2800 + Math.random() * 500; ring(f, 0.07, 0.1, i * 0.1, { to: f * 1.4, attack: 0.006 }); } };
export const flap = () => { for (let i = 0; i < 3; i++) puff(900, 0.09, 0.5, i * 0.11, 1, 0.01, 600); };
/** Snow sliding off the branches, and the tree's creak. */
export const shake = (k = 1) => { puff(1400, 1.0, 0.24 * k, 0, 0.5, 0.05, 500); puff(500, 0.8, 0.16 * k, 0.15, 0.6, 0.1, 250); ring(130, 0.4, 0.10 * k, 0, { type: 'triangle', to: 105 }); };
export const berry = (i = 0) => { ring(500 + i * 40, 0.1, 0.2, 0, { to: 900 + i * 60, attack: 0.004 }); tine(KEY + 12 + [0, 4, 7, 9, 12, 16][i % 6], 0.06, 0.05, 1.4); };
export const hop = () => { puff(700, 0.12, 0.7, 0, 0.8, 0.01, 350); ring(160, 0.1, 0.3, 0, { to: 90 }); };
export const star = () => { [0, 4, 7, 11, 12, 16, 19, 24].forEach((n, i) => tine(KEY + 12 + n, 0.038, i * 0.07, 1.8)); };
export const tink = () => tine(KEY + 24 + [0, 2, 4, 7, 9][Math.floor(Math.random() * 5)], 0.07, 0, 1.2);
export function wind(k) { if (gust) gust.gain.setTargetAtTime(0.03 * k + 0.004, ctx.currentTime, 1.0); }
// ---- the tune -------------------------------------------------------------------------------------------------------------------------------------
/** “Silent Night”: [semitones from C, eighths], and under it a chord for every bar of six eighths, C (0), F (5) or G (7). */
const P1 = [[7, 3], [9, 1], [7, 2], [4, 6]]; const P5 = [[9, 4], [9, 2], [12, 3], [11, 1], [9, 2]];
const MEL = [...P1, ...P1, [14, 4], [14, 2], [11, 6], [12, 4], [12, 2], [7, 6], ...P5, ...P1, ...P5, ...P1, [14, 4], [14, 2], [17, 3], [14, 1], [11, 2], [12, 6], [16, 6], [12, 3], [7, 1], [4, 2], [7, 3], [5, 1], [2, 2], [0, 12]];
const BARS = [0, 0, 0, 0, 7, 7, 0, 0, 5, 5, 0, 0, 5, 5, 0, 0, 7, 7, 0, 0, 0, 7, 0, 0]; const LOW = { 0: 0, 5: 5, 7: -5 };
const TIMES = []; let LONG = 0; for (const [, d] of MEL) { TIMES.push(LONG); LONG += d; } LONG += 6;
let parts = 0; let start = 0; let note = 0; let bar = 0; const EIGHTH = 0.25;
/** 0: nothing. 1: the tune. 2: and a low note under it. 3: and the chord rippling, as the tree turns. */
export function song(k) { if (k && !parts) { start = 0; note = 0; bar = 0; } parts = k; }
/** Called every frame: writes what is to be heard in the next moment. */
export function tick(vol = 0.45) {
  if (!ready()) return; const now = ctx.currentTime; const ahead = now + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.6);
  tune.gain.setTargetAtTime(parts ? vol : 0.0001, now, parts ? 0.4 : 0.8); if (!parts) return;
  if (!start) { start = now + 0.2; note = 0; bar = 0; } const atE = (i) => Math.floor(i / MEL.length) * LONG + TIMES[i % MEL.length]; const lag = now - (start + atE(note) * EIGHTH); if (lag > 0.4) start += lag + 0.1;
  const t0 = (e) => start + e * EIGHTH; const at = (e) => Math.max(0, t0(e) - now);
  while (t0(atE(note)) <= ahead) { const [n, d] = MEL[note % MEL.length]; tine(KEY + n, 0.2, at(atE(note)), Math.max(1.2, d * EIGHTH * 2.4), tune); note++; }
  const atBar = (i) => Math.floor(i / BARS.length) * LONG + (i % BARS.length) * 6;
  while (t0(atBar(bar)) <= ahead) { const r = BARS[bar % BARS.length]; const e = atBar(bar); if (parts > 1) tine(KEY - 24 + LOW[r], 0.12, at(e), 2.2, tune); if (parts > 2) [7, 12, 16].forEach((n, i) => tine(KEY - 12 + LOW[r] + n, 0.04, at(e + 2 + i), 1.0, tune)); bar++; }
}
