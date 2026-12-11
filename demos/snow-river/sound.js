// Everything heard here is made on the spot: wind over snow, water against the boat, and a plucked string.
let ctx = null; let out = null; let wet = null; let strings = null; let muted = false;
const SCALE = [146.83, 164.81, 196.0, 220.0, 246.94, 293.66, 329.63, 392.0, 440.0, 493.88]; // gong, shang, jue, zhi, yu: five notes

function noise(seconds, shape = () => 1) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * shape(i / n); return b; }
/** A silk string, plucked and left to ring (Karplus-Strong). */
function string(freq) {
  const sr = ctx.sampleRate; const n = Math.floor(sr * 2.8); const b = ctx.createBuffer(1, n, sr); const d = b.getChannelData(0); const N = Math.round(sr / freq); const ring = new Float32Array(N); let low = 0;
  for (let i = 0; i < N; i++) { low += ((Math.random() * 2 - 1) - low) * 0.45; ring[i] = low; }
  for (let i = 0; i < n; i++) { const a = i % N; const v = ring[a]; d[i] = v * Math.min(1, (n - i) / (sr * 0.6)); ring[a] = 0.4985 * (v + ring[(a + 1) % N]); }
  return b;
}
export function wake() {
  if (ctx) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return;
  ctx = new A(); out = ctx.createGain(); out.gain.value = muted ? 0 : 0.9; out.connect(ctx.destination);
  const room = ctx.createConvolver(); room.buffer = noise(2.6, (t) => Math.pow(1 - t, 3)); wet = ctx.createGain(); wet.gain.value = 0.35; wet.connect(room).connect(out);
  strings = SCALE.map(string);
  const bed = noise(5); const layer = (type, f, q, vol, rate, depth) => { const s = ctx.createBufferSource(); s.buffer = bed; s.loop = true; const bq = ctx.createBiquadFilter(); bq.type = type; bq.frequency.value = f; bq.Q.value = q; const g = ctx.createGain(); g.gain.value = vol; const o = ctx.createOscillator(); o.frequency.value = rate; const og = ctx.createGain(); og.gain.value = depth; o.connect(og).connect(g.gain); o.start(); s.connect(bq).connect(g).connect(out); s.start(0, Math.random() * 4); };
  layer('lowpass', 320, 0.4, 0.030, 0.07, 0.016); layer('bandpass', 620, 0.9, 0.012, 0.23, 0.010); layer('bandpass', 1500, 2.2, 0.004, 0.31, 0.003);
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && ctx.state === 'running';
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : 0.9, ctx.currentTime, 0.05); }
export function pluck(i, vol = 0.5, when = 0) { if (!ready()) return; const s = ctx.createBufferSource(); s.buffer = strings[Math.max(0, Math.min(SCALE.length - 1, i))]; const g = ctx.createGain(); g.gain.value = vol; s.connect(g); g.connect(out); g.connect(wet); s.start(ctx.currentTime + when); }
let at = 5; /** The next note of a tune that nobody wrote: a step or two from the last. */
export function next(vol = 0.5, when = 0) { at = Math.max(0, Math.min(SCALE.length - 1, at + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)])); pluck(at, vol, when); }
function tone(f0, f1, dur, vol, type = 'sine', when = 0) { if (!ready()) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
export const drop = (v = 1) => { tone(520 + Math.random() * 160, 980, 0.09, 0.10 * v); tone(760, 1300, 0.07, 0.05 * v, 'sine', 0.07); };
export const pop = () => { tone(140, 900, 0.16, 0.45); tone(260, 120, 0.25, 0.2, 'triangle', 0.1); };
export const tick = () => { tone(1250, 900, 0.05, 0.10, 'triangle'); tone(1500, 1050, 0.05, 0.08, 'triangle', 0.08); };
export const thump = () => { tone(150, 55, 0.35, 0.5); };
export function chime() { [5, 7, 9].forEach((n, i) => pluck(n, 0.35, i * 0.11)); }
/** Water going down a hole (or, with `up`, coming back). */
export function rush(dur, up = false) {
  if (!ready()) return; const t = ctx.currentTime; const s = ctx.createBufferSource(); s.buffer = noise(3); s.loop = true; const f = ctx.createBiquadFilter(); f.type = up ? 'lowpass' : 'bandpass'; f.Q.value = up ? 0.5 : 1.4; f.frequency.setValueAtTime(up ? 300 : 900, t); f.frequency.linearRampToValueAtTime(up ? 1100 : 330, t + dur * 0.8);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(up ? 0.16 : 0.13, t + dur * 0.25); g.gain.linearRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g); g.connect(out); g.connect(wet); s.start(t); s.stop(t + dur);
  if (!up) { const o = ctx.createOscillator(); o.frequency.setValueAtTime(5, t); o.frequency.linearRampToValueAtTime(15, t + dur); const og = ctx.createGain(); og.gain.value = 0.07; o.connect(og).connect(g.gain); o.start(t); o.stop(t + dur); for (let i = 0; i < 16; i++) { const w = dur * (0.55 + 0.45 * i / 16); tone(150 + Math.random() * 120, 330 + i * 18, 0.11, 0.10, 'sine', w + Math.random() * 0.1); } }
}
