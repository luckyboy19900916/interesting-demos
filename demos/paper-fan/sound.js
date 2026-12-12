// Everything heard here is made on the spot: a music box, its key, water, a knock at a door, and crickets after dark. The music box plays “茉莉花” (Jasmine Flower), a folk song of Jiangsu that was already printed in a book in 1804: long in the public domain. It plays as fast as it is wound and turned, and slows to a stop as the spring runs down.
const LOUD = 1.5;
let ctx = null; let out = null; let wet = null; let hiss = null; let comb = null; let muted = false;
const N = (n) => 440 * 2 ** ((n - 69) / 12); const KEY = 76;
/** The tune, in 2/4: [semitones above the key, eighths]. Sixteen bars of four. */
const A = [[4, 2], [4, 1], [7, 0.5], [9, 0.5], [12, 1], [12, 0.5], [9, 0.5], [7, 1], [7, 0.5], [9, 0.5], [7, 4]];
const MEL = [...A, ...A,
  [7, 1], [7, 1], [7, 1], [4, 0.5], [7, 0.5], [9, 1], [9, 1], [7, 2],
  [4, 1], [2, 0.5], [4, 0.5], [7, 1], [4, 0.5], [2, 0.5], [0, 1], [0, 0.5], [2, 0.5], [0, 2],
  [4, 0.5], [2, 0.5], [0, 0.5], [4, 0.5], [2, 1.5], [4, 0.5], [7, 1], [9, 0.5], [12, 0.5], [7, 2],
  [2, 1], [4, 0.5], [7, 0.5], [2, 0.5], [4, 0.5], [0, 0.5], [-3, 0.5], [-5, 4],
  [-3, 1], [0, 0.5], [2, 0.5], [4, 1], [0, 0.5], [2, 0.5], [0, 0.5], [-3, 0.5], [-5, 3]];
/** What the low teeth of the comb play under each bar. */
const BASS = [0, -3, 0, 0, -3, 0, 0, -3, -5, 0, -5, 0, 2, -5, -3, -5]; const LONG = 64; const E8 = 0.27;
const TIMES = []; { let t = 0; for (const [, d] of MEL) { TIMES.push(t); t += d; } }

function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC && !on) return;
  ctx = on || new AC(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(2.2, (t) => Math.pow(1 - t, 3)); wet = ctx.createGain(); wet.gain.value = 0.32; wet.connect(room).connect(out); hiss = noise(2); comb = ctx.createGain(); comb.gain.value = 1; comb.connect(out); comb.connect(wet);
  // water, lapping at the stones
  const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 600; f.Q.value = 0.6; const g = ctx.createGain(); g.gain.value = 0.010; s.connect(f).connect(g).connect(out); s.start(); for (const [w, k, to] of [[0.11, 160, f.frequency], [0.07, 0.005, g.gain]]) { const o = ctx.createOscillator(); o.frequency.value = w; const by = ctx.createGain(); by.gain.value = k; o.connect(by).connect(to); o.start(); }
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.005, into = out, low = 0 } = {}) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); if (low) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = low; b.Q.value = 2; o.connect(b).connect(g); } else o.connect(g); g.connect(into); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8, attack = 0.03, to = 0) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.1); }
/** One tooth of a music box comb: a bright start that goes quickly, and a long clear ring under it. */
const tooth = (n, vol, when = 0, into = comb) => { const f = N(n); const dur = Math.max(0.9, 2.6 - (n - 60) * 0.045); ring(f, dur, vol, when, { into, attack: 0.002 }); ring(f * 1.003, dur * 0.8, vol * 0.35, when, { into, attack: 0.002 }); ring(f * 4.07, 0.16, vol * 0.30, when, { into, attack: 0.001 }); ring(f * 6.9, 0.05, vol * 0.18, when, { into, attack: 0.001 }); };
export const pop = () => ring(520, 0.16, 0.30, 0, { to: 1000 });
/** The key, being wound: the clicks of a ratchet. */
export const wind = (k = 0) => { for (let i = 0; i < 6; i++) { const t = i * 0.065; puff(3200 + Math.random() * 900, 0.03, 0.50, t, 3, 0.002); ring(1700 + k * 120, 0.03, 0.10, t, { attack: 0.001, type: 'triangle' }); } ring(240, 0.08, 0.10, 0.40, { to: 180 }); };
/** A turn of the box under a finger: a small soft tick. */
export const detent = () => { puff(2400, 0.025, 0.11, 0, 4, 0.002); };
export const ding = () => [0, 7, 12, 16].forEach((n, i) => tooth(KEY + n, 0.07, i * 0.07, out));
export const knock = () => { for (let i = 0; i < 3; i++) { ring(150, 0.10, 0.34, i * 0.24, { to: 95, type: 'triangle', attack: 0.002 }); puff(700, 0.07, 0.30, i * 0.24, 1.5, 0.002); } };
export const duck = () => { ring(640, 0.30, 0.24, 0, { to: 300, type: 'triangle', attack: 0.02 }); };
export const swish = () => { puff(500, 1.1, 0.32, 0, 0.6, 0.3, 1200); };
export const plop = () => { const f = 380 + Math.random() * 120; ring(f, 0.12, 0.40, 0, { to: f * 2.2, attack: 0.004 }); puff(1600, 0.14, 0.32, 0.01, 0.9, 0.004); };
export const giggle = () => { for (let i = 0; i < 3; i++) ring(880 + i * 60, 0.10, 0.15, i * 0.11, { to: 1250 + i * 60, attack: 0.01, type: 'triangle' }); };
export const pick = () => { puff(2000, 0.12, 0.16, 0, 1.2, 0.005); [12, 16, 19, 24].forEach((n, i) => tooth(KEY + n, 0.05, 0.05 + i * 0.06, out)); };
export const chime = () => [0, 4, 7, 12, 16].forEach((n, i) => tooth(KEY + n, 0.05, i * 0.09, out));
export const twinkle = () => [24, 31, 28, 36].forEach((n, i) => tooth(KEY + n - 12, 0.06, i * 0.14, out));
export const hum = () => { ring(220, 0.5, 0.10, 0, { to: 247, type: 'triangle', low: 900 }); ring(247, 0.6, 0.10, 0.45, { to: 196, type: 'triangle', low: 900 }); };
// ---- the music box ------------------------------------------------------------------------------------------------------------------------------------
let rate = 0; let pos = 0; let note = 0; let bar = 0; let last = 0; let night = 0; let chirp = 0;
/** How fast the comb is going: 0 is stopped, 1 is the tune as it should be. */
export function speed(r) { rate = Math.max(0, r); }
/** Back to the first note. */
export function again() { pos = 0; note = 0; bar = 0; }
export function dark(k) { night = k; }
/** Called every frame: writes what is to be heard in the next moment. */
export function tick() {
  if (!ready()) return; const now = ctx.currentTime; const dt = last ? Math.min(0.1, now - last) : 0; last = now;
  if (night > 0.5 && (chirp -= dt) < 0) { chirp = 0.9 + Math.random() * 1.6; const f = 4300 + Math.random() * 300; for (let i = 0; i < 3; i++) ring(f, 0.035, 0.018 * night, i * 0.06, { attack: 0.004 }); }
  if (rate < 0.002) return; pos += dt / E8 * rate; const ahead = ctx.startRendering ? ctx.length / ctx.sampleRate : 0.12; const reach = pos + ahead / E8 * rate;
  const at8 = (i) => Math.floor(i / MEL.length) * LONG + TIMES[i % MEL.length]; const when = (b) => Math.max(0, (b - pos) * E8 / Math.max(rate, 0.05));
  while (at8(note) < pos - 1) note++; while (bar * 4 < pos - 2) bar++; // a page put away and taken out again picks up where it was
  while (at8(note) <= reach) { const [n] = MEL[note % MEL.length]; tooth(KEY + n, 0.062 / Math.max(1, Math.sqrt(rate)), when(at8(note))); note++; }
  while (bar * 4 <= reach) { const r = BASS[bar % 16]; tooth(KEY - 12 + r, 0.032, when(bar * 4)); tooth(KEY - 12 + r + 7, 0.018, when(bar * 4 + 2)); bar++; }
}
/** Where in the tune the comb has got to, in eighths: for the notes that float up. */
export const beat = () => pos;
