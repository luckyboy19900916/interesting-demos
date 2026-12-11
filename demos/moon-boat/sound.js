// Everything heard here is made on the spot: the river, small voices, and the old tune that the drops of light play one note at a time ("Ah! vous dirai-je, maman", of 1761).
const LOUD = 1.7;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let bed = null; let muted = false;
const N = (n) => 440 * 2 ** ((n - 69) / 12);
const LINE = [[0, 0, 7, 7, 9, 9, 7], [5, 5, 4, 4, 2, 2, 0], [7, 7, 5, 5, 4, 4, 2]]; export const TUNE = [0, 1, 2, 2, 0, 1].flatMap((i) => LINE[i]);
const BASS = [[0, 0, 0, 0, 5, 5, 0], [5, 5, 0, 0, 7, 7, 0], [0, 0, 5, 5, 0, 0, 7]]; const UNDER = [0, 1, 2, 2, 0, 1].flatMap((i) => BASS[i]);

function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(2.8, (t) => Math.pow(1 - t, 2.6)); wet = ctx.createGain(); wet.gain.value = 0.36; wet.connect(room).connect(out); hiss = noise(2); tune = ctx.createGain(); tune.gain.value = 0.0001; tune.connect(out); tune.connect(wet);
  bed = ctx.createGain(); bed.gain.value = 1; bed.connect(out); const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 0.5; const g = ctx.createGain(); g.gain.value = 0.020; s.connect(f).connect(g).connect(bed); s.start(); const slow = ctx.createOscillator(); slow.frequency.value = 0.13; const by = ctx.createGain(); by.gain.value = 180; slow.connect(by).connect(f.frequency); slow.start();
  for (const [n, v, w] of [[48, 0.013, 0.07], [55, 0.010, 0.11], [64, 0.005, 0.09]]) { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = N(n); const h = ctx.createGain(); h.gain.value = v; const l = ctx.createOscillator(); l.frequency.value = w; const k = ctx.createGain(); k.gain.value = v * 0.6; l.connect(k).connect(h.gain); l.start(); o.connect(h); h.connect(bed); h.connect(wet); o.start(); }
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.005, dry = true, into = out } = {}) { if (!ready()) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); if (dry) g.connect(into ?? out); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8, attack = 0.03) { if (!ready()) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 0.5, dur + 0.1); }
const bell = (n, vol, when = 0, dur = 1.5, into) => { const f = N(n); ring(f, dur, vol, when, { into }); ring(f * 2, dur * 0.6, vol * 0.3, when, { into }); ring(f * 4.07, dur * 0.25, vol * 0.14, when, { into }); };
export const bells = (notes, gap = 0.1, vol = 0.14) => notes.forEach((n, i) => bell(n, vol, i * gap));
/** The next note of the tune. */
export const note = (i) => { const n = TUNE[i % 42]; bell(72 + n, 0.17, 0, 1.6); ring(N(72 + n), 0.12, 0.035, 0, { type: 'square' }); if (i % 2 === 0 || i % 7 === 6) ring(N(48 + UNDER[i % 42]), 1.3, 0.10, 0, { type: 'triangle', attack: 0.02 }); };
export const pop = () => ring(420, 0.16, 0.4, 0, { to: 900 });
export const light = (i = 0) => { puff(1800, 0.3, 0.10); bells([[60, 67, 76], [62, 69, 77], [64, 72, 79], [65, 72, 81]][i % 4], 0.07, 0.10); };
export const fall = () => ring(1500, 1.3, 0.11, 0, { to: 260, type: 'triangle', attack: 0.05 });
export const splash = () => { puff(700, 0.9, 0.5, 0, 0.5); puff(2600, 0.5, 0.22, 0.03, 0.6); ring(150, 0.3, 0.3, 0, { to: 60 }); for (let i = 0; i < 6; i++) ring(700 + Math.random() * 700, 0.12, 0.08, 0.15 + i * 0.07, { to: 1400 }); };
export const plop = () => { ring(380, 0.14, 0.16, 0, { to: 760 }); puff(900, 0.12, 0.08); };
export const hop = () => ring(300, 0.2, 0.2, 0, { to: 640, type: 'triangle' });
export const gift = () => bells([76, 79, 84, 88, 91], 0.08, 0.10);
export const niche = (i) => { bells([[72, 76, 79], [74, 77, 81], [76, 79, 84]][i % 3], 0.05, 0.13); };
export const open = () => { [48, 55, 60, 64, 67, 72, 76, 79, 84].forEach((n, i) => bell(n, 0.10, i * 0.09, 2.2)); puff(500, 1.8, 0.16, 0, 0.5, 0.8); };
export const whoosh = () => { puff(900, 1.4, 0.34, 0, 0.5, 0.9); ring(300, 1.2, 0.10, 0, { to: 1400, attack: 0.6 }); };
export const rumble = () => { for (let i = 0; i < 5; i++) { ring(70 - i * 3, 0.5, 0.26, i * 0.2, { type: 'triangle', attack: 0.08 }); puff(240, 0.5, 0.2, i * 0.2); } };
const VOICE = { frog: [[190, 120, 0.12, 'sawtooth'], [210, 130, 0.22, 'sawtooth']], turtle: [[150, 190, 0.3, 'triangle'], [180, 120, 0.5, 'triangle']], mush: [[880, 1300, 0.10, 'triangle']], wizard: [[560, 820, 0.12, 'triangle'], [700, 900, 0.16, 'triangle']], moon: [[500, 420, 0.3, 'sine'], [420, 330, 0.5, 'sine']], snore: [[150, 95, 0.55, 'triangle']] };
export const voice = (who, vol = 0.14, up = 1) => { let w = 0; for (const [a, b, d, type] of VOICE[who]) { ring(a * up, d + 0.06, vol, w, { to: b * up, type, attack: 0.02 }); w += d + 0.05; } };
// ---- the whole tune, for the end -----------------------------------------------------------------------------------------------------------
let playing = false; let next = 0; let at = 0; const BEAT = 0.62;
export function lullaby(on) { playing = on; if (on) at = 0; next = 0; }
/** Called every frame: writes the next few notes. */
export function tick(vol = 0.9) {
  if (!ready()) return; tune.gain.setTargetAtTime(playing ? vol : 0.0001, ctx.currentTime, 0.5); if (!playing) return; if (next < ctx.currentTime) next = ctx.currentTime + 0.15;
  while (next < ctx.currentTime + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.5)) { const w = next - ctx.currentTime; const i = at % 42; const long = i % 7 === 6; bell(72 + TUNE[i], 0.11, w, 1.8, tune); const c = 48 + UNDER[i]; for (const [j, k] of (long ? [[0, 0], [0.5, 7], [1, 12], [1.5, 16]] : [[0, 0], [0.5, 12 + 4 * (i % 2)]])) ring(N(c + k), 1.0, 0.05, w + j * BEAT, { type: 'triangle', attack: 0.02, into: tune }); next += BEAT * (long ? 2 : 1); at++; }
}
