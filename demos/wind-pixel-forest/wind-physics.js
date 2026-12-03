/** Pure, stateless native-pixel wind sampling. All times are in seconds. */
export const NATIVE_W = 480;
export const NATIVE_H = 270;
export const DURATION = 10.0;
export const GUST_ONSET = 0.35;
export const WAVE_SPEED = 118.0;
export const CREST_WIDTH = 1.20;
export const TAIL_WIDTH = 1.40;

// Copy an anchor (or supply your own anchors object) to customize layer geometry.
export const DEFAULT_TREE_ANCHORS = Object.freeze({
  oak: Object.freeze({ centerX: 84, trunkBaseY: 187, canopyBottomY: 130 }),
  birch: Object.freeze({ centerX: 214, trunkBaseY: 135, canopyBottomY: 90 }),
  spruce: Object.freeze({ centerX: 408, trunkBaseY: 207, canopyBottomY: 163 }),
  distant: Object.freeze({ centerX: 238, trunkBaseY: 77, canopyBottomY: 71 }),
  shrubs: Object.freeze({ centerX: 240, trunkBaseY: 269, canopyBottomY: 205 }),
});

export const SPECIES_PROFILES = Object.freeze({
  oak: Object.freeze({ maxBendPx: 6, flutterAmp: 1.0, flutterHz: 5.5, stiffness: 0.72 }),
  birch: Object.freeze({ maxBendPx: 5, flutterAmp: 2.0, flutterHz: 13.5, stiffness: 1.15 }),
  spruce: Object.freeze({ maxBendPx: 8, flutterAmp: 1.2, flutterHz: 7.5, stiffness: 0.90 }),
  distant: Object.freeze({ maxBendPx: 2, flutterAmp: 0.5, flutterHz: 4.0 }),
  shrubs: Object.freeze({ maxBendPx: 3, flutterAmp: 1.5, flutterHz: 11.0 }),
});

const LOCAL_LIFETIME = CREST_WIDTH + TAIL_WIDTH;
const SCENE_LIFETIME = GUST_ONSET + NATIVE_W / WAVE_SPEED + LOCAL_LIFETIME;
const TREE_NAMES = Object.freeze(['oak', 'birch', 'spruce']);
const LEAF_CAPACITY = 64;
const TAU = Math.PI * 2;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function sampleGustEnvelope(t, x, dir, strength = 1.0) {
  const dist = dir === 'west' ? x : NATIVE_W - x;
  const age = t - GUST_ONSET - dist / WAVE_SPEED;
  if (age <= 0 || age >= LOCAL_LIFETIME) return 0;
  if (age <= CREST_WIDTH) {
    return strength * Math.pow(Math.sin(Math.PI * age / CREST_WIDTH), 1.4);
  }
  return -0.28 * strength
    * Math.pow(Math.sin(Math.PI * (age - CREST_WIDTH) / TAIL_WIDTH), 1.65);
}

/**
 * startTime is the gust's time origin; its first wave arrives GUST_ONSET later.
 * Use the first four scene-active gusts in input order; expired/future entries
 * consume no slots. wind sums envelopes, signedWind also applies travel direction,
 * absWind sums magnitudes, and frontEnergy sums positive (forward) crests.
 * Passing outObj performs no allocations and returns that same object.
 */
export function sampleMultiGust(gusts, t, x, outObj) {
  const out = outObj ?? {};
  let wind = 0;
  let signedWind = 0;
  let absWind = 0;
  let frontEnergy = 0;
  let active = 0;
  for (let i = 0; i < gusts.length && active < 4; i += 1) {
    const gust = gusts[i];
    const localT = t - (gust.startTime ?? 0);
    const strength = gust.strength ?? 1;
    if (localT <= GUST_ONSET || localT >= SCENE_LIFETIME || strength === 0) continue;
    active += 1;
    const value = sampleGustEnvelope(localT, x, gust.dir, strength);
    wind += value;
    signedWind += (gust.dir === 'west' ? 1 : -1) * value;
    absWind += Math.abs(value);
    frontEnergy += Math.max(0, value);
  }
  out.wind = wind;
  out.signedWind = signedWind;
  out.absWind = absWind;
  out.frontEnergy = frontEnergy;
  return out;
}

/**
 * Quadratic root-to-crown bend, with foliage flutter in four-pixel row clusters.
 * stiffness defaults to 1 for the background layers. Flutter scales with wind,
 * so a time-varying phase can never disturb a resting layer.
 */
export function computePixelShear(
  y, trunkBaseY, canopyBottomY, signedWind, t, profile, outObj,
) {
  const out = outObj ?? {};
  if (y >= trunkBaseY || Math.abs(signedWind) < 1e-4) {
    out.dx = 0;
    out.dy = 0;
    return out;
  }
  const trunkHeight = Math.max(1, trunkBaseY - canopyBottomY);
  const height = clamp((trunkBaseY - y) / (2 * trunkHeight), 0, 1);
  const foliage = clamp((canopyBottomY - y) / (0.5 * trunkHeight), 0, 1);
  const phase = TAU * profile.flutterHz * t + Math.floor(y / 4) * 0.73;
  const flutter = signedWind * profile.flutterAmp * foliage;
  const bend = signedWind * profile.maxBendPx * height * height
    / (profile.stiffness ?? 1);
  // Normalize rounded negative zero as well as snapping to native pixels.
  out.dx = Math.round(bend + flutter * Math.sin(phase)) || 0;
  out.dy = Math.round(Math.abs(signedWind) * profile.maxBendPx * height * height * 0.12
    + flutter * Math.cos(phase * 0.71) * 0.35) || 0;
  return out;
}

/**
 * Track the traveling crest center, clamped to the scene edges. This keeps pan
 * monotonic for a single gust even during its elastic tail. velocity is signed
 * native pixels/second (zero while the center is outside the scene).
 * Overlapping gusts blend pan/velocity by audible magnitude; intensity is 0..1.
 * Species weights are normalized local envelope magnitudes, or all zero.
 * activePhase is 'idle', 'crest', 'rebound', or 'mixed'. Reuse outObj and its
 * speciesWeights object to avoid allocations after the first call.
 */
export function sampleGustFrontState(gusts, t, anchors = DEFAULT_TREE_ANCHORS, outObj) {
  const out = outObj ?? {};
  const weights = out.speciesWeights ?? (out.speciesWeights = {});
  let energy = 0;
  let panSum = 0;
  let velocitySum = 0;
  let oak = 0;
  let birch = 0;
  let spruce = 0;
  let hasCrest = false;
  let hasRebound = false;
  let active = 0;
  for (let i = 0; i < gusts.length && active < 4; i += 1) {
    const gust = gusts[i];
    const localT = t - (gust.startTime ?? 0);
    const strength = gust.strength ?? 1;
    if (localT <= GUST_ONSET || localT >= SCENE_LIFETIME || strength === 0) continue;
    active += 1;
    const sign = gust.dir === 'west' ? 1 : -1;
    const distance = (localT - GUST_ONSET - CREST_WIDTH / 2) * WAVE_SPEED;
    const progress = clamp(distance / NATIVE_W, 0, 1);
    const frontX = sign === 1 ? progress * NATIVE_W : (1 - progress) * NATIVE_W;
    const magnitude = Math.abs(sampleGustEnvelope(localT, frontX, gust.dir, strength));
    energy += magnitude;
    panSum += sign * (2 * progress - 1) * magnitude;
    velocitySum += (distance > 0 && distance < NATIVE_W ? sign * WAVE_SPEED : 0)
      * magnitude;
    oak += Math.abs(sampleGustEnvelope(
      localT, (anchors.oak ?? DEFAULT_TREE_ANCHORS.oak).centerX, gust.dir, strength,
    ));
    birch += Math.abs(sampleGustEnvelope(
      localT, (anchors.birch ?? DEFAULT_TREE_ANCHORS.birch).centerX, gust.dir, strength,
    ));
    spruce += Math.abs(sampleGustEnvelope(
      localT, (anchors.spruce ?? DEFAULT_TREE_ANCHORS.spruce).centerX, gust.dir, strength,
    ));
    if (localT - GUST_ONSET < NATIVE_W / WAVE_SPEED + CREST_WIDTH) hasCrest = true;
    else hasRebound = true;
  }
  const totalWeight = oak + birch + spruce;
  weights.oak = totalWeight > 0 ? oak / totalWeight : 0;
  weights.birch = totalWeight > 0 ? birch / totalWeight : 0;
  weights.spruce = totalWeight > 0 ? spruce / totalWeight : 0;
  out.intensity = Math.min(1, energy);
  out.pan = energy > 0 ? clamp(panSum / energy, -1, 1) : 0;
  out.velocity = energy > 0 ? velocitySum / energy : 0;
  out.activePhase = hasCrest && hasRebound ? 'mixed'
    : hasCrest ? 'crest' : hasRebound ? 'rebound' : 'idle';
  return out;
}

// Integer hashing makes arbitrary-time sampling independent of frame history.
function randomUnit(seed) {
  let value = seed >>> 0;
  value = Math.imul(value ^ (value >>> 16), 0x7feb352d);
  value = Math.imul(value ^ (value >>> 15), 0x846ca68b);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
}

/**
 * Returns a fixed 64-record leaf pool with .activeCount. Each record contains
 * { x, y, variant, alpha, flip, active }; inactive records have alpha === 0.
 * outBuffer is an optional reusable Array of records (an empty array is fine).
 * It is initialized once; subsequent calls reuse every record, including at rest.
 * Leaves emit during each canopy's forward crest and expire during its passage.
 */
export function sampleDeterministicLeaves(
  t, dir, strength = 1, anchors = DEFAULT_TREE_ANCHORS, outBuffer,
) {
  const out = outBuffer ?? [];
  const sign = dir === 'west' ? 1 : -1;
  const canEmit = t > 0.40 && t < 9.50 && Math.abs(strength) >= 1e-4;
  let count = 0;
  out.length = LEAF_CAPACITY;
  for (let i = 0; i < LEAF_CAPACITY; i += 1) {
    const leaf = out[i] ?? (out[i] = {});
    const seed = (i + 1) * 97 + (sign === 1 ? 1709 : 3253);
    const spread = randomUnit(seed);
    const timing = randomUnit(seed + 1);
    const motion = randomUnit(seed + 2);
    leaf.x = 0;
    leaf.y = 0;
    leaf.variant = Math.floor(randomUnit(seed + 3) * 4);
    leaf.alpha = 0;
    leaf.flip = false;
    leaf.active = false;
    if (!canEmit) continue;
    const name = TREE_NAMES[i % TREE_NAMES.length];
    const anchor = anchors[name] ?? DEFAULT_TREE_ANCHORS[name];
    const originX = clamp(anchor.centerX + (spread - 0.5) * 56, 0, NATIVE_W);
    const distance = sign === 1 ? originX : NATIVE_W - originX;
    const birth = GUST_ONSET + distance / WAVE_SPEED + 0.14 + timing * 0.72;
    const age = t - birth;
    const lifetime = 0.65 + motion * 0.5;
    if (age <= 0 || age >= lifetime
      || Math.abs(sampleGustEnvelope(t, originX, dir, strength)) < 0.04) continue;
    const progress = age / lifetime;
    leaf.x = Math.round(originX + sign * Math.abs(strength) * (35 + motion * 40) * age);
    leaf.y = Math.round(anchor.canopyBottomY - 8 - timing * 26
      + (12 + motion * 12) * age * age
      + Math.sin(age * TAU * (1.5 + timing) + spread * TAU) * 3);
    leaf.alpha = Math.min(1, progress * 8, (1 - progress) * 5, Math.abs(strength));
    leaf.flip = (Math.floor(age * (8 + motion * 6)) + i) % 2 === 1;
    leaf.active = true;
    count += 1;
  }
  out.activeCount = count;
  return out;
}
