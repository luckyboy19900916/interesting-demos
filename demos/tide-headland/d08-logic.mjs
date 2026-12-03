/** Pure scene mathematics. All coordinates use the painting's top-left origin. */
export function clamp(value, min = 0, max = 1) {
  const n = Number(value);
  return Number.isNaN(n) ? min : Math.max(min, Math.min(max, n));
}
const smooth = (a, b, value) => {
  const t = clamp((value - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function parseQueryParams(search = '') {
  const q = new URLSearchParams(search);
  return {
    phase: clamp(q.get('phase') ?? 0, 0, 100),
    still: q.get('still') === '1',
    // null means follow the OS; explicit 0 is an intentional override.
    reducedMotion: q.get('reducedMotion') === '1' ? true : q.get('reducedMotion') === '0' ? false : null,
  };
}

export function computeWeatherState(phase01) {
  const p = clamp(phase01);
  const first = smooth(0, 0.5, p);
  const second = smooth(0.5, 1, p);
  const mistWeight = 1 - first;
  const duskWeight = second;
  const stage = p < 0.28 ? 0 : p < 0.76 ? 1 : 2;
  return {
    mistWeight,
    rainWeight: first - second,
    duskWeight,
    rainIntensity: p <= 0.12 || p >= 0.88 ? 0 : Math.pow(Math.sin(Math.PI * (p - 0.12) / 0.76), 1.6),
    wetness: 0.85 * first - 0.20 * second,
    beaconIntensity: p <= 0.5 ? 0.42 * smooth(0.28, 0.5, p) : 0.42 + 0.58 * second,
    stageLabel: ['海雾初开', '雨过礁岸', '灯火入暮'][stage],
    materialLabel: ['粉质短笔触 · 雾青', '湿礁反光 · 静雨', '长笔拖色 · 琥珀灯'][stage],
  };
}

export function isInsideLighthouseMask(u, v) {
  return smooth(0.195, 0.220, u) * (1 - smooth(0.315, 0.332, u))
    * smooth(0.115, 0.135, v) * (1 - smooth(0.468, 0.482, v));
}

export const COASTLINE = Object.freeze([
  [0.472, 0.37], [0.55, 0.44], [0.65, 0.56], [0.70, 0.605],
  [0.74, 0.42], [0.78, 0.14], [0.88, 0.22], [1.00, 0.37],
].map(Object.freeze));

export function computeWaterMask(u, v) {
  if (u < 0 || u > 1 || v <= 0.482 || v > 1) return 0;
  let edge = COASTLINE.at(-1)[1];
  for (let i = 1; i < COASTLINE.length; i++) {
    const [y, x] = COASTLINE[i];
    const [py, px] = COASTLINE[i - 1];
    if (v <= y) {
      edge = px + (x - px) * clamp((v - py) / (y - py));
      break;
    }
  }
  // Feather toward water only; never move the cliff or the distant sailboat.
  const boatDistance = Math.hypot((u - 0.811) / 0.021, (v - 0.479) / 0.030);
  return smooth(0.482, 0.507, v) * smooth(edge + 0.008, edge + 0.033, u)
    * smooth(1, 1.5, boatDistance);
}

export function computeResponsiveCrop(viewportW, viewportH) {
  const plateAspect = 16 / 9;
  const aspect = Math.max(1, viewportW) / Math.max(1, viewportH);
  // Strict 1:1 geometric aspect parity: never stretch or squeeze the painting.
  if (aspect >= plateAspect) {
    const uvScaleY = clamp(plateAspect / aspect, 0.2, 1);
    return { uvScaleX: 1, uvScaleY, uvOffsetX: 0, uvOffsetY: (1 - uvScaleY) * 0.45 };
  }
  const uvScaleX = clamp(aspect / plateAspect, 0.2, 1);
  // Keep the lighthouse (u=0.2836) anchored near the left third while showing headland & open sea.
  const uvOffsetX = clamp(0.283594 - 0.28 * uvScaleX, 0, 1 - uvScaleX);
  return { uvScaleX, uvScaleY: 1, uvOffsetX, uvOffsetY: 0 };
}

/** Immutable clock step; reset is a one-shot flag. Still always means exact zero. */
export function stepClock(state, realDt) {
  const dt = Number.isFinite(realDt) ? clamp(realDt, 0, 0.05) : 0;
  const t = Number.isFinite(state.t) ? state.t : 0;
  return {
    ...state,
    t: state.still || state.reset ? 0 : t + (state.paused || state.reducedMotion ? 0 : dt),
    reset: false,
  };
}
