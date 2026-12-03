import {
  DURATION, WAVE_SPEED, DEFAULT_TREE_ANCHORS, sampleGustFrontState,
} from './wind-physics.js';
import { resizeCamera, stepCamera } from './scene-camera.js';
import { createPixelRenderer } from './pixel-renderer.js';
import { createAudioEngine } from '../../shared/audio-engine.js';
import { createFeelEngine, createCornerControls } from '../../shared/feel-engine.js';
import { createWindForestSoundscape } from '../../shared/soundscapes/d14-wind-forest.js';

const params = new URLSearchParams(location.search);
const feelEngine = createFeelEngine();
const audioEngine = createAudioEngine();
const soundscape = createWindForestSoundscape(audioEngine);
const status = document.getElementById('status');
const hasTime = params.has('t') && Number.isFinite(Number(params.get('t')));
const freeze = params.get('freeze') === '1' || (hasTime && params.get('freeze') !== '0');
let dir = (params.get('dir') ?? params.get('wind')) === 'east' ? 'east' : 'west';
let simTime = hasTime ? Math.max(0, Math.min(DURATION, Number(params.get('t')))) : 0;
let playing = !freeze && !feelEngine.isReducedMotion() && simTime < DURATION;
let dirty = true, interacted = false, lastFrame = 0, lastLeaves = 0, leafPeak = 0;
let lastPublishedTime = -1, raf = 0;
let spaceAllowsMotion = false;
const activeGusts = [];
// Event-time allocation only; the update loop reuses every gust, pool, and output.
if (hasTime || freeze || !feelEngine.isReducedMotion()) activeGusts.push({ dir, startTime: 0, strength: 1 });
const frontOut = { intensity: 0, pan: 0, velocity: 0, speciesWeights: { oak: 0, birch: 0, spruce: 0 } };
const audioState = { intensity: 0, pan: 0, velocity: 0, speciesWeights: frontOut.speciesWeights, paused: !playing };
const ribbon = { active: false, startX: 0, startY: 0, x: 0, y: 0 };
const pointer = { id: -1, startX: 0, startY: 0, x: 0, y: 0, startTime: 0, dragged: false };
let renderer;
const camera = { x: 230, velocity: 0, scale: 1, visibleNativeWidth: 480 };
let snapCamera = true;
let lastAudioTime = -Infinity, previousEnergy = 0;

function engage() {
  if (!interacted) { interacted = true; document.body.dataset.interacted = 'true'; }
  void audioEngine.unlock();
}
function setPlaying(value) {
  playing = value; soundscape.setPaused(!playing); dirty = true;
}
function launch(nextDir, strength = 1) {
  engage(); dir = nextDir;
  if (feelEngine.isReducedMotion() && !spaceAllowsMotion) {
    activeGusts.length = 0;
    activeGusts.push({ dir, startTime: 0, strength }); simTime = 1.70; setPlaying(false);
  } else {
    if (!playing || simTime >= latestEnd()) { activeGusts.length = 0; simTime = 0; }
    if (activeGusts.length >= 4) activeGusts.shift();
    activeGusts.push({ dir, startTime: simTime, strength }); setPlaying(true);
  }
  soundscape.triggerGustLaunch(dir, strength);
  lastLeaves = 0; leafPeak = 0; dirty = true;
  status.textContent = dir === 'west' ? '西风穿过林间' : '东风穿过林间';
  publish(true);
}
function reset() {
  engage(); activeGusts.length = 0; simTime = 0; dir = 'west';
  spaceAllowsMotion = false; ribbon.active = false; pointer.id = -1;
  lastLeaves = 0; leafPeak = 0; setPlaying(false);
  soundscape.playResetBreeze(); status.textContent = '风停了，林间归于平静'; publish(true);
}
function latestEnd() {
  let end = 0;
  for (let i = 0; i < activeGusts.length; i++) end = Math.max(end, activeGusts[i].startTime + DURATION);
  return end;
}
function phase() {
  if (!activeGusts.length || simTime === 0 || simTime >= latestEnd()) return 'calm';
  const localT = simTime - activeGusts[activeGusts.length - 1].startTime;
  if (localT < 2.1) return `${dir}-entering`;
  if (localT < 5.2) return 'crossing';
  return 'settling';
}
function publish(force = false) {
  const hundredth = Math.floor(simTime * 100);
  if (!force && hundredth === lastPublishedTime) return;
  lastPublishedTime = hundredth;
  const data = document.body.dataset;
  data.dir = dir; data.time = simTime.toFixed(2); data.phase = phase();
  data.playing = String(playing); data.reducedMotion = String(feelEngine.isReducedMotion());
}
Object.defineProperty(window, '__D14_STATE__', {
  configurable: false,
  get() {
    // Snapshots are allocated only when QA reads the getter, never in a frame.
    return Object.freeze({ dir, time: simTime, phase: phase(), playing,
      reducedMotion: feelEngine.isReducedMotion(), renderer: renderer?.backend ?? 'loading',
      width: renderer?.width ?? 480, height: renderer?.height ?? 270,
      offsetY: renderer?.offsetY ?? 0, cameraX: camera.x, visibleNativeWidth: camera.visibleNativeWidth,
      dpr: Math.min(devicePixelRatio || 1, 2),
      leafCount: renderer?.leafCount ?? 0, dragging: ribbon.active,
      gusts: Object.freeze(activeGusts.map(gust => Object.freeze({ ...gust }))),
    });
  },
});

async function start() {
  renderer = await createPixelRenderer(document.getElementById('forest'), {
    forceCanvas2D: params.get('renderer') === '2d',
  });
  const canvas = renderer.canvas;
  // Reuse CSS Typed OM values where supported; no transform objects per frame.
  const cameraOffset = typeof CSSTranslate === 'function' && canvas.attributeStyleMap
    ? new CSSTranslate(new CSSUnitValue(0, 'px'), new CSSUnitValue(0, 'px')) : null;
  const cameraTransform = cameraOffset ? new CSSTransformValue([
    new CSSTranslate(new CSSUnitValue(-50, 'percent'), new CSSUnitValue(-50, 'percent')),
    cameraOffset,
  ]) : null;
  let lastCameraOffset = NaN;
  function resizeView() {
    resizeCamera(camera, canvas.parentElement.clientWidth, canvas.parentElement.clientHeight);
    snapCamera = true; dirty = true;
  }
  function positionCamera() {
    const offset = (240 - camera.x) * camera.scale;
    if (offset === lastCameraOffset) return;
    lastCameraOffset = offset;
    if (cameraOffset) {
      cameraTransform[1].x.value = offset;
      canvas.attributeStyleMap.set('transform', cameraTransform);
    } else canvas.style.transform = `translate(-50%, -50%) translateX(${offset}px)`;
  }
  resizeView();
  const controls = createCornerControls({ audioEngine, feelEngine, onReset: reset, position: 'top-right', theme: 'dark' });
  controls.buttons.mute.setAttribute('aria-label', '静音 / 声音（M）');
  controls.buttons.reducedMotion.setAttribute('aria-label', '减少动态效果');
  controls.buttons.reset.setAttribute('aria-label', '重置森林（R）');
  controls.element.addEventListener('click', engage);
  soundscape.startAmbience(); soundscape.setPaused(!playing);
  if (playing) soundscape.triggerGustLaunch(dir, 1);

  function point(event) {
    const rect = canvas.getBoundingClientRect();
    ribbon.x = Math.round((event.clientX - rect.left) * renderer.width / rect.width);
    ribbon.y = Math.round((event.clientY - rect.top) * renderer.height / rect.height);
  }
  let captureTarget = null;
  function onPointerDown(event, target) {
    if (!event.isPrimary || event.button !== 0 || pointer.id !== -1) return;
    engage(); canvas.focus({ preventScroll: true });
    if (typeof target.setPointerCapture === 'function') target.setPointerCapture(event.pointerId);
    captureTarget = target;
    pointer.id = event.pointerId; pointer.startX = pointer.x = event.clientX;
    pointer.startY = pointer.y = event.clientY; pointer.startTime = performance.now(); pointer.dragged = false;
    point(event); ribbon.startX = ribbon.x; ribbon.startY = ribbon.y;
  }
  function onPointerMove(event) {
    if (event.pointerId !== pointer.id) return;
    pointer.x = event.clientX; pointer.y = event.clientY; point(event);
    const absDx = Math.abs(pointer.x - pointer.startX), absDy = Math.abs(pointer.y - pointer.startY);
    const horizontalIntent = absDx >= 24 && absDx > 1.5 * absDy;
    if (Math.hypot(absDx, absDy) > 18) pointer.dragged = true;
    ribbon.active = horizontalIntent; dirty = true;
  }
  function onPointerUp(event) {
    if (event.pointerId !== pointer.id) return;
    const dx = event.clientX - pointer.startX, dy = event.clientY - pointer.startY;
    const absDx = Math.abs(dx), absDy = Math.abs(dy);
    const distance = Math.hypot(absDx, absDy), duration = Math.max(80, performance.now() - pointer.startTime);
    const rect = canvas.getBoundingClientRect();
    const moved = pointer.dragged || distance > 18;
    const horizontalIntent = absDx >= 24 && absDx > 1.5 * absDy;
    pointer.id = -1; ribbon.active = false; dirty = true;
    if (captureTarget && typeof captureTarget.hasPointerCapture === 'function' && captureTarget.hasPointerCapture(event.pointerId)) {
      captureTarget.releasePointerCapture(event.pointerId);
    }
    captureTarget = null;
    if (horizontalIntent) {
      const strength = Math.max(.55, Math.min(1.45, .55 + absDx / rect.width * .65 + absDx / duration * .35));
      launch(dx > 0 ? 'west' : 'east', strength);
    } else if (!moved) {
      const viewport = canvas.parentElement;
      const screenMidpoint = viewport.getBoundingClientRect().left + viewport.clientWidth / 2;
      launch(event.clientX < screenMidpoint ? 'west' : 'east');
    }
  }
  function cancelPointer() { pointer.id = -1; captureTarget = null; ribbon.active = false; dirty = true; }
  canvas.addEventListener('pointerdown', event => onPointerDown(event, canvas));
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', cancelPointer);
  canvas.addEventListener('lostpointercapture', cancelPointer);
  window.addEventListener('blur', cancelPointer);
  const stage = canvas.parentElement;
  if (stage && typeof stage.addEventListener === 'function') {
    stage.addEventListener('pointerdown', event => { if (event.target === stage) onPointerDown(event, stage); });
    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerup', onPointerUp);
    stage.addEventListener('pointercancel', cancelPointer);
    stage.addEventListener('lostpointercapture', cancelPointer);
  }
  window.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.repeat) return;
    const isInteractive = el => el && typeof el === 'object' && (
      el.isContentEditable ||
      /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(el.tagName || '') ||
      (typeof el.closest === 'function' && Boolean(el.closest('button, [role="button"], a, input, textarea, select')))
    );
    if (isInteractive(event.target) || isInteractive(document.activeElement)) return;
    const key = event.key.toLowerCase();
    if (key !== 'arrowleft' && key !== 'arrowright' && key !== ' ' && key !== 'r' && key !== 'm') return;
    event.preventDefault(); engage();
    if (key === 'arrowleft') launch('west');
    else if (key === 'arrowright') launch('east');
    else if (key === 'r') reset();
    else if (key === 'm') { audioEngine.toggleMuted(); controls.sync(); }
    else {
      if (playing) { spaceAllowsMotion = false; setPlaying(false); }
      else {
        spaceAllowsMotion = true;
        if (!activeGusts.length || simTime >= latestEnd()) {
          activeGusts.length = 0; simTime = 0; activeGusts.push({ dir, startTime: 0, strength: 1 });
          soundscape.triggerGustLaunch(dir, 1);
        }
        setPlaying(true);
      }
      status.textContent = playing ? '风继续吹拂' : '已暂停'; publish(true);
    }
  });
  feelEngine.onReducedMotionChange(reduced => {
    spaceAllowsMotion = false;
    if (reduced) setPlaying(false);
    dirty = true; publish(true);
  });
  window.addEventListener('resize', () => { renderer.resize(); resizeView(); });
  canvas.addEventListener('webglcontextrestored', () => { dirty = true; });
  document.addEventListener('visibilitychange', () => {
    lastFrame = 0;
    soundscape.setPaused(document.hidden || !playing);
  });

  function frame(now) {
    const dt = lastFrame ? Math.min(.05, Math.max(0, (now - lastFrame) / 1000)) : 0;
    lastFrame = now;
    if (playing && !document.hidden) {
      simTime = Math.min(latestEnd(), simTime + dt);
      if (simTime >= latestEnd()) setPlaying(false);
    }
    sampleGustFrontState(activeGusts, simTime, DEFAULT_TREE_ANCHORS, frontOut);
    if (playing && !document.hidden && (frontOut.intensity > 0 || previousEnergy > 0)) dirty = true;
    previousEnergy = frontOut.intensity;
    stepCamera(camera, frontOut, dt, snapCamera || feelEngine.isReducedMotion() || (freeze && !interacted));
    snapCamera = false;
    positionCamera();
    audioState.intensity = frontOut.intensity; audioState.pan = frontOut.pan;
    audioState.velocity = Math.min(1, Math.abs(frontOut.velocity) / WAVE_SPEED);
    audioState.paused = !playing || document.hidden;
    if (dirty && now - lastAudioTime >= 1000 / 30) {
      soundscape.updateGust(audioState); lastAudioTime = now;
    }
    if (dirty) {
      const leaves = renderer.render(activeGusts, simTime, ribbon);
      if (playing && leaves > lastLeaves && leaves >= leafPeak + 3) {
        soundscape.triggerLeafFlurry(frontOut.pan, leaves - leafPeak); leafPeak = leaves;
      }
      if (!leaves) leafPeak = 0;
      lastLeaves = leaves; dirty = false;
    }
    publish();
    raf = requestAnimationFrame(frame);
  }
  publish(true); raf = requestAnimationFrame(frame);
  window.addEventListener('pagehide', event => {
    if (event.persisted) return;
    cancelAnimationFrame(raf); controls.destroy(); renderer.dispose(); soundscape.dispose(); feelEngine.dispose(); audioEngine.dispose();
  });
}
start().catch(error => {
  console.error('D14 could not start:', error);
  status.textContent = '森林暂时无法加载，请刷新页面重试。';
  document.querySelector('.prompt').textContent = '森林暂时无法加载 · 请刷新重试';
});
