/** D05's rendering contract. No browser globals, clocks, random sources or DOM. */
const point = (x, y) => Object.freeze({ x, y, u: x, v: y });
export const OWL_METRICS = Object.freeze({
  sprite: Object.freeze({ width: 512, height: 512 }),
  leftEye: point(202.4 / 512, 138.3 / 512),
  rightEye: point(312.4 / 512, 137.1 / 512),
  eyeRadius: Object.freeze({ x: 0.052, y: 0.043 }),
  beak: point(0.500, 0.345),
  leftEar: point(0.295, 0.088), rightEar: point(0.705, 0.088),
  neckHinge: 0.445, talonsBase: 0.945, anchorStart: 0.84,
  background: Object.freeze({ width: 1280, height: 720, perchY: 540 / 720 }),
});
const target = (x, y, look, nod, label, status) => Object.freeze({ x, y, look, nod, label, status });
// Stage coordinates, independent of the cover-cropped background photograph.
export const TARGETS = Object.freeze({
  up: target(0.50, 0.19, 0, -1, '高处', '正在看高处的灯'),
  left: target(0.14, 0.46, -1, 0, '左侧', '正在看左侧的灯'),
  right: target(0.86, 0.46, 1, 0, '右侧', '正在看右侧的灯'),
  down: target(0.50, 0.78, 0, 1, '低处', '正在看低处的灯'),
  center: target(0.50, 0.46, 0, 0, '看向我', '此刻，正看向你'),
});
export const RIGID_DX = 0.065;
export const RIGID_DY = 0.039;
export const clamp = (x, lo = -1, hi = 1) => Math.max(lo, Math.min(hi, Number.isFinite(x) ? x : 0));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** Geometry-only basis; precomputed for the 625 shared GPU vertices. */
function deformationBasis(u, v) {
  if (v >= OWL_METRICS.anchorStart) return [0, 0, 0, 0, 0];
  const head = 1 - smooth(0.39, 0.55, v);
  const rx = (u - 0.5) / 0.33, ry = (v - 0.29) / 0.30;
  const radial = Math.max(0, 1 - rx * rx - ry * ry);
  const volume = 0.35 + 0.65 * radial * radial;
  const outer = clamp(Math.abs(u - 0.5) / 0.34, 0, 1);
  const tuft = (1 - smooth(0.10, 0.17, v)) * smooth(0.13, 0.21, Math.abs(u - 0.5));
  const torso = (1 - head) * (1 - smooth(0.64, 0.84, v));
  return [
    head * (RIGID_DX * volume - 0.009 * outer * outer) + tuft * 0.011 + torso * RIGID_DX * 0.12,
    head * RIGID_DY * volume + tuft * 0.009,
    -tuft * (u - 0.5) * 0.042,
    torso * (u - 0.5) * 0.013,
    torso * -0.0035,
  ];
}
const gridBasis = new Float64Array(625 * 5);
for (let i = 0; i < 625; i++) gridBasis.set(deformationBasis((i % 25) / 24, Math.floor(i / 25) / 24), i * 5);
/** Returns displaced normalized coordinates (u/v and x/y aliases).
 * One continuous field on shared triangle vertices: no detached facial layers.
 * Only exact mathematical grid coordinates use the cached basis; arbitrary
 * inputs use the identical field, preserving continuity all the way to the feet.
 */
export function deformOwlVertex(u, v, pose = {}, mode = 'mesh') {
  const look = clamp(pose.look ?? 0), nod = clamp(pose.nod ?? 0);
  let du = 0, dv = 0;
  if (mode === 'flat') {
    du = look * RIGID_DX; dv = nod * RIGID_DY;
  } else if (v < OWL_METRICS.anchorStart) {
    const breath = clamp(pose.breath ?? 0);
    const gx = Math.round(u * 24), gy = Math.round(v * 24);
    const onGrid = gx >= 0 && gx <= 24 && gy >= 0 && gy <= 24 && u === gx / 24 && v === gy / 24;
    const b = onGrid ? gridBasis : deformationBasis(u, v);
    const k = onGrid ? (gy * 25 + gx) * 5 : 0;
    du = look * b[k] + breath * b[k + 3];
    dv = nod * b[k + 1] + look * b[k + 2] + breath * b[k + 4];
  }
  return { u: u + du, v: v + dv, x: u + du, y: v + dv };
}

export function createPose(pose = {}) {
  return { look: 0, nod: 0, breath: 0, blink: 0, lookVelocity: 0, nodVelocity: 0,
    time: 0, blinkTime: -1, idleRemaining: 5.2, blinkCount: 0, ...pose };
}
function spring(value, velocity, goal, dt) {
  const omega = 11.5, delta = value - goal;
  const c = velocity + omega * delta, decay = Math.exp(-omega * dt);
  const x = goal + (delta + c * dt) * decay;
  const vel = (velocity - omega * c * dt) * decay;
  return Math.abs(x - goal) < 0.00001 && Math.abs(vel) < 0.0001 ? [goal, 0] : [clamp(x), vel];
}
export function blinkCurve(seconds) {
  if (seconds < 0 || seconds >= 0.32) return 0;
  return seconds < 0.105 ? smooth(0, 0.105, seconds) : 1 - smooth(0.135, 0.32, seconds);
}
/** Pure, immutable, analytic critically damped spring. realDt is in seconds.
 * targetPose.pointer + pointerWeight blend in normalized gaze space.
 * blinkRequested is a one-step pulse; numeric targetPose.blink holds a QA pose.
 */
export function stepPose(state = {}, targetPose = {}, realDt = 0, reducedMotion = false) {
  const s = createPose(state);
  if (targetPose.paused || state.paused) return s;
  const dt = clamp(realDt, 0, 0.1);
  const weight = targetPose.pointer ? clamp(targetPose.pointerWeight ?? 0.65, 0, 1) : 0;
  for (const key of ['look', 'nod']) {
    const goal = clamp((targetPose[key] ?? 0) * (1 - weight) + (targetPose.pointer?.[key] ?? 0) * weight);
    const [value, velocity] = reducedMotion ? [goal, 0] : spring(s[key], s[key + 'Velocity'], goal, dt);
    s[key] = value; s[key + 'Velocity'] = velocity;
  }
  s.time += reducedMotion ? 0 : dt;
  s.breath = reducedMotion ? 0 : Math.sin(s.time * 1.45) * 0.7;
  s.idleRemaining -= reducedMotion ? 0 : dt;
  if (targetPose.blinkRequested || (!reducedMotion && s.idleRemaining <= 0)) {
    s.blinkTime = 0; s.blinkCount++;
    s.idleRemaining = 5.5 + Math.sin(s.blinkCount * 2.399) * 0.95;
  } else if (s.blinkTime >= 0) {
    s.blinkTime += dt;
    if (s.blinkTime >= 0.32) s.blinkTime = -1;
  }
  s.blink = Number.isFinite(targetPose.blink) ? clamp(targetPose.blink, 0, 1) : blinkCurve(s.blinkTime);
  return s;
}
export function parseQueryParams(search = '') {
  const p = new URLSearchParams(search);
  const value = Number(p.get('blink'));
  return { target: Object.hasOwn(TARGETS, p.get('target')) ? p.get('target') : 'center',
    mode: p.get('mode') === 'flat' ? 'flat' : 'mesh',
    blink: p.has('blink') && Number.isFinite(value) ? clamp(value, 0, 1) : 0,
    hasBlink: p.has('blink') && Number.isFinite(value),
    still: p.get('still') === '1', reducedMotion: p.get('reducedMotion') === '1' };
}
/** Shared responsive geometry: artwork, GPU lights and semantic buttons agree. */
export function getStageLayout(width, height) {
  const aspect = width / Math.max(1, height);
  const portrait = aspect < 0.85;
  const shortLandscape = height < 540 && aspect > 1.25;
  const perch = height * (portrait ? 0.66 : shortLandscape ? 0.62 : 0.72);
  const owlSize = shortLandscape
    ? Math.min(width * 0.28, height * 0.42)
    : Math.min(portrait ? width * 0.90 : width * 0.43, height * (portrait ? 0.56 : 0.50));
  const bgScale = Math.max(width / 1280, height / 720, (height - perch) / 180);
  return { width, height, portrait, shortLandscape, perch, owlSize,
    owlX: (width - owlSize) / 2, owlY: perch - owlSize * OWL_METRICS.talonsBase,
    bgWidth: 1280 * bgScale, bgHeight: 720 * bgScale,
    bgX: (width - 1280 * bgScale) / 2, bgY: perch - 540 * bgScale,
    lanternSize: portrait ? 76 : shortLandscape ? Math.min(58, height * 0.145) : Math.min(108, height * 0.125) };
}
export function getLanternAnchor(name, layout) {
  const t = TARGETS[name];
  if (!layout?.shortLandscape) return { x: t.x * layout.width, y: t.y * layout.height };
  if (name === 'up') return { x: 0.50 * layout.width, y: 0.115 * layout.height };
  if (name === 'left') return { x: 0.18 * layout.width, y: 0.44 * layout.height };
  if (name === 'right') return { x: 0.82 * layout.width, y: 0.44 * layout.height };
  if (name === 'down') return { x: 0.50 * layout.width, y: 0.715 * layout.height };
  return { x: t.x * layout.width, y: t.y * layout.height };
}
