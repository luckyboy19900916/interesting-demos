import assert from 'node:assert/strict';
import {
  NATIVE_W, NATIVE_H, DURATION, GUST_ONSET, WAVE_SPEED, CREST_WIDTH, TAIL_WIDTH,
  DEFAULT_TREE_ANCHORS as anchors, SPECIES_PROFILES as profiles,
  sampleGustEnvelope, sampleMultiGust, computePixelShear, sampleGustFrontState,
  sampleDeterministicLeaves,
} from './wind-physics.js';

let assertions = 0;
let suites = 0;
function check(condition, message) {
  assertions += 1;
  assert.ok(condition, message);
}
function equal(actual, expected, message) {
  assertions += 1;
  assert.deepStrictEqual(actual, expected, message);
}
function near(actual, expected, message, epsilon = 1e-10) {
  check(Math.abs(actual - expected) <= epsilon, `${message}: ${actual} vs ${expected}`);
}
function suite(name, run) {
  run();
  suites += 1;
  console.log(`PASS ${name}`);
}
const directions = ['west', 'east'];
const trees = ['oak', 'birch', 'spruce'];
const gustFor = (dir, startTime = 0, strength = 1) => ({ dir, startTime, strength });
const arrival = (x, dir) => GUST_ONSET + (dir === 'west' ? x : NATIVE_W - x) / WAVE_SPEED;

suite('exact constants, anchor metadata, and DESIGN.md species profiles', () => {
  equal([NATIVE_W, NATIVE_H, DURATION, GUST_ONSET, WAVE_SPEED, CREST_WIDTH, TAIL_WIDTH],
    [480, 270, 10, 0.35, 118, 1.2, 1.4], 'required constants');
  equal(anchors, {
    oak: { centerX: 84, trunkBaseY: 187, canopyBottomY: 130 },
    birch: { centerX: 214, trunkBaseY: 135, canopyBottomY: 90 },
    spruce: { centerX: 408, trunkBaseY: 207, canopyBottomY: 163 },
    distant: { centerX: 238, trunkBaseY: 77, canopyBottomY: 71 },
    shrubs: { centerX: 240, trunkBaseY: 269, canopyBottomY: 205 },
  }, 'required anchors');
  equal(profiles, {
    oak: { maxBendPx: 6, flutterAmp: 1, flutterHz: 5.5, stiffness: 0.72 },
    birch: { maxBendPx: 5, flutterAmp: 2, flutterHz: 13.5, stiffness: 1.15 },
    spruce: { maxBendPx: 8, flutterAmp: 1.2, flutterHz: 7.5, stiffness: 0.90 },
    distant: { maxBendPx: 2, flutterAmp: 0.5, flutterHz: 4 },
    shrubs: { maxBendPx: 3, flutterAmp: 1.5, flutterHz: 11 },
  }, 'required profiles');
});

suite('directional arrival ordering and exact envelope formula', () => {
  for (const dir of directions) {
    const order = dir === 'west' ? trees : [...trees].reverse();
    const times = order.map(name => arrival(anchors[name].centerX, dir));
    check(times[0] < times[1] && times[1] < times[2], `${dir} arrival order`);
    for (const name of trees) {
      const x = anchors[name].centerX;
      const onset = arrival(x, dir);
      equal(sampleGustEnvelope(onset - 1e-6, x, dir), 0, `${dir}/${name} before arrival`);
      check(sampleGustEnvelope(onset + 0.01, x, dir) > 0, `${dir}/${name} after arrival`);
      near(sampleGustEnvelope(onset + CREST_WIDTH / 2, x, dir), 1, 'crest peak');
      near(sampleGustEnvelope(onset + CREST_WIDTH + TAIL_WIDTH / 2, x, dir), -0.28,
        'elastic rebound peak');
    }
    // x at the entry edge avoids cancellation in exact age-boundary assertions.
    const entry = dir === 'west' ? 0 : NATIVE_W;
    equal(sampleGustEnvelope(GUST_ONSET, entry, dir), 0, 'exact leading boundary');
    equal(sampleGustEnvelope(GUST_ONSET + CREST_WIDTH + TAIL_WIDTH, entry, dir), 0,
      'exact trailing boundary');
    for (let age = 0.05; age < CREST_WIDTH + TAIL_WIDTH; age += 0.05) {
      const expected = age <= CREST_WIDTH
        ? 1.3 * Math.pow(Math.sin(Math.PI * age / CREST_WIDTH), 1.4)
        : -0.28 * 1.3 * Math.pow(Math.sin(Math.PI * (age - CREST_WIDTH) / TAIL_WIDTH), 1.65);
      near(sampleGustEnvelope(GUST_ONSET + age, entry, dir, 1.3), expected,
        'exact crest/tail shape');
    }
  }
});

suite('t = 1.70s unmistakable west/east asymmetry', () => {
  for (const dir of directions) {
    const first = dir === 'west' ? 'oak' : 'spruce';
    const last = dir === 'west' ? 'spruce' : 'oak';
    check(sampleGustEnvelope(1.70, anchors[first].centerX, dir) > 0.85, `${dir} strong ${first}`);
    equal(sampleGustEnvelope(1.70, anchors.birch.centerX, dir), 0, `${dir} calm birch`);
    equal(sampleGustEnvelope(1.70, anchors[last].centerX, dir), 0, `${dir} calm ${last}`);
    const a = anchors[first];
    const wind = sampleGustEnvelope(1.70, a.centerX, dir) * (dir === 'west' ? 1 : -1);
    const shear = computePixelShear(a.canopyBottomY - 45, a.trunkBaseY, a.canopyBottomY,
      wind, 1.70, profiles[first]);
    check(Math.abs(shear.dx) >= 2, `${dir} visible pixel bend`);
    check(sampleDeterministicLeaves(1.70, dir, 1, anchors).activeCount > 0,
      `${dir} canopy releases leaves`);
  }
});

suite('root anchoring, integer shear, calm threshold, and reusable output', () => {
  const out = {};
  for (const [name, a] of Object.entries(anchors)) {
    for (const wind of [-4, -1.45, -1, -0.28, 0, 0.28, 1, 1.45, 4]) {
      for (let y = a.trunkBaseY; y <= NATIVE_H + 10; y += 1) {
        equal(computePixelShear(y, a.trunkBaseY, a.canopyBottomY, wind, 1.70, profiles[name], out),
          { dx: 0, dy: 0 }, `${name} locked root at ${y}, wind ${wind}`);
      }
      for (let y = 0; y < a.trunkBaseY; y += 1) {
        const result = computePixelShear(y, a.trunkBaseY, a.canopyBottomY, wind, 2.97,
          profiles[name], out);
        check(result === out, 'reuse shear output');
        check(Number.isInteger(result.dx) && Number.isInteger(result.dy), `${name} integer pixels`);
        check(!Object.is(result.dx, -0) && !Object.is(result.dy, -0), 'canonical pixel zero');
      }
    }
    for (const wind of [-0.000099, 0, 0.000099]) {
      equal(computePixelShear(0, a.trunkBaseY, a.canopyBottomY, wind, 3, profiles[name], out),
        { dx: 0, dy: 0 }, `${name} strict calm threshold`);
    }
  }
});

suite('0s and 10s exact rest parity at every native x, both directions', () => {
  const out = {};
  const leaves = [];
  for (const dir of directions) {
    const gusts = [gustFor(dir)];
    for (const t of [0, 10]) {
      for (let x = 0; x <= NATIVE_W; x += 1) {
        const wind = sampleGustEnvelope(t, x, dir);
        equal(wind, 0, `${dir}/${t}/${x} exact envelope rest`);
        equal(sampleMultiGust(gusts, t, x, out),
          { wind: 0, signedWind: 0, absWind: 0, frontEnergy: 0 }, 'multi-gust rest');
        for (const [name, a] of Object.entries(anchors)) {
          for (const y of [0, a.canopyBottomY - 1, a.canopyBottomY, a.trunkBaseY]) {
            equal(computePixelShear(y, a.trunkBaseY, a.canopyBottomY, wind, t, profiles[name]),
              { dx: 0, dy: 0 }, `${name} rest shear`);
          }
        }
      }
      equal(sampleDeterministicLeaves(t, dir, 1, anchors, leaves).activeCount, 0, 'no rest leaves');
      check(leaves.every(leaf => !leaf.active && leaf.alpha === 0), 'all rest pool entries inactive');
      equal(sampleGustFrontState(gusts, t, anchors), {
        intensity: 0, pan: 0, velocity: 0,
        speciesWeights: { oak: 0, birch: 0, spruce: 0 }, activePhase: 'idle',
      }, 'silent resting audio');
    }
  }
});

suite('multi-gust superposition, rebound, four-active limit, and output identity', () => {
  const out = {};
  const t = arrival(240, 'west') + CREST_WIDTH / 2;
  const opposing = [gustFor('west'), gustFor('east')];
  check(sampleMultiGust(opposing, t, 240, out) === out, 'reuse multi-gust output');
  near(out.wind, 2, 'opposing forward crests');
  near(out.signedWind, 0, 'opposing directions cancel displacement');
  near(out.absWind, 2, 'opposing winds retain magnitude');
  near(out.frontEnergy, 2, 'forward energy');
  const single = [gustFor('west', 2, 0.75)];
  sampleMultiGust(single, t + 2, 240, out);
  near(out.wind, 0.75, 'startTime and strength');
  sampleMultiGust(single, t + 2 + CREST_WIDTH / 2 + TAIL_WIDTH / 2, 240, out);
  near(out.wind, -0.28 * 0.75, 'multi-gust rebound');
  near(out.absWind, 0.28 * 0.75, 'absolute rebound');
  equal(out.frontEnergy, 0, 'tail has no forward crest energy');
  const many = [gustFor('east', -100), gustFor('east', 100), gustFor('west', 0, 0),
    ...Array.from({ length: 5 }, () => gustFor('west'))];
  sampleMultiGust(many, t, 240, out);
  near(out.wind, 4, 'only four active gusts; expired/future/zero-strength skipped');
  equal(sampleMultiGust([], t, 240, out),
    { wind: 0, signedWind: 0, absWind: 0, frontEnergy: 0 }, 'clear reused result');
});

suite('monotonic stereo sweep, travel velocity, and local species telemetry', () => {
  const sceneEnd = GUST_ONSET + NATIVE_W / WAVE_SPEED + CREST_WIDTH + TAIL_WIDTH;
  for (const dir of directions) {
    const sign = dir === 'west' ? 1 : -1;
    const gusts = [gustFor(dir)];
    const out = { speciesWeights: {} };
    const originalWeights = out.speciesWeights;
    let previous = -1;
    const first = sampleGustFrontState(gusts, GUST_ONSET + 0.001, anchors, out).pan;
    near(first, -sign, `${dir} pan at entry edge`);
    for (let i = 1; i <= 1200; i += 1) {
      const t = GUST_ONSET + (sceneEnd - GUST_ONSET) * i / 1201;
      const result = sampleGustFrontState(gusts, t, anchors, out);
      check(result === out && result.speciesWeights === originalWeights, 'reuse audio outputs');
      check(result.pan * sign >= previous - 1e-12, `${dir} monotonic pan at ${t}`);
      previous = result.pan * sign;
      check(result.intensity >= 0 && result.intensity <= 1, 'bounded audio intensity');
      check(result.velocity * sign >= 0, 'directional velocity');
      const w = result.speciesWeights;
      const total = w.oak + w.birch + w.spruce;
      check(total === 0 || Math.abs(total - 1) < 1e-12, 'normalized species weights');
    }
    near(out.pan, sign, `${dir} pan at exit edge`);
    sampleGustFrontState(gusts, 1.70, anchors, out);
    near(out.velocity, sign * WAVE_SPEED, 'native-pixel front velocity');
    const activeSpecies = dir === 'west' ? 'oak' : 'spruce';
    near(out.speciesWeights[activeSpecies], 1, 'only locally passing species sounds');
    equal(out.speciesWeights.birch, 0, 'birch audio remains calm before arrival');
    equal(out.activePhase, 'crest', 'forward phase');
    equal(sampleGustFrontState(gusts, sceneEnd - 0.1, anchors, out).activePhase,
      'rebound', 'tail phase');
    const shifted = sampleGustFrontState([gustFor(dir, 2)], 3.70, anchors);
    const baseline = sampleGustFrontState(gusts, 1.70, anchors);
    near(shifted.pan, baseline.pan, 'audio honors startTime');
  }
  const custom = { ...anchors, birch: { ...anchors.birch, centerX: anchors.oak.centerX } };
  const state = sampleGustFrontState([gustFor('west')], 1.70, custom);
  near(state.speciesWeights.oak, 0.5, 'custom oak weight');
  near(state.speciesWeights.birch, 0.5, 'custom birch anchor honored');
  equal(sampleGustFrontState([], 2).activePhase, 'idle', 'empty gust list');
});

suite('deterministic, pixel-snapped, bounded leaf pool and exact cutoff times', () => {
  for (const dir of directions) {
    const pool = [];
    sampleDeterministicLeaves(0, dir, 1, anchors, pool);
    const records = [...pool];
    let observedLeaves = 0;
    for (const t of [0, 0.40, 0.41, 1.70, 2.98, 4.20, 5.20, 7, 9.49, 9.50, 10]) {
      const result = sampleDeterministicLeaves(t, dir, 1, anchors, pool);
      check(result === pool && pool.length === 64, 'reuse fixed leaf pool');
      check(pool.every((leaf, i) => leaf === records[i]), 'reuse every leaf record');
      equal(result, sampleDeterministicLeaves(t, dir, 1, anchors), 'stateless deterministic leaves');
      equal(result.activeCount, result.filter(leaf => leaf.active).length, 'accurate active count');
      if (t <= 0.40 || t >= 9.50) equal(result.activeCount, 0, 'strict leaf cutoff');
      observedLeaves += result.activeCount;
      for (const leaf of pool) {
        check(Number.isInteger(leaf.x) && Number.isInteger(leaf.y), 'pixel-snapped leaves');
        check(Number.isInteger(leaf.variant) && leaf.variant >= 0 && leaf.variant <= 3, 'sprite variant');
        check(leaf.alpha >= 0 && leaf.alpha <= 1 && typeof leaf.flip === 'boolean', 'leaf appearance');
        check(leaf.active ? leaf.alpha > 0 : leaf.alpha === 0, 'active/alpha consistency');
      }
    }
    check(observedLeaves > 0, `${dir} leaves really activate`);
    const snapshot = sampleDeterministicLeaves(1.70, dir, 1, anchors);
    sampleDeterministicLeaves(4.20, dir, 1, anchors, pool);
    equal(sampleDeterministicLeaves(1.70, dir, 1, anchors, pool), snapshot, 'scrubbing is deterministic');
    equal(sampleDeterministicLeaves(1.70, dir, 0, anchors, pool).activeCount, 0, 'zero strength clears pool');
    const custom = Object.fromEntries(Object.entries(anchors).map(([name, a]) =>
      [name, { ...a, canopyBottomY: a.canopyBottomY - 10 }]));
    const moved = sampleDeterministicLeaves(1.70, dir, 1, custom);
    for (let i = 0; i < snapshot.length; i += 1) {
      if (snapshot[i].active) equal(moved[i].y, snapshot[i].y - 10, 'custom canopy height');
    }
  }
});

console.log(`\n100% PASS — ${suites} suites, ${assertions.toLocaleString('en-US')} assertions.`);
