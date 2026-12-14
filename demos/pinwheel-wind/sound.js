// Everything heard here is made on the spot: a still afternoon in the wood, birds, the wind in the leaves, a breath, an acorn and a pine cone dropping, a small hedgehog, crickets after dark, and a music box that the pinwheel turns. The tune is the first waltz of “The Blue Danube” (Johann Strauss II, 1866), long in the public domain. It plays as fast as the pinwheel spins, and slows to a stop when the wind dies down.
const LOUD = 1.5;
let ctx = null; let out = null; let wet = null; let hiss = null; let comb = null; let airG = null; let airF = null; let muted = false;
const N = (n) => 440 * 2 ** ((n - 69) / 12); const KEY = 65;
const R = null;
/** The tune, in 3/4: [semitones above the key, beats]; R is a rest. Six phrases of five bars, and an ending of eight. */
const UP = (a, b) => [[0, 1], [0, 1], [4, 1], [7, 3], [7, 3], [R, 1], [19, 1], [19, 1], [R, 1], [a, 1], [b, 1]];
const DOWN = (a, b) => [[-1, 1], [-1, 1], [2, 1], [9, 3], [9, 3], [R, 1], [21, 1], [21, 1], [R, 1], [a, 1], [b, 1]];
const HIGH = (a, b) => [[0, 1], [0, 1], [4, 1], [7, 1], [12, 2], [12, 3], [R, 1], [24, 1], [24, 1], [R, 1], [a, 1], [b, 1]];
const MEL = [...UP(16, 16), ...UP(17, 17), ...DOWN(17, 17), ...DOWN(16, 16), ...HIGH(19, 19), ...HIGH(21, 21),
  [2, 1], [2, 1], [5, 1], [9, 3], [9, 3], [R, 1], [11, 1], [12, 1], [19, 3], [16, 2], [14, 1], [12, 3], [R, 3]];
/** The chord under each bar, and what the low teeth play for it: the root, then the two notes of the "pah-pah". */
const CH = 'DDDDD' + 'DDDDA' + 'AAAAA' + 'AAAAD' + 'DDDDD' + 'DDDDG' + 'AAAADADD';
const CHORD = { D: [0, 4, 7], A: [-5, -1, 2], G: [-7, -3, 0] };
const BEAT = 0.34;
const TIMES = []; let LONG = 0; for (const [, d] of MEL) { TIMES.push(LONG); LONG += d; }

function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC && !on) return;
  ctx = on || new AC(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(2.4, (t) => Math.pow(1 - t, 3)); wet = ctx.createGain(); wet.gain.value = 0.30; wet.connect(room).connect(out); hiss = noise(2); comb = ctx.createGain(); comb.gain.value = 1; comb.connect(out); comb.connect(wet);
  // the wind in the trees: soft when still, a rushing when it blows
  const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; airF = ctx.createBiquadFilter(); airF.type = 'bandpass'; airF.frequency.value = 420; airF.Q.value = 0.6; airG = ctx.createGain(); airG.gain.value = 0.004; s.connect(airF).connect(airG).connect(out); s.start();
  const o = ctx.createOscillator(); o.frequency.value = 0.13; const by = ctx.createGain(); by.gain.value = 0.003; o.connect(by).connect(airG.gain); o.start();
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.005, into = out } = {}) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(into); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8, attack = 0.03, to = 0) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.1); }
/** One tooth of a music box comb: a bright start that goes quickly, and a long clear ring under it. */
const tooth = (n, vol, when = 0, into = comb) => { const f = N(n); const dur = Math.max(0.9, 2.6 - (n - 60) * 0.045); ring(f, dur, vol, when, { into, attack: 0.002 }); ring(f * 1.003, dur * 0.8, vol * 0.35, when, { into, attack: 0.002 }); ring(f * 4.07, 0.16, vol * 0.30, when, { into, attack: 0.001 }); ring(f * 6.9, 0.05, vol * 0.18, when, { into, attack: 0.001 }); };
export const pop = () => ring(520, 0.16, 0.30, 0, { to: 1000 });
/** A breath on the pinwheel. */
export const blow = (k = 1) => { puff(900, 0.9, 0.34 * k, 0, 0.5, 0.15, 500); puff(2600, 0.5, 0.10 * k, 0.02, 0.7, 0.1, 1800); };
/** Leaves, shaken. */
export const rustle = (k = 1) => { for (let i = 0; i < 16; i++) puff(2600 + Math.random() * 2600, 0.09, 0.20 * k, i * 0.06 + Math.random() * 0.03, 1.4, 0.01); };
/** An acorn or a pine cone landing, a little less each bounce. */
export const tok = (kind, n = 0) => { const k = 1 / (1 + n * 1.4); if (kind === 'acorn') { ring(1500, 0.06, 0.50 * k, 0, { to: 1150, attack: 0.002 }); ring(720, 0.08, 0.36 * k, 0, { type: 'triangle', attack: 0.002 }); } else { ring(520, 0.09, 0.55 * k, 0, { to: 380, type: 'triangle', attack: 0.002 }); puff(1800, 0.12, 0.28 * k, 0, 1.2, 0.004); } };
export const squeak = () => { ring(1250, 0.09, 0.16, 0, { to: 1650, type: 'triangle', attack: 0.01 }); ring(1350, 0.10, 0.14, 0.13, { to: 1800, type: 'triangle', attack: 0.01 }); };
export const hop = () => ring(340 + Math.random() * 80, 0.12, 0.45, 0, { to: 620, type: 'triangle' });
/** The wind arriving down the path. */
export const whoosh = () => { puff(420, 2.6, 0.30, 0, 0.5, 1.0, 1300); puff(1600, 2.0, 0.08, 0.3, 0.6, 0.9, 3200); };
export const petals = (k = 1) => [12, 16, 19, 24, 28, 31, 36].forEach((n, i) => tooth(KEY + n, 0.045 * k, i * 0.08, out));
export const yawn = () => { ring(500, 1.0, 0.07, 0, { to: 760, type: 'triangle', attack: 0.25 }); ring(760, 0.9, 0.06, 0.8, { to: 380, type: 'triangle', attack: 0.1 }); };
export const chime = () => [0, 4, 7, 12, 16].forEach((n, i) => tooth(KEY + 12 + n, 0.05, i * 0.09, out));
// ---- the wind, birds by day, crickets by night, and the music box -----------------------------------------------------------------------------------
let rate = 0; let pos = 0; let note = 0; let bar = 0; let last = 0; let parts = 0; let night = 0; let chirp = 0; let bird = 2;
/** How hard the wind is blowing: 0 is still. */
export function air(k) { if (!airG) return; airG.gain.setTargetAtTime(0.004 + 0.05 * k, ctx.currentTime, 0.4); airF.frequency.setTargetAtTime(380 + 500 * k, ctx.currentTime, 0.5); }
/** How fast the pinwheel turns the comb: 0 is stopped, 1 is the waltz as it should go. */
export function speed(r) { rate = Math.max(0, Math.min(1.5, r)); }
/** 0: nothing. 1: the tune. 2: and a low "oom" on each bar. 3: and the "pah-pah", and a high note over the long ones. */
export function song(k) { parts = k; }
/** Back to the first note. */
export function again() { pos = 0; note = 0; bar = 0; }
export function dark(k) { night = k; }
/** Called every frame: writes what is to be heard in the next moment. */
export function tick() {
  if (!ready()) return; const now = ctx.currentTime; const dt = last ? Math.min(0.1, now - last) : 0; last = now;
  if (night > 0.5 && (chirp -= dt) < 0) { chirp = 0.9 + Math.random() * 1.6; const f = 4300 + Math.random() * 300; for (let i = 0; i < 3; i++) ring(f, 0.035, 0.03 * night, i * 0.06, { attack: 0.004 }); }
  if (night < 0.3 && (bird -= dt) < 0) { bird = 2.5 + Math.random() * 4.5; const f = 2900 + Math.random() * 900; for (let i = 0; i < 2 + Math.floor(Math.random() * 2); i++) ring(f + i * 140, 0.07, 0.035, i * 0.11, { to: f * 1.25, attack: 0.006 }); }
  if (rate < 0.02 || !parts) return; pos += dt / BEAT * rate; const ahead = ctx.startRendering ? ctx.length / ctx.sampleRate : 0.12; const reach = pos + ahead / BEAT * rate;
  const atB = (i) => Math.floor(i / MEL.length) * LONG + TIMES[i % MEL.length]; const when = (b) => Math.max(0, (b - pos) * BEAT / Math.max(rate, 0.05));
  while (atB(note) < pos - 1) note++; while (bar * 3 < pos - 2) bar++; // a page put away and taken out again picks up where it was
  while (atB(note) <= reach) { const [n, d] = MEL[note % MEL.length]; if (n !== R) { tooth(KEY + n, 0.062 / Math.max(1, Math.sqrt(rate)), when(atB(note))); if (parts > 2 && d >= 3) tooth(KEY + n + 12, 0.013, when(atB(note)) + 0.02); } note++; }
  while (bar * 3 <= reach) { const c = CHORD[CH[bar % CH.length]]; if (parts > 1) tooth(KEY - 12 + c[0], 0.036, when(bar * 3)); if (parts > 2) for (const b of [1, 2]) { tooth(KEY + c[1], 0.011, when(bar * 3 + b)); tooth(KEY + c[2], 0.009, when(bar * 3 + b)); } bar++; }
}
