/**
 * X28 Mastercraft — D05《林间一瞥》 Bespoke Web Audio Soundscape
 * Palette: Bb Lydian quiet nocturnal pine woodland (Bb3..F5)
 * Features:
 *  - Whisper-quiet twilight woodland pine hush (never overpowering or fatiguing)
 *  - Ultra-subtle velvety owl feather rustle panned spatially toward gaze direction (left/right/up/down/center)
 *  - Delicate barely-there soft eyelid blink whisper
 *  - Warm brass/glass lantern toggle click with gentle golden filament resonance
 */

import { clamp, createSeededRng, midiToHz, rampParam } from '../audio-engine.js';

export const SOUNDSCAPE_SPEC = Object.freeze({
  id: 'd05-owl-glimpse',
  title: 'D05 Woodland Owl Glimpse',
  key: 'Bb Lydian nocturnal hush',
  scaleMidi: Object.freeze([58, 60, 62, 64, 65, 67, 69, 70, 74, 77]), // Bb3..F5
  noiseSeed: 50527,
  reverbSeed: 50581,
});

function createPanner(ctx, pan = 0) {
  if (typeof ctx.createStereoPanner === 'function') {
    const p = ctx.createStereoPanner();
    p.pan.setValueAtTime(clamp(pan, -0.85, 0.85), ctx.currentTime);
    return p;
  }
  return ctx.createGain();
}

function directionToAcoustic(direction) {
  if (direction && typeof direction === 'object') {
    return {
      pan: clamp(Number(direction.pan) || 0, -0.75, 0.75),
      centerHz: clamp(Number(direction.centerHz) || 1220, 700, 2100),
    };
  }
  switch (direction) {
    case 'left':
      return { pan: -0.58, centerHz: 1180 };
    case 'right':
      return { pan: 0.58, centerHz: 1260 };
    case 'up':
      return { pan: 0, centerHz: 1560 };
    case 'down':
      return { pan: 0, centerHz: 880 };
    default:
      return { pan: 0, centerHz: 1120 };
  }
}

export function createOwlGlimpseSoundscape(audioEngine, options = {}) {
  const rng = createSeededRng(options.seed ?? SOUNDSCAPE_SPEC.noiseSeed);

  let running = false;
  let disposed = false;
  let unsubUnlock = null;
  let nodes = null;

  // Ultra-subtle velvety owl feather rustle on gaze shift (4 variants)
  const featherFoley = audioEngine.createFoleyTrigger({
    bus: 'sfx',
    cooldownMs: 75,
    maxPolyphony: 4,
    pitchSemitones: 0.6,
    gainDb: 1.2,
    filterJitter: 0.1,
    rng,
    variants: [0, 1, 2, 3].map((idx) => ({ ctx, engine, busNode, now, gainScale, filterScale, params }) => {
      const target = directionToAcoustic(params.direction);
      const panner = createPanner(ctx, target.pan);
      panner.connect(busNode);

      const pinkBuf = engine.getNoiseBuffer('pink', { durationSec: 2.5, seed: SOUNDSCAPE_SPEC.noiseSeed + 13 });
      if (pinkBuf) {
        const src = ctx.createBufferSource();
        src.buffer = pinkBuf;
        src.loop = true;

        // Soft velvet down-feather bandpass (no harsh sibilance)
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime((target.centerHz + idx * 65) * filterScale, now);
        bp.frequency.linearRampToValueAtTime(target.centerHz * 0.78, now + 0.14);
        bp.Q.setValueAtTime(1.5, now);

        const g = ctx.createGain();
        const peak = (params.reducedMotion ? 0.032 : 0.055) * gainScale;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(peak, now + 0.032);
        g.gain.setTargetAtTime(0.0001, now + 0.065, 0.055);

        src.connect(bp);
        bp.connect(g);
        g.connect(panner);
        src.start(now, (idx * 0.43) % 1.8);
        src.stop(now + 0.28);
      }
      return 0.26;
    }),
  });

  // Delicate barely-there eyelid blink whisper
  const blinkFoley = audioEngine.createFoleyTrigger({
    bus: 'sfx',
    cooldownMs: 140,
    maxPolyphony: 2,
    pitchSemitones: 0.4,
    gainDb: 1.0,
    filterJitter: 0.08,
    rng,
    variants: [0, 1, 2].map((idx) => ({ ctx, engine, busNode, now, gainScale, filterScale }) => {
      const pinkBuf = engine.getNoiseBuffer('pink', { durationSec: 2.0, seed: SOUNDSCAPE_SPEC.noiseSeed + 29 });
      if (pinkBuf) {
        // Two-part hush: soft lid close (0ms) + whisper open (95ms)
        const phases = [
          { off: 0, hz: 1480, gain: 0.036 },
          { off: 0.095, hz: 1740, gain: 0.026 },
        ];
        for (const ph of phases) {
          const t = now + ph.off;
          const src = ctx.createBufferSource();
          src.buffer = pinkBuf;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime((ph.hz + idx * 50) * filterScale, t);
          bp.Q.setValueAtTime(2.2, t);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(ph.gain * gainScale, t + 0.015);
          g.gain.setTargetAtTime(0.0001, t + 0.03, 0.024);
          src.connect(bp);
          bp.connect(g);
          g.connect(busNode);
          src.start(t, (idx * 0.29 + ph.off) % 1.3);
          src.stop(t + 0.14);
        }
      }
      return 0.24;
    }),
  });

  function buildContinuousBed() {
    if (nodes || disposed) return;
    const ctx = audioEngine.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Quiet twilight pine-woodland hush (deep gentle night air, very unobtrusive)
    const ambGain = ctx.createGain();
    ambGain.gain.setValueAtTime(0.0001, now);
    audioEngine.connectToBus(ambGain, 'ambience');

    const brownBuf = audioEngine.getNoiseBuffer('brown', {
      durationSec: 5.0,
      seed: SOUNDSCAPE_SPEC.noiseSeed,
      stereo: true,
    });
    const nightSrc = ctx.createBufferSource();
    nightSrc.buffer = brownBuf;
    nightSrc.loop = true;

    const nightLp = ctx.createBiquadFilter();
    nightLp.type = 'lowpass';
    nightLp.frequency.setValueAtTime(340, now);
    nightLp.Q.setValueAtTime(0.8, now);

    const breezeLfo = ctx.createOscillator();
    breezeLfo.type = 'sine';
    breezeLfo.frequency.setValueAtTime(0.08, now);
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.setValueAtTime(55, now);
    breezeLfo.connect(lfoDepth);
    lfoDepth.connect(nightLp.frequency);

    nightSrc.connect(nightLp);
    nightLp.connect(ambGain);
    nightSrc.start(now);
    breezeLfo.start(now);

    nodes = { ambGain, nightSrc, breezeLfo };
    rampParam(ambGain.gain, 0.14, 0.6, { now });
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
      rampParam(old.ambGain.gain, 0, 0.14, { mode: 'linear', now });
      const stopAt = now + 0.18;
      for (const s of [old.nightSrc, old.breezeLfo]) {
        try {
          s.stop(stopAt);
        } catch {
          // Ignore
        }
      }
    }
  }

  function playGazeShift(direction = 'center', opts = {}) {
    return featherFoley.trigger({ direction, reducedMotion: Boolean(opts.reducedMotion) });
  }

  function playBlink() {
    return blinkFoley.trigger({});
  }

  /**
   * Warm brass/glass lantern toggle click (slightly brighter & warmer when illuminating).
   */
  function playLanternToggle(active = true, pan = 0) {
    if (!audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('ui');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;

    const panner = createPanner(ctx, clamp(pan, -0.75, 0.75));
    panner.connect(busNode);

    // Tactile tiny brass latch click
    const whiteBuf = audioEngine.getNoiseBuffer('white', { durationSec: 1.5, seed: SOUNDSCAPE_SPEC.noiseSeed + 41 });
    if (whiteBuf) {
      const src = ctx.createBufferSource();
      src.buffer = whiteBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(active ? 2200 : 1450, now);
      bp.Q.setValueAtTime(3.0, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(0.06, now + 0.002);
      ng.gain.setTargetAtTime(0.0001, now + 0.006, 0.011);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(panner);
      src.start(now, active ? 0.12 : 0.44);
      src.stop(now + 0.06);
    }

    // Warm glass-lantern resonance note (Bb4 lit vs F4 dimmed)
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToHz(active ? 70 : 65), now);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, now);
    og.gain.linearRampToValueAtTime(active ? 0.052 : 0.032, now + 0.008);
    og.gain.setTargetAtTime(0.0001, now + 0.025, active ? 0.14 : 0.07);
    osc.connect(og);
    og.connect(panner);
    osc.start(now);
    osc.stop(now + 0.55);
    return true;
  }

  function playModeSwitch() {
    return playLanternToggle(false, 0);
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
    playGazeShift,
    playBlink,
    playLanternToggle,
    playModeSwitch,
    getState: () => ({ running }),
    dispose,
  };
}
