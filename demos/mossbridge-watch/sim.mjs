/** D10《苔桥守望》 — browser/Node portable, deterministic 60 Hz simulation. */
export const MAP_W = 1280, MAP_H = 720, TICK_HZ = 60;
export const START_GOLD = 205, START_LIFE = 5, MAX_TOWERS = 3;
export const WAYPOINTS = [[0,210],[255,210],[255,515],[470,515],[470,315],[610,298],[750,315],[750,195],[990,195],[990,485],[1205,485]];
export const GATE_POS = [1215, 485];
export const PLINTHS = [
  { id: 0, name: '西林崖台', en: 'West Glade', x: 145, y: 360 },
  { id: 1, name: '苔湾石墩', en: 'Moss Cove', x: 362, y: 378 },
  { id: 2, name: '断桥北岬', en: 'Bridge Watch', x: 610, y: 178 },
  { id: 3, name: '东岭古台', en: 'East Ridge', x: 870, y: 338 },
  { id: 4, name: '城前高垒', en: 'Gatehouse Bastion', x: 1095, y: 345 },
];
// Reload and flight times are integer ticks. Damage is resolved on impact.
export const TOWER_TYPES = {
  archer: { name: '苔弓哨塔', cost: 55, range: 210, reload: 27, flight: 10, damage: 13, wispBonus: 1.6 },
  lantern: { name: '雾灯神龛', cost: 60, range: 205, reload: 78, flight: 12, damage: 10, splash: 72, slow: 0.4, duration: 108, amplification: 1.35 },
  ballista: { name: '城门重弩', cost: 75, range: 275, reload: 112, flight: 8, damage: 58, ramCrit: 1.75, markCrit: 1.3 },
};
export const ENEMY_TYPES = {
  wisp: { name: '沼雾灵', hp: 62, speed: 132, armor: 0, gateDmg: 1 },
  stalker: { name: '苔影潜行者', hp: 145, speed: 92, armor: 5, gateDmg: 1 },
  ram: { name: '古石冲车', hp: 890, speed: 60, armor: 10, gateDmg: 2 },
};
const towerDefinition = type => Object.prototype.hasOwnProperty.call(TOWER_TYPES, type) ? TOWER_TYPES[type] : null;
// Each pair is [enemy type, tick offset within wave]; gaps create pack/rest/sprint pacing.
export const WAVES = [
  { name: '雾泽先遣', spawns: [['wisp',0],['wisp',45],['stalker',130],['wisp',180],['stalker',250],['wisp',300]] },
  { name: '苔桥合围', spawns: [['stalker',0],['stalker',50],['ram',130],['wisp',240],['wisp',270],['stalker',350],['wisp',460]] },
  { name: '铁冲压境', spawns: [['ram',0],['stalker',50],['ram',120],['stalker',170],['stalker',220],['wisp',390],['wisp',420],['wisp',450]] },
];

const segments = WAYPOINTS.slice(1).map((b, i) => {
  const a = WAYPOINTS[i], length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return { a, b, length, angle: Math.atan2(b[1] - a[1], b[0] - a[0]) };
});
export const PATH_TOTAL = segments.reduce((sum, s) => sum + s.length, 0);
function pathSegment(d) {
  d = Math.max(0, Math.min(PATH_TOTAL, Number.isFinite(d) ? d : 0));
  for (const s of segments) {
    if (d <= s.length) return [s, d / s.length];
    d -= s.length;
  }
  return [segments[segments.length - 1], 1];
}
export function pointAt(d) {
  const [s, t] = pathSegment(d);
  return [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t];
}
export function angleAt(d) { return pathSegment(d)[0].angle; }
export function inRange(plinthId, towerType, x, y) {
  const p = Number.isInteger(plinthId) ? PLINTHS[plinthId] : null, t = towerDefinition(towerType);
  return !!p && !!t && (x - p.x) ** 2 + (y - p.y) ** 2 <= t.range ** 2;
}

/** towers: [{plinthId, type}]; optional previewSlot: {plinthId, type}, replacing that slot.
 * a/b are [x,y] endpoints. count includes preview; preview means it covers this segment.
 * synergy means a lantern and a different archetype cover the same road segment. */
export function sampleRoadCoverage(towers = [], previewSlot = null) {
  const previewValid = previewSlot && Number.isInteger(previewSlot.plinthId) &&
    PLINTHS[previewSlot.plinthId] && towerDefinition(previewSlot.type);
  const formation = towers.filter(t => !previewValid || t.plinthId !== previewSlot.plinthId);
  if (previewValid) {
    const replacing = towers.some(t => t.plinthId === previewSlot.plinthId);
    if (replacing || towers.length < MAX_TOWERS) formation.push(previewSlot);
  }
  const result = [];
  for (const s of segments) {
    const n = Math.ceil(s.length / 12);
    for (let i = 0; i < n; i++) {
      const at = t => [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t];
      const a = at(i / n), b = at((i + 1) / n), mid = at((i + 0.5) / n);
      const covering = formation.filter(t => inRange(t.plinthId, t.type, ...mid));
      const hasSlow = covering.some(t => t.type === 'lantern');
      result.push({ a, b, count: covering.length, hasSlow,
        preview: !!previewValid && covering.includes(previewSlot),
        synergy: hasSlow && covering.some(t => t.type !== 'lantern') });
    }
  }
  return result;
}

export function createState() {
  return { tick: 0, status: 'planning', gold: START_GOLD, life: START_LIFE,
    towers: [], enemies: [], projectiles: [], breaches: [], wave: 0,
    totalEnemies: WAVES.reduce((n, w) => n + w.spawns.length, 0),
    spawned: 0, kills: 0, nextEnemyId: 1, nextProjectileId: 1,
    waveStartTick: 0, spawnIndex: 0, nextWaveTick: null };
}
export function placeTower(state, plinthId, type) {
  const def = towerDefinition(type);
  if (state.status !== 'planning' || !Number.isInteger(plinthId) || !PLINTHS[plinthId] || !def ||
      state.towers.length >= MAX_TOWERS || state.gold < def.cost || state.towers.some(t => t.plinthId === plinthId)) return false;
  state.gold -= def.cost;
  state.towers.push({ plinthId, type, damage: 0, markBonusDamage: 0, kills: 0, shots: 0, marksApplied: 0,
    lastFireTick: -def.reload, aimAngle: 0 });
  state.towers.sort((a, b) => a.plinthId - b.plinthId);
  return true;
}
export function removeTower(state, plinthId) {
  if (state.status !== 'planning') return false;
  const i = state.towers.findIndex(t => t.plinthId === plinthId);
  if (i < 0) return false;
  state.gold += TOWER_TYPES[state.towers[i].type].cost;
  state.towers.splice(i, 1);
  return true;
}
export function swapTower(state, plinthId, newType) {
  const tower = state.towers.find(t => t.plinthId === plinthId), def = towerDefinition(newType);
  if (state.status !== 'planning' || !tower || !def ||
      state.gold + TOWER_TYPES[tower.type].cost < def.cost) return false;
  state.gold += TOWER_TYPES[tower.type].cost - def.cost;
  tower.type = newType;
  tower.lastFireTick = -def.reload;
  return true;
}
export function startBattle(state) {
  if (state.status !== 'planning') return false;
  state.status = 'battle';
  state.nextWaveTick = state.tick + 1;
  return true;
}

function chooseTarget(state, tower) {
  let best = null, bestPriority = -1;
  for (const e of state.enemies) {
    if (e.hp <= 0 || !inRange(tower.plinthId, tower.type, e.x, e.y)) continue;
    const priority = tower.type === 'ballista' ? e.maxHP :
      tower.type === 'lantern' && (e.markUntil <= state.tick || e.slowUntil <= state.tick) ? 1 : 0;
    if (!best || priority > bestPriority || (priority === bestPriority &&
        (e.d > best.d || (e.d === best.d && e.id < best.id)))) {
      best = e; bestPriority = priority;
    }
  }
  return best;
}
function impact(state, p, events) {
  const target = state.enemies.find(e => e.id === p.targetId && e.hp > 0);
  const tower = state.towers.find(t => t.plinthId === p.plinthId), def = TOWER_TYPES[p.type];
  const x = target ? target.x : p.targetX, y = target ? target.y : p.targetY;
  const victims = p.type === 'lantern' ? state.enemies.filter(e => e.hp > 0 &&
    (e.x - x) ** 2 + (e.y - y) ** 2 <= def.splash ** 2) : target ? [target] : [];
  if (!victims.length) events.push({ kind: 'hit', projectileId: p.id, type: p.type,
    plinthId: p.plinthId, x, y, damage: 0, heavy: p.heavy, crit: false, fizzle: true });
  for (const e of victims) {
    const marked = e.markUntil > state.tick;
    const crit = p.type === 'ballista' && (e.type === 'ram' || marked);
    let baseDamage = def.damage;
    if (p.type === 'archer') baseDamage = Math.max(1, baseDamage * (e.type === 'wisp' ? def.wispBonus : 1) - ENEMY_TYPES[e.type].armor);
    if (p.type === 'ballista') baseDamage *= (e.type === 'ram' ? def.ramCrit : 1);
    let damage = baseDamage;
    if (marked) {
      if (p.type === 'ballista') damage *= def.markCrit;
      damage *= TOWER_TYPES.lantern.amplification;
    }
    damage = Math.round(damage * 1000) / 1000;
    const unmarkedActual = Math.min(e.hp, Math.round(baseDamage * 1000) / 1000);
    const actual = Math.min(e.hp, damage);
    const markExtra = marked ? Math.max(0, Math.round((actual - unmarkedActual) * 1000) / 1000) : 0;
    e.hp = Math.max(0, Math.round((e.hp - damage) * 1000) / 1000);
    const marker = markExtra > 0 && e.markSourcePlinth >= 0
      ? state.towers.find(t => t.plinthId === e.markSourcePlinth)
      : null;
    // Mutually exclusive causal split: attacker gets unmarked base share, marker gets exact Mist-Mark bonus share.
    const directShare = marker ? Math.round((actual - markExtra) * 1000) / 1000 : actual;
    tower.damage = Math.round((tower.damage + directShare) * 1000) / 1000;
    if (marker) marker.markBonusDamage = Math.round((marker.markBonusDamage + markExtra) * 1000) / 1000;
    events.push({ kind: 'hit', projectileId: p.id, type: p.type, plinthId: p.plinthId,
      enemyId: e.id, enemyType: e.type, x: e.x, y: e.y, damage: actual, heavy: p.heavy, crit });
    if (e.hp <= 0) {
      tower.kills++; state.kills++;
      events.push({ kind: 'kill', enemyId: e.id, enemyType: e.type, plinthId: p.plinthId, wave: e.wave, x: e.x, y: e.y });
    } else if (p.type === 'lantern') {
      if (!marked) tower.marksApplied++;
      e.markUntil = state.tick + def.duration;
      e.slowUntil = state.tick + def.duration;
      e.markSourcePlinth = tower.plinthId;
      events.push({ kind: 'slow', enemyId: e.id, plinthId: p.plinthId, until: e.slowUntil,
        multiplier: 1 - def.slow, marked: true });
    }
  }
}

/** Advance exactly one tick. Terminal/planning states are immutable under step().
 * Order: wave/spawn, impacts, movement/breach, targeting/fire, wave completion.
 * All events carry the exact simulation tick; no wall clock or random source exists. */
export function step(state) {
  if (state.status !== 'battle') return [];
  state.tick++;
  const events = [];
  if (state.nextWaveTick !== null && state.tick >= state.nextWaveTick) {
    state.wave++; state.waveStartTick = state.tick; state.spawnIndex = 0; state.nextWaveTick = null;
    events.push({ kind: 'wave', wave: state.wave, name: WAVES[state.wave - 1].name });
  }
  const wave = WAVES[state.wave - 1];
  while (state.spawnIndex < wave.spawns.length && wave.spawns[state.spawnIndex][1] <= state.tick - state.waveStartTick) {
    const type = wave.spawns[state.spawnIndex++][0], def = ENEMY_TYPES[type];
    state.enemies.push({ id: state.nextEnemyId++, type, wave: state.wave, hp: def.hp,
      maxHP: def.hp, d: 0, x: WAYPOINTS[0][0], y: WAYPOINTS[0][1], markUntil: 0, slowUntil: 0, markSourcePlinth: -1 });
    state.spawned++;
  }
  for (const p of state.projectiles) if (p.hitTick === state.tick) impact(state, p, events);
  state.projectiles = state.projectiles.filter(p => p.hitTick > state.tick);
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    const def = ENEMY_TYPES[e.type];
    e.d += def.speed / TICK_HZ * (e.slowUntil > state.tick ? 1 - TOWER_TYPES.lantern.slow : 1);
    [e.x, e.y] = pointAt(e.d);
    if (e.d >= PATH_TOTAL) {
      e.hp = 0;
      const breach = { wave: e.wave, enemyType: e.type, enemyId: e.id, tick: state.tick, gateDmg: def.gateDmg };
      state.breaches.push(breach);
      state.life = Math.max(0, state.life - def.gateDmg);
      events.push({ kind: 'breach', ...breach });
    }
  }
  state.enemies = state.enemies.filter(e => e.hp > 0);
  if (state.life <= 0) {
    state.status = 'lost'; events.push({ kind: 'lose', wave: state.wave });
  } else {
    for (const tower of state.towers) {
      const def = TOWER_TYPES[tower.type];
      if (state.tick - tower.lastFireTick < def.reload) continue;
      const target = chooseTarget(state, tower);
      if (!target) continue;
      const plinth = PLINTHS[tower.plinthId];
      tower.shots++; tower.lastFireTick = state.tick;
      tower.aimAngle = Math.atan2(target.y - plinth.y, target.x - plinth.x);
      const projectile = { id: state.nextProjectileId++, type: tower.type, plinthId: tower.plinthId,
        fromX: plinth.x, fromY: plinth.y, targetId: target.id, targetX: target.x, targetY: target.y,
        startTick: state.tick, hitTick: state.tick + def.flight, heavy: tower.type === 'ballista',
        crit: tower.type === 'ballista' && (target.type === 'ram' || target.markUntil > state.tick) };
      state.projectiles.push(projectile);
      events.push({ kind: 'shot', ...projectile });
    }
    if (state.spawnIndex === wave.spawns.length && !state.enemies.length && !state.projectiles.length && state.nextWaveTick === null) {
      if (state.wave === WAVES.length) { state.status = 'won'; events.push({ kind: 'win', life: state.life }); }
      else state.nextWaveTick = state.tick + 180;
    }
  }
  for (const e of events) e.tick = state.tick;
  return events;
}

/** Canonical, lossless replay signature (including all combat and HUD state). */
export function signature(state) { return JSON.stringify(state); }

export function analyzeDefeat(state) {
  const groups = new Map();
  for (const b of state.breaches) {
    const key = `${b.wave}:${b.enemyType}`;
    if (!groups.has(key)) groups.set(key, { wave: b.wave, enemyType: b.enemyType, count: 0, gateDmg: 0 });
    const group = groups.get(key); group.count++; group.gateDmg += b.gateDmg;
  }
  const leakSummary = [...groups.values()];
  const detail = leakSummary.map(g => `第${g.wave}波「${WAVES[g.wave - 1].name}」：${g.count}只${ENEMY_TYPES[g.enemyType].name}漏防，城门损失${g.gateDmg}点耐久`).join('；') || '尚无敌人突破城门。';
  const base = state.towers.map(t => ({ plinthId: t.plinthId, type: t.type }));
  const allTypes = Object.keys(TOWER_TYPES);
  const occupied = new Set(base.map(t => t.plinthId));
  const totalCost = build => build.reduce((n, t) => n + TOWER_TYPES[t.type].cost, 0);

  // Exhaustively evaluate all budget-legal single-tower changes (<=24 deterministic runs, ~2ms)
  // so any concrete swap recommendation is guaranteed to win when a 1-swap victory exists.
  let bestWin = null;
  const consider = (priority, meta, nextBuild) => {
    if (nextBuild.length > MAX_TOWERS || totalCost(nextBuild) > START_GOLD) return;
    const res = runDeterministic(nextBuild);
    if (res.status !== 'won') return;
    if (!bestWin ||
        priority < bestWin.priority ||
        (priority === bestWin.priority && res.life > bestWin.res.life) ||
        (priority === bestWin.priority && res.life === bestWin.res.life && res.breaches.length < bestWin.res.breaches.length)) {
      bestWin = { priority, meta, nextBuild, res };
    }
  };
  for (let i = 0; i < base.length; i++) {
    const cur = base[i];
    const rest = base.filter((_, idx) => idx !== i);
    // Priority 0: same-plinth type swap (single click on existing tower)
    for (const nextType of allTypes) {
      if (nextType === cur.type) continue;
      consider(0, { kind: 'type', fromPlinthId: cur.plinthId, fromType: cur.type, toPlinthId: cur.plinthId, toType: nextType },
        [...rest, { plinthId: cur.plinthId, type: nextType }]);
    }
    // Priority 1: move existing tower to an empty plinth (same archetype)
    for (const p of PLINTHS) {
      if (occupied.has(p.id)) continue;
      consider(1, { kind: 'move', fromPlinthId: cur.plinthId, fromType: cur.type, toPlinthId: p.id, toType: cur.type },
        [...rest, { plinthId: p.id, type: cur.type }]);
    }
    // Priority 2: undo one tower and build another archetype on an empty plinth
    for (const p of PLINTHS) {
      if (occupied.has(p.id)) continue;
      for (const nextType of allTypes) {
        if (nextType === cur.type) continue;
        consider(2, { kind: 'move-type', fromPlinthId: cur.plinthId, fromType: cur.type, toPlinthId: p.id, toType: nextType },
          [...rest, { plinthId: p.id, type: nextType }]);
      }
    }
  }

  let recommendedSwap = null;
  let suggestion;
  if (bestWin) {
    const m = bestWin.meta;
    recommendedSwap = { ...m, verifiedWin: true, projectedLife: bestWin.res.life };
    const fromName = PLINTHS[m.fromPlinthId].name, toName = PLINTHS[m.toPlinthId].name;
    const fromTower = TOWER_TYPES[m.fromType].name, toTower = TOWER_TYPES[m.toType].name;
    const why = m.toType === 'lantern' ? '让雾印（+35%易伤）与40%减速覆盖主力火力'
      : m.toType === 'ballista' ? '以无视护甲的重弩破开古石冲车'
      : '以高频箭雨清剿沼雾灵并补足持续输出';
    if (m.kind === 'type') {
      suggestion = `已验证可守住：将「${fromName}」的${fromTower}改筑为${toTower}（预计城门余 ${bestWin.res.life}/${START_LIFE}），${why}。`;
    } else if (m.kind === 'move') {
      suggestion = `已验证可守住：撤回「${fromName}」的${fromTower}，移至「${toName}」重建（预计城门余 ${bestWin.res.life}/${START_LIFE}），扩大与主力射程的交叠窗口。`;
    } else {
      suggestion = `已验证可守住：撤回「${fromName}」的${fromTower}，改在「${toName}」部署${toTower}（预计城门余 ${bestWin.res.life}/${START_LIFE}），${why}。`;
    }
  } else {
    // Honest exploratory guidance when no single-tower edit suffices (e.g. <3 towers or 2+ swaps needed).
    const types = new Set(state.towers.map(t => t.type));
    const ramLeaks = state.breaches.some(b => b.enemyType === 'ram');
    const wispLeaks = state.breaches.some(b => b.enemyType === 'wisp');
    if (state.towers.length < MAX_TOWERS) {
      suggestion = `当前仅部署 ${state.towers.length}/${MAX_TOWERS} 座哨塔，单次调整尚不足以守住三波；建议补齐三塔并搭配雾灯神龛与城门重弩。`;
    } else if (ramLeaks && !types.has('ballista')) {
      suggestion = '探索方向：单次换塔仍不足以守住全部三波；当前缺少破甲火力，建议在重布中加入城门重弩应对古石冲车，并配雾灯减速增伤。';
    } else if (!types.has('lantern')) {
      suggestion = '探索方向：单次换塔仍不足以守住全部三波；当前缺少雾灯减速与+35%易伤，建议重布时以雾灯覆盖苔湾/东岭回弯并配合重弩集火。';
    } else if (wispLeaks && !types.has('archer')) {
      suggestion = '探索方向：单次换塔仍不足以守住全部三波；建议重布时加入苔弓哨塔清理高速沼雾灵，或调整雾灯与重弩的覆盖交叠。';
    } else {
      suggestion = '探索方向：单次换塔尚不足以守住全部三波；建议重排两处据点（如苔湾石墩、断桥北岬或东岭古台），让雾灯减速区与主力重弩充分交叠。';
    }
  }
  return { headline: state.status === 'lost' ? `第${state.wave}波失守：调整布防，再守一次` : '守望复盘', detail, leakSummary, suggestion, recommendedSwap };
}

/** placements: [{plinthId, type}]. Returns terminal state plus eventCounts for replay audits. */
export function runDeterministic(placements = []) {
  const state = createState();
  for (const p of placements) if (!placeTower(state, p.plinthId, p.type)) throw new Error(`Invalid placement: ${JSON.stringify(p)}`);
  startBattle(state);
  state.eventCounts = {};
  while (state.status === 'battle') {
    for (const event of step(state)) state.eventCounts[event.kind] = (state.eventCounts[event.kind] || 0) + 1;
    if (state.tick > TICK_HZ * 600) throw new Error('Simulation exceeded ten-minute safety limit');
  }
  return state;
}
