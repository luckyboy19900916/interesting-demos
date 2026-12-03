/**
 * X28 Mastercraft — Shared Web Audio Engine
 * Zero-dependency ES module implementing:
 *  - Named bus graph: master (soft limiter <= -1 dBTP), music -> musicDuck -> master, ambience, sfx, ui
 *  - Squared slider-to-dB volume mapping (slider <= 0 => true mute)
 *  - Safe lazy AudioContext unlock on first user gesture
 *  - Automatic smooth fade & suspend/resume on document visibilitychange
 *  - Zero-click AudioParam ramps (setTargetAtTime / linearRampToValueAtTime)
 *  - Multi-variant anti-repeat pitch/filter/gain-jittered Foley trigger helper
 *  - Seamless zero-crossing stereo noise buffers & organic convolution IRs
 */

export const BUS_NAMES = Object.freeze(['master', 'music', 'musicDuck', 'ambience', 'sfx', 'ui']);
export const SOURCE_BUS_NAMES = Object.freeze(['music', 'ambience', 'sfx', 'ui']);

export const DEFAULT_BUS_VOLUMES = Object.freeze({
  master: 0.9,
  music: 0.62,
  ambience: 0.6,
  sfx: 0.9,
  ui: 0.72,
});

// Master ceiling trim: -1.2 dBFS (~0.871 linear) after protective soft-knee limiter,
// ensuring true peak stays safely <= -1 dBTP.
export const MASTER_CEILING_DB = -1.2;

export function clamp(value, min, max) {
  if (!Number.isFinite(value)) return min;
  return value < min ? min : value > max ? max : value;
}

/**
 * Squared perceptual slider-to-linear gain mapping:
 * gain = clamp(slider, 0, 1)^2, slider <= 0 => exact 0 (true mute).
 */
export function sliderToGain(slider) {
  const s = clamp(Number(slider), 0, 1);
  return s <= 0 ? 0 : s * s;
}

/**
 * Squared slider-to-dB mapping (-Infinity at 0, -12.04 dB at 0.5, 0 dB at 1.0).
 */
export function sliderToDb(slider) {
  const g = sliderToGain(slider);
  return g <= 0 ? -Infinity : 20 * Math.log10(g);
}

export function dbToGain(db) {
  if (!Number.isFinite(db) || db <= -100) return 0;
  return Math.pow(10, db / 20);
}

export function midiToHz(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function semitonesToRatio(semitones) {
  return Math.pow(2, semitones / 12);
}

/**
 * Deterministic Mulberry32 PRNG for reproducible acoustic textures and tests.
 */
export function createSeededRng(seed = 1337) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Zero-click AudioParam ramp helper.
 * Never calls exponentialRampToValueAtTime(0, ...).
 */
export function rampParam(param, targetValue, timeConstantOrDuration = 0.02, options = {}) {
  if (!param) return;
  const now = Number.isFinite(options.now) ? options.now : 0;
  const mode = options.mode === 'linear' ? 'linear' : 'target';
  const safeTarget = Number.isFinite(targetValue) ? targetValue : 0;

  if (typeof param.cancelAndHoldAtTime === 'function') {
    try {
      param.cancelAndHoldAtTime(now);
    } catch {
      if (typeof param.cancelScheduledValues === 'function') {
        param.cancelScheduledValues(now);
      }
      if (typeof param.setValueAtTime === 'function') {
        param.setValueAtTime(param.value, now);
      }
    }
  } else {
    if (typeof param.cancelScheduledValues === 'function') {
      param.cancelScheduledValues(now);
    }
    if (typeof param.setValueAtTime === 'function') {
      param.setValueAtTime(param.value, now);
    }
  }

  if (mode === 'linear') {
    const dur = Math.max(0.002, Number(timeConstantOrDuration) || 0.015);
    if (typeof param.linearRampToValueAtTime === 'function') {
      param.linearRampToValueAtTime(safeTarget, now + dur);
    } else {
      param.value = safeTarget;
    }
  } else {
    const tc = Math.max(0.002, Number(timeConstantOrDuration) || 0.02);
    if (typeof param.setTargetAtTime === 'function') {
      param.setTargetAtTime(safeTarget, now, tc);
    } else {
      param.value = safeTarget;
    }
  }
}

/**
 * Generate a seamless, zero-click loopable noise Float32Array (white, pink, or brown).
 * Uses equal-power cosine crossfade over the loop seam, removes DC offset,
 * and normalizes strictly below -1 dBTP (default peak 0.72 linear = -2.85 dBFS).
 */
export function generateSeamlessNoiseSamples(length, options = {}) {
  const n = Math.max(256, Math.floor(length));
  const type = options.type || 'pink';
  const seed = options.seed ?? 1337;
  const crossfadeRatio = clamp(options.crossfadeRatio ?? 0.08, 0.02, 0.25);
  const peakLinear = clamp(options.peakLinear ?? 0.72, 0.05, 0.88);
  const fadeLen = Math.max(32, Math.min(Math.floor(n * crossfadeRatio), Math.floor(n / 3)));
  const totalLen = n + fadeLen;
  const rng = createSeededRng(seed);
  const raw = new Float32Array(totalLen);

  if (type === 'white') {
    for (let i = 0; i < totalLen; i++) {
      raw[i] = rng() * 2 - 1;
    }
  } else if (type === 'brown') {
    let last = 0;
    for (let i = 0; i < totalLen; i++) {
      const white = rng() * 2 - 1;
      last = (last + 0.035 * white) * 0.992;
      raw[i] = last;
    }
  } else {
    // Paul Kellet 7-pole pink noise approximation
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < totalLen; i++) {
      const white = rng() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      raw[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      b6 = white * 0.115926;
    }
  }

  // Equal-power cosine crossfade tail [n .. n+fadeLen-1] into head [0 .. fadeLen-1]
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = raw[i];
  }
  for (let i = 0; i < fadeLen; i++) {
    const t = i / fadeLen;
    const fadeIn = Math.sin(t * Math.PI * 0.5);
    const fadeOut = Math.cos(t * Math.PI * 0.5);
    out[i] = raw[i] * fadeIn + raw[n + i] * fadeOut;
  }

  // Gentle 16-sample wrap smoothing so boundary delta |out[n-1] - out[0]| stays near zero
  const seamMid = 0.5 * (out[0] + out[n - 1]);
  const weld = Math.min(16, Math.floor(fadeLen / 2));
  for (let i = 0; i < weld; i++) {
    const a = (i + 1) / (weld + 1);
    const w = 0.5 * (1 - Math.cos(a * Math.PI));
    out[i] = seamMid * (1 - w) + out[i] * w;
    out[n - 1 - i] = seamMid * (1 - w) + out[n - 1 - i] * w;
  }

  // Remove DC offset and normalize strictly below peakLinear
  let sum = 0;
  for (let i = 0; i < n; i++) sum += out[i];
  const mean = sum / n;
  let maxAbs = 1e-6;
  for (let i = 0; i < n; i++) {
    const v = out[i] - mean;
    out[i] = v;
    const a = Math.abs(v);
    if (a > maxAbs) maxAbs = a;
  }
  const scale = peakLinear / maxAbs;
  for (let i = 0; i < n; i++) {
    out[i] *= scale;
  }
  return out;
}

/**
 * Create a stereo (or mono) seamless looping Web Audio AudioBuffer.
 */
export function createSeamlessNoiseBuffer(ctx, options = {}) {
  const sampleRate = ctx.sampleRate || 44100;
  const durationSec = clamp(options.durationSec ?? 3.5, 0.25, 16);
  const length = Math.floor(sampleRate * durationSec);
  const channels = options.stereo === false ? 1 : 2;
  const seed = options.seed ?? 1337;
  const buffer = ctx.createBuffer(channels, length, sampleRate);

  for (let ch = 0; ch < channels; ch++) {
    const chSeed = ch === 0 ? seed : ((seed ^ 0x9e3779b9) + ch * 1013) >>> 0;
    const samples = generateSeamlessNoiseSamples(length, {
      type: options.type || 'pink',
      seed: chSeed,
      crossfadeRatio: options.crossfadeRatio,
      peakLinear: options.peakLinear,
    });
    buffer.getChannelData(ch).set(samples);
  }
  return buffer;
}

/**
 * Synthesize a warm, dark organic stereo impulse response for subtle acoustic space.
 */
export function createImpulseResponse(ctx, options = {}) {
  const sampleRate = ctx.sampleRate || 44100;
  const durationSec = clamp(options.durationSec ?? 1.25, 0.2, 4.0);
  const decay = clamp(options.decay ?? 2.8, 0.5, 8.0);
  const preDelaySamples = Math.floor(sampleRate * clamp(options.preDelaySec ?? 0.012, 0, 0.08));
  const lpAlpha = clamp(options.lowpassAlpha ?? 0.32, 0.05, 0.95);
  const length = Math.floor(sampleRate * durationSec);
  const buffer = ctx.createBuffer(2, length, sampleRate);
  const baseSeed = options.seed ?? 701;

  for (let ch = 0; ch < 2; ch++) {
    const rng = createSeededRng(ch === 0 ? baseSeed : (baseSeed ^ 0x51f23b1d) >>> 0);
    const data = buffer.getChannelData(ch);
    let lp = 0;
    let peak = 1e-6;
    for (let i = preDelaySamples; i < length; i++) {
      const t = (i - preDelaySamples) / Math.max(1, length - preDelaySamples);
      const env = Math.pow(1 - t, decay) * Math.min(1, (i - preDelaySamples) / 96);
      const w = (rng() * 2 - 1) * env;
      lp = lp + lpAlpha * (w - lp);
      data[i] = lp;
      const a = Math.abs(lp);
      if (a > peak) peak = a;
    }
    const norm = 0.65 / peak;
    for (let i = 0; i < length; i++) data[i] *= norm;
  }
  return buffer;
}

/**
 * Multi-variant anti-repeat Foley trigger helper.
 * Prevents consecutive repeats ("machine-gun" fatigue), applies natural pitch/filter/gain jitter,
 * and enforces cooldown + polyphony caps with zero timers.
 */
export function createFoleyTrigger(engine, config = {}) {
  const bus = SOURCE_BUS_NAMES.includes(config.bus) ? config.bus : 'sfx';
  const variants = Array.isArray(config.variants) ? config.variants : [];
  const pitchSemitones = clamp(config.pitchSemitones ?? 0.75, 0, 4);
  const gainDb = clamp(config.gainDb ?? 1.6, 0, 6);
  const filterJitter = clamp(config.filterJitter ?? 0.08, 0, 0.4);
  const cooldownSec = Math.max(0, (config.cooldownMs ?? 35) / 1000);
  const maxPolyphony = Math.max(1, Math.floor(config.maxPolyphony ?? 6));
  const rng = typeof config.rng === 'function' ? config.rng : Math.random;

  let lastIndex = -1;
  let lastTriggerTime = -Infinity;
  const activeUntil = [];

  function trigger(params = {}) {
    if (!engine || !variants.length || engine.isMuted()) return null;
    const ctx = engine.getContext();
    if (!ctx || ctx.state === 'closed') return null;
    if (ctx.state === 'suspended' && !params.allowSuspended) return null;

    const busNode = engine.getBus(bus);
    if (!busNode) return null;

    const now = ctx.currentTime;
    if (now - lastTriggerTime < cooldownSec && !params.ignoreCooldown) {
      return null;
    }

    // Prune expired voices in-place without allocating a new array
    let write = 0;
    for (let i = 0; i < activeUntil.length; i++) {
      if (activeUntil[i] > now) {
        activeUntil[write++] = activeUntil[i];
      }
    }
    activeUntil.length = write;
    if (activeUntil.length >= maxPolyphony) return null;

    let variantIndex = 0;
    if (variants.length > 1) {
      const pick = Math.floor(rng() * (variants.length - 1));
      variantIndex = pick >= lastIndex && lastIndex >= 0 ? pick + 1 : pick;
    }
    lastIndex = variantIndex;
    lastTriggerTime = now;

    const pitchRatio = semitonesToRatio((rng() * 2 - 1) * pitchSemitones);
    const gainScale = dbToGain((rng() * 2 - 1) * gainDb);
    const filterScale = 1 + (rng() * 2 - 1) * filterJitter;

    const variantFn = variants[variantIndex];
    const durationSec = Number(
      variantFn({
        ctx,
        engine,
        busNode,
        now,
        variantIndex,
        pitchRatio,
        gainScale,
        filterScale,
        params,
      }),
    );

    const safeDur = Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 0.35;
    activeUntil.push(now + safeDur);

    return {
      variantIndex,
      pitchRatio,
      gainScale,
      filterScale,
      now,
      durationSec: safeDur,
      bus,
    };
  }

  return {
    trigger,
    reset() {
      lastIndex = -1;
      lastTriggerTime = -Infinity;
      activeUntil.length = 0;
    },
    getStats() {
      return {
        bus,
        variantCount: variants.length,
        lastIndex,
        activeVoices: activeUntil.length,
      };
    },
  };
}

/**
 * Create the X28 Mastercraft Web Audio Engine.
 */
export function createAudioEngine(options = {}) {
  const AudioContextClass =
    options.AudioContextClass ||
    (typeof globalThis !== 'undefined' &&
      (globalThis.AudioContext || globalThis.webkitAudioContext)) ||
    null;

  const volumes = {
    master: clamp(options.volumes?.master ?? DEFAULT_BUS_VOLUMES.master, 0, 1),
    music: clamp(options.volumes?.music ?? DEFAULT_BUS_VOLUMES.music, 0, 1),
    ambience: clamp(options.volumes?.ambience ?? DEFAULT_BUS_VOLUMES.ambience, 0, 1),
    sfx: clamp(options.volumes?.sfx ?? DEFAULT_BUS_VOLUMES.sfx, 0, 1),
    ui: clamp(options.volumes?.ui ?? DEFAULT_BUS_VOLUMES.ui, 0, 1),
  };

  let ctx = null;
  let buses = null;
  let masterMuteGain = null;
  let visibilityGain = null;
  let limiter = null;
  let masterCeilingTrim = null;

  let muted = Boolean(options.initialMuted);
  let hidden = typeof document !== 'undefined' ? Boolean(document.hidden) : false;
  let unlocked = false;
  let disposed = false;
  let duckToken = 0;
  let visibilityTimer = null;

  const muteListeners = new Set();
  const unlockListeners = new Set();
  const noiseCache = new Map();
  const irCache = new Map();

  function buildGraph(audioCtx) {
    const master = audioCtx.createGain();
    const music = audioCtx.createGain();
    const musicDuck = audioCtx.createGain();
    const ambience = audioCtx.createGain();
    const sfx = audioCtx.createGain();
    const ui = audioCtx.createGain();

    masterMuteGain = audioCtx.createGain();
    visibilityGain = audioCtx.createGain();
    masterCeilingTrim = audioCtx.createGain();
    limiter = audioCtx.createDynamicsCompressor();

    const now = audioCtx.currentTime;
    master.gain.setValueAtTime(sliderToGain(volumes.master), now);
    music.gain.setValueAtTime(sliderToGain(volumes.music), now);
    musicDuck.gain.setValueAtTime(1.0, now);
    ambience.gain.setValueAtTime(sliderToGain(volumes.ambience), now);
    sfx.gain.setValueAtTime(sliderToGain(volumes.sfx), now);
    ui.gain.setValueAtTime(sliderToGain(volumes.ui), now);

    masterMuteGain.gain.setValueAtTime(muted ? 0 : 1, now);
    visibilityGain.gain.setValueAtTime(hidden ? 0 : 1, now);
    masterCeilingTrim.gain.setValueAtTime(dbToGain(options.masterCeilingDb ?? MASTER_CEILING_DB), now);

    // Protective soft-knee limiter (safety net <= -1 dBTP, not a loudness crusher)
    if (limiter.threshold) limiter.threshold.setValueAtTime(options.limiterThresholdDb ?? -3.5, now);
    if (limiter.knee) limiter.knee.setValueAtTime(options.limiterKneeDb ?? 10, now);
    if (limiter.ratio) limiter.ratio.setValueAtTime(options.limiterRatio ?? 12, now);
    if (limiter.attack) limiter.attack.setValueAtTime(0.002, now);
    if (limiter.release) limiter.release.setValueAtTime(0.12, now);

    // Strict bus topology: Master <- MusicDuck <- Music; Master <- Ambience/SFX/UI
    music.connect(musicDuck);
    musicDuck.connect(master);
    ambience.connect(master);
    sfx.connect(master);
    ui.connect(master);

    master.connect(masterMuteGain);
    masterMuteGain.connect(visibilityGain);
    visibilityGain.connect(limiter);
    limiter.connect(masterCeilingTrim);
    masterCeilingTrim.connect(audioCtx.destination);

    buses = {
      master,
      music,
      musicDuck,
      ambience,
      sfx,
      ui,
    };
  }

  function ensureContext() {
    if (disposed) return null;
    if (ctx) return ctx;
    if (!AudioContextClass) return null;
    try {
      ctx = new AudioContextClass();
      buildGraph(ctx);
      if (ctx.state === 'running') {
        markUnlocked();
      }
      return ctx;
    } catch {
      ctx = null;
      buses = null;
      return null;
    }
  }

  function markUnlocked() {
    if (unlocked) return;
    unlocked = true;
    removeGestureListeners();
    for (const cb of unlockListeners) {
      try {
        cb(api);
      } catch {
        // Isolate listener failures
      }
    }
  }

  async function unlock() {
    if (disposed) return false;
    const audioCtx = ensureContext();
    if (!audioCtx) return false;
    try {
      if (audioCtx.state === 'suspended' && !hidden) {
        await audioCtx.resume();
      }
      if (audioCtx.state === 'running') {
        markUnlocked();
        return true;
      }
      return unlocked;
    } catch {
      return false;
    }
  }

  function setBusVolume(busName, slider01, rampSec = 0.025) {
    if (!(busName in volumes)) {
      throw new Error(`Invalid controllable bus "${busName}". Use one of: master, music, ambience, sfx, ui.`);
    }
    const clamped = clamp(Number(slider01), 0, 1);
    volumes[busName] = clamped;
    if (ctx && buses && buses[busName]) {
      rampParam(buses[busName].gain, sliderToGain(clamped), rampSec, {
        mode: 'target',
        now: ctx.currentTime,
      });
    }
    return clamped;
  }

  function getBusVolume(busName) {
    return busName in volumes ? volumes[busName] : 0;
  }

  function setMuted(nextMuted, rampSec = 0.02) {
    const flag = Boolean(nextMuted);
    if (flag === muted && !ctx) return muted;
    const changed = flag !== muted;
    muted = flag;

    if (ctx && masterMuteGain) {
      rampParam(masterMuteGain.gain, muted ? 0 : 1, rampSec, {
        mode: 'linear',
        now: ctx.currentTime,
      });
    }

    if (changed) {
      for (const cb of muteListeners) {
        try {
          cb(muted);
        } catch {
          // Isolate listener failures
        }
      }
    }
    return muted;
  }

  function toggleMuted() {
    return setMuted(!muted);
  }

  function isMuted() {
    return muted;
  }

  /**
   * Duck music ONLY via dedicated musicDuck bus — never alters user's music slider.
   * Uses monotonic token so overlapping ducks extend smoothly without pumping.
   */
  function duckMusic({ depthDb = -6.5, attackSec = 0.025, holdSec = 0.08, releaseSec = 0.4 } = {}) {
    if (!ctx || !buses) return 0;
    const token = ++duckToken;
    const now = ctx.currentTime;
    const targetGain = clamp(dbToGain(depthDb), 0.05, 1.0);
    const param = buses.musicDuck.gain;

    rampParam(param, targetGain, attackSec, { mode: 'linear', now });
    const releaseStart = now + Math.max(0.005, attackSec) + Math.max(0, holdSec);
    if (typeof param.setValueAtTime === 'function') {
      param.setValueAtTime(targetGain, releaseStart);
    }
    if (typeof param.setTargetAtTime === 'function') {
      // Smooth 300-500ms release to prevent audible pumping
      const tc = Math.max(0.08, releaseSec / 3);
      param.setTargetAtTime(1.0, releaseStart, tc);
    }
    return token;
  }

  /**
   * Handle document visibility changes with smooth click-free fade & suspend/resume.
   */
  function handleVisibilityChange(isHidden) {
    hidden = Boolean(isHidden);
    if (!ctx || !visibilityGain || disposed) return;

    if (visibilityTimer !== null) {
      clearTimeout(visibilityTimer);
      visibilityTimer = null;
    }

    const now = ctx.currentTime;
    if (hidden) {
      const fadeOutSec = 0.065;
      rampParam(visibilityGain.gain, 0, fadeOutSec, { mode: 'linear', now });
      if (typeof ctx.suspend === 'function' && ctx.state === 'running') {
        visibilityTimer = setTimeout(() => {
          visibilityTimer = null;
          if (hidden && ctx && ctx.state === 'running') {
            ctx.suspend().catch(() => {});
          }
        }, Math.ceil(fadeOutSec * 1000) + 15);
      }
    } else {
      const restore = () => {
        if (!hidden && ctx && visibilityGain && !disposed) {
          rampParam(visibilityGain.gain, 1, 0.14, { mode: 'linear', now: ctx.currentTime });
        }
      };
      if (unlocked && typeof ctx.resume === 'function' && ctx.state === 'suspended') {
        ctx.resume().then(restore).catch(() => {});
      } else {
        restore();
      }
    }
  }

  function getBus(busName) {
    if (!buses) ensureContext();
    return buses ? buses[busName] || null : null;
  }

  /**
   * Enforced bus connection helper for soundscapes:
   * forbids bypassing the named source buses (music, ambience, sfx, ui).
   */
  function connectToBus(audioNode, busName) {
    if (!SOURCE_BUS_NAMES.includes(busName)) {
      throw new Error(
        `Sound sources must connect to a named source bus (${SOURCE_BUS_NAMES.join(', ')}), got "${busName}".`,
      );
    }
    const target = getBus(busName);
    if (!target) return null;
    audioNode.connect(target);
    return target;
  }

  function getNoiseBuffer(type = 'pink', bufferOptions = {}) {
    const audioCtx = ensureContext();
    if (!audioCtx) return null;
    const durationSec = bufferOptions.durationSec ?? 3.5;
    const seed = bufferOptions.seed ?? 1337;
    const stereo = bufferOptions.stereo !== false;
    const key = `${type}:${durationSec}:${seed}:${stereo ? 2 : 1}`;
    if (!noiseCache.has(key)) {
      noiseCache.set(
        key,
        createSeamlessNoiseBuffer(audioCtx, {
          type,
          durationSec,
          seed,
          stereo,
          peakLinear: bufferOptions.peakLinear,
        }),
      );
    }
    return noiseCache.get(key);
  }

  function getReverbImpulse(key = 'default', irOptions = {}) {
    const audioCtx = ensureContext();
    if (!audioCtx) return null;
    if (!irCache.has(key)) {
      irCache.set(key, createImpulseResponse(audioCtx, irOptions));
    }
    return irCache.get(key);
  }

  function onMuteChange(cb) {
    if (typeof cb !== 'function') return () => {};
    muteListeners.add(cb);
    return () => muteListeners.delete(cb);
  }

  function onUnlock(cb) {
    if (typeof cb !== 'function') return () => {};
    unlockListeners.add(cb);
    if (unlocked) {
      try {
        cb(api);
      } catch {
        // Isolate listener failures
      }
    }
    return () => unlockListeners.delete(cb);
  }

  // Gesture auto-unlock & visibilitychange bindings (browser only)
  const gestureEvents = ['pointerdown', 'keydown', 'touchstart', 'click'];
  let gestureBound = false;
  let visibilityBound = false;

  const onFirstGesture = () => {
    unlock();
  };

  const onDocumentVisibility = () => {
    if (typeof document !== 'undefined') {
      handleVisibilityChange(document.hidden);
    }
  };

  function bindGestureListeners() {
    if (gestureBound || options.autoUnlock === false || typeof window === 'undefined') return;
    gestureBound = true;
    for (const evt of gestureEvents) {
      window.addEventListener(evt, onFirstGesture, { capture: true, passive: true });
    }
  }

  function removeGestureListeners() {
    if (!gestureBound || typeof window === 'undefined') return;
    gestureBound = false;
    for (const evt of gestureEvents) {
      window.removeEventListener(evt, onFirstGesture, { capture: true });
    }
  }

  function bindVisibilityListener() {
    if (visibilityBound || options.autoVisibilityFade === false || typeof document === 'undefined') return;
    visibilityBound = true;
    document.addEventListener('visibilitychange', onDocumentVisibility);
  }

  function removeVisibilityListener() {
    if (!visibilityBound || typeof document === 'undefined') return;
    visibilityBound = false;
    document.removeEventListener('visibilitychange', onDocumentVisibility);
  }

  bindGestureListeners();
  bindVisibilityListener();

  function dispose() {
    if (disposed) return;
    disposed = true;
    removeGestureListeners();
    removeVisibilityListener();
    if (visibilityTimer !== null) {
      clearTimeout(visibilityTimer);
      visibilityTimer = null;
    }
    noiseCache.clear();
    irCache.clear();
    muteListeners.clear();
    unlockListeners.clear();
    if (ctx) {
      try {
        if (masterMuteGain) {
          rampParam(masterMuteGain.gain, 0, 0.015, { mode: 'linear', now: ctx.currentTime });
        }
        if (typeof ctx.close === 'function' && ctx.state !== 'closed') {
          ctx.close().catch(() => {});
        }
      } catch {
        // Ignore close errors
      }
    }
    ctx = null;
    buses = null;
  }

  const api = {
    ensureContext,
    unlock,
    getContext: () => ctx,
    isReady: () => Boolean(ctx && ctx.state === 'running'),
    isUnlocked: () => unlocked,
    getBus,
    connectToBus,
    setBusVolume,
    getBusVolume,
    setMuted,
    toggleMuted,
    isMuted,
    onMuteChange,
    onUnlock,
    duckMusic,
    handleVisibilityChange,
    rampParam,
    getNoiseBuffer,
    getReverbImpulse,
    createFoleyTrigger: (cfg) => createFoleyTrigger(api, cfg),
    getDiagnostics() {
      return {
        ready: Boolean(ctx && ctx.state === 'running'),
        unlocked,
        state: ctx ? ctx.state : 'uninitialized',
        muted,
        hidden,
        volumes: { ...volumes },
        busNames: [...BUS_NAMES],
        limiterReductionDb: limiter && typeof limiter.reduction === 'number' ? limiter.reduction : 0,
      };
    },
    dispose,
  };

  return api;
}
