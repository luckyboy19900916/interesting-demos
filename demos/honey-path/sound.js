// Everything heard here is made on the spot: barrels rolling, bees, small voices, a walking tune of our own, and at the end an old one that everybody knows (“Hänschen klein”, long in the public domain).
const LOUD = 1.5;
let ctx = null; let out = null; let wet = null; let hiss = null; let tune = null; let muted = false;
const N = (n) => 440 * 2 ** ((n - 69) / 12); const DEG = { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11, 8: 12, 9: 14, 10: 16 }; const KEY = 67;
const WALK = [[[1, 3, 5, 3], [6, 5, 3, 0], [4, 6, 8, 6], [5, 0, 0, 0], [6, 8, 6, 5], [3, 5, 3, 2], [4, 3, 2, 5], [1, 0, 0, 0]], [0, 0, 5, 0, 5, 0, -5, 0]];
const BEES = [[[5, 3, 3, 0], [4, 2, 2, 0], [1, 2, 3, 4], [5, 5, 5, 0], [5, 3, 3, 3], [4, 2, 2, 2], [1, 3, 5, 5], [3, 0, 0, 0], [2, 2, 2, 2], [2, 3, 4, 0], [3, 3, 3, 3], [3, 4, 5, 0], [5, 3, 3, 3], [4, 2, 2, 2], [1, 3, 5, 5], [1, 0, 0, 0]], [0, -5, 0, 0, 0, -5, 0, 0, -5, -5, 0, 0, 0, -5, 0, 0]];
let rollGain = null; let hum = null;

function noise(seconds, shape) { const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1); return b; }
/** `on` is for listening without speakers: an OfflineAudioContext. */
export function wake(on) {
  if (ctx && !on) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A && !on) return;
  ctx = on || new A(); const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -16; safe.ratio.value = 8; safe.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(safe);
  const room = ctx.createConvolver(); room.buffer = noise(3.4, (t) => Math.pow(1 - t, 2.4)); wet = ctx.createGain(); wet.gain.value = 0.40; wet.connect(room).connect(out); hiss = noise(2); tune = ctx.createGain(); tune.gain.value = 0.0001; tune.connect(out); tune.connect(wet);
  const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.5; const g = ctx.createGain(); g.gain.value = 0.020; s.connect(f).connect(g).connect(out); s.start(); for (const [w, k, to] of [[0.09, 110, f.frequency], [0.06, 0.008, g.gain]]) { const o = ctx.createOscillator(); o.frequency.value = w; const by = ctx.createGain(); by.gain.value = k; o.connect(by).connect(to); o.start(); }
  const r = ctx.createBufferSource(); r.buffer = hiss; r.loop = true; r.playbackRate.value = 0.5; const low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 170; low.Q.value = 2; rollGain = ctx.createGain(); rollGain.gain.value = 0.0001; const bump = ctx.createGain(); bump.gain.value = 0.7; const lfo = ctx.createOscillator(); lfo.frequency.value = 5.5; const by = ctx.createGain(); by.gain.value = 0.4; lfo.connect(by).connect(bump.gain); lfo.start(); r.connect(low).connect(bump).connect(rollGain).connect(out); r.start();
  hum = ctx.createGain(); hum.gain.value = 0.0001; const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 900; for (const [k, w] of [[196, 5.1], [221, 6.3], [248, 4.4]]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = k; const l = ctx.createOscillator(); l.frequency.value = w; const a = ctx.createGain(); a.gain.value = 9; l.connect(a).connect(o.frequency); l.start(); o.connect(soft); o.start(); } soft.connect(hum).connect(out);
}
// A phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away.
if (globalThis.document) { for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => wake()); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); }
const ready = () => ctx && (ctx.state === 'running' || ctx.startRendering);
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : LOUD, ctx.currentTime, 0.05); }
function ring(f, dur, vol, when = 0, { to = null, type = 'sine', attack = 0.005, into = out, wob = 0, deep = 0 } = {}) { if (!ready()) return; const t = ctx.currentTime + when; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7); if (wob) { const l = ctx.createOscillator(); l.frequency.value = wob; const k = ctx.createGain(); k.gain.value = f * deep; l.connect(k).connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); } const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(into); g.connect(wet); o.start(t); o.stop(t + dur + 0.05); }
function puff(f, dur, vol, when = 0, q = 0.8, attack = 0.03) { if (!ready()) return; const t = ctx.currentTime + when; const s = ctx.createBufferSource(); s.buffer = hiss; const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 0.5, dur + 0.1); }
const bell = (n, vol, when = 0, dur = 1.6, into = out) => { const f = N(n); ring(f, dur, vol, when, { into }); ring(f * 2, dur * 0.6, vol * 0.3, when, { into }); ring(f * 4.07, dur * 0.2, vol * 0.12, when, { into }); };
const pluck = (n, vol, when, into) => { const f = N(n); ring(f, 1.3, vol, when, { into, attack: 0.004 }); ring(f * 2.01, 0.5, vol * 0.25, when, { into, attack: 0.004 }); ring(f * 5.4, 0.07, vol * 0.25, when, { into, attack: 0.002 }); };
const wood = (n, vol, when = 0, into = out) => { const f = N(n); ring(f, 0.55, vol, when, { into, attack: 0.003 }); ring(f * 3.95, 0.12, vol * 0.4, when, { into, attack: 0.002 }); };
export const pop = () => ring(420, 0.18, 0.55, 0, { to: 900 });
export const hop = () => ring(300 + Math.random() * 60, 0.15, 0.55, 0, { to: 600, type: 'triangle' });
export const thump = (k = 1) => { puff(380, 0.28, 0.8 * k, 0, 0.6); ring(130, 0.24, 0.8 * k, 0, { to: 60 }); };
export const knock = () => { ring(210, 0.16, 0.7, 0, { to: 150, type: 'triangle' }); puff(700, 0.06, 0.5); };
export const boing = () => ring(170, 0.5, 0.45, 0, { to: 470, type: 'triangle', attack: 0.02, wob: 14, deep: 0.05 });
export const whee = () => { puff(800, 0.6, 0.26, 0, 0.6, 0.2); ring(420, 0.5, 0.16, 0, { to: 820, type: 'triangle', attack: 0.06 }); };
export const rustle = () => { puff(3200, 0.5, 0.5, 0, 0.7, 0.15); puff(4600, 0.6, 0.3, 0.16, 0.7, 0.2); };
export const skid = () => { puff(1500, 0.35, 0.5, 0, 0.8, 0.05); ring(500, 0.3, 0.16, 0, { to: 240, type: 'triangle' }); };
export const bells = () => [0, 4, 7, 12].forEach((n, i) => bell(KEY + 12 + n, 0.05, 0.25 + i * 0.08));
/** One, two, three, four, five: the first five notes there are. */
export const count = (n) => { const k = KEY + [0, 0, 2, 4, 5, 7][n]; wood(k, 0.45); bell(k + 12, 0.10); };
/** How hard the barrels roll; how loud the bees are. */
export function roll(v) { if (rollGain) rollGain.gain.setTargetAtTime(Math.max(0.0001, v * 0.32), ctx.currentTime, 0.4); }
let humming = 0; export function buzz(v, s = 0) { if (!hum) return; const t = ctx.currentTime; hum.gain.cancelScheduledValues(t); hum.gain.setTargetAtTime(Math.max(0.0001, v * 0.030), t, 0.2); if (s) hum.gain.setTargetAtTime(Math.max(0.0001, humming * 0.030), t + s, 0.3); else humming = v; }
const VOICE = { bear: [[210, 290, 0.18, 'triangle'], [270, 340, 0.24, 'triangle']], oh: [[340, 220, 0.5, 'triangle']], hey: [[230, 330, 0.16, 'triangle'], [300, 400, 0.22, 'triangle']], rabbit: [[620, 860, 0.12, 'triangle'], [760, 980, 0.16, 'triangle']], hog: [[480, 380, 0.22, 'triangle'], [420, 560, 0.24, 'triangle']], fox: [[540, 780, 0.14, 'sawtooth'], [740, 560, 0.20, 'sawtooth']] };
export const voice = (who, vol = null) => { let w = 0; for (const [a, b, d, type] of VOICE[who]) { ring(a, d + 0.08, vol ?? (type === 'sawtooth' ? 0.16 : who === 'rabbit' ? 0.22 : 0.34), w, { to: b, type, attack: 0.02, wob: type === 'sine' ? 22 : 0, deep: type === 'sine' ? 0.03 : 0 }); w += d + 0.05; } };
// ---- the tune -------------------------------------------------------------------------------------------------------------------------------------
let playing = 0; let next = 0; let bar = 0;
/** 0: none. 1: only the bells, far off. 2: all of it. */
export function song(k) { if (k && k !== playing) { bar = 0; if (!playing) next = 0; } playing = k; }
/** Called every frame: writes the next bar. */
export function tick(vol = 0.52) {
  if (!ready()) return; tune.gain.setTargetAtTime(playing === 2 ? vol : playing ? vol * 0.75 : 0.0001, ctx.currentTime, 0.6); if (!playing) return; if (next < ctx.currentTime) next = ctx.currentTime + 0.3; const [SONG, ROOT] = playing === 2 ? BEES : WALK; const BEAT = playing === 2 ? 0.40 : 0.44;
  while (next < ctx.currentTime + (ctx.startRendering ? ctx.length / ctx.sampleRate : 0.7)) { const t = next - ctx.currentTime; const r = ROOT[bar % ROOT.length]; SONG[bar % SONG.length].forEach((d, i) => { if (!d) return; wood(KEY + DEG[d], 0.20, t + i * BEAT, tune); if (playing === 2) bell(KEY + 12 + DEG[d], 0.045, t + i * BEAT, 1.0, tune); }); pluck(KEY - 24 + r, 0.26, t, tune); pluck(KEY - 24 + r + (r < 0 ? 12 : 7) - (r < 0 ? 5 : 0), 0.18, t + 2 * BEAT, tune); for (const i of [1, 3]) for (const n of [4, 7]) pluck(KEY - 12 + r + n, 0.05, t + i * BEAT, tune); next += BEAT * 4; bar++; }
}
