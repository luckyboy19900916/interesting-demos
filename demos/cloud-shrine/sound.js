// Everything heard here is made on the spot: wind over the clouds, a trickle of water, crickets at night, a shrine bell, lanterns catching, a small fox, and a tune on something like a koto. The tune is “Sakura, Sakura”, a Japanese folk song from the Edo period, long in the public domain.
const LOUD = 1.5;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let muted = false;
const N = (n) => 440 * 2 ** ((n - 69) / 12); const KEY = 69;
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
/** A plucked string: bright at first, gone soon, a little bend as it starts. */
const pluck = (n, vol, when = 0, dur = 1.6, into = out) => { const f = N(n); ring(f * 1.006, dur, vol, when, { into, attack: 0.002, to: f }); ring(f * 2.0, dur * 0.5, vol * 0.35, when, { into, attack: 0.002 }); ring(f * 3.02, dur * 0.22, vol * 0.18, when, { into, attack: 0.002 }); ring(f * 5.1, 0.08, vol * 0.10, when, { into, attack: 0.001 }); };
export const pop = () => ring(420, 0.18, 0.30, 0, { to: 900 });
export const hop = () => ring(340 + Math.random() * 80, 0.12, 0.40, 0, { to: 620, type: 'triangle' });
export const plop = (k = 1) => { const f = 320 + Math.random() * 160; ring(f, 0.12, 0.40 * k, 0, { to: f * 1.9, attack: 0.004 }); puff(1500 + Math.random() * 500, 0.14, 0.25 * k, 0, 0.9, 0.004); };
/** A lantern catching: a soft breath of flame and a bright note. */
export const light = (i = 0) => { puff(1200, 0.35, 0.10, 0, 0.7, 0.05, 500); pluck(KEY + 12 + [0, 3, 7, 10, 12, 15, 19, 22][i % 8], 0.07, 0.05, 1.8); };
/** The shrine bell: a cluster of little bells, shaken. */
export const bell = () => { for (let i = 0; i < 14; i++) { const f = 2600 + Math.random() * 1400; ring(f, 0.5, 0.035, i * 0.055 + Math.random() * 0.03, { attack: 0.002 }); ring(f * 1.51, 0.3, 0.015, i * 0.055, { attack: 0.002 }); } ring(N(KEY + 19), 2.5, 0.05, 0.05, { attack: 0.003 }); };
export const chime = () => [0, 3, 7, 12, 15].forEach((n, i) => pluck(KEY + 12 + n, 0.05, i * 0.09, 2.0));
export const twinkle = () => [24, 31, 27, 36].forEach((n, i) => pluck(KEY + n, 0.05, i * 0.13, 1.6));
/** Fireflies coming home: a shimmer that rises. */
export const shimmer = () => { for (let i = 0; i < 10; i++) ring(N(KEY + 24 + [0, 3, 5, 7, 10][i % 5] + (i > 4 ? 12 : 0)), 0.9, 0.03, i * 0.12, { attack: 0.03 }); puff(3000, 1.6, 0.06, 0, 0.8, 0.6, 6000); };
export const yip = () => { ring(900, 0.09, 0.21, 0, { to: 1500, type: 'triangle', attack: 0.005 }); ring(1100, 0.10, 0.18, 0.13, { to: 1700, type: 'triangle', attack: 0.005 }); };
export const yawn = () => { ring(500, 1.0, 0.07, 0, { to: 760, type: 'triangle', attack: 0.25 }); ring(760, 0.9, 0.06, 0.8, { to: 380, type: 'triangle', attack: 0.1 }); };
export const whoosh = () => puff(800, 0.5, 0.24, 0, 0.6, 0.15, 1800);
// ---- crickets at night, water always -----------------------------------------------------------------------------------------------------------------------
let night = 0; let chirpAt = 0; let dripAt = 0;
export function dark(k) { night = k; }
// ---- the tune -------------------------------------------------------------------------------------------------------------------------------------
/** “Sakura, Sakura”: [semitones from A, beats]. */
const MEL = [[0, 1], [0, 1], [2, 2], [0, 1], [0, 1], [2, 2], [0, 1], [2, 1], [3, 1], [2, 1], [0, 1], [2, 0.5], [0, 0.5], [-4, 2], [-5, 1], [-9, 1], [-5, 1], [-4, 1], [-5, 1], [-5, 0.5], [-9, 0.5], [-10, 2],
  [0, 1], [2, 1], [3, 1], [2, 1], [0, 1], [2, 0.5], [0, 0.5], [-4, 2], [-5, 1], [-9, 1], [-5, 1], [-4, 1], [-5, 1], [-5, 0.5], [-9, 0.5], [-10, 2], [0, 1], [0, 1], [2, 2], [0, 1], [0, 1], [2, 2], [-5, 1], [-4, 1], [2, 0.5], [0, 0.5], [-4, 1], [-5, 4]];
const TIMES = []; let LONG = 0; for (const [, d] of MEL) { TIMES.push(LONG); LONG += d; } LONG += 4;
let parts = 0; let start = 0; let note = 0; let bar = 0; const BEAT = 0.62;
/** 0: nothing. 1: the tune. 2: and a low string under it. */
export function song(k) { if (k && !parts) { start = 0; note = 0; bar = 0; } parts = k; }
/** Called every frame: writes what is to be heard in the next moment. */
export function tick(vol = 0.40) {
  if (!ready()) return; const now = ctx.currentTime; const ahead = now + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.6);
  if (night > 0.3 && now > chirpAt - 0.6) { chirpAt = Math.max(chirpAt, now) + 0.5 + Math.random() * 1.4; const t = chirpAt - now; for (let i = 0; i < 3; i++) ring(4300 + Math.random() * 300, 0.035, 0.04 * night, t + i * 0.06, { attack: 0.004 }); }
  if (now > dripAt - 0.6) { dripAt = Math.max(dripAt, now) + 0.25 + Math.random() * 0.9; const f = 700 + Math.random() * 900; ring(f, 0.06, 0.035, dripAt - now, { to: f * 1.6, attack: 0.003 }); }
  tune.gain.setTargetAtTime(parts ? vol : 0.0001, now, parts ? 0.4 : 0.8); if (!parts) return;
  if (!start) { start = now + 0.2; note = 0; bar = 0; } const atB = (i) => Math.floor(i / MEL.length) * LONG + TIMES[i % MEL.length]; const lag = now - (start + atB(note) * BEAT); if (lag > 0.4) start += lag + 0.1;
  const t0 = (b) => start + b * BEAT; const at = (b) => Math.max(0, t0(b) - now);
  while (t0(atB(note)) <= ahead) { const [n, d] = MEL[note % MEL.length]; pluck(KEY + n, 0.22, at(atB(note)), Math.max(1.2, d * BEAT * 2.2), tune); note++; }
  while (t0(bar * 4) <= ahead) { if (parts > 1) { pluck(KEY - 24, 0.12, at(bar * 4), 2.6, tune); pluck(KEY - 17, 0.06, at(bar * 4 + 2), 2.0, tune); } bar++; }
}
