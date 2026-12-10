/** Shared puddle geometry and deterministic dive logic. No DOM or dependencies. */
export const PUDDLE_VERTEX_COUNT = 24;
export const SMOOTH_VERTEX_COUNT = PUDDLE_VERTEX_COUNT * 4;
export const PUDDLE_CENTER = Object.freeze({ x: 0.50, y: 0.83 });

// Counterclockwise in mathematical coordinates (clockwise on a canvas).
// Broad radial lobes avoid abrupt corners. More controls near the narrow ends
// keep curvature smooth even after the contour is flattened into perspective.
const CONTOUR = Object.freeze([
  0.96828312, 0.00000000,
  1.00000000, 0.19293856,
  0.94756886, 0.46163016,
  0.73878108, 0.72786940,
  0.47224616, 0.89501296,
  0.22387156, 0.98248997,
  0.00000000, 1.00000000,
  -0.22225384, 0.96386175,
  -0.47317092, 0.88616624,
  -0.75977800, 0.73970862,
  -0.96753331, 0.46578510,
  -1.00000000, 0.19065812,
  -0.96096974, 0.00000000,
  -0.89938786, -0.15608876,
  -0.81413781, -0.35676883,
  -0.69470347, -0.61566255,
  -0.49252255, -0.83963896,
  -0.24298107, -0.95919570,
  -0.00000000, -1.00000000,
  0.24435380, -0.97615237,
  0.49136906, -0.84769184,
  0.67447570, -0.60488569,
  0.79598642, -0.35298672,
  0.90057705, -0.15816457,
]);

// Build the closed Chaikin contour once. Packing/querying never allocates.
const SMOOTH_CONTOUR = (() => {
  let vertices = CONTOUR;
  for (let round = 0; round < 2; round++) {
    const next = new Float64Array(vertices.length * 2);
    for (let i = 0; i < vertices.length; i += 2) {
      const j = (i + 2) % vertices.length;
      for (let axis = 0; axis < 2; axis++) {
        next[i * 2 + axis] = vertices[i + axis] * .75 + vertices[j + axis] * .25;
        next[i * 2 + 2 + axis] = vertices[i + axis] * .25 + vertices[j + axis] * .75;
      }
    }
    vertices = next;
  }
  return vertices;
})();

/**
 * Shared puddle radii & vertical center. Desktop/landscape (aspect >= 1) keeps
 * exact canonical normalized bounds; narrow portrait viewports (aspect < 1,
 * e.g. 390x844) widen horizontally so the physical pixel aspect stays a puddle
 * on the ground (>= 2.1:1, not a dome) while filling the lower half of the phone:
 * the reflected world is the picture, so it must be large enough to read.
 */
export function getPuddleRadii(expand01 = 0, viewportAspect = 16 / 9, outObj = null) {
  const expansion = unit(expand01);
  const aspect = Number.isFinite(viewportAspect) && viewportAspect > 0 ? viewportAspect : 16 / 9;
  const baseRx = 0.31 + 0.035 * expansion;
  const baseRy = 0.086 + 0.018 * expansion;
  let rx = baseRx;
  let ry = baseRy;
  let steadyRy = 0.086;
  if (aspect < 1) {
    const portrait = unit((1 - aspect) / 0.54);
    const widthBoost = 1 + 0.31 * portrait;
    rx = baseRx * widthBoost;
    const steadyRx = 0.31 * widthBoost;
    const steadyAspect = 3.25 - 1.0 * portrait;
    const targetAspect = steadyAspect - 0.15 * expansion;
    steadyRy = Math.min(0.086, (steadyRx * aspect) / steadyAspect);
    // A peek widens the puddle but barely deepens it: the caption sits below.
    ry = Math.min(baseRy, (rx * aspect) / targetAspect, steadyRy + 0.006 * expansion);
  }
  const cy = PUDDLE_CENTER.y + (ry - steadyRy);
  const steadyTopY = PUDDLE_CENTER.y - steadyRy;
  if (outObj) {
    outObj.rx = rx; outObj.ry = ry; outObj.cy = cy; outObj.steadyTopY = steadyTopY;
    return outObj;
  }
  return { rx, ry, cy, steadyTopY };
}

const radiiScratch = { rx: 0.31, ry: 0.086, cy: 0.83, steadyTopY: 0.744 };

/** Fill the shared render/hit-test contour, leaving any output tail untouched. */
export function packSmoothPuddleVertsFloat32(expand01 = 0, outFloat32, viewportAspect = 16 / 9) {
  if (!(outFloat32 instanceof Float32Array)) {
    throw new TypeError('outFloat32 must be a Float32Array');
  }
  if (outFloat32.length < SMOOTH_VERTEX_COUNT * 2) {
    throw new RangeError('outFloat32 needs at least 192 entries');
  }
  const { rx, ry, cy } = getPuddleRadii(expand01, viewportAspect, radiiScratch);
  for (let i = 0; i < SMOOTH_VERTEX_COUNT * 2; i += 2) {
    outFloat32[i] = PUDDLE_CENTER.x + SMOOTH_CONTOUR[i] * rx;
    outFloat32[i + 1] = cy + SMOOTH_CONTOUR[i + 1] * ry;
  }
  return outFloat32;
}

export function getSmoothPuddlePolygon(expand01 = 0, viewportAspect = 16 / 9) {
  packSmoothPuddleVertsFloat32(expand01, queryVerts, viewportAspect);
  const polygon = new Array(SMOOTH_VERTEX_COUNT);
  for (let i = 0; i < SMOOTH_VERTEX_COUNT; i++) {
    polygon[i] = [queryVerts[i * 2], queryVerts[i * 2 + 1]];
  }
  return polygon;
}

function unit(value) {
  return Number.isNaN(value) ? 0 : Math.max(0, Math.min(1, value));
}

/**
 * Fill an existing Float32Array (at least 48 entries); return that same array.
 * This path creates no arrays, objects, closures, or temporary typed arrays.
 * Entries after the first 48 are left untouched. Expansion clamps to [0, 1].
 */
export function packPuddleVertsFloat32(expand01 = 0, outFloat32, viewportAspect = 16 / 9) {
  if (!(outFloat32 instanceof Float32Array)) {
    throw new TypeError('outFloat32 must be a Float32Array');
  }
  if (outFloat32.length < PUDDLE_VERTEX_COUNT * 2) {
    throw new RangeError('outFloat32 needs at least 48 entries');
  }
  const { rx, ry, cy } = getPuddleRadii(expand01, viewportAspect, radiiScratch);
  for (let i = 0; i < PUDDLE_VERTEX_COUNT * 2; i += 2) {
    outFloat32[i] = PUDDLE_CENTER.x + CONTOUR[i] * rx;
    outFloat32[i + 1] = cy + CONTOUR[i + 1] * ry;
  }
  return outFloat32;
}

/** A fresh copy of the legacy 24 control vertices. */
export function getPuddlePolygon(expand01 = 0, viewportAspect = 16 / 9) {
  packPuddleVertsFloat32(expand01, queryVerts, viewportAspect);
  const polygon = new Array(PUDDLE_VERTEX_COUNT);
  for (let i = 0; i < PUDDLE_VERTEX_COUNT; i++) {
    polygon[i] = [queryVerts[i * 2], queryVerts[i * 2 + 1]];
  }
  return polygon;
}

// Queries are synchronous and share scratch storage; returned polygons never do.
const queryVerts = new Float32Array(SMOOTH_VERTEX_COUNT * 2);

function containsPacked(nx, ny) {
  let inside = false;
  for (let i = 0, j = SMOOTH_VERTEX_COUNT - 1; i < SMOOTH_VERTEX_COUNT; j = i++) {
    const ax = queryVerts[j * 2];
    const ay = queryVerts[j * 2 + 1];
    const bx = queryVerts[i * 2];
    const by = queryVerts[i * 2 + 1];
    // Closed boundary: points exactly on a segment belong to the puddle.
    if ((nx - ax) * (by - ay) === (ny - ay) * (bx - ax)
      && nx >= Math.min(ax, bx) && nx <= Math.max(ax, bx)
      && ny >= Math.min(ay, by) && ny <= Math.max(ay, by)) return true;
    // Half-open y intervals prevent double-counting a ray through a vertex.
    if ((ay > ny) !== (by > ny)
      && nx < ax + (ny - ay) * (bx - ax) / (by - ay)) inside = !inside;
  }
  return inside;
}

export function pointInPuddle(nx, ny, expand01 = 0, viewportAspect = 16 / 9) {
  if (!Number.isFinite(nx) || !Number.isFinite(ny)) return false;
  packSmoothPuddleVertsFloat32(expand01, queryVerts, viewportAspect);
  return containsPacked(nx, ny);
}

/**
 * Standard polygon SDF: minimum clamped point-to-segment distance, signed by
 * even/odd ray parity. A GLSL implementation should use these same 96 Float32 vertices,
 * projection clamp(dot(p-a,b-a)/dot(b-a,b-a),0.,1.), and half-open ray test.
 * Boundary distance is zero. The renderer measures distances in CSS pixels;
 * scaling both axes changes the distance magnitude, never the containment sign.
 */
export function signedDistanceToPuddle(nx, ny, expand01 = 0, viewportAspect = 16 / 9) {
  if (!Number.isFinite(nx) || !Number.isFinite(ny)) return Infinity;
  packSmoothPuddleVertsFloat32(expand01, queryVerts, viewportAspect);
  let squaredDistance = Infinity;
  for (let i = 0, j = SMOOTH_VERTEX_COUNT - 1; i < SMOOTH_VERTEX_COUNT; j = i++) {
    const ax = queryVerts[j * 2];
    const ay = queryVerts[j * 2 + 1];
    const ex = queryVerts[i * 2] - ax;
    const ey = queryVerts[i * 2 + 1] - ay;
    const px = nx - ax;
    const py = ny - ay;
    const t = Math.max(0, Math.min(1, (px * ex + py * ey) / (ex * ex + ey * ey)));
    const dx = px - ex * t;
    const dy = py - ey * t;
    squaredDistance = Math.min(squaredDistance, dx * dx + dy * dy);
  }
  if (squaredDistance === 0) return 0;
  const distance = Math.sqrt(squaredDistance);
  return containsPacked(nx, ny) ? -distance : distance;
}

export function classifyWaterZone(nx, ny, expand01 = 0, viewportAspect = 16 / 9) {
  if (!pointInPuddle(nx, ny, expand01, viewportAspect)) return '';
  return nx < 0.36 ? 'near' : nx > 0.64 ? 'far' : 'cross';
}

const PHASES = Object.freeze(['approach', 'enter', 'underwater', 'flip', 'emerge']);
const PHASE_EDGES = Object.freeze([0, 0.18, 0.34, 0.64, 0.78, 1]);

/** `steady` maps to 0; callers retain the phase name to distinguish idle. */
export function canonicalPhaseSeq(phaseName) {
  if (phaseName === 'steady') return 0;
  const index = PHASES.indexOf(phaseName);
  if (index === -1) throw new RangeError(`Unknown dive phase: ${phaseName}`);
  return (PHASE_EDGES[index] + PHASE_EDGES[index + 1]) / 2;
}

function smoothRamp(start, end, seq) {
  const t = unit((seq - start) / (end - start));
  return t * t * (3 - 2 * t);
}

function sampleInto(seq, reducedMotion, out) {
  const t = unit(seq);
  let index = 0;
  while (index < PHASES.length - 1 && t >= PHASE_EDGES[index + 1]) index++;
  out.phase = PHASES[index];
  out.progress = (t - PHASE_EDGES[index]) / (PHASE_EDGES[index + 1] - PHASE_EDGES[index]);
  out.worldFlipped = t >= (reducedMotion ? 0.50 : 0.70);
  const plunge = smoothRamp(0.18, 0.44, t) * (1 - smoothRamp(0.78, 1, t));
  const walk = smoothRamp(0, 0.18, t) * (1 - smoothRamp(0.78, 1, t));
  out.cameraZoom = reducedMotion ? 1 : 1 + 1.6 * plunge;
  out.diveDepth = reducedMotion ? 0 : plunge;
  out.flipSweep = smoothRamp(reducedMotion ? 0 : 0.64, reducedMotion ? 1 : 0.78, t);
  // Walk along the dry back rim, then leap into the centre; emerge retraces it.
  const landing = smoothRamp(0.18, 0.34, t) * (1 - smoothRamp(0.78, 1, t));
  const submerged = smoothRamp(0.34, 0.44, t) * (1 - smoothRamp(0.78, 1, t));
  out.travelerPos.x = reducedMotion ? 0.43 : 0.43 + 0.07 * walk;
  out.travelerPos.y = reducedMotion ? 0.732 : 0.732 + 0.098 * landing + 0.08 * submerged;
  out.travelerAlpha = 1 - smoothRamp(0.25, 0.34, t) * (1 - smoothRamp(0.78, 1, t));
  return out;
}

/** Pure normalized timeline; progress is local to the current phase. */
export function sampleDiveState(seq = 0, reducedMotion = false) {
  return sampleInto(seq, reducedMotion, { travelerPos: { x: 0, y: 0 } });
}

function validFocus(focus) {
  if (focus !== 'none' && focus !== 'near' && focus !== 'far') {
    throw new RangeError(`Unknown focus: ${focus}`);
  }
  return focus;
}

/**
 * update(deltaMs) advances elapsed milliseconds (never wall-clock timestamps).
 * cross() returns whether a dive started; repeated starts and focus changes are
 * rejected during a dive. toggleFocus('near'|'far'|'none') returns acceptance;
 * selecting the current focus toggles it off. Focus is consumed at the swap.
 * state/getState()/update() expose the SAME read-only live view, with no frame
 * allocations. Copy properties explicitly when a historical snapshot is needed.
 */
export function createDiveStateMachine({
  reducedMotion = false, world = 'rain', focus = 'none', discovery = 'none',
} = {}) {
  if (world !== 'rain' && world !== 'lantern') throw new RangeError(`Unknown world: ${world}`);
  validFocus(focus);
  validFocus(discovery);
  const initialWorld = world;
  const initialFocus = focus;
  const initialDiscovery = discovery;
  const state = {
    ...sampleDiveState(0, reducedMotion),
    phase: 'steady', progress: 0, world, focus, discovery,
    reducedMotion: Boolean(reducedMotion), durationMs: reducedMotion ? 450 : 4200,
    elapsedMs: 0, seq: 0, transitioning: false,
  };
  let carriedFocus = 'none';
  let originWorld = world;
  let crossed = false;
  const positionView = Object.freeze({
    get x() { return state.travelerPos.x; },
    get y() { return state.travelerPos.y; },
  });
  const view = {};
  for (const key of Object.keys(state)) {
    Object.defineProperty(view, key, {
      enumerable: true,
      get: key === 'travelerPos' ? () => positionView : () => state[key],
    });
  }
  Object.freeze(view);

  function cross() {
    if (state.transitioning) return false;
    originWorld = state.world;
    carriedFocus = state.focus;
    crossed = false;
    state.transitioning = true;
    state.elapsedMs = 0;
    state.seq = 0;
    sampleInto(0, state.reducedMotion, state);
    return true;
  }

  function toggleFocus(nextFocus) {
    validFocus(nextFocus);
    if (state.transitioning) return false;
    state.focus = nextFocus === state.focus ? 'none' : nextFocus;
    return true;
  }

  function update(deltaMs) {
    if (!Number.isFinite(deltaMs) || deltaMs < 0) {
      throw new RangeError('deltaMs must be finite and nonnegative');
    }
    if (!state.transitioning) return view;
    state.elapsedMs = Math.min(state.durationMs, state.elapsedMs + deltaMs);
    state.seq = state.elapsedMs / state.durationMs;
    sampleInto(state.seq, state.reducedMotion, state);
    if (!crossed && state.worldFlipped) {
      crossed = true;
      state.world = originWorld === 'rain' ? 'lantern' : 'rain';
      state.discovery = carriedFocus;
      state.focus = 'none';
    }
    if (state.elapsedMs === state.durationMs) {
      state.transitioning = false;
      state.phase = 'steady';
    }
    return view;
  }

  function reset() {
    sampleInto(0, state.reducedMotion, state);
    state.phase = 'steady';
    state.world = initialWorld;
    state.focus = initialFocus;
    state.discovery = initialDiscovery;
    state.elapsedMs = 0;
    state.seq = 0;
    state.transitioning = false;
    carriedFocus = 'none';
    crossed = false;
    return view;
  }

  return Object.freeze({ state: view, getState: () => view, cross, toggleFocus, update, reset });
}
