// Everything heard here is made on the spot: a quiet wind over the snow, arms and legs sweeping the snow, two kinds of giggle, steps that crunch, the lamp flaring, the wings shining and a snowman's twig hands. The tune is “Jingle Bells” (James Lord Pierpont, 1857), long in the public domain, played slowly on something like a music box.
const LOUD = 1.4;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let muted = false;
const N = (n) => 440 * 2 ** ((n - 69) / 12); const KEY = 72;
function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(2.6, (t) => Math.pow(1 - t, 3)); wet = ctx.createGain(); wet.gain.value = 0.32; wet.connect(room).connect(out); hiss = noise(2); tune = ctx.createGain(); tune.gain.value = 0.0001; tune.connect(out); tune.connect(wet);
  // a soft wind, slowly rising and falling
  const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.5; const g = ctx.createGain(); g.gain.value = 0.012; s.connect(f).connect(g).connect(out); s.start();
  for (const [w, k, to] of [[0.06, 160, f.frequency], [0.09, 0.007, g.gain]]) { const o = ctx.createOscillator(); o.frequency.value = w; const by = ctx.createGain(); by.gain.value = k; o.connect(by).connect(to); o.start(); }
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.004, into = out, low = 0 } = {}) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); if (low) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = low; o.connect(b).connect(g); } else o.connect(g); g.connect(into); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8, attack = 0.03, to = 0) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.1); }
/** A music-box tine: a clear note with a faint, quickly fading overtone. */
const tine = (n, vol, when = 0, dur = 1.6, into = out) => { const f = N(n); ring(f, dur, vol, when, { into }); ring(f * 3, dur * 0.25, vol * 0.10, when, { into }); ring(f * 5.4, dur * 0.12, vol * 0.04, when, { into }); };
export const pop = () => ring(560, 0.15, 0.26, 0, { to: 1000 });
/** Arms and legs sweeping the snow: a soft “shh”, lower for the second friend. */
export const swish = (who, n) => { const f = who ? 1500 : 1900; puff(f, 0.48, 0.30, 0, 0.9, 0.12, f * 0.62); puff(f * 0.7, 0.45, 0.20, 0.48, 0.9, 0.12, f * 1.1); };
/** A giggle: little rising chirps. */
export const giggle = (who, when = 0) => { const f = who ? 620 : 780; for (let i = 0; i < 3; i++) ring(f * (1 + i * 0.08), 0.09, 0.09, when + i * 0.11, { to: f * 1.35, type: 'triangle', low: 2400 }); };
/** One step in deep snow. */
export const crunch = (who = 0) => { puff(1500 + Math.random() * 900, 0.09, 0.42, 0, 1.4, 0.006); puff(600, 0.08, 0.26, 0.02, 1.0, 0.004); };
/** The lamp flaring up: a low hum and bright bells falling like snow. */
export const bright = () => { ring(110, 1.4, 0.06, 0, { type: 'triangle', attack: 0.2, low: 500 }); [12, 16, 19, 24, 28, 31].forEach((n, i) => tine(KEY + n, 0.05, 0.1 + i * 0.09, 1.8)); };
/** The wings shining: a rising sweep of tines. */
export const wings = () => [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => tine(KEY + n, 0.06, i * 0.12, 2.4));
/** Twig hands knocking. */
export const twig = () => { for (let i = 0; i < 3; i++) ring(900 + i * 140, 0.05, 0.12, i * 0.12, { type: 'square', low: 1800 }); };
// ---- the tune ----------------------------------------------------------------------------------------------------------------------------------------
/** The chorus of “Jingle Bells”: [semitones from the key note, beats], with a chord for every bar. */
const MEL = [[4, 1], [4, 1], [4, 2], [4, 1], [4, 1], [4, 2], [4, 1], [7, 1], [0, 1.5], [2, 0.5], [4, 4], [5, 1], [5, 1], [5, 1.5], [5, 0.5], [5, 1], [4, 1], [4, 1], [4, 0.5], [4, 0.5], [4, 1], [2, 1], [2, 1], [4, 1], [2, 2], [7, 2],
  [4, 1], [4, 1], [4, 2], [4, 1], [4, 1], [4, 2], [4, 1], [7, 1], [0, 1.5], [2, 0.5], [4, 4], [5, 1], [5, 1], [5, 1.5], [5, 0.5], [5, 1], [4, 1], [4, 1], [4, 0.5], [4, 0.5], [7, 1], [7, 1], [5, 1], [2, 1], [0, 4]];
const TIMES = []; let LONG = 0; for (const [, d] of MEL) { TIMES.push(LONG); LONG += d; }
const BARS = ['C', 'C', 'C', 'C', 'F', 'C', 'G', 'G', 'C', 'C', 'C', 'C', 'F', 'C', 'G', 'C'];
const CH = { C: [0, 4, 7], F: [0, 5, 9], G: [-1, 2, 7] }; const ROOT = { C: -24, F: -19, G: -17 };
let parts = 0; let start = 0; let note = 0; let bar = 0; let beat = 0.5;
/** 0: nothing. 1: the tune, quietly. 2: and a low voice. 3: and a sprinkle of chords. 4: slower and softer, for good night. */
export function song(k) { if (k && !parts) start = 0; parts = k; beat = k === 4 ? 0.68 : 0.5; }
/** Called every frame: writes what is to be heard in the next moment. */
export function tick() {
  if (!ready()) return; const now = ctx.currentTime; const ahead = now + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.6);
  tune.gain.setTargetAtTime(parts ? (parts === 4 ? 0.30 : 0.42) : 0.0001, now, parts ? 0.5 : 1.0); if (!parts) return;
  if (!start) { start = now + 0.2; note = 0; bar = 0; } const atB = (i) => Math.floor(i / MEL.length) * LONG + TIMES[i % MEL.length]; const lag = now - (start + atB(note) * beat); if (lag > 0.4) start += lag + 0.1;
  const t0 = (b) => start + b * beat; const at = (b) => Math.max(0, t0(b) - now);
  while (t0(atB(note)) <= ahead) { const [n, d] = MEL[note % MEL.length]; tine(KEY + n, parts === 1 ? 0.22 : 0.30, at(atB(note)), Math.max(1.0, d * beat * 2.2), tune); note++; }
  while (t0(bar * 4) <= ahead) { const c = BARS[bar % BARS.length]; const w = at(bar * 4); if (parts > 1) { tine(KEY + ROOT[c], 0.20, w, beat * 6, tune); tine(KEY + ROOT[c] + 7, 0.12, w + beat * 2, beat * 4, tune); } if (parts > 2) CH[c].forEach((n, i) => tine(KEY + n + 12, 0.05, w + beat * (1 + i * 0.5), beat * 3, tune)); bar++; }
}
