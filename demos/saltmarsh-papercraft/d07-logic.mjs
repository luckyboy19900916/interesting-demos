/**
 * D07《Saltmarsh 纸艺立体书》— deterministic, dependency-free simulation.
 * Positions use { x, z }; exported landmark coordinates use [x, z].
 * Angles are radians except fields explicitly named Deg and foldVelocity
 * (signed degrees/second). No clock, random source, DOM, or Node APIs are used.
 */

export const SHEET_W = 10.0;
export const SHEET_D = 6.4;
export const SHEET_HALF_X = SHEET_W / 2;
export const SHEET_HALF_Z = SHEET_D / 2;
export const WALK_LIMIT_X = 4.45;
export const WALK_LIMIT_Z = 2.65;
export const START_POS = Object.freeze([-3.6, 1.05]);
export const HERO_POS = Object.freeze([1.35, -0.58]);
export const NEAR_POS = Object.freeze([0.48, 0.12]);
export const FAR_DIST = 3.65;
export const NEAR_DIST = 1.20;
export const WALK_SPEED = 1.65;
export const STEP_DISTANCE = 0.48;
export const MAX_DT = 0.05;
export const ORBIT_AZ_MIN = -0.42;
export const ORBIT_AZ_MAX = 0.42;
export const ORBIT_EL_MIN = -0.18;
export const ORBIT_EL_MAX = 0.20;

const clamp = (value, min, max) => {
  const number = Number(value);
  return Number.isNaN(number) ? min : Math.min(max, Math.max(min, number));
};

export function smoothstep(value) {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

export function isPointOnPaper(x, z) {
  return Math.abs(x) <= SHEET_HALF_X && Math.abs(z) <= SHEET_HALF_Z;
}

export function clampToWalkable(x, z) {
  return {
    x: clamp(x, -WALK_LIMIT_X, WALK_LIMIT_X),
    z: clamp(z, -WALK_LIMIT_Z, WALK_LIMIT_Z),
  };
}

export function distanceToHeron(x, z) {
  return Math.hypot(x - HERO_POS[0], z - HERO_POS[1]);
}

export function desiredFoldNorm(dist) {
  return smoothstep((FAR_DIST - dist) / (FAR_DIST - NEAR_DIST));
}

export function computeHeronKinematics(foldNorm) {
  const fold = clamp(foldNorm, 0, 1);
  const baseDeg = 3 + 85 * fold;
  return {
    baseDeg,
    neckUnfurl: smoothstep((fold - 0.18) / 0.72),
    wingSpread: smoothstep((fold - 0.26) / 0.68),
    revealWarmth: smoothstep((fold - 0.12) / 0.55),
    concealed: baseDeg < 12,
    bloomed: baseDeg >= 80,
  };
}

// The centerline passes exactly through START_POS and ends at (0.25, 0.28).
function boardwalkZ(x) {
  return 0.28 + 0.77 * (0.25 - x) / 3.85
    - 0.022 * (x + 3.6) * (x - 0.25);
}

const BOARDWALK_PLANKS = Object.freeze(Array.from({ length: 16 }, (_, index) => {
  const x = -4.45 + 4.70 * index / 15;
  const slope = -0.77 / 3.85 - 0.022 * (2 * x + 3.35);
  return Object.freeze({
    id: `plank-${index + 1}`,
    x,
    z: boardwalkZ(x),
    width: 0.34, // local X, along the walking direction
    depth: 0.78, // local Z, across the boardwalk
    rotationY: -Math.atan(slope),
  });
}));

/** Fresh records allow renderer decoration without changing Foley hit tests. */
export function getBoardwalkPlanks() {
  return BOARDWALK_PLANKS.map(plank => ({ ...plank }));
}

export function isOnBoardwalk(x, z) {
  return BOARDWALK_PLANKS.some(plank => {
    const dx = x - plank.x;
    const dz = z - plank.z;
    const cos = Math.cos(plank.rotationY);
    const sin = Math.sin(plank.rotationY);
    const localX = cos * dx - sin * dz;
    const localZ = sin * dx + cos * dz;
    return Math.abs(localX) <= plank.width / 2
      && Math.abs(localZ) <= plank.depth / 2;
  });
}

export const REED_CLUSTERS = Object.freeze([
  { id: 'west-foreground', kind: 'foreground', x: -3.95, z: 2.22, height: 0.56 },
  { id: 'boardwalk-fringe', kind: 'foreground', x: -2.50, z: 2.38, height: 0.62 },
  { id: 'middle-foreground', kind: 'foreground', x: -0.90, z: 2.32, height: 0.54 },
  { id: 'east-foreground', kind: 'foreground', x: 1.10, z: 2.35, height: 0.64 },
  { id: 'channel-foreground', kind: 'foreground', x: 3.65, z: 2.15, height: 0.59 },
  { id: 'channel-bank', kind: 'shoreline', x: 3.70, z: 0.50, height: 0.72 },
  { id: 'tidal-bank', kind: 'shoreline', x: 3.85, z: -1.10, height: 0.66 },
  { id: 'hollow-west', kind: 'hollow', x: 0.15, z: -1.35, height: 0.48 },
  { id: 'hollow-back', kind: 'hollow', x: 1.45, z: -1.80, height: 0.52 },
  { id: 'hollow-east', kind: 'hollow', x: 2.75, z: -0.85, height: 0.50 },
  { id: 'lighthouse-fringe', kind: 'horizon', x: -4.05, z: -2.52, height: 0.38, restAngleDeg: 82 },
  { id: 'west-ridge', kind: 'horizon', x: -2.15, z: -2.45, height: 0.34, restAngleDeg: 78 },
  { id: 'middle-ridge', kind: 'horizon', x: 0.35, z: -2.50, height: 0.32, restAngleDeg: 86 },
  { id: 'east-ridge', kind: 'horizon', x: 3.80, z: -2.50, height: 0.36, restAngleDeg: 84 },
].map(cluster => Object.freeze(cluster)));

/** Horizon reeds stay poised; hollow reeds also respond to the heron's bloom. */
export function computeReedAngleDeg(cluster, playerX, playerZ, baseFoldNorm) {
  if (cluster.kind === 'horizon') return clamp(cluster.restAngleDeg, 78, 86);
  const distance = Math.hypot(playerX - cluster.x, playerZ - cluster.z);
  const proximity = smoothstep((2.45 - distance) / (2.45 - 0.65));
  const bloom = cluster.kind === 'hollow' ? clamp(baseFoldNorm, 0, 1) : 0;
  return 16 + 69 * Math.max(proximity, bloom);
}

// Camera convention: position offset = distance *
// [sin(azimuth) * cos(elevation), sin(elevation), cos(azimuth) * cos(elevation)].
export const CAMERA_VIEWS = Object.freeze({
  path: Object.freeze({
    viewIndex: 0,
    azimuth: -0.78,
    elevation: 0.75,
    distance: 11.6,
    lookTarget: Object.freeze([0.0, 0.25, -0.10]),
  }),
  shore: Object.freeze({
    viewIndex: 1,
    azimuth: 2.40,
    elevation: 0.38,
    distance: 10.8,
    lookTarget: Object.freeze([0.90, 0.32, -0.65]),
  }),
});

export function clampOrbit(orbitAz, orbitEl) {
  return {
    orbitAz: clamp(orbitAz, ORBIT_AZ_MIN, ORBIT_AZ_MAX),
    orbitEl: clamp(orbitEl, ORBIT_EL_MIN, ORBIT_EL_MAX),
  };
}

/** Call from orbit input to clamp offsets and cancel an ongoing recenter. */
export function setOrbitOffset(state, orbitAz, orbitEl) {
  Object.assign(state, clampOrbit(orbitAz, orbitEl));
  state.orbitResetting = false;
}

const startDistance = distanceToHeron(...START_POS);
const queryRayX = (START_POS[0] - HERO_POS[0]) / startDistance;
const queryRayZ = (START_POS[1] - HERO_POS[1]) / startDistance;
// Clamp distance along the ray, preserving its direction at the walk boundary.
export const MAX_QUERY_DISTANCE = Math.min(
  (-WALK_LIMIT_X - HERO_POS[0]) / queryRayX,
  (WALK_LIMIT_Z - HERO_POS[1]) / queryRayZ,
);

export function createD07State(querySearch = '', systemReducedMotion = false) {
  const params = new URLSearchParams(querySearch);
  const dist = (params.get('dist') ?? '').trim().toLowerCase();
  let position = START_POS;
  if (dist === 'near') {
    position = NEAR_POS;
  } else if (dist !== 'far' && dist !== '' && Number.isFinite(Number(dist))) {
    const distance = clamp(Number(dist), 0, MAX_QUERY_DISTANCE);
    position = [HERO_POS[0] + queryRayX * distance, HERO_POS[1] + queryRayZ * distance];
  } else if (dist !== 'far' && params.get('pose') === 'near') {
    position = NEAR_POS;
  }
  const player = clampToWalkable(...position);
  const foldNorm = desiredFoldNorm(distanceToHeron(player.x, player.z));
  const viewTarget = params.get('view') === 'shore' ? 1 : 0;
  const motionParam = (params.get('reducedMotion') ?? '').trim().toLowerCase();
  return {
    player,
    target: null,
    keys: new Set(),
    reducedMotion: Boolean(systemReducedMotion) || motionParam === '1' || motionParam === 'true',
    foldNorm,
    foldVelocity: 0,
    viewTarget,
    viewBlend: viewTarget,
    orbitAz: 0,
    orbitEl: 0,
    orbitResetting: false,
    // Internal simulation memory is per-state; no shared mutable state.
    _foldRate: 0,
    _walkedSinceStep: 0,
    _bloomArmed: computeHeronKinematics(foldNorm).baseDeg < 40,
    _bloomPending: false,
  };
}

function updateFold(state, nextFold) {
  const previousAngle = 3 + 85 * state.foldNorm;
  const nextAngle = 3 + 85 * nextFold;
  if (nextAngle < 40) state._bloomArmed = true;
  if (state._bloomArmed && previousAngle < 80 && nextAngle >= 80) {
    state._bloomArmed = false;
    state._bloomPending = true;
  }
  state.foldNorm = nextFold;
}

function snapFold(state) {
  updateFold(state, desiredFoldNorm(distanceToHeron(state.player.x, state.player.z)));
  state._foldRate = 0;
  state.foldVelocity = 0;
}

export function setClickTarget(state, worldX, worldZ) {
  // Check the full paper sheet before clamping: an off-sheet raycast is a no-op.
  if (!isPointOnPaper(worldX, worldZ)) return { accepted: false, offPaper: true };
  state.target = clampToWalkable(worldX, worldZ);
  if (state.reducedMotion) {
    state.player = { ...state.target };
    state.target = null;
    state._walkedSinceStep = 0;
    snapFold(state);
  }
  return { accepted: true, offPaper: false };
}

export function walkToggle(state) {
  const destination = distanceToHeron(state.player.x, state.player.z) > 1.5
    ? NEAR_POS : START_POS;
  return setClickTarget(state, ...destination);
}

export function toggleView(state) {
  state.viewTarget = state.viewTarget === 0 ? 1 : 0;
  state.orbitResetting = true;
  if (state.reducedMotion) {
    state.viewBlend = state.viewTarget;
    state.orbitAz = 0;
    state.orbitEl = 0;
    state.orbitResetting = false;
  }
  return state.viewTarget;
}

const MOVE_KEYS = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowleft', 'arrowdown', 'arrowright']);
const normalizeKey = key => typeof key === 'string' ? key.toLowerCase() : '';

export function handleKeyDown(state, key, {
  isStageFocused = false, repeat = false, ctrlKey = false, metaKey = false, altKey = false,
} = {}) {
  // No state mutations of any kind before the focus/modifier guard.
  if (!isStageFocused || ctrlKey || metaKey || altKey) return { handled: false };
  const normalized = normalizeKey(key);
  if (normalized === 'v' && !repeat) {
    toggleView(state);
    return { handled: true, action: 'toggleView' };
  }
  if (MOVE_KEYS.has(normalized)) {
    state.keys.add(normalized);
    state.target = null;
    return { handled: true, action: 'move' };
  }
  return { handled: false };
}

export function handleKeyUp(state, key) {
  return { handled: state.keys.delete(normalizeKey(key)) };
}

/** Wire to BOTH stage blur and window blur. Existing click walking is separate. */
export function clearKeys(state) {
  state.keys.clear();
}

function keyboardDirection(keys, cameraAzimuth) {
  const forward = Number(keys.has('w') || keys.has('arrowup'))
    - Number(keys.has('s') || keys.has('arrowdown'));
  const right = Number(keys.has('d') || keys.has('arrowright'))
    - Number(keys.has('a') || keys.has('arrowleft'));
  const length = Math.hypot(forward, right);
  if (length === 0) return null;
  const sin = Math.sin(cameraAzimuth);
  const cos = Math.cos(cameraAzimuth);
  return {
    x: (right * cos - forward * sin) / length,
    z: (-forward * cos - right * sin) / length,
  };
}

function dampTo(current, target, rate, dt) {
  const next = target + (current - target) * Math.exp(-rate * dt);
  return Math.abs(next - target) < 1e-6 ? target : next;
}

/**
 * Advance at most 50ms. Callers supply elapsed seconds and camera azimuth.
 * Returns one-shot Foley/chime events; foldVelocity is signed degrees/second.
 * Reduced-motion teleports produce a queued chime, but no animated crease Foley
 * or synthetic footsteps. Initial URL poses never emit an initial bloom chime.
 */
export function stepState(state, dt, cameraAzimuth = CAMERA_VIEWS.path.azimuth) {
  const delta = Number.isFinite(dt) ? clamp(dt, 0, MAX_DT) : 0;
  const azimuth = Number.isFinite(cameraAzimuth) ? cameraAzimuth : 0;
  let stepEvent = null;
  state.foldVelocity = 0;

  if (delta > 0) {
    const beforeX = state.player.x;
    const beforeZ = state.player.z;
    const direction = keyboardDirection(state.keys, azimuth);
    let nextX = beforeX;
    let nextZ = beforeZ;
    if (state.keys.size > 0) {
      // Opposing keys cancel movement and still take precedence over a click.
      state.target = null;
      if (direction) {
        nextX += direction.x * WALK_SPEED * delta;
        nextZ += direction.z * WALK_SPEED * delta;
      }
    } else if (state.target) {
      if (state.reducedMotion) {
        state.player = { ...state.target };
        state.target = null;
        state._walkedSinceStep = 0;
        nextX = state.player.x;
        nextZ = state.player.z;
      } else {
        const dx = state.target.x - beforeX;
        const dz = state.target.z - beforeZ;
        const distance = Math.hypot(dx, dz);
        const travel = WALK_SPEED * delta;
        if (distance <= travel) {
          nextX = state.target.x;
          nextZ = state.target.z;
          state.target = null;
        } else {
          nextX += dx / distance * travel;
          nextZ += dz / distance * travel;
        }
      }
    }
    state.player = clampToWalkable(nextX, nextZ);
    // Accepted reduced-motion clicks snap in setClickTarget, outside this walk.
    const walked = state.reducedMotion && !direction ? 0
      : Math.hypot(state.player.x - beforeX, state.player.z - beforeZ);
    state._walkedSinceStep += walked;
    if (walked > 0 && state._walkedSinceStep >= STEP_DISTANCE) {
      state._walkedSinceStep %= STEP_DISTANCE;
      stepEvent = { onBoardwalk: isOnBoardwalk(state.player.x, state.player.z) };
    }

    if (state.reducedMotion) {
      snapFold(state);
    } else {
      // Exact critically damped spring integration for a constant target over dt.
      // This remains stable when frame durations vary, without Euler overshoot.
      const desired = desiredFoldNorm(distanceToHeron(state.player.x, state.player.z));
      const previous = state.foldNorm;
      const omega = 12;
      const error = previous - desired;
      const coefficient = state._foldRate + omega * error;
      const decay = Math.exp(-omega * delta);
      let next = clamp(desired + (error + coefficient * delta) * decay, 0, 1);
      state._foldRate = (state._foldRate - omega * coefficient * delta) * decay;
      if ((next === 0 && state._foldRate < 0) || (next === 1 && state._foldRate > 0)) {
        state._foldRate = 0;
      }
      if (Math.abs(next - desired) < 1e-6 && Math.abs(state._foldRate) < 1e-5) {
        next = desired;
        state._foldRate = 0;
      }
      updateFold(state, next);
      state.foldVelocity = 85 * (next - previous) / delta;
    }

    state.viewBlend = state.reducedMotion ? state.viewTarget
      : dampTo(state.viewBlend, state.viewTarget, 7, delta);
    if (state.orbitResetting) {
      state.orbitAz = state.reducedMotion ? 0 : dampTo(state.orbitAz, 0, 8, delta);
      state.orbitEl = state.reducedMotion ? 0 : dampTo(state.orbitEl, 0, 8, delta);
      if (state.orbitAz === 0 && state.orbitEl === 0) state.orbitResetting = false;
    }
  }
  Object.assign(state, clampOrbit(state.orbitAz, state.orbitEl));
  const bloomTriggered = state._bloomPending;
  state._bloomPending = false;
  return { stepEvent, bloomTriggered, foldVelocity: state.foldVelocity };
}
