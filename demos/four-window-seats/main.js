import { STAGE_WIDTH, STAGE_HEIGHT, SEATS, BLANK, CAT_IDS, CHARACTERS, RULES, INDICATORS, createPuzzleSession, parseUrlOptions } from './puzzle-core.mjs';
import { createAudioEngine } from '../../shared/audio-engine.js';
import { createFeelEngine, createCornerControls, createSquashSpring } from '../../shared/feel-engine.js';
import { createWindowSeatsSoundscape } from '../../shared/soundscapes/d09-window-seats.js';

const $ = (s) => document.querySelector(s);
const app = $('#app'), stage = $('.tearoom'), canvas = $('#scene'), backdrop = $('#backdrop');
const ctx = canvas.getContext('2d'), bgCtx = backdrop.getContext('2d');
const options = parseUrlOptions(window.location.search);
const session = createPuzzleSession();
const audioEngine = createAudioEngine();
const feelEngine = createFeelEngine(options.reducedMotion ? { initialReducedMotion: true } : {});
const soundscape = createWindowSeatsSoundscape(audioEngine);
const springs = SEATS.map(() => createSquashSpring());
const motions = new Map();
let snapshot = session.getSnapshot(), reducedMotion = feelEngine.isReducedMotion();
let ready = false, hover = -1, drag = null, frameId = 0, lastFrame = 0, suppressClickUntil = 0;
let solvedAt = 0, ruleTimers = [], drawScale = 1, stageRatio = 1;
const images = {};
const particles = Array.from({ length: 26 }, (_, i) => ({ x: 350 + (i * 73 % 300), y: 80 + (i * 97 % 470), r: 1.2 + i % 3 * .55, phase: i * 2.39 }));
const panAt = (index) => index == null || index < 0 ? 0 : (SEATS[index].x / STAGE_WIDTH * 2 - 1) * .7;
const reduced = () => reducedMotion;

CAT_IDS.forEach((id) => {
  const cat = CHARACTERS[id];
  const button = document.createElement('button');
  button.type = 'button'; button.className = 'cat-card'; button.dataset.cat = id;
  button.setAttribute('aria-pressed', 'false');
  button.innerHTML = `<img src="${cat.asset}" alt="" draggable="false"><span class="cat-info"><span class="cat-name">${cat.name}<small>${cat.en}</small></span><span class="cat-prop">${({ M: '小蕨', D: '罗盘', E: '银铃' })[id]}</span><span class="cat-chip">候座</span></span>`;
  $('#tray').append(button);
  button.addEventListener('click', () => { if (performance.now() > suppressClickUntil) select(id); });
  button.addEventListener('pointerdown', (e) => beginPointer(e, id));
  button.addEventListener('lostpointercapture', () => { if (drag?.target === button) cancelDrag(); });
});
const seatButtons = SEATS.map((seat) => {
  const button = document.createElement('button');
  button.type = 'button'; button.className = 'seat-target'; button.dataset.seat = seat.index;
  button.style.left = `${seat.fracX * 100}%`;
  button.style.top = `${seat.fracY * 100}%`;
  button.addEventListener('click', () => { if (performance.now() > suppressClickUntil) interactSeat(seat.index); });
  button.addEventListener('pointerdown', (e) => { const id = snapshot.slots[seat.index]; if (id !== BLANK) beginPointer(e, id); });
  button.addEventListener('lostpointercapture', () => { if (drag?.target === button) cancelDrag(); });
  button.addEventListener('pointerenter', () => { hover = seat.index; requestDraw(); });
  button.addEventListener('pointerleave', () => { if (!drag?.moving) hover = -1; requestDraw(); });
  button.addEventListener('focus', () => { hover = seat.index; requestDraw(); });
  button.addEventListener('blur', () => { hover = -1; requestDraw(); });
  $('#seat-targets').append(button);
  return button;
});
const ruleNodes = RULES.map((rule, i) => {
  const li = document.createElement('li'); li.className = 'rule';
  li.innerHTML = `<span class="rule-number" aria-hidden="true">${i + 1}.</span><span class="rule-text">${rule.text}</span><span class="rule-badge"></span>`;
  $('#rules').append(li); return li;
});

function syncUI(message) {
  snapshot = session.getSnapshot();
  Object.assign(app.dataset, { slots: snapshot.slots.join(','), solved: String(snapshot.solved), seated: String(snapshot.seatedCount), rules: snapshot.ruleStates.join(','), canUndo: String(snapshot.canUndo), canClear: String(snapshot.canClear), reducedMotion: String(reducedMotion) });
  CAT_IDS.forEach((id) => {
    const button = $(`[data-cat="${id}"]`), seated = snapshot.slots.includes(id);
    button.setAttribute('aria-pressed', String(snapshot.active === id));
    button.dataset.seated = seated;
    button.querySelector('.cat-chip').textContent = seated ? '已入座' : '候座';
    button.setAttribute('aria-label', `${CHARACTERS[id].name} ${CHARACTERS[id].en}，${CHARACTERS[id].prop}，${seated ? '已入座' : '候座'}，选择或拖动`);
  });
  seatButtons.forEach((button, i) => {
    const id = snapshot.slots[i];
    button.setAttribute('aria-label', `${SEATS[i].label}，${id === BLANK ? '空座' : CHARACTERS[id].name}。${snapshot.active ? '点击放置或交换' : '点击选择猫咪'}`);
    button.setAttribute('aria-pressed', String(id !== BLANK && snapshot.active === id));
  });
  ruleNodes.forEach((li, i) => { li.dataset.state = snapshot.ruleStates[i]; li.querySelector('.rule-badge').textContent = INDICATORS[snapshot.ruleStates[i]]; });
  $('#btn-undo').disabled = !snapshot.canUndo; $('#btn-clear').disabled = !snapshot.canClear;
  $('#btn-empty').setAttribute('aria-pressed', String(snapshot.active === BLANK));
  $('#empty-label').textContent = CAT_IDS.includes(snapshot.active) && snapshot.slots.includes(snapshot.active) ? '移回候座' : '留空';
  $('#seat-count').textContent = `${snapshot.seatedCount} / 3 已入座`;
  $('#solved-note').hidden = !snapshot.solved;
  $('#announcement').textContent = snapshot.solved ? '三条心愿都满足了。阳光、茶香，还有恰到好处的留白。' : message || snapshot.announcement;
  requestDraw();
}
function select(id) {
  const result = session.select(id);
  if (CAT_IDS.includes(id)) soundscape.playTilePickup(panAt(snapshot.slots.indexOf(id)));
  syncUI(); return result;
}
function interactSeat(i) {
  if (snapshot.active !== null) {
    if (snapshot.active === snapshot.slots[i] && snapshot.active !== BLANK) select(null);
    else placeAt(i);
  } else if (snapshot.slots[i] !== BLANK) select(snapshot.slots[i]);
  else { hover = i; syncUI('这里还空着，先选一位小伙伴吧。'); }
}
function perform(operation) {
  const before = session.getSnapshot();
  const change = operation();
  if (!change) { syncUI(); return null; }
  const after = session.getSnapshot(), now = performance.now();
  for (const timer of ruleTimers) clearTimeout(timer);
  ruleTimers = [];
  CAT_IDS.forEach((id) => {
    const from = before.slots.indexOf(id), to = after.slots.indexOf(id);
    if (to < 0 || from === to) { if (to < 0) motions.delete(id); return; }
    const end = SEATS[to];
    let start = from < 0 ? { x: end.x, y: end.y - 65 } : SEATS[from];
    if (drag?.moving && drag.id === id) start = clientToStage(drag.displayX, drag.displayY);
    if (!reduced()) motions.set(id, { from: start, to: end, start: now, seat: to });
    else { springs[to].trigger(1.18); springs[to].reset(); }
  });
  const pan = panAt(change.toSeat ?? change.fromSeat);
  if (change.kind === 'undo') soundscape.playUndo(0);
  else if (change.kind === 'clear') soundscape.playClear();
  else if (change.kind === 'swap') soundscape.playTileSwap(pan);
  else if (change.kind === 'lift') soundscape.playTilePickup(pan);
  else if (change.kind === 'place') soundscape.playTilePlace(pan);
  change.newlySatisfied.forEach((i, n) => {
    ruleNodes[i].classList.remove('new-pass');
    ruleTimers.push(setTimeout(() => {
      soundscape.playRuleSatisfied(i + 1, pan);
      ruleNodes[i].classList.add('new-pass');
    }, 100 + n * 150));
  });
  if (change.newlyConflicted.length) soundscape.playRuleConflict(pan);
  if (after.solved && !before.solved) { solvedAt = now; soundscape.playPuzzleSolved(); }
  syncUI(); return change;
}
function placeAt(index, id) { return perform(() => session.placeAt(index, id)); }
function swap(a, b) { return perform(() => session.swap(a, b)); }
function lift(index) { return perform(() => session.lift(index)); }
function undo() { cancelDrag(); return perform(() => session.undo()); }
function handleClear() { cancelDrag(); return perform(() => session.clear()); }
function applyPreset(name) { cancelDrag(); return perform(() => session.applyPreset(name)); }
$('#btn-empty').addEventListener('click', () => {
  const index = snapshot.slots.indexOf(snapshot.active);
  if (CAT_IDS.includes(snapshot.active) && index >= 0) lift(index);
  else select(snapshot.active === BLANK ? null : BLANK);
});
$('#btn-undo').addEventListener('click', undo);
$('#btn-clear').addEventListener('click', handleClear);
window.addEventListener('keydown', (e) => {
  if (e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable) return;
  if (e.key === 'Escape') { cancelDrag(); select(null); return; }
  // Never mutate seats or history mid-drag; prevents pointerup from lifting a displaced occupant.
  if (drag?.moving) return;
  if (e.key.toLowerCase() === 'z' && !e.shiftKey) { cancelDrag(); e.preventDefault(); undo(); }
  else if (/^[1-4]$/.test(e.key) && !e.metaKey && !e.ctrlKey) { cancelDrag(); e.preventDefault(); interactSeat(Number(e.key) - 1); }
});

function clientToStage(x, y) {
  const rect = stage.getBoundingClientRect();
  return { x: (x - rect.left) / rect.width * STAGE_WIDTH, y: (y - rect.top) / rect.height * STAGE_HEIGHT };
}
function seatAt(x, y) {
  const p = clientToStage(x, y);
  if (p.y < 300 || p.y > 640 || p.x < 80 || p.x > 1240) return -1;
  return SEATS.reduce((best, s) => Math.abs(s.x - p.x) < Math.abs(SEATS[best].x - p.x) ? s.index : best, 0);
}
function isOverWaitingTray(x, y) {
  const trayEl = $('.waiting');
  if (!trayEl) return false;
  const r = trayEl.getBoundingClientRect();
  return x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 8 && y <= r.bottom + 8;
}
function beginPointer(e, id) {
  if (e.button !== 0 || !e.isPrimary || drag) return;
  drag = { id, pointerId: e.pointerId, target: e.currentTarget, startX: e.clientX, startY: e.clientY, x: e.clientX, y: e.clientY, displayX: e.clientX, displayY: e.clientY, moving: false, tilt: 0, origin: snapshot.slots.indexOf(id) };
  try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
}
window.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.pointerId) return;
  drag.tilt = Math.max(-.12, Math.min(.12, (e.clientX - drag.x) * .009));
  drag.x = e.clientX; drag.y = e.clientY;
  if (!drag.moving && Math.hypot(drag.x - drag.startX, drag.y - drag.startY) > 6) {
    drag.moving = true; motions.delete(drag.id); select(drag.id);
    const img = $('#drag-cat'); img.src = CHARACTERS[drag.id].asset;
    img.style.width = `${248 * stageRatio}px`;
    img.hidden = false; document.body.classList.add('dragging');
  }
  if (drag.moving) {
    e.preventDefault();
    hover = seatAt(e.clientX, e.clientY);
    const trayEl = $('.waiting');
    if (trayEl) trayEl.dataset.dropLift = String(hover < 0 && drag.origin >= 0 && isOverWaitingTray(e.clientX, e.clientY));
    requestDraw();
  }
}, { passive: false });
window.addEventListener('pointerup', (e) => {
  if (!drag || e.pointerId !== drag.pointerId) return;
  if (drag.moving) {
    suppressClickUntil = performance.now() + 350;
    const to = seatAt(e.clientX, e.clientY);
    if (to >= 0) placeAt(to, drag.id);
    else if (drag.origin >= 0 && isOverWaitingTray(e.clientX, e.clientY)) {
      const liveOrigin = snapshot.slots.indexOf(drag.id);
      if (liveOrigin >= 0) lift(liveOrigin);
    }
  }
  cancelDrag();
});
window.addEventListener('pointercancel', cancelDrag);
window.addEventListener('blur', cancelDrag);
function cancelDrag() {
  if (drag) { const d = drag; drag = null; try { if (d.target.hasPointerCapture(d.pointerId)) d.target.releasePointerCapture(d.pointerId); } catch {} }
  const trayEl = $('.waiting');
  if (trayEl) delete trayEl.dataset.dropLift;
  $('#drag-cat').hidden = true; document.body.classList.remove('dragging'); hover = -1; requestDraw();
}

function ellipse(context, x, y, rx, ry, color) {
  context.beginPath(); context.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); context.fillStyle = color; context.fill();
}
function paintBackdrop() {
  if (!ready) return;
  bgCtx.setTransform(drawScale, 0, 0, drawScale, 0, 0);
  bgCtx.drawImage(images.background, 0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  const wash = bgCtx.createLinearGradient(490, 120, 370, 590);
  wash.addColorStop(0, '#fff6cb00'); wash.addColorStop(.6, '#fff0b41c'); wash.addColorStop(1, '#ffedb900');
  bgCtx.fillStyle = wash; bgCtx.beginPath(); bgCtx.moveTo(460, 65); bgCtx.lineTo(620, 65); bgCtx.lineTo(580, 590); bgCtx.lineTo(245, 590); bgCtx.closePath(); bgCtx.fill();
  SEATS.forEach((s) => {
    ellipse(bgCtx, s.x, s.y + 2, 92, 18, s.isWindow ? '#ffe4a027' : '#fff0ca12');
    bgCtx.beginPath(); bgCtx.ellipse(s.x, s.y + 3, 93, 18, 0, 0, Math.PI); bgCtx.strokeStyle = s.isWindow ? '#ffe5a080' : '#f6deb345'; bgCtx.lineWidth = 2; bgCtx.stroke();
    const width = s.isWindow ? Math.max(114, 58 / stageRatio) : Math.max(36, 20 / stageRatio);
    const tagHeight = Math.max(35, 18 / stageRatio);
    bgCtx.fillStyle = s.isWindow ? '#f7e7bf' : '#ead8b8';
    bgCtx.beginPath(); bgCtx.roundRect(s.x - width / 2, 602 - tagHeight / 2, width, tagHeight, 5); bgCtx.fill();
    bgCtx.strokeStyle = '#ad8d5d'; bgCtx.lineWidth = 1; bgCtx.setLineDash([2, 3]); bgCtx.stroke(); bgCtx.setLineDash([]);
    bgCtx.font = `${Math.max(17, 10 / stageRatio)}px ${s.isWindow ? '"PingFang SC", sans-serif' : 'Georgia, serif'}`; bgCtx.textAlign = 'center'; bgCtx.textBaseline = 'middle'; bgCtx.fillStyle = '#493e28'; bgCtx.fillText(s.isWindow ? '2 · 窗边' : `${s.index + 1}`, s.x, 602);
  });
}
const solvedGlow = ctx.createRadialGradient(590, 465, 10, 590, 465, 540);
solvedGlow.addColorStop(0, 'rgba(255,225,137,0.23)');
solvedGlow.addColorStop(1, 'rgba(255,225,137,0)');
function resize() {
  const rect = stage.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, rect.width <= 500 ? 1.5 : 2);
  stageRatio = rect.width / STAGE_WIDTH;
  const width = Math.round(rect.width * dpr), height = Math.round(rect.height * dpr);
  if (canvas.width !== width || canvas.height !== height) {
    for (const c of [canvas, backdrop]) { c.width = width; c.height = height; }
    drawScale = width / STAGE_WIDTH;
  }
  paintBackdrop(); requestDraw();
}
function drawCat(id, x, y, scaleX = 1, scaleY = 1, alpha = 1) {
  const cat = CHARACTERS[id]; ctx.save(); ctx.globalAlpha = alpha;
  ellipse(ctx, x, y + 1, 61, 10, '#392e2440');
  ctx.translate(x, y); ctx.scale(scaleX, scaleY);
  ctx.drawImage(images[id], -248 * cat.anchorX, -248 * cat.anchorY, 248, 248);
  ctx.restore();
}
function draw(now) {
  frameId = 0;
  if (!ready || document.hidden) return;
  const dt = Math.min((now - lastFrame) / 1000 || .016, .05); lastFrame = now;
  const time = reduced() ? 0 : now / 1000;
  ctx.setTransform(drawScale, 0, 0, drawScale, 0, 0); ctx.clearRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  if (snapshot.solved) {
    const bloom = reduced() ? 1 : Math.min(1, (now - solvedAt) / 850);
    ctx.save(); ctx.globalAlpha = bloom; ctx.fillStyle = solvedGlow; ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT); ctx.restore();
  }
  ctx.fillStyle = '#ffedaf0e';
  ctx.beginPath();
  for (const p of particles) {
    const x = p.x + Math.sin(time * .22 + p.phase) * 16, y = p.y + Math.sin(time * .16 + p.phase) * 21;
    const r = p.r * 2.3;
    ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.fillStyle = '#fff4c789';
  ctx.beginPath();
  for (const p of particles) {
    const x = p.x + Math.sin(time * .22 + p.phase) * 16, y = p.y + Math.sin(time * .16 + p.phase) * 21;
    ctx.moveTo(x + p.r, y); ctx.arc(x, y, p.r, 0, Math.PI * 2);
  }
  ctx.fill();
  SEATS.forEach((seat, i) => {
    const id = snapshot.slots[i], active = hover === i || (id !== BLANK && snapshot.active === id);
    if (active) {
      ellipse(ctx, seat.x, 558, 100, 24, '#fff0bc37');
      ctx.beginPath(); ctx.ellipse(seat.x, 558, 99, 23, 0, 0, Math.PI * 2); ctx.strokeStyle = '#fff1bf'; ctx.lineWidth = 3; ctx.stroke();
      if (hover === i && id !== BLANK && CAT_IDS.includes(snapshot.active) && snapshot.active !== id) {
        ctx.font = 'bold 31px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff4d1'; ctx.fillText('⇄', seat.x, 649);
      }
    }
    const spring = springs[i].step(dt);
    if (id === BLANK || motions.has(id)) return;
    const ghost = drag?.moving && drag.id === id;
    const breath = reduced() ? 1 : 1 + Math.sin(time * 1.8 + CAT_IDS.indexOf(id) * 2) * .012;
    if (snapshot.solved) ellipse(ctx, seat.x, 539, 86, 27, '#ffe6a024');
    drawCat(id, seat.x, seat.y, spring.scaleX, spring.scaleY * breath, ghost ? .22 : 1);
  });
  for (const [id, motion] of motions) {
    const t = Math.min(1, (now - motion.start) / 220), ease = t * t * (3 - 2 * t);
    drawCat(id, motion.from.x + (motion.to.x - motion.from.x) * ease, motion.from.y + (motion.to.y - motion.from.y) * ease - 60 * 4 * t * (1 - t));
    if (t === 1) { motions.delete(id); springs[motion.seat].trigger(1.18); }
  }
  if (snapshot.solved && !reduced()) {
    for (let i = 0; i < 18; i++) {
      const x = 140 + (i * 83 % 1020) + Math.sin(time * .4 + i) * 12, y = 560 - ((time * 15 + i * 21) % 280);
      ellipse(ctx, x, y, 1.6, 1.6, '#fff2bf90');
    }
  }
  if (drag?.moving) {
    const follow = reduced() ? 1 : 1 - Math.exp(-dt * 36);
    drag.displayX += (drag.x - drag.displayX) * follow; drag.displayY += (drag.y - drag.displayY) * follow;
    const size = 248 * stageRatio;
    $('#drag-cat').style.transform = `translate(${drag.displayX - size / 2}px,${drag.displayY - size * .92}px) rotate(${reduced() ? 0 : drag.tilt}rad) scale(1.08)`;
    drag.tilt *= .85;
  }
  if (!reduced() || drag?.moving || motions.size) requestDraw();
}
function requestDraw() { if (!frameId && ready && !document.hidden) frameId = requestAnimationFrame(draw); }
feelEngine.onReducedMotionChange((value) => {
  reducedMotion = value;
  if (value) { motions.clear(); springs.forEach((spring) => spring.reset()); }
  syncUI();
});
createCornerControls({ audioEngine, feelEngine, onReset: handleClear, position: 'top-right', theme: 'light', toolbarLabel: '声音与舒适度', labels: { mute: '关闭茶室声音', unmute: '开启茶室声音', motionFull: '开启动画', motionReduced: '减少动态效果', reset: '清空座位' } });
soundscape.startAmbience();
new ResizeObserver(resize).observe(stage);
document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelDrag(); cancelAnimationFrame(frameId); frameId = 0; } else { lastFrame = performance.now(); requestDraw(); } });
window.__D09__ = { getSnapshot: () => session.getSnapshot(), select, placeAt, swap, lift, undo, clear: handleClear, applyPreset };
if (options.state !== 'empty') session.applyPreset(options.state);
syncUI();
Promise.all([['background', './assets/window-bench-bg.png'], ...CAT_IDS.map((id) => [id, CHARACTERS[id].asset])].map(([id, src]) => new Promise((resolve, reject) => {
  const img = new Image(); img.onload = () => { images[id] = img; resolve(); }; img.onerror = () => reject(new Error(`图片加载失败：${src}`)); img.src = src;
}))).then(() => { ready = true; resize(); }).catch((error) => { $('#announcement').textContent = '茶室画面暂未载入，请刷新重试。座位按钮仍可使用。'; console.error(error); });
