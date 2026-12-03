/** Run with: node test-logic.mjs (Node built-ins only). */
import assert from 'node:assert/strict';
import {
  SHEET_W, SHEET_D, SHEET_HALF_X, SHEET_HALF_Z, WALK_LIMIT_X, WALK_LIMIT_Z,
  START_POS, HERO_POS, NEAR_POS, FAR_DIST, NEAR_DIST, WALK_SPEED, STEP_DISTANCE,
  MAX_DT, MAX_QUERY_DISTANCE, ORBIT_AZ_MIN, ORBIT_AZ_MAX, ORBIT_EL_MIN, ORBIT_EL_MAX,
  smoothstep, isPointOnPaper, clampToWalkable, distanceToHeron, desiredFoldNorm,
  computeHeronKinematics, getBoardwalkPlanks, isOnBoardwalk, REED_CLUSTERS,
  computeReedAngleDeg, CAMERA_VIEWS, clampOrbit, setOrbitOffset, createD07State,
  setClickTarget, walkToggle, toggleView, handleKeyDown, handleKeyUp, clearKeys,
  stepState,
} from './d07-logic.mjs';

let passed = 0;
let failed = 0;
function test(name, run) {
  try {
    run();
    passed++;
    console.log(`PASS ${name}`);
  } catch (error) {
    failed++;
    console.error(`FAIL ${name}\n${error.stack}`);
  }
}
function close(actual, expected, epsilon = 1e-10) {
  assert.ok(Math.abs(actual - expected) <= epsilon, `${actual} != ${expected} (±${epsilon})`);
}
const pose = state => computeHeronKinematics(state.foldNorm);
const snapshot = state => JSON.stringify({ ...state, keys: [...state.keys] });
const focused = { isStageFocused: true };
function ticks(state, count = 600, azimuth = 0) {
  return Array.from({ length: count }, () => stepState(state, 1 / 60, azimuth));
}
function assertPosition(state, position) {
  close(state.player.x, position[0]);
  close(state.player.z, position[1]);
}
function assertWalkBounds(state) {
  assert.ok(Math.abs(state.player.x) <= WALK_LIMIT_X);
  assert.ok(Math.abs(state.player.z) <= WALK_LIMIT_Z);
  assert.ok(isPointOnPaper(state.player.x, state.player.z));
}

test('folio dimensions, landmarks, and closed paper boundaries are exact', () => {
  assert.equal(SHEET_W, 10);
  assert.equal(SHEET_D, 6.4);
  assert.equal(SHEET_HALF_X, 5);
  assert.equal(SHEET_HALF_Z, 3.2);
  assert.equal(WALK_LIMIT_X, 4.45);
  assert.equal(WALK_LIMIT_Z, 2.65);
  assert.deepEqual(START_POS, [-3.6, 1.05]);
  assert.deepEqual(HERO_POS, [1.35, -0.58]);
  assert.deepEqual(NEAR_POS, [0.48, 0.12]);
  for (const x of [-5, 0, 5]) for (const z of [-3.2, 0, 3.2]) {
    assert.equal(isPointOnPaper(x, z), true);
  }
  for (const [x, z] of [[5.00001, 0], [-5.00001, 0], [0, 3.20001], [0, -3.20001], [NaN, 0], [Infinity, 0]]) {
    assert.equal(isPointOnPaper(x, z), false);
  }
  assert.deepEqual(clampToWalkable(99, -99), { x: 4.45, z: -2.65 });
  assert.deepEqual(clampToWalkable(-Infinity, Infinity), { x: -4.45, z: 2.65 });
  assert.deepEqual(clampToWalkable(0.4, -0.7), { x: 0.4, z: -0.7 });
});

test('distance and smoothstep endpoints, midpoint, and monotonicity', () => {
  close(distanceToHeron(...HERO_POS), 0);
  close(distanceToHeron(HERO_POS[0] + 3, HERO_POS[1] + 4), 5);
  close(distanceToHeron(...START_POS), Math.hypot(4.95, 1.63));
  assert.ok(distanceToHeron(...NEAR_POS) < 1.2);
  assert.equal(FAR_DIST, 3.65);
  assert.equal(NEAR_DIST, 1.20);
  assert.equal(desiredFoldNorm(100), 0);
  assert.equal(desiredFoldNorm(FAR_DIST), 0);
  assert.equal(desiredFoldNorm(NEAR_DIST), 1);
  assert.equal(desiredFoldNorm(-1), 1);
  close(desiredFoldNorm((FAR_DIST + NEAR_DIST) / 2), 0.5);
  assert.equal(smoothstep(-1), 0);
  assert.equal(smoothstep(2), 1);
  assert.equal(smoothstep(0.5), 0.5);
  let previous = 1;
  for (let distance = 0; distance <= 6; distance += 0.01) {
    const fold = desiredFoldNorm(distance);
    assert.ok(fold <= previous && fold >= 0 && fold <= 1);
    previous = fold;
  }
});

test('multi-hinge kinematics follow every formula and clamp inputs', () => {
  for (const fold of [0, 0.1, 0.12, 0.18, 0.26, 0.5, 0.67, 0.9, 0.94, 1]) {
    const actual = computeHeronKinematics(fold);
    assert.equal(actual.baseDeg, 3 + 85 * fold);
    close(actual.neckUnfurl, smoothstep((fold - 0.18) / 0.72));
    close(actual.wingSpread, smoothstep((fold - 0.26) / 0.68));
    close(actual.revealWarmth, smoothstep((fold - 0.12) / 0.55));
    assert.equal(actual.concealed, actual.baseDeg < 12);
    assert.equal(actual.bloomed, actual.baseDeg >= 80);
  }
  assert.deepEqual(computeHeronKinematics(-10), computeHeronKinematics(0));
  assert.deepEqual(computeHeronKinematics(10), computeHeronKinematics(1));
  assert.equal(computeHeronKinematics((12 - 3) / 85).concealed, false);
  assert.equal(computeHeronKinematics((80 - 3) / 85).bloomed, true);
});

test('16 gently curving planks cover the entrance and have rotated timber hit tests', () => {
  const planks = getBoardwalkPlanks();
  assert.equal(planks.length, 16);
  close(planks[0].x, -4.45);
  close(planks.at(-1).x, 0.25);
  close(planks.at(-1).z, 0.28);
  assert.equal(isOnBoardwalk(...START_POS), true);
  assert.equal(isOnBoardwalk(...NEAR_POS), false);
  assert.equal(isOnBoardwalk(3, 2), false);
  for (const [index, plank] of planks.entries()) {
    assert.equal(isOnBoardwalk(plank.x, plank.z), true);
    if (index) {
      assert.ok(plank.x > planks[index - 1].x);
      assert.ok(plank.z < planks[index - 1].z);
      assert.ok(Math.abs(plank.rotationY - planks[index - 1].rotationY) < 0.03);
    }
    const cos = Math.cos(plank.rotationY);
    const sin = Math.sin(plank.rotationY);
    for (const localX of [-plank.width / 2, plank.width / 2]) {
      for (const localZ of [-plank.depth / 2, plank.depth / 2]) {
        assert.equal(isPointOnPaper(
          plank.x + cos * localX + sin * localZ,
          plank.z - sin * localX + cos * localZ,
        ), true);
      }
    }
  }
  const plank = planks[8];
  const offsetPoint = distance => [
    plank.x + Math.sin(plank.rotationY) * distance,
    plank.z + Math.cos(plank.rotationY) * distance,
  ];
  assert.equal(isOnBoardwalk(...offsetPoint(plank.depth / 2 - 0.01)), true);
  assert.equal(isOnBoardwalk(...offsetPoint(plank.depth / 2 + 0.1)), false);
  planks[0].x = 100;
  assert.equal(getBoardwalkPlanks()[0].x, -4.45);
  assert.equal(isOnBoardwalk(-4.45, getBoardwalkPlanks()[0].z), true);
});

test('14 reeds frame the stage, cascade with proximity, and retain a poised horizon', () => {
  assert.equal(REED_CLUSTERS.length, 14);
  assert.equal(new Set(REED_CLUSTERS.map(cluster => cluster.id)).size, 14);
  for (const cluster of REED_CLUSTERS) {
    assert.equal(isPointOnPaper(cluster.x, cluster.z), true);
    assert.equal(isOnBoardwalk(cluster.x, cluster.z), false);
    assert.ok(distanceToHeron(cluster.x, cluster.z) > 1.2);
    assert.ok(cluster.height > 0);
    assert.ok(Object.isFrozen(cluster));
    if (cluster.kind === 'horizon') {
      const near = computeReedAngleDeg(cluster, cluster.x, cluster.z, 1);
      assert.ok(near >= 78 && near <= 86);
      assert.equal(computeReedAngleDeg(cluster, 100, 100, 0), near);
    } else {
      assert.equal(computeReedAngleDeg(cluster, 100, 100, 0), 16);
      assert.equal(computeReedAngleDeg(cluster, cluster.x, cluster.z, 0), 85);
      const halfway = computeReedAngleDeg(cluster, cluster.x + 1.55, cluster.z, 0);
      close(halfway, 50.5);
      const withBloom = computeReedAngleDeg(cluster, 100, 100, 1);
      assert.equal(withBloom, cluster.kind === 'hollow' ? 85 : 16);
      assert.ok(computeReedAngleDeg(cluster, 100, 100, 2) <= 85);
      assert.ok(computeReedAngleDeg(cluster, 100, 100, -1) >= 16);
    }
  }
});

test('camera presets have the requested directions and orbit limits', () => {
  assert.equal(CAMERA_VIEWS.path.viewIndex, 0);
  assert.equal(CAMERA_VIEWS.shore.viewIndex, 1);
  assert.ok(Math.sin(CAMERA_VIEWS.path.azimuth) < 0);
  assert.ok(Math.cos(CAMERA_VIEWS.path.azimuth) > 0);
  assert.ok(Math.sin(CAMERA_VIEWS.shore.azimuth) > 0);
  assert.ok(Math.cos(CAMERA_VIEWS.shore.azimuth) < 0);
  assert.ok(CAMERA_VIEWS.shore.elevation < CAMERA_VIEWS.path.elevation);
  for (const view of Object.values(CAMERA_VIEWS)) {
    assert.ok(view.distance > 0 && view.elevation > 0);
    assert.equal(view.lookTarget.length, 3);
    assert.ok(view.lookTarget.every(Number.isFinite));
    assert.ok(Object.isFrozen(view) && Object.isFrozen(view.lookTarget));
  }
  assert.deepEqual(clampOrbit(-99, 99), { orbitAz: -0.42, orbitEl: 0.20 });
  assert.deepEqual(clampOrbit(99, -99), { orbitAz: 0.42, orbitEl: -0.18 });
  assert.deepEqual(clampOrbit(0.1, -0.1), { orbitAz: 0.1, orbitEl: -0.1 });
  assert.equal(ORBIT_AZ_MIN, -0.42);
  assert.equal(ORBIT_AZ_MAX, 0.42);
  assert.equal(ORBIT_EL_MIN, -0.18);
  assert.equal(ORBIT_EL_MAX, 0.20);
});

test('far URL starts at exactly 3°, concealed, neck tucked, wings flush', () => {
  for (const query of ['', '?dist=far', '?dist=far&pose=near']) {
    const state = createD07State(query);
    assertPosition(state, START_POS);
    assert.equal(pose(state).baseDeg, 3.0);
    assert.equal(pose(state).concealed, true);
    assert.equal(pose(state).neckUnfurl, 0);
    assert.equal(pose(state).wingSpread, 0);
    assert.equal(pose(state).revealWarmth, 0);
    assert.equal(stepState(state, 1 / 60).bloomTriggered, false);
  }
});

test('both near URL hooks start at exactly 88° and full bloom without a startup chime', () => {
  for (const query of ['?dist=near', '?pose=near']) {
    const state = createD07State(query);
    assertPosition(state, NEAR_POS);
    assert.equal(pose(state).baseDeg, 88.0);
    assert.equal(pose(state).bloomed, true);
    assert.equal(pose(state).wingSpread, 1);
    assert.equal(pose(state).neckUnfurl, 1);
    assert.equal(pose(state).revealWarmth, 1);
    assert.ok(ticks(state, 10).every(event => !event.bloomTriggered && event.foldVelocity === 0));
  }
});

test('numeric distance, shore view, and reduced-motion query initialize immediately', () => {
  const state = createD07State('?dist=2.4&view=shore&reducedMotion=1');
  close(distanceToHeron(state.player.x, state.player.z), 2.4);
  assert.ok(pose(state).baseDeg > 15 && pose(state).baseDeg < 75);
  assert.equal(state.foldNorm, desiredFoldNorm(2.4));
  assert.equal(state.viewTarget, 1);
  assert.equal(state.viewBlend, 1);
  assert.equal(state.reducedMotion, true);
  assert.equal(stepState(state, 1 / 60).foldVelocity, 0);
});

test('numeric URLs preserve the HERO→START ray and clamp distance to walk bounds', () => {
  for (const distance of [0, 0.2, 1.2, 2.4, 3.65, 5.2, MAX_QUERY_DISTANCE]) {
    const state = createD07State(`?dist=${distance}`);
    close(distanceToHeron(state.player.x, state.player.z), distance);
    const dx = state.player.x - HERO_POS[0];
    const dz = state.player.z - HERO_POS[1];
    close(dx * (START_POS[1] - HERO_POS[1]) - dz * (START_POS[0] - HERO_POS[0]), 0);
    assertWalkBounds(state);
    assert.equal(state.foldNorm, desiredFoldNorm(distanceToHeron(state.player.x, state.player.z)));
  }
  assertPosition(createD07State('?dist=-5'), HERO_POS);
  const maximum = createD07State('?dist=1000');
  close(distanceToHeron(maximum.player.x, maximum.player.z), MAX_QUERY_DISTANCE);
  close(maximum.player.x, -WALK_LIMIT_X);
  assertWalkBounds(maximum);
});

test('query parsing handles encoding, invalid values, defaults, and system preference', () => {
  for (const query of ['?dist=', '?dist=nope', '?dist=Infinity', '?dist=NaN', '?unrelated=near']) {
    assertPosition(createD07State(query), START_POS);
  }
  close(distanceToHeron(...Object.values(createD07State('?dist=%202.4%20').player)), 2.4);
  assertPosition(createD07State('?dist=nope&pose=near'), NEAR_POS);
  for (const query of ['?reducedMotion=1', '?reducedMotion=true', '?reducedMotion=TRUE']) {
    assert.equal(createD07State(query).reducedMotion, true);
  }
  for (const query of ['', '?reducedMotion=0', '?reducedMotion=false', '?reducedMotion=no']) {
    assert.equal(createD07State(query).reducedMotion, false);
    assert.equal(createD07State(query, true).reducedMotion, true);
  }
  assert.equal(createD07State('?view=path').viewBlend, 0);
  assert.equal(createD07State('?view=unknown').viewTarget, 0);
});

test('off-paper clicks return the exact rejection and leave the entire state untouched', () => {
  for (const query of ['?dist=far', '?dist=2.4', '?dist=near&reducedMotion=1']) {
    const state = createD07State(query);
    setClickTarget(state, 1, 1);
    for (const [x, z] of [[5.2, 0], [0, -3.5], [-5.2, 0], [0, 3.5], [NaN, 0], [0, Infinity]]) {
      const before = snapshot(state);
      const player = state.player;
      const target = state.target;
      assert.deepEqual(setClickTarget(state, x, z), { accepted: false, offPaper: true });
      assert.equal(snapshot(state), before);
      assert.equal(state.player, player);
      assert.equal(state.target, target);
    }
  }
});

test('paper-edge clicks are accepted, clamp only the target, and walk smoothly', () => {
  const state = createD07State();
  const before = snapshot(state);
  assert.deepEqual(setClickTarget(state, 5, -3.2), { accepted: true, offPaper: false });
  assert.deepEqual(state.target, { x: WALK_LIMIT_X, z: -WALK_LIMIT_Z });
  assertPosition(state, START_POS);
  assert.equal(state.foldNorm, JSON.parse(before).foldNorm);
  stepState(state, 1 / 60, 0);
  close(Math.hypot(state.player.x - START_POS[0], state.player.z - START_POS[1]), WALK_SPEED / 60);
  ticks(state, 600);
  assertPosition(state, [WALK_LIMIT_X, -WALK_LIMIT_Z]);
  assert.equal(state.target, null);
  assertWalkBounds(state);
});

test('60Hz approach fully blooms, chimes once, reports crease speed, and settles exactly', () => {
  const state = createD07State('?dist=far');
  setClickTarget(state, ...NEAR_POS);
  assertPosition(state, START_POS);
  const events = ticks(state);
  assertPosition(state, NEAR_POS);
  assert.equal(pose(state).baseDeg, 88);
  assert.equal(events.filter(event => event.bloomTriggered).length, 1);
  assert.ok(events.some(event => event.foldVelocity > 0));
  assert.ok(events.slice(-60).every(event => event.foldVelocity === 0));
  assert.ok(events.some(event => event.stepEvent?.onBoardwalk));
  assert.equal(state.target, null);
  setClickTarget(state, ...START_POS);
  const returnEvents = ticks(state);
  assertPosition(state, START_POS);
  assert.equal(pose(state).baseDeg, 3);
  assert.equal(pose(state).concealed, true);
  assert.ok(returnEvents.some(event => event.foldVelocity < 0));
  assert.ok(returnEvents.slice(-60).every(event => event.foldVelocity === 0));
  assert.equal(returnEvents.filter(event => event.bloomTriggered).length, 0);
  setClickTarget(state, ...NEAR_POS);
  assert.equal(ticks(state).filter(event => event.bloomTriggered).length, 1);
});

test('crease velocity is the signed angular change per second', () => {
  const state = createD07State('?dist=2.4');
  setClickTarget(state, ...NEAR_POS);
  for (let index = 0; index < 180; index++) {
    const angle = pose(state).baseDeg;
    const event = stepState(state, 1 / 60);
    close(event.foldVelocity, (pose(state).baseDeg - angle) * 60, 1e-9);
    assert.equal(event.foldVelocity, state.foldVelocity);
    assert.ok(state.foldNorm >= 0 && state.foldNorm <= 1);
  }
});

test('bloom hysteresis requires a new excursion below 40° before another 80° crossing', () => {
  const state = createD07State('?reducedMotion=1');
  setClickTarget(state, ...NEAR_POS);
  assert.equal(stepState(state, 1 / 60).bloomTriggered, true);
  assert.equal(stepState(state, 1 / 60).bloomTriggered, false);
  setClickTarget(state, HERO_POS[0] - 2, HERO_POS[1]);
  assert.ok(pose(state).baseDeg > 40 && pose(state).baseDeg < 80);
  assert.equal(stepState(state, 1 / 60).bloomTriggered, false);
  setClickTarget(state, ...NEAR_POS);
  assert.equal(stepState(state, 1 / 60).bloomTriggered, false);
  setClickTarget(state, ...START_POS);
  assert.equal(stepState(state, 1 / 60).bloomTriggered, false);
  setClickTarget(state, ...NEAR_POS);
  assert.equal(stepState(state, 1 / 60).bloomTriggered, true);
  assert.ok(ticks(state, 120).every(event => !event.bloomTriggered));
});

test('focus and modifier guards are strict no-ops for both movement and view input', () => {
  const state = createD07State();
  setClickTarget(state, ...NEAR_POS);
  for (const options of [
    {}, { isStageFocused: false }, { ...focused, ctrlKey: true },
    { ...focused, metaKey: true }, { ...focused, altKey: true },
  ]) {
    for (const key of ['ArrowRight', 'v', 'w']) {
      const before = snapshot(state);
      assert.deepEqual(handleKeyDown(state, key, options), { handled: false });
      assert.equal(snapshot(state), before);
    }
  }
  const stationary = createD07State();
  handleKeyDown(stationary, 'ArrowRight', { isStageFocused: false });
  handleKeyDown(stationary, 'v', { isStageFocused: false });
  ticks(stationary, 60);
  assertPosition(stationary, START_POS);
  assert.equal(stationary.viewTarget, 0);
});

test('focused movement clears a click, V ignores repeat, and blur stops movement immediately', () => {
  const state = createD07State();
  setClickTarget(state, ...NEAR_POS);
  assert.deepEqual(handleKeyDown(state, 'ArrowRight', focused), { handled: true, action: 'move' });
  assert.equal(state.target, null);
  assert.ok(state.keys.has('arrowright'));
  stepState(state, 1 / 60, 0);
  assert.ok(state.player.x > START_POS[0]);
  assert.deepEqual(handleKeyDown(state, 'V', focused), { handled: true, action: 'toggleView' });
  assert.equal(state.viewTarget, 1);
  const beforeRepeat = snapshot(state);
  assert.deepEqual(handleKeyDown(state, 'v', { ...focused, repeat: true }), { handled: false });
  assert.equal(snapshot(state), beforeRepeat);
  assert.deepEqual(handleKeyDown(state, 'Escape', focused), { handled: false });
  clearKeys(state);
  assert.equal(state.keys.size, 0);
  const stopped = { ...state.player };
  ticks(state, 60, 0);
  assert.deepEqual(state.player, stopped);
  clearKeys(state); // Both blur handlers may fire; clearing twice is harmless.
  assert.deepEqual(handleKeyUp(state, 'ArrowRight'), { handled: false });
});

test('all WASD/arrow keys move camera-relatively, normalize diagonals, and release case-insensitively', () => {
  for (const [key, dx, dz] of [
    ['w', 0, -1], ['ArrowUp', 0, -1], ['s', 0, 1], ['ArrowDown', 0, 1],
    ['a', -1, 0], ['ArrowLeft', -1, 0], ['d', 1, 0], ['ArrowRight', 1, 0],
  ]) {
    const state = createD07State();
    handleKeyDown(state, key, focused);
    stepState(state, 1 / 60, 0);
    close(state.player.x - START_POS[0], dx * WALK_SPEED / 60);
    close(state.player.z - START_POS[1], dz * WALK_SPEED / 60);
    assert.deepEqual(handleKeyUp(state, key.toUpperCase()), { handled: true });
    assert.equal(state.keys.size, 0);
  }
  const diagonal = createD07State();
  for (const key of ['w', 'd', 'ArrowUp']) handleKeyDown(diagonal, key, focused);
  stepState(diagonal, 1 / 60, 0);
  close(Math.hypot(diagonal.player.x - START_POS[0], diagonal.player.z - START_POS[1]), WALK_SPEED / 60);
  const rotated = createD07State();
  handleKeyDown(rotated, 'w', focused);
  stepState(rotated, 1 / 60, Math.PI / 2);
  close(rotated.player.x - START_POS[0], -WALK_SPEED / 60);
  close(rotated.player.z, START_POS[1]);
  const opposing = createD07State();
  for (const key of ['w', 's', 'a', 'd']) handleKeyDown(opposing, key, focused);
  ticks(opposing, 60);
  assertPosition(opposing, START_POS);
});

test('movement stays within walk bounds and pushing a boundary emits no footsteps', () => {
  const state = createD07State();
  handleKeyDown(state, 'd', focused);
  ticks(state, 600, 0);
  assert.equal(state.player.x, WALK_LIMIT_X);
  assertWalkBounds(state);
  assert.ok(ticks(state, 60, 0).every(event => event.stepEvent === null));
  clearKeys(state);
  handleKeyDown(state, 's', focused);
  ticks(state, 600, 0);
  assert.equal(state.player.z, WALK_LIMIT_Z);
  assertWalkBounds(state);
});

test('footsteps measure real distance at 0.48 units and distinguish timber from marsh', () => {
  assert.equal(STEP_DISTANCE, 0.48);
  const state = createD07State();
  setClickTarget(state, 3.0, 2.0);
  const distance = Math.hypot(3 - START_POS[0], 2 - START_POS[1]);
  const events = ticks(state).filter(event => event.stepEvent).map(event => event.stepEvent);
  assert.equal(events.length, Math.floor(distance / STEP_DISTANCE));
  assert.ok(events.some(event => event.onBoardwalk));
  assert.ok(events.some(event => !event.onBoardwalk));
  assert.ok(events.every(event => typeof event.onBoardwalk === 'boolean'));
  assert.ok(ticks(state, 60).every(event => event.stepEvent === null));
});

test('normal walkToggle walks toward near, then returns to the entrance', () => {
  const state = createD07State();
  walkToggle(state);
  assertPosition(state, START_POS);
  assert.deepEqual(state.target, { x: NEAR_POS[0], z: NEAR_POS[1] });
  ticks(state);
  walkToggle(state);
  assert.deepEqual(state.target, { x: START_POS[0], z: START_POS[1] });
  ticks(state);
  assertPosition(state, START_POS);
  assert.equal(pose(state).baseDeg, 3);
});

test('reduced-motion clicks and walkToggle snap immediately with no prolonged animation', () => {
  const state = createD07State('?reducedMotion=true');
  setClickTarget(state, ...NEAR_POS);
  assertPosition(state, NEAR_POS);
  assert.equal(pose(state).baseDeg, 88);
  assert.equal(state.target, null);
  const first = stepState(state, 1 / 60);
  assert.equal(first.foldVelocity, 0);
  assert.equal(first.stepEvent, null);
  assert.equal(first.bloomTriggered, true);
  walkToggle(state);
  assertPosition(state, START_POS);
  assert.equal(pose(state).baseDeg, 3);
  assert.equal(stepState(state, 1 / 60).foldVelocity, 0);
  walkToggle(state);
  assertPosition(state, NEAR_POS);
  assert.equal(pose(state).baseDeg, 88);
  assert.equal(stepState(state, 1 / 60).foldVelocity, 0);
  assert.ok(ticks(state).every(event => event.foldVelocity === 0 && event.stepEvent === null));
  const keyboard = createD07State('?reducedMotion=1');
  handleKeyDown(keyboard, 'd', focused);
  const events = ticks(keyboard, 120, 0);
  assert.ok(events.every(event => event.foldVelocity === 0));
  assert.equal(keyboard.foldNorm, desiredFoldNorm(distanceToHeron(keyboard.player.x, keyboard.player.z)));
});

test('view changes damp smoothly, recenter orbit gently, and settle exactly', () => {
  const state = createD07State();
  setOrbitOffset(state, 2, -2);
  assert.equal(state.orbitAz, 0.42);
  assert.equal(state.orbitEl, -0.18);
  toggleView(state);
  assert.equal(state.viewTarget, 1);
  assert.equal(state.viewBlend, 0);
  assert.equal(state.orbitAz, 0.42);
  stepState(state, 1 / 60);
  assert.ok(state.viewBlend > 0 && state.viewBlend < 1);
  assert.ok(state.orbitAz > 0 && state.orbitAz < 0.42);
  assert.ok(state.orbitEl < 0 && state.orbitEl > -0.18);
  ticks(state, 240);
  assert.equal(state.viewBlend, 1);
  assert.equal(state.orbitAz, 0);
  assert.equal(state.orbitEl, 0);
  toggleView(state);
  ticks(state, 240);
  assert.equal(state.viewBlend, 0);
  toggleView(state);
  setOrbitOffset(state, 0.2, 0.1);
  ticks(state, 30);
  assert.equal(state.orbitAz, 0.2);
  assert.equal(state.orbitEl, 0.1);
  state.orbitAz = 99;
  state.orbitEl = -99;
  stepState(state, 1 / 60);
  assert.equal(state.orbitAz, ORBIT_AZ_MAX);
  assert.equal(state.orbitEl, ORBIT_EL_MIN);
});

test('reduced-motion view toggle snaps the view blend and orbit on both transitions', () => {
  const state = createD07State('?reducedMotion=1');
  setOrbitOffset(state, 0.4, 0.2);
  toggleView(state);
  assert.equal(state.viewTarget, 1);
  assert.equal(state.viewBlend, 1);
  assert.equal(state.orbitAz, 0);
  assert.equal(state.orbitEl, 0);
  toggleView(state);
  assert.equal(state.viewTarget, 0);
  assert.equal(state.viewBlend, 0);
});

test('dt is capped at 50ms; zero, negative, and nonfinite dt do not advance motion', () => {
  assert.equal(MAX_DT, 0.05);
  const first = createD07State();
  const second = createD07State();
  for (const state of [first, second]) {
    setClickTarget(state, ...NEAR_POS);
    toggleView(state);
  }
  assert.deepEqual(stepState(first, 10), stepState(second, 0.05));
  assert.equal(snapshot(first), snapshot(second));
  for (const dt of [0, -1, NaN, Infinity, -Infinity]) {
    const before = snapshot(first);
    const event = stepState(first, dt);
    assert.equal(snapshot(first), before);
    assert.deepEqual(event, { stepEvent: null, bloomTriggered: false, foldVelocity: 0 });
  }
});

test('variable frame durations remain bounded through repeated target reversals', () => {
  const state = createD07State();
  for (let frame = 0; frame < 1200; frame++) {
    if (frame % 120 === 0) setClickTarget(state, ...(frame % 240 === 0 ? NEAR_POS : START_POS));
    const event = stepState(state, [1 / 120, 1 / 60, 0.05, 0.2][frame % 4]);
    assertWalkBounds(state);
    assert.ok(Number.isFinite(event.foldVelocity));
    assert.ok(state.foldNorm >= 0 && state.foldNorm <= 1);
    assert.ok(state.viewBlend >= 0 && state.viewBlend <= 1);
  }
});

test('separate instances do not alias and identical inputs yield identical results', () => {
  const a = createD07State('?dist=2.4&view=shore');
  const b = createD07State('?dist=2.4&view=shore');
  const idle = createD07State();
  const beforeIdle = snapshot(idle);
  assert.notEqual(a.player, b.player);
  assert.notEqual(a.keys, b.keys);
  for (let frame = 0; frame < 600; frame++) {
    for (const state of [a, b]) {
      if (frame === 0) setClickTarget(state, ...NEAR_POS);
      if (frame === 120) toggleView(state);
      if (frame === 200) handleKeyDown(state, 's', focused);
      if (frame === 260) clearKeys(state);
      if (frame === 300) walkToggle(state);
    }
    assert.deepEqual(stepState(a, 1 / 60, 0.4), stepState(b, 1 / 60, 0.4));
    assert.equal(snapshot(a), snapshot(b));
  }
  assert.equal(snapshot(idle), beforeIdle);
  assert.ok(Object.isFrozen(START_POS) && Object.isFrozen(HERO_POS) && Object.isFrozen(NEAR_POS));
});

console.log(`\n${passed}/${passed + failed} tests PASS${failed ? `; ${failed} FAIL` : ' — 100% PASS'}`);
if (failed) process.exitCode = 1;
