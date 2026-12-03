/**
 * X28 Mastercraft — D02《雾里航路》 Bespoke Web Audio Soundscape
 * Palette: C minor / Aeolian misty maritime harbor (C2..G5)
 * Features:
 *  - Continuous misty sea swell + tide-dependent surf roar (high tide) vs calm low-tide passage
 *  - Continuous wooden hull/water glide voice modulated smoothly by vessel sailing speed
 *  - Distant atmospheric bronze foghorn (C2 + G2) with subtle air rolloff
 *  - Multi-variant iron anchor chain clink, gentle foamy washback splash, and warm brass lighthouse bell
 */

import { clamp, createSeededRng, midiToHz, rampParam } from '../audio-engine.js';

export const SOUNDSCAPE_SPEC = Object.freeze({
  id: 'd02-fog-harbour',
  title: 'D02 Misty Fog Harbour',
  key: 'C minor Aeolian',
  scaleMidi: Object.freeze([36, 43, 48, 50, 51, 55, 58, 60, 62, 67]), // C2, G2, C3, D3, Eb3, G3, Bb3, C4, D4, G4
  noiseSeed: 20219,
  reverbSeed: 20261,
  tideProfile: Object.freeze({
    lowSurfHz: 340,
    highSurfHz: 1180,
    swellBaseHz: 210,
  }),
});

function createPanner(ctx, pan = 0) {
  if (typeof ctx.createStereoPanner === 'function') {
    const p = ctx.createStereoPanner();
    p.pan.setValueAtTime(clamp(pan, -0.9, 0.9), ctx.currentTime);
    return p;
  }
  return ctx.createGain();
}

function normalizeTide(tide) {
  if (typeof tide === 'number') return clamp(tide, 0, 1);
  if (tide === 'low' || tide === 'calm' || tide === 'ebb') return 0;
  return 1; // 'high' / 'flood' default
}

export function createFogHarbourSoundscape(audioEngine, options = {}) {
  const rng = createSeededRng(options.seed ?? SOUNDSCAPE_SPEC.noiseSeed);

  let running = false;
  let disposed = false;
  let tideLevel = normalizeTide(options.initialTide ?? 'high');
  let sailSpeed = 0;
  let sailPan = 0;
  let unsubUnlock = null;
  let nodes = null;

  // Multi-variant iron anchor chain clink + muted water plunge
  const anchorFoley = audioEngine.createFoleyTrigger({
    bus: 'sfx',
    cooldownMs: 120,
    maxPolyphony: 4,
    pitchSemitones: 0.7,
    gainDb: 1.5,
    filterJitter: 0.09,
    rng,
    variants: [0, 1, 2, 3].map((idx) => ({ ctx, engine, busNode, now, pitchRatio, gainScale, filterScale, params }) => {
      const panner = createPanner(ctx, clamp(params.pan ?? -0.25, -0.8, 0.8));
      panner.connect(busNode);

      // 3 rapid metallic chain link clinks (inharmonic sine pairs, clear 1-3 kHz presence)
      for (let link = 0; link < 3; link++) {
        const t = now + link * 0.048;
        const baseHz = (1380 + idx * 95 + link * 160) * pitchRatio;
        for (const mult of [1, 1.58]) {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(baseHz * mult, t);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime((mult === 1 ? 0.095 : 0.045) * gainScale, t + 0.004);
          g.gain.setTargetAtTime(0.0001, t + 0.014, 0.042);
          osc.connect(g);
          g.connect(panner);
          osc.start(t);
          osc.stop(t + 0.24);
        }
      }

      // Soft water drop splash immediately following chain links
      const splashBuf = engine.getNoiseBuffer('pink', { durationSec: 2.0, seed: SOUNDSCAPE_SPEC.noiseSeed + 17 });
      if (splashBuf) {
        const t = now + 0.13;
        const src = ctx.createBufferSource();
        src.buffer = splashBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(780 * filterScale, t);
        bp.Q.setValueAtTime(1.4, t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.14 * gainScale, t + 0.02);
        g.gain.setTargetAtTime(0.0001, t + 0.05, 0.095);
        src.connect(bp);
        bp.connect(g);
        g.connect(panner);
        src.start(t, idx * 0.31);
        src.stop(t + 0.45);
      }
      return 0.55;
    }),
  });

  // Multi-variant gentle washback splash (when high-tide gate pushes vessel back)
  const washbackFoley = audioEngine.createFoleyTrigger({
    bus: 'sfx',
    cooldownMs: 180,
    maxPolyphony: 3,
    pitchSemitones: 0.6,
    gainDb: 1.4,
    filterJitter: 0.1,
    rng,
    variants: [0, 1, 2].map((idx) => ({ ctx, engine, busNode, now, gainScale, filterScale, params }) => {
      const pan = clamp(params.pan ?? 0.25, -0.8, 0.8);
      const panner = createPanner(ctx, pan);
      if (panner.pan) {
        panner.pan.linearRampToValueAtTime(clamp(pan - 0.45, -0.85, 0.85), now + 0.65);
      }
      panner.connect(busNode);

      const surfBuf = engine.getNoiseBuffer('pink', { durationSec: 2.5, seed: SOUNDSCAPE_SPEC.noiseSeed + 29 });
      if (surfBuf) {
        const src = ctx.createBufferSource();
        src.buffer = surfBuf;
        src.loop = true;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime((1350 + idx * 140) * filterScale, now);
        bp.frequency.linearRampToValueAtTime(420, now + 0.55);
        bp.Q.setValueAtTime(1.2, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.24 * gainScale, now + 0.055);
        g.gain.setTargetAtTime(0.0001, now + 0.16, 0.2);
        src.connect(bp);
        bp.connect(g);
        g.connect(panner);
        src.start(now, idx * 0.43);
        src.stop(now + 0.95);
      }

      // Soft low wood-hull bump
      const bump = ctx.createOscillator();
      bump.type = 'sine';
      bump.frequency.setValueAtTime(118, now);
      bump.frequency.linearRampToValueAtTime(62, now + 0.12);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.0001, now);
      bg.gain.linearRampToValueAtTime(0.14 * gainScale, now + 0.01);
      bg.gain.setTargetAtTime(0.0001, now + 0.03, 0.07);
      bump.connect(bg);
      bg.connect(panner);
      bump.start(now);
      bump.stop(now + 0.34);
      return 0.85;
    }),
  });

  function applyTideAndSail(rampSec = 0.35) {
    if (!nodes) return;
    const ctx = audioEngine.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // High tide: rolling surf roar at tide gate; Low tide: hushed calm water channel
    const surfGainTarget = 0.055 + tideLevel * 0.22;
    const surfHzTarget =
      SOUNDSCAPE_SPEC.tideProfile.lowSurfHz +
      tideLevel * (SOUNDSCAPE_SPEC.tideProfile.highSurfHz - SOUNDSCAPE_SPEC.tideProfile.lowSurfHz);

    rampParam(nodes.surfGain.gain, surfGainTarget, rampSec, { now });
    rampParam(nodes.surfFilter.frequency, surfHzTarget, rampSec, { now });

    // Hull/water bow glide scales smoothly with vessel movement speed
    const spd = clamp(sailSpeed, 0, 1.2);
    const glideGainTarget = spd > 0.02 ? Math.pow(spd, 1.1) * 0.19 : 0;
    rampParam(nodes.glideGain.gain, glideGainTarget, glideGainTarget === 0 ? 0.12 : 0.07, { now });
    rampParam(nodes.glideFilter.frequency, 460 + spd * 820, 0.09, { now });
    if (nodes.glidePanner.pan) {
      rampParam(nodes.glidePanner.pan, clamp(sailPan, -0.85, 0.85), 0.08, { now });
    }
  }

  function buildContinuousBed() {
    if (nodes || disposed) return;
    const ctx = audioEngine.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const ambMaster = ctx.createGain();
    ambMaster.gain.setValueAtTime(0.0001, now);
    audioEngine.connectToBus(ambMaster, 'ambience');

    // 1. Deep misty sea swell (slowly breathing stereo brown noise)
    const brownBuf = audioEngine.getNoiseBuffer('brown', {
      durationSec: 4.5,
      seed: SOUNDSCAPE_SPEC.noiseSeed,
      stereo: true,
    });
    const swellSrc = ctx.createBufferSource();
    swellSrc.buffer = brownBuf;
    swellSrc.loop = true;

    const swellLp = ctx.createBiquadFilter();
    swellLp.type = 'lowpass';
    swellLp.frequency.setValueAtTime(SOUNDSCAPE_SPEC.tideProfile.swellBaseHz, now);
    swellLp.Q.setValueAtTime(0.9, now);

    const swellLfo = ctx.createOscillator();
    swellLfo.type = 'sine';
    swellLfo.frequency.setValueAtTime(0.12, now);
    const swellLfoDepth = ctx.createGain();
    swellLfoDepth.gain.setValueAtTime(75, now);
    swellLfo.connect(swellLfoDepth);
    swellLfoDepth.connect(swellLp.frequency);

    const swellGain = ctx.createGain();
    swellGain.gain.setValueAtTime(0.28, now);
    swellSrc.connect(swellLp);
    swellLp.connect(swellGain);
    swellGain.connect(ambMaster);

    // 2. Tide-gate surf roar vs calm low-tide passage (panned slightly right toward tide gate)
    const pinkBuf = audioEngine.getNoiseBuffer('pink', {
      durationSec: 4.0,
      seed: SOUNDSCAPE_SPEC.noiseSeed + 9,
      stereo: true,
    });
    const surfSrc = ctx.createBufferSource();
    surfSrc.buffer = pinkBuf;
    surfSrc.loop = true;

    const surfFilter = ctx.createBiquadFilter();
    surfFilter.type = 'bandpass';
    surfFilter.frequency.setValueAtTime(SOUNDSCAPE_SPEC.tideProfile.highSurfHz, now);
    surfFilter.Q.setValueAtTime(0.95, now);

    const surfGain = ctx.createGain();
    surfGain.gain.setValueAtTime(0.18, now);
    const surfPanner = createPanner(ctx, 0.32);

    surfSrc.connect(surfFilter);
    surfFilter.connect(surfGain);
    surfGain.connect(surfPanner);
    surfPanner.connect(ambMaster);

    // 3. Rhythmic hull/water bow glide voice (silent when vessel is moored)
    const glideSrc = ctx.createBufferSource();
    glideSrc.buffer = pinkBuf;
    glideSrc.loop = true;

    const glideFilter = ctx.createBiquadFilter();
    glideFilter.type = 'bandpass';
    glideFilter.frequency.setValueAtTime(640, now);
    glideFilter.Q.setValueAtTime(1.6, now);

    const glideGain = ctx.createGain();
    glideGain.gain.setValueAtTime(0, now);
    const glidePanner = createPanner(ctx, 0);

    glideSrc.connect(glideFilter);
    glideFilter.connect(glideGain);
    glideGain.connect(glidePanner);
    audioEngine.connectToBus(glidePanner, 'sfx');

    swellSrc.start(now);
    swellLfo.start(now);
    surfSrc.start(now, 0.7);
    glideSrc.start(now, 1.5);

    nodes = {
      ambMaster,
      swellSrc,
      swellLfo,
      surfSrc,
      surfFilter,
      surfGain,
      glideSrc,
      glideFilter,
      glideGain,
      glidePanner,
    };

    rampParam(ambMaster.gain, 1.0, 0.45, { now });
    applyTideAndSail(0.4);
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
      rampParam(old.ambMaster.gain, 0, 0.14, { mode: 'linear', now });
      rampParam(old.glideGain.gain, 0, 0.08, { mode: 'linear', now });
      const stopAt = now + 0.18;
      for (const s of [old.swellSrc, old.swellLfo, old.surfSrc, old.glideSrc]) {
        try {
          s.stop(stopAt);
        } catch {
          // Ignore
        }
      }
    }
  }

  function setTideState(tide) {
    tideLevel = normalizeTide(tide);
    applyTideAndSail(0.55);
    return tideLevel;
  }

  function setSailState({ speed = 0, pan = 0 } = {}) {
    sailSpeed = clamp(Number(speed) || 0, 0, 1.2);
    sailPan = clamp(Number(pan) || 0, -0.85, 0.85);
    applyTideAndSail(0.12);
    return { speed: sailSpeed, pan: sailPan };
  }

  /**
   * Distant atmospheric maritime foghorn (warm low-passed C2 + G2 fifth).
   */
  function playFoghorn({ distance = 0.7, pan = -0.35 } = {}) {
    if (!audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('music');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;
    const dist = clamp(Number(distance) || 0.7, 0.2, 1.0);

    const panner = createPanner(ctx, clamp(pan, -0.85, 0.85));
    panner.connect(busNode);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520 - dist * 160, now);
    lp.Q.setValueAtTime(1.1, now);
    lp.connect(panner);

    [
      { midi: 36, level: 0.16 * (1.2 - dist * 0.5) }, // C2
      { midi: 43, level: 0.1 * (1.2 - dist * 0.5) }, // G2
      { midi: 48, level: 0.07 * (1.2 - dist * 0.5) }, // C3 (phone-speaker audible presence)
    ].forEach((v) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToHz(v.midi) * 0.992, now);
      osc.frequency.linearRampToValueAtTime(midiToHz(v.midi), now + 0.18);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(v.level, now + 0.26);
      g.gain.setTargetAtTime(0.0001, now + 0.85, 0.45);
      osc.connect(g);
      g.connect(lp);
      osc.start(now);
      osc.stop(now + 2.4);
    });
    return true;
  }

  function playTideChange(nextTide = 'low') {
    setTideState(nextTide);
    return playFoghorn({ distance: 0.8, pan: nextTide === 'low' ? 0.35 : -0.35 });
  }

  function playAnchorDrop(pan = -0.25) {
    return anchorFoley.trigger({ pan });
  }

  function playWashback(pan = 0.25) {
    return washbackFoley.trigger({ pan });
  }

  /**
   * Warm resonant brass lighthouse bell on safe harbor arrival.
   */
  function playLighthouseBell(pan = 0.4) {
    if (!audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('sfx');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;

    audioEngine.duckMusic({ depthDb: -5.5, attackSec: 0.03, holdSec: 0.3, releaseSec: 0.5 });

    const panner = createPanner(ctx, clamp(pan, -0.8, 0.8));
    panner.connect(busNode);

    // Classic maritime double-strike brass bell (C5 + warm bell overtone partials 1, 2.0, 2.76)
    const strikes = [0, 0.42];
    for (const off of strikes) {
      const t = now + off;
      const baseHz = midiToHz(72); // C5
      [
        { mult: 1.0, level: 0.13, tc: 0.65 },
        { mult: 2.0, level: 0.055, tc: 0.28 },
        { mult: 2.756, level: 0.03, tc: 0.12 },
      ].forEach((p) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseHz * p.mult, t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(p.level, t + 0.008);
        g.gain.setTargetAtTime(0.0001, t + 0.03, p.tc);
        osc.connect(g);
        g.connect(panner);
        osc.start(t);
        osc.stop(t + 2.3);
      });
    }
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
    setTideState,
    setSailState,
    playFoghorn,
    playTideChange,
    playAnchorDrop,
    playWashback,
    playLighthouseBell,
    getState: () => ({ running, tideLevel, sailSpeed, sailPan }),
    dispose,
  };
}
