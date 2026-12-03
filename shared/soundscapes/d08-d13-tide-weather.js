/**
 * X28 Mastercraft — D08/D13《候潮 · 岬角观察室》 Bespoke Web Audio Soundscape
 * Palette: A minor / C major contemplative coastal atmosphere (A2..E5)
 * Features:
 *  - Whisper-quiet, calm, non-fatiguing coastal weather bed driven continuously by phase (0..1 or 0..100):
 *      * 0.0 (Dawn Mist / 海雾): soft cool headland breeze + distant gentle swell
 *      * 0.5 (Passing Drizzle / 阵雨): warm non-harsh drizzle tapping wet coastal stone (dual-band soft rain)
 *      * 1.0 (Twilight Beacon / 入暮): rain clears into hushed dusk tide + soft breathing distant beacon hum
 *  - Respects `still` / fixed-frame pause cleanly by quieting active weather motion smoothly
 */

import { clamp, midiToHz, rampParam } from '../audio-engine.js';

export const SOUNDSCAPE_SPEC = Object.freeze({
  id: 'd08-d13-tide-weather',
  title: 'D08/D13 Headland Tide & Weather',
  key: 'A natural minor contemplative',
  scaleMidi: Object.freeze([45, 52, 57, 60, 64, 67, 72, 76]), // A2, E3, A3, C4, E4, G4, C5, E5
  noiseSeed: 81319,
  reverbSeed: 81353,
});

/**
 * Pure weather-phase acoustic envelope curve (phase 0..1 or 0..100).
 * Exported for deterministic verification!
 */
export function computeWeatherMix(rawPhase = 0, still = false) {
  const norm = rawPhase > 1.001 ? clamp(rawPhase / 100, 0, 1) : clamp(Number(rawPhase) || 0, 0, 1);
  // Dawn breeze strongest near 0.0, softens through drizzle & dusk
  const breeze = 0.22 * (1 - norm * 0.45) + 0.04;
  // Drizzle peaks gently around phase=0.5 (bell curve), strictly calm & non-fatiguing
  const drizzleBell = Math.exp(-Math.pow((norm - 0.5) / 0.26, 2));
  const drizzle = drizzleBell * 0.21;
  // Twilight beacon hum emerges smoothly past 0.55 toward dusk (1.0)
  const beaconT = clamp((norm - 0.52) / 0.48, 0, 1);
  const beacon = beaconT * beaconT * 0.095;

  const stillFactor = still ? 0.28 : 1.0;
  return {
    phase: norm,
    breezeGain: breeze * stillFactor,
    drizzleGain: still ? 0 : drizzle,
    beaconGain: beacon * (still ? 0.65 : 1.0),
    breezeCutoffHz: 520 - norm * 160 + drizzleBell * 120,
  };
}

export function createTideWeatherSoundscape(audioEngine, options = {}) {
  let running = false;
  let disposed = false;
  let weatherPhase = options.initialPhase ?? 0;
  let isStill = Boolean(options.initialStill);
  let lastScrubTime = -Infinity;
  let unsubUnlock = null;
  let nodes = null;

  function applyWeather(rampSec = 0.22) {
    const mix = computeWeatherMix(weatherPhase, isStill);
    if (!nodes) return mix;
    const ctx = audioEngine.getContext();
    if (!ctx) return mix;
    const now = ctx.currentTime;

    rampParam(nodes.breezeGain.gain, mix.breezeGain, rampSec, { now });
    rampParam(nodes.breezeFilter.frequency, mix.breezeCutoffHz, rampSec, { now });
    rampParam(nodes.drizzleGain.gain, mix.drizzleGain, rampSec * 1.1, { now });
    rampParam(nodes.beaconGain.gain, mix.beaconGain, rampSec * 1.4, { now });
    rampParam(nodes.beaconPulseDepth.gain, isStill ? 0 : mix.beaconGain * 0.32, rampSec, { now });
    return mix;
  }

  function buildContinuousBed() {
    if (nodes || disposed) return;
    const ctx = audioEngine.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const ambMaster = ctx.createGain();
    ambMaster.gain.setValueAtTime(0.0001, now);
    audioEngine.connectToBus(ambMaster, 'ambience');

    // 1. Soft dawn coastal headland breeze (warm low-passed brown/pink blend)
    const brownBuf = audioEngine.getNoiseBuffer('brown', {
      durationSec: 5.0,
      seed: SOUNDSCAPE_SPEC.noiseSeed,
      stereo: true,
    });
    const breezeSrc = ctx.createBufferSource();
    breezeSrc.buffer = brownBuf;
    breezeSrc.loop = true;

    const breezeFilter = ctx.createBiquadFilter();
    breezeFilter.type = 'lowpass';
    breezeFilter.frequency.setValueAtTime(480, now);
    breezeFilter.Q.setValueAtTime(0.75, now);

    const breezeLfo = ctx.createOscillator();
    breezeLfo.type = 'sine';
    breezeLfo.frequency.setValueAtTime(0.09, now);
    const breezeLfoDepth = ctx.createGain();
    breezeLfoDepth.gain.setValueAtTime(65, now);
    breezeLfo.connect(breezeLfoDepth);
    breezeLfoDepth.connect(breezeFilter.frequency);

    const breezeGain = ctx.createGain();
    breezeGain.gain.setValueAtTime(0.18, now);
    breezeSrc.connect(breezeFilter);
    breezeFilter.connect(breezeGain);
    breezeGain.connect(ambMaster);

    // 2. Calm non-fatiguing drizzle tapping wet basalt stone (warm dual-band pink, strictly capped high-end!)
    const pinkBuf = audioEngine.getNoiseBuffer('pink', {
      durationSec: 4.5,
      seed: SOUNDSCAPE_SPEC.noiseSeed + 23,
      stereo: true,
    });
    const drizzleSrc = ctx.createBufferSource();
    drizzleSrc.buffer = pinkBuf;
    drizzleSrc.loop = true;

    const stoneTapBp = ctx.createBiquadFilter();
    stoneTapBp.type = 'bandpass';
    stoneTapBp.frequency.setValueAtTime(860, now);
    stoneTapBp.Q.setValueAtTime(1.1, now);

    const softMistBp = ctx.createBiquadFilter();
    softMistBp.type = 'bandpass';
    softMistBp.frequency.setValueAtTime(2350, now);
    softMistBp.Q.setValueAtTime(0.95, now);

    const mistTrim = ctx.createGain();
    mistTrim.gain.setValueAtTime(0.42, now);

    const drizzleGain = ctx.createGain();
    drizzleGain.gain.setValueAtTime(0, now);

    drizzleSrc.connect(stoneTapBp);
    drizzleSrc.connect(softMistBp);
    stoneTapBp.connect(drizzleGain);
    softMistBp.connect(mistTrim);
    mistTrim.connect(drizzleGain);
    drizzleGain.connect(ambMaster);

    // 3. Twilight distant lighthouse beacon hum (A2 + E3 sine pair with slow revolving pulse, music bus)
    const beaconFilter = ctx.createBiquadFilter();
    beaconFilter.type = 'lowpass';
    beaconFilter.frequency.setValueAtTime(560, now);

    const beaconGain = ctx.createGain();
    beaconGain.gain.setValueAtTime(0, now);
    beaconFilter.connect(beaconGain);
    audioEngine.connectToBus(beaconGain, 'music');

    const beaconOscs = [
      { midi: 45, level: 0.52 }, // A2
      { midi: 52, level: 0.34 }, // E3
      { midi: 64, level: 0.14 }, // E4 gentle shimmer
    ].map((v) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(midiToHz(v.midi), now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(v.level, now);
      o.connect(g);
      g.connect(beaconFilter);
      o.start(now);
      return o;
    });

    const beaconPulse = ctx.createOscillator();
    beaconPulse.type = 'sine';
    beaconPulse.frequency.setValueAtTime(0.22, now);
    const beaconPulseDepth = ctx.createGain();
    beaconPulseDepth.gain.setValueAtTime(0, now);
    beaconPulse.connect(beaconPulseDepth);
    beaconPulseDepth.connect(beaconGain.gain);

    breezeSrc.start(now);
    breezeLfo.start(now);
    drizzleSrc.start(now, 0.9);
    beaconPulse.start(now);

    nodes = {
      ambMaster,
      breezeSrc,
      breezeFilter,
      breezeLfo,
      breezeGain,
      drizzleSrc,
      drizzleGain,
      beaconGain,
      beaconOscs,
      beaconPulse,
      beaconPulseDepth,
    };

    rampParam(ambMaster.gain, 0.85, 0.55, { now });
    applyWeather(0.4);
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
      rampParam(old.beaconGain.gain, 0, 0.14, { mode: 'linear', now });
      const stopAt = now + 0.18;
      for (const s of [old.breezeSrc, old.breezeLfo, old.drizzleSrc, old.beaconPulse, ...old.beaconOscs]) {
        try {
          s.stop(stopAt);
        } catch {
          // Ignore
        }
      }
    }
  }

  function setWeatherPhase(phase, opts = {}) {
    weatherPhase = Number(phase) || 0;
    if (opts.still !== undefined) isStill = Boolean(opts.still);
    const fast = Boolean(opts.reducedMotion);
    return applyWeather(fast ? 0.05 : 0.22);
  }

  function setStill(still) {
    isStill = Boolean(still);
    return applyWeather(0.2);
  }

  function playScrubTick(phase = 0.5) {
    if (!audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('ui');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;
    if (now - lastScrubTime < 0.11) return false;
    lastScrubTime = now;

    const norm = phase > 1.001 ? clamp(phase / 100, 0, 1) : clamp(phase, 0, 1);
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420 + (1 - norm) * 240, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.025, now + 0.005);
    g.gain.setTargetAtTime(0.0001, now + 0.012, 0.025);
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
    setWeatherPhase,
    setStill,
    playScrubTick,
    getState: () => ({ running, phase: weatherPhase, still: isStill }),
    dispose,
  };
}
