/** Deterministic D09 model. Seat indices are zero-based throughout the API. */
export const STAGE_WIDTH = 1280;
export const STAGE_HEIGHT = 720;

// Verified against assets/d09/PROVENANCE.json and VISUAL-BIBLE-WAVE2.md.
export const SEATS = Object.freeze([
  { index: 0, x: 230, y: 560, fracX: 0.180, fracY: 0.778, label: "座位 1", shortLabel: "1 号座", isWindow: false },
  { index: 1, x: 514, y: 560, fracX: 0.402, fracY: 0.778, label: "2 · 窗边", shortLabel: "2 · 窗边", isWindow: true },
  { index: 2, x: 816, y: 560, fracX: 0.637, fracY: 0.778, label: "座位 3", shortLabel: "3 号座", isWindow: false },
  { index: 3, x: 1103, y: 560, fracX: 0.862, fracY: 0.778, label: "座位 4", shortLabel: "4 号座", isWindow: false },
]);

export const BLANK = "·";
export const CAT_IDS = Object.freeze(["M", "D", "E"]);
export const CHARACTERS = Object.freeze({
  M: { id: "M", name: "苔", en: "Moss", asset: "./assets/char-moss.png", anchorX: 0.50, anchorY: 0.92, accent: "#5a7d58", prop: "小蕨盆栽" },
  D: { id: "D", name: "沙丘", en: "Dune", asset: "./assets/char-dune.png", anchorX: 0.50, anchorY: 0.92, accent: "#c7853b", prop: "黄铜罗盘" },
  E: { id: "E", name: "回声", en: "Echo", asset: "./assets/char-echo.png", anchorX: 0.50, anchorY: 0.92, accent: "#4d5d7a", prop: "银色小铃" },
});
export const RULES = Object.freeze([
  { id: "moss-window", text: "苔只坐第 2 格的窗边。" },
  { id: "echo-right-dune", text: "回声坐在沙丘正右边，紧挨着。" },
  { id: "echo-apart-moss", text: "回声和苔之间至少隔一个座位。" },
]);
export const INDICATORS = Object.freeze({ wait: "待入座", pass: "满足", miss: "需调整" });
export const UNIQUE_SOLUTION = Object.freeze(["·", "M", "D", "E"]);

const PRESETS = Object.freeze({
  empty: Object.freeze([BLANK, BLANK, BLANK, BLANK]),
  partial: Object.freeze([BLANK, "M", BLANK, BLANK]),
  conflict: Object.freeze([BLANK, "M", "E", "D"]),
  solved: UNIQUE_SOLUTION,
});
const validSeat = (index) => Number.isInteger(index) && index >= 0 && index < 4;
const validCat = (id) => CAT_IDS.includes(id);
const sameSlots = (a, b) => a.every((id, index) => id === b[index]);

export function createEmptySlots() {
  return [BLANK, BLANK, BLANK, BLANK];
}

export function place(slots, active, dest) {
  if (!validSeat(dest) || !active || slots[dest] === active) return slots;
  const next = slots.slice();
  if (active !== BLANK) {
    const origin = slots.indexOf(active);
    if (origin !== -1) next[origin] = slots[dest];
  }
  next[dest] = active;
  return next;
}

export function swapSeats(slots, indexA, indexB) {
  if (!validSeat(indexA) || !validSeat(indexB) || indexA === indexB || slots[indexA] === slots[indexB]) return slots;
  const next = slots.slice();
  [next[indexA], next[indexB]] = [slots[indexB], slots[indexA]];
  return next;
}

export function liftFromSeat(slots, seatIndex) {
  if (!validSeat(seatIndex) || slots[seatIndex] === BLANK) return slots;
  const next = slots.slice();
  next[seatIndex] = BLANK;
  return next;
}

export function inspect(slots) {
  const moss = slots.indexOf("M");
  const echo = slots.indexOf("E");
  const dune = slots.indexOf("D");
  return [
    moss === -1 ? "wait" : moss === 1 ? "pass" : "miss",
    (echo === -1 || dune === -1) ? "wait" : echo === dune + 1 ? "pass" : "miss",
    (echo === -1 || moss === -1) ? "wait" : Math.abs(echo - moss) > 1 ? "pass" : "miss",
  ];
}

export function isSolved(slots) {
  return inspect(slots).every((state) => state === "pass");
}

export function getSeatedCount(slots) {
  return slots.filter((id) => id !== BLANK).length;
}

export function getUnseatedCats(slots) {
  return CAT_IDS.filter((id) => !slots.includes(id));
}

/** Unknown states fall back to empty. Camel-case motion flag takes precedence.
 * Flags accept bare/empty, 1, true, yes, on, or reduce; other values mean false.
 */
export function parseUrlOptions(searchString = "") {
  const params = new URLSearchParams(searchString);
  const requested = params.get("state");
  const state = Object.hasOwn(PRESETS, requested) ? requested : "empty";
  const motion = params.get("reducedMotion") ?? params.get("reduced-motion");
  const reducedMotion = motion !== null && ["", "1", "true", "yes", "on", "reduce"].includes(motion.trim().toLowerCase());
  return { state, reducedMotion };
}

function validateSlots(slots) {
  if (!Array.isArray(slots) || slots.length !== 4 ||
      !Array.from(slots).every((id) => id === BLANK || validCat(id)) ||
      CAT_IDS.some((id) => slots.filter((entry) => entry === id).length > 1)) {
    throw new TypeError("座位必须包含四格，每只猫最多出现一次。");
  }
}

function copyChange(change) {
  if (change === null) return null;
  return {
    ...change,
    ruleStates: change.ruleStates.slice(),
    prevRuleStates: change.prevRuleStates.slice(),
    newlySatisfied: change.newlySatisfied.slice(),
    newlyConflicted: change.newlyConflicted.slice(),
  };
}

function statusText(slots) {
  const states = inspect(slots);
  if (states.every((state) => state === "pass")) return "三条线索全部满足，座位安排正确！";
  return `已有 ${getSeatedCount(slots)} 只猫入座，${states.filter((state) => state === "pass").length} 条线索满足，${states.filter((state) => state === "miss").length} 条需调整。`;
}

/** Snapshots and returned descriptors are copies. No-ops never add undo steps.
 * Presets are undoable; clear/preset reset selection, other moves preserve it.
 * A blank placement is a lift; displacement is a place with displacedCat set.
 * Missing cats/seats in descriptors use null (never the blank token or -1).
 */
export function createPuzzleSession(initialSlots = createEmptySlots()) {
  validateSlots(initialSlots);
  let slots = initialSlots.slice();
  const history = [];
  let active = null;
  let lastChange = null;
  let announcement = `请选择一只猫，再选择座位。${statusText(slots)}`;

  function commit(next, details, message, { remember = true, resetActive = false, exactMessage = false } = {}) {
    if (next === slots || sameSlots(next, slots)) return null;
    const prevRuleStates = inspect(slots);
    if (remember) history.push(slots.slice());
    slots = next.slice();
    if (resetActive) active = null;
    const ruleStates = inspect(slots);
    lastChange = {
      movedCat: null, displacedCat: null, fromSeat: null, toSeat: null,
      ...details,
      ruleStates,
      prevRuleStates,
      newlySatisfied: ruleStates.flatMap((state, index) => state === "pass" && prevRuleStates[index] !== "pass" ? [index] : []),
      newlyConflicted: ruleStates.flatMap((state, index) => state === "miss" && prevRuleStates[index] !== "miss" ? [index] : []),
      solved: ruleStates.every((state) => state === "pass"),
    };
    announcement = exactMessage ? message : `${message}${statusText(slots)}`;
    return copyChange(lastChange);
  }

  return {
    select(id) {
      if (id !== null && id !== BLANK && !validCat(id)) return active;
      active = id;
      announcement = id === null ? "已取消选择。" : id === BLANK
        ? "已选择移回等候区，请选择要清空的座位。"
        : `已选择${CHARACTERS[id].name}，请选择座位。`;
      return active;
    },

    placeAt(dest, catId = active) {
      if (catId !== BLANK && !validCat(catId)) return null;
      const next = place(slots, catId, dest);
      if (next === slots) return null;
      const occupant = slots[dest];
      if (catId === BLANK) {
        return commit(next, { kind: "lift", movedCat: occupant, fromSeat: dest },
          `已将${CHARACTERS[occupant].name}从${SEATS[dest].label}移回等候区。`);
      }
      const origin = slots.indexOf(catId);
      const displacedCat = occupant === BLANK ? null : occupant;
      const isSwap = origin !== -1 && displacedCat !== null;
      let message = `已将${CHARACTERS[catId].name}放到${SEATS[dest].label}。`;
      if (isSwap) message = `已交换${CHARACTERS[catId].name}和${CHARACTERS[occupant].name}的座位。`;
      else if (displacedCat) message += `${CHARACTERS[occupant].name}已回到等候区。`;
      return commit(next, {
        kind: isSwap ? "swap" : "place", movedCat: catId, displacedCat,
        fromSeat: origin === -1 ? null : origin, toSeat: dest,
      }, message);
    },

    swap(seatA, seatB) {
      const next = swapSeats(slots, seatA, seatB);
      if (next === slots) return null;
      // For a cat/blank swap, report the cat's actual direction of travel.
      const fromSeat = slots[seatA] === BLANK ? seatB : seatA;
      const toSeat = fromSeat === seatA ? seatB : seatA;
      const movedCat = slots[fromSeat];
      const displacedCat = slots[toSeat] === BLANK ? null : slots[toSeat];
      return commit(next, { kind: "swap", movedCat, displacedCat, fromSeat, toSeat },
        `已交换${SEATS[seatA].label}和${SEATS[seatB].label}的内容。`);
    },

    lift(seatIndex) {
      const next = liftFromSeat(slots, seatIndex);
      if (next === slots) return null;
      const movedCat = slots[seatIndex];
      return commit(next, { kind: "lift", movedCat, fromSeat: seatIndex },
        `已将${CHARACTERS[movedCat].name}从${SEATS[seatIndex].label}移回等候区。`);
    },

    undo() {
      if (history.length === 0) return null;
      return commit(history.pop(), { kind: "undo" }, "已撤回上一步，恢复之前的座位安排。", { remember: false });
    },

    clear() {
      return commit(createEmptySlots(), { kind: "clear" }, "已清空座位。可以撤回这一步。",
        { resetActive: true, exactMessage: true });
    },

    applyPreset(preset) {
      if (!Object.hasOwn(PRESETS, preset)) return null;
      return commit(PRESETS[preset], { kind: "preset" }, "已载入预设座位。", { resetActive: true });
    },

    getSnapshot() {
      const ruleStates = inspect(slots);
      return {
        slots: slots.slice(), active, ruleStates,
        solved: ruleStates.every((state) => state === "pass"),
        seatedCount: getSeatedCount(slots), unseated: getUnseatedCats(slots),
        canUndo: history.length > 0, canClear: getSeatedCount(slots) > 0,
        announcement, lastChange: copyChange(lastChange),
      };
    },
  };
}
