import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import * as physics from './wind-physics.js';
import { clampCameraX, resizeCamera, stepCamera } from './scene-camera.js';

const appSource = await readFile(new URL('./app.js', import.meta.url), 'utf8');
const rendererSource = await readFile(new URL('./pixel-renderer.js', import.meta.url), 'utf8');

for (const [width, height] of [[390, 844], [1280, 720], [1280, 900]]) {
  const camera = { x: 230, velocity: 0 };
  resizeCamera(camera, width, height);
  const visibleW = camera.visibleNativeWidth;
  const expectedScale = Math.max(width / 480, height / 270);   // every viewport is covered
  assert.equal(camera.scale, expectedScale);
  assert.equal(visibleW, Math.min(480, width / camera.scale));
  for (const x of [-100, 0, 84, 230, 408, 480, 600]) {
    const clamped = clampCameraX(x, visibleW);
    assert.ok(clamped >= visibleW / 2 && clamped <= 480 - visibleW / 2);
  }
  for (const dir of ['west', 'east']) {
    const front = physics.sampleGustFrontState([{ dir, startTime: 0, strength: 1 }], 1.7);
    stepCamera(camera, front, 0, true);
    const target = visibleW < 360 ? (front.pan + 1) * 240 : 240;
    assert.equal(camera.x, clampCameraX(target, visibleW), 'frozen frame snaps to front');
    for (let i = 0; i < 600; i++) {
      front.pan = Math.sin(i / 60);
      stepCamera(camera, front, 1 / 60, false);
      assert.ok(camera.x >= visibleW / 2 && camera.x <= 480 - visibleW / 2);
    }
  }
  stepCamera(camera, { intensity: 0, pan: 0 }, 0, true);
  assert.equal(camera.x, visibleW < 360 ? 230 : 240);
  if (width === 390 && height === 844) {
    assert.ok(visibleW < 140, 'portrait phone is covered edge to edge; the camera pans with the wind');
    assert.equal(camera.x, 230);
  }
  if (height === 900) {
    assert.equal(visibleW, 384);
    assert.ok(84 >= camera.x - visibleW / 2 && 408 <= camera.x + visibleW / 2, 'both outer trunks in frame');
  }
}
const spring = { x: 230, velocity: 0, visibleNativeWidth: 125 };
for (let i = 0; i < 36; i++) stepCamera(spring, { intensity: 1, pan: -.6 }, 1 / 60, false);
assert.ok(Math.abs(spring.x - 96) < (230 - 96) * .05, 'spring settles 95% in 0.6s');

// Structural guard: CPU decisions are reachable only through the fallback branch.
const renderEntry = rendererSource.slice(rendererSource.indexOf('  function render(gusts'), rendererSource.indexOf("  canvas.addEventListener('webglcontextlost'"));
assert.match(renderEntry, /if \(gl\) renderGL\(gusts, time\);\s*else \{ updateDecisions\(gusts, time\); render2D\(\); \}/);
assert.equal((rendererSource.match(/updateDecisions\(gusts, time\)/g) ?? []).length, 2);
assert.doesNotMatch(rendererSource, /texSubImage2D|uDecisions|decisionTextures|buildExtension|overlayTexture|leaf\.alpha/);
assert.match(rendererSource, /drawArraysInstanced/);
assert.match(rendererSource, /bufferSubData\(gl\.ARRAY_BUFFER, 0, quads, 0, quadCount \* STRIDE\)/);
const renderGL = rendererSource.slice(rendererSource.indexOf('  function renderGL('), rendererSource.indexOf('  function render(gusts'));
assert.doesNotMatch(renderGL, /new |\.map\(|\.subarray\(|updateDecisions/);

function element() {
  return {
    listeners: {}, style: {},
    addEventListener(name, fn) { (this.listeners[name] ??= []).push(fn); },
    emit(name, event = {}) { for (const fn of this.listeners[name] ?? []) fn(event); },
    setAttribute() {}, focus() {}, setPointerCapture() {}, hasPointerCapture() { return false; },
  };
}
async function setup(search, width = 390, height = 844, typedOM = false) {
  const window = element(), canvas = element(), body = { dataset: {} };
  const stage = { ...element(), clientWidth: width, clientHeight: height, getBoundingClientRect: () => ({ left: 0, width }) };
  canvas.parentElement = stage;
  const scale = Math.max(width / 480, height / 270);
  let typedOffset = 0;
  if (typedOM) canvas.attributeStyleMap = { set(name, value) {
    assert.equal(name, 'transform'); typedOffset = value[1].x.value;
  } };
  canvas.getBoundingClientRect = () => ({
    left: width / 2 - 240 * scale + (typedOM ? typedOffset : Number(canvas.style.transform?.match(/translateX\(([-.\d]+)px\)/)?.[1] || 0)),
    top: (height - 270 * scale) / 2, width: 480 * scale, height: 270 * scale,
  });
  const document = { ...element(), body, hidden: false, activeElement: canvas, getElementById: id => id === 'forest' ? canvas : element() };
  let callback, now = 0, reduced = search.includes('reducedMotion=1'), muted = false, motionChange;
  const calls = { renders: 0, ribbonX: 0, ribbonY: 0 };
  const renderer = { canvas, backend: 'webgl2', width: 480, height: 270, offsetY: 0,
    resize() {}, dispose() {}, render(gusts, time, ribbon) {
      calls.renders++; calls.ribbonX = ribbon.x; calls.ribbonY = ribbon.y; return 0;
    } };
  const soundscape = { startAmbience() {}, setPaused() {}, triggerGustLaunch() {}, playResetBreeze() {}, triggerLeafFlurry() {}, updateGust() {}, dispose() {} };
  const context = vm.createContext({
    ...physics, resizeCamera, stepCamera, window, document, console, URLSearchParams,
    CSSUnitValue: class { constructor(value, unit) { this.value = value; this.unit = unit; } },
    CSSTranslate: class { constructor(x, y) { this.x = x; this.y = y; } },
    CSSTransformValue: class extends Array { constructor(values) { super(...values); } },
    location: { search }, devicePixelRatio: 2, HTMLElement: class {}, performance: { now: () => now },
    requestAnimationFrame: fn => { callback = fn; return 1; }, cancelAnimationFrame() {},
    createPixelRenderer: async () => renderer,
    createAudioEngine: () => ({ unlock: async () => {}, toggleMuted: () => { muted = !muted; }, dispose() {} }),
    createFeelEngine: () => ({ isReducedMotion: () => reduced, onReducedMotionChange: fn => { motionChange = fn; }, dispose() {} }),
    createWindForestSoundscape: () => soundscape,
    createCornerControls: () => ({ buttons: { mute: element(), reducedMotion: element(), reset: element() }, element: element(), sync() {}, destroy() {} }),
  });
  vm.runInContext(appSource.replace(/^import[\s\S]*?from '[^']+';\n/gm, ''), context);
  await new Promise(resolve => setImmediate(resolve));
  const step = (count = 1) => { for (let i = 0; i < count; i++) { now += 1000 / 60; callback(now); } };
  const key = key => window.emit('keydown', { key, preventDefault() {} });
  const click = x => {
    canvas.emit('pointerdown', { isPrimary: true, button: 0, pointerId: 1, clientX: x, clientY: 300 });
    canvas.emit('pointerup', { pointerId: 1, clientX: x, clientY: 300 });
  };
  step();
  return { canvas, stage, body, calls, step, key, click, window, document, state: () => window.__D14_STATE__,
    motion(value) { reduced = value; motionChange(value); }, muted: () => muted };
}
for (const alias of ['dir', 'wind']) {
  const app = await setup(`?t=1.70&${alias}=east&freeze=1`);
  assert.equal(app.state().phase, 'east-entering');
  assert.equal(app.body.dataset.phase, 'east-entering');
  const vw = app.state().visibleNativeWidth;
  assert.ok(vw < 140, 'portrait phone is covered; only part of the clearing shows');
  assert.ok(app.state().cameraX > 240 && app.state().cameraX <= 480 - vw / 2, 'frozen east front: camera has panned east');
  app.step(60);
  assert.equal(app.state().time, 1.7);
  assert.equal(app.calls.renders, 1, 'frozen frame does not redraw');
  app.click(100); assert.equal(app.state().dir, 'west', 'left SCREEN half despite east crop');
  app.click(300); assert.equal(app.state().dir, 'east');
  app.key('ArrowLeft'); assert.equal(app.state().dir, 'west');
  app.key('ArrowRight'); assert.equal(app.state().dir, 'east');
  app.key(' '); assert.equal(app.state().playing, false);
  // Focused corner button must NOT be hijacked by Space hotkey.
  let prevented = false;
  const fakeButton = { tagName: 'BUTTON', closest: sel => sel.includes('button') ? {} : null };
  app.document.activeElement = fakeButton;
  app.window.emit('keydown', { key: ' ', target: fakeButton, preventDefault() { prevented = true; } });
  assert.equal(prevented, false, 'Space on focused button must not call preventDefault');
  assert.equal(app.state().playing, false, 'Space on focused button must not toggle wind');
  app.document.activeElement = app.canvas;
  app.key(' '); assert.equal(app.state().playing, true);
  app.key('m'); assert.equal(app.muted(), true);
  app.key('r'); app.step(180);
  assert.equal(app.state().phase, 'calm');
  assert.ok(Math.abs(app.state().cameraX - 230) < 40, 'calm: camera drifts back to the middle of the clearing');
  assert.equal(app.state().gusts.length, 0);
}
const reduced = await setup('?reducedMotion=1', 390, 844, true);
assert.equal(reduced.state().playing, false);
reduced.click(300); reduced.step();
{ const vw = reduced.state().visibleNativeWidth; const x = reduced.state().cameraX; assert.ok(x >= vw / 2 && x <= 480 - vw / 2, 'portrait camera stays inside the clearing'); }
assert.equal(reduced.state().time, 1.7);
const rect = reduced.canvas.getBoundingClientRect();
reduced.canvas.emit('pointerdown', { isPrimary: true, button: 0, pointerId: 2, clientX: 200, clientY: 300 });
reduced.canvas.emit('pointermove', { pointerId: 2, clientX: 150, clientY: 320 });
reduced.step();
assert.equal(reduced.calls.ribbonX, Math.round((150 - rect.left) * 480 / rect.width));
assert.equal(reduced.calls.ribbonY, Math.round((320 - rect.top) * 270 / rect.height));
reduced.canvas.emit('pointerup', { pointerId: 2, clientX: 150, clientY: 320 });
assert.equal(reduced.state().dir, 'east', 'leftward drag');
// Pure vertical drag with slight jitter must NOT trigger a gust or flip direction.
reduced.canvas.emit('pointerdown', { isPrimary: true, button: 0, pointerId: 3, clientX: 200, clientY: 200 });
reduced.canvas.emit('pointermove', { pointerId: 3, clientX: 204, clientY: 340 });
assert.equal(reduced.state().dragging, false, 'vertical drag does not activate wind ribbon');
reduced.canvas.emit('pointerup', { pointerId: 3, clientX: 204, clientY: 340 });
assert.equal(reduced.state().dir, 'east', 'vertical drag must not launch west wind');
// Portrait outer-matte vertical drag must ALSO be rejected (shares canvas gesture lifecycle).
reduced.stage.emit('pointerdown', { target: reduced.stage, isPrimary: true, button: 0, pointerId: 4, clientX: 80, clientY: 700 });
reduced.stage.emit('pointermove', { target: reduced.stage, pointerId: 4, clientX: 84, clientY: 820 });
reduced.stage.emit('pointerup', { target: reduced.stage, pointerId: 4, clientX: 84, clientY: 820 });
assert.equal(reduced.state().dir, 'east', 'portrait outer-matte vertical drag must not launch gust');
// Portrait outer-matte clean left tap launches west.
reduced.stage.emit('pointerdown', { target: reduced.stage, isPrimary: true, button: 0, pointerId: 5, clientX: 80, clientY: 700 });
reduced.stage.emit('pointerup', { target: reduced.stage, pointerId: 5, clientX: 80, clientY: 700 });
assert.equal(reduced.state().dir, 'west', 'portrait outer-matte clean tap launches west');
reduced.key(' '); reduced.step(5); assert.equal(reduced.state().playing, true);
reduced.motion(true); assert.equal(reduced.state().playing, false);
console.log('100% PASS — phase, camera cover/clamps/spring, frozen/dirty frames, screen input, keyboard, URL aliases, reduced motion, and GPU-only render path.');
