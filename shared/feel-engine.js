/**
 * X28 Mastercraft — Shared Game-Feel & Accessibility Engine
 * Zero-dependency ES module implementing:
 *  - Trauma-squared summed-sine camera shake decaying strictly in real wall-clock time
 *  - ID-guarded overlapping hit-stop controller (prevents stale timers unfreezing active hit-stops)
 *  - Area-preserving squash-and-stretch spring (scaleX * scaleY === 1.0) strictly returning to (1, 1)
 *  - Input buffer (100-150 ms) & coyote-time (80-120 ms) helpers
 *  - prefers-reduced-motion live watcher + URL ?reducedMotion=1 hook + manual preview toggle
 *  - WCAG 2.3.1 flash-rate guard (<= 3 Hz)
 *  - Whisper-quiet, clutter-free, keyboard/ARIA-accessible corner control pill helper
 */

export const FEEDBACK_TIERS = Object.freeze({
  small: Object.freeze({ trauma: 0.14, hitStopMs: 0, flash: 0 }),
  medium: Object.freeze({ trauma: 0.38, hitStopMs: 48, flash: 0.42 }),
  large: Object.freeze({ trauma: 0.78, hitStopMs: 115, flash: 0.85 }),
});

function clamp(v, min, max) {
  if (!Number.isFinite(v)) return min;
  return v < min ? min : v > max ? max : v;
}

/**
 * Trauma-squared summed-sine camera shake decaying in real wall-clock time.
 * Uses irrational frequency ratios for organic, jitter-free motion and strictly returns to (0, 0, 0).
 */
export function createCameraShake(options = {}) {
  const decayPerSec = Math.max(0.1, options.decayPerSec ?? 1.65);
  const maxOffsetX = Math.max(0, options.maxOffsetX ?? 12);
  const maxOffsetY = Math.max(0, options.maxOffsetY ?? 10);
  const maxRollRad = Math.max(0, options.maxRollRad ?? 0.022);
  let userStrength = clamp(options.userStrength ?? 1.0, 0, 2);

  let trauma = 0;
  let elapsed = 0;
  const cachedOut = { x: 0, y: 0, roll: 0, intensity: 0, trauma: 0 };

  function addTrauma(amount) {
    if (!Number.isFinite(amount) || amount <= 0) return trauma;
    trauma = clamp(trauma + amount, 0, 1);
    return trauma;
  }

  function setTrauma(value) {
    trauma = clamp(Number(value) || 0, 0, 1);
    return trauma;
  }

  function sampleShake(realDt = 0, out = cachedOut, opts = {}) {
    const dt = clamp(Number(realDt) || 0, 0, 0.1);
    const reducedMotion = Boolean(opts.reducedMotion);

    elapsed += dt;
    if (trauma > 0 && dt > 0) {
      trauma = Math.max(0, trauma - decayPerSec * dt);
      if (trauma < 1e-6) trauma = 0;
    }

    if (trauma === 0 || reducedMotion || userStrength <= 0) {
      out.x = 0;
      out.y = 0;
      out.roll = 0;
      out.intensity = 0;
      out.trauma = trauma;
      return out;
    }

    const shake = trauma * trauma * userStrength;
    const t = elapsed;
    // Irrational frequency ratios (sum of weights === 1.0 -> strictly bounded)
    const sx = 0.62 * Math.sin(t * 23.131 + 0.7) + 0.38 * Math.sin(t * 37.419 + 2.1);
    const sy = 0.58 * Math.sin(t * 19.713 + 1.4) + 0.42 * Math.sin(t * 31.847 + 4.3);
    const sr = 0.65 * Math.sin(t * 17.291 + 0.3) + 0.35 * Math.sin(t * 29.173 + 3.6);

    out.x = sx * maxOffsetX * shake;
    out.y = sy * maxOffsetY * shake;
    out.roll = sr * maxRollRad * shake;
    out.intensity = shake;
    out.trauma = trauma;
    return out;
  }

  function reset() {
    trauma = 0;
    cachedOut.x = 0;
    cachedOut.y = 0;
    cachedOut.roll = 0;
    cachedOut.intensity = 0;
    cachedOut.trauma = 0;
  }

  return {
    addTrauma,
    setTrauma,
    getTrauma: () => trauma,
    setStrength: (s) => {
      userStrength = clamp(Number(s), 0, 2);
    },
    sampleShake,
    reset,
  };
}

/**
 * ID-guarded overlapping hit-stop controller.
 * Each trigger acquires a unique guard token; only a release matching the active token
 * (or the active timer expiring after all overlaps) restores timeScale to 1.0.
 */
export function createHitStopController(options = {}) {
  const maxHitStopMs = clamp(options.maxHitStopMs ?? 150, 10, 150);
  const stopScale = clamp(options.stopScale ?? 0.0, 0, 0.25);
  const useTimers = Boolean(options.useTimers);

  let activeSeq = 0;
  let activeId = null;
  let remainingMs = 0;
  let timeScale = 1.0;
  const pendingTimers = new Set();

  function clearPendingTimers() {
    for (const h of pendingTimers) clearTimeout(h);
    pendingTimers.clear();
  }

  function release(seqOrId) {
    if (timeScale === 1.0 && remainingMs === 0) return true;
    const matchesSeq = typeof seqOrId === 'number' && seqOrId === activeSeq;
    const matchesId = seqOrId !== undefined && seqOrId === activeId;
    if (!matchesSeq && !matchesId) {
      // Stale release from an earlier overlapped hit-stop — ignore!
      return false;
    }
    clearPendingTimers();
    remainingMs = 0;
    timeScale = 1.0;
    activeId = null;
    return true;
  }

  function triggerHitStop(ms, id, opts = {}) {
    if (opts.reducedMotion && !opts.allowInReducedMotion) {
      return { active: false, token: activeSeq, id: activeId, durationMs: 0, timeScale };
    }
    const clampedMs = clamp(Number(ms) || 0, 0, maxHitStopMs);
    if (clampedMs <= 0) {
      return { active: timeScale < 1, token: activeSeq, id: activeId, durationMs: 0, timeScale };
    }

    const mySeq = ++activeSeq;
    activeId = id !== undefined ? id : mySeq;
    remainingMs = clampedMs;
    timeScale = opts.timeScale !== undefined ? clamp(opts.timeScale, 0, 0.5) : stopScale;

    if (useTimers && typeof setTimeout === 'function') {
      // Older timers stay armed to prove ID guard works, and are cleaned on final release/reset
      const handle = setTimeout(() => {
        pendingTimers.delete(handle);
        release(mySeq);
      }, clampedMs);
      pendingTimers.add(handle);
    }

    return {
      active: true,
      token: mySeq,
      id: activeId,
      durationMs: clampedMs,
      timeScale,
    };
  }

  function step(realDt) {
    const dtMs = clamp(Number(realDt) || 0, 0, 0.1) * 1000;
    if (remainingMs > 0) {
      remainingMs = Math.max(0, remainingMs - dtMs);
      if (remainingMs <= 0) {
        release(activeSeq);
      }
    }
    return timeScale;
  }

  function reset() {
    clearPendingTimers();
    activeSeq++;
    activeId = null;
    remainingMs = 0;
    timeScale = 1.0;
  }

  return {
    triggerHitStop,
    release,
    step,
    getTimeScale: () => timeScale,
    isActive: () => remainingMs > 0 && timeScale < 1.0,
    getState: () => ({
      active: remainingMs > 0 && timeScale < 1.0,
      token: activeSeq,
      id: activeId,
      remainingMs,
      timeScale,
    }),
    reset,
  };
}

/**
 * Area-preserving squash-and-stretch spring.
 * Models log-stretch u where scaleX = exp(u), scaleY = exp(-u) => scaleX * scaleY === 1.0 exactly!
 * Re-triggering cancels prior impulse cleanly and settles strictly to exact (1, 1).
 */
export function createSquashSpring(options = {}) {
  const stiffness = Math.max(40, options.stiffness ?? 360);
  const damping = Math.max(4, options.damping ?? 17.5);
  const minScale = clamp(options.minScale ?? 0.62, 0.4, 0.95);
  const maxScale = clamp(options.maxScale ?? 1.55, 1.05, 2.2);

  let u = 0; // log(scaleX)
  let v = 0; // du/dt
  let settled = true;
  const cached = { scaleX: 1, scaleY: 1, settled: true };

  function trigger(targetScaleX = 1.24, opts = {}) {
    const reducedMotion = Boolean(opts.reducedMotion);
    const clampedX = clamp(Number(targetScaleX) || 1, minScale, maxScale);
    let targetU = Math.log(clampedX);
    if (reducedMotion) {
      targetU *= 0.22;
    }
    // Cancel previous tween impulse cleanly so overlapping triggers never drift
    u = targetU;
    v = reducedMotion ? 0 : clamp(Number(opts.kickVelocity) || 0, -10, 10);
    settled = Math.abs(u) < 1e-4 && Math.abs(v) < 1e-3;
    if (settled) {
      u = 0;
      v = 0;
    }
    cached.scaleX = settled ? 1 : Math.exp(u);
    cached.scaleY = settled ? 1 : Math.exp(-u);
    cached.settled = settled;
    return cached;
  }

  function step(dtSec = 0, out = cached, opts = {}) {
    const totalDt = clamp(Number(dtSec) || 0, 0, 0.1);
    if (settled || totalDt === 0) {
      out.scaleX = settled ? 1 : Math.exp(u);
      out.scaleY = settled ? 1 : Math.exp(-u);
      out.settled = settled;
      return out;
    }

    // Substep <= 1/120 s for identical curve across 60 Hz / 144 Hz / 165 Hz displays
    const subSteps = Math.max(1, Math.ceil(totalDt / (1 / 120)));
    const h = totalDt / subSteps;
    const effDamping = opts.reducedMotion ? Math.max(damping, 2 * Math.sqrt(stiffness)) : damping;

    for (let i = 0; i < subSteps; i++) {
      const acc = -stiffness * u - effDamping * v;
      v += acc * h;
      u += v * h;
    }

    if (Math.abs(u) < 0.0012 && Math.abs(v) < 0.006) {
      u = 0;
      v = 0;
      settled = true;
      out.scaleX = 1;
      out.scaleY = 1;
      out.settled = true;
      return out;
    }

    out.scaleX = Math.exp(u);
    out.scaleY = Math.exp(-u);
    out.settled = false;
    return out;
  }

  function reset() {
    u = 0;
    v = 0;
    settled = true;
    cached.scaleX = 1;
    cached.scaleY = 1;
    cached.settled = true;
  }

  return {
    trigger,
    step,
    getScale: (out = cached) => {
      out.scaleX = settled ? 1 : Math.exp(u);
      out.scaleY = settled ? 1 : Math.exp(-u);
      out.settled = settled;
      return out;
    },
    isSettled: () => settled,
    reset,
  };
}

/**
 * Input buffer (default 130 ms) for forgiving, crisp controls.
 * Supports both deterministic step(dtSec) and explicit timestamp modes.
 */
export function createInputBuffer(options = {}) {
  const defaultWindowMs = clamp(options.windowMs ?? 130, 30, 400);
  const entries = new Map(); // action -> { remainingMs, expiresAtMs, payload }

  function press(action = 'default', opts = {}) {
    const windowMs = clamp(opts.windowMs ?? defaultWindowMs, 10, 1000);
    const hasNow = Number.isFinite(opts.nowMs);
    entries.set(action, {
      remainingMs: windowMs,
      expiresAtMs: hasNow ? opts.nowMs + windowMs : null,
      payload: opts.payload ?? null,
    });
  }

  function step(dtSec) {
    const dtMs = clamp(Number(dtSec) || 0, 0, 0.25) * 1000;
    for (const [action, entry] of entries) {
      if (entry.expiresAtMs !== null) continue;
      entry.remainingMs -= dtMs;
      if (entry.remainingMs <= 0) {
        entries.delete(action);
      }
    }
  }

  function isEntryValid(entry, nowMs) {
    if (!entry) return false;
    if (entry.expiresAtMs !== null && Number.isFinite(nowMs)) {
      return nowMs <= entry.expiresAtMs;
    }
    return entry.remainingMs > 0;
  }

  function has(action = 'default', nowMs) {
    const entry = entries.get(action);
    if (!isEntryValid(entry, nowMs)) {
      entries.delete(action);
      return false;
    }
    return true;
  }

  function consume(action = 'default', nowMs) {
    const entry = entries.get(action);
    if (!isEntryValid(entry, nowMs)) {
      entries.delete(action);
      return false;
    }
    entries.delete(action);
    return true;
  }

  function consumePayload(action = 'default', nowMs) {
    const entry = entries.get(action);
    if (!isEntryValid(entry, nowMs)) {
      entries.delete(action);
      return null;
    }
    entries.delete(action);
    return { consumed: true, payload: entry.payload };
  }

  function clear(action) {
    if (action === undefined) entries.clear();
    else entries.delete(action);
  }

  return { press, step, has, consume, consumePayload, clear };
}

/**
 * Coyote-time grace window helper (default 100 ms).
 */
export function createCoyoteTimer(options = {}) {
  const graceMs = clamp(options.graceMs ?? 100, 20, 300);
  let remainingMs = 0;

  function update(grounded, dtSec = 0) {
    if (grounded) {
      remainingMs = graceMs;
    } else {
      const dtMs = clamp(Number(dtSec) || 0, 0, 0.25) * 1000;
      remainingMs = Math.max(0, remainingMs - dtMs);
    }
    return remainingMs > 0;
  }

  function canAct() {
    return remainingMs > 0;
  }

  function consume() {
    if (remainingMs <= 0) return false;
    remainingMs = 0;
    return true;
  }

  function reset() {
    remainingMs = 0;
  }

  return {
    update,
    canAct,
    consume,
    getRemainingMs: () => remainingMs,
    reset,
  };
}

/**
 * WCAG 2.3.1 Flash-Rate Guard: enforces strictly <= 3 flashes per rolling 1000 ms window,
 * and disables strong flashes entirely when reduced-motion is enabled.
 */
export function createFlashGuard(options = {}) {
  const maxPerSecond = clamp(Math.floor(options.maxPerSecond ?? 3), 1, 3);
  const windowMs = clamp(options.windowMs ?? 1000, 500, 2000);
  const stamps = [];

  function prune(nowMs) {
    const cutoff = nowMs - windowMs;
    let write = 0;
    for (let i = 0; i < stamps.length; i++) {
      if (stamps[i] > cutoff) {
        stamps[write++] = stamps[i];
      }
    }
    stamps.length = write;
  }

  function requestFlash(intensity = 1, opts = {}) {
    const nowMs = Number.isFinite(opts.nowMs)
      ? opts.nowMs
      : typeof performance !== 'undefined'
        ? performance.now()
        : Date.now();
    prune(nowMs);

    if (opts.reducedMotion) {
      return {
        allowed: false,
        intensity: 0,
        reason: 'reduced-motion',
        countInWindow: stamps.length,
      };
    }

    if (stamps.length >= maxPerSecond) {
      return {
        allowed: false,
        intensity: 0,
        reason: 'wcag-rate-limit',
        countInWindow: stamps.length,
      };
    }

    stamps.push(nowMs);
    return {
      allowed: true,
      intensity: clamp(Number(intensity) || 0, 0, 1),
      reason: 'ok',
      countInWindow: stamps.length,
    };
  }

  function getFlashCount(nowMs) {
    const t = Number.isFinite(nowMs)
      ? nowMs
      : typeof performance !== 'undefined'
        ? performance.now()
        : Date.now();
    prune(t);
    return stamps.length;
  }

  function reset() {
    stamps.length = 0;
  }

  return {
    requestFlash,
    getFlashCount,
    maxPerSecond,
    reset,
  };
}

function readUrlReducedMotionParam() {
  if (typeof window === 'undefined' || !window.location || !window.location.search) return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const val = params.get('reducedMotion') ?? params.get('reduced-motion');
    if (val === '1' || val === 'true') return true;
    if (val === '0' || val === 'false') return false;
  } catch {
    // Ignore malformed search
  }
  return null;
}

/**
 * Create a unified Feel & Accessibility Engine coordinating:
 *  - Camera shake (real-time trauma^2)
 *  - ID-guarded overlapping hit-stop
 *  - Reduced-motion live watcher + override
 *  - WCAG 2.3.1 flash guard
 *  - Tiered feedback(tier, ctx) dispatcher
 *  - Factory helpers for per-entity squash springs, input buffers, coyote timers
 */
export function createFeelEngine(options = {}) {
  const shake = createCameraShake(options.shake);
  const hitStop = createHitStopController({
    ...options.hitStop,
    useTimers: options.hitStop?.useTimers ?? false,
  });
  const flashGuard = createFlashGuard(options.flash);

  let osReducedMotion = false;
  let manualOverride =
    options.initialReducedMotion !== undefined
      ? Boolean(options.initialReducedMotion)
      : readUrlReducedMotionParam();
  let mediaQuery = null;
  let clockMs = 0;

  const reducedMotionListeners = new Set();

  function isReducedMotion() {
    return manualOverride !== null ? manualOverride : osReducedMotion;
  }

  function notifyReducedMotion() {
    const active = isReducedMotion();
    if (active) {
      shake.reset();
    }
    for (const cb of reducedMotionListeners) {
      try {
        cb(active);
      } catch {
        // Isolate listener failures
      }
    }
  }

  const onMediaChange = (e) => {
    const prev = isReducedMotion();
    osReducedMotion = Boolean(e && e.matches);
    if (isReducedMotion() !== prev) notifyReducedMotion();
  };

  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    try {
      mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      osReducedMotion = Boolean(mediaQuery.matches);
      if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', onMediaChange);
      } else if (typeof mediaQuery.addListener === 'function') {
        mediaQuery.addListener(onMediaChange);
      }
    } catch {
      mediaQuery = null;
    }
  }

  function setReducedMotionOverride(value) {
    const prev = isReducedMotion();
    manualOverride = value === null || value === undefined ? null : Boolean(value);
    if (isReducedMotion() !== prev) notifyReducedMotion();
    return isReducedMotion();
  }

  function toggleReducedMotion() {
    return setReducedMotionOverride(!isReducedMotion());
  }

  function onReducedMotionChange(cb) {
    if (typeof cb !== 'function') return () => {};
    reducedMotionListeners.add(cb);
    return () => reducedMotionListeners.delete(cb);
  }

  const frameOut = {
    realDt: 0,
    simDt: 0,
    timeScale: 1,
    shake: { x: 0, y: 0, roll: 0, intensity: 0, trauma: 0 },
    reducedMotion: false,
  };

  function update(realDt) {
    const dt = clamp(Number(realDt) || 0, 0, 0.1);
    clockMs += dt * 1000;
    const rm = isReducedMotion();
    const timeScale = hitStop.step(dt);
    shake.sampleShake(dt, frameOut.shake, { reducedMotion: rm });
    frameOut.realDt = dt;
    frameOut.simDt = dt * timeScale;
    frameOut.timeScale = timeScale;
    frameOut.reducedMotion = rm;
    return frameOut;
  }

  function sampleShake(realDt, out) {
    return shake.sampleShake(realDt, out, { reducedMotion: isReducedMotion() });
  }

  function triggerHitStop(ms, id, opts = {}) {
    return hitStop.triggerHitStop(ms, id, {
      ...opts,
      reducedMotion: isReducedMotion(),
    });
  }

  function requestFlash(intensity = 1, opts = {}) {
    return flashGuard.requestFlash(intensity, {
      nowMs: opts.nowMs ?? clockMs,
      reducedMotion: isReducedMotion(),
    });
  }

  function feedback(tier = 'small', context = {}) {
    const spec = FEEDBACK_TIERS[tier] || FEEDBACK_TIERS.small;
    const rm = isReducedMotion();
    const traumaAmount = context.trauma ?? spec.trauma;
    const hitStopMs = context.hitStopMs ?? spec.hitStopMs;
    const flashIntensity = context.flash ?? spec.flash;

    const traumaAfter = rm ? 0 : shake.addTrauma(traumaAmount);
    const hitStopRes =
      hitStopMs > 0
        ? triggerHitStop(hitStopMs, context.id, { allowInReducedMotion: context.allowInReducedMotion })
        : { active: false, token: null, id: null, durationMs: 0, timeScale: hitStop.getTimeScale() };
    const flashRes =
      flashIntensity > 0
        ? requestFlash(flashIntensity, { nowMs: context.nowMs })
        : { allowed: false, intensity: 0, reason: 'none', countInWindow: flashGuard.getFlashCount(context.nowMs ?? clockMs) };

    const result = {
      tier,
      traumaAdded: rm ? 0 : traumaAmount,
      trauma: traumaAfter,
      hitStop: hitStopRes,
      flash: flashRes,
      reducedMotion: rm,
    };

    if (typeof options.onFeedback === 'function') {
      options.onFeedback(result, context);
    }
    return result;
  }

  function dispose() {
    if (mediaQuery) {
      try {
        if (typeof mediaQuery.removeEventListener === 'function') {
          mediaQuery.removeEventListener('change', onMediaChange);
        } else if (typeof mediaQuery.removeListener === 'function') {
          mediaQuery.removeListener(onMediaChange);
        }
      } catch {
        // Ignore
      }
      mediaQuery = null;
    }
    reducedMotionListeners.clear();
    shake.reset();
    hitStop.reset();
    flashGuard.reset();
  }

  return {
    addTrauma: (amount) => (isReducedMotion() ? 0 : shake.addTrauma(amount)),
    setTrauma: shake.setTrauma,
    getTrauma: shake.getTrauma,
    setShakeStrength: shake.setStrength,
    sampleShake,
    triggerHitStop,
    releaseHitStop: hitStop.release,
    getTimeScale: hitStop.getTimeScale,
    isHitStopActive: hitStop.isActive,
    requestFlash,
    getFlashCount: (nowMs) => flashGuard.getFlashCount(nowMs ?? clockMs),
    isReducedMotion,
    setReducedMotionOverride,
    toggleReducedMotion,
    onReducedMotionChange,
    feedback,
    update,
    createSquashSpring,
    createInputBuffer,
    createCoyoteTimer,
    getDiagnostics() {
      return {
        trauma: shake.getTrauma(),
        timeScale: hitStop.getTimeScale(),
        hitStop: hitStop.getState(),
        reducedMotion: isReducedMotion(),
        flashesLastSec: flashGuard.getFlashCount(clockMs),
      };
    },
    reset() {
      shake.reset();
      hitStop.reset();
      flashGuard.reset();
    },
    dispose,
  };
}

// ---------------------------------------------------------------------------
// Whisper-quiet corner control pill (icon-only, >= 44x44px hit targets, ARIA)
// ---------------------------------------------------------------------------

const CONTROL_STYLE_ID = 'x28-whisper-corner-controls-style';

const CONTROL_CSS = `
.x28-corner-pill {
  position: fixed;
  z-index: 40;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(16, 20, 26, 0.34);
  color: rgba(246, 243, 236, 0.92);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.14);
  opacity: 0.68;
  transition: opacity 180ms ease, background-color 180ms ease;
  pointer-events: auto;
  user-select: none;
  -webkit-user-select: none;
  touch-action: manipulation;
}
.x28-corner-pill:hover,
.x28-corner-pill:focus-within {
  opacity: 1;
  background: rgba(16, 20, 26, 0.56);
}
.x28-corner-pill[data-theme="light"] {
  border-color: rgba(45, 42, 36, 0.16);
  background: rgba(248, 244, 236, 0.56);
  color: rgba(42, 39, 34, 0.88);
  box-shadow: 0 4px 14px rgba(40, 32, 20, 0.08);
}
.x28-corner-pill[data-theme="light"]:hover,
.x28-corner-pill[data-theme="light"]:focus-within {
  background: rgba(250, 247, 240, 0.82);
}
.x28-corner-pill[data-pos="top-right"] {
  top: max(12px, env(safe-area-inset-top, 0px));
  right: max(12px, env(safe-area-inset-right, 0px));
}
.x28-corner-pill[data-pos="top-left"] {
  top: max(12px, env(safe-area-inset-top, 0px));
  left: max(12px, env(safe-area-inset-left, 0px));
}
.x28-corner-pill[data-pos="bottom-right"] {
  bottom: max(12px, env(safe-area-inset-bottom, 0px));
  right: max(12px, env(safe-area-inset-right, 0px));
}
.x28-corner-pill[data-pos="bottom-left"] {
  bottom: max(12px, env(safe-area-inset-bottom, 0px));
  left: max(12px, env(safe-area-inset-left, 0px));
}
.x28-corner-btn {
  appearance: none;
  -webkit-appearance: none;
  border: 0;
  margin: 0;
  padding: 0;
  min-width: 44px;
  min-height: 44px;
  width: 44px;
  height: 44px;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 140ms ease, transform 120ms ease;
}
.x28-corner-btn:hover {
  background: rgba(255, 255, 255, 0.12);
}
.x28-corner-pill[data-theme="light"] .x28-corner-btn:hover {
  background: rgba(42, 39, 34, 0.08);
}
.x28-corner-btn[aria-pressed="true"] {
  background: rgba(255, 226, 168, 0.22);
}
.x28-corner-pill[data-theme="light"] .x28-corner-btn[aria-pressed="true"] {
  background: rgba(138, 102, 54, 0.16);
}
.x28-corner-btn:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}
.x28-corner-btn svg {
  width: 18px;
  height: 18px;
  stroke: currentColor;
  fill: none;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
  pointer-events: none;
}
@media (prefers-reduced-motion: reduce) {
  .x28-corner-pill,
  .x28-corner-btn {
    transition: none;
  }
}
`;

const ICONS = Object.freeze({
  soundOn:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>',
  soundOff:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>',
  motionFull:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M4.5 12a7.5 7.5 0 0 1 2.2-5.3"/><path d="M19.5 12a7.5 7.5 0 0 1-2.2 5.3"/></svg>',
  motionReduced:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><line x1="4" y1="12" x2="7.5" y2="12"/><line x1="16.5" y1="12" x2="20" y2="12"/></svg>',
  reset:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><polyline points="3 3 3 8 8 8"/></svg>',
});

function ensureControlStyles(doc) {
  if (!doc || !doc.head) return;
  if (typeof doc.getElementById === 'function' && doc.getElementById(CONTROL_STYLE_ID)) return;
  const style = doc.createElement('style');
  style.id = CONTROL_STYLE_ID;
  style.textContent = CONTROL_CSS;
  doc.head.appendChild(style);
}

/**
 * Create a minimal, whisper-quiet corner icon pill:
 *  - Sound mute toggle (synced with audioEngine)
 *  - Reduced-motion preview toggle (synced with feelEngine)
 *  - Optional reset button (only when onReset is provided)
 *  - Stops pointer/click propagation so corner taps never trigger canvas world interactions.
 */
export function createCornerControls(options = {}) {
  const doc = options.document || (typeof document !== 'undefined' ? document : null);
  if (!doc) return null;

  const container = options.container || doc.body;
  if (!container) return null;

  ensureControlStyles(doc);

  const audioEngine = options.audioEngine || null;
  const feelEngine = options.feelEngine || null;
  const onReset = typeof options.onReset === 'function' ? options.onReset : null;
  const position = options.position || 'top-right';
  const theme = options.theme || 'dark';
  const showSound = options.showSound !== false && Boolean(audioEngine);
  const showReducedMotion = options.showReducedMotion !== false && Boolean(feelEngine);

  const pill = doc.createElement('div');
  pill.className = 'x28-corner-pill';
  pill.setAttribute('role', 'toolbar');
  pill.setAttribute('aria-label', options.toolbarLabel || 'Scene audio and accessibility controls');
  pill.setAttribute('data-pos', position);
  pill.setAttribute('data-theme', theme);
  if (options.container && options.container !== doc.body) {
    pill.style.position = 'absolute';
  }

  // Prevent canvas / world pointer handlers from firing when touching the control pill
  const stopBubble = (e) => {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
  };
  pill.addEventListener('pointerdown', stopBubble);
  pill.addEventListener('mousedown', stopBubble);
  pill.addEventListener('touchstart', stopBubble, { passive: true });
  pill.addEventListener('click', stopBubble);

  const buttons = {};
  const cleanups = [];

  if (showSound) {
    const btn = doc.createElement('button');
    btn.type = 'button';
    btn.className = 'x28-corner-btn';
    btn.setAttribute('data-control', 'mute');

    const syncSound = () => {
      const muted = audioEngine.isMuted();
      btn.setAttribute('aria-pressed', String(muted));
      const label = muted
        ? options.labels?.unmute || 'Unmute audio'
        : options.labels?.mute || 'Mute audio';
      btn.setAttribute('aria-label', label);
      btn.title = label;
      btn.innerHTML = muted ? ICONS.soundOff : ICONS.soundOn;
    };

    const onClick = (e) => {
      stopBubble(e);
      audioEngine.unlock();
      audioEngine.toggleMuted();
      syncSound();
    };

    btn.addEventListener('click', onClick);
    cleanups.push(() => btn.removeEventListener('click', onClick));
    if (typeof audioEngine.onMuteChange === 'function') {
      cleanups.push(audioEngine.onMuteChange(syncSound));
    }
    syncSound();
    pill.appendChild(btn);
    buttons.mute = btn;
  }

  if (showReducedMotion) {
    const btn = doc.createElement('button');
    btn.type = 'button';
    btn.className = 'x28-corner-btn';
    btn.setAttribute('data-control', 'reduced-motion');

    const syncMotion = () => {
      const rm = feelEngine.isReducedMotion();
      btn.setAttribute('aria-pressed', String(rm));
      const label = rm
        ? options.labels?.motionFull || 'Disable reduced motion preview'
        : options.labels?.motionReduced || 'Enable reduced motion preview';
      btn.setAttribute('aria-label', label);
      btn.title = label;
      btn.innerHTML = rm ? ICONS.motionReduced : ICONS.motionFull;
    };

    const onClick = (e) => {
      stopBubble(e);
      feelEngine.toggleReducedMotion();
      syncMotion();
    };

    btn.addEventListener('click', onClick);
    cleanups.push(() => btn.removeEventListener('click', onClick));
    if (typeof feelEngine.onReducedMotionChange === 'function') {
      cleanups.push(feelEngine.onReducedMotionChange(syncMotion));
    }
    syncMotion();
    pill.appendChild(btn);
    buttons.reducedMotion = btn;
  }

  if (onReset) {
    const btn = doc.createElement('button');
    btn.type = 'button';
    btn.className = 'x28-corner-btn';
    btn.setAttribute('data-control', 'reset');
    const label = options.labels?.reset || 'Reset scene';
    btn.setAttribute('aria-label', label);
    btn.title = label;
    btn.innerHTML = ICONS.reset;

    const onClick = (e) => {
      stopBubble(e);
      onReset();
    };
    btn.addEventListener('click', onClick);
    cleanups.push(() => btn.removeEventListener('click', onClick));
    pill.appendChild(btn);
    buttons.reset = btn;
  }

  container.appendChild(pill);

  function sync() {
    if (buttons.mute && audioEngine) {
      const muted = audioEngine.isMuted();
      buttons.mute.setAttribute('aria-pressed', String(muted));
      buttons.mute.innerHTML = muted ? ICONS.soundOff : ICONS.soundOn;
    }
    if (buttons.reducedMotion && feelEngine) {
      const rm = feelEngine.isReducedMotion();
      buttons.reducedMotion.setAttribute('aria-pressed', String(rm));
      buttons.reducedMotion.innerHTML = rm ? ICONS.motionReduced : ICONS.motionFull;
    }
  }

  function destroy() {
    for (const fn of cleanups) {
      try {
        fn();
      } catch {
        // Ignore
      }
    }
    pill.removeEventListener('pointerdown', stopBubble);
    pill.removeEventListener('mousedown', stopBubble);
    pill.removeEventListener('touchstart', stopBubble);
    pill.removeEventListener('click', stopBubble);
    if (pill.parentNode) pill.parentNode.removeChild(pill);
  }

  return {
    element: pill,
    buttons,
    sync,
    destroy,
  };
}
