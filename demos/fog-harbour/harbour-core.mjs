/** Deterministic navigation and chart geometry for D02《雾里航路》. */
export const STAGE_WIDTH = 1280;
export const STAGE_HEIGHT = 720;

function freezeRecords(records) {
  for (const record of Object.values(records)) Object.freeze(record);
  return Object.freeze(records);
}

export const PLACES = freezeRecords({
  dock: { id: "dock", x: 640, y: 600, label: "码头", shortLabel: "码头" },
  anchor: { id: "anchor", x: 345, y: 464, label: "锚湾", shortLabel: "锚湾" },
  shoal: { id: "shoal", x: 394, y: 314, label: "浮标浅滩", shortLabel: "浮标" },
  lamp: { id: "lamp", x: 692, y: 268, label: "灯塔", shortLabel: "灯塔" },
});

export const LANDMARKS = freezeRecords({
  lighthouse: { x: 692, y: 268, anchorX: 0.50, anchorY: 0.84, width: 320, height: 320 },
  tideGate: { x: 940, y: 415, anchorX: 0.50, anchorY: 0.56, width: 384, height: 256, gapX: 940, gapY: 415 },
  boatAnchor: { anchorX: 0.50, anchorY: 0.68, width: 160, height: 160 },
});

export const BOAT_MOOR_POS = freezeRecords({
  dock: { x: 640, y: 600 },
  anchor: { x: 345, y: 464 },
  shoal: { x: 394, y: 314 },
  lamp: { x: 742, y: 294 },
});

export const LEGS = freezeRecords({
  dock: { left: "anchor", right: "lamp" },
  anchor: { left: "shoal", right: "lamp" },
  shoal: { left: "lamp", right: "lamp" },
});

export function normalizeTide(value) {
  return ["low", "ebb", "calm"].includes(value) ? "low" : "high";
}

export function createInitialState(options = {}) {
  return Object.freeze({
    at: "dock", checkpoint: "dock", tide: normalizeTide(options.tide ?? "high"),
    sailed: 0, waited: 0, returns: 0, event: "ready",
    lastFrom: null, lastChoice: null, routeTaken: null,
  });
}

export function act(state, choice) {
  if (state.at === "lamp") return state;
  if (choice === "wait") {
    return Object.freeze({
      ...state, tide: state.tide === "high" ? "low" : "high",
      waited: state.waited + 1, event: "wait", lastFrom: state.at, lastChoice: "wait",
    });
  }
  if (choice !== "left" && choice !== "right") return state;
  const target = LEGS[state.at]?.[choice];
  if (!target) return state;
  const running = {
    ...state, sailed: state.sailed + 1, lastFrom: state.at, lastChoice: choice,
  };
  if (choice === "right" && state.tide === "high") {
    return Object.freeze({
      ...running, at: state.checkpoint, returns: state.returns + 1, event: "return",
    });
  }
  const checkpoint = target === "anchor" ? "anchor" : state.checkpoint;
  const routeTaken = target === "lamp"
    ? (choice === "right" ? "tide-gate" : "inner") : state.routeTaken;
  return Object.freeze({ ...running, at: target, checkpoint, event: target, routeTaken });
}

export function applyStatePreset(preset) {
  if (preset === "anchor") {
    return Object.freeze({
      at: "anchor", checkpoint: "anchor", tide: "high", sailed: 1, waited: 0,
      returns: 0, event: "anchor", lastFrom: "dock", lastChoice: "left", routeTaken: null,
    });
  }
  if (preset === "arrived") {
    return Object.freeze({
      at: "lamp", checkpoint: "dock", tide: "low", sailed: 1, waited: 1,
      returns: 0, event: "lamp", lastFrom: "dock", lastChoice: "right", routeTaken: "tide-gate",
    });
  }
  return createInitialState({ tide: preset === "low" || preset === "ebb" ? "low" : "high" });
}

/** Preset stays a string; applyStatePreset resolves aliases and unknown values. */
export function parseUrlOptions(searchString = "") {
  const params = new URLSearchParams(searchString);
  const enabled = value => ["1", "true", "yes", "on"].includes(value?.toLowerCase());
  return {
    preset: params.get("state") || "high",
    reducedMotion: enabled(params.get("reducedMotion")) || enabled(params.get("reduced-motion")),
  };
}

function moorPoint(id) {
  const position = BOAT_MOOR_POS[id];
  return position ? [position.x, position.y] : null;
}

// Sample a cubic into a fresh polyline; endpoints retain their exact chart anchors.
function bezier(start, control1, control2, end, steps = 32) {
  const points = [start];
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    points.push([0, 1].map(axis =>
      u ** 3 * start[axis] + 3 * u ** 2 * t * control1[axis]
      + 3 * u * t ** 2 * control2[axis] + t ** 3 * end[axis]));
  }
  points.push(end);
  return points;
}

// Interpolating curves preserve every gate waypoint, including its exact center.
function throughPoints(knots) {
  const result = [knots[0]];
  for (let i = 0; i < knots.length - 1; i++) {
    const previous = knots[Math.max(0, i - 1)];
    const start = knots[i];
    const end = knots[i + 1];
    const next = knots[Math.min(knots.length - 1, i + 2)];
    const control1 = start.map((v, axis) => v + (end[axis] - previous[axis]) / 6);
    const control2 = end.map((v, axis) => v - (next[axis] - start[axis]) / 6);
    result.push(...bezier(start, control1, control2, end, 16).slice(1));
  }
  return result;
}

function clampProgress(t) {
  return Number.isNaN(t) ? 0 : Math.max(0, Math.min(1, t));
}

function invertSmoothstep(s) {
  const clamped = clampProgress(s);
  return 0.5 - Math.sin(Math.asin(1 - 2 * clamped) / 3);
}

function arcFractionAtPoint(points, target) {
  let total = 0;
  let distAtTarget = 0;
  let bestDist = Infinity;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    const d = Math.hypot(points[i][0] - target[0], points[i][1] - target[1]);
    if (d < bestDist) {
      bestDist = d;
      distAtTarget = total;
    }
  }
  return total > 0 && bestDist < 1 ? distAtTarget / total : 0.44;
}

export function getVoyageWaypoints(fromId, choice, event, toId) {
  const start = moorPoint(fromId);
  const end = moorPoint(toId);
  const stationary = () => ({ points: start ? [start] : [], durationMs: 0, isWashback: false, impactProgress: null, impactPoint: null });
  if (!start || !end || fromId === "lamp" || !["left", "right"].includes(choice)) return stationary();
  if (event === "return") {
    const impactPoint = [940, 424];
    const points = throughPoints([
      start, [Math.max(start[0] + 100, 760), 550], [890, 515], [946, 466],
      impactPoint, [944, 502], [872, 578], [760, 620], end,
    ]);
    const impactProgress = invertSmoothstep(arcFractionAtPoint(points, impactPoint));
    return {
      points,
      durationMs: 1020, isWashback: true, impactProgress, impactPoint,
    };
  }
  if (choice === "right") {
    return {
      points: throughPoints([start, [820, 535], [948, 476], [940, 415], [906, 344], end]),
      durationMs: 920, isWashback: false, impactProgress: null, impactPoint: null,
    };
  }
  const curves = {
    dock: { controls: [[532, 611], [383, 574]], durationMs: 740 },
    anchor: { controls: [[306, 422], [325, 333]], durationMs: 620 },
    shoal: { controls: [[464, 245], [628, 222]], durationMs: 760 },
  };
  const curve = curves[fromId];
  if (!curve) return stationary();
  return {
    points: bezier(start, ...curve.controls, end),
    durationMs: curve.durationMs, isWashback: false, impactProgress: null, impactPoint: null,
  };
}

/** Sample by distance, ignoring zero-length segments. Angle uses canvas axes. */
export function samplePolyline(points, t) {
  if (!points.length) return { x: 0, y: 0, angleRad: 0, facingLeft: false };
  const segments = [];
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    const dx = points[i][0] - points[i - 1][0];
    const dy = points[i][1] - points[i - 1][1];
    const distance = Math.hypot(dx, dy);
    if (distance > 0) {
      segments.push({ start: points[i - 1], end: points[i], dx, dy, distance });
      length += distance;
    }
  }
  if (!segments.length) {
    return { x: points[0][0], y: points[0][1], angleRad: 0, facingLeft: false };
  }
  let remaining = clampProgress(t) * length;
  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    if (remaining <= segment.distance || i === segments.length - 1) {
      const fraction = Math.min(1, remaining / segment.distance);
      return {
        x: segment.start[0] + segment.dx * fraction,
        y: segment.start[1] + segment.dy * fraction,
        angleRad: Math.atan2(segment.dy, segment.dx), facingLeft: segment.dx < 0,
      };
    }
    remaining -= segment.distance;
  }
}

export function sampleVoyage(voyage, rawT) {
  const t = clampProgress(rawT);
  return samplePolyline(voyage.points, t * t * (3 - 2 * t));
}

export function getRoutePreviewPaths(state) {
  const legs = LEGS[state.at];
  if (!legs) return { leftPoints: [], rightPoints: [] };
  return {
    leftPoints: getVoyageWaypoints(state.at, "left", legs.left, legs.left).points,
    rightPoints: getVoyageWaypoints(state.at, "right", legs.right, legs.right).points,
  };
}

function distanceToPolyline(x, y, points, skipNearPoint = null, skipRadius = 0) {
  let distance = Infinity;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    const px = ax + t * dx;
    const py = ay + t * dy;
    if (skipNearPoint && Math.hypot(px - skipNearPoint[0], py - skipNearPoint[1]) < skipRadius) continue;
    distance = Math.min(distance, Math.hypot(x - px, y - py));
  }
  return distance;
}

/**
 * State-aware chart hit test: only currently reachable destinations & active route
 * curves trigger their matching leg; current or past nodes are safe no-ops.
 */
export function hitTestChartPoint(state, x, y, hitRadius = 56) {
  const legs = LEGS[state.at];
  if (!legs) return null;
  const currentPos = BOAT_MOOR_POS[state.at];
  if (currentPos && Math.hypot(x - currentPos.x, y - currentPos.y) < 42) return null;

  const leftTarget = legs.left;
  const radius = Math.max(48, hitRadius);
  const inLighthouse = Math.hypot(x - 692, y - 205) < 92 || Math.hypot(x - 692, y - 268) < 76;
  const inTideGate = Math.hypot(x - LANDMARKS.tideGate.gapX, y - LANDMARKS.tideGate.gapY) < Math.max(105, radius);

  // Reachable landmarks take priority; unreachable/past landmarks explicitly return null.
  if (inTideGate) return "right";
  if (inLighthouse) return leftTarget === "lamp" ? "left" : "right";
  for (const id of ["dock", "anchor", "shoal"]) {
    const place = PLACES[id];
    if (Math.hypot(x - place.x, y - place.y) < radius) {
      return leftTarget === id ? "left" : null;
    }
  }

  // Fallback: clicking directly along active dashed route lines (away from current mooring).
  const preview = getRoutePreviewPaths(state);
  const startPt = currentPos ? [currentPos.x, currentPos.y] : null;
  const leftDist = distanceToPolyline(x, y, preview.leftPoints, startPt, 46);
  const rightDist = distanceToPolyline(x, y, preview.rightPoints, startPt, 46);
  if (Math.min(leftDist, rightDist) < radius * 0.65) return leftDist < rightDist ? "left" : "right";
  return null;
}

/**
 * Hit-test visible HTML chart pills in client coordinates.
 * Reachable pills receive an effective >= minHitSize × minHitSize CSS px target;
 * unreachable pills block accidental pass-through within their tight bounds.
 * Returns { matched: true, choice: "left"|"right"|null } or { matched: false, choice: null }.
 */
export function hitTestChartPills(pills, clientX, clientY, minHitSize = 44) {
  let bestChoice = null;
  let bestDist = Infinity;
  for (const pill of pills) {
    if (!pill || !pill.visible || !pill.reachable || !pill.choice) continue;
    const cx = pill.left + pill.width / 2;
    const cy = pill.top + pill.height / 2;
    const halfW = Math.max(pill.width / 2, minHitSize / 2);
    const halfH = Math.max(pill.height / 2, minHitSize / 2);
    if (Math.abs(clientX - cx) <= halfW && Math.abs(clientY - cy) <= halfH) {
      const d = Math.hypot(clientX - cx, clientY - cy);
      if (d < bestDist) {
        bestDist = d;
        bestChoice = pill.choice;
      }
    }
  }
  if (bestChoice) return { matched: true, choice: bestChoice };
  for (const pill of pills) {
    if (!pill || !pill.visible || pill.reachable) continue;
    if (clientX >= pill.left && clientX <= pill.left + pill.width && clientY >= pill.top && clientY <= pill.top + pill.height) {
      return { matched: true, choice: null };
    }
  }
  return { matched: false, choice: null };
}

export function getChoiceCopy(state) {
  const arrived = state.at === "lamp";
  const high = state.tide === "high";
  const leftTitles = { dock: "沿内湾，去锚湾", anchor: "循浮标，过浅滩", shoal: "顺着灯光，去灯塔" };
  const checkpointName = PLACES[state.checkpoint]?.label ?? "码头";
  let notice = high ? "潮声正紧，先走内湾，或等潮水缓一缓。" : "潮水放低了声音，潮门的近路已经敞开。";
  if (state.event === "return") notice = `浪头把小船送回了${checkpointName}。别急，灯还亮着，再选一次就好。`;
  else if (state.event === "anchor") notice = "锚湾替你留住了落脚处。往后遇浪，也能回到这里。";
  else if (state.event === "shoal") notice = "浮标在雾里轻轻摇晃，前面就是灯塔的光。";
  else if (arrived) notice = "靠岸了。雾还在，灯光已经落在身旁。";
  return {
    leftTitle: arrived ? "已靠岸" : leftTitles[state.at] ?? "沿内湾前行",
    leftSub: arrived ? "让小船在灯下歇一会儿" : "水路绕一点，每一程都踏实",
    rightTitle: arrived ? "灯塔就在身旁" : "穿潮门，直抵灯塔",
    rightSub: arrived ? "这一程，已经走到了" : high ? `涨潮浪急，会被送回${checkpointName}` : "低潮水缓，顺流穿过潮门",
    tideBadge: high ? "涨潮 · 浪急" : "低潮 · 水缓",
    checkpointBadge: `落脚处 · ${checkpointName}`,
    notice,
    arrivalSummary: arrived
      ? `沿${state.routeTaken === "tide-gate" ? "潮门近路" : "内湾航路"}抵达灯塔。出航 ${state.sailed} 次，等潮 ${state.waited} 次，遇浪折返 ${state.returns} 次。每一程，都算数。`
      : "",
  };
}
