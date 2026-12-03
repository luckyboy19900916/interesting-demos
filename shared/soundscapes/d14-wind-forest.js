/**
 * X28 Mastercraft — D14《风中像素林》 Bespoke Web Audio Soundscape
 * Palette: G-major sunlit woodland (G4..E6)
 * Features:
 *  - Base quiet meadow breeze + continuous stereo-panned gust wave foliage & wind voice
 *  - StereoPannerNode + resonant bandpass filter dynamically tracking gust front X across:
 *      West Oak (deep woody rustle ~740 Hz) -> Center Birch (crisp papery shimmer ~2180 Hz) -> East Spruce (airy needle hiss ~1460 Hz)
 *  - Immediate directional gust launch whoosh + multi-variant papery leaf-flurry Foley
 *  - Soft sporadic distant woodland bird glides & warm bamboo wind-chime notes (auto-paused cleanly)
 */

import { clamp, createSeededRng, midiToHz, rampParam } from '../audio-engine.js';

export const SOUNDSCAPE_SPEC = Object.freeze({
  id: 'd14-wind-forest',
  title: 'D14 Wind-Swept Pixel Forest',
  key: 'G major pentatonic',
  scaleMidi: Object.freeze([67, 69, 71, 74, 76, 79, 81, 83, 86, 88]), // G4, A4, B4, D5, E5, G5, A5, B5, D6, E6
  noiseSeed: 14143,
  reverbSeed: 14197,
  speciesAcoustic: Object.freeze({
    oak: Object.freeze({ freqHz: 740, q: 1.35, airHz: 320 }),
    birch: Object.freeze({ freqHz: 2180, q: 2.05, airHz: 510 }),
    spruce: Object.freeze({ freqHz: 1460, q: 2.75, airHz: 420 }),
  }),
});

function createPanner(ctx, pan = 0) {
  if (typeof ctx.createStereoPanner === 'function') {
    const p = ctx.createStereoPanner();
    p.pan.setValueAtTime(clamp(pan, -0.92, 0.92), ctx.currentTime);
    return p;
  }
  return ctx.createGain();
}

/**
 * Pure helper: compute resonant bandpass center frequency & Q from species weights or pan X.
 * Exported for deterministic verification!
 */
export function computeForestFilterTarget(pan = 0, speciesWeights = null) {
  let wOak = 0;
  let wBirch = 0;
  let wSpruce = 0;

  if (
    speciesWeights &&
    Number.isFinite(speciesWeights.oak) &&
    Number.isFinite(speciesWeights.birch) &&
    Number.isFinite(speciesWeights.spruce)
  ) {
    wOak = Math.max(0, speciesWeights.oak);
    wBirch = Math.max(0, speciesWeights.birch);
    wSpruce = Math.max(0, speciesWeights.spruce);
  } else {
    // Derive smooth Gaussian-like spatial weights across pan [-1..+1] (west oak -> center birch -> east spruce)
    const x = clamp((pan + 1) * 0.5, 0, 1);
    wOak = Math.exp(-Math.pow((x - 0.18) / 0.28, 2));
    wBirch = Math.exp(-Math.pow((x - 0.5) / 0.26, 2));
    wSpruce = Math.exp(-Math.pow((x - 0.82) / 0.28, 2));
  }

  const total = wOak + wBirch + wSpruce || 1;
  wOak /= total;
  wBirch /= total;
  wSpruce /= total;

  const sp = SOUNDSCAPE_SPEC.speciesAcoustic;
  return {
    foliageHz: sp.oak.freqHz * wOak + sp.birch.freqHz * wBirch + sp.spruce.freqHz * wSpruce,
    foliageQ: sp.oak.q * wOak + sp.birch.q * wBirch + sp.spruce.q * wSpruce,
    airHz: sp.oak.airHz * wOak + sp.birch.airHz * wBirch + sp.spruce.airHz * wSpruce,
    weights: { oak: wOak, birch: wBirch, spruce: wSpruce },
  };
}

export function createWindForestSoundscape(audioEngine, options = {}) {
  const rng = createSeededRng(options.seed ?? SOUNDSCAPE_SPEC.noiseSeed);
  const scale = SOUNDSCAPE_SPEC.scaleMidi;
  const autoAmbientNotes = options.autoAmbientNotes !== false;

  let running = false;
  let paused = false;
  let disposed = false;
  let unsubUnlock = null;
  let ambientTimer = null;
  let nodes = null;
  let lastGustState = { intensity: 0, pan: 0, velocity: 0 };

  // Multi-variant delicate leaf-detach flurry Foley
  const leafFoley = audioEngine.createFoleyTrigger({
    bus: 'sfx',
    cooldownMs: 70,
    maxPolyphony: 6,
    pitchSemitones: 1.0,
    gainDb: 1.8,
    filterJitter: 0.14,
    rng,
    variants: [0, 1, 2, 3].map((idx) => ({ ctx, engine, busNode, now, gainScale, filterScale, params }) => {
      const pan = clamp(params.pan ?? 0, -0.9, 0.9);
      const count = clamp(Math.round(params.count ?? 4), 1, 12);
      const panner = createPanner(ctx, pan);
      panner.connect(busNode);

      const whiteBuf = engine.getNoiseBuffer('white', { durationSec: 2.0, seed: SOUNDSCAPE_SPEC.noiseSeed + 19 });
      const bursts = Math.min(4, Math.max(1, Math.ceil(count / 2)));

      if (whiteBuf) {
        for (let b = 0; b < bursts; b++) {
          const t = now + b * (0.042 + rng() * 0.035);
          const src = ctx.createBufferSource();
          src.buffer = whiteBuf;
          src.loop = true;

          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime((2400 + idx * 320 + b * 280) * filterScale, t);
          bp.Q.setValueAtTime(2.6, t);

          const g = ctx.createGain();
          const peak = (0.045 + Math.min(0.045, count * 0.005)) * gainScale;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(peak, t + 0.012);
          g.gain.setTargetAtTime(0.0001, t + 0.025, 0.042);

          src.connect(bp);
          bp.connect(g);
          g.connect(panner);
          src.start(t, (idx * 0.37 + b * 0.29) % 1.4);
          src.stop(t + 0.22);
        }
      }
      return 0.35;
    }),
  });

  function clearAmbientTimer() {
    if (ambientTimer !== null) {
      clearTimeout(ambientTimer);
      ambientTimer = null;
    }
  }

  function scheduleNextForestNote() {
    clearAmbientTimer();
    if (!running || disposed || !autoAmbientNotes) return;
    const delayMs = 4600 + Math.floor(rng() * 5200);
    ambientTimer = setTimeout(() => {
      ambientTimer = null;
      if (!running || disposed) return;
      if (!paused && audioEngine.isReady() && !audioEngine.isMuted()) {
        playForestNote({ kind: rng() < 0.52 ? 'bird' : 'chime' });
      }
      scheduleNextForestNote();
    }, delayMs);
  }

  function buildContinuousGraph() {
    if (nodes || disposed) return;
    const ctx = audioEngine.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Quiet woodland air bed (always breathing subtly)
    const baseGain = ctx.createGain();
    baseGain.gain.setValueAtTime(0.0001, now);
    audioEngine.connectToBus(baseGain, 'ambience');

    const pinkBuf = audioEngine.getNoiseBuffer('pink', {
      durationSec: 4.5,
      seed: SOUNDSCAPE_SPEC.noiseSeed,
      stereo: true,
    });
    const baseSrc = ctx.createBufferSource();
    baseSrc.buffer = pinkBuf;
    baseSrc.loop = true;

    const baseLp = ctx.createBiquadFilter();
    baseLp.type = 'lowpass';
    baseLp.frequency.setValueAtTime(590, now);
    baseLp.Q.setValueAtTime(0.7, now);

    baseSrc.connect(baseLp);
    baseLp.connect(baseGain);

    // 2. Dynamic stereo-panned gust wave voice (tracks west oak -> center birch -> east spruce)
    const gustSrc = ctx.createBufferSource();
    gustSrc.buffer = pinkBuf;
    gustSrc.loop = true;

    // Species-tracking foliage rustle bandpass
    const foliageBp = ctx.createBiquadFilter();
    foliageBp.type = 'bandpass';
    foliageBp.frequency.setValueAtTime(1450, now);
    foliageBp.Q.setValueAtTime(1.9, now);

    // Warm wind body resonance
    const windBodyBp = ctx.createBiquadFilter();
    windBodyBp.type = 'bandpass';
    windBodyBp.frequency.setValueAtTime(420, now);
    windBodyBp.Q.setValueAtTime(1.6, now);

    const windBodyGain = ctx.createGain();
    windBodyGain.gain.setValueAtTime(0.65, now);

    // Subtle airy breeze harmonic whistle (sine modulated only on strong gusts)
    const breezeTone = ctx.createOscillator();
    breezeTone.type = 'sine';
    breezeTone.frequency.setValueAtTime(420, now);
    const breezeToneGain = ctx.createGain();
    breezeToneGain.gain.setValueAtTime(0, now);

    const gustGain = ctx.createGain();
    gustGain.gain.setValueAtTime(0, now);

    const gustPanner = createPanner(ctx, 0);

    gustSrc.connect(foliageBp);
    gustSrc.connect(windBodyBp);
    foliageBp.connect(gustGain);
    windBodyBp.connect(windBodyGain);
    windBodyGain.connect(gustGain);
    breezeTone.connect(breezeToneGain);
    breezeToneGain.connect(gustGain);

    gustGain.connect(gustPanner);
    audioEngine.connectToBus(gustPanner, 'ambience');

    baseSrc.start(now);
    gustSrc.start(now, 1.3);
    breezeTone.start(now);

    nodes = {
      baseSrc,
      baseGain,
      gustSrc,
      foliageBp,
      windBodyBp,
      breezeTone,
      breezeToneGain,
      gustGain,
      gustPanner,
    };

    rampParam(baseGain.gain, 0.16, 0.45, { now });
    updateGust(lastGustState);
  }

  function start() {
    if (disposed) return false;
    running = true;
    scheduleNextForestNote();
    if (audioEngine.isReady()) {
      buildContinuousGraph();
      return true;
    }
    if (!unsubUnlock) {
      unsubUnlock = audioEngine.onUnlock(() => {
        if (running && !disposed) buildContinuousGraph();
      });
    }
    return false;
  }

  function stop() {
    running = false;
    clearAmbientTimer();
    if (!nodes) return;
    const ctx = audioEngine.getContext();
    const now = ctx ? ctx.currentTime : 0;
    const old = nodes;
    nodes = null;

    if (ctx) {
      rampParam(old.baseGain.gain, 0, 0.1, { mode: 'linear', now });
      rampParam(old.gustGain.gain, 0, 0.08, { mode: 'linear', now });
      const stopAt = now + 0.14;
      for (const s of [old.baseSrc, old.gustSrc, old.breezeTone]) {
        try {
          s.stop(stopAt);
        } catch {
          // Ignore
        }
      }
    }
  }

  function setPaused(nextPaused) {
    paused = Boolean(nextPaused);
    if (paused && nodes) {
      const ctx = audioEngine.getContext();
      if (ctx) {
        rampParam(nodes.gustGain.gain, 0, 0.07, { now: ctx.currentTime });
      }
    }
    return paused;
  }

  /**
   * Dynamically track gust front stereo pan & tree-species resonant filter across the clearing.
   */
  function updateGust(state = {}) {
    const intensity = clamp(Number(state.intensity ?? state.strength ?? 0) || 0, 0, 1);
    const pan = clamp(
      Number(
        state.pan !== undefined ? state.pan : state.x !== undefined ? (state.x - 0.5) * 1.75 : 0,
      ) || 0,
      -0.9,
      0.9,
    );
    const velocity = Number(state.velocity) || 0;
    const isPaused = state.paused !== undefined ? Boolean(state.paused) : paused;
    lastGustState = { intensity, pan, velocity, speciesWeights: state.speciesWeights || null };

    const target = computeForestFilterTarget(pan, state.speciesWeights);

    if (!nodes) return target;
    const ctx = audioEngine.getContext();
    if (!ctx) return target;
    const now = ctx.currentTime;

    const eff = isPaused ? 0 : intensity;
    const gainTarget = eff > 0.01 ? Math.pow(eff, 1.35) * 0.42 : 0;
    const speedLift = clamp(Math.abs(velocity) * 120, 0, 380);

    rampParam(nodes.gustGain.gain, gainTarget, gainTarget === 0 ? 0.09 : 0.05, { now });
    rampParam(nodes.foliageBp.frequency, clamp(target.foliageHz + speedLift, 450, 3600), 0.06, { now });
    rampParam(nodes.foliageBp.Q, target.foliageQ, 0.08, { now });
    rampParam(nodes.windBodyBp.frequency, target.airHz + eff * 140, 0.07, { now });
    rampParam(nodes.breezeTone.frequency, target.airHz * 1.15 + eff * 90, 0.09, { now });
    rampParam(nodes.breezeToneGain.gain, eff > 0.35 ? (eff - 0.35) * 0.022 : 0, 0.1, { now });

    if (nodes.gustPanner.pan) {
      rampParam(nodes.gustPanner.pan, pan, 0.05, { now });
    }
    return target;
  }

  /**
   * Immediate tactile gust launch whoosh from west or east clearing edge.
   */
  function triggerGustLaunch(direction = 'east', strength = 0.85) {
    if (!audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('sfx');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;
    const str = clamp(Number(strength) || 0.8, 0.2, 1.2);

    // Direction: 'west' means wind arrives from west (left) or blows westward?
    // Handle both cleanly: 'west' launches from west/left (-0.78 -> +0.2) if treated as origin,
    // or if 'east' launches from east/right (+0.78 -> -0.2); either way audible spatial sweep!
    const fromLeft = direction === 'west' || direction === 'right' || direction === 'west-to-east' || direction === 1;
    const startPan = fromLeft ? -0.78 : 0.78;
    const endPan = fromLeft ? 0.28 : -0.28;

    const panner = createPanner(ctx, startPan);
    if (panner.pan) {
      panner.pan.linearRampToValueAtTime(endPan, now + 0.55);
    }
    panner.connect(busNode);

    const pinkBuf = audioEngine.getNoiseBuffer('pink', { durationSec: 2.5, seed: SOUNDSCAPE_SPEC.noiseSeed + 29 });
    if (pinkBuf) {
      const src = ctx.createBufferSource();
      src.buffer = pinkBuf;
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(fromLeft ? 540 : 1280, now);
      bp.frequency.linearRampToValueAtTime(fromLeft ? 1680 : 720, now + 0.45);
      bp.Q.setValueAtTime(1.5, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.2 * str, now + 0.08);
      g.gain.setTargetAtTime(0.0001, now + 0.22, 0.16);

      src.connect(bp);
      bp.connect(g);
      g.connect(panner);
      src.start(now, rng() * 1.4);
      src.stop(now + 0.85);
    }

    // Subtle distant bamboo wind chime harmonic nudged by strong gusts
    if (str >= 0.55) {
      playForestNote({ kind: 'chime', pan: startPan * 0.7, level: 0.65 });
    }
    return true;
  }

  function triggerLeafFlurry(pan = 0, count = 4) {
    return leafFoley.trigger({ pan, count });
  }

  /**
   * Soft sporadic distant woodland bird call or wooden forest chime.
   */
  function playForestNote({ kind = 'auto', pan, level = 1.0 } = {}) {
    if (!audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('music');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;
    const chosenKind = kind === 'auto' ? (rng() < 0.5 ? 'bird' : 'chime') : kind;
    const p = clamp(pan ?? (rng() * 1.4 - 0.7), -0.85, 0.85);
    const panner = createPanner(ctx, p);
    panner.connect(busNode);

    if (chosenKind === 'bird') {
      // Soft distant woodland warbler two-syllable glide
      const baseHz = 2150 + rng() * 650;
      const syllables = [
        { offset: 0, f0: baseHz, f1: baseHz * 1.18, dur: 0.095 },
        { offset: 0.14, f0: baseHz * 1.12, f1: baseHz * 0.92, dur: 0.12 },
      ];
      for (const s of syllables) {
        const t = now + s.offset;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(s.f0, t);
        osc.frequency.linearRampToValueAtTime(s.f1, t + s.dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.026 * level, t + 0.018);
        g.gain.setTargetAtTime(0.0001, t + s.dur * 0.65, 0.032);
        osc.connect(g);
        g.connect(panner);
        osc.start(t);
        osc.stop(t + s.dur + 0.14);
      }
      return true;
    }

    // Warm hollow bamboo/woodland wind-chime note on G-major pentatonic
    const noteMidi = scale[3 + Math.floor(rng() * 6)];
    const hz = midiToHz(noteMidi);
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(hz, now);

    const partial = ctx.createOscillator();
    partial.type = 'sine';
    partial.frequency.setValueAtTime(hz * 2.756, now); // authentic hollow tube partial

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.048 * level, now + 0.012);
    g.gain.setTargetAtTime(0.0001, now + 0.04, 0.32);

    const pg = ctx.createGain();
    pg.gain.setValueAtTime(0.0001, now);
    pg.gain.linearRampToValueAtTime(0.011 * level, now + 0.008);
    pg.gain.setTargetAtTime(0.0001, now + 0.02, 0.08);

    osc.connect(g);
    partial.connect(pg);
    g.connect(panner);
    pg.connect(panner);
    osc.start(now);
    partial.start(now);
    osc.stop(now + 1.35);
    partial.stop(now + 0.45);
    return true;
  }

  function playResetBreeze() {
    updateGust({ intensity: 0, pan: 0, velocity: 0 });
    return playForestNote({ kind: 'chime', pan: 0, level: 0.7 });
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
    setPaused,
    updateGust,
    triggerGustLaunch,
    triggerLeafFlurry,
    playForestNote,
    playResetBreeze,
    getState: () => ({ running, paused, gust: { ...lastGustState } }),
    dispose,
  };
}
