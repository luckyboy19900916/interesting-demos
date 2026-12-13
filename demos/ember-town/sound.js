// Everything heard here is made on the spot: wind, the lava rumbling and bubbling, a fire crackling, crickets at night, wings, a knock at a door, a clock bell, a small dragon, and a tune on something like a music box. The tune is “Ah! vous dirai-je, maman”, the French song from about 1761 that “Twinkle, Twinkle, Little Star” is sung to, long in the public domain.
const LOUD = 1.5;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let roar = null; let muted = false;
const N = (n) => 440 * 2 ** ((n - 69) / 12); const KEY = 72;
function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(2.4, (t) => Math.pow(1 - t, 2.8)); wet = ctx.createGain(); wet.gain.value = 0.32; wet.connect(room).connect(out); hiss = noise(2); tune = ctx.createGain(); tune.gain.value = 0.0001; tune.connect(out); tune.connect(wet);
  const bed = (f, type, q, vol, lfo) => { const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = ctx.createGain(); g.gain.value = vol; s.connect(b).connect(g).connect(out); s.start(); if (lfo) { const o = ctx.createOscillator(); o.frequency.value = lfo; const k = ctx.createGain(); k.gain.value = vol * 0.4; o.connect(k).connect(g.gain); o.start(); } return g; };
  // wind over the slope, the lava's low rumble, and the roar of the fire in the square (silent until it is lit)
  bed(420, 'bandpass', 0.5, 0.010, 0.07); bed(90, 'lowpass', 0.7, 0.05, 0.11); roar = bed(260, 'lowpass', 0.6, 0.0001, 0);
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.005, into = out, wob = 0, deep = 0, low = 0 } = {}) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); if (wob) { const l = ctx.createOscillator(); l.frequency.value = wob; const k = ctx.createGain(); k.gain.value = f * deep; l.connect(k).connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); } const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); if (low) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = low; b.Q.value = 2; o.connect(b).connect(g); } else o.connect(g); g.connect(into); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8, attack = 0.03, to = 0) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.1); }
/** A music-box tooth: a clear note with a little metal in it. */
const tine = (n, vol, when = 0, dur = 1.5, into = out) => { const f = N(n); ring(f, dur, vol, when, { into, attack: 0.003 }); ring(f * 3.01, dur * 0.4, vol * 0.22, when, { into, attack: 0.003 }); ring(f * 6.27, 0.12, vol * 0.18, when, { into, attack: 0.002 }); };
const UP = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
export const pop = () => ring(420, 0.18, 0.30, 0, { to: 900 });
/** The little dragon: two quick chirps. */
export const chirp = () => { ring(1250, 0.09, 0.19, 0, { to: 2000, type: 'triangle' }); ring(1450, 0.1, 0.16, 0.13, { to: 2300, type: 'triangle' }); };
export const flap = () => { for (let i = 0; i < 3; i++) puff(480, 0.17, 0.42, i * 0.17, 0.7, 0.04, 260); };
export const hop = () => { ring(170, 0.12, 0.30, 0, { to: 90 }); puff(700, 0.08, 0.10, 0, 0.8, 0.01); };
/** A spark of fire flying through the air. */
export const fly = () => { puff(1600, 0.45, 0.17, 0, 1.2, 0.12, 3600); ring(N(KEY + 24), 0.5, 0.06, 0.05, { attack: 0.01, to: N(KEY + 31) }); };
export const knock = () => { for (const t of [0, 0.17]) { ring(220, 0.07, 0.30, t, { type: 'triangle', to: 160 }); puff(1900, 0.04, 0.10, t, 1, 0.003); } };
/** A house lit: a breath of flame and a note, one higher each time. */
export const light = (i = 0) => { puff(1100, 0.35, 0.06, 0, 0.7, 0.05, 500); tine(KEY + UP[i % UP.length], 0.07, 0.04, 1.8); };
/** The lantern catching fire. */
export const catch_ = () => { puff(800, 0.7, 0.14, 0, 0.6, 0.05, 2600); ring(110, 0.5, 0.12, 0, { to: 70 }); [0, 4, 7, 12].forEach((n, i) => tine(KEY + n, 0.045, 0.1 + i * 0.07, 1.6)); };
export const blaze = () => { puff(380, 1.5, 0.26, 0, 0.5, 0.3, 1300); for (let i = 0; i < 8; i++) puff(3000 + Math.random() * 2000, 0.03, 0.08, 0.2 + Math.random() * 1.1, 2, 0.002); };
export const lamps = () => { for (let i = 0; i < 8; i++) tine(KEY + 12 + UP[i], 0.035, i * 0.08, 1.4); };
/** The town clock: a big bell, struck twice. */
export const bell = () => { for (const t of [0, 1.2]) for (const [p, a, d] of [[1, 1, 4], [2, 0.5, 3], [2.4, 0.35, 2.5], [3, 0.25, 2], [4.2, 0.15, 1.4], [5.4, 0.08, 1]]) ring(196 * p, d, 0.08 * a, t, { attack: 0.004 }); };
export const rumble = () => { puff(120, 1.8, 0.22, 0, 0.6, 0.3); ring(70, 1.5, 0.14, 0, { attack: 0.2, to: 55 }); };
export const yawn = () => { ring(600, 1.0, 0.06, 0, { to: 900, type: 'triangle', attack: 0.25 }); ring(900, 0.9, 0.05, 0.8, { to: 450, type: 'triangle', attack: 0.1 }); };
export const blub = () => { const f = 90 + Math.random() * 60; ring(f, 0.16, 0.32, 0, { to: f * 1.9, attack: 0.01 }); };
export const whoosh = () => puff(800, 0.5, 0.22, 0, 0.6, 0.15, 1800);
// ---- crickets at night, the fire, and the lava bubbling always ---------------------------------------------------------------------------------------------
let night = 0; let burning = 0; let chirpAt = 0; let blubAt = 0; let snapAt = 0;
export function dark(k) { night = k; }
export function fire(k) { burning = k; if (roar) roar.gain.setTargetAtTime(k ? 0.03 : 0.0001, ctx.currentTime, 0.6); }
// ---- the tune -------------------------------------------------------------------------------------------------------------------------------------
/** “Twinkle, Twinkle”: [semitones from C, beats]; and under it a chord every two beats, C (0), F (5) or G (7). */
const A = [[0, 1], [0, 1], [7, 1], [7, 1], [9, 1], [9, 1], [7, 2], [5, 1], [5, 1], [4, 1], [4, 1], [2, 1], [2, 1], [0, 2]]; const B = [[7, 1], [7, 1], [5, 1], [5, 1], [4, 1], [4, 1], [2, 2]];
const MEL = [...A, ...B, ...B, ...A]; const CA = [0, 0, 5, 0, 5, 0, 7, 0]; const CB = [0, 5, 0, 7, 0, 5, 0, 7]; const CH = [...CA, ...CB, ...CB, ...CA]; const LOW = { 0: 0, 5: 5, 7: -5 };
const TIMES = []; let LONG = 0; for (const [, d] of MEL) { TIMES.push(LONG); LONG += d; } LONG += 4;
let parts = 0; let start = 0; let note = 0; let half = 0; const BEAT = 0.54;
/** 0: nothing. 1: the tune. 2: and a low note under it. 3: and the chord rippling. */
export function song(k) { if (k && !parts) { start = 0; note = 0; half = 0; } parts = k; }
/** Called every frame: writes what is to be heard in the next moment. */
export function tick(vol = 0.50) {
  if (!ready()) return; const now = ctx.currentTime; const ahead = now + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.6);
  if (night > 0.3 && now > chirpAt - 0.6) { chirpAt = Math.max(chirpAt, now) + 0.5 + Math.random() * 1.4; const t = chirpAt - now; for (let i = 0; i < 3; i++) ring(4300 + Math.random() * 300, 0.035, 0.035 * night, t + i * 0.06, { attack: 0.004 }); }
  if (now > blubAt - 0.6) { blubAt = Math.max(blubAt, now) + 0.6 + Math.random() * 1.6; const f = 80 + Math.random() * 70; ring(f, 0.14, 0.12, blubAt - now, { to: f * 1.8, attack: 0.01 }); }
  if (burning && now > snapAt - 0.6) { snapAt = Math.max(snapAt, now) + 0.06 + Math.random() * 0.3; puff(2600 + Math.random() * 2600, 0.025, 0.035 * burning, snapAt - now, 2, 0.002); }
  tune.gain.setTargetAtTime(parts ? vol : 0.0001, now, parts ? 0.4 : 0.8); if (!parts) return;
  if (!start) { start = now + 0.2; note = 0; half = 0; } const atB = (i) => Math.floor(i / MEL.length) * LONG + TIMES[i % MEL.length]; const lag = now - (start + atB(note) * BEAT); if (lag > 0.4) start += lag + 0.1;
  const t0 = (b) => start + b * BEAT; const at = (b) => Math.max(0, t0(b) - now); const HALF = CH.length;
  while (t0(atB(note)) <= ahead) { const [n, d] = MEL[note % MEL.length]; tine(KEY + n, 0.20, at(atB(note)), Math.max(1.0, d * BEAT * 2.4), tune); note++; }
  // the chords go round with the tune: 24 of them, then a rest as long as the tune's
  const atH = (i) => Math.floor(i / HALF) * LONG + (i % HALF) * 2;
  while (t0(atH(half)) <= ahead) { const r = CH[half % HALF]; const b = atH(half); if (parts > 1) tine(KEY - 24 + LOW[r], 0.12, at(b), 1.6, tune); if (parts > 2) [4, 7].forEach((n, i) => tine(KEY - 12 + LOW[r] + n, 0.045, at(b + 0.5 + i * 0.5), 1.0, tune)); half++; }
}
