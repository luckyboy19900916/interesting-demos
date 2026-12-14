// Everything heard here is made on the spot: leaves in a soft wind, birds far off, three hungry chicks, their mother's call and her wings, the sun coming out, crickets after dark, and a slow tune of our own on something like a wooden flute, with a harp under it.
const LOUD = 1.5;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let muted = false;
const N = (n) => 440 * 2 ** ((n - 69) / 12); const KEY = 77;
/** The tune, in 3/4: [semitones above the key, beats]. Sixteen bars, a falling call like a bird's at the start. */
const MEL = [[7, 2], [4, 1], [5, 2], [2, 1], [4, 2], [0, 1], [2, 3],
  [0, 1], [2, 1], [4, 1], [5, 2], [9, 1], [7, 2], [4, 1], [7, 3],
  [9, 2], [7, 1], [5, 2], [4, 1], [2, 2], [7, 1], [4, 3],
  [5, 1], [4, 1], [2, 1], [0, 2], [4, 1], [2, 2], [-1, 1], [0, 3]];
/** The chord under each bar: the harp plays its root low, then the other two notes. */
const CH = ['I', 'ii', 'I', 'V', 'I', 'IV', 'I', 'V', 'IV', 'IV', 'V', 'I', 'ii', 'I', 'V', 'I'];
const CHORD = { I: [0, 4, 7], ii: [2, 5, 9], IV: [5, 9, 12], V: [-5, -1, 2] };
const TIMES = []; let LONG = 0; for (const [, d] of MEL) { TIMES.push(LONG); LONG += d; } LONG += 3;
const BEAT = 0.52;

function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC && !on) return;
  ctx = on || new AC(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(3.0, (t) => Math.pow(1 - t, 2.4)); wet = ctx.createGain(); wet.gain.value = 0.42; wet.connect(room).connect(out); hiss = noise(2); tune = ctx.createGain(); tune.gain.value = 0.0001; tune.connect(out); tune.connect(wet);
  // leaves high above in a soft wind
  const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.5; const g = ctx.createGain(); g.gain.value = 0.010; s.connect(f).connect(g).connect(out); s.start();
  for (const [w, k, to] of [[0.09, 260, f.frequency], [0.06, 0.006, g.gain]]) { const o = ctx.createOscillator(); o.frequency.value = w; const by = ctx.createGain(); by.gain.value = k; o.connect(by).connect(to); o.start(); }
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.005, into = out } = {}) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(into); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8, attack = 0.03, to = 0) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.1); }
/** A wooden flute: a breathy start, a held note with a slow waver, and a soft end. */
function flute(n, dur, vol, when = 0) {
  if (!ready()) return; const t = ctx.currentTime + when, f = N(n), o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
  o.frequency.setValueAtTime(f, t); l.frequency.value = 4.8; lg.gain.value = f * 0.005; l.connect(lg).connect(o.frequency);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.07); g.gain.setTargetAtTime(vol * 0.7, t + 0.1, dur * 0.4); g.gain.setTargetAtTime(0.0001, t + dur * 0.85, 0.08);
  o.connect(g); g.connect(tune); o.start(t); l.start(t); o.stop(t + dur + 0.5); l.stop(t + dur + 0.5);
  ring(f * 2, dur * 0.7, vol * 0.08, when, { into: tune, attack: 0.08 }); puff(f * 1.5, 0.10, vol * 0.5, when, 1.5, 0.015);
}
/** A plucked harp string. */
const harp = (n, vol, when = 0, into = tune) => { const f = N(n); ring(f * 1.004, 2.2, vol, when, { into, attack: 0.003, to: f }); ring(f * 2, 1.1, vol * 0.3, when, { into, attack: 0.003 }); ring(f * 3.01, 0.4, vol * 0.12, when, { into, attack: 0.002 }); };
export const pop = () => ring(520, 0.16, 0.30, 0, { to: 1000 });
/** Hungry chicks: thin high cheeps, a few each. */
export const cheep = (n = 3) => { for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const f = 3300 + Math.random() * 500 + i * 120; ring(f, 0.07, 0.10, i * 0.17 + j * 0.11 + Math.random() * 0.02, { to: f * 1.3, attack: 0.004 }); } };
/** The mother's call: two long falling whistles. */
export const call = (k = 1) => { ring(2400, 0.45, 0.13 * k, 0, { to: 1700, attack: 0.04 }); ring(2300, 0.5, 0.12 * k, 0.55, { to: 1500, attack: 0.04 }); };
/** Wingbeats, soft and low. */
export const wings = (n = 6) => { for (let i = 0; i < n; i++) puff(260, 0.16, 0.62 * (1 - i / n * 0.5), i * 0.28, 0.7, 0.03, 160); };
export const shine = () => { [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => harp(KEY - 12 + n, 0.034, i * 0.09, out)); puff(4000, 1.6, 0.05, 0, 0.8, 0.6, 7000); };
export const land = () => { puff(1500, 0.25, 0.26, 0, 0.9, 0.01); ring(170, 0.16, 0.20, 0.02, { to: 120, type: 'triangle', attack: 0.004 }); for (let i = 0; i < 6; i++) puff(3000 + Math.random() * 2000, 0.07, 0.08, 0.05 + i * 0.05, 1.4, 0.01); };
/** A beakful: a peck, a happy cheep and a gulp. */
export const feed = (k = 0) => { ring(1800, 0.04, 0.22, 0, { attack: 0.002, type: 'triangle' }); for (let j = 0; j < 2; j++) ring(3800 + k * 200, 0.09, 0.12, 0.1 + j * 0.12, { to: 4600 + k * 200, attack: 0.005 }); ring(600, 0.10, 0.14, 0.4, { to: 300, type: 'triangle', attack: 0.01 }); };
/** Wings spread over the nest. */
export const hush = () => { puff(500, 1.0, 0.22, 0, 0.5, 0.3, 300); [0, 7, 12, 16].forEach((n, i) => harp(KEY - 24 + n, 0.05, 0.2 + i * 0.12, out)); };
export const chime = () => [0, 4, 7, 12, 16].forEach((n, i) => harp(KEY + n, 0.05, i * 0.11, out));
// ---- far-off birds by day, crickets by night, and the tune -----------------------------------------------------------------------------------------------
let night = 0; let chirpAt = 0; let birdAt = 2;
export function dark(k) { night = k; }
let parts = 0; let start = 0; let note = 0; let bar = 0;
/** 0: nothing (it fades away). 1: the flute. 2: and the harp's low notes. 3: and the rest of each chord. */
export function song(k) { if (k && !parts) { start = 0; note = 0; bar = 0; } parts = k; }
/** Called every frame: writes what is to be heard in the next moment. */
export function tick(vol = 0.42) {
  if (!ready()) return; const now = ctx.currentTime; const ahead = now + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.6);
  if (night > 0.4 && now > chirpAt - 0.6) { chirpAt = Math.max(chirpAt, now) + 0.6 + Math.random() * 1.4; const t = chirpAt - now; for (let i = 0; i < 3; i++) ring(4300 + Math.random() * 300, 0.035, 0.035 * night, t + i * 0.06, { attack: 0.004 }); }
  if (night < 0.3 && now > birdAt - 0.6) { birdAt = Math.max(birdAt, now) + 3 + Math.random() * 4; const t = birdAt - now, f = 1900 + Math.random() * 1200; for (let i = 0; i < 4; i++) ring(f * [1, 1.12, 0.94, 1.2][i], 0.12, 0.022, t + i * 0.13, { to: f * 1.1, attack: 0.02 }); }
  tune.gain.setTargetAtTime(parts ? vol : 0.0001, now, parts ? 0.4 : 1.2); if (!parts) return;
  if (!start) { start = now + 0.2; note = 0; bar = 0; } const atB = (i) => Math.floor(i / MEL.length) * LONG + TIMES[i % MEL.length]; const lag = now - (start + atB(note) * BEAT); if (lag > 0.4) start += lag + 0.1;
  const t0 = (b) => start + b * BEAT; const at = (b) => Math.max(0, t0(b) - now); const barAt = (i) => Math.floor(i / 16) * LONG + (i % 16) * 3;
  while (t0(atB(note)) <= ahead) { const [n, d] = MEL[note % MEL.length]; flute(KEY + n, d * BEAT * 0.95, 0.14, at(atB(note))); note++; }
  while (t0(barAt(bar)) <= ahead) { const c = CHORD[CH[bar % 16]]; if (parts > 1) harp(KEY - 24 + c[0], 0.12, at(barAt(bar))); if (parts > 2) for (const b of [1, 2]) { harp(KEY - 12 + c[1], 0.045, at(barAt(bar) + b)); harp(KEY - 12 + c[2], 0.04, at(barAt(bar) + b)); } bar++; }
}
