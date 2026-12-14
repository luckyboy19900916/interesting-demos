// Everything heard here is made on the spot: rain on the street and drops in the puddle, wind chimes on the lantern street,
// a splash, the dive, a whale singing far off, and a tune on a music box. The tune is “Frère Jacques”, a French round
// from the 18th century, long in the public domain; on the lantern street a second voice comes in and it becomes a round.
const LOUD = 1.5;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let muted = false; let rainG = null;
const N = (n) => 440 * 2 ** ((n - 69) / 12); const KEY = 72;
function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(2.6, (t) => Math.pow(1 - t, 2.4)); wet = ctx.createGain(); wet.gain.value = 0.38; wet.connect(room).connect(out); hiss = noise(2); tune = ctx.createGain(); tune.gain.value = 0.0001; tune.connect(out); tune.connect(wet);
  // the rain: a soft wash, high and low, that can be turned down when it stops
  rainG = ctx.createGain(); rainG.gain.value = rainK * 0.03; rainG.connect(out);
  for (const [f, q, k] of [[2600, 0.4, 1], [700, 0.6, 0.7]]) { const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const g = ctx.createGain(); g.gain.value = k; s.connect(b).connect(g).connect(rainG); s.start(0, Math.random()); }
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.005, into = out, wob = 0, deep = 0, low = 0 } = {}) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); if (wob) { const l = ctx.createOscillator(); l.frequency.value = wob; const k = ctx.createGain(); k.gain.value = f * deep; l.connect(k).connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); } const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); if (low) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = low; b.Q.value = 2; o.connect(b).connect(g); } else o.connect(g); g.connect(into); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8, attack = 0.03, to = 0) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.1); }
/** A music-box tine: a clear note with a little metal ring above it. */
const tine = (n, vol, when = 0, dur = 1.5, into = out) => { const f = N(n); ring(f, dur, vol, when, { into, attack: 0.003 }); ring(f * 3.01, dur * 0.4, vol * 0.22, when, { into, attack: 0.003 }); ring(f * 6.27, 0.12, vol * 0.18, when, { into, attack: 0.002 }); };

export const pop = () => ring(420, 0.18, 0.30, 0, { to: 900 });
/** A drop into the puddle: a bright little plink and a wet click. */
export const plop = (k = 1) => { const f = 900 + Math.random() * 500; ring(f, 0.14, 0.28 * k, 0, { to: f * 1.7, attack: 0.003 }); puff(2400, 0.08, 0.12 * k, 0, 1.2, 0.003); };
/** Boots on wet stones. */
export const step = () => { puff(1500 + Math.random() * 600, 0.09, 0.10, 0, 1.0, 0.004); ring(260 + Math.random() * 60, 0.06, 0.08, 0, { to: 180 }); };
export const giggle = () => { for (let i = 0; i < 4; i++) ring(820 + i * 70 + Math.random() * 40, 0.09, 0.12, i * 0.1, { to: 1150 + i * 60, type: 'triangle', attack: 0.01 }); };
export const hi = () => { ring(620, 0.12, 0.16, 0, { to: 980, type: 'triangle', attack: 0.01 }); ring(780, 0.18, 0.14, 0.15, { to: 1240, type: 'triangle', attack: 0.01 }); };
/** Into the water: a crouch, a splash, drops raining back down. */
export const splash = () => { puff(900, 0.5, 0.38, 0, 0.5, 0.01, 300); ring(180, 0.35, 0.20, 0, { to: 90 }); for (let i = 0; i < 9; i++) { const f = 1000 + Math.random() * 1400; ring(f, 0.1, 0.06, 0.15 + i * 0.07 + Math.random() * 0.05, { to: f * 1.5, attack: 0.003 }); } };
/** Sinking through the puddle: a long falling breath of bubbles. */
export const dive = () => { puff(1800, 2.0, 0.16, 0, 0.7, 0.3, 260); for (let i = 0; i < 12; i++) { const f = 500 + Math.random() * 700; ring(f, 0.08, 0.05, 0.2 + i * 0.13, { to: f * 1.8, attack: 0.004 }); } };
/** The picture turns over: a sweep of little bells, upward. */
export const flip = () => { for (let i = 0; i < 10; i++) tine(KEY + 12 + [0, 2, 4, 7, 9][i % 5] + (i > 4 ? 12 : 0), 0.035, i * 0.06, 1.2); };
/** The whale, far up: two low notes that slide, the way whales call. */
export const whale = () => { ring(N(KEY - 24), 2.4, 0.10, 0, { to: N(KEY - 17), attack: 0.4, wob: 5, deep: 0.01, low: 900 }); ring(N(KEY - 19), 2.2, 0.075, 1.3, { to: N(KEY - 26), attack: 0.4, wob: 4, deep: 0.012, low: 800 }); };
/** A sky lantern let go: a warm breath and notes going up. */
export const lantern = () => { puff(700, 0.6, 0.12, 0, 0.6, 0.1, 1400); [0, 4, 7, 12, 16].forEach((n, i) => tine(KEY + n, 0.05, 0.1 + i * 0.16, 1.8)); };
export const chime = () => [0, 4, 7, 12].forEach((n, i) => tine(KEY + 12 + n, 0.045, i * 0.1, 2.0));

// ---- the street around us ------------------------------------------------------------------------------------------------------------------
let rainK = 1; let side = 0; let dropAt = 0; let windAt = 0;
/** 0: dry. 1: raining. */
export function rain(k) { rainK = k; if (rainG) rainG.gain.setTargetAtTime(k * 0.03, ctx.currentTime, 0.8); }
/** 0: the rainy street. 1: the lantern street, where wind chimes ring now and then. */
export function street(k) { side = k; }

// ---- the tune -------------------------------------------------------------------------------------------------------------------------------------
/** “Frère Jacques”: [semitones from C, beats]. Eight bars of four. */
const MEL = [[0, 1], [2, 1], [4, 1], [0, 1], [0, 1], [2, 1], [4, 1], [0, 1], [4, 1], [5, 1], [7, 2], [4, 1], [5, 1], [7, 2],
  [7, 0.5], [9, 0.5], [7, 0.5], [5, 0.5], [4, 1], [0, 1], [7, 0.5], [9, 0.5], [7, 0.5], [5, 0.5], [4, 1], [0, 1], [0, 1], [-5, 1], [0, 2], [0, 1], [-5, 1], [0, 2]];
const TIMES = []; let LONG = 0; for (const [, d] of MEL) { TIMES.push(LONG); LONG += d; }
let parts = 0; let start = 0; let bar = 0; const BEAT = 0.58; const voices = [0, 0];
/** 0: nothing. 1: one music box. 2: a second voice two bars behind, a round. 3: and a low note under each bar. */
export function song(k) { if (k && !parts) { start = 0; voices[0] = voices[1] = 0; bar = 0; } parts = k; }
/** Called every frame: writes what is to be heard in the next moment. */
export function tick(vol = 0.42) {
  if (!ready()) return; const now = ctx.currentTime; const ahead = now + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.6);
  if (rainK > 0.2 && now > dropAt - 0.6) { dropAt = Math.max(dropAt, now) + 0.15 + Math.random() * 0.5 / rainK; const f = 900 + Math.random() * 1200; ring(f, 0.05, 0.03 * rainK, dropAt - now, { to: f * 1.5, attack: 0.002 }); }
  if (side && now > windAt - 0.6) { windAt = Math.max(windAt, now) + 2.5 + Math.random() * 4; const t = windAt - now; for (let i = 0; i < 3; i++) tine(KEY + 24 + [0, 4, 7, 9][Math.floor(Math.random() * 4)], 0.018, t + i * 0.18 + Math.random() * 0.08, 1.6); }
  tune.gain.setTargetAtTime(parts ? vol : 0.0001, now, parts ? 0.4 : 0.8); if (!parts) return;
  if (!start) { start = now + 0.2; voices[0] = 0; voices[1] = 0; bar = 0; }
  const atB = (i) => Math.floor(i / MEL.length) * LONG + TIMES[i % MEL.length];
  const lag = now - (start + atB(voices[0]) * BEAT); if (lag > 0.4) start += lag + 0.1;
  const t0 = (b) => start + b * BEAT; const at = (b) => Math.max(0, t0(b) - now);
  while (t0(atB(voices[0])) <= ahead) { const [n, d] = MEL[voices[0] % MEL.length]; tine(KEY + n, 0.2, at(atB(voices[0])), Math.max(1.0, d * BEAT * 2.2), tune); voices[0]++; }
  // the second voice follows two bars behind, an octave down and softer
  while (t0(atB(voices[1]) + 8) <= ahead) { const [n, d] = MEL[voices[1] % MEL.length]; if (parts > 1) tine(KEY - 12 + n, 0.13, at(atB(voices[1]) + 8), Math.max(1.0, d * BEAT * 2.2), tune); voices[1]++; }
  while (t0(bar * 4) <= ahead) { if (parts > 2) { tine(KEY - 24 + [0, 0, 4, 4, 7, 7, 0, 0][bar % 8], 0.12, at(bar * 4), 2.4, tune); } bar++; }
}
