// Everything heard here is made on the spot: a pencil ticking boxes, stickers peeled and pressed down, a little switch,
// the friends' voices, crickets at night and birds in the morning, a balloon let go, and a tune on a music box.
// The tune is “Oh! Susanna”, by Stephen Foster, 1848, long in the public domain. At night it plays slowly and softly.
const LOUD = 1.5;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let muted = false;
const N = (n) => 440 * 2 ** ((n - 69) / 12); const KEY = 72;
function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(1.6, (t) => Math.pow(1 - t, 3)); wet = ctx.createGain(); wet.gain.value = 0.26; wet.connect(room).connect(out); hiss = noise(2); tune = ctx.createGain(); tune.gain.value = 0.0001; tune.connect(out); tune.connect(wet);
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.005, into = out, wob = 0, deep = 0, low = 0 } = {}) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); if (wob) { const l = ctx.createOscillator(); l.frequency.value = wob; const k = ctx.createGain(); k.gain.value = f * deep; l.connect(k).connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); } const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); if (low) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = low; b.Q.value = 2; o.connect(b).connect(g); } else o.connect(g); g.connect(into); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8, attack = 0.03, to = 0) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.1); }
/** A music-box tine: a clear note with a little metal ring above it. */
const tine = (n, vol, when = 0, dur = 1.5, into = out) => { const f = N(n); ring(f, dur, vol, when, { into, attack: 0.003 }); ring(f * 3.01, dur * 0.4, vol * 0.22, when, { into, attack: 0.003 }); ring(f * 6.27, 0.12, vol * 0.18, when, { into, attack: 0.002 }); };

export const pop = () => ring(420, 0.18, 0.30, 0, { to: 900 });
/** A pencil ticks a box: two quick scratches, the second one longer. */
export const tick = () => { puff(3400, 0.05, 0.16, 0, 2.2, 0.004, 2600); puff(2800, 0.13, 0.17, 0.07, 2.0, 0.006, 4200); tine(KEY + 19, 0.05, 0.16, 0.8); };
/** A pencil line through a word. */
export const strike = () => puff(2600, 0.28, 0.6, 0, 1.6, 0.02, 4400);
/** A sticker peeled off the sheet, and pressed down somewhere else. */
export const peel = () => puff(1400, 0.2, 0.7, 0, 1.0, 0.02, 4800);
export const stick = () => { ring(330, 0.09, 0.32, 0, { to: 210 }); puff(900, 0.06, 0.28, 0, 0.9, 0.004); };
export const whoosh = (k = 1) => puff(700, 0.5, 0.25 * k, 0, 0.7, 0.15, 2600);
/** Tapping a card that is not asked for: the paper rustles. */
export const paper = () => puff(1700 + Math.random() * 500, 0.12, 0.65, 0, 0.6, 0.01);
export const giggle = () => { for (let i = 0; i < 4; i++) ring(820 + i * 70 + Math.random() * 40, 0.09, 0.12, i * 0.1, { to: 1150 + i * 60, type: 'triangle', attack: 0.01 }); };
/** Each friend has a voice. */
export function voice(who) {
  if (who === 'frog') { for (const t of [0, 0.22]) ring(190, 0.13, 0.13, t, { to: 150, type: 'square', low: 700, wob: 38, deep: 0.12, attack: 0.01 }); return; }
  if (who === 'bee') { ring(230, 0.7, 0.07, 0, { type: 'sawtooth', low: 1600, wob: 9, deep: 0.04, attack: 0.08 }); ring(460, 0.6, 0.03, 0.05, { type: 'sawtooth', low: 2200, wob: 11, deep: 0.04, attack: 0.1 }); return; }
  if (who === 'owl') { ring(N(KEY - 5), 0.4, 0.12, 0, { to: N(KEY - 8), attack: 0.06, low: 1200 }); ring(N(KEY - 5), 0.55, 0.12, 0.5, { to: N(KEY - 9), attack: 0.06, low: 1200 }); return; }
  if (who === 'turtle') { ring(520, 0.22, 0.12, 0, { to: 340, type: 'triangle', attack: 0.02 }); ring(600, 0.2, 0.1, 0.2, { to: 420, type: 'triangle', attack: 0.02 }); return; }
  if (who === 'fox') { ring(900, 0.16, 0.1, 0, { to: 1300, type: 'triangle' }); ring(1100, 0.2, 0.08, 0.14, { to: 760, type: 'triangle' }); return; }
  giggle();
}
/** The weather switch: a little plastic click, then the sun comes out. */
export const click = () => { ring(2100, 0.03, 0.4, 0, { attack: 0.001 }); ring(1100, 0.05, 0.25, 0.035, { attack: 0.001 }); };
export const sparkle = () => [0, 4, 7, 11, 14].forEach((n, i) => tine(KEY + 12 + n, 0.045, i * 0.07, 1.4));
export const drip = () => { ring(1300, 0.12, 0.14, 0, { to: 2100, attack: 0.003 }); ring(1000, 0.1, 0.08, 0.16, { to: 1600, attack: 0.003 }); };
/** Bedtime and the morning. */
export const night = () => [12, 7, 4, 0].forEach((n, i) => tine(KEY + n, 0.05, i * 0.32, 2.2));
export const yawn = () => ring(560, 1.1, 0.08, 0, { to: 320, type: 'triangle', wob: 5, deep: 0.02, attack: 0.25 });
export const morning = () => { [0, 4, 7, 12, 16].forEach((n, i) => tine(KEY + n, 0.045, i * 0.12, 1.8)); bird(0.5); bird(1.1); };
function bird(when = 0) { const f = 2600 + Math.random() * 900; for (let i = 0; i < 3; i++) ring(f, 0.07, 0.045, when + i * 0.11, { to: f * 1.35, attack: 0.004 }); }
/** “出发！”: a quick climb on the music box over a low note. */
export const fanfare = () => { [0, 4, 7, 12].forEach((n, i) => tine(KEY + n, 0.07, i * 0.09, 1.2)); tine(KEY - 12, 0.08, 0, 1.6); };
/** Cards sliding off the desk. */
export const swish = () => { for (let i = 0; i < 4; i++) puff(1100 + i * 200, 0.3, 0.18, i * 0.08, 0.8, 0.06, 2400); };
/** The balloons let go: a rising whistle, and notes that climb with them. */
export const balloon = () => { ring(620, 1.8, 0.05, 0, { to: 1500, attack: 0.2 }); [0, 2, 4, 7, 9, 12].forEach((n, i) => tine(KEY + 7 + n, 0.04, 0.15 + i * 0.2, 1.6)); };
export const heart = (k = 0) => ring(900 + k * 120, 0.1, 0.35, 0, { to: 1500 + k * 150, type: 'triangle', attack: 0.004 });
export const count = (k = 0) => ring(1500 + (k % 7) * 60, 0.035, 0.25, 0, { attack: 0.002 });
export const chime = () => [0, 4, 7, 12].forEach((n, i) => tine(KEY + 12 + n, 0.045, i * 0.1, 2.0));

// ---- what is around us ----------------------------------------------------------------------------------------------------------------------
let mood = 'day'; let nextAt = 0;
/** 'day': quiet. 'night': crickets. 'out': birds over the grass. */
export function around(k) { mood = k; nextAt = 0; }

// ---- the tune -------------------------------------------------------------------------------------------------------------------------------------
/** “Oh! Susanna” in C: [semitones from C, beats], sixteen bars of two beats; the pickup into the first bar ends the loop. */
const MEL = [[4, .5], [7, .5], [7, .75], [9, .25], [7, .5], [4, .5], [0, .75], [2, .25], [4, .5], [4, .5], [2, .5], [0, .5], [2, 1], [0, .5], [2, .5],
  [4, .5], [7, .5], [7, .75], [9, .25], [7, .5], [4, .5], [0, .75], [2, .25], [4, .5], [4, .5], [2, .5], [2, .5], [0, 2],
  [5, 1], [5, 1], [9, 1.5], [9, .5], [9, .5], [7, .5], [7, .5], [4, .5], [0, .5], [2, .5], [0, .5], [2, .5],
  [4, .5], [7, .5], [7, .75], [9, .25], [7, .5], [4, .5], [0, .75], [2, .25], [4, .5], [4, .5], [2, .5], [2, .5], [0, 1], [0, .5], [2, .5]];
/** The chord under each bar: C, F or G. */
const BARS = 'CCCGCCGCFFCGCCGC';
const ROOT = { C: 0, F: 5, G: 7 }; const THIRD = { C: 4, F: 9, G: 11 }; const FIFTH = { C: 7, F: 12, G: 14 };
const TIMES = []; let LONG = 0; for (const [, d] of MEL) { TIMES.push(LONG); LONG += d; }
let parts = 0; let start = 0; let beat = 0; let i0 = 0; let BEAT = 0.4; let slow = false;
/** 0: nothing. 1: the music box. 2: and an oom-pah underneath. 3: and a chord on each bar. `soft`: the bedtime way, slow and quiet. */
export function song(k, soft = false) { if (k && !parts) { start = 0; } if (soft !== slow) start = 0; parts = k; slow = soft; BEAT = soft ? 0.75 : 0.4; }
/** Called every frame: writes what is to be heard in the next moment. */
export function play(vol = 0.42) {
  if (!ready()) return; const now = ctx.currentTime; const ahead = now + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.6);
  if (mood !== 'day' && now > nextAt - 0.6) {
    if (mood === 'night') { nextAt = Math.max(nextAt, now) + 0.9 + Math.random() * 1.4; const t = nextAt - now; const f = 4200 + Math.random() * 500; for (let i = 0; i < 4; i++) ring(f, 0.035, 0.04, t + i * 0.06, { attack: 0.003 }); }
    else { nextAt = Math.max(nextAt, now) + 2.2 + Math.random() * 3; bird(nextAt - now); }
  }
  tune.gain.setTargetAtTime(parts ? vol * (slow ? 0.6 : 1) : 0.0001, now, parts ? 0.4 : 0.8); if (!parts) return;
  if (!start) { start = now + 0.2; i0 = 0; beat = 0; }
  const atB = (i) => Math.floor(i / MEL.length) * LONG + TIMES[i % MEL.length];
  const lag = now - (start + atB(i0) * BEAT); if (lag > 0.4) start += lag + 0.1;
  const t0 = (b) => start + b * BEAT; const at = (b) => Math.max(0, t0(b) - now);
  while (t0(atB(i0)) <= ahead) { const [n, d] = MEL[i0 % MEL.length]; tine(KEY + n, slow ? 0.16 : 0.2, at(atB(i0)), Math.max(0.9, d * BEAT * 2.4), tune); i0++; }
  // under it, one beat at a time: the low note of the chord, then the chord's middle (oom-pah); at night only the low note
  while (t0(beat) <= ahead) {
    const c = BARS[Math.floor(beat / 2) % 16]; const down = beat % 2 === 0;
    if (parts > 1 && (down || !slow)) tine(KEY - 24 + (down ? ROOT[c] : FIFTH[c]), down ? 0.11 : 0.06, at(beat), slow ? 2.2 : 1.1, tune);
    if (parts > 2 && down) { tine(KEY - 12 + THIRD[c], 0.05, at(beat), 1.4, tune); tine(KEY - 12 + FIFTH[c], 0.045, at(beat) + 0.01, 1.4, tune); }
    beat++;
  }
}
