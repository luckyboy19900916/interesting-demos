// Everything heard here is made on the spot: a silk string, a bell of water, crickets, and the pond itself.
const LOUD = 1.8;
let ctx = null; let out = null; let wet = null; let strings = null; let muted = false;
/** Five notes to the octave, so that whatever is touched next to whatever else, it agrees. The flowers sing 2 to 7: do re mi sol la do. */
export const SCALE = [220, 246.94, 293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.26, 739.99];
export const TOP = SCALE.length - 1;

function noise(seconds, shape = () => 1) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * shape(i / n); return b; }
/** A silk string, plucked and left to ring (Karplus-Strong). Its loop is a whole number of samples, so the last few cents are put right by the speed it is played at. */
function string(freq) {
  const sr = ctx.sampleRate; const n = Math.floor(sr * 3); const buffer = ctx.createBuffer(1, n, sr); const d = buffer.getChannelData(0); const N = Math.ceil(sr / freq + 0.5); const loop = new Float32Array(N); let low = 0; let mean = 0; let top = 1e-6;
  for (let i = 0; i < N; i++) { low += ((Math.random() * 2 - 1) - low) * 0.5; loop[i] = low; mean += low / N; }
  for (let i = 0; i < N; i++) { loop[i] -= mean; top = Math.max(top, Math.abs(loop[i])); }
  for (let i = 0; i < n; i++) { const a = i % N; const v = loop[a]; d[i] = v / top * 0.6 * Math.min(1, i / 40) * Math.min(1, (n - i) / (sr * 0.8)); loop[a] = 0.4987 * (v + loop[(a + 1) % N]); }
  return { buffer, rate: freq * (N - 0.5) / sr };
}
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(2.8, (t) => Math.pow(1 - t, 3)); wet = ctx.createGain(); wet.gain.value = 0.4; wet.connect(room).connect(out);
  strings = SCALE.map(string);
  const bed = noise(5); const layer = (type, f, q, vol, rate, depth) => { const s = ctx.createBufferSource(); s.buffer = bed; s.loop = true; const bq = ctx.createBiquadFilter(); bq.type = type; bq.frequency.value = f; bq.Q.value = q; const g = ctx.createGain(); g.gain.value = vol; const o = ctx.createOscillator(); o.frequency.value = rate; const og = ctx.createGain(); og.gain.value = depth; o.connect(og).connect(g.gain); o.start(); s.connect(bq).connect(g).connect(out); s.start(0, Math.random() * 4); };
  layer('lowpass', 300, 0.4, 0.022, 0.07, 0.010); layer('bandpass', 700, 1.2, 0.008, 0.19, 0.006);
  // crickets, far off
  for (const [f, beat, rest, vol] of [[4300, 23, 0.41, 0.0032], [3850, 19, 0.29, 0.0024]]) { const o = ctx.createOscillator(); o.frequency.value = f; const trill = ctx.createGain(); trill.gain.value = 0.5; const a = ctx.createOscillator(); a.frequency.value = beat; const ag = ctx.createGain(); ag.gain.value = 0.5; a.connect(ag).connect(trill.gain); const gate = ctx.createGain(); gate.gain.value = 0; const b = ctx.createOscillator(); b.frequency.value = rest; const bg = ctx.createGain(); bg.gain.value = vol; b.connect(bg).connect(gate.gain); o.connect(trill).connect(gate).connect(out); o.start(); a.start(); b.start(); }
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
const note = (i) => Math.max(0, Math.min(TOP, i));
export function pluck(i, vol = 0.5, when = 0) { if (!ready()) return; const q = strings[note(i)]; const s = ctx.createBufferSource(); s.buffer = q.buffer; s.playbackRate.value = q.rate; const g = ctx.createGain(); g.gain.value = vol * (1 + note(i) * 0.07); s.connect(g); g.connect(out); g.connect(wet); s.start(ctx.currentTime + when); }
function tone(f0, f1, dur, vol, when = 0) { if (!ready()) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
/** A flower's voice: the string, and water in a jar under it. */
export function flower(k, vol = 0.5, when = 0) { const f = SCALE[note(2 + k)]; pluck(2 + k, vol, when); tone(f * 2, f * 2, 1.5, 0.09 * vol, when); tone(f * 3, f * 3, 0.7, 0.03 * vol, when); }
export const drop = (v = 1) => { tone(520 + Math.random() * 160, 980, 0.09, 0.10 * v); tone(760, 1300, 0.07, 0.05 * v, 0.07); };
export function moon() { [7, 9].forEach((n, i) => pluck(n, 0.3, i * 0.13)); }
/** The last chord, slow enough to fall asleep in. */
export function lull() { [2, 4, 5, 7, 9, 5, 2].forEach((n, i) => pluck(n, 0.42 - i * 0.04, i * 0.36)); }
