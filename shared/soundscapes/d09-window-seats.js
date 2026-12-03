/**
 * X28 Mastercraft — D09《窗边的四个座位》 Bespoke Web Audio Soundscape
 * Palette: Eb major warm sunlit chamber (Eb4..Bb5)
 * Features:
 *  - Cozy quiet sunlit-room afternoon ambience
 *  - Multi-variant tactile ceramic/wood tile pickup, placement, and swap clicks
 *  - Warm rosewood marimba satisfaction chime per satisfied constraint (1..3)
 *  - Gentle muted wood-tap on conflict (polite, never harsh buzzer)
 *  - Cozy sunlit Eb-major9 resolution chord when all four seats settle harmoniously
 */

import { clamp, createSeededRng, midiToHz, rampParam } from '../audio-engine.js';

export const SOUNDSCAPE_SPEC = Object.freeze({
  id: 'd09-window-seats',
  title: 'D09 Four Seats by the Window',
  key: 'Eb major',
  scaleMidi: Object.freeze([63, 65, 67, 70, 72, 74, 75, 77, 79, 82]), // Eb4, F4, G4, Bb4, C5, D5, Eb5, F5, G5, Bb5
  ruleChimeMidi: Object.freeze([75, 79, 82]), // Eb5, G5, Bb5
  noiseSeed: 90917,
  reverbSeed: 90971,
});

function createPanner(ctx, pan = 0) {
  if (typeof ctx.createStereoPanner === 'function') {
    const p = ctx.createStereoPanner();
    p.pan.setValueAtTime(clamp(pan, -0.85, 0.85), ctx.currentTime);
    return p;
  }
  return ctx.createGain();
}

export function createWindowSeatsSoundscape(audioEngine, options = {}) {
  const rng = createSeededRng(options.seed ?? SOUNDSCAPE_SPEC.noiseSeed);

  let running = false;
  let disposed = false;
  let unsubUnlock = null;
  let nodes = null;

  // Multi-variant ceramic/wood tile pickup (crisp upward lift)
  const pickupFoley = audioEngine.createFoleyTrigger({
    bus: 'sfx',
    cooldownMs: 35,
    maxPolyphony: 5,
    pitchSemitones: 0.75,
    gainDb: 1.5,
    filterJitter: 0.08,
    rng,
    variants: [0, 1, 2, 3].map((idx) => ({ ctx, busNode, now, pitchRatio, gainScale, params }) => {
      const panner = createPanner(ctx, clamp(params.pan ?? 0, -0.7, 0.7));
      panner.connect(busNode);

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const baseHz = (520 + idx * 35) * pitchRatio;
      osc.frequency.setValueAtTime(baseHz, now);
      osc.frequency.linearRampToValueAtTime(baseHz * 1.32, now + 0.028);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.11 * gainScale, now + 0.004);
      g.gain.setTargetAtTime(0.0001, now + 0.012, 0.022);
      osc.connect(g);
      g.connect(panner);
      osc.start(now);
      osc.stop(now + 0.11);
      return 0.12;
    }),
  });

  // Multi-variant wooden/ceramic placement thock
  const placeFoley = audioEngine.createFoleyTrigger({
    bus: 'sfx',
    cooldownMs: 35,
    maxPolyphony: 5,
    pitchSemitones: 0.75,
    gainDb: 1.5,
    filterJitter: 0.1,
    rng,
    variants: [0, 1, 2, 3].map((idx) => ({ ctx, engine, busNode, now, pitchRatio, gainScale, filterScale, params }) => {
      const panner = createPanner(ctx, clamp(params.pan ?? 0, -0.7, 0.7));
      panner.connect(busNode);

      // Hollow ceramic-on-wood body tap (360-480 Hz)
      const body = ctx.createOscillator();
      body.type = 'triangle';
      const hz = (375 + idx * 24) * pitchRatio;
      body.frequency.setValueAtTime(hz * 1.18, now);
      body.frequency.linearRampToValueAtTime(hz * 0.76, now + 0.03);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1450 * filterScale, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.16 * gainScale, now + 0.003);
      g.gain.setTargetAtTime(0.0001, now + 0.012, 0.028);

      body.connect(lp);
      lp.connect(g);
      g.connect(panner);
      body.start(now);
      body.stop(now + 0.14);

      // Crisp ceramic rim micro-click
      const whiteBuf = engine.getNoiseBuffer('white', { durationSec: 1.5, seed: SOUNDSCAPE_SPEC.noiseSeed + 11 });
      if (whiteBuf) {
        const src = ctx.createBufferSource();
        src.buffer = whiteBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2450 * filterScale, now);
        bp.Q.setValueAtTime(2.6, now);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.linearRampToValueAtTime(0.065 * gainScale, now + 0.002);
        ng.gain.setTargetAtTime(0.0001, now + 0.006, 0.012);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(panner);
        src.start(now, idx * 0.27);
        src.stop(now + 0.07);
      }
      return 0.15;
    }),
  });

  // Multi-variant polite muted wood double-tap on rule conflict
  const conflictFoley = audioEngine.createFoleyTrigger({
    bus: 'sfx',
    cooldownMs: 110,
    maxPolyphony: 3,
    pitchSemitones: 0.45,
    gainDb: 1.2,
    filterJitter: 0.08,
    rng,
    variants: [0, 1, 2].map((idx) => ({ ctx, busNode, now, pitchRatio, gainScale, params }) => {
      const panner = createPanner(ctx, clamp(params.pan ?? 0, -0.6, 0.6));
      panner.connect(busNode);

      const taps = [
        { offset: 0, hz: (292 + idx * 10) * pitchRatio },
        { offset: 0.075, hz: (246 + idx * 8) * pitchRatio },
      ];
      for (const tap of taps) {
        const t = now + tap.offset;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(tap.hz, t);
        osc.frequency.linearRampToValueAtTime(tap.hz * 0.88, t + 0.04);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.095 * gainScale, t + 0.005);
        g.gain.setTargetAtTime(0.0001, t + 0.015, 0.028);
        osc.connect(g);
        g.connect(panner);
        osc.start(t);
        osc.stop(t + 0.14);
      }
      return 0.22;
    }),
  });

  function buildContinuousBed() {
    if (nodes || disposed) return;
    const ctx = audioEngine.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Warm sunlit-room afternoon hush (ultra-soft room tone + faint window breeze)
    const ambGain = ctx.createGain();
    ambGain.gain.setValueAtTime(0.0001, now);
    audioEngine.connectToBus(ambGain, 'ambience');

    const brownBuf = audioEngine.getNoiseBuffer('brown', {
      durationSec: 4.5,
      seed: SOUNDSCAPE_SPEC.noiseSeed,
      stereo: true,
    });
    const roomSrc = ctx.createBufferSource();
    roomSrc.buffer = brownBuf;
    roomSrc.loop = true;

    const roomLp = ctx.createBiquadFilter();
    roomLp.type = 'lowpass';
    roomLp.frequency.setValueAtTime(340, now);

    // Subtle warm sunlit window pad harmonic (very quiet Eb3 + Bb3 breath)
    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.0001, now);
    audioEngine.connectToBus(padGain, 'music');

    const padOscs = [51, 58].map((midi, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiToHz(midi), now);
      osc.detune.setValueAtTime(i === 0 ? -2 : 2, now);
      const vg = ctx.createGain();
      vg.gain.setValueAtTime(i === 0 ? 0.55 : 0.4, now);
      osc.connect(vg);
      vg.connect(padGain);
      osc.start(now);
      return osc;
    });

    roomSrc.connect(roomLp);
    roomLp.connect(ambGain);
    roomSrc.start(now);

    nodes = { ambGain, roomSrc, padGain, padOscs };
    rampParam(ambGain.gain, 0.13, 0.5, { now });
    rampParam(padGain.gain, 0.042, 0.65, { now });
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
      rampParam(old.padGain.gain, 0, 0.12, { mode: 'linear', now });
      const stopAt = now + 0.16;
      for (const s of [old.roomSrc, ...old.padOscs]) {
        try {
          s.stop(stopAt);
        } catch {
          // Ignore
        }
      }
    }
  }

  function playTilePickup(pan = 0) {
    return pickupFoley.trigger({ pan });
  }

  function playTilePlace(pan = 0) {
    return placeFoley.trigger({ pan });
  }

  function playTileSwap(pan = 0) {
    const a = pickupFoley.trigger({ pan: clamp(pan - 0.15, -0.7, 0.7), ignoreCooldown: true });
    const b = placeFoley.trigger({ pan: clamp(pan + 0.15, -0.7, 0.7), ignoreCooldown: true });
    return Boolean(a || b);
  }

  /**
   * Warm rosewood marimba satisfaction chime per newly satisfied rule (1..3).
   */
  function playRuleSatisfied(ruleIndex = 1, pan = 0) {
    if (!audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('sfx');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;

    const idx = clamp(Math.floor(ruleIndex) - 1, 0, SOUNDSCAPE_SPEC.ruleChimeMidi.length - 1);
    const hz = midiToHz(SOUNDSCAPE_SPEC.ruleChimeMidi[idx]);
    const panner = createPanner(ctx, clamp(pan, -0.65, 0.65));
    panner.connect(busNode);

    // Rosewood marimba signature: warm fundamental + rapid 4th harmonic bar knock
    const fund = ctx.createOscillator();
    fund.type = 'sine';
    fund.frequency.setValueAtTime(hz, now);

    const overtone = ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(hz * 4, now);

    const fg = ctx.createGain();
    fg.gain.setValueAtTime(0.0001, now);
    fg.gain.linearRampToValueAtTime(0.14, now + 0.006);
    fg.gain.setTargetAtTime(0.0001, now + 0.025, 0.16);

    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, now);
    og.gain.linearRampToValueAtTime(0.032, now + 0.003);
    og.gain.setTargetAtTime(0.0001, now + 0.008, 0.022);

    fund.connect(fg);
    overtone.connect(og);
    fg.connect(panner);
    og.connect(panner);
    fund.start(now);
    overtone.start(now);
    fund.stop(now + 0.72);
    overtone.stop(now + 0.14);
    return true;
  }

  function playRuleConflict(pan = 0) {
    return conflictFoley.trigger({ pan });
  }

  function playUndo(pan = 0) {
    if (!audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('ui');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;
    const panner = createPanner(ctx, clamp(pan, -0.6, 0.6));
    panner.connect(busNode);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToHz(70), now);
    osc.frequency.linearRampToValueAtTime(midiToHz(63), now + 0.09);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.085, now + 0.008);
    g.gain.setTargetAtTime(0.0001, now + 0.025, 0.045);
    osc.connect(g);
    g.connect(panner);
    osc.start(now);
    osc.stop(now + 0.22);
    return true;
  }

  function playClear() {
    return playUndo(0);
  }

  /**
   * Warm cozy sunlit Eb-major9 chord when all four seats are solved!
   */
  function playPuzzleSolved() {
    if (!audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('music');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;

    // Eb4 - G4 - Bb4 - D5 - F5 - Bb5 staggered warm marimba/celesta bloom
    const notes = [63, 67, 70, 74, 77, 82];
    notes.forEach((midi, i) => {
      const t = now + i * 0.068;
      const panner = createPanner(ctx, -0.35 + i * 0.14);
      panner.connect(busNode);

      const osc = ctx.createOscillator();
      osc.type = i < 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(midiToHz(midi), t);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2800, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.095, t + 0.014);
      g.gain.setTargetAtTime(0.0001, t + 0.09, 0.42);

      osc.connect(lp);
      lp.connect(g);
      g.connect(panner);
      osc.start(t);
      osc.stop(t + 1.85);
    });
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
    playTilePickup,
    playTilePlace,
    playTileSwap,
    playRuleSatisfied,
    playRuleConflict,
    playUndo,
    playClear,
    playPuzzleSolved,
    getState: () => ({ running }),
    dispose,
  };
}
