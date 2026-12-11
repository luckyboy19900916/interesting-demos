// Everything heard here is made on the spot: wind in the leaves, feet in them, and a soft wooden string.
let ctx = null; let out = null; let wet = null; let strings = null; let crunch = null; let muted = false;
const SCALE = [130.81, 146.83, 164.81, 196.0, 220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25]; // C D E G A, round and round

function noise(seconds, shape = () => 1) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * shape(i / n); return b; }
/** A plucked string, struck softly (Karplus-Strong). */
function string(freq) {
  const sr = ctx.sampleRate; const n = Math.floor(sr * 2.4); const b = ctx.createBuffer(1, n, sr); const d = b.getChannelData(0); const N = Math.round(sr / freq); const ring = new Float32Array(N); let low = 0;
  for (let i = 0; i < N; i++) { low += ((Math.random() * 2 - 1) - low) * 0.28; ring[i] = low * 1.6; }
  for (let i = 0; i < n; i++) { const a = i % N; const v = ring[a]; d[i] = v * Math.min(1, (n - i) / (sr * 0.6)); ring[a] = 0.4975 * (v + ring[(a + 1) % N]); }
  return b;
}
export function wake() {
  if (ctx) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return;
  ctx = new A(); out = ctx.createGain(); out.gain.value = muted ? 0 : 0.9; out.connect(ctx.destination);
  const room = ctx.createConvolver(); room.buffer = noise(2.2, (t) => Math.pow(1 - t, 3)); wet = ctx.createGain(); wet.gain.value = 0.3; wet.connect(room).connect(out);
  strings = SCALE.map(string); crunch = noise(0.5);
  const bed = noise(6); const layer = (type, f, q, vol, rate, depth) => { const s = ctx.createBufferSource(); s.buffer = bed; s.loop = true; const bq = ctx.createBiquadFilter(); bq.type = type; bq.frequency.value = f; bq.Q.value = q; const g = ctx.createGain(); g.gain.value = vol; const o = ctx.createOscillator(); o.frequency.value = rate; const og = ctx.createGain(); og.gain.value = depth; o.connect(og).connect(g.gain); o.start(); s.connect(bq).connect(g).connect(out); s.start(0, Math.random() * 5); };
  layer('bandpass', 420, 0.5, 0.020, 0.06, 0.012); layer('bandpass', 2600, 0.7, 0.007, 0.11, 0.006);
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && ctx.state === 'running';
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : 0.9, ctx.currentTime, 0.05); }
function pluck(i, vol, when = 0) { if (!ready()) return; const s = ctx.createBufferSource(); s.buffer = strings[Math.max(0, Math.min(SCALE.length - 1, i))]; const g = ctx.createGain(); g.gain.value = vol; s.connect(g); g.connect(out); g.connect(wet); s.start(ctx.currentTime + when); }
function tone(f0, f1, dur, vol, type = 'sine', when = 0) { if (!ready()) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
/** A foot going down in dry leaves. */
export function step(n) {
  if (!ready()) return; for (let k = 0; k < 3; k++) { const t = ctx.currentTime + k * 0.035 + Math.random() * 0.02; const s = ctx.createBufferSource(); s.buffer = crunch; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = (n % 2 ? 2100 : 1700) + Math.random() * 1400; f.Q.value = 0.8; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.06 / (k + 1), t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09 + Math.random() * 0.05); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.3, 0.2); }
}
/** What each of the three says when it wants to be found. */
export function call(i) {
  if (i === 0) { tone(620, 900, 0.10, 0.10, 'triangle'); tone(700, 980, 0.10, 0.10, 'triangle', 0.16); }
  if (i === 1) for (let k = 0; k < 3; k++) { tone(520, 400, 0.10, 0.07, 'sawtooth', k * 0.17); }
  if (i === 2) for (let k = 0; k < 2; k++) for (let j = 0; j < 4; j++) tone(210 + j * 14, 260 + j * 16, 0.045, 0.14, 'square', k * 0.42 + j * 0.05);
}
/** A colour comes home: a run up the strings. */
export function found(i) { call(i); const at = [0, 3, 5][i]; for (let k = 0; k < 8; k++) pluck(at + k, 0.34, 0.25 + k * 0.10); }
export function home() { [0, 5, 7, 9, 10, 12].forEach((n, k) => pluck(n, 0.38, k * 0.14)); }
let next = 2; let at = 5;
/** A note now and then, a step or two from the last; and a bird. */
export function tick(dt) {
  if ((next -= dt) > 0) return; next = 1.6 + Math.random() * 3.2; at = Math.max(2, Math.min(10, at + [-2, -1, 1, 1, 2, -1][Math.floor(Math.random() * 6)])); pluck(at, 0.17); if (Math.random() < 0.4) pluck(at - 3, 0.12, 0.35);
  if (Math.random() < 0.22) for (let k = 0, f = 2300 + Math.random() * 900; k < 3; k++) tone(f, f * 1.25, 0.07, 0.016, 'sine', 0.6 + k * 0.13);
}
