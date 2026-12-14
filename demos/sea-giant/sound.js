// Everything heard here is made on the spot: rain, the sea, wind and thunder, a child hopping across wet posts,
// the lantern's spark, the giant's heart catching light, his low voice, a little boat's horn, and a tune on a music box.
// The tune is “My Bonnie Lies over the Ocean”, a Scottish folk song printed in 1881, long in the public domain.
const LOUD = 1.5;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let muted = false;
let rainG = null; let seaG = null; let windG = null; let windF = null; let seaF = null;
const N = (n) => 440 * 2 ** ((n - 69) / 12); const KEY = 72;
function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(3, (t) => Math.pow(1 - t, 2.2)); wet = ctx.createGain(); wet.gain.value = 0.4; wet.connect(room).connect(out); hiss = noise(2); tune = ctx.createGain(); tune.gain.value = 0.0001; tune.connect(out); tune.connect(wet);
  const loop = (f, q, type = 'bandpass') => { const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b); s.start(0, Math.random()); return b; };
  // rain: a wash high and low
  rainG = ctx.createGain(); rainG.gain.value = 0; rainG.connect(out);
  for (const [f, q, k] of [[3000, .5, 1], [900, .6, .6]]) { const g = ctx.createGain(); g.gain.value = k; loop(f, q).connect(g).connect(rainG); }
  // the sea: low surf that swells and falls
  seaG = ctx.createGain(); seaG.gain.value = 0; seaF = loop(380, .4, 'lowpass'); const swell = ctx.createGain(); swell.gain.value = .6; seaF.connect(swell).connect(seaG).connect(out);
  const lfo = ctx.createOscillator(); lfo.frequency.value = .11; const lk = ctx.createGain(); lk.gain.value = .4; lfo.connect(lk).connect(swell.gain); lfo.start();
  // wind: a hollow howl whose pitch drifts
  windG = ctx.createGain(); windG.gain.value = 0; windF = loop(520, 6); windF.connect(windG).connect(out);
  const lfo2 = ctx.createOscillator(); lfo2.frequency.value = .07; const lk2 = ctx.createGain(); lk2.gain.value = 180; lfo2.connect(lk2).connect(windF.frequency); lfo2.start();
  weatherNow = -1; weather(storm);
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.005, into = out, wob = 0, deep = 0, low = 0 } = {}) { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); if (wob) { const l = ctx.createOscillator(); l.frequency.value = wob; const k = ctx.createGain(); k.gain.value = f * deep; l.connect(k).connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); } const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); if (low) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = low; b.Q.value = 1.5; o.connect(b).connect(g); } else o.connect(g); g.connect(into); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8, attack = 0.03, to = 0, type = 'bandpass') { if (!ready() || !(vol > 0.0005)) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const b = ctx.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.1); }
/** A music-box tine: a clear note with a little metal ring above it. */
const tine = (n, vol, when = 0, dur = 1.5, into = out) => { const f = N(n); ring(f, dur, vol, when, { into, attack: 0.003 }); ring(f * 3.01, dur * 0.4, vol * 0.22, when, { into, attack: 0.003 }); ring(f * 6.27, 0.12, vol * 0.18, when, { into, attack: 0.002 }); };

// ---- the weather ---------------------------------------------------------------------------------------------------------------------------------
let storm = 1; let weatherNow = -1;
/** 1: rain, surf and wind. 0: calm, only small waves lapping. */
export function weather(k) {
  storm = k; if (!ctx || Math.abs(k - weatherNow) < 0.01) return; weatherNow = k; const t = ctx.currentTime;
  rainG.gain.setTargetAtTime(0.035 * k, t, 0.5); windG.gain.setTargetAtTime(0.035 * k * k, t, 0.6);
  seaG.gain.setTargetAtTime(0.045 + 0.055 * k, t, 0.6); seaF.frequency.setTargetAtTime(260 + 260 * k, t, 0.6);
}
/** Thunder: a crack, then a long low roll. */
export const thunder = (k = 1) => { puff(1800, 0.25, 0.12 * k, 0, 0.5, 0.005, 300); puff(160, 3.2, 0.5 * k, 0.15, 0.6, 0.25, 60, 'lowpass'); puff(90, 2.6, 0.4 * k, 0.6, 0.7, 0.4, 50, 'lowpass'); };

export const pop = () => ring(420, 0.18, 0.30, 0, { to: 900 });
export const giggle = () => { for (let i = 0; i < 4; i++) ring(820 + i * 70 + Math.random() * 40, 0.09, 0.14, i * 0.1, { to: 1150 + i * 60, type: 'triangle', attack: 0.01 }); };
/** A hop: a little breath of air going up; and boots landing on wet wood. */
export const hop = () => { puff(900, 0.3, 0.36, 0, 0.8, 0.05, 2200); ring(520, 0.14, 0.2, 0, { to: 880, type: 'triangle', attack: 0.01 }); };
export const land = () => { ring(150, 0.16, 0.4, 0, { to: 90 }); puff(1200, 0.12, 0.3, 0, 0.8, 0.004); for (let i = 0; i < 4; i++) { const f = 1200 + Math.random() * 900; ring(f, 0.06, 0.06, 0.04 + i * 0.05, { to: f * 1.5, attack: 0.003 }); } };
/** A big wave breaking over the posts. */
export const wave = () => { puff(700, 1.8, 0.4, 0, 0.4, 0.3, 2400); puff(300, 2.2, 0.4, 0.2, 0.5, 0.4, 120, 'lowpass'); };
/** The heart goes out: a sizzle in the rain and a falling note. */
export const fizz = () => { puff(4200, 1.0, 0.16, 0, 1.2, 0.02, 1800); ring(N(KEY - 5), 1.4, 0.12, 0.1, { to: N(KEY - 17), type: 'triangle', low: 1400 }); };
/** The lantern's light, flying: a run of little bells going up. */
export const spark = () => { for (let i = 0; i < 12; i++) tine(KEY + 12 + [0, 4, 7, 11, 14, 16][i % 6], 0.03, i * 0.1, 0.9); puff(3000, 1.2, 0.06, 0, 1.5, 0.2, 6000); };
/** The heart catches: a warm chord swelling up, over a deep hum. */
export const ignite = () => { [0, 4, 7, 12].forEach((n, i) => ring(N(KEY - 12 + n), 2.6, 0.035, i * 0.12, { attack: 0.6, type: 'triangle', low: 2400 })); ring(N(KEY - 36), 3.0, 0.08, 0, { attack: 0.8, low: 300 }); tine(KEY + 19, 0.06, 1.2, 2.2); };
/** Stone shifting: a low grinding rumble. */
export const rumble = (k = 1) => { puff(110, 2.2, 0.2 * k, 0, 0.8, 0.4, 70, 'lowpass'); ring(42, 2.0, 0.12 * k, 0, { attack: 0.4, wob: 7, deep: 0.08, low: 200 }); };
/** The giant speaks: two low hummed notes, like a big friendly “mm-hm”. */
export const voice = () => { ring(N(KEY - 29), 0.8, 0.15, 0, { type: 'sawtooth', low: 420, attack: 0.12, wob: 5, deep: 0.01 }); ring(N(KEY - 24), 1.1, 0.15, 0.75, { type: 'sawtooth', low: 460, attack: 0.12, wob: 5, deep: 0.01 }); };
export const hum = () => ring(N(KEY - 24), 1.2, 0.16, 0, { type: 'sawtooth', low: 380, attack: 0.2, wob: 4, deep: 0.01 });
/** Water pouring off a big stone hand. */
export const water = () => { puff(1400, 2.0, 0.16, 0, 0.5, 0.3, 700); for (let i = 0; i < 10; i++) { const f = 700 + Math.random() * 900; ring(f, 0.1, 0.05, 0.3 + i * 0.15 + Math.random() * 0.1, { to: f * 1.5, attack: 0.004 }); } };
/** A little boat's horn, far away. */
export const horn = () => { ring(N(KEY - 15), 0.5, 0.1, 0, { type: 'square', low: 700, attack: 0.04 }); ring(N(KEY - 15), 0.7, 0.1, 0.6, { type: 'square', low: 700, attack: 0.04 }); };
/** The light thrown across the sea: a long bright shimmer. */
export const beam = () => { ring(N(KEY + 7), 2.0, 0.06, 0, { attack: 0.5, wob: 6, deep: 0.004 }); [0, 7, 12, 16, 19].forEach((n, i) => tine(KEY + n, 0.045, 0.2 + i * 0.14, 1.8)); };
/** The clouds opening: an airy sweep and bells. */
export const clear = () => { puff(500, 3.0, 0.14, 0, 0.6, 1.0, 3000); [0, 4, 7, 11, 14, 19].forEach((n, i) => tine(KEY + 12 + n, 0.04, 0.6 + i * 0.25, 2.4)); };
export const chime = () => [0, 4, 7, 12].forEach((n, i) => tine(KEY + 12 + n, 0.045, i * 0.12, 2.2));

// ---- the tune -------------------------------------------------------------------------------------------------------------------------------------
/** “My Bonnie Lies over the Ocean” in C, three beats to a bar, sixteen bars; the pickup into the first bar ends each line. */
const MEL = [[4, 1.5], [2, .5], [0, 1], [2, 1], [0, 1], [-3, 1], [-5, 1], [-8, 4], [-5, 1],
  [4, 1.5], [2, .5], [0, 1], [0, 1], [-1, 1], [0, 1], [2, 5], [-5, 1],
  [4, 1.5], [2, .5], [0, 1], [2, 1], [0, 1], [-3, 1], [-5, 1], [-8, 4], [-5, 1],
  [-3, 1], [2, 1], [0, 1], [-1, 1], [-3, 1], [-1, 1], [0, 5], [-5, 1]];
const BARS = 'CFCCCCGGCFCCFGCC';
const ROOT = { C: 0, F: 5, G: 7 }; const THIRD = { C: 4, F: 9, G: 11 }; const FIFTH = { C: 7, F: 12, G: 14 };
const TIMES = []; let LONG = 0; for (const [, d] of MEL) { TIMES.push(LONG); LONG += d; }
let parts = 0; let start = 0; let beat = 0; let i0 = 0; let BEAT = 0.42; let slow = false;
/** 0: nothing. 1: the music box. 2: and a low note on each bar. 3: and the waltz's two soft chords after it. `soft`: slow and quiet. */
export function song(k, soft = false) { if (soft !== slow) start = 0; parts = k; slow = soft; BEAT = soft ? 0.62 : 0.42; }
/** Called every frame: writes what is to be heard in the next moment. */
export function play(vol = 0.42) {
  if (!ready()) return; const now = ctx.currentTime; const ahead = now + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.6);
  tune.gain.setTargetAtTime(parts ? vol * (slow ? 0.7 : 1) : 0.0001, now, parts ? 0.4 : 0.8); if (!parts) return;
  if (!start) { start = now + 0.2; i0 = 0; beat = 0; }
  const atB = (i) => Math.floor(i / MEL.length) * LONG + TIMES[i % MEL.length];
  const lag = now - (start + atB(i0) * BEAT); if (lag > 0.4) start += lag + 0.1;
  const t0 = (b) => start + b * BEAT; const at = (b) => Math.max(0, t0(b) - now);
  while (t0(atB(i0)) <= ahead) { const [n, d] = MEL[i0 % MEL.length]; tine(KEY + n, 0.2, at(atB(i0)), Math.max(1.0, d * BEAT * 2.2), tune); i0++; }
  while (t0(beat) <= ahead) {
    const c = BARS[Math.floor(beat / 3) % 16]; const b = beat % 3;
    if (parts > 1 && b === 0) tine(KEY - 24 + ROOT[c], 0.12, at(beat), slow ? 3 : 2, tune);
    if (parts > 2 && b > 0) { tine(KEY - 12 + THIRD[c], 0.045, at(beat), 0.9, tune); tine(KEY - 12 + FIFTH[c], 0.04, at(beat) + 0.01, 0.9, tune); }
    beat++;
  }
}
