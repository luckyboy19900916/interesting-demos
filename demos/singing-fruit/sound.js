// Everything heard here is made on the spot: drips in a cave, a little fruit calling out, big glowing fruits waking
// one after another, rings spreading on the water, a stem creaking down, and a tune on a music box:
// the English folk song “Greensleeves” (sixteenth century), long in the public domain.
const LOUD = 1.5;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let muted = false; let air = null;
const N = (n) => 440 * 2 ** ((n - 69) / 12); const KEY = 69;   // A: the tune is in A minor
function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  // a cave: a long, soft echo
  const room = ctx.createConvolver(); room.buffer = noise(4.2, (t) => Math.pow(1 - t, 2.6)); wet = ctx.createGain(); wet.gain.value = 0.7; wet.connect(room).connect(out); hiss = noise(2); tune = ctx.createGain(); tune.gain.value = 0.0001; tune.connect(out); tune.connect(wet);
  // the cave's own breath: very low, very quiet air
  const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = 260; air = ctx.createGain(); air.gain.value = 0.05; s.connect(b).connect(air).connect(out); s.start();
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.005, into = out, low = 0 } = {}) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); if (low) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = low; b.Q.value = 1.5; o.connect(b).connect(g); } else o.connect(g); g.connect(into); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8, attack = 0.03, to = 0) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.1); }
/** A music-box tine: a clear note with a little metal ring above it. */
const tine = (n, vol, when = 0, dur = 1.5, into = out) => { const f = N(n); ring(f, dur, vol, when, { into, attack: 0.003 }); ring(f * 3.01, dur * 0.4, vol * 0.22, when, { into, attack: 0.003 }); ring(f * 6.27, 0.12, vol * 0.18, when, { into, attack: 0.002 }); };
/** A glass bell: rounder and longer than a tine, for the fruits. */
const glass = (n, vol, when = 0, dur = 2.6) => { const f = N(n); ring(f, dur, vol, when, { attack: 0.01 }); ring(f * 2.0, dur * 0.6, vol * 0.3, when, { attack: 0.01 }); ring(f * 2.76, dur * 0.3, vol * 0.12, when, { attack: 0.004 }); };
const PENTA = [0, 3, 5, 7, 10, 12, 15];

export const pop = () => ring(420, 0.18, 0.28, 0, { to: 900 });
export const giggle = () => { for (let i = 0; i < 4; i++) ring(820 + i * 70 + Math.random() * 40, 0.09, 0.13, i * 0.1, { to: 1150 + i * 50, type: 'triangle', attack: 0.01 }); };
/** The little fruit calls out: a small voice going up, then trailing down. */
export const call = () => { ring(N(KEY + 7), 0.5, 0.16, 0, { to: N(KEY + 14), type: 'triangle', attack: 0.05, low: 2400 }); ring(N(KEY + 14), 0.9, 0.14, 0.5, { to: N(KEY + 9), type: 'triangle', attack: 0.04, low: 2400 }); };
/** A drop of water. */
export const plink = (k = 0) => { const f = 900 + k * 120 + Math.random() * 300; ring(f, 0.16, 0.16, 0, { to: f * 0.55, attack: 0.002 }); ring(f * 1.9, 0.06, 0.05, 0.01, { attack: 0.002 }); };
/** A fruit wakes: a shimmer climbing into its own note. */
export const wakeUp = (i) => { const base = KEY + [0, 4, 7][i % 3]; [-12, -5, 0, 7, 12].forEach((d, j) => glass(base + d, 0.06 + j * 0.01, j * 0.09, 2.2)); puff(3000, 1.2, 0.05, 0, 1.5, 0.3, 5000); };
/** A tap on any fruit: one bell. */
export const note = (i) => glass(KEY + 12 + PENTA[((i % PENTA.length) + PENTA.length) % PENTA.length], 0.09, 0, 2.0);
/** The water is touched: a wide soft swell and low bells under it. */
export const swell = () => { puff(400, 2.6, 0.12, 0, 0.5, 0.8, 1200); [-12, -5, 0].forEach((d, j) => glass(KEY + d, 0.06, 0.1 + j * 0.2, 3.2)); };
/** One more row of far fruits lights up. */
export const ding = (i = 0) => glass(KEY + 12 + PENTA[i % PENTA.length], 0.05, 0, 2.4);
/** The stem bends down: a soft woody creak. */
export const creak = () => { ring(N(KEY - 24), 1.4, 0.12, 0, { to: N(KEY - 27), type: 'triangle', low: 500, attack: 0.2 }); puff(700, 1.0, 0.06, 0.1, 3, 0.3, 500); };
/** Up she goes: a run of bells climbing. */
export const lift = () => [0, 3, 7, 12, 15, 19].forEach((d, i) => tine(KEY + d, 0.06, i * 0.14, 1.6));
export const chime = () => [0, 7, 12, 15].forEach((n, i) => glass(KEY + 12 + n, 0.045, i * 0.16, 3.0));

// ---- the tune -------------------------------------------------------------------------------------------------------------------------------------
/** “Greensleeves”, three beats to a bar: [semitones from A, beats]. One beat of pickup, sixteen bars round. */
const MEL = [[0, 1],
  [3, 2], [5, 1], [7, 1.5], [8, 0.5], [7, 1], [5, 2], [2, 1], [-2, 1.5], [0, 0.5], [2, 1],
  [3, 2], [0, 1], [0, 1.5], [-1, 0.5], [0, 1], [2, 2], [-1, 1], [-5, 2], [0, 1],
  [3, 2], [5, 1], [7, 1.5], [8, 0.5], [7, 1], [5, 2], [2, 1], [-2, 1.5], [0, 0.5], [2, 1],
  [3, 1.5], [2, 0.5], [0, 1], [-1, 1.5], [-3, 0.5], [-1, 1], [0, 3], [0, 2]];
// the chords bar by bar: [low note, the three above it]
const AM = [-24, [-12, -9, -5]], C = [-21, [-9, -5, -2]], G = [-26, [-10, -7, -2]], EM = [-29, [-10, -5, -2]], E = [-29, [-13, -10, -5]];
const BARS = [AM, C, G, EM, AM, E, E, E, AM, C, G, EM, AM, E, AM, AM];
const TIMES = []; let LONG = 0; for (const [, d] of MEL) { TIMES.push(LONG); LONG += d; }
let parts = 0; let start = 0; let beat = 0; let i0 = 0; let BEAT = 0.62; let slow = false; let nextDrip = 0;
/** 0: nothing. 1: low notes and chords. 2: and the tune. 3: and a harp under it. 4: and the tune an octave up. 5: and the water singing it back. `soft`: slower and quieter. */
export function song(k, soft = false) { if (soft !== slow) start = 0; parts = k; slow = soft; BEAT = soft ? 0.8 : 0.62; }
/** Called every frame: writes what is to be heard in the next moment. */
export function play(vol = 0.4) {
  if (!ready()) return; const now = ctx.currentTime; const ahead = now + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.6);
  if (now > nextDrip) { if (nextDrip) plink(Math.floor(Math.random() * 3)); nextDrip = now + 2.2 + Math.random() * 3.5; }
  tune.gain.setTargetAtTime(parts ? vol * (slow ? 0.75 : 1) * (parts === 1 ? 1.4 : 1) : 0.0001, now, parts ? 0.4 : 0.8); if (!parts) return;
  if (!start) { start = now + 0.2; i0 = 0; beat = 0; }
  const atB = (i) => Math.floor(i / MEL.length) * LONG + TIMES[i % MEL.length];
  const lag = now - (start + atB(i0) * BEAT); if (lag > 0.4) start += lag + 0.1;
  const t0 = (b) => start + b * BEAT; const at = (b) => Math.max(0, t0(b) - now);
  while (t0(atB(i0)) <= ahead) {
    const [n, d] = MEL[i0 % MEL.length]; const w = at(atB(i0));
    if (parts > 1) tine(KEY + n, 0.2, w, Math.max(1.4, d * BEAT * 1.6), tune);
    if (parts > 3) tine(KEY + 12 + n, 0.05, w + 0.02, 1.2, tune);
    if (parts > 4) ring(N(KEY - 12 + n), Math.max(1.2, d * BEAT * 1.8), 0.05, w + BEAT * 1.5, { into: tune, attack: 0.08 });
    i0++;
  }
  // the chords begin after the beat of pickup
  while (t0(beat + 1) <= ahead) {
    const [low, chord] = BARS[Math.floor(beat / 3) % BARS.length]; const b = beat % 3; const w = at(beat + 1);
    if (b === 0) tine(KEY + low, 0.13, w, 2.6, tune);
    if (b === 0) chord.forEach((n, j) => tine(KEY + n, 0.045, w + j * 0.012, 2.0, tune));
    if (parts > 2 && b > 0) tine(KEY + chord[b === 1 ? 1 : 2] + 12, 0.035, w, 1.4, tune);
    beat++;
  }
}
