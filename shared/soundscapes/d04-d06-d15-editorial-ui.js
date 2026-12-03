/**
 * X28 Mastercraft — D04/D06/D15《微交互与折页设计系统》 Bespoke Editorial UI Soundscape
 * Palette: Ab major whisper-quiet tactile stationery micro-Foley (Ab4..Eb6)
 * Design ethos:
 *  - Ultra-subtle, refined, optional tactile feedback strictly routed to `ui` bus at restrained volume
 *  - Zero continuous background noise bed (silent while reading!)
 *  - Crisp cotton-paper accordion fold/unfold, delicate spring settle tick,
 *    soft paper-slip remove slide & warm ascending paper-return undo chime
 */

import { clamp, createSeededRng, midiToHz } from '../audio-engine.js';

export const SOUNDSCAPE_SPEC = Object.freeze({
  id: 'd04-d06-d15-editorial-ui',
  title: 'D04/D06/D15 Editorial Micro-Interaction & Looseleaf Foley',
  key: 'Ab major whisper stationery',
  scaleMidi: Object.freeze([68, 72, 75, 80, 84, 87]), // Ab4, C5, Eb5, Ab5, C6, Eb6
  noiseSeed: 40615,
  reverbSeed: 40693,
  defaultQuietScale: 0.7,
});

export function createEditorialUiSoundscape(audioEngine, options = {}) {
  const rng = createSeededRng(options.seed ?? SOUNDSCAPE_SPEC.noiseSeed);
  const quietScale = clamp(options.quietScale ?? SOUNDSCAPE_SPEC.defaultQuietScale, 0.1, 1.0);
  let enabled = options.enabled !== false;

  // 1. Crisp cotton-paper fold / unfold micro-rustle (4 variants)
  const foldFoley = audioEngine.createFoleyTrigger({
    bus: 'ui',
    cooldownMs: 45,
    maxPolyphony: 4,
    pitchSemitones: 0.65,
    gainDb: 1.2,
    filterJitter: 0.1,
    rng,
    variants: [0, 1, 2, 3].map((idx) => ({ ctx, engine, busNode, now, gainScale, filterScale, params }) => {
      const expanded = params.expanded !== false;
      const whiteBuf = engine.getNoiseBuffer('white', { durationSec: 1.5, seed: SOUNDSCAPE_SPEC.noiseSeed + 7 });
      if (whiteBuf) {
        const src = ctx.createBufferSource();
        src.buffer = whiteBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        const startHz = (expanded ? 2250 + idx * 180 : 2850 + idx * 140) * filterScale;
        const endHz = (expanded ? 3350 : 1750) * filterScale;
        bp.frequency.setValueAtTime(startHz, now);
        bp.frequency.linearRampToValueAtTime(endHz, now + (params.reducedMotion ? 0.035 : 0.075));
        bp.Q.setValueAtTime(2.5, now);

        const g = ctx.createGain();
        const peak = 0.062 * quietScale * gainScale;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(peak, now + 0.008);
        g.gain.setTargetAtTime(0.0001, now + 0.025, params.reducedMotion ? 0.015 : 0.028);

        src.connect(bp);
        bp.connect(g);
        g.connect(busNode);
        src.start(now, (idx * 0.29) % 1.1);
        src.stop(now + 0.15);
      }
      return 0.14;
    }),
  });

  // 2. Delicate spring settle micro-tick (3 variants)
  const tickFoley = audioEngine.createFoleyTrigger({
    bus: 'ui',
    cooldownMs: 40,
    maxPolyphony: 3,
    pitchSemitones: 0.45,
    gainDb: 1.0,
    filterJitter: 0.08,
    rng,
    variants: [0, 1, 2].map((idx) => ({ ctx, busNode, now, pitchRatio, gainScale, params }) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const hz = (1180 + idx * 75) * pitchRatio;
      osc.frequency.setValueAtTime(hz, now);
      osc.frequency.linearRampToValueAtTime(hz * 0.84, now + 0.022);

      const g = ctx.createGain();
      const peak = (params.reducedMotion ? 0.024 : 0.042) * quietScale * gainScale;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.003);
      g.gain.setTargetAtTime(0.0001, now + 0.007, 0.014);

      osc.connect(g);
      g.connect(busNode);
      osc.start(now);
      osc.stop(now + 0.075);
      return 0.08;
    }),
  });

  function playAccordionFold(expanded = true, opts = {}) {
    if (!enabled) return null;
    return foldFoley.trigger({ expanded: Boolean(expanded), reducedMotion: Boolean(opts.reducedMotion) });
  }

  function playSpringTick(opts = {}) {
    if (!enabled) return null;
    return tickFoley.trigger({ reducedMotion: Boolean(opts.reducedMotion) });
  }

  function playPaperToggle(isPaperMode = true) {
    if (!enabled) return null;
    return foldFoley.trigger({ expanded: Boolean(isPaperMode), ignoreCooldown: true });
  }

  /**
   * Soft cotton-paper slip slide when removing a card (polite, reversible feel).
   */
  function playItemRemove() {
    if (!enabled || !audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('ui');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;

    const pinkBuf = audioEngine.getNoiseBuffer('pink', { durationSec: 1.5, seed: SOUNDSCAPE_SPEC.noiseSeed + 23 });
    if (pinkBuf) {
      const src = ctx.createBufferSource();
      src.buffer = pinkBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2100, now);
      bp.frequency.linearRampToValueAtTime(980, now + 0.12);
      bp.Q.setValueAtTime(2.0, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.068 * quietScale, now + 0.014);
      g.gain.setTargetAtTime(0.0001, now + 0.045, 0.045);
      src.connect(bp);
      bp.connect(g);
      g.connect(busNode);
      src.start(now, 0.15);
      src.stop(now + 0.22);
    }

    // Soft muted descending interval (Eb5 -> C5)
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToHz(75), now);
    osc.frequency.linearRampToValueAtTime(midiToHz(72), now + 0.09);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, now);
    og.gain.linearRampToValueAtTime(0.045 * quietScale, now + 0.008);
    og.gain.setTargetAtTime(0.0001, now + 0.03, 0.04);
    osc.connect(og);
    og.connect(busNode);
    osc.start(now);
    osc.stop(now + 0.19);
    return true;
  }

  /**
   * Warm ascending paper-return slide + delicate restoration ping when undoing removal.
   */
  function playItemUndo() {
    if (!enabled || !audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('ui');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;

    const pinkBuf = audioEngine.getNoiseBuffer('pink', { durationSec: 1.5, seed: SOUNDSCAPE_SPEC.noiseSeed + 31 });
    if (pinkBuf) {
      const src = ctx.createBufferSource();
      src.buffer = pinkBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1150, now);
      bp.frequency.linearRampToValueAtTime(2450, now + 0.11);
      bp.Q.setValueAtTime(2.0, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.06 * quietScale, now + 0.014);
      g.gain.setTargetAtTime(0.0001, now + 0.04, 0.038);
      src.connect(bp);
      bp.connect(g);
      g.connect(busNode);
      src.start(now, 0.35);
      src.stop(now + 0.2);
    }

    // Reassuring ascending Ab major whisper chime (Ab5 -> C6)
    [80, 84].forEach((midi, i) => {
      const t = now + i * 0.05;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiToHz(midi), t);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0.0001, t);
      og.gain.linearRampToValueAtTime(0.048 * quietScale, t + 0.006);
      og.gain.setTargetAtTime(0.0001, t + 0.02, 0.075);
      osc.connect(og);
      og.connect(busNode);
      osc.start(t);
      osc.stop(t + 0.32);
    });
    return true;
  }

  function playFocusTick() {
    if (!enabled) return null;
    return tickFoley.trigger({ reducedMotion: true });
  }

  return {
    spec: SOUNDSCAPE_SPEC,
    start: () => true,
    startAmbience: () => true,
    stop: () => {},
    setEnabled: (flag) => {
      enabled = Boolean(flag);
      return enabled;
    },
    isEnabled: () => enabled,
    playAccordionFold,
    playSpringTick,
    playPaperToggle,
    playItemRemove,
    playItemUndo,
    playFocusTick,
    dispose: () => {
      enabled = false;
    },
  };
}
