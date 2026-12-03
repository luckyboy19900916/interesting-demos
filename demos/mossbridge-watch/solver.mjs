/** Exhaustive balance verification. Run: node solver.mjs */
import {
  PLINTHS, TOWER_TYPES, START_GOLD, START_LIFE, MAX_TOWERS,
  createState, placeTower, startBattle, step,
  runDeterministic, signature, analyzeDefeat,
} from './sim.mjs';

const types = Object.keys(TOWER_TYPES);
const cost = build => build.reduce((n, t) => n + TOWER_TYPES[t.type].cost, 0);
const multiset = build => build.map(t => t.type).sort().join('+');
const spatial = build => build.map(t => t.plinthId).sort((a, b) => a - b).join(',');
const label = build => build.map(t => `${t.plinthId}:${t.type}`).join(' / ') || 'idle';
const percent = (n, d) => `${(100 * n / d).toFixed(2)}%`;
function formations(size, start = 0, build = [], result = []) {
  if (!size) { if (cost(build) <= START_GOLD) result.push(build); return result; }
  for (let id = start; id <= PLINTHS.length - size; id++)
    for (const type of types) formations(size - 1, id + 1, [...build, { plinthId: id, type }], result);
  return result;
}
const results = [0, 1, 2, 3].map(n => formations(n).map(build => {
  const state = runDeterministic(build);
  return { build, state, won: state.status === 'won' };
}));
const triples = results[3], wins = triples.filter(r => r.won);
const perfect = wins.filter(r => r.state.life === START_LIFE);
const narrow = wins.filter(r => r.state.life > 0 && r.state.life < START_LIFE);
const winningMixes = new Set(wins.map(r => multiset(r.build)));
const winningSpaces = new Set(wins.map(r => spatial(r.build)));
const mono = triples.filter(r => new Set(r.build.map(t => t.type)).size === 1);

// Mulberry32: fixed, independent of platform and of the simulation.
function rng(seed) {
  return () => {
    let x = seed += 0x6D2B79F5;
    x = Math.imul(x ^ x >>> 15, x | 1);
    x ^= x + Math.imul(x ^ x >>> 7, x | 61);
    return ((x ^ x >>> 14) >>> 0) / 4294967296;
  };
}
function monteCarlo(mixed, seed, trials = 500) {
  const random = rng(seed);
  let count = 0;
  for (let i = 0; i < trials; i++) {
    const pool = results[mixed ? 1 + Math.floor(random() * MAX_TOWERS) : 3];
    const result = pool[Math.floor(random() * pool.length)];
    // Actually replay every sampled formation; exhaustive cached outcomes are cross-checked.
    const state = runDeterministic(result.build);
    if (state.status !== result.state.status || signature(state) !== signature(result.state)) throw new Error('Random bot replay mismatch');
    if (state.status === 'won') count++;
  }
  return { wins: count, trials, rate: count / trials };
}
const random3 = monteCarlo(false, 0xD10BEEF);
const randomMixed = monteCarlo(true, 0xD10CAFE);

// One replacement OR one move; unchanged towers must match both slot and archetype.
function oneSwap(a, b) {
  const removed = a.filter(t => !b.some(u => t.plinthId === u.plinthId && t.type === u.type));
  const added = b.filter(t => !a.some(u => t.plinthId === u.plinthId && t.type === u.type));
  return removed.length === 1 && added.length === 1 &&
    (removed[0].plinthId === added[0].plinthId || removed[0].type === added[0].type);
}
let lesson;
for (const loss of triples.filter(r => !r.won && (!r.build.some(t => t.type === 'ballista') || !r.build.some(t => t.type === 'lantern')))) {
  const win = wins.find(r => oneSwap(loss.build, r.build));
  if (win) { lesson = { loss, win }; break; }
}
function replayParity(result) {
  if (!result) return false;
  const a = runDeterministic(result.build), b = runDeterministic(result.build);
  return signature(a) === signature(b) && JSON.stringify(a.eventCounts) === JSON.stringify(b.eventCounts) &&
    JSON.stringify(a.breaches) === JSON.stringify(b.breaches);
}
const checks = [];
const check = (name, pass, detail) => checks.push({ name, pass: !!pass, detail });
const starterMixes = [
  ['archer', 'lantern', 'ballista'], ['archer', 'archer', 'ballista'],
  ['archer', 'lantern', 'lantern'], ['lantern', 'lantern', 'ballista'],
  ['archer', 'ballista', 'ballista'],
];
check('Starting budget and tower cap', START_GOLD >= 195 && START_GOLD <= 215 &&
  START_LIFE === 5 && MAX_TOWERS === 3 &&
  starterMixes.every(mix => mix.reduce((n, t) => n + TOWER_TYPES[t].cost, 0) <= START_GOLD) &&
  3 * TOWER_TYPES.ballista.cost > START_GOLD &&
  4 * Math.min(...types.map(t => TOWER_TYPES[t].cost)) > START_GOLD,
  'Five starter mixes affordable; 3 ballistas and any 4 towers unaffordable');
for (const n of [0, 1, 2]) {
  const won = results[n].filter(r => r.won).length;
  check(`${n}-tower formations never win`, results[n].length === [1,15,90][n] && won === 0, `${won}/${results[n].length}`);
}
const legalTypeTriples = types.flatMap(a => types.flatMap(b => types.map(c => [a, b, c])))
  .filter(mix => mix.reduce((n, t) => n + TOWER_TYPES[t].cost, 0) <= START_GOLD).length;
const spatialTriples = PLINTHS.length * (PLINTHS.length - 1) * (PLINTHS.length - 2) / 6;
const allTripleCount = spatialTriples * types.length ** 3;
check('All legal triples enumerated', triples.length === spatialTriples * legalTypeTriples &&
  new Set(triples.map(r => label(r.build))).size === triples.length,
  `${triples.length}/${allTripleCount} (${allTripleCount - triples.length} over budget)`);
check('Legal triple win rate strictly 10–28%', wins.length / triples.length > 0.10 && wins.length / triples.length < 0.28, `${wins.length}/${triples.length} = ${percent(wins.length, triples.length)}`);
check('Mono-archetype builds never win', mono.every(r => !r.won), `${mono.filter(r => r.won).length}/${mono.length}`);
check('At least three winning type multisets', winningMixes.size >= 3, [...winningMixes].join(', ') || 'none');
check('Every archetype wins AND wins perfectly', types.every(t => wins.some(r => r.build.some(p => p.type === t)) && perfect.some(r => r.build.some(p => p.type === t))), `${perfect.length} perfect formations`);
check('At least five winning spatial triples', winningSpaces.size >= 5, `${winningSpaces.size}/10: ${[...winningSpaces].join(' | ')}`);
check('No mandatory plinth', wins.length > 0 && PLINTHS.every(p => wins.some(r => !r.build.some(t => t.plinthId === p.id))), PLINTHS.map(p => `${p.id}: ${wins.filter(r => r.build.some(t => t.plinthId === p.id)).length}/${wins.length}`).join(', '));
check('At least three perfect wins', perfect.length >= 3, String(perfect.length));
check('At least five narrow wins', narrow.length >= 5, String(narrow.length));
check('500-trial random triples win 10–28%', random3.rate > 0.10 && random3.rate < 0.28, `${random3.wins}/500 = ${percent(random3.wins, 500)}`);
check('500-trial mixed-size random wins <22%', randomMixed.rate < 0.22, `${randomMixed.wins}/500 = ${percent(randomMixed.wins, 500)}`);
check('Monte Carlo agrees with exhaustive rate', Math.abs(random3.rate - wins.length / triples.length) < 0.06, `difference ${(100 * Math.abs(random3.rate - wins.length / triples.length)).toFixed(2)} percentage points`);
check('Winning replay parity', replayParity(wins[0]), 'state signature, event counts, breaches');
check('Losing replay parity', replayParity(triples.find(r => !r.won)), 'state signature, event counts, breaches');
check('Single-tower-swap learnability', !!lesson, lesson ? `${label(lesson.loss.build)} → ${label(lesson.win.build)}` : 'no one-swap recovery');
check('Solver selects a winning build', wins.length > 0 && runDeterministic(wins[0].build).status === 'won', wins.length ? '100% (deterministic selection)' : '0%');

// Causal feedback checks: analyzeDefeat() must NEVER recommend a losing swap when a 1-swap win exists,
// and Lantern towers must track genuine causal markBonusDamage (zero magic constants).
const demoLoss = runDeterministic([{ plinthId: 0, type: 'archer' }, { plinthId: 1, type: 'archer' }, { plinthId: 2, type: 'ballista' }]);
const demoAdvice = analyzeDefeat(demoLoss);
const applySwap = (build, swap) => [
  ...build.filter(t => t.plinthId !== swap.fromPlinthId),
  { plinthId: swap.toPlinthId, type: swap.toType },
];
const demoSwapRes = demoAdvice.recommendedSwap ? runDeterministic(applySwap(
  [{ plinthId: 0, type: 'archer' }, { plinthId: 1, type: 'archer' }, { plinthId: 2, type: 'ballista' }],
  demoAdvice.recommendedSwap,
)) : null;
check('Defeat advice verified-win swap on 0A/1A/2B',
  !!demoAdvice.recommendedSwap?.verifiedWin && demoSwapRes?.status === 'won' && demoSwapRes.life >= 1,
  demoAdvice.recommendedSwap
    ? `${demoAdvice.recommendedSwap.fromPlinthId}:${demoAdvice.recommendedSwap.fromType} → ${demoAdvice.recommendedSwap.toPlinthId}:${demoAdvice.recommendedSwap.toType} (won ${demoSwapRes.life}/${START_LIFE})`
    : 'missing recommendedSwap');

let verifiedSwapMatches = 0, verifiedSwapTotal = 0, falseRecommendations = 0;
for (const loss of triples.filter(r => !r.won)) {
  const advice = analyzeDefeat(loss.state);
  const hasOneSwapWin = wins.some(w => {
    const removed = loss.build.filter(t => !w.build.some(u => u.plinthId === t.plinthId && u.type === t.type));
    const added = w.build.filter(t => !loss.build.some(u => u.plinthId === t.plinthId && u.type === t.type));
    return removed.length === 1 && added.length === 1;
  });
  if (hasOneSwapWin) {
    verifiedSwapTotal++;
    if (advice.recommendedSwap?.verifiedWin) {
      const after = runDeterministic(applySwap(loss.build, advice.recommendedSwap));
      if (after.status === 'won' && after.life === advice.recommendedSwap.projectedLife) verifiedSwapMatches++;
      else falseRecommendations++;
    } else falseRecommendations++;
  } else if (advice.recommendedSwap !== null) {
    falseRecommendations++;
  }
}
check('Exhaustive defeat-advice soundness (all 175 losses)',
  falseRecommendations === 0 && verifiedSwapMatches === verifiedSwapTotal && verifiedSwapTotal > 0,
  `${verifiedSwapMatches}/${verifiedSwapTotal} 1-swap recoverable losses return verified wins; ${falseRecommendations} false recommendations`);

const markSample = runDeterministic([{ plinthId: 0, type: 'archer' }, { plinthId: 1, type: 'lantern' }, { plinthId: 2, type: 'ballista' }]);
const sampleLantern = markSample.towers.find(t => t.type === 'lantern');
check('Causal markBonusDamage attribution on Lantern',
  sampleLantern && sampleLantern.marksApplied > 0 && sampleLantern.markBonusDamage > 0,
  sampleLantern ? `lantern direct=${Math.round(sampleLantern.damage)}, markBonus=${Math.round(sampleLantern.markBonusDamage)}, marks=${sampleLantern.marksApplied}` : 'no lantern');

// Exact sum-conservation check: sum(tower.damage + tower.markBonusDamage) === sum(hit.damage) with zero double-counting.
function checkDamageConservation(build) {
  const s = createState();
  for (const p of build) placeTower(s, p.plinthId, p.type);
  startBattle(s);
  let hitTotal = 0;
  while (s.status === 'battle') {
    for (const ev of step(s)) if (ev.kind === 'hit') hitTotal += ev.damage;
  }
  const attributed = s.towers.reduce((sum, t) => sum + t.damage + t.markBonusDamage, 0);
  return { hitTotal, attributed, diff: Math.abs(hitTotal - attributed) };
}
const consA = checkDamageConservation([{ plinthId: 0, type: 'archer' }, { plinthId: 1, type: 'lantern' }, { plinthId: 2, type: 'ballista' }]);
const consB = checkDamageConservation([{ plinthId: 0, type: 'lantern' }, { plinthId: 3, type: 'lantern' }, { plinthId: 4, type: 'ballista' }]);
check('Exact damage conservation (zero double-counting)',
  consA.diff < 0.05 && consB.diff < 0.05,
  `0A/1L/2B sum=${consA.attributed.toFixed(1)} vs hit=${consA.hitTotal.toFixed(1)} (diff ${consA.diff.toFixed(4)}); 0L/3L/4B sum=${consB.attributed.toFixed(1)} vs hit=${consB.hitTotal.toFixed(1)}`);

console.log('D10《苔桥守望》 — exhaustive balance report');
console.log(`Budget ${START_GOLD} · life ${START_LIFE} · max towers ${MAX_TOWERS}\n`);
for (const c of checks) console.log(`${c.pass ? 'PASS' : 'FAIL'}  ${c.name}\n      ${c.detail}`);
if (wins.length) {
  console.log('\nWinning multisets (wins / legal; perfect):');
  for (const mix of [...new Set(triples.map(r => multiset(r.build)))].sort()) {
    const pool = triples.filter(r => multiset(r.build) === mix), won = pool.filter(r => r.won);
    console.log(`  ${mix}: ${won.length}/${pool.length}; ${won.filter(r => r.state.life === START_LIFE).length} perfect`);
  }
  console.log(`\nExample perfect: ${perfect.length ? label(perfect[0].build) : 'none'}`);
  console.log(`Example narrow:  ${narrow.length ? `${label(narrow[0].build)} (${narrow[0].state.life}/${START_LIFE})` : 'none'}`);
}
const failures = checks.filter(c => !c.pass);
console.log(`\n${failures.length ? `FAILED: ${failures.length}/${checks.length} constraints` : `ALL ${checks.length} CONSTRAINTS PASS`}`);
process.exitCode = failures.length ? 1 : 0;
