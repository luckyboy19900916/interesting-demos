import {
  STAGE_WIDTH, STAGE_HEIGHT, PLACES, LANDMARKS, BOAT_MOOR_POS, LEGS,
  createInitialState, act, applyStatePreset, parseUrlOptions,
  getVoyageWaypoints, sampleVoyage, getRoutePreviewPaths, getChoiceCopy,
  hitTestChartPoint, hitTestChartPills,
} from './harbour-core.mjs';
import { createAudioEngine } from '../../shared/audio-engine.js';
import { createFeelEngine, createCornerControls } from '../../shared/feel-engine.js';
import { createFogHarbourSoundscape } from '../../shared/soundscapes/d02-fog-harbour.js';

const $ = id => document.getElementById(id);
const app = $('app');
const canvas = $('harbour');
const ctx = canvas.getContext('2d', { alpha: false });
const options = parseUrlOptions(window.location.search);
const audioEngine = createAudioEngine({ volumes: { master: 0.7, ambience: 0.54, music: 0.45, sfx: 0.7 } });
const feel = createFeelEngine(options.reducedMotion ? { initialReducedMotion: true } : {});
const squashSpring = feel.createSquashSpring({ stiffness: 320, damping: 19 });
let state = applyStatePreset(options.preset);
const soundscape = createFogHarbourSoundscape(audioEngine, { initialTide: state.tide });
soundscape.startAmbience();
audioEngine.onUnlock(() => soundscape.playFoghorn({ distance: 0.85, pan: -0.3 }));

let ready = false;
let transit = null;
let pose = { ...BOAT_MOOR_POS[state.at], angleRad: 0, facingLeft: false };
let hover = null;
let preview = { leftPoints: [], rightPoints: [] };
let paths = {};
let particles = [];
let lastWashback = null;
let mistTime = 0;
let clock = 0;
let audioClock = 0;
let nextHorn = 32;
let lastTime = 0;
let raf = 0;
let pixelScale = 1;
let dirty = true;

const controls = createCornerControls({
  audioEngine, feelEngine: feel, onReset: restart, position: 'top-right', theme: 'dark',
  toolbarLabel: '声音、动态效果与重新出航',
  labels: { mute: '关闭海港声音', unmute: '开启海港声音', motionReduced: '减少动态效果', motionFull: '恢复动态效果', reset: '回码头重新出航' },
});

// Small cached gradient sprites: no frame-time pixel access or shadow filters.
function glowSprite(inner, middle) {
  const surface = document.createElement('canvas');
  surface.width = surface.height = 128;
  const g = surface.getContext('2d');
  const gradient = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(0.24, middle);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gradient;
  g.fillRect(0, 0, 128, 128);
  return surface;
}
const goldGlow = glowSprite('#ffe6a7b8', '#f6cf8a44');
const tealGlow = glowSprite('#afffe37a', '#64c4b22c');
const coralGlow = glowSprite('#ffd3b478', '#e0895a28');
const mistSprite = glowSprite('#c8e0da25', '#bddbd023');
const beamGradient = ctx.createLinearGradient(0, 0, 430, 0);
beamGradient.addColorStop(0, '#ffe4a575');
beamGradient.addColorStop(0.25, '#f6cf8a25');
beamGradient.addColorStop(1, '#f6cf8a00');

const assets = {};
const assetPaths = {
  chart: './assets/harbour-chart.png',
  lighthouse: './assets/lighthouse-island.png',
  gate: './assets/tide-gate-rocks.png',
  boat: './assets/fishing-boat.png',
};

function makePath(points) {
  const path = new Path2D();
  if (points.length) {
    path.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) path.lineTo(...points[i]);
  }
  return path;
}

function syncChartLabels() {
  const narrow = window.innerWidth <= 650;
  const activeLegs = LEGS[state.at] || null;
  const leftTarget = activeLegs?.left ?? null;
  const isLamp = state.at === 'lamp';

  const lampEl = $('lbl-lamp');
  const shoalEl = $('lbl-shoal');
  const anchorEl = $('lbl-anchor');
  const gateEl = $('lbl-gate');
  const dockEl = $('lbl-dock');

  lampEl.textContent = narrow ? '灯塔' : '灯塔 · 有光的地方';
  shoalEl.textContent = narrow ? '浮标' : '浮标浅滩';
  anchorEl.textContent = state.checkpoint === 'anchor'
    ? (narrow ? '⚓ 锚湾' : '⚓ 锚湾 · 返航点')
    : (narrow ? '锚湾' : '锚湾 · 可落锚');
  gateEl.textContent = state.tide === 'high'
    ? (narrow ? '潮门 · 涨潮' : '潮门 · 涨潮涌浪')
    : (narrow ? '潮门 · 通航' : '潮门 · 水道已开');
  dockEl.textContent = '旧码头';

  anchorEl.dataset.saved = String(state.checkpoint === 'anchor');
  anchorEl.dataset.reachable = String(!isLamp && leftTarget === 'anchor');
  anchorEl.dataset.choice = !isLamp && leftTarget === 'anchor' ? 'left' : '';
  shoalEl.dataset.reachable = String(!isLamp && leftTarget === 'shoal');
  shoalEl.dataset.choice = !isLamp && leftTarget === 'shoal' ? 'left' : '';
  lampEl.dataset.reachable = String(!isLamp && (leftTarget === 'lamp' || activeLegs?.right === 'lamp'));
  lampEl.dataset.choice = isLamp ? '' : leftTarget === 'lamp' ? 'left' : activeLegs?.right === 'lamp' ? 'right' : '';
  gateEl.dataset.reachable = String(!isLamp);
  gateEl.dataset.choice = isLamp ? '' : 'right';
  dockEl.dataset.reachable = 'false';
  dockEl.dataset.choice = '';

  anchorEl.dataset.hovered = String(hover === 'left' && leftTarget === 'anchor');
  shoalEl.dataset.hovered = String(hover === 'left' && leftTarget === 'shoal');
  lampEl.dataset.hovered = String((hover === 'left' && leftTarget === 'lamp') || (hover === 'right' && !isLamp));
  gateEl.dataset.hovered = String(hover === 'right' && !isLamp);
}

function syncUI() {
  for (const key of ['at', 'checkpoint', 'tide', 'event', 'sailed', 'waited', 'returns']) app.dataset[key] = state[key];
  const reduced = feel.isReducedMotion();
  app.dataset.reducedMotion = String(reduced);
  document.documentElement.dataset.reducedMotion = String(reduced);
  app.dataset.busy = String(Boolean(transit));
  const copy = getChoiceCopy(state);
  $('tide-pill').textContent = copy.tideBadge;
  $('checkpoint-pill').textContent = copy.checkpointBadge;
  $('notice').textContent = transit ? (transit.voyage.isWashback ? '向潮门试探，听见浪声渐近……' : '小船离岸了，沿着微光慢慢前行。') : copy.notice;
  $('log-number').textContent = `航海记 / ${String(state.sailed).padStart(2, '0')}`;
  $('left-title').textContent = copy.leftTitle;
  $('left-sub').textContent = copy.leftSub;
  $('right-title').textContent = copy.rightTitle;
  $('right-sub').textContent = copy.rightSub;
  $('btn-left').dataset.hovered = String(hover === 'left');
  $('btn-right').dataset.hovered = String(hover === 'right');
  for (const id of ['btn-left', 'btn-right', 'btn-wait']) $(id).disabled = !ready || Boolean(transit) || state.at === 'lamp';
  $('route-controls').setAttribute('aria-busy', String(Boolean(transit)));
  $('route-controls').hidden = state.at === 'lamp';
  $('arrival-log').hidden = state.at !== 'lamp';
  if (state.at === 'lamp') {
    $('arrival-route').textContent = state.routeTaken === 'tide-gate' ? '经潮门近路 · 抵达灯塔' : '经内湾航路 · 抵达灯塔';
    $('count-sailed').textContent = state.sailed;
    $('count-waited').textContent = state.waited;
    $('count-returns').textContent = state.returns;
    $('arrival-log').setAttribute('aria-description', copy.arrivalSummary);
  }
  preview = getRoutePreviewPaths(state);
  paths = { left: makePath(preview.leftPoints), right: makePath(preview.rightPoints) };
  syncChartLabels();
  dirty = true;
  requestFrame();
}

function clearVoyage() {
  transit = null;
  particles = [];
  hover = null;
  feel.reset();
  squashSpring.reset();
  soundscape.setSailState({ speed: 0, pan: 0 });
  for (const id of ['btn-left', 'btn-right']) $(id).dataset.hovered = 'false';
  canvas.style.cursor = 'default';
}

function restart() {
  const focusWasArrival = $('arrival-log').contains(document.activeElement);
  clearVoyage();
  state = createInitialState();
  pose = { ...BOAT_MOOR_POS.dock, angleRad: 0, facingLeft: false };
  soundscape.setTideState(state.tide);
  syncUI();
  if (focusWasArrival) $('btn-left').focus({ preventScroll: true });
  return state;
}

function setPreset(preset) {
  clearVoyage();
  state = applyStatePreset(preset);
  pose = { ...BOAT_MOOR_POS[state.at], angleRad: 0, facingLeft: false };
  soundscape.setTideState(state.tide);
  syncUI();
  return state;
}

function choose(choice) {
  if (!ready || transit || state.at === 'lamp' || !['left', 'right', 'wait'].includes(choice)) return state;
  void audioEngine.unlock();
  const next = act(state, choice);
  if (next === state) return state;
  if (choice === 'wait') {
    state = next;
    soundscape.playTideChange(state.tide);
    syncUI();
    return state;
  }
  const voyage = getVoyageWaypoints(state.at, choice, next.event, next.at);
  transit = { voyage, next, elapsed: 0, impacted: false, focusArrival: document.activeElement?.matches('#btn-left, #btn-right') };
  soundscape.setSailState({ speed: 0.7, pan: (pose.x - 640) / 640 });
  hover = null;
  syncUI();
  return next;
}

function washback(x, y, impactProgress) {
  feel.addTrauma(0.58);
  feel.triggerHitStop(55, 'washback');
  squashSpring.trigger(1.22, { reducedMotion: feel.isReducedMotion() });
  soundscape.playWashback(0.35);
  lastWashback = { boatX: Number(x.toFixed(2)), boatY: Number(y.toFixed(2)), splashX: Number(x.toFixed(2)), splashY: Number(y.toFixed(2)), impactProgress: Number(impactProgress.toFixed(4)) };
  if (!feel.isReducedMotion()) {
    particles = Array.from({ length: 32 }, (_, i) => {
      const angle = -Math.PI + (i / 31) * Math.PI;
      const speed = 55 + ((i * 37) % 97);
      return { x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 25, age: 0, life: 0.65 + (i % 5) * 0.08, radius: 1.5 + i % 3 };
    });
  }
}

function finishVoyage() {
  const focusArrival = transit.focusArrival;
  state = transit.next;
  transit = null;
  pose = { ...pose, ...BOAT_MOOR_POS[state.at] };
  soundscape.setSailState({ speed: 0, pan: (pose.x - 640) / 640 });
  if (state.event === 'anchor') soundscape.playAnchorDrop(-0.4);
  if (state.at === 'lamp') soundscape.playLighthouseBell(0.2);
  syncUI();
  if (state.at === 'lamp' && focusArrival) $('arrival-title').focus({ preventScroll: true });
}

function ellipse(x, y, rx, ry, color, width = 1) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function drawWater(t) {
  ctx.strokeStyle = '#b5ddd51c';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 24; i++) {
    const x = 290 + ((i * 173) % 850) + Math.sin(t * 0.2 + i) * 12;
    const y = 285 + ((i * 79) % 360);
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + 10, y - 3, x + 30, y + 3, x + 46 + i % 17, y);
  }
  ctx.stroke();
}

function drawRoutes(t) {
  if (state.at === 'lamp') return;
  for (const side of ['left', 'right']) {
    const color = side === 'left' ? '#64c4b2' : state.tide === 'high' ? '#e0895a' : '#7be0c3';
    ctx.strokeStyle = color;
    ctx.globalAlpha = hover === side ? 0.22 : 0.1;
    ctx.lineWidth = hover === side ? 15 : 9;
    ctx.stroke(paths[side]);
    ctx.globalAlpha = hover === side ? 1 : 0.8;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 10]);
    ctx.lineDashOffset = -t * 11;
    ctx.stroke(paths[side]);
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    const points = preview[`${side}Points`];
    if (points.length) {
      const [x, y] = points[points.length - 1];
      const radius = 44 + Math.sin(t * 1.5) * 3;
      ctx.drawImage(side === 'left' ? tealGlow : goldGlow, x - radius, y - radius, radius * 2, radius * 2);
      ellipse(x, y, 14, 7, color, 1.5);
    }
  }
}

function drawBuoy(place, saved, t) {
  const { x, y } = place;
  const color = saved ? '#f6cf8a' : '#8fd8c7';
  const pulse = (t * 0.22) % 1;
  ellipse(x, y, 17 + pulse * 14, 6 + pulse * 6, saved ? '#f6cf8a45' : '#8fd8c736');
  ellipse(x, y, 18, 7, color, saved ? 1.5 : 1);
  if (saved) {
    ctx.drawImage(goldGlow, x - 42, y - 42, 84, 84);
    ellipse(x, y, 32, 15, '#f6cf8a80', 1.3);
  }
  ctx.fillStyle = '#163d3d';
  ctx.beginPath();
  ctx.moveTo(x - 8, y);
  ctx.lineTo(x, y - 18);
  ctx.lineTo(x + 8, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#f6e4a3';
  ctx.beginPath();
  ctx.arc(x, y - 18, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(goldGlow, x - 15, y - 33, 30, 30);
}

function drawLighthouse(t) {
  const l = LANDMARKS.lighthouse;
  const width = l.width * 0.86;
  const height = l.height * 0.86;
  ctx.save();
  ctx.translate(692, 76);
  ctx.rotate(0.25 + Math.sin(t * 0.16) * 0.65);
  ctx.fillStyle = beamGradient;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(430, -65);
  ctx.quadraticCurveTo(454, 0, 430, 65);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.drawImage(assets.lighthouse, l.x - width * l.anchorX, l.y - height * l.anchorY, width, height);
  ctx.drawImage(goldGlow, 637, 21, 110, 110);
}

function drawGate(t) {
  const high = state.tide === 'high';
  const l = LANDMARKS.tideGate;
  const width = l.width * 0.94;
  const height = l.height * 0.94;
  ctx.drawImage(high ? coralGlow : tealGlow, 861, 365, 158, 125);
  ctx.drawImage(assets.gate, l.x - width * l.anchorX, l.y - height * l.anchorY, width, height);
  ctx.save();
  ctx.translate(940, 415);
  if (high) {
    for (let i = 0; i < 6; i++) {
      const phase = (t * 0.8 + i / 6) % 1;
      const y = -19 + phase * 78;
      const span = 15 + Math.sin(phase * Math.PI) * 20;
      ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.8;
      ctx.strokeStyle = i % 2 ? '#fff0db' : '#e3fffa';
      ctx.lineWidth = 1.5 + phase * 2.5;
      ctx.beginPath();
      ctx.moveTo(-span, y + 5);
      ctx.bezierCurveTo(-span * 0.5, y - 13, span * 0.5, y + 9, span, y - 4);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = '#f4d7bd';
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const phase = (t * 0.6 + i / 3) % 1;
      ctx.beginPath();
      ctx.ellipse(0, 17 + i * 10, 21 + phase * 15, 8 + phase * 5, -0.3, phase * 6, phase * 6 + Math.PI);
      ctx.stroke();
    }
    ctx.fillStyle = '#f1fff4';
    for (let i = 0; i < 12; i++) {
      const phase = (t * 0.8 + i * 0.137) % 1;
      const x = Math.sin(i * 17) * 28 * phase;
      const y = 14 - Math.sin(phase * Math.PI) * (13 + i % 5 * 3);
      ctx.globalAlpha = (1 - phase) * 0.8;
      ctx.fillRect(x, y, 1.7, 1.7);
    }
  } else {
    ctx.strokeStyle = '#a7f4d9';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 5; i++) {
      const phase = (t * 0.23 + i / 5) % 1;
      ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.65;
      ctx.beginPath();
      ctx.ellipse(0, 58 - phase * 82, 12 + phase * 11, 4, -0.2, 0, Math.PI);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawCompass() {
  ctx.save();
  ctx.translate(1150, 612);
  ctx.strokeStyle = '#d3d7b235';
  ctx.fillStyle = '#c5d3bc46';
  ctx.lineWidth = 0.8;
  ellipse(0, 0, 31, 31, '#d3d7b229');
  ellipse(0, 0, 24, 24, '#d3d7b21c');
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, -39);
    ctx.lineTo(5, 0);
    ctx.lineTo(0, 9);
    ctx.lineTo(-5, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -39);
    ctx.lineTo(5, 0);
    ctx.lineTo(0, 0);
    ctx.fill();
  }
  ctx.font = '10px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -47);
  ctx.restore();
}

function drawBoat(t, reduced) {
  const { x, y, facingLeft, angleRad } = pose;
  if (transit && !reduced) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angleRad);
    ctx.strokeStyle = '#deeee570';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-83, -17);
    ctx.quadraticCurveTo(-55, -12, -28, 0);
    ctx.quadraticCurveTo(-55, 12, -83, 17);
    ctx.stroke();
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.moveTo(-99, -24);
    ctx.quadraticCurveTo(-55, -14, -28, 0);
    ctx.quadraticCurveTo(-55, 14, -99, 24);
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  if (reduced && transit) {
    const p = Math.min(1, transit.elapsed / 180);
    ctx.globalAlpha = 0.25 + Math.abs(p - 0.5) * 1.5;
  }
  ctx.fillStyle = '#06192055';
  ctx.beginPath();
  ctx.ellipse(x, y + 9, 45, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  const swell = reduced ? 0 : Math.sin(t * 1.8) * 2;
  const spring = squashSpring.getScale();
  ctx.translate(x, y + swell);
  ctx.rotate(reduced ? 0 : Math.sin(t * 1.6) * 0.018 + (transit ? Math.sin(angleRad) * (facingLeft ? -0.07 : 0.07) : 0));
  ctx.scale((facingLeft ? -1 : 1) * (reduced ? 1 : spring.scaleX), reduced ? 1 : spring.scaleY);
  const size = LANDMARKS.boatAnchor.width * 0.78;
  ctx.drawImage(assets.boat, -size * 0.5, -size * 0.68, size, size);
  ctx.drawImage(goldGlow, 15, -61, 58, 58);
  ctx.drawImage(goldGlow, -21, -69, 40, 40);
  ctx.restore();
}

function drawScene(frame) {
  const t = frame.reducedMotion ? 0 : mistTime;
  ctx.setTransform(pixelScale, 0, 0, pixelScale, 0, 0);
  ctx.drawImage(assets.chart, 0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  ctx.save();
  if (!frame.reducedMotion && frame.shake.intensity > 0) {
    ctx.translate(640 + frame.shake.x, 360 + frame.shake.y);
    ctx.rotate(frame.shake.roll);
    ctx.translate(-640, -360);
  }
  drawWater(t);
  drawRoutes(t);
  drawBuoy(PLACES.anchor, state.checkpoint === 'anchor', t);
  drawBuoy(PLACES.shoal, false, t + 0.3);
  drawLighthouse(t);
  drawGate(t);
  drawCompass();
  if (hover && !transit && state.at !== 'lamp') {
    const target = hover === 'right' ? { x: 940, y: 415 } : PLACES[LEGS[state.at]?.left ?? 'lamp'];
    ellipse(target.x, target.y, 49, 23, hover === 'right' ? '#f6cf8ab0' : '#64c4b2c0', 1.5);
  }
  drawBoat(t, frame.reducedMotion);
  if (!frame.reducedMotion) {
    for (const particle of particles) {
      ctx.globalAlpha = Math.max(0, 1 - particle.age / particle.life);
      ctx.fillStyle = '#f1fff9';
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  for (let i = 0; i < 4; i++) {
    const x = [160, 475, 850, 1130][i] + Math.sin(t * 0.045 + i * 2) * 45;
    const y = [150, 210, 180, 310][i] + Math.sin(t * 0.08 + i) * 8;
    ctx.drawImage(mistSprite, x - 220, y - 48, 440, 96);
  }
  ctx.restore();
}

function tick(now) {
  raf = 0;
  const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0;
  lastTime = now;
  const frame = feel.update(dt);
  clock += dt;
  if (!frame.reducedMotion) mistTime += frame.simDt;
  squashSpring.step(dt, undefined, { reducedMotion: frame.reducedMotion });
  if (transit) {
    const duration = frame.reducedMotion ? 180 : transit.voyage.durationMs;
    transit.elapsed += frame.simDt * 1000;
    const progress = Math.min(1, transit.elapsed / duration);
    if (transit.voyage.isWashback && !transit.impacted && progress >= transit.voyage.impactProgress) {
      transit.impacted = true;
      pose = sampleVoyage(transit.voyage, transit.voyage.impactProgress);
      washback(pose.x, pose.y, transit.voyage.impactProgress);
    } else {
      pose = sampleVoyage(transit.voyage, frame.reducedMotion ? (progress < 0.5 ? 0 : 1) : progress);
    }
    audioClock += dt;
    if (audioClock > 0.08) {
      soundscape.setSailState({ speed: 0.55 + Math.sin(progress * Math.PI) * 0.45, pan: (pose.x - 640) / 640 });
      audioClock = 0;
    }
    if (progress >= 1) finishVoyage();
  }
  for (const particle of particles) {
    particle.age += dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 170 * dt;
  }
  particles = particles.filter(particle => particle.age < particle.life);
  if (clock > nextHorn) {
    soundscape.playFoghorn({ distance: 0.9, pan: -0.45 });
    nextHorn = clock + 37;
  }
  if (ready && (dirty || !frame.reducedMotion || transit)) drawScene(frame);
  dirty = false;
  if (!frame.reducedMotion || transit) requestFrame();
}

function requestFrame() {
  if (!raf && !document.hidden) raf = requestAnimationFrame(tick);
}

function resize() {
  const bounds = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, bounds.width <= 520 ? 1.5 : 2);
  const width = Math.round(bounds.width * dpr);
  const height = Math.round(width * STAGE_HEIGHT / STAGE_WIDTH);
  if (width && (canvas.width !== width || canvas.height !== height)) {
    canvas.width = width;
    canvas.height = height;
    pixelScale = width / STAGE_WIDTH;
    ctx.imageSmoothingEnabled = true;
    dirty = true;
    requestFrame();
  }
  syncChartLabels();
}

const chartPillEls = ['lbl-lamp', 'lbl-shoal', 'lbl-anchor', 'lbl-gate', 'lbl-dock'].map($);

function hitRouteAtClient(clientX, clientY) {
  if (!ready || transit || state.at === 'lamp') return null;
  const pills = chartPillEls.map(el => {
    const r = el.getBoundingClientRect();
    const visible = r.width > 0 && r.height > 0 && getComputedStyle(el).display !== 'none';
    return {
      visible,
      reachable: el.dataset.reachable === 'true',
      choice: el.dataset.choice || null,
      left: r.left,
      top: r.top,
      width: r.width,
      height: r.height,
    };
  });
  const pillHit = hitTestChartPills(pills, clientX, clientY, 44);
  if (pillHit.matched) return pillHit.choice;
  const bounds = canvas.getBoundingClientRect();
  const x = (clientX - bounds.left) * STAGE_WIDTH / bounds.width;
  const y = (clientY - bounds.top) * STAGE_HEIGHT / bounds.height;
  const radius = Math.max(48, 24 * STAGE_WIDTH / bounds.width);
  return hitTestChartPoint(state, x, y, radius);
}

function hitRoute(event) {
  return hitRouteAtClient(event.clientX, event.clientY);
}

function setHover(side) {
  if (hover === side) return;
  hover = side;
  canvas.style.cursor = side ? 'pointer' : 'default';
  $('btn-left').dataset.hovered = String(side === 'left');
  $('btn-right').dataset.hovered = String(side === 'right');
  syncChartLabels();
  dirty = true;
  requestFrame();
}

canvas.addEventListener('pointermove', event => { if (event.pointerType !== 'touch') setHover(hitRoute(event)); });
canvas.addEventListener('pointerleave', () => setHover(null));
canvas.addEventListener('click', event => { const side = hitRoute(event); if (side) choose(side); });
for (const side of ['left', 'right']) {
  $(`btn-${side}`).addEventListener('click', () => choose(side));
  $(`btn-${side}`).addEventListener('pointerenter', () => { if (!transit) setHover(side); });
  $(`btn-${side}`).addEventListener('pointerleave', () => setHover(null));
  $(`btn-${side}`).addEventListener('focus', () => { if (!transit) setHover(side); });
  $(`btn-${side}`).addEventListener('blur', () => setHover(null));
}
$('btn-wait').addEventListener('click', () => choose('wait'));
$('btn-reset-voyage').addEventListener('click', restart);
window.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.repeat) return;
  if (event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
  // Space retains native activation when an actual button has keyboard focus.
  if (event.code === 'Space' && event.target.closest('button')) return;
  const key = event.key.toLowerCase();
  const choice = { a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right', w: 'wait', ' ': 'wait' }[key];
  if (choice) { event.preventDefault(); choose(choice); }
  else if (key === 'r') { event.preventDefault(); restart(); }
});
feel.onReducedMotionChange(() => {
  if (feel.isReducedMotion()) {
    particles = [];
    squashSpring.reset();
    feel.reset();
    if (transit) transit.elapsed = 0;
  }
  syncUI();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
  else { lastTime = 0; dirty = true; requestFrame(); }
});
new ResizeObserver(resize).observe(canvas);
window.addEventListener('resize', resize, { passive: true });
window.__D02__ = { getState: () => ({ ...state }), choose, restart, setPreset, isAnimating: () => Boolean(transit), getLastWashback: () => lastWashback ? { ...lastWashback } : null, hitTest: (x, y) => hitTestChartPoint(state, x, y), hitTestClient: hitRouteAtClient };

syncUI();
Promise.all(Object.entries(assetPaths).map(([key, src]) => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => { assets[key] = image; resolve(); };
  image.onerror = () => reject(new Error(`Unable to load ${src}`));
  image.src = src;
}))).then(() => {
  ready = true;
  $('loading').hidden = true;
  resize();
  syncUI();
}).catch(error => {
  $('loading').textContent = '海图未能展开，请刷新重试。';
  $('notice').textContent = '素材加载失败，请检查网络后刷新。';
  console.error(error);
});

window.addEventListener('pagehide', event => {
  if (event.persisted) return;
  cancelAnimationFrame(raf);
  soundscape.dispose();
  audioEngine.dispose();
  feel.dispose();
  controls?.destroy();
});
