// Everything heard here is made on the spot: wind, blades on ice, small voices, and a little waltz of our own that the frost flowers play one note at a time.
const LOUD = 1.5;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let blade = null; let bladeF = null; let muted = false;
const N = (n) => 440 * 2 ** ((n - 69) / 12); const D = { 1: 0, 2: 2, 3: 4, 5: 7, 6: 9, 8: 12, 9: 14, 10: 16 }; const KEY = 74;
const WALTZ = [5, 3, 5, 6, 5, 3, 3, 5, 6, 8, 6, 5, 8, 9, 10, 9, 8, 6, 5, 6, 5, 3, 2, 1].map((d) => D[d]); const CHORD = [[0, 4, 7], [-3, 0, 4], [0, 4, 7], [5, 9, 12], [0, 4, 7], [2, 5, 9], [7, 11, 14], [0, 4, 7]];
/** What each ring of flowers plays. */
const SONGS = [[5, 3, 5, 6, 5, 3, 2, 3, 2, 1], [3, 5, 6, 8, 6, 5, 3, 5, 2, 1], [8, 9, 10, 9, 8, 6, 5, 6, 8, 6, 5, 8]].map((s) => s.map((d) => D[d])).concat([WALTZ]);

function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(3.2, (t) => Math.pow(1 - t, 2.4)); wet = ctx.createGain(); wet.gain.value = 0.42; wet.connect(room).connect(out); hiss = noise(2); tune = ctx.createGain(); tune.gain.value = 0.0001; tune.connect(out); tune.connect(wet);
  const loop = (f0, q, vol) => { const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = f0; f.Q.value = q; const g = ctx.createGain(); g.gain.value = vol; s.connect(f).connect(g).connect(out); s.start(); return [f, g]; };
  const [wf, wg] = loop(420, 0.7, 0.020); for (const [f, k, to] of [[0.11, 190, wf.frequency], [0.07, 0.010, wg.gain]]) { const o = ctx.createOscillator(); o.frequency.value = f; const by = ctx.createGain(); by.gain.value = k; o.connect(by).connect(to); o.start(); }
  [bladeF, blade] = loop(2600, 1.4, 0.0001);
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.005, into = out, through = null } = {}) { if (!ready()) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); if (through) { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = through; b.Q.value = 1.6; o.connect(b).connect(g); } else o.connect(g); g.connect(into); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8, attack = 0.03) { if (!ready()) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 0.5, dur + 0.1); }
/** Glass: what the frost flowers sound like. */
const glass = (n, vol, when = 0, dur = 1.8, into = out) => { const f = N(n); ring(f, dur, vol, when, { into }); ring(f * 2.0, dur * 0.7, vol * 0.35, when, { into }); ring(f * 3.01, dur * 0.35, vol * 0.16, when, { into }); ring(f * 5.4, dur * 0.12, vol * 0.10, when, { into }); };
/** The `i`th note of ring number `r`. */
export const note = (r, i) => { const s = SONGS[r]; const n = s[i % s.length]; glass(KEY + n, 0.17); if (i % 3 === 0) ring(N(KEY - 24 + (CHORD[Math.floor(i / 3) % 8][0])), 1.6, 0.12, 0, { type: 'triangle', attack: 0.02 }); };
/** How fast the blades go, 0 to 1. */
export function skate(v, turn = 0) { if (!ready()) return; blade.gain.setTargetAtTime(0.0001 + v * v * (0.075 + 0.05 * Math.abs(turn)), ctx.currentTime, 0.08); bladeF.frequency.setTargetAtTime(1700 + 1400 * v, ctx.currentTime, 0.1); }
export const done = (r) => { [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => glass(KEY - 12 + n + (r === 3 ? 0 : 0), 0.11, i * 0.07, 2.2)); puff(3200, 0.8, 0.07, 0, 0.6, 0.3); };
export const lamp = () => { [-12, -5, 0, 4, 7, 12, 16, 19, 24].forEach((n, i) => glass(KEY - 12 + n, 0.11, i * 0.11, 3)); ring(N(KEY - 36), 3.4, 0.22, 0, { type: 'triangle', attack: 0.6 }); puff(500, 2.2, 0.18, 0, 0.5, 1.0); };
export const fall = () => ring(1300, 1.4, 0.10, 0, { to: 300, type: 'triangle', attack: 0.05 });
export const shoot = () => { ring(2400, 1.1, 0.06, 0, { to: 700, attack: 0.05 }); puff(4200, 1.0, 0.06, 0, 1, 0.5); };
export const thump = () => { puff(500, 0.35, 0.7, 0, 0.5); puff(2400, 0.4, 0.26, 0.02, 0.6); ring(130, 0.22, 0.3, 0, { to: 60 }); };
export const clink = () => { for (let i = 0; i < 4; i++) ring(1800 + Math.random() * 1900, 0.3, 0.07, i * 0.05); puff(5000, 0.2, 0.12); };
export const splash = () => { for (let i = 0; i < 7; i++) ring(340 + Math.random() * 420, 0.14, 0.12, i * 0.08, { to: 900 + Math.random() * 500 }); };
export const flap = () => { for (let i = 0; i < 4; i++) puff(380, 0.22, 0.30, i * 0.24, 0.6, 0.08); };
export const honk = (n = 2, vol = 0.24, far = 0) => { for (let i = 0; i < n; i++) { const f = 300 + Math.random() * 50; const w = i * (0.36 + Math.random() * 0.12); ring(f, 0.16, vol, w, { to: f * 1.25, type: 'sawtooth', attack: 0.02, through: far ? 600 : 1000 }); ring(f * 1.25, 0.22, vol, w + 0.12, { to: f * 0.8, type: 'sawtooth', attack: 0.02, through: far ? 600 : 1000 }); } };
const VOICE = { peep: [[1500, 2100, 0.09, 'triangle'], [1700, 2300, 0.10, 'triangle']], sad: [[1700, 1200, 0.22, 'triangle'], [1500, 950, 0.34, 'triangle']], fox: [[620, 980, 0.10, 'sawtooth'], [700, 420, 0.16, 'sawtooth']], snore: [[170, 110, 0.6, 'triangle']], girl: [[620, 880, 0.12, 'triangle'], [760, 980, 0.16, 'triangle']] };
export const voice = (who, vol = 0.2, up = 1) => { let w = 0; for (const [a, b, d, type] of VOICE[who]) { ring(a * up, d + 0.06, vol, w, { to: b * up, type, attack: 0.02, through: type === 'sawtooth' ? 900 : null }); w += d + 0.05; } };
// ---- the waltz, played through, for the end
let playing = false; let next = 0; let bar = 0; const BEAT = 0.46;
export function waltz(on) { playing = on; if (on) bar = 0; next = 0; }
/** Called every frame: writes the next bar. */
export function tick(vol = 0.9) {
  if (!ready()) return; tune.gain.setTargetAtTime(playing ? vol : 0.0001, ctx.currentTime, 0.6); if (!playing) return; if (next < ctx.currentTime) next = ctx.currentTime + 0.2;
  while (next < ctx.currentTime + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.6)) { const w = next - ctx.currentTime; const b = bar % 8; const c = CHORD[b]; const high = Math.floor(bar / 8) % 2 * 0; for (let i = 0; i < 3; i++) glass(KEY + high + WALTZ[b * 3 + i], i ? 0.09 : 0.12, w + i * BEAT, i === 2 ? 1.6 : 1.3, tune); ring(N(KEY - 24 + c[0]), BEAT * 2.6, 0.12, w, { type: 'triangle', attack: 0.02, into: tune }); for (const i of [1, 2]) for (const n of [c[1], c[2]]) ring(N(KEY - 12 + n), BEAT * 1.2, 0.035, w + i * BEAT, { type: 'triangle', attack: 0.02, into: tune }); next += BEAT * 3; bar++; }
}
