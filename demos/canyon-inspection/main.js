import { GATES, STAGE_WIDTH, STAGE_HEIGHT, createFlightSession, projectGate, projectGlider, parseUrlOptions } from './flight-sim.mjs';
import { createAudioEngine } from '../../shared/audio-engine.js';
import { createFeelEngine, createCornerControls } from '../../shared/feel-engine.js';
import { createCanyonFlightSoundscape } from '../../shared/soundscapes/d03-canyon-flight.js';

const W = STAGE_WIDTH, H = STAGE_HEIGHT;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const $ = selector => document.querySelector(selector);
const app = $('#app'), canvas = $('#flight-canvas');
const ctx = canvas.getContext('2d', { alpha: false });
const options = parseUrlOptions(window.location.search);
const audioEngine = createAudioEngine();
const feel = createFeelEngine(options.reducedMotion ? { initialReducedMotion: true } : {});
const soundscape = createCanyonFlightSoundscape(audioEngine);
// Motion is applied at presentation time so the live accessibility toggle never resets a flight.
const session = createFlightSession({ ...options, reducedMotion: false });
const squashSpring = feel.createSquashSpring({ stiffness: 320, damping: 19 });
let snapshot = session.getSnapshot();
let reducedMotion = feel.isReducedMotion();
let assetsReady = false, lastTime = 0, audioClock = 0, clock = 0, pixelScale = 1, labelScale = 1;
let celebration = 0, celebrationX = 640, celebrationY = 360, toastUntil = 0;
let trailHead = 0, trailCount = 0, trailClock = 0, previousBoost = false;
let previousUISignature = '';
let renderDirty = true;
let lastCorrectionBox = null;
const padState = { pointerId: null, dx: 0, dy: 0 };
const flightPad = $('#flight-pad');
const padPuck = $('#pad-puck');
const boostButton = $('#btn-boost');
const trailX = new Float32Array(28), trailY = new Float32Array(28), trailRoll = new Float32Array(28);
const moteAngles = new Float32Array(22), moteDepths = new Float32Array(22);
const sparkX = new Float32Array(18), sparkY = new Float32Array(18);
for (let i = 0; i < 22; i++) { moteAngles[i] = i * 2.39996323; moteDepths[i] = (i * .618034) % 1; }
for (let i = 0; i < 18; i++) { sparkX[i] = Math.cos(i * 2.39996323); sparkY[i] = Math.sin(i * 2.39996323); }
const heldKeys = new Set(), pointers = new Map();
const input = { dx: 0, dy: 0, boost: false };
const flightAudio = { airspeed: 0, bankAngle: 0, paused: true, stalled: false };
const modeButtons = [...document.querySelectorAll('.mode-switch button')];
const directionButtons = [...document.querySelectorAll('[data-direction]')];
const overlays = [...document.querySelectorAll('[data-overlay]')];
const pips = [...document.querySelectorAll('.pips i')];
const ui = {
  progress: $('#progress'), alignment: $('#alignment'), distance: $('#distance'),
  status: $('#flight-status'), retryMessage: $('#retry-message'), guidance: $('#retry-guidance'),
  retryButton: $('#btn-retry'), toast: $('#toast'), retries: $('#report-retries'),
  accuracy: $('#report-accuracy'), time: $('#report-time'), assetStatus: $('#asset-status'),
};
const statusText = { ready: 'AWAITING TAKEOFF', flying: 'INSPECTION IN PROGRESS', retry: 'COURSE CORRECTION', paused: 'FLIGHT ON HOLD', done: 'MISSION ACCOMPLISHED' };
const sky = new Image(), glider = new Image(), ring = new Image();
const loadImage = (img, src) => new Promise((resolve, reject) => {
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error(`无法加载飞行素材：${src}`));
  img.src = src;
});
// Small cached light sprites keep gradients and blur work out of the frame loop.
function lightSprite(inner, middle) {
  const surface = document.createElement('canvas'); surface.width = surface.height = 192;
  const c = surface.getContext('2d');
  const gradient = c.createRadialGradient(96, 96, 0, 96, 96, 96);
  gradient.addColorStop(0, inner); gradient.addColorStop(.35, middle); gradient.addColorStop(1, 'transparent');
  c.fillStyle = gradient; c.fillRect(0, 0, 192, 192);
  return surface;
}
const goldGlow = lightSprite('#fff1b87a', '#f2c55c35');
const thrustGlow = lightSprite('#fff9dfee', '#f2c55c70');
const shade = ctx.createLinearGradient(0, 0, 0, H);
shade.addColorStop(0, '#18324722'); shade.addColorStop(.32, '#18324700'); shade.addColorStop(1, '#18324732');

function setText(element, value) { if (element.textContent !== value) element.textContent = value; }
function setData(key, value) { const str = String(value); if (app.dataset[key] !== str) app.dataset[key] = str; }
function syncUI() {
  const s = snapshot;
  setData('distance', s.distanceToGate.toFixed(2));
  const signature = `${s.phase}|${s.controlMode}|${s.gate}|${s.miss}|${s.correction?.text}|${Math.ceil(s.distanceToGate)}|${reducedMotion}`;
  if (signature === previousUISignature) return;
  previousUISignature = signature;
  setData('phase', s.phase); setData('mode', s.controlMode); setData('gate', s.gate);
  setData('miss', s.miss); setData('aligned', s.alignment);
  setData('reducedMotion', reducedMotion);
  setText(ui.progress, `${s.gate}/4`);
  setText(ui.alignment, s.correction?.text ?? '巡检完成');
  ui.alignment.classList.toggle('off', !s.alignment);
  setText(ui.distance, String(Math.ceil(s.distanceToGate)));
  setText(ui.status, statusText[s.phase]);
  for (let i = 0; i < 4; i++) pips[i].classList.toggle('passed', i < s.gate);
  for (const panel of overlays) {
    const hidden = panel.dataset.overlay !== s.phase;
    if (panel.hidden !== hidden) panel.hidden = hidden;
  }
  for (const button of modeButtons) {
    const selected = button.dataset.mode === s.controlMode;
    if (button.getAttribute('aria-checked') !== String(selected)) button.setAttribute('aria-checked', String(selected));
    button.tabIndex = selected ? 0 : -1;
  }
  if (s.phase === 'retry') {
    setText(ui.retryMessage, `错过第 ${s.gate + 1} 道门 · 已退回 10 米`);
    setText(ui.guidance, s.correction.text);
    if (ui.retryButton.dataset.gate !== String(s.gate)) {
      ui.retryButton.textContent = `重试第 ${s.gate + 1} 道门 ↗`;
      ui.retryButton.dataset.gate = s.gate;
    }
  }
  if (s.phase === 'done') {
    setText(ui.retries, String(s.miss));
    const count = s.gateAccuracies.length;
    setText(ui.accuracy, count ? `${Math.round(s.gateAccuracies.reduce((a, b) => a + b, 0) / count * 100)}%` : '—');
    setText(ui.time, `${s.flight.elapsed.toFixed(1)} s`);
  }
}
function updateAudio() {
  flightAudio.airspeed = snapshot.visual.speedNorm;
  flightAudio.bankAngle = snapshot.visual.bankAngle;
  flightAudio.paused = snapshot.phase !== 'flying' && snapshot.phase !== 'retry';
  flightAudio.stalled = snapshot.phase === 'retry';
  soundscape.updateFlight(flightAudio);
}
function unlockAudio() { void audioEngine.unlock(); }
soundscape.startAmbience();
function handleEvent(event) {
  if (!event) return;
  const pan = clamp((event.offsetX ?? snapshot.correction?.dx ?? 0) / 10, -.75, .75);
  if (event.type === 'gate_pass' || event.type === 'course_complete') {
    feel.triggerHitStop(42, 'gate-pass');
    squashSpring.trigger(1.13, { reducedMotion });
    celebration = 1;
    const gp = projectGlider(snapshot.flight, snapshot.camera.x, snapshot.camera.y, W, H);
    celebrationX = clamp(gp.x, 120, W - 120);
    celebrationY = clamp(gp.y, 120, H - 120);
    soundscape.playGatePass(event.gateNumber, 4, pan);
    setText(ui.toast, `${String(event.gateNumber).padStart(2, '0')} / 04  航门通过 · ${Math.round(event.accuracy * 100)}%`);
    toastUntil = clock + 1.7;
  } else if (event.type === 'gate_miss') {
    feel.addTrauma(.32);
    soundscape.playGateMiss({ offsetPan: pan });
    trailCount = 0;
  } else if (event.type === 'recovery') {
    soundscape.playRecoveryWhoosh({ pan });
  }
}
function accept(result) {
  snapshot = result.snapshot ?? result;
  renderDirty = true;
  handleEvent(result.event); syncUI(); updateAudio();
  return getSnapshot();
}
function getSnapshot() {
  const s = session.getSnapshot();
  return Object.freeze({ ...s, reducedMotion, visual: reducedMotion
    ? Object.freeze({ ...s.visual, bankAngle: 0, pitchAngle: 0 }) : s.visual });
}
function startOrToggle() { unlockAudio(); return accept(session.startOrToggle()); }
function retry() { unlockAudio(); return accept(session.retry()); }
function pause() { clearInput(); return accept(session.pause()); }
function resume() { unlockAudio(); return accept(session.resume()); }
function resetVisuals() {
  clearInput(); feel.reset(); squashSpring.reset(); celebration = 0; toastUntil = 0;
  trailCount = 0; trailHead = 0; previousBoost = false; previousUISignature = '';
}
function restart() { resetVisuals(); return accept(session.restart()); }
function setControlMode(mode) {
  const changed = session.controlMode !== mode;
  const result = session.setControlMode(mode);
  unlockAudio(); if (changed) soundscape.playControlModeClick();
  return accept(result);
}
function applyPreset(preset) {
  resetVisuals();
  if (typeof preset === 'object' && preset.reducedMotion !== undefined) feel.setReducedMotionOverride(preset.reducedMotion);
  return accept(session.applyPreset(typeof preset === 'string'
    ? { state: preset, reducedMotion: false } : { ...preset, reducedMotion: false }));
}
function stepSimulation(controls = {}, dt = 1 / 60) { return accept(session.step(controls, dt)); }
function getProjectionParity() {
  const s = getSnapshot();
  const target = GATES[s.flight.gate];
  const gliderProj = projectGlider(s.flight, s.camera.x, s.camera.y, W, H);
  const gateProj = target ? projectGate(target, s.flight.z, s.camera.x, s.camera.y, W, H) : null;
  return { glider: gliderProj, gate: gateProj };
}
window.__D03__ = Object.freeze({
  getSnapshot, startOrToggle, retry, pause, resume, restart, setControlMode, applyPreset, stepSimulation,
  getInput: () => ({ ...input }),
  getCorrectionBox: () => lastCorrectionBox ? { ...lastCorrectionBox } : null,
  getProjectionParity,
});

createCornerControls({ audioEngine, feelEngine: feel, onReset: restart, position: 'top-right', theme: 'dark', container: $('#corner-controls'),
  toolbarLabel: '声音、动态效果与重新巡检', labels: { mute: '关闭声音', unmute: '开启声音', motionFull: '开启完整动态效果', motionReduced: '减少动态效果', reset: '重新巡检' } });
feel.onReducedMotionChange(value => { reducedMotion = value; trailCount = 0; squashSpring.reset(); renderDirty = true; syncUI(); });
$('#btn-primary').addEventListener('click', startOrToggle);
$('#btn-retry').addEventListener('click', retry);
$('#btn-resume').addEventListener('click', resume);
$('#btn-restart-done').addEventListener('click', () => { restart(); startOrToggle(); });
for (const button of modeButtons) {
  button.addEventListener('click', () => setControlMode(button.dataset.mode));
  button.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault(); event.stopPropagation();
    const mode = event.key === 'Home' ? 'soft' : event.key === 'End' ? 'flat' : session.controlMode === 'soft' ? 'flat' : 'soft';
    setControlMode(mode); modeButtons.find(b => b.dataset.mode === mode).focus();
  });
}
const keyMap = { KeyA: 'a', ArrowLeft: 'a', KeyD: 'd', ArrowRight: 'd', KeyW: 'w', ArrowUp: 'w', KeyS: 's', ArrowDown: 's', ShiftLeft: 'shift', ShiftRight: 'shift' };
function isHeld(direction) {
  for (const code of heldKeys) if (keyMap[code] === direction) return true;
  for (const value of pointers.values()) if (value === direction) return true;
  return false;
}
function updatePadPuck() {
  if (!flightPad || !padPuck) return;
  const active = padState.pointerId !== null;
  flightPad.classList.toggle('is-active', active);
  const maxTravel = 36;
  const px = clamp(input.dx, -1, 1) * maxTravel;
  const py = clamp(-input.dy, -1, 1) * maxTravel;
  padPuck.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
}
function readInput() {
  const keyDx = Number(isHeld('d')) - Number(isHeld('a'));
  const keyDy = Number(isHeld('w')) - Number(isHeld('s'));
  input.dx = clamp(keyDx !== 0 ? keyDx : padState.dx, -1, 1);
  input.dy = clamp(keyDy !== 0 ? keyDy : padState.dy, -1, 1);
  input.boost = isHeld('shift');
  for (const button of directionButtons) {
    const dir = button.dataset.direction;
    const held = dir === 'shift' ? input.boost
      : dir === 'a' ? input.dx < -0.25
      : dir === 'd' ? input.dx > 0.25
      : dir === 'w' ? input.dy > 0.25
      : dir === 's' ? input.dy < -0.25
      : isHeld(dir);
    button.classList.toggle('is-held', held);
  }
  updatePadPuck();
}
function clearInput() {
  heldKeys.clear();
  pointers.clear();
  padState.pointerId = null;
  padState.dx = 0;
  padState.dy = 0;
  readInput();
}
function updateFlightPadFromPointer(event) {
  const rect = flightPad.getBoundingClientRect();
  const isCrossLayout = rect.height >= rect.width * 0.7;
  if (isCrossLayout) {
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const radius = Math.max(24, Math.min(rect.width, rect.height) * 0.42);
    const nx = (event.clientX - cx) / radius;
    const ny = -(event.clientY - cy) / radius;
    const mag = Math.hypot(nx, ny);
    if (mag < 0.14) {
      padState.dx = 0; padState.dy = 0;
    } else {
      // Scale slightly so 45-degree diagonals comfortably reach full steer authority.
      const gain = Math.min(1.25, Math.max(0.65, mag)) / mag;
      padState.dx = clamp(nx * gain, -1, 1);
      padState.dy = clamp(ny * gain, -1, 1);
    }
  } else {
    // Desktop compact horizontal row: hit-test hovered direction button so dragging across buttons works too!
    const el = document.elementFromPoint(event.clientX, event.clientY)?.closest?.('[data-direction]');
    const dir = el && flightPad.contains(el) ? el.dataset.direction : null;
    padState.dx = dir === 'd' ? 1 : dir === 'a' ? -1 : 0;
    padState.dy = dir === 'w' ? 1 : dir === 's' ? -1 : 0;
  }
  readInput();
}
if (flightPad) {
  flightPad.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault(); unlockAudio();
    padState.pointerId = event.pointerId;
    try { flightPad.setPointerCapture(event.pointerId); } catch {}
    updateFlightPadFromPointer(event);
  });
  flightPad.addEventListener('pointermove', event => {
    if (padState.pointerId !== event.pointerId) return;
    event.preventDefault();
    updateFlightPadFromPointer(event);
  });
  const releasePad = event => {
    if (padState.pointerId !== event.pointerId) return;
    padState.pointerId = null; padState.dx = 0; padState.dy = 0;
    readInput();
  };
  flightPad.addEventListener('pointerup', releasePad);
  flightPad.addEventListener('pointercancel', releasePad);
  flightPad.addEventListener('lostpointercapture', releasePad);
  flightPad.addEventListener('contextmenu', event => event.preventDefault());
}
if (boostButton) {
  boostButton.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault(); unlockAudio();
    try { boostButton.setPointerCapture(event.pointerId); } catch {}
    pointers.set(event.pointerId, 'shift'); readInput();
  });
  const releaseBoost = event => { pointers.delete(event.pointerId); readInput(); };
  boostButton.addEventListener('pointerup', releaseBoost);
  boostButton.addEventListener('pointercancel', releaseBoost);
  boostButton.addEventListener('lostpointercapture', releaseBoost);
  boostButton.addEventListener('contextmenu', event => event.preventDefault());
}
for (const button of directionButtons) {
  button.addEventListener('keydown', event => {
    if (event.code !== 'Space' && event.code !== 'Enter') return;
    event.preventDefault(); event.stopPropagation(); unlockAudio();
    pointers.set(`key:${event.code}`, button.dataset.direction); readInput();
  });
  button.addEventListener('keyup', event => {
    if (event.code !== 'Space' && event.code !== 'Enter') return;
    event.preventDefault(); event.stopPropagation(); pointers.delete(`key:${event.code}`); readInput();
  });
  button.addEventListener('blur', () => {
    pointers.delete('key:Space'); pointers.delete('key:Enter'); readInput();
  });
  button.addEventListener('contextmenu', event => event.preventDefault());
}
window.addEventListener('keydown', event => {
  if (event.ctrlKey || event.altKey || event.metaKey || event.target.closest('input,textarea,select,[contenteditable="true"]')) return;
  if (keyMap[event.code]) { event.preventDefault(); heldKeys.add(event.code); readInput(); unlockAudio(); return; }
  if (event.repeat) return;
  if (event.code === 'Space' || event.code === 'Enter') {
    if (event.target.closest('button')) return;
    event.preventDefault(); if (snapshot.phase === 'done') restart(); startOrToggle();
  } else if (event.code === 'KeyP') { event.preventDefault(); snapshot.phase === 'flying' ? pause() : resume(); }
  else if (event.code === 'KeyR') { event.preventDefault(); restart(); }
  else if (event.code === 'KeyM') { event.preventDefault(); setControlMode(session.controlMode === 'soft' ? 'flat' : 'soft'); }
});
window.addEventListener('keyup', event => { if (keyMap[event.code]) { heldKeys.delete(event.code); readInput(); } });
window.addEventListener('blur', () => { clearInput(); if (snapshot.phase === 'flying') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearInput(); if (snapshot.phase === 'flying') pause(); } lastTime = 0; });

function resize() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, rect.width <= 500 ? 1.5 : 2);
  // Logical projection remains 1280 × 720; backing pixels follow the displayed size.
  pixelScale = Math.max(.25, Math.min(rect.width / W, rect.height / H)) * dpr;
  canvas.width = Math.round(W * pixelScale); canvas.height = Math.round(H * pixelScale);
  labelScale = clamp(W / rect.width, 1, 2.5);
  renderDirty = true;
}
new ResizeObserver(resize).observe(canvas);
window.addEventListener('resize', resize, { passive: true });

function diamond(x, y, size, color) {
  ctx.strokeStyle = color; ctx.lineWidth = 1.7 * labelScale;
  ctx.beginPath(); ctx.moveTo(x, y - size); ctx.lineTo(x + size, y); ctx.lineTo(x, y + size); ctx.lineTo(x - size, y); ctx.closePath(); ctx.stroke();
}
function drawAtmosphere(s) {
  if (reducedMotion || s.phase !== 'flying') return;
  ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const progress = (moteDepths[i] + s.flight.z * .016) % 1;
    const spread = 35 + progress * progress * 790;
    const x = 640 + Math.cos(moteAngles[i]) * spread;
    const y = 330 + Math.sin(moteAngles[i]) * spread * .56;
    ctx.globalAlpha = Math.sin(progress * Math.PI) * .37;
    ctx.strokeStyle = '#fff1d1'; ctx.lineWidth = i % 5 === 0 ? 2 : 1;
    ctx.beginPath(); ctx.moveTo(x, y);
    const length = i % 5 === 0 ? 28 + progress * 35 : 2 + progress * 7;
    ctx.lineTo(x + Math.cos(moteAngles[i]) * length, y + Math.sin(moteAngles[i]) * length * .5); ctx.stroke();
  }
  ctx.globalAlpha = s.flight.boost ? .5 : .19; ctx.lineWidth = s.flight.boost ? 1.7 : 1;
  for (let i = 0; i < 12; i++) {
    const angle = i * 2.399963 + .3;
    const progress = (s.flight.z * .028 + i * .31) % 1;
    const radius = 520 + progress * 210;
    const x = 640 + Math.cos(angle) * radius, y = 360 + Math.sin(angle) * radius * .65;
    const length = (s.flight.boost ? 110 : 36) * progress + 12;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length * .65); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function drawGates(s) {
  for (let i = GATES.length - 1; i >= s.flight.gate; i--) {
    const proj = projectGate(GATES[i], s.flight.z, s.camera.x, s.camera.y, W, H);
    if (proj.depth <= 0) continue;
    const active = i === s.flight.gate, size = proj.drawSize;
    if (active) {
      ctx.globalAlpha = .85; ctx.drawImage(goldGlow, proj.x - size * .72, proj.y - size * .72, size * 1.44, size * 1.44);
      ctx.globalAlpha = 1;
    } else ctx.globalAlpha = clamp(.64 - proj.depth * .0025, .42, .64);
    // The original ring's hole is at (0.50, 0.504), with diameter 0.50 × drawSize.
    ctx.drawImage(ring, proj.x - size * .5, proj.y - size * .504, size, size);
    if (!active) {
      ctx.strokeStyle = '#a0eee1'; ctx.lineWidth = 1; ctx.beginPath();
      ctx.arc(proj.x, proj.y, proj.innerRadiusPx * 1.08, -1.9, -1.2); ctx.stroke();
    } else {
      ctx.globalAlpha = 1;
      const color = s.correction.aligned ? '#86efc2' : '#ffe4a0';
      const radius = Math.min(proj.innerRadiusPx, 190);
      diamond(proj.x, proj.y, Math.max(10, 8 * labelScale), color);
      ctx.strokeStyle = color; ctx.lineWidth = 1.2 * labelScale;
      const extent = radius * .84, leg = Math.min(18, extent * .27);
      ctx.beginPath();
      for (let c = 0; c < 4; c++) {
        const sx = c % 2 ? 1 : -1, sy = c < 2 ? -1 : 1;
        const x = proj.x + sx * extent, y = proj.y + sy * extent;
        ctx.moveTo(x - sx * leg, y); ctx.lineTo(x, y); ctx.lineTo(x, y - sy * leg);
      }
      ctx.stroke();
      const tagY = clamp(proj.y - Math.min(size * .5, 230) - 18 * labelScale, 84, 620);
      let tagX = clamp(proj.x, 90 * labelScale, W - 90 * labelScale);
      if (s.phase === 'retry') {
        const gProj = projectGlider(s.flight, s.camera.x, s.camera.y, W, H);
        if (Math.abs(tagX - gProj.x) < 72 && Math.sign(tagY - gProj.y) === Math.sign(proj.y - gProj.y)) {
          tagX = clamp(proj.x - 108 * labelScale, 90 * labelScale, W - 90 * labelScale);
        }
      }
      ctx.font = `500 ${12 * labelScale}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const text = `${String(i + 1).padStart(2, '0')}  /  ${Math.ceil(proj.depth)} m`;
      const tw = ctx.measureText(text).width + 22 * labelScale;
      ctx.fillStyle = '#183c45d9'; ctx.beginPath(); ctx.roundRect(tagX - tw / 2, tagY - 13 * labelScale, tw, 26 * labelScale, 5 * labelScale); ctx.fill();
      ctx.fillStyle = color; ctx.fillText(text, tagX, tagY);
      if (!s.correction.aligned && s.phase === 'flying') {
        const gProj = projectGlider(s.flight, s.camera.x, s.camera.y, W, H);
        const angle = Math.atan2(proj.y - gProj.y, proj.x - gProj.x);
        ctx.save(); ctx.translate(gProj.x + Math.cos(angle) * 34, gProj.y + Math.sin(angle) * 34); ctx.rotate(angle);
        ctx.strokeStyle = '#ffe4a0'; ctx.lineWidth = 2 * labelScale; ctx.beginPath(); ctx.moveTo(-6, -7); ctx.lineTo(2, 0); ctx.lineTo(-6, 7); ctx.stroke(); ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }
}
function drawDrone(s, dt, spring) {
  // Exact same pinhole chase-camera projection as gates -> 1:1 visible clearance & hitbox parity.
  const gProj = projectGlider(s.flight, s.camera.x, s.camera.y, W, H);
  const gx = gProj.x;
  const gy = gProj.y;
  const roll = reducedMotion ? 0 : -s.visual.bankAngle * .42;
  const visualPitchOffset = reducedMotion ? 0 : -s.visual.pitchAngle * 6;
  if (!reducedMotion && s.phase === 'flying') {
    trailClock += dt;
    if (trailClock >= 1 / 60) {
      trailClock %= 1 / 60;
      trailX[trailHead] = gx; trailY[trailHead] = gy + visualPitchOffset; trailRoll[trailHead] = roll;
      trailHead = (trailHead + 1) % 28; trailCount = Math.min(trailCount + 1, 28);
    }
    ctx.lineWidth = s.flight.boost ? 2.3 : 1.5;
    for (let side = -1; side <= 1; side += 2) {
      ctx.beginPath();
      for (let j = 0; j < trailCount; j++) {
        const index = (trailHead - 1 - j + 28) % 28;
        const x = trailX[index] + side * 88 * Math.cos(trailRoll[index]) * (1 + j * .008);
        const y = trailY[index] + side * 88 * Math.sin(trailRoll[index]) + j * (s.flight.boost ? 4.2 : 2.7);
        if (!j) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = s.flight.boost ? '#fff3d36b' : '#fff5df38'; ctx.stroke();
    }
  }
  ctx.save(); ctx.translate(gx, gy + visualPitchOffset); ctx.rotate(roll);
  if (!reducedMotion) ctx.scale(spring.scaleX, spring.scaleY);
  if (s.phase === 'flying') {
    const glowSize = s.flight.boost ? 92 : 54;
    ctx.globalAlpha = s.flight.boost ? .9 : .6;
    ctx.drawImage(thrustGlow, -glowSize / 2, 18 - glowSize / 2, glowSize, glowSize * 1.35); ctx.globalAlpha = 1;
  }
  const width = 224, height = 140;
  ctx.drawImage(glider, -width * .5, -height * .52, width, height);
  ctx.restore();
  // Crisp sight dot at exact collision center (gx, gy) when flying/retrying.
  if (s.phase === 'flying' || s.phase === 'retry') {
    ctx.save();
    ctx.strokeStyle = s.correction?.aligned ? '#86efc2d0' : '#fff1b8b8';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(gx, gy, 5.5, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  if (s.phase === 'retry' && s.correction) drawCorrection(s, gx, gy);
  else lastCorrectionBox = null;
}
function getSafeBottomY() {
  const card = document.querySelector('.state-card:not([hidden])');
  const canvasRect = canvas.getBoundingClientRect();
  if (!card || !canvasRect.height) return 520;
  const cardRect = card.getBoundingClientRect();
  if (cardRect.top >= canvasRect.bottom - 2) return H - 24;
  return clamp(((cardRect.top - canvasRect.top) / canvasRect.height) * H - 16, 360, H - 24);
}
function drawCorrection(s, gx, gy) {
  const proj = projectGate(GATES[s.flight.gate], s.flight.z, s.camera.x, s.camera.y, W, H);
  const safeTopY = 74;
  const safeBottomY = getSafeBottomY();
  const clampedGx = clamp(gx, 72, W - 72);
  const clampedGy = clamp(gy, safeTopY + 24, safeBottomY - 24);
  const angle = Math.atan2(proj.y - clampedGy, proj.x - clampedGx);
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const startX = clamp(clampedGx + cos * 38, 64, W - 64);
  const startY = clamp(clampedGy + sin * 38, safeTopY + 12, safeBottomY - 20);
  let maxLen = clamp(Math.hypot(proj.x - clampedGx, proj.y - clampedGy) * .68, 72, 220);
  if (sin > 0.05) maxLen = Math.min(maxLen, Math.max(48, (safeBottomY - 14 - startY) / sin));
  if (sin < -0.05) maxLen = Math.min(maxLen, Math.max(48, (safeTopY + 14 - startY) / sin));
  if (cos > 0.05) maxLen = Math.min(maxLen, Math.max(48, (W - 60 - startX) / cos));
  if (cos < -0.05) maxLen = Math.min(maxLen, Math.max(48, (60 - startX) / cos));
  const endX = startX + cos * maxLen;
  const endY = startY + sin * maxLen;
  ctx.save(); ctx.strokeStyle = '#fff1b8'; ctx.lineWidth = 4 * Math.min(labelScale, 1.8); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(startX, startY); ctx.lineTo(endX, endY); ctx.stroke();
  ctx.translate(endX, endY); ctx.rotate(angle);
  ctx.beginPath(); ctx.moveTo(-21, -15); ctx.lineTo(0, 0); ctx.lineTo(-21, 15); ctx.stroke();
  const pulse = reducedMotion ? .55 : (clock * .8) % 1;
  ctx.globalAlpha = reducedMotion ? .75 : Math.sin(pulse * Math.PI);
  ctx.translate(-maxLen + pulse * maxLen, 0);
  ctx.beginPath(); ctx.moveTo(-14, -11); ctx.lineTo(0, 0); ctx.lineTo(-14, 11); ctx.stroke(); ctx.restore();
  ctx.save(); ctx.setLineDash([3, 7]); ctx.strokeStyle = '#fff1b888'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(endX, endY); ctx.lineTo(clamp(proj.x, 20, W - 20), clamp(proj.y, safeTopY, safeBottomY)); ctx.stroke(); ctx.restore();
  const fontSize = 16 * labelScale;
  ctx.font = `600 ${fontSize}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const width = ctx.measureText(s.correction.text).width + 28;
  const halfH = fontSize;
  const midX = (startX + endX) / 2;
  const midY = (startY + endY) / 2;
  // Place label cleanly beside vertical arrows or below/above diagonal arrows, ALWAYS strictly above safeBottomY!
  let labelX = midX;
  let labelY = midY + (sin > 0.35 ? 0 : 40 * labelScale);
  if (Math.abs(sin) > 0.55) {
    labelX = midX + (midX > W * 0.55 ? -(width / 2 + 28) : (width / 2 + 28));
    labelY = midY;
  } else if (labelY + halfH > safeBottomY - 6) {
    labelY = Math.min(startY, endY) - 36 * labelScale;
  }
  labelX = clamp(labelX, width / 2 + 20, W - width / 2 - 20);
  labelY = clamp(labelY, safeTopY + halfH + 6, safeBottomY - halfH - 8);
  ctx.fillStyle = '#24414aeF'; ctx.beginPath(); ctx.roundRect(labelX - width / 2, labelY - halfH, width, halfH * 2, 8); ctx.fill();
  ctx.fillStyle = '#ffe5a2'; ctx.fillText(s.correction.text, labelX, labelY);
  lastCorrectionBox = {
    x: Number((labelX - width / 2).toFixed(1)),
    y: Number((labelY - halfH).toFixed(1)),
    width: Number(width.toFixed(1)),
    height: Number((halfH * 2).toFixed(1)),
    bottom: Number((labelY + halfH).toFixed(1)),
    arrowEndY: Number(endY.toFixed(1)),
    safeBottomY: Number(safeBottomY.toFixed(1)),
  };
}
function drawCelebration() {
  if (celebration <= 0 || reducedMotion) return;
  const progress = 1 - celebration;
  ctx.globalAlpha = celebration * .8; ctx.strokeStyle = '#ffe299'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(celebrationX, celebrationY, 75 + progress * 390, 55 + progress * 240, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#86efc2'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(celebrationX, celebrationY, 65 + progress * 350, 45 + progress * 220, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#fff1b8';
  for (let i = 0; i < 18; i++) {
    const radius = 60 + progress * (160 + i % 5 * 35), x = celebrationX + sparkX[i] * radius, y = celebrationY + sparkY[i] * radius * .65;
    const size = 2 + celebration * 3; ctx.beginPath(); ctx.moveTo(x - size, y); ctx.lineTo(x + size, y); ctx.moveTo(x, y - size); ctx.lineTo(x, y + size); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function render(dt, frame, spring) {
  ctx.setTransform(pixelScale, 0, 0, pixelScale, 0, 0);
  if (!assetsReady) { ctx.fillStyle = '#294e67'; ctx.fillRect(0, 0, W, H); return; }
  const s = snapshot;
  // A solid atmospheric underlay also covers the extreme bank/parallax margins.
  ctx.fillStyle = '#7ca8ba'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(640 + frame.shake.x, 360 + frame.shake.y);
  ctx.rotate(reducedMotion ? 0 : -s.visual.bankAngle * .045 + frame.shake.roll);
  const bank = reducedMotion ? 0 : -s.visual.bankAngle * .045 + frame.shake.roll;
  const extentX = 640 * Math.cos(bank) + 360 * Math.abs(Math.sin(bank));
  const extentY = 360 * Math.cos(bank) + 640 * Math.abs(Math.sin(bank));
  // Usually 1.16×; a few extra pixels of overscan at extreme banks prevent exposed edges.
  const overscan = Math.max(1.16, extentX / (640 - Math.abs(s.camera.x * 7.5)), extentY / (360 - Math.abs(s.camera.y * 6.5)));
  const zoom = overscan * (1 + (reducedMotion ? 0 : Math.sin(celebration * Math.PI) * .04));
  ctx.scale(zoom, zoom);
  ctx.drawImage(sky, -640 - s.camera.x * 7.5, -360 + s.camera.y * 6.5, W, H); ctx.restore();
  ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);
  drawAtmosphere(s); drawGates(s); drawDrone(s, dt, spring); drawCelebration();
}
function frame(now) {
  const dt = lastTime ? Math.min((now - lastTime) / 1000, .05) : 0;
  lastTime = now; clock += dt;
  const feelFrame = feel.update(dt);
  if (assetsReady && snapshot.phase === 'flying' && feelFrame.simDt > 0) {
    if (input.boost && !previousBoost) squashSpring.trigger(.94, { reducedMotion });
    previousBoost = input.boost;
    const result = session.step(input, feelFrame.simDt); snapshot = result.snapshot; handleEvent(result.event); syncUI();
  }
  if (celebration > 0) renderDirty = true;
  celebration = Math.max(0, celebration - dt * 1.35);
  const spring = squashSpring.step(dt);
  audioClock += dt;
  if (audioClock >= .05) { updateAudio(); audioClock = 0; }
  ui.toast.classList.toggle('visible', clock < toastUntil);
  if (renderDirty || snapshot.phase === 'flying' || (!reducedMotion && (snapshot.phase === 'retry' || celebration > 0 || !spring.settled))) {
    render(dt, feelFrame, spring); renderDirty = false;
  }
  requestAnimationFrame(frame);
}
syncUI(); resize(); requestAnimationFrame(frame);
Promise.all([
  loadImage(sky, './assets/canyon-skybox.png'),
  loadImage(glider, './assets/glider-drone.png'),
  loadImage(ring, './assets/gate-ring.png'),
]).then(() => { assetsReady = true; renderDirty = true; setText(ui.assetStatus, '飞行画面已就绪。'); }).catch(error => {
  ui.assetStatus.className = 'load-error'; setText(ui.assetStatus, `${error.message}。请刷新重试。`);
  $('#btn-primary').disabled = true;
});
