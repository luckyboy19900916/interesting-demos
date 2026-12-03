import test from 'node:test';
import assert from 'node:assert/strict';
import { parseQueryParams, computeWeatherState, isInsideLighthouseMask, computeWaterMask, computeResponsiveCrop, stepClock, COASTLINE } from './d08-logic.mjs';

const near = (actual, expected, tolerance = 1e-12) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);

test('query parsing clamps the phase and preserves explicit motion overrides', () => {
  assert.deepEqual(parseQueryParams(''), { phase: 0, still: false, reducedMotion: null });
  assert.deepEqual(parseQueryParams('?phase=130&still=1&reducedMotion=0'), { phase: 100, still: true, reducedMotion: false });
  assert.equal(parseQueryParams('?phase=-80').phase, 0);
  assert.equal(parseQueryParams('?phase=not-a-number').phase, 0);
  assert.equal(parseQueryParams('?phase=42.5').phase, 42.5);
  assert.equal(parseQueryParams('?still=0&reducedMotion=1').reducedMotion, true);
});

test('all phases form a nonnegative partition of unity; landmark plates remain pure', () => {
  for (let i = 0; i <= 10000; i++) {
    const s = computeWeatherState(i / 10000);
    near(s.mistWeight + s.rainWeight + s.duskWeight, 1);
    for (const field of ['mistWeight', 'rainWeight', 'duskWeight', 'rainIntensity', 'wetness', 'beaconIntensity']) assert.ok(s[field] >= 0 && s[field] <= 1);
  }
  for (const [p, expected] of [[0, [1, 0, 0]], [0.5, [0, 1, 0]], [1, [0, 0, 1]]]) {
    const s = computeWeatherState(p);
    assert.deepEqual([s.mistWeight, s.rainWeight, s.duskWeight], expected);
  }
  // First derivative tends to zero on either side of the rain midpoint.
  assert.ok((1 - computeWeatherState(0.500001).rainWeight) / 0.000001 < 0.0001);
  assert.ok((1 - computeWeatherState(0.499999).rainWeight) / 0.000001 < 0.0001);
});

test('rain, wetness, beacon and labels obey the atmospheric milestones', () => {
  for (const p of [0, 0.08, 0.12, 0.88, 0.92, 1]) assert.equal(computeWeatherState(p).rainIntensity, 0);
  near(computeWeatherState(0.5).rainIntensity, 1);
  near(computeWeatherState(0.5).wetness, 0.85);
  near(computeWeatherState(1).wetness, 0.65);
  near(computeWeatherState(0.28).beaconIntensity, 0);
  near(computeWeatherState(0.5).beaconIntensity, 0.42);
  near(computeWeatherState(1).beaconIntensity, 1);
  assert.equal(computeWeatherState(0).stageLabel, '海雾初开');
  assert.equal(computeWeatherState(0.5).stageLabel, '雨过礁岸');
  assert.equal(computeWeatherState(1).stageLabel, '灯火入暮');
});

test('the entire lighthouse core has exact protection, with feathered margins', () => {
  for (let x = 0; x <= 20; x++) for (let y = 0; y <= 20; y++) {
    const mask = isInsideLighthouseMask(0.220 + x / 20 * 0.095, 0.135 + y / 20 * 0.333);
    near(mask, 1);
    near(1 - mask, 0);
  }
  assert.equal(isInsideLighthouseMask(0.19, 0.22), 0);
  assert.equal(isInsideLighthouseMask(0.34, 0.22), 0);
  assert.equal(isInsideLighthouseMask(0.28, 0.10), 0);
  assert.equal(isInsideLighthouseMask(0.28, 0.49), 0);
  const feather = isInsideLighthouseMask(0.21, 0.22);
  assert.ok(feather > 0 && feather < 1);
});

test('coastline segments, horizon and sailboat never displace; open ocean does', () => {
  for (let i = 1; i < COASTLINE.length; i++) {
    const [v0, u0] = COASTLINE[i - 1];
    const [v1, u1] = COASTLINE[i];
    for (let j = 0; j <= 100; j++) {
      const v = v0 + (v1 - v0) * j / 100;
      const u = u0 + (u1 - u0) * j / 100;
      assert.equal(computeWaterMask(u, v), 0);
      assert.equal(computeWaterMask(u - 0.05, v), 0);
    }
  }
  for (const v of [0, 0.45, 340 / 720, 0.482]) assert.equal(computeWaterMask(0.9, v), 0);
  assert.equal(computeWaterMask(0.811, 0.499), 0);
  assert.equal(computeWaterMask(0.9, 0.7), 1);
  assert.equal(computeWaterMask(0.4, 0.85), 1);
});

test('responsive framing preserves 1:1 aspect ratio inside plate bounds without repeated edges', () => {
  assert.deepEqual(computeResponsiveCrop(1280, 720), { uvScaleX: 1, uvScaleY: 1, uvOffsetX: 0, uvOffsetY: 0 });
  for (const [w, h] of [[1280, 900], [390, 430], [390, 844], [320, 568], [2560, 1080]]) {
    const crop = computeResponsiveCrop(w, h);
    assert.ok(crop.uvOffsetX >= 0 && crop.uvOffsetX + crop.uvScaleX <= 1 + 1e-12);
    assert.ok(crop.uvOffsetY >= 0 && crop.uvOffsetY + crop.uvScaleY <= 1 + 1e-12);
    // Exact aspect parity: (uvScaleX * 16) / (uvScaleY * 9) === w / h
    const sampledAspect = (crop.uvScaleX * 16) / (crop.uvScaleY * 9);
    near(sampledAspect, w / h, 1e-6);
    // Lighthouse beacon u=0.2836 remains cleanly inside horizontal view
    assert.ok(0.2836 > crop.uvOffsetX && 0.2836 < crop.uvOffsetX + crop.uvScaleX);
  }
});

test('clock caps stalls, freezes without drift, and resets deterministically', () => {
  const initial = { t: 2, still: false, paused: false, reducedMotion: false };
  near(stepClock(initial, 5).t, 2.05);
  near(stepClock(initial, -1).t, 2);
  near(stepClock(initial, NaN).t, 2);
  for (const flag of ['paused', 'reducedMotion']) {
    let s = { ...initial, [flag]: true };
    for (let i = 0; i < 1000; i++) s = stepClock(s, 0.016);
    assert.equal(s.t, 2);
  }
  assert.equal(stepClock({ ...initial, still: true }, 0.016).t, 0);
  assert.equal(stepClock({ ...initial, reset: true }, 0.016).t, 0);
  assert.equal(initial.t, 2);
});
