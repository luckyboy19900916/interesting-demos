// Everything heard here is made on the spot: water, a jump, a duck, a frog, a small bird, a large happy animal, and a tune to run to. The tune is “Row, Row, Row Your Boat” (long in the public domain); every friend who climbs on sings one more part of it, and at the sea they sing it as a round.
const LOUD = 1.5;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let muted = false;
const N = (n) => 440 * 2 ** ((n - 69) / 12); const KEY = 72;
/** The tune, in 6/8: [semitones above the key, eighths]. Eight bars of six. */
const MEL = [[0, 3], [0, 3], [0, 2], [2, 1], [4, 3], [4, 2], [2, 1], [4, 2], [5, 1], [7, 6], [12, 1], [12, 1], [12, 1], [7, 1], [7, 1], [7, 1], [4, 1], [4, 1], [4, 1], [0, 1], [0, 1], [0, 1], [7, 2], [5, 1], [4, 2], [2, 1], [0, 6]];
const C = [0, 4, 7]; const G = [-5, -1, 2]; const BARS = [C, C, C, C, C, C, G, C]; const LONG = 48;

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
/** A foot going in: very small, and every one a little different. */
export const plop = (k = 1) => { const f = 300 + Math.random() * 160; ring(f, 0.10, 0.15 * k, 0, { to: f * 1.9, attack: 0.004 }); puff(1400 + Math.random() * 600, 0.12, 0.15 * k, 0, 0.9, 0.004); };
export const splash = (k = 1) => { puff(900, 0.9, 0.55 * k, 0, 0.5, 0.01, 300); puff(2600, 0.6, 0.30 * k, 0.02, 0.6, 0.01); ring(180, 0.35, 0.30 * k, 0, { to: 70 }); for (let i = 0; i < 6; i++) { const f = 500 + Math.random() * 700; ring(f, 0.08, 0.06 * k, 0.12 + i * 0.07 + Math.random() * 0.05, { to: f * 1.8, attack: 0.003 }); } };
export const whoosh = () => { puff(700, 0.5, 0.20, 0, 0.6, 0.2, 1800); ring(260, 0.45, 0.10, 0, { to: 620, type: 'triangle', attack: 0.08 }); };
export const quack = (k = 1) => { for (let i = 0; i < 2; i++) { ring(620 * k, 0.12, 0.24, i * 0.17, { to: 420 * k, type: 'sawtooth', attack: 0.01, low: 1800 }); puff(900, 0.10, 0.18, i * 0.17, 2, 0.01); } };
export const croak = () => { for (let i = 0; i < 2; i++) ring(150, 0.16, 0.22, i * 0.2, { to: 110, type: 'square', attack: 0.01, low: 700, wob: 38, deep: 0.25 }); };
export const chirp = () => { for (let i = 0; i < 3; i++) ring(2300 + i * 180, 0.12, 0.10, i * 0.14, { to: 3100, attack: 0.02 }); };
/** The hippo: a deep, glad “mm-hm!”, or a yawn. */
export const grunt = (k = 0) => { ring(150 + k * 30, 0.16, 0.24, 0, { to: 190 + k * 50, type: 'sawtooth', attack: 0.02, low: 700 }); ring(200 + k * 40, 0.24, 0.24, 0.17, { to: 260 + k * 70, type: 'sawtooth', attack: 0.02, low: 800 }); };
export const yawn = () => { ring(120, 1.2, 0.16, 0, { to: 210, type: 'sawtooth', attack: 0.3, low: 600 }); ring(210, 1.0, 0.15, 0.9, { to: 95, type: 'sawtooth', attack: 0.1, low: 500 }); puff(500, 1.6, 0.10, 0.2, 0.6, 0.6, 300); };
export const chime = () => [0, 4, 7, 12, 16].forEach((n, i) => tine(KEY + 12 + n, 0.05, i * 0.08, 2.0));
export const twinkle = () => [24, 31, 28, 36].forEach((n, i) => tine(KEY + n, 0.06, i * 0.13, 1.6));
export const count = (n) => { const k = KEY + [0, 0, 4, 7][n]; tine(k, 0.20); tine(k + 12, 0.08, 0.02); };
// ---- the tune -------------------------------------------------------------------------------------------------------------------------------------
const TIMES = []; { let t = 0; for (const [, d] of MEL) { TIMES.push(t); t += d; } }
let parts = 0; let start = 0; let note = 0; let bar = 0; let echo = 0;
/** 0: nothing. 1: the tune. 2: and a bass. 3: and its chords. 4: and a second voice, two bars behind: a round. */
export function song(k) { if (k && !parts) { start = 0; note = 0; bar = 0; echo = 0; } parts = k; }
/** Called every frame: writes what is to be heard in the next moment. */
export function tick(vol = 0.32) {
  if (!ready()) return; tune.gain.setTargetAtTime(parts ? vol : 0.0001, ctx.currentTime, parts ? 0.4 : 0.6); if (!parts) return; const E8 = 0.19; const now = ctx.currentTime; const ahead = now + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.6);
  if (!start) { start = now + 0.2; note = 0; bar = 0; echo = 0; } const at8 = (i) => Math.floor(i / MEL.length) * LONG + TIMES[i % MEL.length]; const lag = now - (start + Math.min(at8(note), bar * 3) * E8); if (lag > 0.3) start += lag + 0.1; // a page put away and taken out again picks up where it was
  const t0 = (b) => start + b * E8; const at = (b) => Math.max(0, t0(b) - now);
  while (t0(at8(note)) <= ahead) { const [n, d] = MEL[note % MEL.length]; tine(KEY + n, 0.24, at(at8(note)), Math.max(0.7, d * E8 * 2.4), tune); note++; }
  while (t0(at8(echo) + 12) <= ahead) { if (parts > 3) { const [n, d] = MEL[echo % MEL.length]; tine(KEY + 12 + n, 0.08, at(at8(echo) + 12), Math.max(0.5, d * E8 * 2), tune); } echo++; }
  while (t0(bar * 3) <= ahead) { const ch = BARS[Math.floor(bar / 2) % 8]; const b = bar * 3; if (parts > 1) tine(KEY - 24 + ch[0] + (ch[0] < -4 ? 12 : 0), 0.15, at(b), 1.0, tune); if (parts > 2) for (const j of [1, 2]) { tine(KEY - 12 + ch[1], 0.05, at(b + j), 0.5, tune); tine(KEY - 12 + ch[2], 0.05, at(b + j), 0.5, tune); } bar++; }
}
