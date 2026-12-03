/**
 * X28 Mastercraft — D01《渡影》 Bespoke Web Audio Soundscape
 * Palette: D-pentatonic twilight rain harbor & glowing lantern market (D3..F#5)
 * Features:
 *  - Filtered stereo rain texture (dual-band patter + mist) & distant tidal water lapping
 *  - Warm pentatonic lantern harmonic resonance pad (adapts between rain harbor & lantern market)
 *  - Smooth continuous underwater low-pass dive filter sweep & sub-pressure wash during inversion
 *  - Multi-variant puddle step / ripple splash + upward-pitch water-droplet chimes
 *  - Whisper-soft hover water ripple tick & subtle damp cobblestone dry-shore reject tap
 *  - Distinct shimmering discovery chimes & persistent carry ambiance for origami boat vs luminous manta
 */

import { clamp, createSeededRng, midiToHz, rampParam } from '../audio-engine.js';

export const SOUNDSCAPE_SPEC = Object.freeze({
  id: 'd01-rain-harbor',
  title: 'D01 Rain Harbor & Lantern Market',
  key: 'D major pentatonic',
  scaleMidi: Object.freeze([50, 57, 62, 64, 66, 69, 71, 74, 76, 78]), // D3, A3, D4, E4, F#4, A4, B4, D5, E5, F#5
  noiseSeed: 10109,
  reverbSeed: 10177,
  ambienceProfile: Object.freeze({
    rainMidHz: 1180,
    rainMistHz: 3350,
    lapCutoffHz: 250,
    diveMinCutoffHz: 260,
    diveOpenCutoffHz: 14000,
  }),
});

function createPanner(ctx, pan = 0) {
  if (typeof ctx.createStereoPanner === 'function') {
    const p = ctx.createStereoPanner();
    p.pan.setValueAtTime(clamp(pan, -0.9, 0.9), ctx.currentTime);
    return p;
  }
  const g = ctx.createGain();
  return g;
}

function normalizeWorld(world) {
  if (world === 'lantern' || world === 'market') return 'lantern';
  return 'rain';
}

export function createRainHarborSoundscape(audioEngine, options = {}) {
  const rng = createSeededRng(options.seed ?? SOUNDSCAPE_SPEC.noiseSeed);
  const scale = SOUNDSCAPE_SPEC.scaleMidi;

  let running = false;
  let disposed = false;
  let currentWorld = normalizeWorld(options.initialWorld || 'rain');
  let carryState = 'none'; // 'none' | 'boat' | 'manta'
  let diveProgress = 0;
  let divePhase = 'idle';
  let lastHoverTime = -Infinity;
  let unsubUnlock = null;

  // Persistent continuous graph handles
  let nodes = null;

  // Multi-variant puddle step / ripple splash + water-droplet chime
  const rippleFoley = audioEngine.createFoleyTrigger({
    bus: 'sfx',
    cooldownMs: 55,
    maxPolyphony: 7,
    pitchSemitones: 0.7,
    gainDb: 1.5,
    filterJitter: 0.1,
    rng,
    variants: [0, 1, 2, 3].map((variantIdx) => ({ ctx, engine, busNode, now, pitchRatio, gainScale, filterScale, params }) => {
      const intensity = clamp(params.intensity ?? 0.8, 0.15, 1.2);
      const pan = clamp(params.pan ?? 0, -0.85, 0.85);
      const panner = createPanner(ctx, pan);
      panner.connect(busNode);

      // 1. Soft water splash burst (bandpass filtered pink noise)
      const noiseBuf = engine.getNoiseBuffer('pink', { durationSec: 2.5, seed: SOUNDSCAPE_SPEC.noiseSeed + 3 });
      if (noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        src.loop = true;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime((1250 + variantIdx * 240) * filterScale, now);
        bp.Q.setValueAtTime(1.6, now);

        const g = ctx.createGain();
        const peak = 0.15 * intensity * gainScale;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(peak, now + 0.012);
        g.gain.setTargetAtTime(0.0001, now + 0.025, 0.055);

        src.connect(bp);
        bp.connect(g);
        g.connect(panner);
        src.start(now, (variantIdx * 0.47) % 2.0);
        src.stop(now + 0.34);
      }

      // 2. Classic upward-gliding pentatonic water droplet chime (pure sine + soft 2nd partial)
      const baseNoteIdx = 2 + ((variantIdx * 2 + (currentWorld === 'lantern' ? 1 : 0)) % 6);
      const baseFreq = midiToHz(scale[baseNoteIdx]) * pitchRatio;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * 0.94, now);
      osc.frequency.linearRampToValueAtTime(baseFreq * 1.045, now + 0.065);
      osc.frequency.setTargetAtTime(baseFreq, now + 0.07, 0.08);

      const og = ctx.createGain();
      const dropPeak = 0.13 * intensity * gainScale;
      og.gain.setValueAtTime(0.0001, now);
      og.gain.linearRampToValueAtTime(dropPeak, now + 0.008);
      og.gain.setTargetAtTime(0.0001, now + 0.02, 0.14);

      osc.connect(og);
      og.connect(panner);
      osc.start(now);
      osc.stop(now + 0.65);

      return 0.55;
    }),
  });

  // Subtle damp cobblestone tap for dry-shore misclick rejection
  const dryTapFoley = audioEngine.createFoleyTrigger({
    bus: 'ui',
    cooldownMs: 90,
    maxPolyphony: 4,
    pitchSemitones: 0.6,
    gainDb: 1.4,
    filterJitter: 0.1,
    rng,
    variants: [0, 1, 2].map((idx) => ({ ctx, engine, busNode, now, gainScale, filterScale, params }) => {
      const panner = createPanner(ctx, clamp(params.pan ?? 0, -0.8, 0.8));
      panner.connect(busNode);

      const noiseBuf = engine.getNoiseBuffer('brown', { durationSec: 2.0, seed: SOUNDSCAPE_SPEC.noiseSeed + 9 });
      if (noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime((410 + idx * 55) * filterScale, now);
        bp.Q.setValueAtTime(2.6, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.11 * gainScale, now + 0.005);
        g.gain.setTargetAtTime(0.0001, now + 0.012, 0.028);
        src.connect(bp);
        bp.connect(g);
        g.connect(panner);
        src.start(now, idx * 0.31);
        src.stop(now + 0.15);
      }
      return 0.16;
    }),
  });

  function applyWorldAndDive(rampSec = 0.25) {
    if (!nodes) return;
    const ctx = audioEngine.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const isLantern = currentWorld === 'lantern';

    // Dive submersion envelope: 0 at start/end, peaks at 1.0 mid-dive (~0.5)
    const submersion = Math.sin(clamp(diveProgress, 0, 1) * Math.PI);
    const subPow = submersion * submersion;

    // Underwater low-pass cutoff sweep (14000 Hz open -> 260 Hz submerged)
    const openHz = isLantern ? 9800 : SOUNDSCAPE_SPEC.ambienceProfile.diveOpenCutoffHz;
    const targetCutoff =
      SOUNDSCAPE_SPEC.ambienceProfile.diveMinCutoffHz +
      (openHz - SOUNDSCAPE_SPEC.ambienceProfile.diveMinCutoffHz) * Math.pow(1 - submersion, 2.2);
    const targetQ = 0.75 + subPow * 2.1;

    const diveTc = clamp(rampSec, 0.02, 0.4);
    rampParam(nodes.diveFilter.frequency, targetCutoff, diveTc, { now });
    rampParam(nodes.diveFilter.Q, targetQ, diveTc, { now });

    // Rain presence is stronger in twilight rain harbor, softer & warmer above lantern market
    const rainLevel = (isLantern ? 0.17 : 0.34) * (1 - subPow * 0.45);
    const lapLevel = isLantern ? 0.24 : 0.19;
    const subWashLevel = subPow * 0.28;

    rampParam(nodes.rainGain.gain, rainLevel, diveTc * 1.2, { now });
    rampParam(nodes.lapGain.gain, lapLevel, diveTc * 1.4, { now });
    rampParam(nodes.underwaterWashGain.gain, subWashLevel, diveTc, { now });

    // Warm pentatonic lantern pad blooms in lantern world & shifts color with carry state
    const padCutoff = isLantern ? 1650 : 880;
    const padGain = isLantern ? 0.16 : 0.095;
    const boatBonus = carryState === 'boat' ? 0.045 : 0;
    const mantaBonus = carryState === 'manta' ? 0.06 : 0;

    rampParam(nodes.padFilter.frequency, padCutoff * (1 - subPow * 0.62), 0.35, { now });
    rampParam(nodes.padGain.gain, padGain + boatBonus * 0.5, 0.4, { now });
    rampParam(nodes.carryShimmerGain.gain, carryState === 'manta' ? 0.075 + mantaBonus : carryState === 'boat' ? 0.04 : 0, 0.45, { now });
    if (nodes.carryShimmerOsc) {
      // Manta carries an ethereal high E5 shimmer; Boat carries a warm wooden A4 resonance
      const shimmerHz = carryState === 'manta' ? midiToHz(76) : midiToHz(69);
      rampParam(nodes.carryShimmerOsc.frequency, shimmerHz, 0.35, { now });
    }
  }

  function buildContinuousBed() {
    if (nodes || disposed) return;
    const ctx = audioEngine.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Shared underwater low-pass filter on ambience path
    const diveFilter = ctx.createBiquadFilter();
    diveFilter.type = 'lowpass';
    diveFilter.frequency.setValueAtTime(SOUNDSCAPE_SPEC.ambienceProfile.diveOpenCutoffHz, now);
    diveFilter.Q.setValueAtTime(0.75, now);

    const ambMaster = ctx.createGain();
    ambMaster.gain.setValueAtTime(0.0001, now);
    diveFilter.connect(ambMaster);
    audioEngine.connectToBus(ambMaster, 'ambience');

    // 1. Stereo filtered rain texture (mid cobblestone patter + high fine mist)
    const rainBuf = audioEngine.getNoiseBuffer('pink', {
      durationSec: 4.0,
      seed: SOUNDSCAPE_SPEC.noiseSeed,
      stereo: true,
    });
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = rainBuf;
    rainSrc.loop = true;

    const rainMid = ctx.createBiquadFilter();
    rainMid.type = 'bandpass';
    rainMid.frequency.setValueAtTime(SOUNDSCAPE_SPEC.ambienceProfile.rainMidHz, now);
    rainMid.Q.setValueAtTime(0.95, now);

    const rainMist = ctx.createBiquadFilter();
    rainMist.type = 'bandpass';
    rainMist.frequency.setValueAtTime(SOUNDSCAPE_SPEC.ambienceProfile.rainMistHz, now);
    rainMist.Q.setValueAtTime(0.7, now);

    const rainGain = ctx.createGain();
    rainGain.gain.setValueAtTime(0.3, now);
    rainSrc.connect(rainMid);
    rainSrc.connect(rainMist);
    rainMid.connect(rainGain);
    rainMist.connect(rainGain);
    rainGain.connect(diveFilter);

    // 2. Distant harbor water lapping (slow LFO-modulated brown noise)
    const lapBuf = audioEngine.getNoiseBuffer('brown', {
      durationSec: 4.5,
      seed: SOUNDSCAPE_SPEC.noiseSeed + 17,
      stereo: true,
    });
    const lapSrc = ctx.createBufferSource();
    lapSrc.buffer = lapBuf;
    lapSrc.loop = true;

    const lapFilter = ctx.createBiquadFilter();
    lapFilter.type = 'lowpass';
    lapFilter.frequency.setValueAtTime(SOUNDSCAPE_SPEC.ambienceProfile.lapCutoffHz, now);
    lapFilter.Q.setValueAtTime(1.2, now);

    const lapLfo = ctx.createOscillator();
    lapLfo.type = 'sine';
    lapLfo.frequency.setValueAtTime(0.16, now);
    const lapLfoDepth = ctx.createGain();
    lapLfoDepth.gain.setValueAtTime(85, now);
    lapLfo.connect(lapLfoDepth);
    lapLfoDepth.connect(lapFilter.frequency);

    const lapGain = ctx.createGain();
    lapGain.gain.setValueAtTime(0.2, now);
    lapSrc.connect(lapFilter);
    lapFilter.connect(lapGain);
    lapGain.connect(diveFilter);

    // 3. Underwater sub-pressure wash (silent at surface, blooms cleanly during dive)
    const washFilter = ctx.createBiquadFilter();
    washFilter.type = 'bandpass';
    washFilter.frequency.setValueAtTime(155, now);
    washFilter.Q.setValueAtTime(1.8, now);
    const underwaterWashGain = ctx.createGain();
    underwaterWashGain.gain.setValueAtTime(0, now);
    lapSrc.connect(washFilter);
    washFilter.connect(underwaterWashGain);
    underwaterWashGain.connect(ambMaster);

    // 4. Warm pentatonic lantern harmonic resonance pad (routed strictly to music bus)
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(920, now);
    padFilter.Q.setValueAtTime(0.8, now);

    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.0001, now);
    padFilter.connect(padGain);
    audioEngine.connectToBus(padGain, 'music');

    // Open D-pentatonic voicing: D3, A3, F#4 (triangle + sine, gently detuned, zero harsh waves)
    const padVoiceSpecs = [
      { midi: 50, type: 'sine', detune: -3, level: 0.42 },
      { midi: 57, type: 'triangle', detune: 4, level: 0.28 },
      { midi: 66, type: 'sine', detune: -5, level: 0.2 },
    ];
    const padOscs = padVoiceSpecs.map((spec) => {
      const osc = ctx.createOscillator();
      osc.type = spec.type;
      osc.frequency.setValueAtTime(midiToHz(spec.midi), now);
      osc.detune.setValueAtTime(spec.detune, now);
      const vg = ctx.createGain();
      vg.gain.setValueAtTime(spec.level, now);
      osc.connect(vg);
      vg.connect(padFilter);
      osc.start(now);
      return osc;
    });

    // Subtle slow breathing LFO on lantern pad warmth
    const padLfo = ctx.createOscillator();
    padLfo.type = 'sine';
    padLfo.frequency.setValueAtTime(0.11, now);
    const padLfoGain = ctx.createGain();
    padLfoGain.gain.setValueAtTime(110, now);
    padLfo.connect(padLfoGain);
    padLfoGain.connect(padFilter.frequency);

    // Persistent carry-over resonance voice (manta shimmer or boat harmonic warmth)
    const carryShimmerOsc = ctx.createOscillator();
    carryShimmerOsc.type = 'sine';
    carryShimmerOsc.frequency.setValueAtTime(midiToHz(69), now);
    const carryShimmerGain = ctx.createGain();
    carryShimmerGain.gain.setValueAtTime(0, now);
    carryShimmerOsc.connect(carryShimmerGain);
    carryShimmerGain.connect(padFilter);

    rainSrc.start(now);
    lapSrc.start(now);
    lapLfo.start(now);
    padLfo.start(now);
    carryShimmerOsc.start(now);

    nodes = {
      ambMaster,
      diveFilter,
      rainSrc,
      rainGain,
      lapSrc,
      lapLfo,
      lapGain,
      underwaterWashGain,
      padFilter,
      padGain,
      padOscs,
      padLfo,
      carryShimmerOsc,
      carryShimmerGain,
    };

    rampParam(ambMaster.gain, 1.0, 0.35, { now });
    applyWorldAndDive(0.35);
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
      rampParam(old.ambMaster.gain, 0, 0.12, { mode: 'linear', now });
      rampParam(old.padGain.gain, 0, 0.12, { mode: 'linear', now });
      const stopAt = now + 0.18;
      const stoppables = [old.rainSrc, old.lapSrc, old.lapLfo, old.padLfo, old.carryShimmerOsc, ...old.padOscs];
      for (const s of stoppables) {
        try {
          s.stop(stopAt);
        } catch {
          // Ignore already stopped
        }
      }
    }
  }

  function setWorld(world) {
    currentWorld = normalizeWorld(world);
    applyWorldAndDive(0.32);
    return currentWorld;
  }

  function setCarryAmbiance(carry = 'none') {
    carryState = carry === 'boat' || carry === 'manta' ? carry : 'none';
    applyWorldAndDive(0.45);
    return carryState;
  }

  function setHoverWater(active, pan = 0) {
    if (!active || !audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    if (!ctx) return false;
    const now = ctx.currentTime;
    if (now - lastHoverTime < 0.15) return false;
    lastHoverTime = now;

    const busNode = audioEngine.getBus('sfx');
    if (!busNode) return false;

    const panner = createPanner(ctx, clamp(pan, -0.75, 0.75));
    panner.connect(busNode);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const note = scale[5 + Math.floor(rng() * 4)];
    const hz = midiToHz(note);
    osc.frequency.setValueAtTime(hz * 0.96, now);
    osc.frequency.linearRampToValueAtTime(hz * 1.03, now + 0.055);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.042, now + 0.01);
    g.gain.setTargetAtTime(0.0001, now + 0.02, 0.075);

    osc.connect(g);
    g.connect(panner);
    osc.start(now);
    osc.stop(now + 0.32);
    return true;
  }

  function triggerRipple(intensity = 0.8, pan = 0) {
    return rippleFoley.trigger({ intensity, pan });
  }

  function playDryShoreReject(pan = 0) {
    return dryTapFoley.trigger({ pan });
  }

  function playDiveCue(kind = 'start') {
    if (!audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('sfx');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;

    if (kind === 'start') {
      audioEngine.duckMusic({ depthDb: -4.5, attackSec: 0.06, holdSec: 0.25, releaseSec: 0.5 });
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiToHz(62), now);
      osc.frequency.linearRampToValueAtTime(midiToHz(50), now + 0.42);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.05);
      g.gain.setTargetAtTime(0.0001, now + 0.14, 0.16);
      osc.connect(g);
      g.connect(busNode);
      osc.start(now);
      osc.stop(now + 0.75);
    } else {
      // Surfacing shimmer into destination world
      const notes = currentWorld === 'lantern' ? [66, 69, 74] : [62, 66, 69];
      notes.forEach((m, i) => {
        const t = now + i * 0.065;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(midiToHz(m), t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.085, t + 0.02);
        g.gain.setTargetAtTime(0.0001, t + 0.05, 0.26);
        osc.connect(g);
        g.connect(busNode);
        osc.start(t);
        osc.stop(t + 1.1);
      });
    }
    return true;
  }

  function setDiveProgress(progress01, phase) {
    const prev = diveProgress;
    diveProgress = clamp(Number(progress01) || 0, 0, 1);
    const prevPhase = divePhase;
    const isEndpoint = diveProgress <= 0.001 || diveProgress >= 0.999;
    divePhase = phase || (isEndpoint ? 'idle' : 'submerge');

    // Trigger organic plunge cue on dive initiation and surfacing chime on arrival
    if ((prev <= 0.01 || prev >= 0.99 || prevPhase === 'idle') && diveProgress > 0.015 && diveProgress < 0.95) {
      playDiveCue('start');
    } else if (prev < 0.95 && diveProgress >= 0.98) {
      playDiveCue('arrive');
    }

    const fast = phase === 'reduced' || phase === 'instant';
    applyWorldAndDive(fast ? 0.03 : 0.09);
    return diveProgress;
  }

  /**
   * Distinct delicate shimmer chimes for discovering the origami boat vs luminous manta.
   */
  function triggerDiscovery(kind = 'boat') {
    if (!audioEngine.isReady() || audioEngine.isMuted()) return false;
    const ctx = audioEngine.getContext();
    const busNode = audioEngine.getBus('sfx');
    if (!ctx || !busNode) return false;
    const now = ctx.currentTime;

    audioEngine.duckMusic({ depthDb: -5.0, attackSec: 0.03, holdSec: 0.2, releaseSec: 0.45 });

    if (kind === 'manta') {
      // Luminous manta: airy wide aquatic shimmer (A4 -> B4 -> E5 -> F#5 -> A5 with soft chorus detune)
      const notes = [69, 71, 76, 78, 81];
      notes.forEach((midi, i) => {
        const t = now + i * 0.085;
        const panner = createPanner(ctx, -0.35 + i * 0.18);
        panner.connect(busNode);

        for (const det of [-6, 6]) {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(midiToHz(midi), t);
          osc.detune.setValueAtTime(det, t);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.068, t + 0.035);
          g.gain.setTargetAtTime(0.0001, t + 0.09, 0.38);
          osc.connect(g);
          g.connect(panner);
          osc.start(t);
          osc.stop(t + 1.65);
        }
      });

      // Soft iridescent water-sparkle veil
      const mistBuf = audioEngine.getNoiseBuffer('pink', { durationSec: 2.0, seed: SOUNDSCAPE_SPEC.noiseSeed + 41 });
      if (mistBuf) {
        const src = ctx.createBufferSource();
        src.buffer = mistBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2600, now);
        bp.frequency.linearRampToValueAtTime(4800, now + 0.5);
        bp.Q.setValueAtTime(2.4, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.06, now + 0.14);
        g.gain.setTargetAtTime(0.0001, now + 0.26, 0.28);
        src.connect(bp);
        bp.connect(g);
        g.connect(busNode);
        src.start(now);
        src.stop(now + 1.3);
      }
      return true;
    }

    // Origami boat: delicate crisp paper flutter + warm wooden/harp pentatonic arpeggio (D5 -> F#5 -> A5 -> D6)
    const paperBuf = audioEngine.getNoiseBuffer('white', { durationSec: 1.5, seed: SOUNDSCAPE_SPEC.noiseSeed + 29 });
    if (paperBuf) {
      const src = ctx.createBufferSource();
      src.buffer = paperBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2900, now);
      bp.Q.setValueAtTime(2.2, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.055, now + 0.015);
      g.gain.setTargetAtTime(0.0001, now + 0.035, 0.055);
      src.connect(bp);
      bp.connect(g);
      g.connect(busNode);
      src.start(now);
      src.stop(now + 0.3);
    }

    const boatNotes = [74, 78, 81, 86];
    boatNotes.forEach((midi, i) => {
      const t = now + 0.03 + i * 0.072;
      const panner = createPanner(ctx, -0.25 + i * 0.17);
      panner.connect(busNode);

      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToHz(midi), t);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(3400, t);
      lp.frequency.linearRampToValueAtTime(1200, t + 0.45);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.105, t + 0.008);
      g.gain.setTargetAtTime(0.0001, t + 0.025, 0.24);

      osc.connect(lp);
      lp.connect(g);
      g.connect(panner);
      osc.start(t);
      osc.stop(t + 1.15);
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
    setWorld,
    setHoverWater,
    triggerRipple,
    playPuddleStep: (opts = {}) => triggerRipple(opts.intensity, opts.pan),
    playDryShoreReject,
    setDiveProgress,
    triggerDiscovery,
    playDiscoverBoat: () => triggerDiscovery('boat'),
    playDiscoverManta: () => triggerDiscovery('manta'),
    setCarryAmbiance,
    getState: () => ({ running, world: currentWorld, carry: carryState, diveProgress, divePhase }),
    dispose,
  };
}
