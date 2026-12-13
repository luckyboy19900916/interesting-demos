// Everything heard here is made on the spot: wind over the snow, the lantern catching, a snowflake and a sneeze, the last bus (its engine, tyres in the snow, brakes, doors and a little toot), footsteps that crunch, and a slow tune played softly on something like an old game machine. The tune is the Largo theme from Dvořák's “New World” Symphony (1893), sung in Chinese as 《念故乡》, long in the public domain.
const LOUD = 1.5;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let muted = false; let motor = null;
const N = (n) => 440 * 2 ** ((n - 69) / 12); const KEY = 65;
function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(2.4, (t) => Math.pow(1 - t, 2.8)); wet = ctx.createGain(); wet.gain.value = 0.35; wet.connect(room).connect(out); hiss = noise(2); tune = ctx.createGain(); tune.gain.value = 0.0001; tune.connect(out); tune.connect(wet);
  // wind over the snow, slowly rising and falling
  const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 480; f.Q.value = 0.5; const g = ctx.createGain(); g.gain.value = 0.014; s.connect(f).connect(g).connect(out); s.start();
  for (const [w, k, to] of [[0.05, 180, f.frequency], [0.08, 0.008, g.gain]]) { const o = ctx.createOscillator(); o.frequency.value = w; const by = ctx.createGain(); by.gain.value = k; o.connect(by).connect(to); o.start(); }
  // the bus engine: always running, silent until the bus comes
  const e = ctx.createOscillator(); e.type = 'sawtooth'; e.frequency.value = 44; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 200; const r = ctx.createBufferSource(); r.buffer = hiss; r.loop = true; const rb = ctx.createBiquadFilter(); rb.type = 'bandpass'; rb.frequency.value = 900; rb.Q.value = 0.7; const tyre = ctx.createGain(); tyre.gain.value = 0;
  const eg = ctx.createGain(); eg.gain.value = 0; e.connect(lp).connect(eg).connect(out); r.connect(rb).connect(tyre).connect(out); e.start(); r.start(); motor = { e, eg, tyre, lp };
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.005, into = out, low = 0 } = {}) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); if (low) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = low; o.connect(b).connect(g); } else o.connect(g); g.connect(into); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8, attack = 0.03, to = 0) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.1); }
/** A soft chip voice: a triangle with a little sine an octave up. */
const chip = (n, vol, when = 0, dur = 1.2, into = out) => { const f = N(n); ring(f, dur, vol, when, { into, attack: 0.03, type: 'triangle', low: 1800 }); ring(f * 2, dur * 0.6, vol * 0.18, when, { into, attack: 0.03 }); };
export const pop = () => ring(520, 0.16, 0.32, 0, { to: 980 });
/** The lantern catching and burning brighter. */
export const glow = () => { puff(900, 0.6, 0.20, 0, 0.6, 0.12, 380); [0, 4, 7, 12].forEach((n, i) => chip(KEY + 12 + n, 0.07, 0.08 + i * 0.08, 1.4)); };
/** A snowflake landing: one tiny bell. */
export const flake = () => { ring(N(KEY + 31), 1.2, 0.06, 0, { attack: 0.002 }); ring(N(KEY + 38), 0.6, 0.03, 0.05, { attack: 0.002 }); };
/** “Ah… choo!” */
export const sneeze = () => { ring(520, 0.32, 0.10, 0, { to: 760, type: 'sawtooth', attack: 0.12, low: 1400 }); puff(4200, 0.22, 0.34, 0.36, 0.6, 0.008, 2200); ring(300, 0.12, 0.10, 0.36, { to: 180, type: 'triangle' }); };
/** Snow sliding off the roof. */
export const slide = () => puff(1300, 0.9, 0.24, 0.1, 0.5, 0.2, 500);
/** One step in deep snow. */
export const crunch = (when = 0, k = 1) => { puff(1500 + Math.random() * 900, 0.10, 0.6 * k, when, 1.4, 0.006); puff(600, 0.08, 0.4 * k, when + 0.02, 1.0, 0.004); };
/** A toot from the bus: two short, round notes. */
export const toot = () => { for (const w of [0, 0.26]) { ring(523, 0.18, 0.07, w, { type: 'square', attack: 0.01, low: 1600 }); ring(659, 0.18, 0.05, w, { type: 'square', attack: 0.01, low: 1600 }); } };
/** Brakes, then the doors folding open. */
export const brake = () => puff(3200, 1.0, 0.20, 0, 0.9, 0.1, 1400);
export const doors = () => { puff(2200, 0.35, 0.22, 0, 0.7, 0.02, 900); ring(140, 0.14, 0.22, 0.32, { to: 90, type: 'triangle' }); };
/** The engine and the tyres: `k` from 0 (gone) to 1 (close by, going fast). */
export function engine(k, fast = 0) { if (!ready() || !motor) return; const t = ctx.currentTime; motor.eg.gain.setTargetAtTime(0.06 * k, t, 0.25); motor.tyre.gain.setTargetAtTime(0.05 * k * fast, t, 0.25); motor.e.frequency.setTargetAtTime(40 + fast * 22, t, 0.3); motor.lp.frequency.setTargetAtTime(170 + fast * 120, t, 0.3); }
/** A mother's hug: a warm chord. */
export const hug = () => [0, 4, 7, 11, 14].forEach((n, i) => chip(KEY + n, 0.055, i * 0.07, 2.4));
export const dab = () => chip(KEY + 12 + [0, 2, 4, 7, 9][Math.floor(Math.random() * 5)], 0.07, 0, 0.9);
// ---- the tune ----------------------------------------------------------------------------------------------------------------------------------------
/** The Largo theme, its first two lines: [semitones from the key note, beats], and the chord under each half bar. */
const A = [[4, 1.5], [7, 0.5], [7, 2], [4, 1.5], [2, 0.5], [0, 2], [2, 1], [4, 1], [7, 1], [4, 1], [2, 4]];
const B = [[4, 1.5], [7, 0.5], [7, 2], [4, 1.5], [2, 0.5], [0, 2], [2, 1], [4, 1], [2, 1], [0, 1], [0, 4]];
const MEL = [...A, ...B]; const TIMES = []; let LONG = 0; for (const [, d] of MEL) { TIMES.push(LONG); LONG += d; }
const PROG = ['C', 'C', 'C', 'Am', 'G', 'G', 'G', 'G', 'C', 'C', 'C', 'Am', 'G', 'G', 'C', 'C'];
const CH = { C: [0, 4, 7], G: [-5, -1, 2], Am: [-3, 0, 4] }; const ROOT = { C: -24, G: -29, Am: -27 };
let parts = 0; let start = 0; let note = 0; let half = 0; const BEAT = 0.72;
/** 0: nothing. 1: the tune alone. 2: and a low voice under it. 3: and soft chords, once she is with her mother. */
export function song(k) { if (k && !parts) start = 0; parts = k; }
/** Called every frame: writes what is to be heard in the next moment. */
export function tick(vol = 0.40) {
  if (!ready()) return; const now = ctx.currentTime; const ahead = now + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.6);
  tune.gain.setTargetAtTime(parts ? vol : 0.0001, now, parts ? 0.5 : 1.0); if (!parts) return;
  if (!start) { start = now + 0.2; note = 0; half = 0; } const atB = (i) => Math.floor(i / MEL.length) * LONG + TIMES[i % MEL.length]; const lag = now - (start + atB(note) * BEAT); if (lag > 0.4) start += lag + 0.1;
  const t0 = (b) => start + b * BEAT; const at = (b) => Math.max(0, t0(b) - now);
  while (t0(atB(note)) <= ahead) { const [n, d] = MEL[note % MEL.length]; chip(KEY + n, 0.36, at(atB(note)), Math.max(0.9, d * BEAT * 1.4), tune); note++; }
  while (t0(half * 2) <= ahead) { const c = PROG[half % PROG.length]; const w = at(half * 2); if (parts > 1 && (half % 2 === 0 || c !== PROG[(half + PROG.length - 1) % PROG.length])) chip(KEY + ROOT[c], 0.20, w, BEAT * 3.6, tune); if (parts > 2) for (const n of CH[c]) ring(N(KEY + n - 12), BEAT * 2.2, 0.02, w, { type: 'square', attack: 0.2, low: 700, into: tune }); half++; }
}
