import assert from "node:assert/strict";
import {
  STAGE_WIDTH, STAGE_HEIGHT, PLACES, LANDMARKS, BOAT_MOOR_POS, LEGS,
  normalizeTide, createInitialState, act, applyStatePreset, parseUrlOptions,
  getVoyageWaypoints, samplePolyline, sampleVoyage, getRoutePreviewPaths, getChoiceCopy,
  hitTestChartPoint, hitTestChartPills,
} from "./harbour-core.mjs";

let passed = 0;
function test(name, run) {
  run();
  passed++;
  console.log(`✓ ${name}`);
}
function journey(...choices) {
  return choices.reduce(act, createInitialState());
}
function moor(id) {
  return [BOAT_MOOR_POS[id].x, BOAT_MOOR_POS[id].y];
}
function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≈ ${expected}`);
}

test("Initial state has exact defaults and zero counts", () => {
  assert.deepEqual(createInitialState(), {
    at: "dock", checkpoint: "dock", tide: "high", sailed: 0, waited: 0,
    returns: 0, event: "ready", lastFrom: null, lastChoice: null, routeTaken: null,
  });
});

test("Three safe inner-cove legs arrive with the anchor checkpoint", () => {
  assert.deepEqual(journey("left", "left", "left"), {
    at: "lamp", checkpoint: "anchor", tide: "high", sailed: 3, waited: 0,
    returns: 0, event: "lamp", lastFrom: "shoal", lastChoice: "left", routeTaken: "inner",
  });
});

test("Waiting once opens the tide-gate shortcut", () => {
  assert.deepEqual(journey("wait", "right"), applyStatePreset("arrived"));
});

test("High tide washes the boat back to dock", () => {
  assert.deepEqual(journey("right"), {
    ...createInitialState(), sailed: 1, returns: 1, event: "return", lastFrom: "dock", lastChoice: "right",
  });
});

test("High tide returns to the anchor checkpoint from anchor", () => {
  assert.deepEqual(journey("left", "right"), {
    ...applyStatePreset("anchor"), sailed: 2, returns: 1, event: "return", lastFrom: "anchor", lastChoice: "right",
  });
});

test("High tide returns from shoal to the saved anchor checkpoint", () => {
  assert.deepEqual(journey("left", "left", "right"), {
    ...applyStatePreset("anchor"), sailed: 3, returns: 1, event: "return", lastFrom: "shoal", lastChoice: "right",
  });
});

test("Full baseline acceptance journey has four sailings and two returns", () => {
  assert.deepEqual(journey("right", "left", "right", "wait", "right"), {
    at: "lamp", checkpoint: "anchor", tide: "low", sailed: 4, waited: 1,
    returns: 2, event: "lamp", lastFrom: "anchor", lastChoice: "right", routeTaken: "tide-gate",
  });
});

test("Arrival is terminal, and restart creates a fresh initial state", () => {
  const arrived = journey("wait", "right");
  for (const choice of ["left", "right", "wait", "unknown"]) assert.equal(act(arrived, choice), arrived);
  const first = createInitialState();
  const restarted = createInitialState();
  assert.notEqual(first, restarted);
  assert.deepEqual(restarted, first);
});

test("Tide normalization covers aliases, defaults, and unknown values", () => {
  for (const value of ["low", "ebb", "calm"]) assert.equal(normalizeTide(value), "low");
  for (const value of ["high", "flood", "surge", undefined, null, "unknown"]) assert.equal(normalizeTide(value), "high");
  assert.equal(createInitialState({ tide: "ebb" }).tide, "low");
  assert.equal(createInitialState({ tide: null }).tide, "high");
});

test("URL presets and reduced-motion query aliases are deterministic", () => {
  for (const preset of ["high", "flood", undefined, "unknown"]) assert.deepEqual(applyStatePreset(preset), createInitialState());
  for (const preset of ["low", "ebb"]) assert.deepEqual(applyStatePreset(preset), createInitialState({ tide: "low" }));
  assert.deepEqual(applyStatePreset("anchor"), journey("left"));
  assert.deepEqual(applyStatePreset("arrived"), journey("wait", "right"));
  assert.deepEqual(parseUrlOptions("?state=low&reducedMotion=1"), { preset: "low", reducedMotion: true });
  assert.deepEqual(parseUrlOptions("?state=arrived&reduced-motion=true"), { preset: "arrived", reducedMotion: true });
  assert.deepEqual(parseUrlOptions(""), { preset: "high", reducedMotion: false });
  assert.equal(parseUrlOptions("?reducedMotion=0&reduced-motion=false").reducedMotion, false);
});

test("Verified chart anchors, sprite dimensions, and graph stay exact", () => {
  assert.equal(STAGE_WIDTH, 1280);
  assert.equal(STAGE_HEIGHT, 720);
  assert.deepEqual(PLACES, {
    dock: { id: "dock", x: 640, y: 600, label: "码头", shortLabel: "码头" },
    anchor: { id: "anchor", x: 345, y: 464, label: "锚湾", shortLabel: "锚湾" },
    shoal: { id: "shoal", x: 394, y: 314, label: "浮标浅滩", shortLabel: "浮标" },
    lamp: { id: "lamp", x: 692, y: 268, label: "灯塔", shortLabel: "灯塔" },
  });
  assert.deepEqual(LANDMARKS, {
    lighthouse: { x: 692, y: 268, anchorX: 0.5, anchorY: 0.84, width: 320, height: 320 },
    tideGate: { x: 940, y: 415, anchorX: 0.5, anchorY: 0.56, width: 384, height: 256, gapX: 940, gapY: 415 },
    boatAnchor: { anchorX: 0.5, anchorY: 0.68, width: 160, height: 160 },
  });
  assert.deepEqual(BOAT_MOOR_POS, {
    dock: { x: 640, y: 600 }, anchor: { x: 345, y: 464 },
    shoal: { x: 394, y: 314 }, lamp: { x: 742, y: 294 },
  });
  assert.deepEqual(LEGS, {
    dock: { left: "anchor", right: "lamp" }, anchor: { left: "shoal", right: "lamp" }, shoal: { left: "lamp", right: "lamp" },
  });
});

test("Every voyage stays in bounds and uses exact boat mooring endpoints", () => {
  for (const from of Object.keys(LEGS)) {
    for (const [choice, target] of Object.entries(LEGS[from])) {
      const cases = [[target, target]];
      if (choice === "right") cases.push(["return", from === "dock" ? "dock" : "anchor"]);
      for (const [event, to] of cases) {
        const voyage = getVoyageWaypoints(from, choice, event, to);
        assert.deepEqual(voyage.points[0], moor(from));
        assert.deepEqual(voyage.points.at(-1), moor(to));
        for (const [x, y] of voyage.points) {
          assert.ok(Number.isFinite(x) && x >= 0 && x <= STAGE_WIDTH);
          assert.ok(Number.isFinite(y) && y >= 0 && y <= STAGE_HEIGHT);
        }
        if (event === "return") {
          assert.equal(voyage.durationMs, 1020);
          assert.equal(voyage.isWashback, true);
          assert.ok(voyage.impactProgress > 0 && voyage.impactProgress < 1);
          assert.deepEqual(voyage.impactPoint, [940, 424]);
          for (const point of [[946, 466], [940, 424]]) assert.ok(voyage.points.some(p => p[0] === point[0] && p[1] === point[1]));
          const impactPose = sampleVoyage(voyage, voyage.impactProgress);
          assert.ok(Math.hypot(impactPose.x - 940, impactPose.y - 424) < 0.5,
            `Expected washback impact for ${from} -> ${to} at (940,424), got (${impactPose.x.toFixed(2)},${impactPose.y.toFixed(2)})`);
        } else {
          assert.equal(voyage.isWashback, false);
          assert.equal(voyage.impactProgress, null);
          if (choice === "right") {
            assert.equal(voyage.durationMs, 920);
            const indices = [[948, 476], [940, 415], [906, 344]].map(point => voyage.points.findIndex(p => p[0] === point[0] && p[1] === point[1]));
            assert.ok(indices[0] > 0 && indices[1] > indices[0] && indices[2] > indices[1]);
          } else assert.ok(voyage.durationMs >= 620 && voyage.durationMs <= 760);
        }
        for (let i = 0; i <= 100; i++) {
          const pose = sampleVoyage(voyage, i / 100);
          assert.ok(pose.x >= 0 && pose.x <= STAGE_WIDTH && pose.y >= 0 && pose.y <= STAGE_HEIGHT);
          assert.ok(Number.isFinite(pose.angleRad));
        }
      }
    }
  }
});

test("Polyline sampling uses distance, clamps progress, and reports heading", () => {
  const points = [[0, 0], [0, 0], [30, 0], [30, 40]];
  assert.deepEqual(samplePolyline(points, 0), { x: 0, y: 0, angleRad: 0, facingLeft: false });
  const midway = samplePolyline(points, 0.5);
  close(midway.x, 30);
  close(midway.y, 5);
  close(midway.angleRad, Math.PI / 2);
  assert.equal(samplePolyline([[10, 0], [0, 0]], 0.5).facingLeft, true);
  assert.equal(samplePolyline(points, -1).x, 0);
  close(samplePolyline(points, 2).y, 40);
  assert.deepEqual(samplePolyline([], 0.5), { x: 0, y: 0, angleRad: 0, facingLeft: false });
  assert.deepEqual(samplePolyline([[2, 3], [2, 3]], 0.5), { x: 2, y: 3, angleRad: 0, facingLeft: false });
  const voyage = { points: [[0, 0], [100, 0]] };
  close(sampleVoyage(voyage, 0.25).x, 15.625);
  close(sampleVoyage(voyage, 0).x, 0);
  close(sampleVoyage(voyage, 1).x, 100);
});

test("Wait toggles tide, invalid choices do nothing, and input state stays immutable", () => {
  const initial = createInitialState();
  const waited = act(initial, "wait");
  assert.deepEqual(waited, { ...initial, tide: "low", waited: 1, event: "wait", lastFrom: "dock", lastChoice: "wait" });
  assert.equal(act(waited, "wait").tide, "high");
  assert.equal(act(initial, "unknown"), initial);
  const unknownLocation = Object.freeze({ ...initial, at: "unknown" });
  assert.equal(act(unknownLocation, "left"), unknownLocation);
  assert.deepEqual(initial, createInitialState());
  assert.throws(() => { initial.at = "lamp"; }, TypeError);
  assert.throws(() => { PLACES.lamp.x = 0; }, TypeError);
});

test("Route previews end at the next mooring and disappear on arrival", () => {
  for (const at of Object.keys(LEGS)) {
    const preview = getRoutePreviewPaths({ ...createInitialState(), at });
    for (const choice of ["left", "right"]) {
      const points = preview[`${choice}Points`];
      assert.deepEqual(points[0], moor(at));
      assert.deepEqual(points.at(-1), moor(LEGS[at][choice]));
    }
    preview.leftPoints[0][0] = -1;
    assert.deepEqual(getRoutePreviewPaths({ at }).leftPoints[0], moor(at));
  }
  assert.deepEqual(getRoutePreviewPaths(applyStatePreset("arrived")), { leftPoints: [], rightPoints: [] });
});

test("Chinese choice copy reflects tides, checkpoints, washback, and arrival counts", () => {
  const fields = ["leftTitle", "leftSub", "rightTitle", "rightSub", "tideBadge", "checkpointBadge", "notice", "arrivalSummary"];
  for (const state of [createInitialState(), journey("wait"), journey("left"), journey("left", "left"), journey("left", "right"), journey("wait", "right"), journey("left", "left", "left")]) {
    const copy = getChoiceCopy(state);
    assert.deepEqual(Object.keys(copy).sort(), [...fields].sort());
    for (const field of fields) assert.equal(typeof copy[field], "string");
    assert.match(copy.notice, /[\u4e00-\u9fff]/u);
  }
  assert.match(getChoiceCopy(journey("left", "right")).notice, /锚湾/);
  assert.match(getChoiceCopy(journey("wait", "right")).arrivalSummary, /出航 1 次，等潮 1 次，遇浪折返 0 次/);
  assert.match(getChoiceCopy(journey("left", "left", "left")).arrivalSummary, /内湾航路/);
  assert.equal(getChoiceCopy(createInitialState()).arrivalSummary, "");
});

test("State-aware chart hit testing only triggers reachable destinations", () => {
  const atDock = createInitialState();
  assert.equal(hitTestChartPoint(atDock, PLACES.anchor.x, PLACES.anchor.y), "left");
  assert.equal(hitTestChartPoint(atDock, LANDMARKS.tideGate.gapX, LANDMARKS.tideGate.gapY), "right");
  assert.equal(hitTestChartPoint(atDock, PLACES.lamp.x, 200), "right");
  assert.equal(hitTestChartPoint(atDock, PLACES.dock.x, PLACES.dock.y), null);
  assert.equal(hitTestChartPoint(atDock, PLACES.shoal.x, PLACES.shoal.y), null);

  const atAnchor = act(atDock, "left");
  assert.equal(hitTestChartPoint(atAnchor, PLACES.shoal.x, PLACES.shoal.y), "left");
  assert.equal(hitTestChartPoint(atAnchor, LANDMARKS.tideGate.gapX, LANDMARKS.tideGate.gapY), "right");
  assert.equal(hitTestChartPoint(atAnchor, PLACES.lamp.x, 200), "right");
  assert.equal(hitTestChartPoint(atAnchor, PLACES.anchor.x, PLACES.anchor.y), null);
  assert.equal(hitTestChartPoint(atAnchor, PLACES.dock.x, PLACES.dock.y), null);

  const atShoal = act(atAnchor, "left");
  assert.equal(hitTestChartPoint(atShoal, PLACES.lamp.x, 200), "left");
  assert.equal(hitTestChartPoint(atShoal, LANDMARKS.tideGate.gapX, LANDMARKS.tideGate.gapY), "right");
  assert.equal(hitTestChartPoint(atShoal, PLACES.shoal.x, PLACES.shoal.y), null);
  assert.equal(hitTestChartPoint(atShoal, PLACES.anchor.x, PLACES.anchor.y), null);
  assert.equal(hitTestChartPoint(atShoal, PLACES.dock.x, PLACES.dock.y), null);

  const arrived = applyStatePreset("arrived");
  assert.equal(hitTestChartPoint(arrived, PLACES.lamp.x, 200), null);
  assert.equal(hitTestChartPoint(arrived, LANDMARKS.tideGate.gapX, LANDMARKS.tideGate.gapY), null);
});

test("Visible reachable chart pills match >=44x44px hit targets and block unreachable pills", () => {
  const pills = [
    { visible: true, reachable: true, choice: "left", left: 120, top: 200, width: 64, height: 22 },
    { visible: true, reachable: true, choice: "right", left: 320, top: 210, width: 82, height: 22 },
    { visible: true, reachable: false, choice: null, left: 200, top: 320, width: 52, height: 22 },
    { visible: false, reachable: true, choice: "left", left: 40, top: 40, width: 50, height: 22 },
  ];
  // Center hits & 44x44 padded touch zone around reachable pills
  assert.deepEqual(hitTestChartPills(pills, 152, 211), { matched: true, choice: "left" });
  assert.deepEqual(hitTestChartPills(pills, 152, 211 + 21), { matched: true, choice: "left" });
  assert.deepEqual(hitTestChartPills(pills, 361, 221), { matched: true, choice: "right" });
  // Unreachable pill center returns matched:true, choice:null (no fallthrough)
  assert.deepEqual(hitTestChartPills(pills, 226, 331), { matched: true, choice: null });
  // Hidden pill does not match
  assert.deepEqual(hitTestChartPills(pills, 65, 51), { matched: false, choice: null });
  // Open sea misses pills so canvas fallback runs
  assert.deepEqual(hitTestChartPills(pills, 10, 10), { matched: false, choice: null });
});

console.log(`\n${passed}/${passed} tests passed (100%).`);
