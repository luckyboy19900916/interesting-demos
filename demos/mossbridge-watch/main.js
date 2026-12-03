import * as sim from './sim.mjs';
import { createAudioEngine } from '../../shared/audio-engine.js';
import { createFeelEngine, createCornerControls } from '../../shared/feel-engine.js';
import { createMossbridgeSoundscape } from '../../shared/soundscapes/d10-mossbridge.js';

const { MAP_W, MAP_H, TICK_HZ, PLINTHS, TOWER_TYPES, ENEMY_TYPES, WAVES, GATE_POS, PATH_TOTAL, pointAt, angleAt, sampleRoadCoverage } = sim;
const $ = id => document.getElementById(id);
const app = $('app'), canvas = $('battlefield'), ctx = canvas.getContext('2d', { alpha: false });
const stageViewport = $('stage-viewport'), mobileTray = $('mobile-tray');
const stage = $('stage'), popover = $('build-popover'), outcome = $('outcome');
const params = new URLSearchParams(location.search);
const audioEngine = createAudioEngine();
const feelEngine = createFeelEngine();
const sc = createMossbridgeSoundscape(audioEngine);
createCornerControls({ container: app, audioEngine, feelEngine, position: 'top-right', theme: 'dark', labels: { mute: '关闭声音', unmute: '开启声音', motionReduced: '减少动态效果', motionFull: '恢复动态效果' } });
audioEngine.onUnlock(() => sc.startAmbience());
let state = sim.createState(), selected = -1, hovered = -1, previewType = 'archer';
let lastArchive = null, replaying = false, replayVerified = null, speed = 1;
let accumulator = 0, lastTime = 0, visualTime = 0, gateFlash = 0, hudKey = '';
let coverage = [], tethers = [], previewSlot = null, blockedPreview = null, ready = false;
let stageRect, dpr = 1, renderScale = 1, mobile = window.innerWidth <= 760;
let damageFont = '14px Georgia, serif', critFont = 'bold 23px Georgia, serif', hpHeight = 3;
let mapTouching = false, followAfter = 0, lastTrayUpdate = 0;
const waveIntensity = [0, .45, .72, 1];
const hudSnapshot = { status: '', wave: -1, life: -1, gold: -1, count: -1, kills: -1, spawned: -1, replay: null };
const shortPlinthNames = ['西林', '苔湾', '断桥', '东岭', '城前'];
const chipButtons = [], garrisonCards = [];
const towerAt = new Array(PLINTHS.length).fill(null);
const formation = () => state.towers.map(t => ({ plinthId: t.plinthId, type: t.type }));
const pan = x => (x / MAP_W) * 1.6 - 0.8;
const roles = { archer: '快射·清灵', lantern: '减速·易伤', ballista: '破甲·重击' };
const colors = { archer: '#e8d493', lantern: '#84e4cf', ballista: '#ffca67' };
const assets = {}, whiteSprites = {}, towerButtons = {}, plinthButtons = [];
const types = Object.keys(TOWER_TYPES);
const towerSprings = PLINTHS.map(() => feelEngine.createSquashSpring());
// Pre-warm every visual entity. Simulation owns its allocations; presentation reuses these slots.
const enemyVisuals = Array.from({ length: state.totalEnemies + 2 }, () => ({ spring: feelEngine.createSquashSpring(), flash: 0, x: 0, y: 210, seen: false }));
const particles = Array.from({ length: 320 }, () => ({ life: 0, duration: 1, x: 0, y: 0, vx: 0, vy: 0, size: 1, color: '' }));
const numbers = Array.from({ length: 72 }, () => ({ life: 0, duration: 1, x: 0, y: 0, text: '', crit: false, color: '' }));
const rings = Array.from({ length: 48 }, () => ({ life: 0, duration: 1, x: 0, y: 0, radius: 0, color: '', burst: false }));
let particleCursor = 0, numberCursor = 0, ringCursor = 0;
const springOptions = { reducedMotion: feelEngine.isReducedMotion() };
const route = Array.from({ length: Math.ceil(PATH_TOTAL / 2) + 1 }, (_, i) => { const p = pointAt(i * 2); return { x: p[0], y: p[1], angle: angleAt(i * 2) }; });
function glowSprite(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gradient = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  g.fillStyle = gradient; g.fillRect(0, 0, 64, 64); return c;
}
const glow = glowSprite([[0, '#ffffff90'], [.3, '#ffffff35'], [1, '#ffffff00']]);
const COVERAGE_STYLES = [
  { kind: 0, color: '#bad58a', width: 6, alpha: .34, glowAlpha: .09 },
  { kind: 1, color: '#6ce5d1', width: 6, alpha: .38, glowAlpha: .11 },
  { kind: 2, color: '#ffd583', width: 13, alpha: .7, glowAlpha: .16 },
];
const torchGlow = glowSprite([[0, '#ffdb91b0'], [.35, '#f6a84455'], [1, '#dc781a00']]);

function updateMotion() {
  springOptions.reducedMotion = feelEngine.isReducedMotion();
  app.dataset.reducedMotion = String(springOptions.reducedMotion);
}
feelEngine.onReducedMotionChange(updateMotion); updateMotion();
function emitDust(x, y, color, count = 12, force = 45) {
  if (springOptions.reducedMotion) count = Math.min(count, 3);
  for (let i = 0; i < count; i++) {
    const p = particles[particleCursor++ % particles.length];
    const a = i * 2.399963 + particleCursor * .37;
    p.life = p.duration = .45 + (i % 5) * .09;
    p.x = x; p.y = y; p.vx = Math.cos(a) * force; p.vy = Math.sin(a) * force - 18;
    p.size = 1.2 + i % 3; p.color = color;
  }
}
function emitNumber(x, y, text, color, crit = false) {
  const n = numbers[numberCursor++ % numbers.length];
  n.life = n.duration = crit ? 1.15 : .85; n.x = x + (numberCursor % 3 - 1) * 9; n.y = y - 34;
  n.text = text; n.color = color; n.crit = crit;
}
function emitRing(x, y, radius, color, burst = false) {
  const r = rings[ringCursor++ % rings.length];
  r.life = r.duration = burst ? .45 : .7; r.x = x; r.y = y; r.radius = radius; r.color = color; r.burst = burst;
}
function announce(text) { $('announcement').textContent = text; }
function refreshCoverage() {
  const id = selected >= 0 ? selected : hovered;
  towerAt.fill(null);
  for (const tower of state.towers) towerAt[tower.plinthId] = tower;
  const occupied = state.towers.some(t => t.plinthId === id);
  const atCap = state.towers.length >= sim.MAX_TOWERS && !occupied;
  const candidate = state.status === 'planning' && id >= 0 ? { plinthId: id, type: previewType } : null;
  blockedPreview = atCap ? candidate : null;
  previewSlot = atCap ? null : candidate;
  coverage = sampleRoadCoverage(state.towers, previewSlot);
  const build = formation().filter(t => !previewSlot || t.plinthId !== previewSlot.plinthId);
  if (previewSlot) build.push(previewSlot);
  tethers = [];
  for (const a of build) for (const b of build) {
    if (a.type !== 'lantern' || b.type === 'lantern') continue;
    if (coverage.some(s => s.synergy && sim.inRange(a.plinthId, a.type, (s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2) && sim.inRange(b.plinthId, b.type, (s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2))) tethers.push([PLINTHS[a.plinthId], PLINTHS[b.plinthId]]);
  }
}
function afterPlacement(id, type) {
  const p = PLINTHS[id];
  towerSprings[id].trigger(1.32, springOptions);
  emitDust(p.x, p.y, '#d0c99d', 18, 48);
  sc.playPlaceTower(type, pan(p.x));
  previewType = type; hudKey = ''; refreshCoverage(); syncHUD(); refreshPopover();
  announce(`${p.name}已部署${TOWER_TYPES[type].name}`);
}
function placeTower(id, type) { const ok = sim.placeTower(state, id, type); if (ok) afterPlacement(id, type); return ok; }
function swapTower(id, type) { const ok = sim.swapTower(state, id, type); if (ok) afterPlacement(id, type); return ok; }
function removeTower(id) {
  const ok = sim.removeTower(state, id);
  if (ok) { sc.playUndoTower(pan(PLINTHS[id].x)); emitDust(PLINTHS[id].x, PLINTHS[id].y, '#c3c1a5', 8); refreshCoverage(); syncHUD(); refreshPopover(); }
  return ok;
}
function closePopover(restoreFocus = false) {
  const previous = selected; selected = -1; hovered = -1; popover.hidden = true; mobileTray.classList.remove('build-open');
  for (const b of plinthButtons) b.setAttribute('aria-expanded', 'false');
  for (const b of chipButtons) b.setAttribute('aria-expanded', 'false');
  refreshCoverage();
  if (restoreFocus && previous >= 0) plinthButtons[previous].focus({ preventScroll: true });
}
function selectPlinth(id, keyboard = false) {
  if (state.status !== 'planning') return;
  selected = id; hovered = id;
  previewType = state.towers.find(t => t.plinthId === id)?.type || 'archer';
  popover.hidden = false; mobileTray.classList.add('build-open');
  if (mobile) panMapTo(PLINTHS[id].x);
  for (let i = 0; i < chipButtons.length; i++) chipButtons[i].setAttribute('aria-expanded', String(i === id));
  for (let i = 0; i < plinthButtons.length; i++) plinthButtons[i].setAttribute('aria-expanded', String(i === id));
  refreshCoverage(); refreshPopover();
  if (keyboard) towerButtons[previewType].focus({ preventScroll: true });
}
function refreshPopover() {
  if (selected < 0) return;
  const tower = state.towers.find(t => t.plinthId === selected);
  $('build-title').textContent = PLINTHS[selected].name;
  $('build-eyebrow').textContent = `守望据点 · 0${selected + 1}${tower ? ' / 改筑' : ''}`;
  for (const type of types) {
    const button = towerButtons[type];
    const affordable = state.gold + (tower ? TOWER_TYPES[tower.type].cost : 0) >= TOWER_TYPES[type].cost;
    const allowed = affordable && (!!tower || state.towers.length < sim.MAX_TOWERS);
    button.setAttribute('aria-disabled', String(!allowed));
    button.classList.toggle('selected', tower?.type === type);
    button.setAttribute('aria-pressed', String(tower?.type === type));
    button.title = !allowed ? (!affordable ? '铜币不足' : '最多部署三座塔，请先撤回一座') : tower ? '立即改筑，退还原塔全部铜币' : '部署哨塔';
  }
  $('undo').hidden = !tower;
  if (tower) $('undo').textContent = `撤回 (+${TOWER_TYPES[tower.type].cost})`;
  $('build-hint').textContent = !tower && state.towers.length === sim.MAX_TOWERS ? '三塔已齐 · 可撤回或改筑' : '射程交叠 · 雾印增伤';
  positionPopover();
}
function positionPopover() {
  if (selected < 0 || popover.hidden) return;
  popover.style.left = ''; popover.style.right = ''; popover.style.top = ''; popover.style.bottom = '';
  if (mobile) return; // CSS anchors the card within the tray, entirely below the map.
  const h = popover.offsetHeight, vh = window.innerHeight;
  if (selected <= 2) popover.style.right = '24px';
  else popover.style.left = '24px';
  if (selected === 2) popover.style.bottom = '96px';
  else popover.style.top = `${Math.max(96, Math.min(vh - h - 96, vh / 2 - h / 2))}px`;
}
for (const p of PLINTHS) {
  const b = document.createElement('button'); b.className = 'plinth-target';
  b.style.left = `${p.x / MAP_W * 100}%`; b.style.top = `${p.y / MAP_H * 100}%`;
  b.innerHTML = `<span>${p.id + 1}</span>`;
  b.setAttribute('aria-label', `${p.id + 1} · ${p.name}，建造哨塔`); b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false');
  b.addEventListener('click', () => selected === p.id ? closePopover() : selectPlinth(p.id));
  b.addEventListener('pointerenter', () => { if (state.status !== 'planning' || selected >= 0) return; hovered = p.id; previewType = state.towers.find(t => t.plinthId === p.id)?.type || 'archer'; refreshCoverage(); sc.playUiHover(); });
  b.addEventListener('pointerleave', () => { if (selected >= 0) return; hovered = -1; refreshCoverage(); });
  b.addEventListener('contextmenu', e => { e.preventDefault(); removeTower(p.id); });
  $('plinth-targets').append(b); plinthButtons.push(b);
}
for (const type of types) {
  const def = TOWER_TYPES[type], b = document.createElement('button');
  b.className = 'tower-choice'; b.dataset.type = type;
  b.innerHTML = `<img src="./assets/tower-${type}.png" alt=""><span><strong>${def.name}</strong><small>${roles[type]}</small></span><span class="cost">${def.cost}<small>铜</small></span>`;
  const preview = () => { previewType = type; refreshCoverage(); };
  b.addEventListener('pointerenter', () => { preview(); sc.playUiHover(); }); b.addEventListener('focus', preview);
  b.addEventListener('click', () => {
    if (b.getAttribute('aria-disabled') === 'true') { announce(b.title); return; }
    if (state.towers.some(t => t.plinthId === selected)) swapTower(selected, type); else placeTower(selected, type);
  });
  $('tower-choices').append(b); towerButtons[type] = b;
}
function panMapTo(x) {
  const left = Math.max(0, Math.min(stageViewport.scrollWidth - stageViewport.clientWidth, x / MAP_W * stage.clientWidth - stageViewport.clientWidth / 2));
  stageViewport.scrollTo({ left, behavior: springOptions.reducedMotion ? 'instant' : 'smooth' });
}
function yieldMap() { followAfter = performance.now() + 4000; }
stageViewport.addEventListener('pointerdown', () => { mapTouching = true; yieldMap(); }, { passive: true });
window.addEventListener('pointerup', () => { mapTouching = false; yieldMap(); }, { passive: true });
window.addEventListener('pointercancel', () => { mapTouching = false; yieldMap(); }, { passive: true });
stageViewport.addEventListener('touchmove', yieldMap, { passive: true });
stageViewport.addEventListener('touchend', yieldMap, { passive: true });
stageViewport.addEventListener('wheel', yieldMap, { passive: true });
for (const button of document.querySelectorAll('[data-pan]')) button.onclick = () => { yieldMap(); panMapTo(Number(button.dataset.pan)); };
for (const p of PLINTHS) {
  const button = document.createElement('button'); button.className = 'plinth-chip';
  button.setAttribute('aria-haspopup', 'dialog'); button.setAttribute('aria-expanded', 'false');
  button.onclick = () => selectPlinth(p.id);
  $('plinth-chips').append(button); chipButtons.push(button);
}
for (let i = 0; i < sim.MAX_TOWERS; i++) {
  const card = document.createElement('div'); card.className = 'garrison-card'; card.hidden = true;
  card.innerHTML = '<img alt=""><strong></strong><small></small>';
  $('garrison-cards').append(card);
  garrisonCards.push({ card, img: card.querySelector('img'), title: card.querySelector('strong'), stats: card.querySelector('small'), type: '', plinthId: -1, damage: -1, bonus: -1, kills: -1, marks: -1 });
}
function refreshTray() {
  const planning = state.status === 'planning';
  $('garrison').hidden = planning;
  if (planning) {
    for (const p of PLINTHS) {
      const tower = towerAt[p.id], button = chipButtons[p.id];
      button.innerHTML = `<span>${p.id + 1} ${shortPlinthNames[p.id]}</span>${tower ? `<img src="./assets/tower-${tower.type}.png" alt=""><small>${TOWER_TYPES[tower.type].name}</small>` : '<span class="empty">+</span><small>待布防</small>'}`;
      button.dataset.occupied = String(!!tower);
      button.setAttribute('aria-label', `${p.name}，${tower ? TOWER_TYPES[tower.type].name : '建造哨塔'}`);
    }
  }
  updateGarrison();
}
function updateGarrison() {
  for (let i = 0; i < garrisonCards.length; i++) {
    const view = garrisonCards[i], tower = state.towers[i];
    view.card.hidden = !tower; if (!tower) continue;
    if (view.type !== tower.type || view.plinthId !== tower.plinthId) {
      view.type = tower.type; view.plinthId = tower.plinthId;
      view.img.src = `./assets/tower-${tower.type}.png`;
      view.title.textContent = `${PLINTHS[tower.plinthId].name} · ${TOWER_TYPES[tower.type].name}`;
      view.card.classList.toggle('support', tower.type === 'lantern');
    }
    const damage = Math.round(tower.damage), bonus = Math.round(tower.markBonusDamage || 0);
    if (damage !== view.damage || bonus !== view.bonus || tower.kills !== view.kills || tower.marksApplied !== view.marks) {
      view.damage = damage; view.bonus = bonus; view.kills = tower.kills; view.marks = tower.marksApplied;
      view.stats.textContent = tower.type === 'lantern' || bonus > 0
        ? `${damage}+${bonus}伤 · ${tower.marksApplied}印`
        : `${damage} 伤害 · ${tower.kills} 杀`;
    }
  }
}
function updateMobileBattle(now, dt) {
  if (!mobile || state.status !== 'battle') return;
  if (now - lastTrayUpdate > 200) { updateGarrison(); lastTrayUpdate = now; }
  if (mapTouching || now < followAfter) return;
  let vanguard = null;
  for (const enemy of state.enemies) if (enemy.hp > 0 && (!vanguard || enemy.d > vanguard.d)) vanguard = enemy;
  if (!vanguard) return;
  const target = Math.max(0, Math.min(stageViewport.scrollWidth - stageViewport.clientWidth, vanguard.x / MAP_W * stage.clientWidth - stageViewport.clientWidth / 2));
  const delta = target - stageViewport.scrollLeft;
  if (Math.abs(delta) > 1) stageViewport.scrollLeft += delta * Math.min(1, dt * 2.5);
}

function clearEffects() {
  for (const p of particles) p.life = 0;
  for (const n of numbers) n.life = 0;
  for (const r of rings) r.life = 0;
  for (const v of enemyVisuals) { v.spring.reset(); v.flash = 0; v.seen = false; }
  for (const s of towerSprings) s.reset();
  gateFlash = 0; accumulator = 0; feelEngine.reset();
}
function resetPlanning(build) {
  closePopover(); state = sim.createState();
  for (const t of build) sim.placeTower(state, t.plinthId, t.type);
  clearEffects(); replaying = false; replayVerified = null; outcome.hidden = true;
  sc.setCombatIntensity(0); refreshCoverage(); syncHUD();
  if (mobile) window.scrollTo({ top: 0, behavior: 'instant' });
}
function keepAndEdit() { resetPlanning(formation()); announce('布防已保留，可选择一座塔改筑。'); }
function startBattle() {
  if (!ready || !state.towers.length || state.status !== 'planning') return false;
  closePopover(); clearEffects(); replaying = false; replayVerified = null;
  const ok = sim.startBattle(state); syncHUD(); announce('来敌将至，守住苔桥。'); return ok;
}
function startReplay() {
  if (!lastArchive || !ready) return false;
  resetPlanning(lastArchive.formation); replaying = true; sim.startBattle(state); syncHUD();
  announce('开始确定性重放'); return true;
}
function setSpeed(value) { speed = [1, 2, 4].includes(Number(value)) ? Number(value) : 1; $('speed').textContent = `${speed}×`; return speed; }
function finishBattle() {
  const sig = sim.signature(state);
  if (replaying) replayVerified = sig === lastArchive.signature;
  else { lastArchive = { formation: formation(), signature: sig }; replayVerified = null; }
  sc.setCombatIntensity(0); sc.playOutcome(state.status === 'won'); syncHUD(); showOutcome();
}
function showOutcome() {
  const won = state.status === 'won', report = won ? null : sim.analyzeDefeat(state);
  $('outcome-eyebrow').textContent = won ? 'THE BRIDGE HOLDS · 苔桥未失' : 'THE WATCH WILL RETURN · 重整守望';
  $('outcome-title').textContent = won ? state.life === 5 ? '★★★ 完胜' : state.life >= 3 ? '★★ 固守' : '★ 险胜' : report.headline;
  if (!won) $('outcome-title').style.fontSize = '21px'; else $('outcome-title').style.fontSize = '';
  $('outcome-detail').textContent = won ? `三波来敌已退 · 击退 ${state.kills}/${state.totalEnemies} · 城门 ${state.life}/${sim.START_LIFE}` : report.detail;
  // Honest single-unit damage scale: direct damage + exact causal Mist-Mark bonus damage (zero magic multipliers).
  const totalContrib = t => t.damage + (t.markBonusDamage || 0);
  const maxDamage = Math.max(1, ...state.towers.map(totalContrib));
  const totalMarks = state.towers.reduce((sum, t) => sum + (t.type === 'lantern' ? t.marksApplied : 0), 0);
  const totalMarkBonus = Math.round(state.towers.reduce((sum, t) => sum + (t.markBonusDamage || 0), 0));
  $('contributions').innerHTML = state.towers.map(t => {
    const direct = Math.round(t.damage), bonus = Math.round(t.markBonusDamage || 0);
    const directPct = (t.damage / maxDamage * 100).toFixed(2);
    const bonusPct = ((t.markBonusDamage || 0) / maxDamage * 100).toFixed(2);
    const meta = t.type === 'lantern' || bonus > 0 || t.marksApplied > 0
      ? `${direct} 直伤 + ${bonus} 雾印增伤 · 雾印 ${t.marksApplied} 次 · ${t.kills} 杀`
      : `${direct} 伤害 · ${t.kills} 杀`;
    return `<div class="contribution"><div class="contribution-label"><span>${TOWER_TYPES[t.type].name} <small>· ${PLINTHS[t.plinthId].name}</small></span><span>${meta}</span></div><div class="contribution-track"><span class="direct" style="width:${directPct}%"></span>${bonus > 0 ? `<span class="mark-bonus" style="width:${bonusPct}%"></span>` : ''}</div></div>`;
  }).join('');
  $('insight').textContent = won
    ? totalMarks > 0
      ? `雾灯神龛施放 ${totalMarks} 次雾印，因果增伤 +${totalMarkBonus} 伤害，协同守住苔桥。换一处布点，再争完胜！`
      : '山谷记住了这次守望。换一处火力交汇，再争一场完胜。'
    : report.suggestion;
  updateGarrison();
  $('replay-badge').hidden = !replaying;
  $('replay-badge').textContent = replayVerified ? '确定性回放校验一致 ✓' : '回放差异 ✗';
  $('replay-badge').classList.toggle('mismatch', replayVerified === false);
  outcome.hidden = false; $('keep').focus({ preventScroll: true });
  if (mobile) outcome.scrollIntoView({ block: 'end', behavior: springOptions.reducedMotion ? 'instant' : 'smooth' });
  announce(`${$('outcome-title').textContent}。${$('outcome-detail').textContent}${replaying ? $('replay-badge').textContent : ''}`);
}
function syncHUD() {
  if (hudKey && hudSnapshot.status === state.status && hudSnapshot.wave === state.wave &&
      hudSnapshot.life === state.life && hudSnapshot.gold === state.gold && hudSnapshot.count === state.towers.length &&
      hudSnapshot.kills === state.kills && hudSnapshot.spawned === state.spawned && hudSnapshot.replay === replayVerified) return;
  hudKey = 'synced';
  hudSnapshot.status = state.status; hudSnapshot.wave = state.wave; hudSnapshot.life = state.life;
  hudSnapshot.gold = state.gold; hudSnapshot.count = state.towers.length; hudSnapshot.kills = state.kills;
  hudSnapshot.spawned = state.spawned; hudSnapshot.replay = replayVerified;
  app.dataset.status = state.status; app.dataset.wave = state.wave; app.dataset.life = state.life; app.dataset.gold = state.gold;
  app.dataset.towers = state.towers.length; app.dataset.kills = state.kills; app.dataset.replayVerified = replayVerified === null ? 'pending' : String(replayVerified);
  $('life').innerHTML = `♢ 城门 <b>${state.life}/${sim.START_LIFE}</b>`;
  $('life').className = `life${state.life <= 2 ? ' critical' : state.life < 5 ? ' urgent' : ''}`;
  $('gold').textContent = state.gold;
  $('tower-count').innerHTML = `<i class="${state.towers.length > 0 ? 'filled' : ''}"></i><i class="${state.towers.length > 1 ? 'filled' : ''}"></i><i class="${state.towers.length > 2 ? 'filled' : ''}"></i><b>${state.towers.length}/3</b>`;
  $('tower-count').setAttribute('aria-label', `哨塔 ${state.towers.length}/3`);
  const planning = state.status === 'planning', battle = state.status === 'battle';
  $('wave').textContent = planning ? '备战布防' : state.status === 'won' ? '三波已退 · 山谷长宁' : state.status === 'lost' ? '城门失守 · 整军再战' : `${replaying ? '回放 · ' : ''}第${state.wave || 1}波 ${WAVES[Math.max(0, state.wave - 1)].name} · ${state.spawned}/${state.totalEnemies}`;
  $('speed').hidden = !battle; $('planning-actions').hidden = !planning; $('abort').hidden = !battle;
  $('start').disabled = !ready || !state.towers.length; $('start').classList.toggle('ready', state.towers.length === 3);
  $('clear').hidden = !state.towers.length;
  $('ready-hint').textContent = !state.towers.length ? '点击发光石台，筑起第一座哨塔' : state.towers.length === 3 ? '三塔就位 · 让来敌止步于此' : `已部署 ${state.towers.length}/3 座 · 还可增援`;
  for (const p of PLINTHS) {
    const tower = state.towers.find(t => t.plinthId === p.id);
    plinthButtons[p.id].disabled = !planning;
    plinthButtons[p.id].dataset.occupied = String(!!tower);
    plinthButtons[p.id].setAttribute('aria-label', `${p.id + 1} · ${p.name}，${tower ? TOWER_TYPES[tower.type].name + '，改筑或撤回' : '建造哨塔'}`);
  }
  refreshTray();
}
$('close-build').onclick = () => closePopover(true);
$('undo').onclick = () => removeTower(selected);
$('start').onclick = startBattle; $('abort').onclick = keepAndEdit; $('keep').onclick = keepAndEdit;
$('fresh').onclick = () => resetPlanning([]); $('clear').onclick = () => resetPlanning([]);
$('replay').onclick = startReplay; $('speed').onclick = () => setSpeed(speed === 1 ? 2 : 1);
document.addEventListener('pointerdown', e => { if (!popover.hidden && !popover.contains(e.target) && !e.target.closest('.plinth-target, .plinth-chip')) closePopover(); });
document.addEventListener('keydown', e => {
  if (e.altKey || e.metaKey || e.ctrlKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (/^[1-5]$/.test(e.key) && state.status === 'planning') { e.preventDefault(); selectPlinth(Number(e.key) - 1, true); }
  else if (e.key === 'Escape') closePopover(true);
  // Space starts battle, except while a build/outcome control has focus (Space must activate that control).
  else if (e.code === 'Space' && state.status === 'planning' && !e.target.closest('#build-popover, #outcome, #plinth-chips')) { e.preventDefault(); startBattle(); }
  if (e.key === 'Tab' && !popover.hidden) {
    const buttons = [ $('close-build'), ...Object.values(towerButtons), ...(!$('undo').hidden ? [$('undo')] : []) ];
    if (e.shiftKey && e.target === buttons[0]) { e.preventDefault(); buttons.at(-1).focus(); }
    else if (!e.shiftKey && e.target === buttons.at(-1)) { e.preventDefault(); buttons[0].focus(); }
  }
});
window.__D10__ = { getState: () => state, placeTower, removeTower, swapTower, startBattle, startReplay, keepAndEdit, setSpeed, signature: (s = state) => sim.signature(s) };

function handleEvents(events) {
  for (let i = 0; i < events.length; i++) {
    const e = events[i];
    if (e.kind === 'shot') {
      towerSprings[e.plinthId].trigger(e.type === 'ballista' ? 1.21 : 1.1, springOptions);
      sc.playShot(e.type, pan(e.fromX));
    } else if (e.kind === 'hit') {
      let isKill = false;
      for (let j = i + 1; j < events.length; j++) if (events[j].kind === 'kill' && events[j].enemyId === e.enemyId) { isKill = true; break; }
      sc.playImpact(e.type, isKill, pan(e.x));
      if (e.fizzle) continue;
      const v = enemyVisuals[e.enemyId];
      if (v) { v.flash = .12; v.spring.trigger(1.18, springOptions); }
      emitDust(e.x, e.y - 20, colors[e.type], e.heavy ? 18 : 6, e.heavy ? 95 : 40);
      emitNumber(e.x, e.y, `${Math.round(e.damage)}${e.crit ? '!' : ''}`, e.crit ? '#ffe2a0' : colors[e.type], e.crit);
      if (e.type === 'lantern') {
        // One shockwave per projectile, even when splash produces several hit events.
        let firstHit = true;
        for (let j = 0; j < i; j++) if (events[j].kind === 'hit' && events[j].projectileId === e.projectileId) { firstHit = false; break; }
        if (firstHit) emitRing(e.x, e.y, TOWER_TYPES.lantern.splash, '#86e2ce');
      }
      if (e.heavy || e.crit) {
        feelEngine.triggerHitStop(55, 'ballista-crit'); feelEngine.addTrauma(e.crit ? .44 : .28);
        emitRing(e.x, e.y - 18, e.crit ? 62 : 42, '#ffe3a1', true);
      }
    } else if (e.kind === 'kill') emitDust(e.x, e.y - 16, '#d6e1ba', 12, 60);
    else if (e.kind === 'breach') {
      if (feelEngine.requestFlash(.8).allowed) gateFlash = .5;
      feelEngine.addTrauma(.68); sc.playBreach(); emitNumber(GATE_POS[0] - 12, GATE_POS[1], `−${e.gateDmg}`, '#ff947f', true);
    } else if (e.kind === 'wave') { sc.playWaveHorn(e.wave); announce(`第${e.wave}波，${e.name}`); }
    else if (e.kind === 'win' || e.kind === 'lose') finishBattle();
  }
}
function resize() {
  mobile = window.innerWidth <= 760;
  stageRect = stage.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
  // Fonts are specified in CSS pixels, then converted to the map's drawing units.
  const cssScale = stageRect.width / MAP_W;
  damageFont = mobile ? `${18 / cssScale}px Georgia, serif` : '14px Georgia, serif';
  critFont = mobile ? `bold ${28 / cssScale}px Georgia, serif` : 'bold 23px Georgia, serif';
  hpHeight = mobile ? 5 / cssScale : 3;
  canvas.width = Math.round(stageRect.width * dpr); canvas.height = Math.round(stageRect.height * dpr);
  renderScale = canvas.width / MAP_W; positionPopover();
}
new ResizeObserver(resize).observe(stage);
window.addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { lastTime = 0; accumulator = 0; });
function ellipse(x, y, rx, ry, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }
function halo(x, y, r, alpha = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(r, r); ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'screen'; ctx.drawImage(torchGlow, -1, -1, 2, 2); ctx.restore();
}
function atmosphere(t) {
  ctx.save();
  // Both flowing river layers are clipped out of the bridge and its stone piers.
  ctx.beginPath(); ctx.rect(550, 0, 150, 245); ctx.rect(510, 392, 160, 328); ctx.clip();
  ctx.strokeStyle = '#abf4df'; ctx.lineWidth = 1.4;
  ctx.globalAlpha = .14; ctx.beginPath();
  for (let i = 0; i < 30; i++) {
    const y = (i * 29 + t * 19) % 760 - 20, x = 620 - Math.max(0, y - 250) * .12 + Math.sin(i * 1.7 + t * .3) * 36;
    ctx.moveTo(x - 4 - i % 6, y); ctx.lineTo(x + 4 + i % 6, y - 1.5);
  }
  ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const y = (i * 126 + t * 11) % 850 - 65;
    ctx.save(); ctx.translate(610 - Math.max(0, y - 250) * .13, y); ctx.scale(110, 28); ctx.globalAlpha = .14; ctx.drawImage(glow, -1, -1, 2, 2); ctx.restore();
  }
  ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 2; i++) { const x = i ? 1238 : 1192, y = i ? 496 : 488; halo(x, y, 26 + Math.sin(t * 4 + i) * 2, .34); }
  ctx.restore();
  for (let i = 0; i < 18; i++) {
    const x = (i * 97.3 + t * (3 + i % 3)) % 1000, y = (i * 53.7 + t * 5) % 620;
    ctx.globalAlpha = .15 + .28 * (.5 + .5 * Math.sin(t + i)); ctx.fillStyle = '#f2dc98'; ctx.fillRect(x, y, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1);
  }
  ctx.globalAlpha = 1;
}
function drawPlanning(t) {
  // Batched coverage: one path per style, a wide soft glow pass + a core pass (layered alpha strokes).
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const shimmer = .07 * Math.sin(t * 2);
  for (const style of COVERAGE_STYLES) {
    ctx.beginPath();
    let any = false;
    for (const seg of coverage) {
      if (!seg.count || style.kind !== (seg.synergy ? 2 : seg.hasSlow ? 1 : 0)) continue;
      ctx.moveTo(seg.a[0], seg.a[1]); ctx.lineTo(seg.b[0], seg.b[1]); any = true;
    }
    if (!any) continue;
    ctx.strokeStyle = style.color;
    ctx.globalAlpha = style.glowAlpha; ctx.lineWidth = style.width * 2.4; ctx.stroke();
    ctx.globalAlpha = style.alpha + (style.kind === 1 ? shimmer : 0); ctx.lineWidth = style.width; ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const id = selected >= 0 ? selected : hovered;
  const occupied = id >= 0 && !!towerAt[id];
  const atCap = state.towers.length >= sim.MAX_TOWERS && !occupied;
  if (previewSlot && !atCap) {
    const p = PLINTHS[previewSlot.plinthId], r = TOWER_TYPES[previewSlot.type].range;
    ctx.fillStyle = previewSlot.type === 'lantern' ? '#64d3bd0b' : '#ddcc880b';
    ctx.strokeStyle = previewSlot.type === 'lantern' ? '#9aebdb99' : '#f1da9e99'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.setLineDash([2, 10]); ctx.globalAlpha = .5; ctx.beginPath(); ctx.arc(p.x, p.y, r - 5, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  }
  for (const pair of tethers) {
    const [a, b] = pair;
    ctx.strokeStyle = '#f8dc9e'; ctx.globalAlpha = .12; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(a.x, a.y - 55); ctx.quadraticCurveTo((a.x + b.x) / 2, Math.min(a.y, b.y) - 100, b.x, b.y - 55); ctx.stroke();
    ctx.globalAlpha = .55; ctx.lineWidth = 1.2; ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (let d = (t * 26) % 82; d < PATH_TOTAL - 10; d += 82) {
    const p = route[Math.min(route.length - 1, Math.floor(d / 2))];
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle); ctx.strokeStyle = '#ffdf9b'; ctx.globalAlpha = .48; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-5, -4); ctx.lineTo(1, 0); ctx.lineTo(-5, 4); ctx.stroke(); ctx.restore();
  }
  ctx.fillStyle = '#f2dca8'; ctx.font = '14px "Songti SC", serif'; ctx.fillText('来敌 ▸', 14, 184);
  for (const p of PLINTHS) {
    if (towerAt[p.id]) continue;
    const selectedHere = selected === p.id || hovered === p.id;
    ctx.strokeStyle = selectedHere ? '#ffe1a1' : '#d8dfaa'; ctx.globalAlpha = selectedHere ? .9 : .38 + .17 * Math.sin(t * 2 + p.id);
    ctx.lineWidth = selectedHere ? 3 : 1.5;
    ctx.beginPath(); ctx.ellipse(p.x, p.y - 5, 29, 20, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x - 6, p.y - 5); ctx.lineTo(p.x + 6, p.y - 5); ctx.moveTo(p.x, p.y - 11); ctx.lineTo(p.x, p.y + 1); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (blockedPreview) {
    const p = PLINTHS[blockedPreview.plinthId];
    ctx.strokeStyle = '#b8a47d'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 39, 28, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    nameplate('已满 3/3 · 需先撤回或替换一座塔', p.x, p.y + 48, true);
  }
  if (selected >= 0) {
    const p = PLINTHS[selected];
    ctx.strokeStyle = '#ffe2a0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 34, 24, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#eff4c7'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 40, 29, 0, 0, Math.PI * 2); ctx.stroke();
    nameplate(`0${selected + 1} · ${p.name}`, p.x, p.y - (towerAt[selected] ? 100 : 56));
  }
}
function nameplate(text, x, y, muted = false) {
  ctx.save(); ctx.font = mobile ? '22px "PingFang SC", sans-serif' : '16px "PingFang SC", sans-serif';
  const w = ctx.measureText(text).width + 24, h = mobile ? 36 : 30;
  x = Math.max(w / 2 + 8, Math.min(MAP_W - w / 2 - 8, x));
  ctx.fillStyle = '#14271ff2'; ctx.strokeStyle = muted ? '#a39171' : '#e6cb89'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = muted ? '#c4b997' : '#f4dda8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y); ctx.restore();
}
function drawGate(t) {
  const x = GATE_POS[0], y = GATE_POS[1];
  ctx.strokeStyle = state.life <= 2 ? '#f1956c' : '#e9d295'; ctx.lineWidth = 2; ctx.globalAlpha = .3 + Math.sin(t * 1.3) * .08;
  ctx.beginPath(); ctx.ellipse(x, y + 9, 34, 17, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
  for (let i = 0; i < 5; i++) ellipse(x - 18 + i * 9, y - 74, 2.2, 2.2, i < state.life ? '#eee0aa' : '#493b31');
  if (gateFlash > 0) { ctx.globalAlpha = gateFlash * 1.6; ctx.strokeStyle = '#ff594e'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(x, y - 20, 50 + (1 - gateFlash) * 10, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
}
function drawTower(tower, t) {
  const p = PLINTHS[tower.plinthId], spring = towerSprings[tower.plinthId].getScale(), size = tower.type === 'ballista' ? 106 : 100;
  ellipse(p.x, p.y + 2, 30, 11, '#07151177');
  if (tower.type === 'lantern') {
    ctx.globalAlpha = .11 + Math.sin(t * 2) * .025; ellipse(p.x, p.y - 21, 36, 30, '#6cdec6'); ctx.globalAlpha = 1;
    for (let i = 0; i < 3; i++) { const a = t * .8 + i * Math.PI * 2 / 3; ellipse(p.x + Math.cos(a) * 26, p.y - 35 + Math.sin(a) * 9, 1.5, 1.5, '#b9f0cb'); }
  }
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(spring.scaleX, spring.scaleY);
  ctx.drawImage(assets[`tower-${tower.type}`], -size * .5, -size * .85, size, size); ctx.restore();
}
function drawEnemy(e, t, alpha) {
  const v = enemyVisuals[e.id], size = e.type === 'ram' ? 96 : e.type === 'stalker' ? 72 : 64;
  const x = v.seen ? v.x + (e.x - v.x) * alpha : e.x, y = v.seen ? v.y + (e.y - v.y) * alpha : e.y;
  const bob = springOptions.reducedMotion ? 0 : Math.sin(t * (e.type === 'wisp' ? 4 : 9) + e.id) * (e.type === 'wisp' ? 3 : 1.2);
  ellipse(x, y + 2, size * .22, size * .075, '#06161477');
  if (e.markUntil > state.tick) {
    ctx.strokeStyle = '#88ebd433'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(x, y, size * .28, size * .1, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#88ebd4'; ctx.lineWidth = 1.7; ctx.stroke();
    ctx.fillStyle = '#efd89b'; ctx.beginPath(); ctx.moveTo(x, y - size * .86); ctx.lineTo(x + 4, y - size * .86 - 6); ctx.lineTo(x, y - size * .86 - 12); ctx.lineTo(x - 4, y - size * .86 - 6); ctx.closePath(); ctx.fill();
  }
  const s = v.spring.getScale();
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(s.scaleX, s.scaleY);
  ctx.drawImage(assets[`enemy-${e.type}`], -size * .5, -size * .78, size, size);
  if (v.flash > 0 && !springOptions.reducedMotion) { ctx.globalAlpha = v.flash / .12 * .75; ctx.drawImage(whiteSprites[e.type], -size * .5, -size * .78, size, size); }
  ctx.restore();
  if (e.hp < e.maxHP || e.type === 'ram') {
    const w = e.type === 'ram' ? 40 : 28, by = y - size * .72 - 5;
    ctx.fillStyle = '#091a16d9'; ctx.fillRect(x - w / 2 - 1, by - 1, w + 2, hpHeight + 2);
    ctx.fillStyle = e.markUntil > state.tick ? '#91dec0' : '#d3ce9b'; ctx.fillRect(x - w / 2, by, w * e.hp / e.maxHP, hpHeight);
  }
}
function drawProjectiles(alpha) {
  for (const p of state.projectiles) {
    let tx = p.targetX, ty = p.targetY;
    for (const e of state.enemies) if (e.id === p.targetId) { tx = e.x; ty = e.y; break; }
    const progress = Math.max(0, Math.min(1, (state.tick - 1 + alpha - p.startTick) / (p.hitTick - p.startTick)));
    const arc = p.type === 'lantern' ? 50 : 30, fy = p.fromY - 48;
    const x = p.fromX + (tx - p.fromX) * progress, y = fy + (ty - 18 - fy) * progress - 4 * arc * progress * (1 - progress);
    const angle = Math.atan2(ty - 18 - fy - 4 * arc * (1 - 2 * progress), tx - p.fromX);
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.strokeStyle = colors[p.type]; ctx.lineWidth = p.heavy ? 3 : 1; ctx.globalAlpha = .7;
    ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(p.heavy ? -36 : -23, 0); ctx.stroke(); ctx.globalAlpha = 1;
    const cell = p.type === 'archer' ? 0 : p.type === 'lantern' ? 1 : 2, size = p.heavy ? 47 : 33;
    ctx.drawImage(assets['vfx-atlas'], cell * 64, 0, 64, 64, -size / 2, -size / 2, size, size); ctx.restore();
  }
}
function updateAndDrawEffects(dt) {
  for (const r of rings) {
    if (r.life <= 0) continue; r.life -= dt;
    const u = Math.max(0, r.life / r.duration), radius = r.radius * (1 - u);
    ctx.globalAlpha = u * .8;
    if (r.burst) { const size = r.radius * (1.8 - u * .8); ctx.drawImage(assets['vfx-atlas'], 192, 0, 64, 64, r.x - size / 2, r.y - size / 2, size, size); }
    else { ctx.fillStyle = '#68d6bd15'; ctx.strokeStyle = r.color; ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.arc(r.x, r.y, radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  }
  for (const p of particles) {
    if (p.life <= 0) continue; p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 40 * dt;
    ctx.globalAlpha = Math.max(0, p.life / p.duration); ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, p.size, p.size);
  }
  ctx.textAlign = 'center';
  for (const n of numbers) {
    if (n.life <= 0) continue; n.life -= dt;
    if (!springOptions.reducedMotion) n.y -= dt * 24;
    ctx.globalAlpha = Math.min(1, Math.max(0, n.life / .25)); ctx.font = n.crit ? critFont : damageFont;
    ctx.lineWidth = 3; ctx.strokeStyle = '#13221ed9'; ctx.strokeText(n.text, n.x, n.y); ctx.fillStyle = n.color; ctx.fillText(n.text, n.x, n.y);
  }
  ctx.textAlign = 'left'; ctx.globalAlpha = 1;
}
function frame(now) {
  if (!ready) return;
  const dt = lastTime ? Math.min((now - lastTime) / 1000, .1) : 0; lastTime = now;
  const feel = feelEngine.update(dt);
  if (!feel.reducedMotion) visualTime += dt;
  if (!document.hidden && state.status === 'battle') {
    accumulator += feel.simDt;
    while (accumulator >= 1 / TICK_HZ && state.status === 'battle') {
      accumulator -= 1 / TICK_HZ;
      for (let i = 0; i < speed && state.status === 'battle'; i++) {
        for (const e of state.enemies) { const v = enemyVisuals[e.id]; v.x = e.x; v.y = e.y; v.seen = true; }
        handleEvents(sim.step(state));
      }
      if (feelEngine.isHitStopActive()) { accumulator = 0; break; }
    }
    const baseline = waveIntensity[state.wave] || .45;
    let hasRam = false;
    for (const enemy of state.enemies) if (enemy.type === 'ram') { hasRam = true; break; }
    const intensity = state.status === 'battle' ? Math.min(1, baseline * (.65 + Math.min(state.enemies.length, 8) * .044) + (hasRam ? .12 : 0)) : 0;
    sc.setCombatIntensity(intensity); syncHUD();
  }
  updateMobileBattle(now, dt);
  for (const s of towerSprings) s.step(dt, undefined, springOptions);
  for (const v of enemyVisuals) { v.spring.step(dt, undefined, springOptions); v.flash = Math.max(0, v.flash - dt); }
  gateFlash = Math.max(0, gateFlash - dt);
  ctx.setTransform(renderScale, 0, 0, canvas.height / MAP_H, 0, 0);
  ctx.fillStyle = '#0d1715'; ctx.fillRect(0, 0, MAP_W, MAP_H);
  ctx.save(); ctx.translate(feel.shake.x, feel.shake.y); ctx.translate(MAP_W / 2, MAP_H / 2); ctx.rotate(feel.shake.roll); ctx.translate(-MAP_W / 2, -MAP_H / 2);
  ctx.drawImage(assets['battlefield-map'], 0, 0, MAP_W, MAP_H);
  atmosphere(visualTime); drawGate(visualTime);
  if (state.status === 'planning') drawPlanning(visualTime);
  for (const tower of state.towers) drawTower(tower, visualTime);
  const alpha = state.status === 'battle' ? accumulator * TICK_HZ : 1;
  for (const e of state.enemies) drawEnemy(e, visualTime, alpha);
  drawProjectiles(alpha); updateAndDrawEffects(dt); ctx.restore();
  requestAnimationFrame(frame);
}
async function boot() {
  const names = ['battlefield-map', 'vfx-atlas', ...types.map(t => `tower-${t}`), ...Object.keys(ENEMY_TYPES).map(t => `enemy-${t}`)];
  await Promise.all(names.map(name => new Promise((resolve, reject) => {
    const img = new Image(); img.onload = () => { assets[name] = img; resolve(); }; img.onerror = () => reject(new Error(`无法加载 ${name}`)); img.src = `./assets/${name}.png`;
  })));
  for (const type of Object.keys(ENEMY_TYPES)) {
    const sprite = assets[`enemy-${type}`], c = document.createElement('canvas'); c.width = sprite.width; c.height = sprite.height;
    const g = c.getContext('2d'); g.drawImage(sprite, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); whiteSprites[type] = c;
  }
  for (const token of (params.get('build') || '').split(',')) {
    const match = /^([0-4]):(archer|lantern|ballista)$/.exec(token);
    if (match) sim.placeTower(state, Number(match[1]), match[2]);
  }
  setSpeed(params.get('speed')); ready = true; $('loading').hidden = true; hudKey = ''; resize(); refreshCoverage(); syncHUD();
  if (params.get('autostart') === '1' && state.towers.length) startBattle();
  requestAnimationFrame(frame);
}
boot().catch(error => { $('loading').textContent = `${error.message}，请刷新重试。`; console.error(error); });
window.addEventListener('pagehide', () => { sc.dispose(); audioEngine.dispose(); feelEngine.dispose(); }, { once: true });
