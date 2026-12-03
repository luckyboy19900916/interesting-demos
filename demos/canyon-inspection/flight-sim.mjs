/** Deterministic D03 flight physics. World +y is up; distances are metres. */
export const GATES = Object.freeze([[0, 0, 22], [6, 2, 43], [-4, -2, 65], [1, 1, 86]]);
export const GATE_RADIUS = 2.8;
export const BOUNDS = Object.freeze({ minX: -13, maxX: 13, minY: -8, maxY: 8 });
export const BASE_SPEED = 9;
export const BOOST_SPEED = 16;
export const STEER_SPEED = 7;
export const RETRY_BACKOFF = 10;
export const STAGE_WIDTH = 1280;
export const STAGE_HEIGHT = 720;
export const GATE_SPRITE_SCALE_FACTOR = 4.0;
export const CAMERA_BEHIND_Z = 8.0;
export const FOCAL_HEIGHT_FACTOR = 0.72;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const MODES = ["soft", "flat"];
const PRESETS = ["ready", "flying", "retry", "done"];

/** Unified pinhole chase-camera projection shared by gates and the glider.
 * Camera sits CAMERA_BEHIND_Z behind the glider at (camX, camY, flightZ - CAMERA_BEHIND_Z).
 * When a gate crosses the glider's z plane (depth === 0), gate and glider share identical
 * perspective scale, guaranteeing 1:1 parity between visible ring clearance and hit radius.
 */
export function projectPoint(wx, wy, wz, flightZ, camX, camY, stageW = STAGE_WIDTH, stageH = STAGE_HEIGHT) {
  const depth = wz - flightZ;
  const cameraDepth = Math.max(1, depth + CAMERA_BEHIND_Z);
  const perspective = (stageH * FOCAL_HEIGHT_FACTOR) / cameraDepth;
  return {
    x: stageW / 2 + (wx - camX) * perspective,
    y: stageH / 2 - (wy - camY) * perspective,
    depth,
    cameraDepth,
    perspective,
  };
}

export function projectGate(gate, flightZ, camX, camY, stageW = STAGE_WIDTH, stageH = STAGE_HEIGHT) {
  const pt = projectPoint(gate[0], gate[1], gate[2], flightZ, camX, camY, stageW, stageH);
  const innerRadiusPx = pt.perspective * GATE_RADIUS;
  return {
    ...pt,
    innerRadiusPx,
    drawSize: innerRadiusPx * GATE_SPRITE_SCALE_FACTOR,
  };
}

export function projectGlider(flight, camX, camY, stageW = STAGE_WIDTH, stageH = STAGE_HEIGHT) {
  return projectPoint(flight.x, flight.y, flight.z, flight.z, camX, camY, stageW, stageH);
}

export function createFlightState() {
  return { x: 0, y: 0, z: 0, vx: 0, vy: 0, gate: 0, miss: 0, elapsed: 0, boost: false };
}

export function getCorrection(targetX, targetY, x, y) {
  const dx = targetX - x;
  const dy = targetY - y;
  const dist = Math.hypot(dx, dy);
  const aligned = dist < GATE_RADIUS;
  const horizontal = Math.abs(dx) < 0.35 ? "" : dx < 0 ? "左" : "右";
  const vertical = Math.abs(dy) < 0.35 ? "" : dy < 0 ? "下" : "上";
  return {
    dx, dy, dist, aligned, horizontal, vertical,
    text: aligned ? "已对准" : "向" + (horizontal + vertical || "正中") + "调整",
    angleRad: Math.atan2(-dy, dx),
  };
}

function checkDt(dt) {
  if (!Number.isFinite(dt) || dt < 0) throw new RangeError("dt must be finite and nonnegative");
}

export function advanceFlight(state, input = {}, dt, controlMode = "soft") {
  checkDt(dt);
  const { dx: rawDx = 0, dy: rawDy = 0, boost = false } = input;
  const dx = clamp(rawDx, -1, 1);
  const dy = clamp(rawDy, -1, 1);
  const amount = controlMode === "soft" ? 1 - Math.exp(-5 * dt) : 1;
  let vx = state.vx + (dx * STEER_SPEED - state.vx) * amount;
  let vy = state.vy + (dy * STEER_SPEED - state.vy) * amount;
  const x = clamp(state.x + vx * dt, BOUNDS.minX, BOUNDS.maxX);
  const y = clamp(state.y + vy * dt, BOUNDS.minY, BOUNDS.maxY);
  const speed = boost ? BOOST_SPEED : BASE_SPEED;
  let z = state.z + dt * speed;
  let gate = state.gate;
  let miss = state.miss;
  let event = null;

  if (state.gate < GATES.length && z >= GATES[state.gate][2]) {
    const [gx, gy, gz] = GATES[state.gate];
    const dist = Math.hypot(x - gx, y - gy);
    if (dist < GATE_RADIUS) {
      gate = state.gate + 1;
      const accuracy = clamp(1 - dist / GATE_RADIUS, 0, 1);
      event = gate === GATES.length
        ? { type: "course_complete", gateNumber: gate, totalGates: GATES.length, dist, accuracy, misses: state.miss }
        : { type: "gate_pass", gateNumber: gate, totalGates: GATES.length, dist, accuracy, offsetX: x - gx, offsetY: y - gy };
    } else {
      miss = state.miss + 1;
      z = gz - RETRY_BACKOFF;
      vx = 0;
      vy = 0;
      event = {
        type: "gate_miss", gateNumber: state.gate + 1, dist,
        offsetX: x - gx, offsetY: y - gy,
        correction: getCorrection(gx, gy, x, y),
      };
    }
  }

  return {
    state: { x, y, z, vx, vy, gate, miss, elapsed: state.elapsed + dt, boost: Boolean(boost) },
    event,
    speed,
  };
}

/** Position feedback with velocity damping works with either steering response.
 * It only supplies ordinary controls; it never changes the flight state.
 */
export function computeAutopilotInput(flight) {
  const target = GATES[flight.gate];
  if (!target) return { dx: 0, dy: 0, boost: false };
  return {
    dx: clamp((2 * (target[0] - flight.x) - 0.6 * flight.vx) / STEER_SPEED, -1, 1),
    dy: clamp((2 * (target[1] - flight.y) - 0.6 * flight.vy) / STEER_SPEED, -1, 1),
    boost: false,
  };
}

export function parseUrlOptions(searchString = "") {
  const params = new URLSearchParams(searchString);
  const mode = params.get("mode");
  const state = params.get("state");
  const enabled = value => value === "1" || value === "true";
  return {
    mode: MODES.includes(mode) ? mode : "soft",
    state: PRESETS.includes(state) ? state : "ready",
    reducedMotion: enabled(params.get("reducedMotion")) || enabled(params.get("reduced-motion")),
  };
}

// Copy before freezing so callers cannot mutate either live session data or
// event objects previously handed to them. All session values are plain data.
function readOnlyCopy(value) {
  if (Array.isArray(value)) return Object.freeze(value.map(readOnlyCopy));
  if (value && typeof value === "object") {
    return Object.freeze(Object.fromEntries(Object.entries(value).map(([key, item]) => [key, readOnlyCopy(item)])));
  }
  return value;
}

export function createFlightSession(options = {}) {
  let phase = "ready";
  let controlMode = options.controlMode ?? options.mode ?? "soft";
  if (!MODES.includes(controlMode)) throw new TypeError("controlMode must be soft or flat");
  let reducedMotion = Boolean(options.reducedMotion);
  let flight;
  let camera;
  let visual;
  let lastEvent;
  let gateAccuracies;
  let lastMissCorrection;

  function reset() {
    flight = createFlightState();
    camera = { x: 0, y: 0 };
    visual = { bankAngle: 0, pitchAngle: 0, speedNorm: 0 };
    lastEvent = null;
    gateAccuracies = [];
    lastMissCorrection = null;
    phase = "ready";
  }

  function getSnapshot() {
    const target = GATES[flight.gate];
    const correction = target ? getCorrection(target[0], target[1], flight.x, flight.y) : null;
    return readOnlyCopy({
      phase, controlMode, reducedMotion, gate: flight.gate, totalGates: GATES.length,
      miss: flight.miss, distanceToGate: target ? Math.max(0, target[2] - flight.z) : 0,
      alignment: correction ? correction.aligned : true, correction,
      flight, camera, visual, gateAccuracies, lastEvent, lastMissCorrection,
    });
  }

  const result = event => ({ event: readOnlyCopy(event), snapshot: getSnapshot() });

  function retry() {
    if (phase !== "retry") return result(null);
    phase = "flying";
    lastEvent = { type: "recovery", gateNumber: flight.gate + 1, correction: lastMissCorrection };
    return result(lastEvent);
  }

  function applyPreset(preset = "ready") {
    const settings = typeof preset === "string" ? { state: preset } : preset;
    const mode = settings.controlMode ?? settings.mode;
    if (mode !== undefined) setControlMode(mode);
    if (settings.reducedMotion !== undefined) reducedMotion = Boolean(settings.reducedMotion);
    reset();
    switch (settings.state) {
      case "flying":
        Object.assign(flight, { gate: 1, z: 26, x: 1.5, y: 0.4 });
        phase = "flying";
        break;
      case "retry":
        Object.assign(flight, { gate: 1, z: 33, x: 0, y: 0, miss: 1 });
        phase = "retry";
        lastMissCorrection = getCorrection(6, 2, 0, 0);
        lastEvent = { type: "gate_miss", gateNumber: 2, dist: lastMissCorrection.dist, offsetX: -6, offsetY: -2, correction: lastMissCorrection };
        break;
      case "done":
        Object.assign(flight, { gate: 4, z: 86, x: 1, y: 1 });
        phase = "done";
        break;
    }
    // Presets omit historical accuracy rather than inventing passed scores.
    camera = { x: flight.x, y: flight.y };
    return getSnapshot();
  }

  function setControlMode(mode) {
    if (!MODES.includes(mode)) throw new TypeError("controlMode must be soft or flat");
    controlMode = mode;
    return getSnapshot();
  }

  reset();
  applyPreset(options.preset ?? options.state ?? "ready");

  return Object.freeze({
    startOrToggle() {
      if (phase === "retry") return retry();
      if (phase === "flying") phase = "paused";
      else if (phase === "ready" || phase === "paused") phase = "flying";
      return result(null);
    },
    retry,
    pause() {
      if (phase === "flying") phase = "paused";
      return getSnapshot();
    },
    resume() {
      if (phase === "paused") phase = "flying";
      return getSnapshot();
    },
    restart() { reset(); return getSnapshot(); },
    setControlMode,
    step(input = {}, dt) {
      if (phase !== "flying") return result(null);
      const update = advanceFlight(flight, input, dt, controlMode);
      flight = update.state;
      const follow = controlMode === "soft" ? 1 - Math.exp(-4 * dt) : 1;
      camera.x += (flight.x - camera.x) * follow;
      camera.y += (flight.y - camera.y) * follow;
      const smooth = 1 - Math.exp(-8 * dt);
      visual.bankAngle += ((reducedMotion ? 0 : -flight.vx / STEER_SPEED) - visual.bankAngle) * smooth;
      visual.pitchAngle += ((reducedMotion ? 0 : flight.vy / STEER_SPEED) - visual.pitchAngle) * smooth;
      visual.speedNorm += (update.speed / BOOST_SPEED - visual.speedNorm) * smooth;
      if (update.event) {
        lastEvent = update.event;
        if (update.event.type === "gate_miss") {
          phase = "retry";
          lastMissCorrection = update.event.correction;
        } else {
          gateAccuracies.push(update.event.accuracy);
          if (update.event.type === "course_complete") phase = "done";
        }
      }
      return result(update.event);
    },
    getSnapshot,
    applyPreset,
    get phase() { return phase; },
    get controlMode() { return controlMode; },
    get flight() { return readOnlyCopy(flight); },
    get camera() { return readOnlyCopy(camera); },
    get visual() { return readOnlyCopy(visual); },
    get lastEvent() { return readOnlyCopy(lastEvent); },
    get gateAccuracies() { return readOnlyCopy(gateAccuracies); },
    get lastMissCorrection() { return readOnlyCopy(lastMissCorrection); },
  });
}
