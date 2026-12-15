// Everything heard here is made on the spot: a spring breeze, a tram bell, petals, a little fox's sneeze and yawn,
// a stream over steps, a fish jumping, crickets at dusk, and a tune on a music box:
// the opening of Vivaldi's “Spring” from The Four Seasons (1725), long in the public domain.
const LOUD = 1.5;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let muted = false;
const N = (n) => 440 * 2 ** ((n - 69) / 12); const KEY = 76;   // E
function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(3.0, (t) => Math.pow(1 - t, 2.4)); wet = ctx.createGain(); wet.gain.value = 0.55; wet.connect(room).connect(out); hiss = noise(2); tune = ctx.createGain(); tune.gain.value = 0.0001; tune.connect(out); tune.connect(wet);
  // a light spring breeze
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
/** The tram's bell: two bright dings. */
export const bell = () => { for (const t of [0, 0.32]) { ring(1568, 1.2, 0.16, t, { attack: 0.002 }); ring(1568 * 2.41, 0.5, 0.06, t, { attack: 0.002 }); ring(1568 * 0.5, 0.8, 0.05, t, { attack: 0.002 }); } };
/** Wind in the blossoms: a rush of air and a shower of tiny bells. */
export const gust = () => { puff(900, 2.4, 0.22, 0, 0.5, 0.6, 2600); for (let i = 0; i < 10; i++) tine(KEY + 12 + [0, 4, 7, 11, 12][i % 5], 0.025, 0.3 + i * 0.16 + Math.random() * 0.08, 0.9); };
export const sneeze = () => { puff(2400, 0.08, 0.2, 0, 1.2, 0.01, 4000); ring(900, 0.25, 0.12, 0.1, { to: 500, type: 'triangle', attack: 0.01, low: 2400 }); puff(3000, 0.18, 0.25, 0.12, 0.8, 0.005, 1500); };
export const yawn = () => ring(N(KEY - 5), 1.1, 0.1, 0, { to: N(KEY - 17), type: 'triangle', low: 1500, attack: 0.15 });
/** The fox jumps down: a soft thump. */
export const hop = () => { ring(180, 0.15, 0.2, 0, { to: 90, attack: 0.004 }); puff(600, 0.1, 0.1, 0, 1, 0.004); };
/** The stream: water over steps, and a fish going plop. */
export const stream = () => { puff(1800, 2.4, 0.12, 0, 0.9, 0.4, 1200); [0, 0.25, 0.5, 0.75].forEach((t) => { const f = 900 + Math.random() * 500; ring(f, 0.12, 0.08, t, { to: f * 1.5, attack: 0.003 }); }); };
export const plop = () => { ring(700, 0.12, 0.18, 0, { to: 260, attack: 0.002 }); puff(1500, 0.3, 0.1, 0.04, 1, 0.01, 600); };
/** The lamps come on: a click and a warm swell; crickets start. */
export const lamps = () => { ring(2200, 0.03, 0.18, 0, { attack: 0.001 }); [0, 4, 7, 12].forEach((d, i) => tine(KEY - 12 + d, 0.05, 0.1 + i * 0.15, 1.8)); };
export const crickets = () => { for (let i = 0; i < 8; i++) ring(4200 + Math.random() * 300, 0.05, 0.03, i * 0.12 + (i > 3 ? 0.6 : 0), { attack: 0.003, type: 'square', low: 5000 }); };
export const chime = () => [0, 4, 7, 12].forEach((n, i) => tine(KEY + n, 0.045, i * 0.14, 2.2));

// ---- the tune -------------------------------------------------------------------------------------------------------------------------------------
/** The opening of “Spring”: [semitones from E, beats]; null is a rest. Four beats to a bar, one beat of pickup. */
const MEL = [[0, 1],
  [4, 1], [4, 1], [4, 1], [2, 0.5], [0, 0.5], [7, 3], [7, 0.5], [5, 0.5],
  [4, 1], [4, 1], [4, 1], [2, 0.5], [0, 0.5], [7, 3], [7, 0.5], [5, 0.5],
  [4, 1], [5, 0.5], [7, 0.5], [5, 1], [4, 1], [2, 2], [-1, 1], [0, 1],
  [4, 1], [4, 1], [2, 1], [-1, 1], [0, 3]];
// the low notes, one per bar after the pickup: E, E, E then B under the turn, E to finish
const BARS = [-24, -24, -24, -24, -29, -24, -24, -24];
const TIMES = []; let LONG = 0; for (const [, d] of MEL) { TIMES.push(LONG); LONG += d; }
let parts = 0; let start = 0; let i0 = 0; let beat = 0; let BEAT = 0.5; let slow = false;
/** 0: nothing. 1: low notes. 2: and the tune. 3: and a soft high echo. 4: and broken chords. `soft`: slower and quieter. */
export function song(k, soft = false) { if (soft !== slow) start = 0; parts = k; slow = soft; BEAT = soft ? 0.66 : 0.5; }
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
  // a bar is four beats; the bars start after the beat of pickup
  while (t0(1 + beat * 4) <= ahead) {
    const low = BARS[beat % BARS.length]; const w = at(1 + beat * 4);
    tine(KEY + low, 0.12, w, 2.4, tune); tine(KEY + low + 12, 0.05, w + BEAT * 2, 1.6, tune);
    if (parts > 3) [4, 7, 12].forEach((d, j) => tine(KEY + low + 12 + d, 0.035, w + (j + 1) * BEAT * .66, 1.2, tune));
    beat++;
  }
}
