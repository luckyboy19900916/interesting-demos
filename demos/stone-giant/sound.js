// Everything heard here is made on the spot: a clock, stone moving, a bird, a very large sneeze, and a music box. It knows one tune, the one that asks who is still asleep (“Frère Jacques”, long in the public domain), and gets back a line of it with every wheel.
const LOUD = 1.5;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let muted = false;
const N = (n) => 440 * 2 ** ((n - 69) / 12); const DEG = { '-5': -5, 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11, 8: 12 }; const KEY = 72;
const A1 = [[1, 1], [2, 1], [3, 1], [1, 1]]; const A2 = [[3, 1], [4, 1], [5, 2]]; const A3 = [[5, 0.5], [6, 0.5], [5, 0.5], [4, 0.5], [3, 1], [1, 1]]; const A4 = [[1, 1], [-5, 1], [1, 2]]; const TUNE = [A1, A1, A2, A2, A3, A3, A4, A4];

function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(2.8, (t) => Math.pow(1 - t, 2.6)); wet = ctx.createGain(); wet.gain.value = 0.34; wet.connect(room).connect(out); hiss = noise(2); tune = ctx.createGain(); tune.gain.value = 0.0001; tune.connect(out); tune.connect(wet);
  const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 0.5; const g = ctx.createGain(); g.gain.value = 0.014; s.connect(f).connect(g).connect(out); s.start(); for (const [w, k, to] of [[0.08, 140, f.frequency], [0.05, 0.006, g.gain]]) { const o = ctx.createOscillator(); o.frequency.value = w; const by = ctx.createGain(); by.gain.value = k; o.connect(by).connect(to); o.start(); }
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.005, into = out, wob = 0, deep = 0, low = 0 } = {}) { if (!ready()) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); if (wob) { const l = ctx.createOscillator(); l.frequency.value = wob; const k = ctx.createGain(); k.gain.value = f * deep; l.connect(k).connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); } const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); if (low) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = low; b.Q.value = 2; o.connect(b).connect(g); } else o.connect(g); g.connect(into); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8, attack = 0.03, to = 0) { if (!ready()) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.1); }
const tine = (n, vol, when = 0, dur = 1.5, into = out) => { const f = N(n); ring(f, dur, vol, when, { into, attack: 0.003 }); ring(f * 3.01, dur * 0.4, vol * 0.22, when, { into, attack: 0.003 }); ring(f * 6.27, 0.12, vol * 0.18, when, { into, attack: 0.002 }); };
export const pop = () => ring(420, 0.18, 0.45, 0, { to: 900 });
export const hop = () => ring(300 + Math.random() * 60, 0.15, 0.45, 0, { to: 600, type: 'triangle' });
export const tock = (k) => { ring(k ? 1500 : 1150, 0.09, 0.42, 0, { type: 'triangle', attack: 0.002 }); puff(k ? 3200 : 2400, 0.06, 0.9, 0, 1.5, 0.003); };
export const boing = (k = 0) => { ring(180 + k * 50, 0.6, 0.36, 0, { to: 520 + k * 90, type: 'triangle', attack: 0.01, wob: 16, deep: 0.06 }); tine(KEY + 12 + k * 4, 0.12); };
export const whee = () => { puff(800, 0.6, 0.22, 0, 0.6, 0.2); ring(420, 0.5, 0.12, 0, { to: 820, type: 'triangle', attack: 0.06 }); };
export const clunk = () => { ring(190, 0.22, 0.6, 0, { to: 120, type: 'triangle', attack: 0.002 }); puff(1800, 0.08, 0.7, 0, 1, 0.003); ring(760, 0.5, 0.14, 0.02, { type: 'triangle' }); ring(1140, 0.4, 0.08, 0.02); };
export const rustle = () => { puff(3200, 0.5, 0.42, 0, 0.7, 0.15); puff(4600, 0.6, 0.26, 0.16, 0.7, 0.2); };
export const thump = (k = 1) => { puff(380, 0.28, 0.7 * k, 0, 0.6); ring(130, 0.24, 0.7 * k, 0, { to: 60 }); };
/** Stone, dragged over stone. */
export const grind = (s = 1.4, v = 1) => { v *= 0.7; for (let i = 0; i < s * 9; i++) puff(150 + Math.random() * 240, 0.18, v * (0.35 + Math.random() * 0.35), i / 9 + Math.random() * 0.05, 1.2); ring(62, s, 0.4 * v, 0, { type: 'sawtooth', attack: 0.2, wob: 11, deep: 0.1, low: 420 }); };
export const ratchet = (s = 1) => { const n = Math.round(s * 12); for (let i = 0; i < n; i++) { const w = i / n * s; puff(2600, 0.04, 0.7, w, 2, 0.002); ring(480 + i * 14, 0.06, 0.28, w, { type: 'triangle', attack: 0.002 }); } };
export const slide = () => { puff(900, 1.3, 0.4, 0, 1.2, 0.4, 400); ring(900, 1.2, 0.07, 0, { to: 320, type: 'triangle', attack: 0.1 }); };
export const chirp = () => { for (let i = 0; i < 3; i++) ring(2300 + i * 180, 0.12, 0.12, i * 0.14, { to: 3100, attack: 0.02 }); };
export const flap = () => { for (let i = 0; i < 6; i++) puff(1100, 0.08, 0.28, i * 0.1, 0.8, 0.02); };
export const bells = () => [0, 4, 7, 12].forEach((n, i) => tine(KEY + 12 + n, 0.10, 0.2 + i * 0.09));
/** One, two, three, up the first notes of the tune. */
export const count = (n) => { const k = KEY + [0, 0, 2, 4][n]; tine(k, 0.22); tine(k + 12, 0.09, 0.02); };
/** The music box stopping: the notes come later and later, and flatter. */
export const rundown = () => [[7, 0], [5, 0.5], [4, 1.1], [2, 1.9], [0, 2.9]].forEach(([n, w], i) => tine(KEY + n - i * 0.22, 0.15 - i * 0.015, w));
const GIANT = { snore: [[70, 92, 1.5, 0.16]], hum: [[100, 130, 0.6, 0.34], [130, 96, 0.8, 0.34]], yawn: [[92, 170, 1.0, 0.36], [165, 78, 1.1, 0.36]], hello: [[120, 150, 0.3, 0.4], [150, 120, 0.3, 0.4], [128, 168, 0.45, 0.4]], laugh: [[170, 130, 0.22, 0.4], [165, 126, 0.22, 0.4], [160, 120, 0.24, 0.4], [150, 108, 0.36, 0.4]], ah: [[110, 190, 1.1, 0.34]] };
/** The giant's voice: deep, and with enough above it to come out of a telephone. */
export const giant = (what, k = 1) => { let w = 0; k *= 0.78; for (const [a, b, d, v] of GIANT[what]) { ring(a, d, v * k, w, { to: b, type: 'sawtooth', attack: d * 0.25, low: 640 }); ring(a * 2, d, v * k * 0.3, w, { to: b * 2, type: 'triangle', attack: d * 0.25 }); w += d * 0.9; } if (what === 'snore') puff(420, 1.4, 0.16 * k, 0, 1, 0.8, 800); };
export const sneeze = () => { puff(700, 1.0, 1.4, 0, 0.5, 0.02, 2600); ring(240, 0.5, 0.5, 0, { to: 90, type: 'sawtooth', attack: 0.01, low: 900 }); thump(1.1); rustle(); };
const VOICE = { kid: [[420, 560, 0.14], [520, 720, 0.20]], oh: [[620, 400, 0.45]], yay: [[480, 640, 0.14], [640, 860, 0.26]] };
export const voice = (who, vol = 0.30) => { let w = 0; for (const [a, b, d] of VOICE[who]) { ring(a, d + 0.08, vol, w, { to: b, type: 'triangle', attack: 0.02 }); w += d + 0.05; } };
// ---- the tune -------------------------------------------------------------------------------------------------------------------------------------
let playing = 0; let next = 0; let bar = 0; let round = false;
/** 0: nothing. 1 to 4: as many of its four lines as it has got back. `k` 5: all of them, and a second voice two bars behind. */
export function song(k) { if (k && k !== playing) { bar = 0; next = 0; } playing = Math.min(4, k); round = k > 4; }
/** Called every frame: writes the next bar. */
export function tick(vol = 0.34) {
  if (!ready()) return; tune.gain.setTargetAtTime(playing ? vol : 0.0001, ctx.currentTime, playing ? 0.4 : 0.15); if (!playing) return; if (next < ctx.currentTime) next = ctx.currentTime + 0.3; const BEAT = playing < 4 ? 0.56 : 0.48;
  while (next < ctx.currentTime + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.7)) { const t = next - ctx.currentTime; const b = bar % 8; const lay = (bars, vol2, up) => { let w = 0; for (const [d, n] of bars) { tine(KEY + up + DEG[d], vol2, t + w * BEAT, 1.5, tune); w += n; } }; if (b < playing * 2) { lay(TUNE[b], 0.26, 0); tine(KEY - 24, 0.16, t, 1.8, tune); tine(KEY - 17, 0.10, t + 2 * BEAT, 1.4, tune); if (round) for (const i of [1, 3]) tine(KEY - 12 + 4, 0.06, t + i * BEAT, 0.8, tune); } if (round && bar >= 2) lay(TUNE[(b + 6) % 8], 0.11, 12); next += BEAT * 4; bar++; }
}
