import assert from "node:assert/strict";
import {
  GATES, GATE_RADIUS, BOUNDS, BASE_SPEED, BOOST_SPEED, STEER_SPEED,
  RETRY_BACKOFF, STAGE_WIDTH, STAGE_HEIGHT, GATE_SPRITE_SCALE_FACTOR,
  createFlightState, getCorrection, advanceFlight, projectPoint, projectGate, projectGlider,
  createFlightSession, computeAutopilotInput, parseUrlOptions,
} from "./flight-sim.mjs";

const DT = 1 / 60;
let passed = 0;
function test(name, run) {
  run();
  passed += 1;
  console.log(`PASS ${name}`);
}
function near(actual, expected, tolerance = 1e-12) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);
}
function runUntil(session, predicate, input = () => ({}), limit = 1800) {
  const events = [];
  for (let tick = 0; tick < limit; tick += 1) {
    if (predicate(session.getSnapshot())) return events;
    const { event } = session.step(input(session.flight), DT);
    if (event) events.push(event);
  }
  assert.fail(`Flight did not reach its target in ${limit} ticks (${session.phase})`);
}
function missedSession(mode = "soft") {
  const session = createFlightSession({ mode });
  session.startOrToggle();
  const events = runUntil(session, snapshot => snapshot.phase === "retry");
  assert.deepEqual(events.map(event => event.type), ["gate_pass", "gate_miss"]);
  return session;
}

for (const mode of ["soft", "flat"]) {
  test(`${mode} autopilot completes every gate without misses`, () => {
    const session = createFlightSession({ controlMode: mode });
    session.startOrToggle();
    const events = runUntil(session, snapshot => snapshot.phase === "done", computeAutopilotInput);
    const snapshot = session.getSnapshot();
    assert.equal(snapshot.gate, 4);
    assert.equal(snapshot.miss, 0);
    assert.equal(snapshot.phase, "done");
    assert.deepEqual(events.map(event => event.gateNumber), [1, 2, 3, 4]);
    assert.deepEqual(events.map(event => event.type), ["gate_pass", "gate_pass", "gate_pass", "course_complete"]);
    assert.equal(events.at(-1).misses, 0);
    assert.equal(snapshot.gateAccuracies.length, 4);
    assert.ok(snapshot.gateAccuracies.every(accuracy => accuracy > 0 && accuracy <= 1));
    assert.deepEqual(session.step({ dx: 1, boost: true }, DT).snapshot, snapshot);
    session.startOrToggle();
    assert.equal(session.phase, "done");
  });
}

test("zero-input soft flight misses Gate 2 and freezes for 120 ticks", () => {
  const session = missedSession();
  const snapshot = session.getSnapshot();
  assert.equal(snapshot.phase, "retry");
  assert.equal(snapshot.flight.z, 33);
  assert.equal(snapshot.gate, 1);
  assert.equal(snapshot.miss, 1);
  assert.ok(snapshot.correction.text.includes("右上"));
  assert.equal(snapshot.lastMissCorrection.text, "向右上调整");
  for (let tick = 0; tick < 120; tick += 1) {
    const result = session.step({ dx: 1, dy: 1, boost: true }, DT);
    assert.equal(result.event, null);
    assert.deepEqual(result.snapshot, snapshot);
  }
});

test("flat retry: steer right for 45 ticks, then coast through Gate 2", () => {
  const session = missedSession();
  session.setControlMode("flat");
  const recovery = session.retry();
  assert.equal(recovery.event.type, "recovery");
  assert.equal(recovery.event.gateNumber, 2);
  assert.equal(session.phase, "flying");
  for (let tick = 0; tick < 45; tick += 1) session.step({ dx: 1 }, DT);
  near(session.flight.x, 5.25);
  const events = runUntil(session, snapshot => snapshot.gate === 2);
  assert.equal(session.flight.miss, 1);
  assert.equal(session.phase, "flying");
  assert.equal(events.length, 1);
  assert.equal(events[0].type, "gate_pass");
  assert.ok(events[0].dist < GATE_RADIUS);
});

test("zero-input flat flight also freezes at z=33", () => {
  const session = missedSession("flat");
  const before = session.getSnapshot();
  assert.equal(before.flight.z, 33);
  assert.equal(before.gate, 1);
  assert.equal(before.miss, 1);
  for (let tick = 0; tick < 120; tick += 1) session.step({}, DT);
  assert.deepEqual(session.getSnapshot(), before);
});

test("pause freezes time and position; resume continues; restart preserves flat mode", () => {
  const session = createFlightSession({ mode: "flat" });
  session.startOrToggle();
  session.step({ dx: 1, dy: 0.5, boost: true }, DT);
  session.pause();
  const paused = session.getSnapshot();
  assert.equal(paused.phase, "paused");
  for (let tick = 0; tick < 120; tick += 1) session.step({ dx: -1 }, DT);
  assert.deepEqual(session.getSnapshot(), paused);
  session.resume();
  session.step({}, DT);
  near(session.flight.z, paused.flight.z + BASE_SPEED * DT);
  near(session.flight.elapsed, paused.flight.elapsed + DT);
  session.startOrToggle();
  assert.equal(session.phase, "paused");
  session.startOrToggle();
  assert.equal(session.phase, "flying");
  session.restart();
  const reset = session.getSnapshot();
  assert.equal(reset.controlMode, "flat");
  assert.equal(reset.phase, "ready");
  assert.equal(reset.gate, 0);
  assert.equal(reset.miss, 0);
  assert.equal(reset.flight.z, 0);
  assert.deepEqual(reset.flight, createFlightState());
  assert.deepEqual(reset.camera, { x: 0, y: 0 });
  assert.deepEqual(reset.visual, { bankAngle: 0, pitchAngle: 0, speedNorm: 0 });
  assert.deepEqual(reset.gateAccuracies, []);
  assert.equal(reset.lastEvent, null);
  assert.equal(reset.lastMissCorrection, null);
  assert.deepEqual(session.step({ boost: true }, DT).snapshot, reset);
});

test("projection centres gates and matches the measured sprite opening", () => {
  const projected = projectGate(GATES[0], 0, 0, 0);
  assert.equal(projected.x, 640);
  assert.equal(projected.y, 360);
  assert.equal(projected.innerRadiusPx, projected.perspective * GATE_RADIUS);
  assert.equal(projected.drawSize, projected.innerRadiusPx * 4.0);
  assert.equal(projected.drawSize * 0.25, projected.innerRadiusPx);
  const shifted = projectGate([6, 2, 43], 33, 1, 1);
  near(shifted.x - 640, shifted.perspective * 5);
  near(360 - shifted.y, shifted.perspective);
  const resized = projectGate(GATES[0], 0, 0, 0, 640, 360);
  assert.equal(resized.x, 320);
  assert.equal(resized.y, 180);
  assert.equal(resized.drawSize, projected.drawSize / 2);
});

test("URL parsing and all four deterministic presets", () => {
  assert.deepEqual(parseUrlOptions(""), { mode: "soft", state: "ready", reducedMotion: false });
  assert.deepEqual(parseUrlOptions("?mode=invalid&state=paused&reducedMotion=0"), { mode: "soft", state: "ready", reducedMotion: false });
  assert.equal(parseUrlOptions("?reduced-motion=1").reducedMotion, true);
  assert.equal(parseUrlOptions("?reducedMotion=1").reducedMotion, true);
  assert.equal(parseUrlOptions("?reducedMotion=0&reduced-motion=1").reducedMotion, true);
  const expected = {
    ready: { gate: 0, z: 0, x: 0, y: 0, miss: 0 },
    flying: { gate: 1, z: 26, x: 1.5, y: 0.4, miss: 0 },
    retry: { gate: 1, z: 33, x: 0, y: 0, miss: 1 },
    done: { gate: 4, z: 86, x: 1, y: 1, miss: 0 },
  };
  for (const [state, values] of Object.entries(expected)) {
    const options = parseUrlOptions(`?mode=flat&state=${state}&reducedMotion=1`);
    const session = createFlightSession(options);
    const snapshot = session.getSnapshot();
    assert.equal(snapshot.phase, state);
    assert.equal(snapshot.controlMode, "flat");
    assert.equal(snapshot.reducedMotion, true);
    for (const [key, value] of Object.entries(values)) assert.equal(snapshot.flight[key], value);
    if (state === "retry") assert.equal(snapshot.correction.text, "向右上调整");
    if (state === "done") {
      assert.equal(snapshot.distanceToGate, 0);
      assert.equal(snapshot.correction, null);
    }
    session.applyPreset("ready");
    assert.deepEqual(session.flight, createFlightState());
    session.applyPreset(options);
    assert.deepEqual(session.getSnapshot(), snapshot);
  }
  const session = createFlightSession({ state: "retry" });
  assert.equal(session.startOrToggle().event.type, "recovery");
  assert.equal(session.phase, "flying");
});

test("locked course constants, exact integration, clamped controls and bounds", () => {
  assert.deepEqual(GATES, [[0, 0, 22], [6, 2, 43], [-4, -2, 65], [1, 1, 86]]);
  assert.ok(Object.isFrozen(GATES));
  assert.deepEqual(BOUNDS, { minX: -13, maxX: 13, minY: -8, maxY: 8 });
  assert.ok(Object.isFrozen(BOUNDS));
  assert.deepEqual([GATE_RADIUS, BASE_SPEED, BOOST_SPEED, STEER_SPEED, RETRY_BACKOFF, STAGE_WIDTH, STAGE_HEIGHT, GATE_SPRITE_SCALE_FACTOR], [2.8, 9, 16, 7, 10, 1280, 720, 4]);
  const initial = createFlightState();
  const update = advanceFlight(initial, { dx: 2, dy: -2, boost: true }, DT);
  const velocity = STEER_SPEED * (1 - Math.exp(-5 * DT));
  near(update.state.vx, velocity);
  near(update.state.vy, -velocity);
  near(update.state.x, velocity * DT);
  near(update.state.y, -velocity * DT);
  assert.equal(update.state.z, BOOST_SPEED * DT);
  assert.equal(update.state.elapsed, DT);
  assert.equal(update.state.boost, true);
  assert.equal(update.speed, BOOST_SPEED);
  assert.equal(update.event, null);
  assert.deepEqual(initial, createFlightState());
  const flat = advanceFlight({ ...initial, x: 12.99, y: -7.99 }, { dx: 5, dy: -5 }, DT, "flat");
  assert.equal(flat.state.vx, 7);
  assert.equal(flat.state.vy, -7);
  assert.equal(flat.state.x, 13);
  assert.equal(flat.state.y, -8);
  assert.throws(() => advanceFlight(initial, {}, -1), RangeError);
  assert.throws(() => advanceFlight(initial, {}, NaN), RangeError);
});

test("strict hit radius, event payloads, retained miss position and reset velocity", () => {
  const crossing = { ...createFlightState(), z: 21.9 };
  const pass = advanceFlight(crossing, {}, DT, "flat");
  assert.deepEqual(pass.event, { type: "gate_pass", gateNumber: 1, totalGates: 4, dist: 0, accuracy: 1, offsetX: 0, offsetY: 0 });
  const edge = advanceFlight({ ...crossing, x: GATE_RADIUS }, {}, DT, "flat");
  assert.equal(edge.event.type, "gate_miss");
  assert.equal(edge.state.z, 12);
  assert.equal(edge.state.x, GATE_RADIUS);
  const miss = advanceFlight({ ...crossing, x: 5, y: -4, vx: 4, vy: -3 }, { dx: 1, dy: -1 }, DT);
  assert.equal(miss.state.vx, 0);
  assert.equal(miss.state.vy, 0);
  assert.ok(miss.state.x > 5);
  assert.ok(miss.state.y < -4);
  assert.equal(miss.event.offsetX, miss.state.x);
  assert.equal(miss.event.offsetY, miss.state.y);
  assert.deepEqual(miss.event.correction, getCorrection(0, 0, miss.state.x, miss.state.y));
  const complete = advanceFlight({ ...crossing, gate: 3, z: 85.9, x: 1, y: 1, miss: 2 }, {}, DT, "flat");
  assert.deepEqual(complete.event, { type: "course_complete", gateNumber: 4, totalGates: 4, dist: 0, accuracy: 1, misses: 2 });
});

test("correction directions, thresholds, screen angle and exact alignment", () => {
  const correction = getCorrection(6, 2, 0, 0);
  assert.equal(correction.text, "向右上调整");
  assert.equal(correction.angleRad, Math.atan2(-2, 6));
  assert.equal(getCorrection(-6, -2, 0, 0).text, "向左下调整");
  assert.equal(getCorrection(0.34, 4, 0, 0).horizontal, "");
  assert.equal(getCorrection(4, -0.34, 0, 0).vertical, "");
  assert.equal(getCorrection(0.35, 4, 0, 0).horizontal, "右");
  assert.equal(getCorrection(0, 0, 0, 0).text, "已对准");
  assert.equal(getCorrection(GATE_RADIUS, 0, 0, 0).aligned, false);
  assert.equal(getCorrection(GATE_RADIUS - 1e-6, 0, 0, 0).aligned, true);
});

test("camera follows exact mode response; snapshots are immutable; visuals are smooth", () => {
  for (const mode of ["soft", "flat"]) {
    const session = createFlightSession({ mode });
    const old = session.getSnapshot();
    session.startOrToggle();
    const { snapshot } = session.step({ dx: 1, dy: 1 }, DT);
    const follow = mode === "soft" ? 1 - Math.exp(-4 * DT) : 1;
    near(snapshot.camera.x, snapshot.flight.x * follow);
    near(snapshot.camera.y, snapshot.flight.y * follow);
    assert.ok(snapshot.visual.bankAngle < 0 && snapshot.visual.bankAngle > -1);
    assert.ok(snapshot.visual.pitchAngle > 0 && snapshot.visual.pitchAngle < 1);
    assert.ok(snapshot.visual.speedNorm > 0 && snapshot.visual.speedNorm < 1);
    assert.equal(old.flight.z, 0);
    assert.throws(() => { snapshot.flight.z = 999; }, TypeError);
    assert.throws(() => { snapshot.gateAccuracies.push(1); }, TypeError);
    assert.throws(() => session.setControlMode("invalid"), TypeError);
  }
  const reduced = createFlightSession({ reducedMotion: true, state: "flying" });
  reduced.step({ dx: 1, dy: 1 }, DT);
  assert.equal(reduced.visual.bankAngle, 0);
  assert.equal(reduced.visual.pitchAngle, 0);
});

test("soft-mode bank maneuver keeps visible gate opening and hitbox in exact 1:1 parity", () => {
  // Exact reproduction from Round 1 critique: 36 ticks right -> coast to 120 -> steer left.
  const session = createFlightSession({ mode: "soft" });
  session.startOrToggle();
  let lastBeforeCross = null;
  let crossEvent = null;
  for (let tick = 0; tick < 200; tick += 1) {
    const dx = tick < 36 ? 1 : tick < 120 ? 0 : -1;
    const prev = session.getSnapshot();
    const { event, snapshot } = session.step({ dx, dy: 0 }, DT);
    if (event) {
      lastBeforeCross = prev;
      crossEvent = event;
      break;
    }
  }
  assert.ok(crossEvent && crossEvent.type === "gate_pass", "Expected Gate 1 pass on right-then-left bank");
  const snap = session.getSnapshot();
  // Project gate and glider at the exact crossing plane (z = GATES[0][2]) using the same lagged camera.
  const atCrossing = { ...snap.flight, z: GATES[0][2] };
  const gateAtCross = projectGate(GATES[0], atCrossing.z, snap.camera.x, snap.camera.y);
  const gliderAtCross = projectGlider(atCrossing, snap.camera.x, snap.camera.y);
  const screenDist = Math.hypot(gliderAtCross.x - gateAtCross.x, gliderAtCross.y - gateAtCross.y);
  const worldDist = Math.hypot(atCrossing.x - GATES[0][0], atCrossing.y - GATES[0][1]);
  near(screenDist / gateAtCross.innerRadiusPx, worldDist / GATE_RADIUS, 1e-9);
  assert.ok(screenDist < gateAtCross.innerRadiusPx, "Glider must visibly sit inside the rendered gate opening on pass");
  // Also verify one frame before crossing both glider & gate stay cleanly on-screen and inside opening!
  const prevGate = projectGate(GATES[0], lastBeforeCross.flight.z, lastBeforeCross.camera.x, lastBeforeCross.camera.y);
  const prevGlider = projectGlider(lastBeforeCross.flight, lastBeforeCross.camera.x, lastBeforeCross.camera.y);
  assert.ok(prevGate.x > 0 && prevGate.x < STAGE_WIDTH, `Gate stayed on screen (${prevGate.x})`);
  assert.ok(Math.hypot(prevGlider.x - prevGate.x, prevGlider.y - prevGate.y) < prevGate.innerRadiusPx,
    "Pre-crossing glider visibly inside rendered gate opening");
});

console.log(`\n${passed}/${passed} tests passed (100%).`);
