// Everything heard here is made on the spot: the little ship's engine, a round door opening, star sweets caught,
// a little robot's beeps, lamps coming back on one ring after another, a knock on mother bear's window,
// and a tune on a music box: the opening of Erik Satie's “Gymnopédie No. 1” (1888), long in the public domain.
const LOUD = 1.5;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let muted = false;
let motor = null; let motorF = null; let motorO = [];
const N = (n) => 440 * 2 ** ((n - 69) / 12); const KEY = 72;
function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(3.4, (t) => Math.pow(1 - t, 2)); wet = ctx.createGain(); wet.gain.value = 0.5; wet.connect(room).connect(out); hiss = noise(2); tune = ctx.createGain(); tune.gain.value = 0.0001; tune.connect(out); tune.connect(wet);
  // the engine: two low buzzing notes a little apart, and a breath of air, through a soft filter
  motor = ctx.createGain(); motor.gain.value = 0; motorF = ctx.createBiquadFilter(); motorF.type = 'lowpass'; motorF.frequency.value = 300; motorF.Q.value = 1; motorF.connect(motor).connect(out);
  motorO = [0, 7].map((d) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 55; o.detune.value = d; o.connect(motorF); o.start(); return o; });
  const air = ctx.createBufferSource(); air.buffer = hiss; air.loop = true; const ab = ctx.createBiquadFilter(); ab.type = 'bandpass'; ab.frequency.value = 900; ab.Q.value = .5; const ag = ctx.createGain(); ag.gain.value = .25; air.connect(ab).connect(ag).connect(motorF); air.start();
  engineAt = -1;
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.005, into = out, wob = 0, deep = 0, low = 0 } = {}) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); if (wob) { const l = ctx.createOscillator(); l.frequency.value = wob; const k = ctx.createGain(); k.gain.value = f * deep; l.connect(k).connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); } const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); if (low) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = low; b.Q.value = 1.5; o.connect(b).connect(g); } else o.connect(g); g.connect(into); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8, attack = 0.03, to = 0, type = 'bandpass') { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.1); }
/** A music-box tine: a clear note with a little metal ring above it. */
const tine = (n, vol, when = 0, dur = 1.5, into = out) => { const f = N(n); ring(f, dur, vol, when, { into, attack: 0.003 }); ring(f * 3.01, dur * 0.4, vol * 0.22, when, { into, attack: 0.003 }); ring(f * 6.27, 0.12, vol * 0.18, when, { into, attack: 0.002 }); };

// ---- the engine ------------------------------------------------------------------------------------------------------------------------------------
let engineAt = -1;
/** k: how fast (0 still, 1 cruising). Once landed it goes quiet. */
export function engine(k, landed = 0) {
  if (!ctx) return; const v = Math.round(Math.min(1.5, k) * 40) / 40 + landed * 10; if (v === engineAt) return; engineAt = v; const t = ctx.currentTime;
  const on = (1 - landed) * (0.35 + 0.65 * Math.min(1, k));
  motor.gain.setTargetAtTime(0.03 * on, t, 0.3); motorF.frequency.setTargetAtTime(220 + 420 * Math.min(1.5, k), t, 0.3);
  for (const o of motorO) o.frequency.setTargetAtTime(48 + 26 * Math.min(1.5, k), t, 0.3);
}

export const pop = () => ring(420, 0.18, 0.30, 0, { to: 900 });
export const giggle = () => { for (let i = 0; i < 4; i++) ring(700 + i * 60 + Math.random() * 40, 0.09, 0.14, i * 0.1, { to: 1000 + i * 50, type: 'triangle', attack: 0.01 }); };
/** Engines up: a rising roar and a bright sweep. */
export const launch = () => { puff(300, 1.6, 0.35, 0, 0.6, 0.2, 1800); ring(110, 1.4, 0.18, 0, { to: 260, type: 'sawtooth', low: 900, attack: 0.1 }); [0, 7, 12, 19].forEach((n, i) => tine(KEY + n, 0.05, 0.3 + i * 0.12, 1.4)); };
/** The round door: a hiss of air, clunks, and the petals sliding away. */
export const door = () => { puff(2400, 0.6, 0.3, 0, 0.7, 0.01, 600); for (let i = 0; i < 3; i++) ring(160 - i * 20, 0.2, 0.25, 0.25 + i * 0.35, { to: 90, type: 'triangle', low: 600 }); puff(500, 1.6, 0.2, 0.5, 0.5, 0.4, 900); };
export const whoosh = () => puff(800, 0.5, 0.4, 0, 0.7, 0.1, 2600);
/** A star sweet caught: a little run of bells, a step higher each time. */
export const collect = (n = 0) => [0, 4, 7, 12, 16].forEach((d, i) => tine(KEY + 7 + n * 2 + d, 0.05, i * 0.07, 1.2));
/** The robot: low falling blips when it is lost, bright climbing ones when it is happy. */
export const beep = (sad) => { const steps = sad ? [9, 5, 2, 0, -3] : [0, 4, 7, 12, 16, 12]; steps.forEach((d, i) => ring(N(KEY + 12 + d), 0.08, 0.1, i * (sad ? 0.16 : 0.09), { type: 'square', low: 2600, attack: 0.004 })); };
/** The headlight: a click and a warm hum. */
export const lamp = () => { ring(1800, 0.04, 0.3, 0, { attack: 0.001 }); ring(N(KEY - 5), 1.2, 0.08, 0.05, { type: 'triangle', attack: 0.2, low: 1800 }); };
/** A ring of lamps coming back on: one bell, climbing up the scale ring by ring. */
export const ding = (i = 0) => tine(KEY + [0, 2, 4, 7, 9, 12, 14, 16][i % 8], 0.06, 0, 1.4);
/** Tap, tap on the window, and mother bear's “mm-hm!” */
export const knock = () => { for (const t of [0, 0.18]) { ring(700, 0.05, 0.3, t, { to: 400, attack: 0.002 }); puff(1400, 0.04, 0.2, t, 1.2, 0.002); } };
export const hello = () => { ring(N(KEY - 10), 0.3, 0.14, 0, { to: N(KEY - 5), type: 'triangle', low: 1400, attack: 0.04 }); ring(N(KEY - 3), 0.5, 0.14, 0.32, { to: N(KEY), type: 'triangle', low: 1400, attack: 0.04 }); };
/** Coming down on the landing pad. */
export const land = () => { puff(600, 2.6, 0.18, 0, 0.6, 0.5, 200); ring(N(KEY - 24), 0.3, 0.2, 2.6, { to: N(KEY - 29), attack: 0.01 }); };
export const chime = () => [0, 4, 7, 12].forEach((n, i) => tine(KEY + 12 + n, 0.045, i * 0.12, 2.2));

// ---- the tune -------------------------------------------------------------------------------------------------------------------------------------
/** The opening of “Gymnopédie No. 1”, three slow beats to a bar: [semitones from C, beats]; null is a rest. Eight bars. */
const MEL = [[null, 6], [null, 1], [6, 1], [9, 1], [7, 1], [6, 1], [1, 1], [-1, 1], [1, 1], [2, 1], [-3, 3], [-6, 6]];
const CH = [[-29, [-13, -10, -6]], [-22, [-15, -11, -6]]];   // G with its major seventh, then D with its major seventh, bar by bar
const TIMES = []; let LONG = 0; for (const [, d] of MEL) { TIMES.push(LONG); LONG += d; }
let parts = 0; let start = 0; let beat = 0; let i0 = 0; let BEAT = 0.58; let slow = false;
/** 0: nothing. 1: the low notes and chords. 2: and the tune. 3: and the tune doubled an octave up, softly. `soft`: slower and quieter. */
export function song(k, soft = false) { if (soft !== slow) start = 0; parts = k; slow = soft; BEAT = soft ? 0.78 : 0.58; }
/** Called every frame: writes what is to be heard in the next moment. */
export function play(vol = 0.42) {
  if (!ready()) return; const now = ctx.currentTime; const ahead = now + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.6);
  tune.gain.setTargetAtTime(parts ? vol * (slow ? 0.75 : 1) * (parts === 1 ? 1.4 : 1) : 0.0001, now, parts ? 0.4 : 0.8); if (!parts) return;
  if (!start) { start = now + 0.2; i0 = 0; beat = 0; }
  const atB = (i) => Math.floor(i / MEL.length) * LONG + TIMES[i % MEL.length];
  const lag = now - (start + atB(i0) * BEAT); if (lag > 0.4) start += lag + 0.1;
  const t0 = (b) => start + b * BEAT; const at = (b) => Math.max(0, t0(b) - now);
  while (t0(atB(i0)) <= ahead) { const [n, d] = MEL[i0 % MEL.length]; if (n !== null && parts > 1) { tine(KEY + n, 0.2, at(atB(i0)), Math.max(1.4, d * BEAT * 1.6), tune); if (parts > 2) tine(KEY + 12 + n, 0.05, at(atB(i0)) + 0.02, 1.2, tune); } i0++; }
  while (t0(beat) <= ahead) {
    const [low, chord] = CH[Math.floor(beat / 3) % 2]; const b = beat % 3;
    if (b === 0) tine(KEY + low, 0.13, at(beat), 2.6, tune);
    if (b === 1) chord.forEach((n, j) => tine(KEY + n, 0.055, at(beat) + j * 0.012, 2.0, tune));
    beat++;
  }
}
