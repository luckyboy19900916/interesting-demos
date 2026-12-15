// Everything heard here is made on the spot: wind in the bamboo, an old turtle's yawn, a knock on a wooden door,
// a mouse's squeak, falling leaves, slow heavy steps, drips in a pond, crickets at dusk, and a tune on plucked strings:
// “Morning Mood” from Grieg's Peer Gynt (1875), long in the public domain.
const LOUD = 1.5;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let muted = false;
const N = (n) => 440 * 2 ** ((n - 69) / 12); const KEY = 72;   // C
function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(3.0, (t) => Math.pow(1 - t, 2.4)); wet = ctx.createGain(); wet.gain.value = 0.55; wet.connect(room).connect(out); hiss = noise(2); tune = ctx.createGain(); tune.gain.value = 0.0001; tune.connect(out); tune.connect(wet);
  // wind in the bamboo
  const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 520; b.Q.value = .5; const g = ctx.createGain(); g.gain.value = 0.04; s.connect(b).connect(g).connect(out); s.start();
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.005, into = out, low = 0, wob = 0, deep = 0 } = {}) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); if (wob) { const l = ctx.createOscillator(); l.frequency.value = wob; const k = ctx.createGain(); k.gain.value = f * deep; l.connect(k).connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); } const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); if (low) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = low; b.Q.value = 1.5; o.connect(b).connect(g); } else o.connect(g); g.connect(into); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8, attack = 0.03, to = 0) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.1); }
/** A plucked string, a little like a koto: a bright twang that softens quickly. */
const tine = (n, vol, when = 0, dur = 1.5, into = out) => { const f = N(n); ring(f, dur, vol, when, { into, attack: 0.002, type: 'triangle', low: 2600 }); ring(f * 2.0, dur * 0.35, vol * 0.3, when, { into, attack: 0.002 }); ring(f * 3.02, 0.18, vol * 0.18, when, { into, attack: 0.001 }); };

export const pop = () => ring(420, 0.18, 0.28, 0, { to: 900 });
/** The old turtle wakes: a long low yawn. */
export const yawn = () => { ring(N(KEY - 17), 1.6, 0.14, 0, { to: N(KEY - 24), type: 'triangle', low: 900, attack: 0.25 }); puff(500, 1.2, 0.05, 0.1, 0.6, 0.3, 300); };
/** Knock, knock on the round wooden door. */
export const knock = () => { for (const t of [0, 0.24]) { ring(210, 0.12, 0.32, t, { to: 150, attack: 0.002, low: 1200 }); puff(900, 0.05, 0.12, t, 1.5, 0.002); } };
export const creak = () => ring(300, 0.6, 0.05, 0, { to: 420, type: 'sawtooth', low: 1100, attack: 0.08, wob: 18, deep: 0.03 });
export const squeak = () => { ring(1900, 0.1, 0.08, 0, { to: 2600, type: 'triangle', attack: 0.01 }); ring(2100, 0.12, 0.07, 0.14, { to: 2900, type: 'triangle', attack: 0.01 }); };
/** The maple shaken: a rustle and leaves pattering down. */
export const rustle = () => { puff(2200, 1.6, 0.16, 0, 0.6, 0.15, 1200); for (let i = 0; i < 9; i++) tine(KEY + 12 + [0, 3, 7, 10, 12][i % 5], 0.02, 0.3 + i * 0.18 + Math.random() * 0.08, 0.7); };
/** Slow, heavy turtle steps. */
export const steps = () => { for (let i = 0; i < 6; i++) { ring(110, 0.2, 0.18, i * 0.6, { to: 70, attack: 0.01, low: 400 }); puff(400, 0.15, 0.05, i * 0.6, 1, 0.01); } };
export const plip = () => { ring(900, 0.1, 0.14, 0, { to: 1500, attack: 0.002 }); ring(600, 0.2, 0.06, 0.05, { to: 300, attack: 0.004 }); };
/** The lanterns come on: a soft strike and a warm swell; crickets start. */
export const lamps = () => { puff(3000, 0.12, 0.1, 0, 1, 0.005, 1500); [0, 3, 7, 12].forEach((d, i) => tine(KEY - 12 + d, 0.05, 0.1 + i * 0.15, 1.8)); };
export const crickets = () => { for (let i = 0; i < 8; i++) ring(4200 + Math.random() * 300, 0.05, 0.03, i * 0.12 + (i > 3 ? 0.6 : 0), { attack: 0.003, type: 'square', low: 5000 }); };
export const chime = () => [0, 3, 7, 12].forEach((n, i) => tine(KEY + n, 0.05, i * 0.16, 2.2));

// ---- the tune -------------------------------------------------------------------------------------------------------------------------------------
/** “Morning Mood” from Grieg's Peer Gynt (1875): [semitones from C, beats]. */
const MEL = [
  [7, 1], [4, 0.5], [2, 0.5], [0, 0.5], [2, 0.5], [4, 1],
  [7, 1], [4, 0.5], [2, 0.5], [0, 0.5], [2, 0.5],
  [4, 0.5], [2, 0.5], [4, 0.5], [7, 0.5], [4, 0.5], [7, 0.5],
  [9, 1], [4, 1], [9, 1],
  [7, 0.5], [4, 0.5], [2, 0.5], [0, 1.5]];
// the low notes, one per bar
const BARS = [-24, -24, -15, -24];
const TIMES = []; let LONG = 0; for (const [, d] of MEL) { TIMES.push(LONG); LONG += d; }
let parts = 0; let start = 0; let i0 = 0; let beat = 0; let BEAT = 0.55; let slow = false;
/** 0: nothing. 1: low notes. 2: and the tune. 3: and a soft high echo. 4: and broken chords. `soft`: slower and quieter. */
export function song(k, soft = false) { if (soft !== slow) start = 0; parts = k; slow = soft; BEAT = soft ? 0.72 : 0.55; }
/** Called every frame: writes what is to be heard in the next moment. */
export function play(vol = 0.4) {
  if (!ready()) return; const now = ctx.currentTime; const ahead = now + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.6);
  tune.gain.setTargetAtTime(parts ? vol * (slow ? 0.75 : 1) * (parts === 1 ? 1.4 : 1) : 0.0001, now, parts ? 0.4 : 0.8); if (!parts) return;
  if (!start) { start = now + 0.2; i0 = 0; beat = 0; }
  const atB = (i) => Math.floor(i / MEL.length) * LONG + TIMES[i % MEL.length];
  const lag = now - (start + atB(i0) * BEAT); if (lag > 0.4) start += lag + 0.1;
  const t0 = (b) => start + b * BEAT; const at = (b) => Math.max(0, t0(b) - now);
  while (t0(atB(i0)) <= ahead) {
    const [n, d] = MEL[i0 % MEL.length];
    if (n !== null && parts > 1) { tine(KEY + n, 0.17, at(atB(i0)), Math.max(1.0, d * BEAT * 2.2), tune); if (parts > 2) tine(KEY + 12 + n, 0.035, at(atB(i0)) + 0.02, 0.9, tune); }
    i0++;
  }
  // a bar is four beats
  while (t0(beat * 4) <= ahead) {
    const low = BARS[beat % BARS.length]; const w = at(beat * 4);
    tine(KEY + low, 0.12, w, 2.4, tune); tine(KEY + low + 12, 0.05, w + BEAT * 2, 1.6, tune);
    if (parts > 3) [4, 7, 12].forEach((d, j) => tine(KEY + low + 12 + d, 0.035, w + (j + 1) * BEAT * .66, 1.2, tune));
    beat++;
  }
}
