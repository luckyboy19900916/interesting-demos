// Everything heard here is made on the spot: a small snail, small friends, rain and crickets, and a slow tune of our own on a thumb piano.
const LOUD = 1.5;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let muted = false;
const N = (n) => 440 * 2 ** ((n - 69) / 12); const DEG = { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 8: 12, 9: 14, 10: 16 }; const KEY = 65;
const SONG = [[5, 3, 5], [6, 5, 3], [2, 3, 5], [3, 0, 0], [5, 6, 8], [6, 5, 3], [2, 5, 2], [1, 0, 0]]; const ROOT = [0, -3, -5, 0, 5, -3, -5, 0];
let wetRain = null; let dark = 0; let chirp = 0;

function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(3.4, (t) => Math.pow(1 - t, 2.4)); wet = ctx.createGain(); wet.gain.value = 0.40; wet.connect(room).connect(out); hiss = noise(2); tune = ctx.createGain(); tune.gain.value = 0.0001; tune.connect(out); tune.connect(wet);
  const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 320; f.Q.value = 0.6; const g = ctx.createGain(); g.gain.value = 0.020; s.connect(f).connect(g).connect(out); s.start(); for (const [w, k, to] of [[0.09, 110, f.frequency], [0.06, 0.008, g.gain]]) { const o = ctx.createOscillator(); o.frequency.value = w; const by = ctx.createGain(); by.gain.value = k; o.connect(by).connect(to); o.start(); }
  const r = ctx.createBufferSource(); r.buffer = hiss; r.loop = true; const h = ctx.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 1700; wetRain = ctx.createGain(); wetRain.gain.value = 0.0001; r.connect(h).connect(wetRain).connect(out); r.start();
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.005, into = out, wob = 0, deep = 0 } = {}) { if (!ready()) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); if (wob) { const l = ctx.createOscillator(); l.frequency.value = wob; const k = ctx.createGain(); k.gain.value = f * deep; l.connect(k).connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); } const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(into); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8, attack = 0.03) { if (!ready()) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 0.5, dur + 0.1); }
const bell = (n, vol, when = 0, dur = 1.6, into = out) => { const f = N(n); ring(f, dur, vol, when, { into }); ring(f * 2, dur * 0.6, vol * 0.3, when, { into }); ring(f * 4.07, dur * 0.2, vol * 0.12, when, { into }); };
const pluck = (n, vol, when, into) => { const f = N(n); ring(f, 1.3, vol, when, { into, attack: 0.004 }); ring(f * 2.01, 0.5, vol * 0.25, when, { into, attack: 0.004 }); ring(f * 5.4, 0.07, vol * 0.25, when, { into, attack: 0.002 }); };
const STEP = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
export const pop = () => ring(420, 0.18, 0.55, 0, { to: 900 });
export const crawl = (k = 1) => { puff(520, 0.34, 0.30 * k, 0, 1.2, 0.12); ring(150, 0.26, 0.30 * k, 0, { to: 230, attack: 0.08 }); };
export const rustle = () => { puff(3600, 0.5, 0.34, 0, 0.7, 0.2); puff(5200, 0.7, 0.20, 0.18, 0.7, 0.2); };
export const tip = () => { puff(1400, 0.10, 0.4, 0, 1.0); ring(300, 0.18, 0.4, 0, { to: 190, type: 'triangle' }); };
export const flip = () => { ring(260, 0.4, 0.34, 0, { to: 980, type: 'triangle', attack: 0.02 }); puff(900, 0.3, 0.25, 0.05, 0.6); };
export const hop = () => ring(420 + Math.random() * 60, 0.14, 0.62, 0, { to: 780, type: 'triangle' });
export const grow = (i) => { ring(150 + i * 60, 0.7, 0.42, 0, { to: 380 + i * 150, type: 'triangle', attack: 0.04, wob: 14, deep: 0.05 }); bell(KEY + 12 + STEP[i * 2], 0.06, 0.30); };
export const shrink = () => ring(620, 0.6, 0.35, 0, { to: 160, type: 'triangle', attack: 0.04, wob: 14, deep: 0.05 });
export const drip = () => ring(1100 + Math.random() * 500, 0.12, 0.26, 0, { to: 700 });
export const bells = () => [0, 4, 7, 12, 16].forEach((n, i) => bell(KEY + n, 0.06, i * 0.09));
export const glow = () => { [-12, -5, 0, 4, 7, 12, 16, 19].forEach((n, i) => bell(KEY + n, 0.055, i * 0.12, 2.6)); };
export const flower = (i) => bell(KEY + 12 + STEP[i % STEP.length] % 24, 0.060, 0, 0.9);
export const hush = () => puff(700, 2.2, 0.16, 0, 0.5, 0.9);
/** How hard it rains, and how dark it is (crickets), 0 to 1. */
export function rain(v) { if (wetRain) wetRain.gain.setTargetAtTime(Math.max(0.0001, v * 0.034), ctx.currentTime, 0.9); }
export function night(v) { dark = v; }
const VOICE = { snail: [[430, 620, 0.16, 'triangle'], [560, 760, 0.22, 'triangle']], wonder: [[430, 560, 0.18, 'triangle'], [520, 480, 0.30, 'triangle']], sleepy: [[520, 360, 0.5, 'triangle']], bug: [[900, 1300, 0.10, 'square'], [1100, 1500, 0.12, 'square'], [1300, 1000, 0.14, 'square']], help: [[1200, 800, 0.16, 'square'], [1150, 760, 0.20, 'square']], fly: [[1300, 1750, 0.18, 'sine'], [1750, 1400, 0.24, 'sine']], tree: [[196, 247, 0.42, 'triangle'], [247, 220, 0.55, 'triangle']] };
export const voice = (who, vol = null) => { let w = 0; for (const [a, b, d, type] of VOICE[who]) { ring(a, d + 0.08, vol ?? (type === 'square' ? 0.055 : who === 'tree' ? 0.19 : 0.22), w, { to: b, type, attack: 0.02, wob: type === 'sine' ? 22 : 0, deep: type === 'sine' ? 0.03 : 0 }); w += d + 0.05; } };
// ---- the tune -------------------------------------------------------------------------------------------------------------------------------------
let playing = 0; let next = 0; let bar = 0; const BEAT = 0.58;
/** 0: none. 1: only the bells, far off. 2: all of it. */
export function song(k) { if (k && !playing) { bar = 0; next = 0; } playing = k; }
/** Called every frame: writes the next bar. */
export function tick(vol = 0.62) {
  if (!ready()) return; if (dark > 0.4 && ctx.currentTime > chirp) { chirp = ctx.currentTime + 0.9 + Math.random() * 1.6; for (let i = 0; i < 3; i++) ring(4300, 0.05, 0.020 * dark, i * 0.07, { attack: 0.012 }); }
  tune.gain.setTargetAtTime(playing === 2 ? vol : playing ? vol * 0.7 : 0.0001, ctx.currentTime, 0.6); if (!playing) return; if (next < ctx.currentTime) next = ctx.currentTime + 0.3;
  while (next < ctx.currentTime + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.7)) { const t = next - ctx.currentTime; const r = ROOT[bar % 8]; const third = r === -3 ? 3 : 4; SONG[bar % 8].forEach((d, i) => { if (!d) return; const n = KEY + DEG[d]; pluck(n, 0.16, t + i * BEAT, tune); if (playing === 2) bell(n + 12, 0.04, t + i * BEAT, 1.6, tune); }); pluck(KEY - 24 + r, 0.20, t, tune); if (playing === 2) ring(N(KEY - 12 + r), BEAT * 3.1, 0.05, t, { type: 'triangle', attack: 0.3, into: tune }); for (const [i, n] of [[1, third], [2, 7]]) pluck(KEY - 12 + r + n, 0.07, t + i * BEAT, tune); if (playing === 2 && bar % 2) pluck(KEY + r + third, 0.05, t + 2.5 * BEAT, tune); next += BEAT * 3; bar++; }
}
