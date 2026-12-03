/**
 * X28 Mastercraft — D10《苔桥守望》 Bespoke Web Audio Soundscape
 * Palette: D-Dorian misty river valley & ancient stone bridge (D2..E5)
 * Features:
 *  - Misty valley river ambience + calm ancient watch harmonic drone
 *  - Synchronized vertical-layered adaptive combat tension bed with hysteresis (zero threshold jitter!)
 *  - Multi-variant carved-stone tower placement thuds with archetype signatures (archer/lantern/ballista)
 *  - Distinct multi-variant firing & impact Foley (articulate 300 Hz-4 kHz presence for laptop/phone speakers):
 *      * Archer: crisp bowstring twang + arrow fletching zip / woody hit thwack
 *      * Lantern: warm harmonic mist shimmer / icy slow-frost hiss
 *      * Ballista: heavy mechanical winch snap / deep stone-shattering bass impact + clean musicDuck
 *  - Wave watch-horn, unmistakable breach warning horn, and warm victory / reflective defeat chords
 */

import { clamp, createSeededRng, midiToHz, rampParam } from '../audio-engine.js';

export const SOUNDSCAPE_SPEC = Object.freeze({
  id: 'd10-mossbridge',
  title: 'D10 Mossbridge Watch Tactical TD',
  key: 'D Dorian',
  scaleMidi: Object.freeze([38, 45, 50, 52, 53, 55, 57, 59, 60, 62, 66, 69]), // D2, A2, D3, E3, F3, G3, A3, B3, C4, D4, F#4, A4
  noiseSeed: 10811,
  reverbSeed: 10867,
  hysteresis: Object.freeze({
    engageThreshold: 0.28,
    releaseThreshold: 0.14,
    upRampSec: 0.42,
    downRampSec: 0.65,
  }),
});

function createPanner(ctx, pan = 0) {
  if (typeof ctx.createStereoPanner === 'function') {
    const p = ctx.createStereoPanner();
    p.pan.setValueAtTime(clamp(pan, -0.88, 0.88), ctx.currentTime);
    return p;
  }
  return ctx.createGain();
}

/**
 * Pure adaptive intensity hysteresis solver (testable deterministically in Node!).
 */
export function resolveCombatHysteresis(prevEngaged, rawIntensity) {
  const intensity = clamp(Number(rawIntensity) || 0, 0, 1);
  const { engageThreshold, releaseThreshold } = SOUNDSCAPE_SPEC.hysteresis;
  let engaged = Boolean(prevEngaged);
  if (!engaged && intensity >= engageThreshold) engaged = true;
  else if (engaged && intensity <= releaseThreshold) engaged = false;

  const tensionGain = engaged ? clamp((intensity - releaseThreshold) / (1 - releaseThreshold), 0.12, 1) : 0;
  return { engaged, intensity, tensionGain };
}

export function createMossbridgeSoundscape(audioEngine, options = {}) {
  const rng = createSeededRng(options.seed ?? SOUNDSCAPE_SPEC.noiseSeed);

  let running = false;
  let disposed = false;
  let combatEngaged = false;
  let combatIntensity = 0;
  let unsubUnlock = null;
  let nodes = null;

  // 1. Stone tower placement thud (4 variants + subtle archetype accent)
  const placeFoley = audioEngine.createFoleyTrigger({
    bus: 'sfx',
    cooldownMs: 45,
    maxPolyphony: 5,
    pitchSemitones: 0.7,
    gainDb: 1.5,
    filterJitter: 0.09,
    rng,
    variants: [0, 1, 2, 3].map((idx) => ({ ctx, engine, busNode, now, pitchRatio, gainScale, filterScale, params }) => {
      const type = params.type || 'archer';
      const panner = createPanner(ctx, clamp(params.pan ?? 0, -0.75, 0.75));
      panner.connect(busNode);

      // Grounded stone seating thud (120 -> 64 Hz + mid-band knock for phone speakers)
      const body = ctx.createOscillator();
      body.type = 'sine';
      const fStart = (148 + idx * 10) * pitchRatio;
      body.frequency.setValueAtTime(fStart, now);
      body.frequency.linearRampToValueAtTime(fStart * 0.48, now + 0.075);

      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.0001, now);
      bg.gain.linearRampToValueAtTime(0.28 * gainScale, now + 0.005);
      bg.gain.setTargetAtTime(0.0001, now + 0.025, 0.055);
      body.connect(bg);
      bg.connect(panner);
      body.start(now);
      body.stop(now + 0.28);

      // Stone grit crunch (300-2000 Hz presence)
      const gritBuf = engine.getNoiseBuffer('pink', { durationSec: 2.0, seed: SOUNDSCAPE_SPEC.noiseSeed + 7 });
      if (gritBuf) {
        const src = ctx.createBufferSource();
        src.buffer = gritBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime((920 + idx * 140) * filterScale, now);
        bp.Q.setValueAtTime(1.5, now);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.linearRampToValueAtTime(0.15 * gainScale, now + 0.006);
        ng.gain.setTargetAtTime(0.0001, now + 0.018, 0.036);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(panner);
        src.start(now, idx * 0.39);
        src.stop(now + 0.19);
      }

      // Archetype accent chime/timbre
      const accentOsc = ctx.createOscillator();
      accentOsc.type = type === 'lantern' ? 'sine' : 'triangle';
      const accentMidi = type === 'lantern' ? 76 : type === 'ballista' ? 50 : 62;
      accentOsc.frequency.setValueAtTime(midiToHz(accentMidi) * pitchRatio, now + 0.025);
      const ag = ctx.createGain();
      ag.gain.setValueAtTime(0.0001, now + 0.025);
      ag.gain.linearRampToValueAtTime(type === 'lantern' ? 0.095 : 0.075, now + 0.035);
      ag.gain.setTargetAtTime(0.0001, now + 0.055, type === 'lantern' ? 0.16 : 0.06);
      accentOsc.connect(ag);
      ag.connect(panner);
      accentOsc.start(now + 0.025);
      accentOsc.stop(now + 0.55);

      return 0.35;
    }),
  });

  // 2. Archer shot (5 variants: crisp bowstring twang + arrow fletching air-zip)
  const archerShotFoley = audioEngine.createFoleyTrigger({
    bus: 'sfx',
    cooldownMs: 42,
    maxPolyphony: 6,
    pitchSemitones: 0.9,
    gainDb: 1.6,
    filterJitter: 0.11,
    rng,
    variants: [0, 1, 2, 3, 4].map((idx) => ({ ctx, engine, busNode, now, pitchRatio, gainScale, filterScale, params }) => {
      const panner = createPanner(ctx, clamp(params.pan ?? 0, -0.8, 0.8));
      panner.connect(busNode);

      // Bowstring twang (triangle damped by decaying lowpass — crisp 300-2000 Hz body)
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const twangHz = (225 + idx * 14) * pitchRatio;
      osc.frequency.setValueAtTime(twangHz * 1.24, now);
      osc.frequency.linearRampToValueAtTime(twangHz, now + 0.028);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2400 * filterScale, now);
      lp.frequency.linearRampToValueAtTime(520, now + 0.09);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.16 * gainScale, now + 0.004);
      g.gain.setTargetAtTime(0.0001, now + 0.015, 0.035);

      osc.connect(lp);
      lp.connect(g);
      g.connect(panner);
      osc.start(now);
      osc.stop(now + 0.18);

      // Crisp arrow fletching air-zip
      const whiteBuf = engine.getNoiseBuffer('white', { durationSec: 1.5, seed: SOUNDSCAPE_SPEC.noiseSeed + 19 });
      if (whiteBuf) {
        const src = ctx.createBufferSource();
        src.buffer = whiteBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(3200 * filterScale, now);
        bp.frequency.linearRampToValueAtTime(1600, now + 0.075);
        bp.Q.setValueAtTime(2.4, now);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.linearRampToValueAtTime(0.085 * gainScale, now + 0.008);
        ng.gain.setTargetAtTime(0.0001, now + 0.02, 0.024);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(panner);
        src.start(now, (idx * 0.27) % 1.2);
        src.stop(now + 0.13);
      }
      return 0.18;
    }),
  });

  // 3. Archer hit (4 variants: crisp wooden knock + transient snap)
  const archerHitFoley = audioEngine.createFoleyTrigger({
    bus: 'sfx',
    cooldownMs: 36,
    maxPolyphony: 6,
    pitchSemitones: 0.85,
    gainDb: 1.6,
    filterJitter: 0.1,
    rng,
    variants: [0, 1, 2, 3].map((idx) => ({ ctx, engine, busNode, now, pitchRatio, gainScale, filterScale, params }) => {
      const panner = createPanner(ctx, clamp(params.pan ?? 0, -0.8, 0.8));
      panner.connect(busNode);

      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const woodHz = (420 + idx * 38) * pitchRatio;
      osc.frequency.setValueAtTime(woodHz * 1.18, now);
      osc.frequency.linearRampToValueAtTime(woodHz * 0.62, now + 0.032);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.18 * gainScale, now + 0.003);
      g.gain.setTargetAtTime(0.0001, now + 0.01, 0.024);
      osc.connect(g);
      g.connect(panner);
      osc.start(now);
      osc.stop(now + 0.13);

      // Short crisp impact tick (1.8 kHz)
      const noiseBuf = engine.getNoiseBuffer('white', { durationSec: 1.5, seed: SOUNDSCAPE_SPEC.noiseSeed + 23 });
      if (noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1850 * filterScale, now);
        bp.Q.setValueAtTime(2.0, now);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.linearRampToValueAtTime(0.08 * gainScale, now + 0.002);
        ng.gain.setTargetAtTime(0.0001, now + 0.006, 0.015);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(panner);
        src.start(now, idx * 0.23);
        src.stop(now + 0.08);
      }

      if (params.isKill) {
        triggerKillPop(ctx, busNode, now, panner, 0.8);
      }
      return 0.16;
    }),
  });

  // 4. Lantern fire (4 variants: warm luminous harmonic shimmer)
  const lanternShotFoley = audioEngine.createFoleyTrigger({
    bus: 'sfx',
    cooldownMs: 65,
    maxPolyphony: 5,
    pitchSemitones: 0.5,
    gainDb: 1.4,
    filterJitter: 0.08,
    rng,
    variants: [0, 1, 2, 3].map((idx) => ({ ctx, busNode, now, pitchRatio, gainScale, params }) => {
      const panner = createPanner(ctx, clamp(params.pan ?? 0, -0.8, 0.8));
      panner.connect(busNode);

      const chord = [69, 76, 79, 81];
      const baseHz = midiToHz(chord[idx % chord.length]) * pitchRatio;
      for (const mult of [1, 1.5]) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseHz * mult, now);
        osc.frequency.linearRampToValueAtTime(baseHz * mult * 1.015, now + 0.18);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime((mult === 1 ? 0.095 : 0.045) * gainScale, now + 0.022);
        g.gain.setTargetAtTime(0.0001, now + 0.06, 0.14);

        osc.connect(g);
        g.connect(panner);
        osc.start(now);
        osc.stop(now + 0.62);
      }
      return 0.45;
    }),
  });

  // 5. Lantern impact (4 variants: crystalline slow-frost mist hiss)
  const lanternHitFoley = audioEngine.createFoleyTrigger({
    bus: 'sfx',
    cooldownMs: 65,
    maxPolyphony: 5,
    pitchSemitones: 0.6,
    gainDb: 1.5,
    filterJitter: 0.1,
    rng,
    variants: [0, 1, 2, 3].map((idx) => ({ ctx, engine, busNode, now, pitchRatio, gainScale, filterScale, params }) => {
      const panner = createPanner(ctx, clamp(params.pan ?? 0, -0.8, 0.8));
      panner.connect(busNode);

      // Descending frost-mist hiss
      const whiteBuf = engine.getNoiseBuffer('white', { durationSec: 2.0, seed: SOUNDSCAPE_SPEC.noiseSeed + 37 });
      if (whiteBuf) {
        const src = ctx.createBufferSource();
        src.buffer = whiteBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(3600 * filterScale, now);
        bp.frequency.linearRampToValueAtTime(1450, now + 0.24);
        bp.Q.setValueAtTime(2.6, now);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.11 * gainScale, now + 0.015);
        g.gain.setTargetAtTime(0.0001, now + 0.055, 0.1);
        src.connect(bp);
        bp.connect(g);
        g.connect(panner);
        src.start(now, (idx * 0.37) % 1.4);
        src.stop(now + 0.42);
      }

      // Delicate crystalline chime
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiToHz(81 + (idx % 2) * 3) * pitchRatio, now);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.0001, now);
      cg.gain.linearRampToValueAtTime(0.055 * gainScale, now + 0.008);
      cg.gain.setTargetAtTime(0.0001, now + 0.025, 0.12);
      osc.connect(cg);
      cg.connect(panner);
      osc.start(now);
      osc.stop(now + 0.48);

      if (params.isKill) {
        triggerKillPop(ctx, busNode, now, panner, 0.75);
      }
      return 0.4;
    }),
  });

  // 6. Ballista shot (4 variants: heavy mechanical torsion snap + taut cable thrum)
  const ballistaShotFoley = audioEngine.createFoleyTrigger({
    bus: 'sfx',
    cooldownMs: 90,
    maxPolyphony: 4,
    pitchSemitones: 0.65,
    gainDb: 1.4,
    filterJitter: 0.09,
    rng,
    variants: [0, 1, 2, 3].map((idx) => ({ ctx, engine, busNode, now, pitchRatio, gainScale, filterScale, params }) => {
      const panner = createPanner(ctx, clamp(params.pan ?? 0, -0.8, 0.8));
      panner.connect(busNode);

      engine.duckMusic({ depthDb: -3.5, attackSec: 0.015, holdSec: 0.05, releaseSec: 0.34 });

      // Mechanical release click + heavy cable thrum (130 -> 72 Hz)
      const thrum = ctx.createOscillator();
      thrum.type = 'triangle';
      const thrumHz = (138 + idx * 8) * pitchRatio;
      thrum.frequency.setValueAtTime(thrumHz * 1.45, now);
      thrum.frequency.linearRampToValueAtTime(thrumHz * 0.56, now + 0.11);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1600 * filterScale, now);
      lp.frequency.linearRampToValueAtTime(340, now + 0.16);

      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.0001, now);
      tg.gain.linearRampToValueAtTime(0.28 * gainScale, now + 0.004);
      tg.gain.setTargetAtTime(0.0001, now + 0.03, 0.075);

      thrum.connect(lp);
      lp.connect(tg);
      tg.connect(panner);
      thrum.start(now);
      thrum.stop(now + 0.34);

      // Sharp iron/wood mechanical snap (900-2400 Hz)
      const snapBuf = engine.getNoiseBuffer('pink', { durationSec: 2.0, seed: SOUNDSCAPE_SPEC.noiseSeed + 53 });
      if (snapBuf) {
        const src = ctx.createBufferSource();
        src.buffer = snapBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1450 * filterScale, now);
        bp.Q.setValueAtTime(1.8, now);
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0.0001, now);
        sg.gain.linearRampToValueAtTime(0.2 * gainScale, now + 0.003);
        sg.gain.setTargetAtTime(0.0001, now + 0.014, 0.035);
        src.connect(bp);
        bp.connect(sg);
        sg.connect(panner);
        src.start(now, idx * 0.31);
        src.stop(now + 0.18);
      }
      return 0.34;
    }),
  });

  // 7. Ballista impact (4 variants: deep stone-shattering bass punch + mid crunch + clean musicDuck!)
  const ballistaImpactFoley = audioEngine.createFoleyTrigger({
    bus: 'sfx',
    cooldownMs: 80,
    maxPolyphony: 4,
    pitchSemitones: 0.6,
    gainDb: 1.5,
    filterJitter: 0.1,
    rng,
    variants: [0, 1, 2, 3].map((idx) => ({ ctx, engine, busNode, now, pitchRatio, gainScale, filterScale, params }) => {
      const panner = createPanner(ctx, clamp(params.pan ?? 0, -0.8, 0.8));
      panner.connect(busNode);

      // Cleanly duck music bed via dedicated musicDuck bus (380ms smooth release, zero pumping)
      engine.duckMusic({ depthDb: params.isKill ? -7.5 : -6.2, attackSec: 0.015, holdSec: 0.08, releaseSec: 0.38 });

      // Sub bass punch (78 -> 34 Hz)
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime((82 + idx * 4) * pitchRatio, now);
      sub.frequency.linearRampToValueAtTime(34, now + 0.17);

      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.0001, now);
      sg.gain.linearRampToValueAtTime(0.38 * gainScale, now + 0.005);
      sg.gain.setTargetAtTime(0.0001, now + 0.04, 0.11);
      sub.connect(sg);
      sg.connect(panner);
      sub.start(now);
      sub.stop(now + 0.45);

      // Mid-band stone/armor shatter crunch (420-1900 Hz so phone/laptop speakers feel full weight!)
      const crunchBuf = engine.getNoiseBuffer('pink', { durationSec: 2.0, seed: SOUNDSCAPE_SPEC.noiseSeed + 67 });
      if (crunchBuf) {
        const src = ctx.createBufferSource();
        src.buffer = crunchBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime((780 + idx * 110) * filterScale, now);
        bp.frequency.linearRampToValueAtTime(320, now + 0.22);
        bp.Q.setValueAtTime(1.25, now);

        const cg = ctx.createGain();
        cg.gain.setValueAtTime(0.0001, now);
        cg.gain.linearRampToValueAtTime(0.28 * gainScale, now + 0.004);
        cg.gain.setTargetAtTime(0.0001, now + 0.032, 0.085);
        src.connect(bp);
        bp.connect(cg);
        cg.connect(panner);
        src.start(now, idx * 0.41);
        src.stop(now + 0.38);
      }

      // Extra resonant brass/stone ring on heavy kill
      if (params.isKill) {
        const ring = ctx.createOscillator();
        ring.type = 'triangle';
        ring.frequency.setValueAtTime(midiToHz(62) * pitchRatio, now);
        const rg = ctx.createGain();
        rg.gain.setValueAtTime(0.0001, now);
        rg.gain.linearRampToValueAtTime(0.11 * gainScale, now + 0.008);
        rg.gain.setTargetAtTime(0.0001, now + 0.03, 0.18);
        ring.connect(rg);
        rg.connect(panner);
        ring.start(now);
        ring.stop(now + 0.65);
      }
      return 0.45;
    }),
  });

  function triggerKillPop(ctx, busNode, now, panner, level = 0.8) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToHz(69), now + 0.02);
    osc.frequency.linearRampToValueAtTime(midiToHz(74), now + 0.08);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now + 0.02);
    g.gain.linearRampToValueAtTime(0.075 * level, now + 0.028);
    g.gain.setTargetAtTime(0.0001, now + 0.045, 0.075);
    osc.connect(g);
    g.connect(panner || busNode);
    osc.start(now + 0.02);
    osc.stop(now + 0.34);
  }

  function applyAdaptiveMix(rampSec) {
    if (!nodes) return;
    const ctx = audioEngine.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const res = resolveCombatHysteresis(combatEngaged, combatIntensity);
    combatEngaged = res.engaged;

    const tc =
      rampSec ??
      (res.tensionGain > 0 ? SOUNDSCAPE_SPEC.hysteresis.upRampSec : SOUNDSCAPE_SPEC.hysteresis.downRampSec);

    // Smooth vertical layering: tension strings + rhythmic pulse fade in/out cleanly
    rampParam(nodes.tensionGain.gain, res.tensionGain * 0.17, tc, { now });
    rampParam(nodes.tensionFilter.frequency, 460 + res.tensionGain * 920, tc, { now });
    rampParam(nodes.pulseDepth.gain, res.tensionGain * 0.065, tc, { now });
    rampParam(nodes.calmGain.gain, 0.115 - res.tensionGain * 0.025, tc, { now });
  }

  function buildContinuousBed() {
    if (nodes || disposed) return;
    const ctx = audioEngine.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Misty river valley ambience (ambience bus)
    const ambGain = ctx.createGain();
    ambGain.gain.setValueAtTime(0.0001, now);
    audioEngine.connectToBus(ambGain, 'ambience');

    const riverBuf = audioEngine.getNoiseBuffer('brown', {
      durationSec: 4.5,
      seed: SOUNDSCAPE_SPEC.noiseSeed,
      stereo: true,
    });
    const riverSrc = ctx.createBufferSource();
    riverSrc.buffer = riverBuf;
    riverSrc.loop = true;

    const riverLp = ctx.createBiquadFilter();
    riverLp.type = 'lowpass';
    riverLp.frequency.setValueAtTime(480, now);

    const mistBuf = audioEngine.getNoiseBuffer('pink', {
      durationSec: 4.0,
      seed: SOUNDSCAPE_SPEC.noiseSeed + 11,
      stereo: true,
    });
    const mistSrc = ctx.createBufferSource();
    mistSrc.buffer = mistBuf;
    mistSrc.loop = true;

    const mistBp = ctx.createBiquadFilter();
    mistBp.type = 'bandpass';
    mistBp.frequency.setValueAtTime(1080, now);
    mistBp.Q.setValueAtTime(1.1, now);
    const mistGain = ctx.createGain();
    mistGain.gain.setValueAtTime(0.24, now);

    riverSrc.connect(riverLp);
    riverLp.connect(ambGain);
    mistSrc.connect(mistBp);
    mistBp.connect(mistGain);
    mistGain.connect(ambGain);

    // 2. Calm Watch harmonic bed (music bus — synced start with tension layer!)
    const calmFilter = ctx.createBiquadFilter();
    calmFilter.type = 'lowpass';
    calmFilter.frequency.setValueAtTime(720, now);
    const calmGain = ctx.createGain();
    calmGain.gain.setValueAtTime(0.0001, now);
    calmFilter.connect(calmGain);
    audioEngine.connectToBus(calmGain, 'music');

    const calmOscs = [
      { midi: 38, type: 'sine', level: 0.46, detune: -2 }, // D2
      { midi: 50, type: 'triangle', level: 0.28, detune: 3 }, // D3
      { midi: 57, type: 'sine', level: 0.26, detune: -4 }, // A3
    ].map((v) => {
      const o = ctx.createOscillator();
      o.type = v.type;
      o.frequency.setValueAtTime(midiToHz(v.midi), now);
      o.detune.setValueAtTime(v.detune, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(v.level, now);
      o.connect(g);
      g.connect(calmFilter);
      o.start(now);
      return o;
    });

    // 3. Synchronized adaptive tension layer (starts on exact same ctx.currentTime!)
    const tensionFilter = ctx.createBiquadFilter();
    tensionFilter.type = 'lowpass';
    tensionFilter.frequency.setValueAtTime(480, now);
    tensionFilter.Q.setValueAtTime(1.4, now);

    const tensionGain = ctx.createGain();
    tensionGain.gain.setValueAtTime(0, now);
    tensionFilter.connect(tensionGain);
    audioEngine.connectToBus(tensionGain, 'music');

    // Dorian tension voices (F3, C4, A3 pulse)
    const tensionOscs = [
      { midi: 53, type: 'triangle', level: 0.34, detune: -5 }, // F3
      { midi: 60, type: 'triangle', level: 0.25, detune: 6 }, // C4
      { midi: 45, type: 'sine', level: 0.42, detune: 0 }, // A2
    ].map((v) => {
      const o = ctx.createOscillator();
      o.type = v.type;
      o.frequency.setValueAtTime(midiToHz(v.midi), now);
      o.detune.setValueAtTime(v.detune, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(v.level, now);
      o.connect(g);
      g.connect(tensionFilter);
      o.start(now);
      return o;
    });

    // Slow rhythmic combat pulse LFO modulating tension layer gain gently (~104 BPM half-bar)
    const pulseLfo = ctx.createOscillator();
    pulseLfo.type = 'sine';
    pulseLfo.frequency.setValueAtTime(1.73, now);
    const pulseDepth = ctx.createGain();
    pulseDepth.gain.setValueAtTime(0, now);
    pulseLfo.connect(pulseDepth);
    pulseDepth.connect(tensionGain.gain);

    riverSrc.start(now);
    mistSrc.start(now);
    pulseLfo.start(now);

    nodes = {
      ambGain,
      riverSrc,
      mistSrc,
      calmGain,
      calmOscs,
      tensionFilter,
      tensionGain,
      tensionOscs,
      pulseLfo,
      pulseDepth,
    };

    rampParam(ambGain.gain, 0.22, 0.45, { now });
    applyAdaptiveMix(0.45);
  }

  function start() {
    if (disposed) return false;
    running = true;
    if (audioEngine.isReady()) {
      buildContinuousBed();
      return true;
    }
    if (!unsubUnlock) {
      unsubUnlock = audioEngine.onUnlock(() => {
        if (running && !disposed) buildContinuousBed();
      });
    }
    return false;
  }

  function stop() {
    running = false;
    if (!nodes) return;
    const ctx = audioEngine.getContext();
    const now = ctx ? ctx.currentTime : 0;
    const old = nodes;
    nodes = null;

    if (ctx) {
      rampParam(old.ambGain.gain, 0, 0.12, { mode: 'linear', now });
      rampParam(old.calmGain.gain, 0, 0.12, { mode: 'linear', now });
      rampParam(old.tensionGain.gain, 0, 0.12, { mode: 'linear', now });
      const stopAt = now + 0.16;
      for (const s of [old.riverSrc, old.mistSrc, old.pulseLfo, ...old.calmOscs, ...old.tensionOscs]) {
        try {
          s.stop(stopAt);
        } catch {
          // Ignore
        }
      }
    }
  }

  function setCombatIntensity(intensity01) {
    combatIntensity = clamp(Number(intensity01) || 0, 0, 1);
    const res = resolveCombatHysteresis(combatEngaged, combatIntensity);
    combatEngaged = res.engaged;
    applyAdaptiveMix();
    return res;
  }

  function playPlaceTower(type = 'archer', pan = 0) {
    return placeFoley.trigger({ type, pan });
  }

  function playUndoTower(pan = 0) {
    if (!audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('ui');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;
    const panner = createPanner(ctx, clamp(pan, -0.75, 0.75));
    panner.connect(busNode);

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(midiToHz(62), now);
    osc.frequency.linearRampToValueAtTime(midiToHz(55), now + 0.11);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.008);
    g.gain.setTargetAtTime(0.0001, now + 0.03, 0.05);
    osc.connect(g);
    g.connect(panner);
    osc.start(now);
    osc.stop(now + 0.25);
    return true;
  }

  function playShot(type = 'archer', pan = 0) {
    if (type === 'lantern') return lanternShotFoley.trigger({ pan });
    if (type === 'ballista') return ballistaShotFoley.trigger({ pan });
    return archerShotFoley.trigger({ pan });
  }

  function playImpact(type = 'archer', isKillOrOpts = false, pan = 0) {
    const isObj = isKillOrOpts && typeof isKillOrOpts === 'object';
    const isKill = isObj ? Boolean(isKillOrOpts.isKill) : Boolean(isKillOrOpts);
    const effPan = isObj && isKillOrOpts.pan !== undefined ? isKillOrOpts.pan : pan;
    if (type === 'lantern') return lanternHitFoley.trigger({ isKill, pan: effPan });
    if (type === 'ballista') return ballistaImpactFoley.trigger({ isKill, pan: effPan });
    return archerHitFoley.trigger({ isKill, pan: effPan });
  }

  /**
   * Distant bronze watch-horn announcing wave onset.
   */
  function playWaveHorn(waveNum = 1) {
    if (!audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('sfx');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;

    audioEngine.duckMusic({ depthDb: -5.0, attackSec: 0.04, holdSec: 0.3, releaseSec: 0.45 });

    const rootMidi = waveNum >= 3 ? 45 : 50; // Deepens dramatically for final wave 3
    const fifthMidi = rootMidi + 7;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(980, now);
    lp.frequency.linearRampToValueAtTime(1450, now + 0.24);
    lp.frequency.linearRampToValueAtTime(720, now + 0.95);
    lp.connect(busNode);

    [
      { midi: rootMidi, offset: 0, dur: 0.85, level: 0.14 },
      { midi: fifthMidi, offset: 0.14, dur: 0.78, level: 0.11 },
    ].forEach((n) => {
      const t = now + n.offset;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToHz(n.midi) * 0.985, t);
      osc.frequency.linearRampToValueAtTime(midiToHz(n.midi), t + 0.07);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(n.level, t + 0.09);
      g.gain.setTargetAtTime(0.0001, t + n.dur * 0.55, 0.22);
      osc.connect(g);
      g.connect(lp);
      osc.start(t);
      osc.stop(t + n.dur + 0.45);
    });
    return true;
  }

  /**
   * Urgent yet musical valley breach warning horn (clear 450-1200 Hz presence + ducking).
   */
  function playBreach() {
    if (!audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('sfx');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;

    audioEngine.duckMusic({ depthDb: -7.5, attackSec: 0.02, holdSec: 0.32, releaseSec: 0.45 });

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(720, now);
    bp.Q.setValueAtTime(1.1, now);
    bp.connect(busNode);

    // Tense minor-second warning interval: A2 -> Bb2 + upper octave harmonic for small speakers
    [
      { midi: 45, nextMidi: 46, level: 0.22 },
      { midi: 57, nextMidi: 58, level: 0.13 },
    ].forEach((voice) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToHz(voice.midi), now);
      osc.frequency.setValueAtTime(midiToHz(voice.nextMidi), now + 0.18);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(voice.level, now + 0.03);
      g.gain.setTargetAtTime(0.0001, now + 0.34, 0.16);
      osc.connect(g);
      g.connect(bp);
      osc.start(now);
      osc.stop(now + 0.95);
    });
    return true;
  }

  /**
   * Warm victory resolution chord or reflective D-Dorian defeat cadence; settles tension cleanly.
   */
  function playOutcome(won = true) {
    setCombatIntensity(0);
    if (!audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('music');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;

    if (won) {
      // Warm triumphant D-major resolution (D4 - F#4 - A4 - D5 - E5)
      const notes = [62, 66, 69, 74, 76];
      notes.forEach((midi, i) => {
        const t = now + i * 0.068;
        const osc = ctx.createOscillator();
        osc.type = i % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(midiToHz(midi), t);

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(2400, t);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.11, t + 0.025);
        g.gain.setTargetAtTime(0.0001, t + 0.22, 0.55);

        osc.connect(lp);
        lp.connect(g);
        g.connect(busNode);
        osc.start(t);
        osc.stop(t + 2.2);
      });
      return true;
    }

    // Reflective, dignified D-Dorian cadence (invites immediate "swap one tower" retry)
    const chords = [
      { offset: 0, notes: [62, 65, 69] }, // Dm
      { offset: 0.34, notes: [60, 64, 67] }, // C
      { offset: 0.68, notes: [50, 57, 62] }, // Open D5
    ];
    for (const ch of chords) {
      for (const midi of ch.notes) {
        const t = now + ch.offset;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(midiToHz(midi), t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.078, t + 0.04);
        g.gain.setTargetAtTime(0.0001, t + 0.18, 0.34);
        osc.connect(g);
        g.connect(busNode);
        osc.start(t);
        osc.stop(t + 1.5);
      }
    }
    return true;
  }

  function playUiHover() {
    if (!audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('ui');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToHz(69), now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.032, now + 0.004);
    g.gain.setTargetAtTime(0.0001, now + 0.01, 0.025);
    osc.connect(g);
    g.connect(busNode);
    osc.start(now);
    osc.stop(now + 0.1);
    return true;
  }

  function dispose() {
    if (disposed) return;
    stop();
    disposed = true;
    if (unsubUnlock) {
      unsubUnlock();
      unsubUnlock = null;
    }
  }

  return {
    spec: SOUNDSCAPE_SPEC,
    start,
    startAmbience: start,
    stop,
    setCombatIntensity,
    playPlaceTower,
    playUndoTower,
    playShot,
    playImpact,
    playWaveHorn,
    playBreach,
    playOutcome,
    playUiHover,
    getState: () => ({ running, combatEngaged, combatIntensity }),
    dispose,
  };
}
