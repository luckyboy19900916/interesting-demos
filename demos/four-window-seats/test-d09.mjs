import assert from "node:assert/strict";
import test from "node:test";
import {
  STAGE_WIDTH, STAGE_HEIGHT, SEATS, BLANK, CAT_IDS, CHARACTERS,
  RULES, INDICATORS, UNIQUE_SOLUTION, createEmptySlots, place, swapSeats,
  liftFromSeat, inspect, isSolved, getSeatedCount, getUnseatedCats,
  parseUrlOptions, createPuzzleSession,
} from "./puzzle-core.mjs";
import { enumerateAllArrangements, solvePuzzle } from "./solver.mjs";

const EMPTY = ["·", "·", "·", "·"];
const CONFLICT = ["·", "M", "E", "D"];
const SOLVED = ["·", "M", "D", "E"];
const WAIT = ["wait", "wait", "wait"];
const PASS = ["pass", "pass", "pass"];
const MISS = ["pass", "miss", "miss"];

test("all 24 distinct permutations prove the exact unique solution", () => {
  const arrangements = enumerateAllArrangements();
  assert.equal(arrangements.length, 24);
  assert.equal(new Set(arrangements.map((slots) => slots.join(""))).size, 24);
  for (const slots of arrangements) assert.deepEqual(slots.slice().sort(), [BLANK, ...CAT_IDS].sort());
  // Independent rule oracle avoids proving the solver using its own predicate.
  const oracle = arrangements.filter((slots) => slots[1] === "M" &&
    slots.indexOf("E") === slots.indexOf("D") + 1 &&
    Math.abs(slots.indexOf("E") - slots.indexOf("M")) >= 2);
  assert.deepEqual(oracle, [SOLVED]);
  const result = solvePuzzle();
  assert.equal(result.totalPermutations, 24);
  assert.equal(result.solutions.length, 1);
  assert.deepEqual(result.solutions, oracle);
  assert.deepEqual(result.uniqueSolution, SOLVED);
  assert.equal(result.isUnique, true);
  const expectedBreakdown = { 0: 0, 1: 0, 2: 0, 3: 0 };
  for (const slots of arrangements) {
    const count = Number(slots[1] === "M") + Number(slots.indexOf("E") === slots.indexOf("D") + 1) +
      Number(Math.abs(slots.indexOf("E") - slots.indexOf("M")) >= 2);
    expectedBreakdown[count] += 1;
  }
  assert.deepEqual(result.breakdownByPassCount, expectedBreakdown);
  assert.equal(Object.values(result.breakdownByPassCount).reduce((sum, count) => sum + count), 24);
});

test("initial session is empty, waiting, and has no undo or clear", () => {
  const snapshot = createPuzzleSession().getSnapshot();
  assert.deepEqual(snapshot.slots, EMPTY);
  assert.deepEqual(snapshot.ruleStates, WAIT);
  assert.equal(snapshot.canUndo, false);
  assert.equal(snapshot.canClear, false);
  assert.equal(snapshot.solved, false);
  assert.equal(snapshot.active, null);
  assert.equal(snapshot.lastChange, null);
  assert.equal(snapshot.seatedCount, 0);
  assert.deepEqual(snapshot.unseated, CAT_IDS);
  assert.match(snapshot.announcement, /请选择一只猫/);
});

test("Moss in seat 0 conflicts only with the window rule", () => {
  const session = createPuzzleSession();
  session.select("M");
  const change = session.placeAt(0);
  assert.deepEqual(session.getSnapshot().ruleStates, ["miss", "wait", "wait"]);
  assert.equal(change.kind, "place");
  assert.equal(change.movedCat, "M");
  assert.equal(change.fromSeat, null);
  assert.equal(change.toSeat, 0);
  assert.deepEqual(change.newlyConflicted, [0]);
});

test("conflict → direct swap → undo → swap → clear → undo restores solved", () => {
  const session = createPuzzleSession();
  session.placeAt(2, "E");
  session.placeAt(3, "D");
  session.placeAt(1, "M");
  assert.deepEqual(session.getSnapshot().slots, CONFLICT);
  assert.deepEqual(session.getSnapshot().ruleStates, MISS);
  assert.equal(session.getSnapshot().seatedCount, 3);
  const change = session.swap(2, 3);
  assert.equal(change.kind, "swap");
  assert.equal(change.movedCat, "E");
  assert.equal(change.displacedCat, "D");
  assert.equal(change.fromSeat, 2);
  assert.equal(change.toSeat, 3);
  assert.deepEqual(change.prevRuleStates, MISS);
  assert.deepEqual(change.ruleStates, PASS);
  assert.deepEqual(change.newlySatisfied, [1, 2]);
  assert.deepEqual(change.newlyConflicted, []);
  assert.equal(change.solved, true);
  assert.deepEqual(session.getSnapshot().slots, SOLVED);
  assert.equal(session.getSnapshot().solved, true);
  assert.match(session.getSnapshot().announcement, /全部满足/);
  const undone = session.undo();
  assert.equal(undone.kind, "undo");
  assert.deepEqual(undone.newlyConflicted, [1, 2]);
  assert.deepEqual(session.getSnapshot().slots, CONFLICT);
  assert.deepEqual(session.getSnapshot().ruleStates, MISS);
  assert.equal(session.getSnapshot().solved, false);
  session.swap(2, 3);
  session.select("M");
  const cleared = session.clear();
  assert.equal(cleared.kind, "clear");
  const empty = session.getSnapshot();
  assert.deepEqual(empty.slots, EMPTY);
  assert.deepEqual(empty.ruleStates, WAIT);
  assert.equal(empty.canUndo, true);
  assert.equal(empty.canClear, false);
  assert.equal(empty.active, null);
  assert.equal(empty.announcement, "已清空座位。可以撤回这一步。");
  session.undo();
  assert.deepEqual(session.getSnapshot().slots, SOLVED);
  assert.deepEqual(session.getSnapshot().ruleStates, PASS);
  assert.equal(session.getSnapshot().solved, true);
});

test("unseated cat displaces occupant into tray, with an exact undo", () => {
  const session = createPuzzleSession([BLANK, "M", BLANK, BLANK]);
  const change = session.placeAt(1, "E");
  assert.equal(change.kind, "place");
  assert.equal(change.movedCat, "E");
  assert.equal(change.displacedCat, "M");
  assert.equal(change.fromSeat, null);
  assert.deepEqual(session.getSnapshot().slots, [BLANK, "E", BLANK, BLANK]);
  assert.deepEqual(session.getSnapshot().unseated, ["M", "D"]);
  assert.equal(session.getSnapshot().seatedCount, 1);
  assert.match(session.getSnapshot().announcement, /苔已回到等候区/);
  session.undo();
  assert.deepEqual(session.getSnapshot().slots, [BLANK, "M", BLANK, BLANK]);
});

test("lift returns a cat to the tray and is undoable", () => {
  const session = createPuzzleSession(SOLVED);
  const change = session.lift(3);
  assert.equal(change.kind, "lift");
  assert.equal(change.movedCat, "E");
  assert.equal(change.fromSeat, 3);
  assert.equal(change.toSeat, null);
  assert.deepEqual(session.getSnapshot().unseated, ["E"]);
  assert.deepEqual(session.getSnapshot().ruleStates, ["pass", "wait", "wait"]);
  session.undo();
  assert.deepEqual(session.getSnapshot().slots, SOLVED);
});

test("cat placement swaps seated cats; blank placement clears a seat", () => {
  const session = createPuzzleSession(CONFLICT);
  assert.equal(session.placeAt(3, "E").kind, "swap");
  assert.deepEqual(session.getSnapshot().slots, SOLVED);
  session.select(BLANK);
  const change = session.placeAt(1);
  assert.equal(change.kind, "lift");
  assert.equal(change.movedCat, "M");
  assert.deepEqual(session.getSnapshot().unseated, ["M"]);
  session.undo();
  assert.deepEqual(session.getSnapshot().slots, SOLVED);
});

test("moving a seated cat to blank preserves everyone and reports direction", () => {
  const session = createPuzzleSession(SOLVED);
  const moved = session.placeAt(0, "M");
  assert.equal(moved.kind, "place");
  assert.equal(moved.fromSeat, 1);
  assert.equal(moved.toSeat, 0);
  assert.equal(moved.displacedCat, null);
  assert.deepEqual(session.getSnapshot().slots, ["M", BLANK, "D", "E"]);
  const swapped = session.swap(1, 0);
  assert.equal(swapped.movedCat, "M");
  assert.equal(swapped.fromSeat, 0);
  assert.equal(swapped.toSeat, 1);
  assert.deepEqual(session.getSnapshot().slots, SOLVED);
});

test("URL presets produce their specified slots and rule states", () => {
  const cases = [
    ["empty", EMPTY, WAIT],
    ["partial", [BLANK, "M", BLANK, BLANK], ["pass", "wait", "wait"]],
    ["conflict", CONFLICT, MISS],
    ["solved", SOLVED, PASS],
  ];
  for (const [name, expectedSlots, states] of cases) {
    const options = parseUrlOptions(`?state=${name}`);
    assert.equal(options.state, name);
    const session = createPuzzleSession();
    session.applyPreset(options.state);
    assert.deepEqual(session.getSnapshot().slots, expectedSlots);
    assert.deepEqual(session.getSnapshot().ruleStates, states);
    assert.equal(session.getSnapshot().solved, name === "solved");
  }
  const session = createPuzzleSession(SOLVED);
  assert.equal(session.applyPreset("partial").kind, "preset");
  session.undo();
  assert.deepEqual(session.getSnapshot().slots, SOLVED);
});

test("URL flags support both spellings, defaults, false values, and precedence", () => {
  assert.deepEqual(parseUrlOptions(), { state: "empty", reducedMotion: false });
  assert.equal(parseUrlOptions("?state=unknown").state, "empty");
  assert.equal(parseUrlOptions("?state=__proto__").state, "empty");
  for (const key of ["reducedMotion", "reduced-motion"]) {
    for (const value of ["", "1", "true", "TRUE", "yes", "on", "reduce"]) {
      assert.equal(parseUrlOptions(`?${key}=${value}`).reducedMotion, true);
    }
    for (const value of ["0", "false", "no", "off", "unknown"]) {
      assert.equal(parseUrlOptions(`${key}=${value}`).reducedMotion, false);
    }
  }
  assert.equal(parseUrlOptions("?reducedMotion=false&reduced-motion=true").reducedMotion, false);
});

test("stage, measured cushions, characters, rules, and labels match contract", () => {
  assert.equal(STAGE_WIDTH, 1280);
  assert.equal(STAGE_HEIGHT, 720);
  assert.deepEqual(SEATS.map((seat) => seat.x), [230, 514, 816, 1103]);
  assert.deepEqual(SEATS.map((seat) => seat.fracX), [0.180, 0.402, 0.637, 0.862]);
  assert.deepEqual(SEATS.map((seat) => seat.index), [0, 1, 2, 3]);
  assert.ok(SEATS.every((seat) => seat.y === 560 && seat.fracY === 0.778));
  assert.deepEqual(SEATS.map((seat) => seat.isWindow), [false, true, false, false]);
  assert.deepEqual(SEATS.map((seat) => seat.label), ["座位 1", "2 · 窗边", "座位 3", "座位 4"]);
  assert.deepEqual(SEATS.map((seat) => seat.shortLabel), ["1 号座", "2 · 窗边", "3 号座", "4 号座"]);
  assert.deepEqual(CAT_IDS, ["M", "D", "E"]);
  assert.deepEqual(CHARACTERS, {
    M: { id: "M", name: "苔", en: "Moss", asset: "./assets/char-moss.png", anchorX: 0.50, anchorY: 0.92, accent: "#5a7d58", prop: "小蕨盆栽" },
    D: { id: "D", name: "沙丘", en: "Dune", asset: "./assets/char-dune.png", anchorX: 0.50, anchorY: 0.92, accent: "#c7853b", prop: "黄铜罗盘" },
    E: { id: "E", name: "回声", en: "Echo", asset: "./assets/char-echo.png", anchorX: 0.50, anchorY: 0.92, accent: "#4d5d7a", prop: "银色小铃" },
  });
  assert.deepEqual(RULES, [
    { id: "moss-window", text: "苔只坐第 2 格的窗边。" },
    { id: "echo-right-dune", text: "回声坐在沙丘正右边，紧挨着。" },
    { id: "echo-apart-moss", text: "回声和苔之间至少隔一个座位。" },
  ]);
  assert.deepEqual(INDICATORS, { wait: "待入座", pass: "满足", miss: "需调整" });
  assert.deepEqual(UNIQUE_SOLUTION, SOLVED);
  for (const constant of [SEATS, CAT_IDS, CHARACTERS, RULES, INDICATORS, UNIQUE_SOLUTION]) assert.ok(Object.isFrozen(constant));
});

test("pure helpers preserve inputs and no-op reference identity", () => {
  const slots = Object.freeze(SOLVED.slice());
  assert.notEqual(createEmptySlots(), createEmptySlots());
  assert.deepEqual(createEmptySlots(), EMPTY);
  assert.equal(place(slots, null, 0), slots);
  assert.equal(place(slots, "M", 1), slots);
  assert.equal(place(slots, BLANK, 0), slots);
  assert.equal(swapSeats(slots, 1, 1), slots);
  assert.equal(swapSeats(EMPTY, 0, 3), EMPTY);
  assert.equal(liftFromSeat(slots, 0), slots);
  for (const index of [-1, 4, 0.5, NaN, Infinity, "1", null, undefined]) {
    assert.equal(place(slots, "M", index), slots);
    assert.equal(swapSeats(slots, index, 1), slots);
    assert.equal(swapSeats(slots, 1, index), slots);
    assert.equal(liftFromSeat(slots, index), slots);
  }
  assert.deepEqual(place(slots, "M", 2), [BLANK, "D", "M", "E"]);
  assert.deepEqual(swapSeats(slots, 2, 3), CONFLICT);
  assert.deepEqual(liftFromSeat(slots, 1), [BLANK, BLANK, "D", "E"]);
  assert.deepEqual(slots, SOLVED);
});

test("session no-ops and invalid actions do not alter state or history", () => {
  const session = createPuzzleSession();
  const before = session.getSnapshot();
  assert.equal(session.undo(), null);
  assert.equal(session.clear(), null);
  assert.equal(session.placeAt(1), null);
  assert.equal(session.placeAt(1, "unknown"), null);
  assert.equal(session.select("unknown"), null);
  assert.equal(session.swap(0, 1), null);
  assert.equal(session.lift(0), null);
  assert.equal(session.applyPreset("__proto__"), null);
  assert.deepEqual(session.getSnapshot(), before);
  session.placeAt(1, "M");
  const seated = session.getSnapshot();
  assert.equal(session.placeAt(1, "M"), null);
  assert.equal(session.placeAt(4, "M"), null);
  assert.equal(session.swap(-1, 1), null);
  assert.equal(session.lift(4), null);
  assert.deepEqual(session.getSnapshot(), seated);
  session.undo();
  assert.deepEqual(session.getSnapshot().slots, EMPTY);
  assert.equal(session.getSnapshot().canUndo, false);
});

test("snapshots, descriptors, and initial arrays cannot mutate session history", () => {
  const initial = SOLVED.slice();
  const session = createPuzzleSession(initial);
  initial[1] = BLANK;
  const change = session.swap(2, 3);
  change.ruleStates[0] = "wait";
  change.newlyConflicted.push(0);
  const snapshot = session.getSnapshot();
  snapshot.slots.fill(BLANK);
  snapshot.unseated.push("M");
  snapshot.ruleStates.fill("wait");
  snapshot.lastChange.prevRuleStates.fill("wait");
  assert.deepEqual(session.getSnapshot().slots, CONFLICT);
  assert.deepEqual(session.getSnapshot().lastChange.ruleStates, MISS);
  assert.deepEqual(session.getSnapshot().lastChange.prevRuleStates, PASS);
  assert.deepEqual(session.getSnapshot().lastChange.newlyConflicted, [1, 2]);
  session.undo();
  assert.deepEqual(session.getSnapshot().slots, SOLVED);
  for (const invalid of [[], ["M", "M", BLANK, BLANK], ["X", BLANK, BLANK, BLANK], Array(4), null]) {
    assert.throws(() => createPuzzleSession(invalid), TypeError);
  }
});

test("every reachable partial arrangement agrees with independent rule checks", () => {
  const states = new Map();
  for (const full of enumerateAllArrangements()) {
    for (let mask = 0; mask < 8; mask += 1) {
      const partial = full.map((id) => id !== BLANK && (mask & (1 << CAT_IDS.indexOf(id))) ? id : BLANK);
      states.set(partial.join(""), partial);
    }
  }
  assert.equal(states.size, 73); // 1 empty + 12 single + 36 pairs + 24 full.
  for (const slots of states.values()) {
    const position = Object.fromEntries(CAT_IDS.map((id) => [id, slots.indexOf(id)]));
    const expected = [
      position.M < 0 ? "wait" : position.M === 1 ? "pass" : "miss",
      position.E < 0 || position.D < 0 ? "wait" : position.E - position.D === 1 ? "pass" : "miss",
      position.E < 0 || position.M < 0 ? "wait" : Math.abs(position.E - position.M) >= 2 ? "pass" : "miss",
    ];
    assert.deepEqual(inspect(slots), expected);
    assert.equal(isSolved(slots), expected.every((state) => state === "pass"));
    assert.equal(getSeatedCount(slots), CAT_IDS.filter((id) => slots.includes(id)).length);
    assert.deepEqual(getUnseatedCats(slots), CAT_IDS.filter((id) => !slots.includes(id)));
    // Every legal cat/blank placement must preserve uniqueness and undo exactly.
    for (const cat of [BLANK, ...CAT_IDS]) {
      for (let dest = 0; dest < 4; dest += 1) {
        const session = createPuzzleSession(slots);
        const change = session.placeAt(dest, cat);
        const after = session.getSnapshot();
        assert.equal(after.slots.length, 4);
        for (const id of CAT_IDS) assert.ok(after.slots.filter((entry) => entry === id).length <= 1);
        if (change) {
          assert.equal(after.slots[dest], cat);
          assert.equal(after.canUndo, true);
          session.undo();
          assert.deepEqual(session.getSnapshot().slots, slots);
          assert.equal(session.getSnapshot().canUndo, false);
        } else {
          assert.deepEqual(after.slots, slots);
          assert.equal(after.canUndo, false);
        }
      }
    }
  }
});
