import { NATIVE_W, NATIVE_H } from './wind-physics.js';

export function clampCameraX(x, visibleWidth) {
  const half = Math.min(NATIVE_W, visibleWidth) / 2;
  return Math.max(half, Math.min(NATIVE_W - half, x));
}

// Caller owns this mutable record; resizing and stepping allocate no objects.
export function resizeCamera(camera, width, height) {
  const aspect = width / Math.max(1, height);
  // Narrow portrait viewports fit the full clearing width so oak, birch, and spruce stay readable together.
  camera.scale = aspect < 1.1 ? width / NATIVE_W : Math.max(width / NATIVE_W, height / NATIVE_H);
  camera.visibleNativeWidth = Math.min(NATIVE_W, width / camera.scale);
  camera.x = clampCameraX(camera.visibleNativeWidth >= NATIVE_W - 0.5 ? NATIVE_W / 2 : camera.x, camera.visibleNativeWidth);
  camera.velocity = 0;
}

export function stepCamera(camera, front, dt, snap) {
  const target = clampCameraX(camera.visibleNativeWidth < 360
    ? (front.intensity > 0 ? (front.pan + 1) / 2 * NATIVE_W : 230)
    : NATIVE_W / 2, camera.visibleNativeWidth);
  if (snap) { camera.x = target; camera.velocity = 0; return; }
  // Exact critically damped spring: ~95% settled after 0.6 seconds.
  const omega = 8, delta = camera.x - target;
  const impulse = camera.velocity + omega * delta, decay = Math.exp(-omega * dt);
  camera.x = clampCameraX(target + (delta + impulse * dt) * decay, camera.visibleNativeWidth);
  camera.velocity = (camera.velocity - omega * impulse * dt) * decay;
  if (Math.abs(camera.x - target) < .001 && Math.abs(camera.velocity) < .01) {
    camera.x = target; camera.velocity = 0;
  }
}
