// Everything heard here is made on the spot: a music box, a silk string, and the crackle of an old record.
const LOUD = 1.25;
let ctx = null; let out = null; let wet = null; let strings = null; let muted = false;
/** do re mi sol la do: one for each floor. */
export const SCALE = [261.63, 293.66, 329.63, 392, 440, 523.25];

function noise(seconds, shape = () => 1) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * shape(i / n); return b; }
/** A silk string, plucked and left to ring (Karplus-Strong). Its loop is a whole number of samples, so the last few cents are put right by the speed it is played at. */
function string(freq) {
  const sr = ctx.sampleRate; const n = Math.floor(sr * 3); const buffer = ctx.createBuffer(1, n, sr); const d = buffer.getChannelData(0); const N = Math.ceil(sr / freq + 0.5); const loop = new Float32Array(N); let low = 0; let mean = 0; let top = 1e-6;
  for (let i = 0; i < N; i++) { low += ((Math.random() * 2 - 1) - low) * 0.4; loop[i] = low; mean += low / N; }
  for (let i = 0; i < N; i++) { loop[i] -= mean; top = Math.max(top, Math.abs(loop[i])); }
  for (let i = 0; i < n; i++) { const a = i % N; const v = loop[a]; d[i] = v / top * 0.6 * Math.min(1, i / 40) * Math.min(1, (n - i) / (sr * 0.8)); loop[a] = 0.4987 * (v + loop[(a + 1) % N]); }
  return { buffer, rate: freq * (N - 0.5) / sr };
}
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(2.4, (t) => Math.pow(1 - t, 3)); wet = ctx.createGain(); wet.gain.value = 0.34; wet.connect(room).connect(out);
  strings = SCALE.map((f) => string(f / 2));
  // the record itself: a breath of hiss, and a tick of dust here and there
  const n = Math.floor(ctx.sampleRate * 7); const bed = ctx.createBuffer(1, n, ctx.sampleRate); const d = bed.getChannelData(0); let low = 0; for (let i = 0; i < n; i++) { low += ((Math.random() * 2 - 1) - low) * 0.25; d[i] = low * 0.012; } for (let k = 0; k < 46; k++) { const at = Math.floor(Math.random() * (n - 80)); const v = (0.02 + 0.07 * Math.random() ** 3) * (Math.random() < 0.5 ? -1 : 1); for (let i = 0; i < 50; i++) d[at + i] += v * Math.exp(-i / 9) * Math.cos(i * 0.9); }
  const s = ctx.createBufferSource(); s.buffer = bed; s.loop = true; const g = ctx.createGain(); g.gain.value = 0.30; s.connect(g).connect(out); s.start();
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
function ring(f, dur, vol, when) { const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.frequency.value = f; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
/** The music box: for the outer ring. */
export function tine(i, vol = 0.3, when = 0) { if (!ready()) return; const f = SCALE[i] * 2; ring(f, 1.5, vol, when); ring(f * 2, 0.8, vol * 0.22, when); ring(f * 4.02, 0.35, vol * 0.16, when); ring(f * 6.3, 0.12, vol * 0.10, when); }
/** The string: for the inner ring. */
export function pluck(i, vol = 0.6, when = 0) { if (!ready()) return; const q = strings[i]; const s = ctx.createBufferSource(); s.buffer = q.buffer; s.playbackRate.value = q.rate; const g = ctx.createGain(); g.gain.value = vol; s.connect(g); g.connect(out); g.connect(wet); s.start(ctx.currentTime + when); }
export function knock(up = true) { if (!ready()) return; const t = ctx.currentTime; const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(up ? 180 : 420, t); o.frequency.exponentialRampToValueAtTime(up ? 420 : 150, t + 0.12); const g = ctx.createGain(); g.gain.setValueAtTime(0.55, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18); o.connect(g).connect(out); o.start(t); o.stop(t + 0.2); }
export function flourish() { [0, 2, 3, 4, 5].forEach((n, i) => tine(n, 0.16, i * 0.09)); }
