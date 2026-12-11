// Everything heard here is made on the spot: a music box with one tune of our own, played another way for each season, and the small noises of what goes on in the globe.
const LOUD = 1.5;
let ctx = null; let out = null; let wet = null; let hiss = null; let box = null; let muted = false;
const N = (n) => 440 * 2 ** ((n - 69) / 12);
const MAJOR = [0, 2, 4, 5, 7, 9, 11]; const MINOR = [0, 2, 3, 5, 7, 8, 10]; const DORIAN = [0, 2, 3, 5, 7, 9, 10];
// winter, spring, summer, autumn, and the winter that comes round again
const WAYS = [{ key: 74, mode: MINOR, beat: 0.72 }, { key: 76, mode: MAJOR, beat: 0.52 }, { key: 77, mode: MAJOR, beat: 0.60 }, { key: 72, mode: DORIAN, beat: 0.64 }, { key: 74, mode: MAJOR, beat: 0.66 }];
const TUNE = [[[5, 1], [3, .5], [5, .5], [6, 1], [5, 1]], [[3, 1], [2, .5], [3, .5], [1, 2]], [[2, 1], [3, .5], [2, .5], [5, 1], [3, 1]], [[2, 4]], [[5, 1], [3, .5], [5, .5], [8, 1], [6, 1]], [[5, 1], [3, .5], [5, .5], [2, 2]], [[3, 1], [5, .5], [3, .5], [2, 1], [-1, 1]], [[1, 4]]]; const ROOT = [1, 6, 2, 5, 6, 5, 2, 1];
const pitch = (way, d) => { const i = d > 0 ? d - 1 : d; return way.key + way.mode[((i % 7) + 7) % 7] + 12 * Math.floor(i / 7); };

function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(2.4, (t) => Math.pow(1 - t, 2.8)); wet = ctx.createGain(); wet.gain.value = 0.34; wet.connect(room).connect(out); hiss = noise(2); box = ctx.createGain(); box.gain.value = 0.0001; box.connect(out); box.connect(wet);
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.004, into = out } = {}) { if (!ready()) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(into); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8, attack = 0.03) { if (!ready()) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 0.5, dur + 0.1); }
/** One tooth of the music box. */
const tooth = (n, vol, when = 0, into = out) => { const f = N(n); ring(f, 1.5, vol, when, { into }); ring(f * 2, 0.8, vol * 0.4, when, { into }); ring(f * 5.3, 0.16, vol * 0.22, when, { into }); ring(f * 8.9, 0.05, vol * 0.18, when, { into }); };
export const bells = (n = 0) => [0, 2, 4, 7].forEach((d, i) => tooth(pitch(WAYS[n], 1 + d), 0.14, i * 0.09));
/** The globe is shaken, so hard. */
export const jingle = (k = 1) => { for (let i = 0; i < 3; i++) ring(2600 + Math.random() * 2600, 0.26, 0.07 * k, Math.random() * 0.09); puff(5200, 0.16, 0.2 * k); };
export const whirl = (n) => { puff(700, 2.2, 0.30, 0, 0.5, 1.0); puff(3000, 2.0, 0.12, 0.2, 0.6, 1.0); for (let i = 0; i < 12; i++) tooth(pitch(WAYS[n], 1 + i), 0.05 + i * 0.006, 0.25 + i * 0.085); };
export const hop = () => ring(260 + Math.random() * 40, 0.16, 0.34, 0, { to: 520, type: 'triangle' });
export const pop = () => ring(420, 0.18, 0.55, 0, { to: 900 });
export const dig = () => { for (let i = 0; i < 3; i++) puff(420, 0.18, 0.5, i * 0.16, 0.7); ring(200, 0.25, 0.22, 0.5, { to: 420 }); };
export const water = () => { puff(2400, 0.9, 0.20, 0, 0.5, 0.2); for (let i = 0; i < 7; i++) ring(500 + Math.random() * 700, 0.10, 0.09, 0.1 + i * 0.09, { to: 1300 + Math.random() * 500 }); };
export const grow = () => ring(300, 0.5, 0.26, 0, { to: 900, type: 'triangle', attack: 0.03 });
export const pull = (i) => { ring(130 + i * 26, 0.42, 0.28, 0, { to: 210 + i * 40, type: 'sawtooth', attack: 0.06 }); puff(350, 0.3, 0.4, 0, 0.7); };
export const uproot = () => { ring(220, 0.3, 0.45, 0, { to: 1100 }); puff(500, 0.4, 0.6, 0.02, 0.5); for (const [i, n] of [72, 76, 79, 84, 88].entries()) tooth(n, 0.14, 0.15 + i * 0.07); };
export const snow = (i = 0) => { puff(900, 0.22, 0.55, 0, 0.6); puff(2600, 0.2, 0.26, 0.03, 0.8); ring(150 + i * 45, 0.18, 0.30, 0, { to: 90 + i * 30 }); tooth(pitch(WAYS[4], 1 + i * 2), 0.14, 0.06); };
const VOICE = { glad: [[900, 1400, 0.09, 'triangle'], [1100, 1700, 0.12, 'triangle']], sad: [[900, 700, 0.22, 'triangle'], [760, 520, 0.36, 'triangle']], huh: [[800, 1250, 0.20, 'triangle']] };
export const voice = (who, vol = 0.18) => { let w = 0; for (const [a, b, d, type] of VOICE[who]) { ring(a, d + 0.06, vol, w, { to: b, type, attack: 0.02 }); w += d + 0.05; } };
// ---- the music box --------------------------------------------------------------------------------------------------------------------------
let way = -1; let next = 0; let bar = 0;
/** Which season's way of playing it; -1 for none. */
export function season(n) { if (n === way) return; way = n; bar = 0; next = 0; }
/** Called every frame: writes the next bar. */
export function tick(vol = 0.75) {
  if (!ready()) return; box.gain.setTargetAtTime(way >= 0 ? vol : 0.0001, ctx.currentTime, 0.4); if (way < 0) return; if (next < ctx.currentTime) next = ctx.currentTime + 0.4; const w = WAYS[way]; const B = w.beat;
  while (next < ctx.currentTime + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.6)) { const t = next - ctx.currentTime; let at = 0; for (const [d, l] of TUNE[bar % 8]) { tooth(pitch(w, d), 0.10, t + at * B, box); at += l; } const r = ROOT[bar % 8]; for (const [i, d] of [[0, r - 7], [1, r - 3], [2, r], [3, r - 3]]) tooth(pitch(w, d) - 12, i ? 0.035 : 0.06, t + i * B, box); next += 4 * B; bar++; }
}
