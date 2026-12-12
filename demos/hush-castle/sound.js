// Everything heard here is made on the spot: a drum, a horn and a pair of cymbals that are far too loud, snoring, and a music box. It knows one tune, Brahms's lullaby (long in the public domain), and every tower that is put up sings one more part of it.
const LOUD = 1.5;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let muted = false;
const N = (n) => 440 * 2 ** ((n - 69) / 12); const KEY = 72;
/** The tune, in 3/4: [semitones above the key, beats]. Sixteen bars, the first two notes lent from the last bar. */
const MEL = [[4, .5], [4, .5], [7, 2], [4, .5], [4, .5], [7, 2], [4, .5], [7, .5], [12, 1], [11, 1.5], [9, .5], [9, 1], [7, 1], [2, .5], [4, .5], [5, 1], [2, 1], [2, .5], [4, .5], [5, 2], [2, .5], [5, .5], [11, .5], [9, .5], [7, 1], [11, 1], [12, 2], [0, .5], [0, .5], [12, 2], [9, .5], [5, .5], [7, 2], [4, .5], [0, .5], [5, 1], [7, 1], [9, 1], [7, 2], [0, .5], [0, .5], [12, 2], [9, .5], [5, .5], [7, 2], [4, .5], [0, .5], [5, 1], [4, 1], [2, 1], [0, 2]];
/** What is under each bar: its lowest note, and the two that answer it. */
const C = [0, 4, 7]; const G = [-5, -1, 2]; const F = [-7, -3, 0]; const BARS = [C, C, G, G, G, G, G, C, F, C, G, C, F, C, G, C];

function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(2.8, (t) => Math.pow(1 - t, 2.6)); wet = ctx.createGain(); wet.gain.value = 0.40; wet.connect(room).connect(out); hiss = noise(2); tune = ctx.createGain(); tune.gain.value = 0.0001; tune.connect(out); tune.connect(wet);
  const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 0.5; const g = ctx.createGain(); g.gain.value = 0.014; s.connect(f).connect(g).connect(out); s.start(); for (const [w, k, to] of [[0.08, 140, f.frequency], [0.05, 0.006, g.gain]]) { const o = ctx.createOscillator(); o.frequency.value = w; const by = ctx.createGain(); by.gain.value = k; o.connect(by).connect(to); o.start(); }
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.005, into = out, wob = 0, deep = 0, low = 0 } = {}) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); if (wob) { const l = ctx.createOscillator(); l.frequency.value = wob; const k = ctx.createGain(); k.gain.value = f * deep; l.connect(k).connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); } const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); if (low) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = low; b.Q.value = 2; o.connect(b).connect(g); } else o.connect(g); g.connect(into); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8, attack = 0.03, to = 0) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.1); }
const tine = (n, vol, when = 0, dur = 1.5, into = out) => { const f = N(n); ring(f, dur, vol, when, { into, attack: 0.003 }); ring(f * 3.01, dur * 0.4, vol * 0.22, when, { into, attack: 0.003 }); ring(f * 6.27, 0.12, vol * 0.18, when, { into, attack: 0.002 }); };
export const pop = () => ring(420, 0.18, 0.40, 0, { to: 900 });
export const hop = () => ring(300 + Math.random() * 60, 0.15, 0.40, 0, { to: 600, type: 'triangle' });
/** Whoever is making a noise: `k` is how much of it is left in them. */
export const drum = (k = 1, hard = 1) => { ring(118, 0.42, 0.33 * k * hard, 0, { to: 58 }); puff(260, 0.16, 0.36 * k * hard, 0, 0.8, 0.004); ring(236, 0.12, 0.12 * k, 0, { to: 150, type: 'triangle', attack: 0.003 }); };
export const horn = (k = 1, n = 0) => { const f = N(55 + [0, 0, 7, 4][n % 4] - (1 - k) * 5); ring(f, 0.36 + (1 - k) * 0.5, 0.36 * k, 0, { type: 'sawtooth', attack: 0.03, low: 900 + 900 * k, wob: 5.5, deep: 0.008 }); ring(f * 2, 0.30, 0.09 * k, 0, { type: 'triangle', attack: 0.03 }); };
export const clash = (k = 1) => { puff(5200, 0.9 * k + 0.2, 0.28 * k, 0, 0.5, 0.004); puff(8200, 0.5, 0.18 * k, 0, 0.7, 0.004); ring(3100, 0.6, 0.03 * k, 0, { type: 'square', attack: 0.002, low: 6000 }); };
export const yawn = (k = 1) => { ring(260 * k, 1.1, 0.16, 0, { to: 420 * k, type: 'triangle', attack: 0.25 }); ring(420 * k, 0.9, 0.14, 0.7, { to: 210 * k, type: 'triangle', attack: 0.1 }); puff(700, 1.4, 0.12, 0.1, 0.7, 0.5, 400); };
export const snore = (k = 1) => { puff(260, 1.2, 0.26 * k, 0, 1.2, 0.5, 420); ring(82, 1.0, 0.11 * k, 0, { to: 96, type: 'sawtooth', attack: 0.4, low: 300 }); puff(1600, 0.9, 0.05 * k, 1.3, 0.6, 0.2, 900); };
/** The boy in his sleep: “mm…” */
export const stir = () => { ring(470, 0.5, 0.15, 0, { to: 400, type: 'triangle', attack: 0.06 }); ring(430, 0.7, 0.12, 0.42, { to: 350, type: 'triangle', attack: 0.06 }); };
export const grow = () => { puff(900, 0.8, 0.09, 0, 0.5, 0.3, 2600); [0, 7, 12, 16, 19].forEach((n, i) => tine(KEY + 12 + n, 0.042, 0.25 + i * 0.07)); };
export const chime = (n = 0) => { tine(KEY + [12, 16, 19, 24][n % 4], 0.14); tine(KEY + [12, 16, 19, 24][n % 4] + 12, 0.05, 0.02); };
export const tuck = () => { puff(500, 0.7, 0.32, 0, 0.5, 0.25, 220); tine(KEY + 19, 0.08, 0.3); tine(KEY + 24, 0.06, 0.42); };
export const click = () => { puff(2400, 0.04, 1.0, 0, 2, 0.002); ring(900, 0.06, 0.4, 0, { type: 'triangle', attack: 0.002 }); };
export const shoot = () => { puff(3200, 1.3, 0.14, 0, 0.8, 0.5, 9000); [24, 28, 31, 36].forEach((n, i) => tine(KEY + n, 0.06, 0.5 + i * 0.1)); };
export const bells = () => [0, 4, 7, 12].forEach((n, i) => tine(KEY + 12 + n, 0.10, 0.2 + i * 0.09));
export const count = (n) => { const k = KEY + [0, 0, 4, 7][n]; tine(k, 0.20); tine(k + 12, 0.08, 0.02); };
// ---- the tune -------------------------------------------------------------------------------------------------------------------------------------
const TIMES = []; { let t = 0; for (const [, d] of MEL) { TIMES.push(t); t += d; } } const LONG = 48;
let parts = 0; let start = 0; let note = 0; let bar = 0;
/** 0: nothing. 1: the tune. 2: and a bass. 3: and its chords. 4: all of them, the tune sung again an octave up. */
export function song(k) { if (k && !parts) { start = 0; note = 0; bar = 0; } parts = k; }
/** Called every frame: writes what is to be heard in the next moment. */
export function tick(vol = 0.34) {
  if (!ready()) return; tune.gain.setTargetAtTime(parts ? vol : 0.0001, ctx.currentTime, parts ? 0.5 : 0.25); if (!parts) return; const BEAT = 0.50; const now = ctx.currentTime; const ahead = now + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.6); if (!start) { start = now + 0.2; note = 0; bar = 0; } const next = Math.min(Math.floor(note / MEL.length) * LONG + TIMES[note % MEL.length], bar * 3 + 1); const lag = now - (start + next * BEAT); if (lag > 0.3) start += lag + 0.1; // a page put away and taken out again picks up where it was
  const t0 = (b) => start + b * BEAT; const at = (b) => Math.max(0, t0(b) - now);
  while (true) { const cyc = Math.floor(note / MEL.length); const i = note % MEL.length; const b = cyc * LONG + TIMES[i]; if (t0(b) > ahead) break; const [n, d] = MEL[i]; tine(KEY + n, 0.24, at(b), Math.max(1.0, d * BEAT * 2), tune); if (parts > 3) tine(KEY + n + 12, 0.07, at(b) + 0.01, 1.0, tune); note++; }
  while (true) { const b = bar * 3 + 1; if (t0(b) > ahead) break; const ch = BARS[bar % 16]; if (parts > 1) tine(KEY - 24 + ch[0] + (ch[0] < -4 ? 12 : 0), 0.15, at(b), 1.8, tune); if (parts > 2) for (const j of [1, 2]) { tine(KEY - 12 + ch[1], 0.06, at(b + j), 0.8, tune); tine(KEY - 12 + ch[2], 0.06, at(b + j), 0.8, tune); } bar++; }
}
