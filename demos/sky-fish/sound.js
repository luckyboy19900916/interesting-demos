// Everything heard here is made on the spot: a sleepy city's hum, a big fish's soft whale-song, bubbles,
// lights clicking on and off, a window opening, a giggle, a whoosh through the clouds, and a tune on a music box:
// the opening of Beethoven's “Für Elise” (1810), long in the public domain.
const LOUD = 1.5;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let muted = false;
const N = (n) => 440 * 2 ** ((n - 69) / 12); const KEY = 69;   // A minor
function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(3.0, (t) => Math.pow(1 - t, 2.4)); wet = ctx.createGain(); wet.gain.value = 0.55; wet.connect(room).connect(out); hiss = noise(2); tune = ctx.createGain(); tune.gain.value = 0.0001; tune.connect(out); tune.connect(wet);
  // the night air over the city: far, soft wind
  const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 420; b.Q.value = .4; const g = ctx.createGain(); g.gain.value = 0.035; s.connect(b).connect(g).connect(out); s.start();
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.005, into = out, low = 0, wob = 0, deep = 0 } = {}) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); if (wob) { const l = ctx.createOscillator(); l.frequency.value = wob; const k = ctx.createGain(); k.gain.value = f * deep; l.connect(k).connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); } const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); if (low) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = low; b.Q.value = 1.5; o.connect(b).connect(g); } else o.connect(g); g.connect(into); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8, attack = 0.03, to = 0) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.1); }
/** A music-box tine: a clear note with a little metal ring above it. */
const tine = (n, vol, when = 0, dur = 1.5, into = out) => { const f = N(n); ring(f, dur, vol, when, { into, attack: 0.003 }); ring(f * 3.01, dur * 0.4, vol * 0.22, when, { into, attack: 0.003 }); ring(f * 6.27, 0.12, vol * 0.18, when, { into, attack: 0.002 }); };

export const pop = () => ring(420, 0.18, 0.28, 0, { to: 900 });
export const giggle = () => { for (let i = 0; i < 4; i++) ring(760 + i * 70 + Math.random() * 40, 0.09, 0.13, i * 0.1, { to: 1100 + i * 50, type: 'triangle', attack: 0.01 }); };
/** The big fish sings: a low sliding hum with a slow wobble, like a whale far away. */
export const hum = () => { ring(N(KEY - 17), 1.6, 0.16, 0, { to: N(KEY - 10), type: 'triangle', low: 900, attack: 0.3, wob: 5, deep: 0.01 }); ring(N(KEY - 10), 1.4, 0.1, 1.0, { to: N(KEY - 14), type: 'triangle', low: 900, attack: 0.3, wob: 4, deep: 0.01 }); };
export const bubbles = () => { for (let i = 0; i < 6; i++) { const f = 500 + Math.random() * 700; ring(f, 0.12, 0.09, i * 0.11 + Math.random() * 0.05, { to: f * 1.8, attack: 0.004 }); } };
/** Lights on, floor by floor up the tower. */
export const climb = () => [0, 2, 3, 5, 7, 8, 11, 12].forEach((d, i) => tine(KEY + d, 0.05, i * 0.12, 1.3));
export const click = (on = true) => { ring(on ? 2200 : 1500, 0.03, 0.18, 0, { attack: 0.001 }); ring(on ? 900 : 500, 0.12, 0.05, 0.01, { type: 'triangle', attack: 0.002 }); };
/** A window swings open. */
export const creak = () => { ring(380, 0.5, 0.08, 0, { to: 520, type: 'sawtooth', low: 1400, attack: 0.05 }); ring(1400, 0.05, 0.12, 0.5, { attack: 0.001 }); };
export const whoosh = () => puff(700, 1.4, 0.3, 0, 0.6, 0.3, 2400);
/** Stars sprinkled out of the fish's tail. */
export const sparkle = () => [12, 16, 19, 24, 28, 31].forEach((d, i) => tine(KEY + d, 0.035, i * 0.09 + Math.random() * 0.04, 1.2));
export const yawn = () => ring(N(KEY + 3), 1.2, 0.1, 0, { to: N(KEY - 7), type: 'triangle', low: 1500, attack: 0.15 });
export const chime = () => [0, 4, 7, 12].forEach((n, i) => tine(KEY + 12 + n, 0.045, i * 0.14, 2.2));

// ---- the tune -------------------------------------------------------------------------------------------------------------------------------------
/** “Für Elise”: [semitones from A, sixteenths]; null is a rest. Six sixteenths to a bar, two of pickup. */
const MEL = [[7, 1], [6, 1],
  [7, 1], [6, 1], [7, 1], [2, 1], [5, 1], [3, 1], [0, 2], [null, 1], [-9, 1], [-5, 1], [0, 1], [2, 2], [null, 1], [-5, 1], [-1, 1], [2, 1], [3, 2], [null, 1], [-5, 1], [7, 1], [6, 1],
  [7, 1], [6, 1], [7, 1], [2, 1], [5, 1], [3, 1], [0, 2], [null, 1], [-9, 1], [-5, 1], [0, 1], [2, 2], [null, 1], [-5, 1], [3, 1], [2, 1], [0, 2], [null, 2]];
// the low notes, one per bar after the pickup: A, E, A for the first and second halves; nothing under the runs
const BARS = [null, -24, -29, -24, null, -24, -29, -24];
const TIMES = []; let LONG = 0; for (const [, d] of MEL) { TIMES.push(LONG); LONG += d; }
let parts = 0; let start = 0; let i0 = 0; let beat = 0; let STEP = 0.2; let slow = false;
/** 0: nothing. 1: low notes. 2: and the tune. 3: and a soft high echo. 4: and broken chords. `soft`: slower and quieter. */
export function song(k, soft = false) { if (soft !== slow) start = 0; parts = k; slow = soft; STEP = soft ? 0.27 : 0.2; }
/** Called every frame: writes what is to be heard in the next moment. */
export function play(vol = 0.4) {
  if (!ready()) return; const now = ctx.currentTime; const ahead = now + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.6);
  tune.gain.setTargetAtTime(parts ? vol * (slow ? 0.75 : 1) * (parts === 1 ? 1.4 : 1) : 0.0001, now, parts ? 0.4 : 0.8); if (!parts) return;
  if (!start) { start = now + 0.2; i0 = 0; beat = 0; }
  const atB = (i) => Math.floor(i / MEL.length) * LONG + TIMES[i % MEL.length];
  const lag = now - (start + atB(i0) * STEP); if (lag > 0.4) start += lag + 0.1;
  const t0 = (b) => start + b * STEP; const at = (b) => Math.max(0, t0(b) - now);
  while (t0(atB(i0)) <= ahead) {
    const [n, d] = MEL[i0 % MEL.length];
    if (n !== null && parts > 1) { tine(KEY + n, 0.18, at(atB(i0)), Math.max(1.0, d * STEP * 3)); if (parts > 2) tine(KEY + 12 + n, 0.04, at(atB(i0)) + 0.02, 0.9, tune); }
    i0++;
  }
  // a bar is six sixteenths; the bars start after two sixteenths of pickup
  while (t0(2 + beat * 6) <= ahead) {
    const low = BARS[beat % BARS.length]; const w = at(2 + beat * 6);
    if (low !== null) { tine(KEY + low, 0.13, w, 2.2, tune); if (parts > 3) [7, 12, low === -29 ? 16 : 15].forEach((d, j) => tine(KEY + low + d, 0.04, w + (j + 1) * STEP, 1.2, tune)); }
    beat++;
  }
}
