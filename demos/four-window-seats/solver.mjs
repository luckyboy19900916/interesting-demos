import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { BLANK, CAT_IDS, inspect, isSolved, UNIQUE_SOLUTION } from "./puzzle-core.mjs";

export function enumerateAllArrangements() {
  const arrangements = [];
  function visit(prefix, remaining) {
    if (remaining.length === 0) {
      arrangements.push(prefix);
      return;
    }
    remaining.forEach((id, index) => {
      visit([...prefix, id], [...remaining.slice(0, index), ...remaining.slice(index + 1)]);
    });
  }
  visit([], [BLANK, ...CAT_IDS]);
  return arrangements;
}

export function solvePuzzle() {
  const arrangements = enumerateAllArrangements();
  const solutions = arrangements.filter(isSolved);
  const breakdownByPassCount = { 0: 0, 1: 0, 2: 0, 3: 0 };
  for (const slots of arrangements) {
    const passCount = inspect(slots).filter((state) => state === "pass").length;
    breakdownByPassCount[passCount] += 1;
  }
  return {
    totalPermutations: arrangements.length,
    solutions,
    uniqueSolution: solutions.length === 1 ? solutions[0].slice() : null,
    isUnique: solutions.length === 1,
    breakdownByPassCount,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = solvePuzzle();
  assert.equal(result.totalPermutations, 24);
  assert.equal(result.solutions.length, 1);
  assert.deepEqual(result.uniqueSolution, ["·", "M", "D", "E"]);
  assert.deepEqual(result.uniqueSolution, UNIQUE_SOLUTION);
  console.log("D09《窗边的四个座位》验证通过");
  console.log(`全部排列：${result.totalPermutations}；唯一解：[${result.uniqueSolution.join(", ")}]`);
  console.log(`满足线索数 → 排列数：${Object.entries(result.breakdownByPassCount).map(([passes, count]) => `${passes} → ${count}`).join("；")}`);
}
