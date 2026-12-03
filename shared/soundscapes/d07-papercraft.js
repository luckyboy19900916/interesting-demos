/**
 * X28 Mastercraft — D07《Saltmarsh 纸艺立体书》 Bespoke Web Audio Soundscape
 * Palette: F-Lydian sunlit coastal paper craft (F4..E6)
 * Features:
 *  - Subtle coastal saltmarsh wind & reed whisper ambience
 *  - Continuous rag-paper crease/unfold Foley smoothly linked to angular fold velocity (silent when still!)
 *  - Organic hinge-milestone micro-crease snaps during opening/closing
 *  - Multi-variant soft cedar boardwalk & dry cotton-paper footsteps
 *  - Gentle F-Lydian origami bloom chime once at full bloom
 *  - Tactile refined camera shutter click on view toggle + soft off-paper linen-desk tap
 */

import { clamp, createSeededRng, midiToHz, rampParam } from '../audio-engine.js';

export const SOUNDSCAPE_SPEC = Object.freeze({
  id: 'd07-papercraft',
  title: 'D07 Saltmarsh Papercraft Pop-Up',
  key: 'F Lydian',
  scaleMidi: Object.freeze([65, 67, 69, 71, 72, 74, 76, 77, 81, 84, 88]), // F4, G4, A4, B4, C5, D5, E5, F5, A5, C6, E6
  noiseSeed: 70719,
  reverbSeed: 70753,
  ambienceProfile: Object.freeze({
    marshWindLowHz: 390,
    marshReedAirHz: 1480,
    paperFiberBaseHz: 1350,
    paperCrinkleBaseHz: 3750,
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

export function createPapercraftSoundscape(audioEngine, options = {}) {
  const rng = createSeededRng(options.seed ?? SOUNDSCAPE_SPEC.noiseSeed);

  let running = false;
  let disposed = false;
  let lastAngleNorm = 0;
  let lastVelocity = 0;
  let lastBloomTime = -Infinity;
  let unsubUnlock = null;
  let nodes = null;

  // Hinge milestones that emit delicate paper-crease micro-snaps when crossed smoothly
  const creaseMilestones = [0.24, 0.56, 0.82];

  // Multi-variant crisp paper-crease snap
  const creaseSnapFoley = audioEngine.createFoleyTrigger({
    bus: 'sfx',
    cooldownMs: 75,
    maxPolyphony: 5,
    pitchSemitones: 0.9,
    gainDb: 1.8,
    filterJitter: 0.12,
    rng,
    variants: [0, 1, 2, 3].map((idx) => ({ ctx, engine, busNode, now, gainScale, filterScale, params }) => {
      const opening = params.opening !== false;
      const intensity = clamp(params.intensity ?? 0.65, 0.15, 1.1);
      const panner = createPanner(ctx, clamp(params.pan ?? 0, -0.75, 0.75));
      panner.connect(busNode);

      const whiteBuf = engine.getNoiseBuffer('white', { durationSec: 2.0, seed: SOUNDSCAPE_SPEC.noiseSeed + 5 });
      if (whiteBuf) {
        const src = ctx.createBufferSource();
        src.buffer = whiteBuf;
        src.loop = true;

        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(opening ? 1400 : 950, now);

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        const centerHz = (opening ? 3200 + idx * 380 : 2150 + idx * 240) * filterScale;
        bp.frequency.setValueAtTime(centerHz, now);
        bp.Q.setValueAtTime(2.6, now);

        const g = ctx.createGain();
        const peak = 0.085 * intensity * gainScale;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(peak, now + 0.005);
        g.gain.linearRampToValueAtTime(peak * 0.45, now + 0.022);
        g.gain.setTargetAtTime(0.0001, now + 0.028, 0.028);

        src.connect(hp);
        hp.connect(bp);
        bp.connect(g);
        g.connect(panner);
        src.start(now, (idx * 0.39) % 1.5);
        src.stop(now + 0.16);
      }
      return 0.16;
    }),
  });

  // Multi-variant soft cedar boardwalk or dry cotton-paper footsteps
  const stepFoley = audioEngine.createFoleyTrigger({
    bus: 'sfx',
    cooldownMs: 120,
    maxPolyphony: 5,
    pitchSemitones: 0.8,
    gainDb: 1.6,
    filterJitter: 0.1,
    rng,
    variants: [0, 1, 2, 3].map((idx) => ({ ctx, engine, busNode, now, pitchRatio, gainScale, filterScale, params }) => {
      const onBoardwalk = params.onBoardwalk !== false;
      const intensity = clamp(params.intensity ?? 0.8, 0.2, 1.1);
      const panner = createPanner(ctx, clamp(params.pan ?? 0, -0.7, 0.7));
      panner.connect(busNode);

      if (onBoardwalk) {
        // Hollow cedar plank tap: two short modal wood resonances + light scuff
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        const plankHz = (218 + idx * 22) * pitchRatio;
        osc.frequency.setValueAtTime(plankHz * 1.12, now);
        osc.frequency.linearRampToValueAtTime(plankHz, now + 0.022);

        const woodLp = ctx.createBiquadFilter();
        woodLp.type = 'lowpass';
        woodLp.frequency.setValueAtTime(760 * filterScale, now);

        const og = ctx.createGain();
        og.gain.setValueAtTime(0.0001, now);
        og.gain.linearRampToValueAtTime(0.14 * intensity * gainScale, now + 0.004);
        og.gain.setTargetAtTime(0.0001, now + 0.012, 0.032);

        osc.connect(woodLp);
        woodLp.connect(og);
        og.connect(panner);
        osc.start(now);
        osc.stop(now + 0.18);
      }

      // Soft surface scuff (crisper & lighter on rag paper, warmer on cedar plank)
      const noiseBuf = engine.getNoiseBuffer('pink', { durationSec: 2.0, seed: SOUNDSCAPE_SPEC.noiseSeed + 13 });
      if (noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime((onBoardwalk ? 1550 : 2550) * filterScale, now);
        bp.Q.setValueAtTime(onBoardwalk ? 1.8 : 2.3, now);

        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.linearRampToValueAtTime((onBoardwalk ? 0.065 : 0.08) * intensity * gainScale, now + 0.006);
        ng.gain.setTargetAtTime(0.0001, now + 0.015, 0.026);

        src.connect(bp);
        bp.connect(ng);
        ng.connect(panner);
        src.start(now, (idx * 0.41) % 1.5);
        src.stop(now + 0.14);
      }

      return 0.18;
    }),
  });

  // Off-paper linen desk soft muted tap
  const offPaperFoley = audioEngine.createFoleyTrigger({
    bus: 'ui',
    cooldownMs: 95,
    maxPolyphony: 3,
    pitchSemitones: 0.5,
    gainDb: 1.2,
    filterJitter: 0.08,
    rng,
    variants: [0, 1, 2].map((idx) => ({ ctx, engine, busNode, now, gainScale, filterScale }) => {
      const noiseBuf = engine.getNoiseBuffer('brown', { durationSec: 2.0, seed: SOUNDSCAPE_SPEC.noiseSeed + 23 });
      if (noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime((320 + idx * 35) * filterScale, now);
        bp.Q.setValueAtTime(2.0, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.085 * gainScale, now + 0.006);
        g.gain.setTargetAtTime(0.0001, now + 0.014, 0.025);
        src.connect(bp);
        bp.connect(g);
        g.connect(busNode);
        src.start(now, idx * 0.37);
        src.stop(now + 0.12);
      }
      return 0.14;
    }),
  });

  function buildContinuousGraph() {
    if (nodes || disposed) return;
    const ctx = audioEngine.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Coastal marsh wind & reed whisper ambience (routed to ambience bus)
    const ambGain = ctx.createGain();
    ambGain.gain.setValueAtTime(0.0001, now);
    audioEngine.connectToBus(ambGain, 'ambience');

    const windBuf = audioEngine.getNoiseBuffer('pink', {
      durationSec: 4.5,
      seed: SOUNDSCAPE_SPEC.noiseSeed,
      stereo: true,
    });
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = windBuf;
    windSrc.loop = true;

    const windLow = ctx.createBiquadFilter();
    windLow.type = 'bandpass';
    windLow.frequency.setValueAtTime(SOUNDSCAPE_SPEC.ambienceProfile.marshWindLowHz, now);
    windLow.Q.setValueAtTime(1.1, now);

    const reedAir = ctx.createBiquadFilter();
    reedAir.type = 'bandpass';
    reedAir.frequency.setValueAtTime(SOUNDSCAPE_SPEC.ambienceProfile.marshReedAirHz, now);
    reedAir.Q.setValueAtTime(2.2, now);

    const reedGain = ctx.createGain();
    reedGain.gain.setValueAtTime(0.28, now);

    // Slow marsh breeze swell LFO
    const windLfo = ctx.createOscillator();
    windLfo.type = 'sine';
    windLfo.frequency.setValueAtTime(0.13, now);
    const windLfoDepth = ctx.createGain();
    windLfoDepth.gain.setValueAtTime(160, now);
    windLfo.connect(windLfoDepth);
    windLfoDepth.connect(reedAir.frequency);

    windSrc.connect(windLow);
    windSrc.connect(reedAir);
    windLow.connect(ambGain);
    reedAir.connect(reedGain);
    reedGain.connect(ambGain);

    // 2. Continuous rag-paper fold friction voice (routed to sfx bus, gain=0 when still!)
    const paperBuf = audioEngine.getNoiseBuffer('white', {
      durationSec: 3.0,
      seed: SOUNDSCAPE_SPEC.noiseSeed + 31,
      stereo: true,
    });
    const paperSrc = ctx.createBufferSource();
    paperSrc.buffer = paperBuf;
    paperSrc.loop = true;

    const paperHp = ctx.createBiquadFilter();
    paperHp.type = 'highpass';
    paperHp.frequency.setValueAtTime(850, now);

    const fiberBp = ctx.createBiquadFilter();
    fiberBp.type = 'bandpass';
    fiberBp.frequency.setValueAtTime(SOUNDSCAPE_SPEC.ambienceProfile.paperFiberBaseHz, now);
    fiberBp.Q.setValueAtTime(2.4, now);

    const crinkleBp = ctx.createBiquadFilter();
    crinkleBp.type = 'bandpass';
    crinkleBp.frequency.setValueAtTime(SOUNDSCAPE_SPEC.ambienceProfile.paperCrinkleBaseHz, now);
    crinkleBp.Q.setValueAtTime(1.9, now);

    const crinkleMix = ctx.createGain();
    crinkleMix.gain.setValueAtTime(0.55, now);

    const foldGain = ctx.createGain();
    foldGain.gain.setValueAtTime(0, now);

    const foldPanner = createPanner(ctx, 0);

    paperSrc.connect(paperHp);
    paperHp.connect(fiberBp);
    paperHp.connect(crinkleBp);
    fiberBp.connect(foldGain);
    crinkleBp.connect(crinkleMix);
    crinkleMix.connect(foldGain);
    foldGain.connect(foldPanner);
    audioEngine.connectToBus(foldPanner, 'sfx');

    windSrc.start(now);
    windLfo.start(now);
    paperSrc.start(now);

    nodes = {
      ambGain,
      windSrc,
      windLfo,
      paperSrc,
      fiberBp,
      crinkleBp,
      foldGain,
      foldPanner,
    };

    rampParam(ambGain.gain, 0.24, 0.45, { now });
  }

  function start() {
    if (disposed) return false;
    running = true;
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
    if (!nodes) return;
    const ctx = audioEngine.getContext();
    const now = ctx ? ctx.currentTime : 0;
    const old = nodes;
    nodes = null;

    if (ctx) {
      rampParam(old.ambGain.gain, 0, 0.1, { mode: 'linear', now });
      rampParam(old.foldGain.gain, 0, 0.05, { mode: 'linear', now });
      const stopAt = now + 0.14;
      for (const s of [old.windSrc, old.windLfo, old.paperSrc]) {
        try {
          s.stop(stopAt);
        } catch {
          // Ignore
        }
      }
    }
  }

  /**
   * Continuous rag-paper crease Foley linked to fold angle (0..1) and angular velocity.
   * Strictly silent when velocity is near zero!
   */
  function updateFold(angleNorm01 = 0, velocity = 0, pan = 0) {
    const angle = clamp(Number(angleNorm01) || 0, 0, 1);
    const vel = Number(velocity) || 0;
    const speed = Math.abs(vel);
    const prevAngle = lastAngleNorm;
    lastAngleNorm = angle;
    lastVelocity = vel;

    // Emit subtle hinge micro-crease snap when crossing structural crease lines while moving
    if (speed > 0.04 && audioEngine.isReady() && !audioEngine.isMuted()) {
      for (const m of creaseMilestones) {
        if ((prevAngle < m && angle >= m) || (prevAngle > m && angle <= m)) {
          creaseSnapFoley.trigger({
            opening: angle >= prevAngle,
            intensity: clamp(speed * 1.4, 0.3, 1.0),
            pan,
          });
          break;
        }
      }
    }

    if (!nodes) return 0;
    const ctx = audioEngine.getContext();
    if (!ctx) return 0;
    const now = ctx.currentTime;

    // Smoothstep threshold so resting paper is 100% silent
    const activeSpeed = speed < 0.008 ? 0 : clamp((speed - 0.008) / 0.85, 0, 1);
    const targetGain = activeSpeed > 0 ? Math.pow(activeSpeed, 0.8) * 0.22 : 0;

    // Opening paper shifts fiber & crinkle formants brighter as wings unfold from flat crease
    const fiberHz = SOUNDSCAPE_SPEC.ambienceProfile.paperFiberBaseHz + angle * 1450;
    const crinkleHz = SOUNDSCAPE_SPEC.ambienceProfile.paperCrinkleBaseHz + angle * 1350 + (vel > 0 ? 220 : -180);

    rampParam(nodes.foldGain.gain, targetGain, targetGain === 0 ? 0.035 : 0.025, { now });
    rampParam(nodes.fiberBp.frequency, clamp(fiberHz, 900, 4200), 0.04, { now });
    rampParam(nodes.crinkleBp.frequency, clamp(crinkleHz, 2100, 6200), 0.04, { now });
    if (nodes.foldPanner.pan) {
      rampParam(nodes.foldPanner.pan, clamp(pan, -0.85, 0.85), 0.05, { now });
    }
    return targetGain;
  }

  function playStep(onBoardwalk = true, pan = 0, intensity = 0.8) {
    return stepFoley.trigger({ onBoardwalk: Boolean(onBoardwalk), pan, intensity });
  }

  /**
   * Delicate F-Lydian origami bloom chime at full bloom (cooldown-guarded).
   */
  function playBloomChime(pan = 0) {
    if (!audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('sfx');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;
    if (now - lastBloomTime < 1.2) return false;
    lastBloomTime = now;

    // Soft paper-wing settle breath
    creaseSnapFoley.trigger({ opening: true, intensity: 0.45, pan, ignoreCooldown: true });

    // Delicate F-Lydian celesta/music-box bloom: F5 -> A5 -> C6 -> E6
    const notes = [77, 81, 84, 88];
    notes.forEach((midi, i) => {
      const t = now + 0.02 + i * 0.075;
      const panner = createPanner(ctx, clamp(pan + (i - 1.5) * 0.14, -0.85, 0.85));
      panner.connect(busNode);

      const hz = midiToHz(midi);
      const fund = ctx.createOscillator();
      fund.type = 'sine';
      fund.frequency.setValueAtTime(hz, t);

      // Gentle 2nd harmonic shimmer (soft celesta overtone, decays faster than fundamental)
      const overtone = ctx.createOscillator();
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(hz * 2, t);

      const fg = ctx.createGain();
      fg.gain.setValueAtTime(0.0001, t);
      fg.gain.linearRampToValueAtTime(0.088, t + 0.008);
      fg.gain.setTargetAtTime(0.0001, t + 0.03, 0.34);

      const og = ctx.createGain();
      og.gain.setValueAtTime(0.0001, t);
      og.gain.linearRampToValueAtTime(0.024, t + 0.005);
      og.gain.setTargetAtTime(0.0001, t + 0.015, 0.09);

      fund.connect(fg);
      overtone.connect(og);
      fg.connect(panner);
      og.connect(panner);

      fund.start(t);
      overtone.start(t);
      fund.stop(t + 1.45);
      overtone.stop(t + 0.55);
    });
    return true;
  }

  /**
   * Subtle crisp shutter click on camera view toggle ('V').
   */
  function playCameraToggle() {
    if (!audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('ui');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;

    const whiteBuf = audioEngine.getNoiseBuffer('white', { durationSec: 1.5, seed: SOUNDSCAPE_SPEC.noiseSeed + 47 });
    // Two-stage leaf shutter: crisp front curtain (0 ms) + damped rear settle (26 ms)
    const stages = [
      { offset: 0, bpHz: 2350, q: 2.8, gain: 0.11, tc: 0.009 },
      { offset: 0.026, bpHz: 940, q: 2.2, gain: 0.08, tc: 0.014 },
    ];
    for (const st of stages) {
      const t = now + st.offset;
      if (whiteBuf) {
        const src = ctx.createBufferSource();
        src.buffer = whiteBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(st.bpHz, t);
        bp.Q.setValueAtTime(st.q, t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(st.gain, t + 0.002);
        g.gain.setTargetAtTime(0.0001, t + 0.005, st.tc);
        src.connect(bp);
        bp.connect(g);
        g.connect(busNode);
        src.start(t, st.offset * 3.1);
        src.stop(t + 0.07);
      }
    }
    return true;
  }

  function playOffPaperTap() {
    return offPaperFoley.trigger({});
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
    updateFold,
    playStep,
    playBloomChime,
    playCameraToggle,
    playOffPaperTap,
    playPaperCrease: (opts = {}) => creaseSnapFoley.trigger(opts),
    getState: () => ({ running, angleNorm: lastAngleNorm, velocity: lastVelocity }),
    dispose,
  };
}
