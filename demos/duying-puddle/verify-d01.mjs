#!/usr/bin/env node
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import {
  PUDDLE_VERTEX_COUNT, SMOOTH_VERTEX_COUNT, PUDDLE_CENTER, getPuddleRadii, getPuddlePolygon, getSmoothPuddlePolygon,
  packPuddleVertsFloat32, packSmoothPuddleVertsFloat32, pointInPuddle, signedDistanceToPuddle,
  classifyWaterZone, sampleDiveState, canonicalPhaseSeq, createDiveStateMachine,
} from './puddle-geometry.js';

let assertions = 0;
function check(condition, message) {
  assertions++;
  assert.ok(condition, message);
}
function equal(actual, expected, message) {
  assertions++;
  assert.deepEqual(actual, expected, message);
}
function close(actual, expected, tolerance = 1e-12, message = '') {
  check(Math.abs(actual - expected) <= tolerance, `${message}: ${actual} ≈ ${expected}`);
}
function throws(callback, error) {
  assertions++;
  assert.throws(callback, error);
}

for (const name of ['app.js', 'friends.js', 'webgl-renderer.js', 'puddle-geometry.js', 'verify-d01.mjs']) {
  const result = spawnSync(process.execPath, ['--check', new URL(name, import.meta.url).pathname], {
    encoding: 'utf8',
  });
  equal(result.status, 0, `${name} syntax: ${result.stderr}`);
}
const source = readFileSync(new URL('./puddle-geometry.js', import.meta.url), 'utf8');
check(!/^\s*import\s/m.test(source), 'geometry has zero imports/dependencies');
equal(PUDDLE_VERTEX_COUNT, 24);
equal(SMOOTH_VERTEX_COUNT, 96);
equal(PUDDLE_CENTER, { x: 0.50, y: 0.83 });

// Independent winding-number oracle, rather than reusing the implementation's
// ray-casting helper. Boundary points are checked separately below.
function windingContains(polygon, x, y) {
  let winding = 0;
  for (let i = 0; i < polygon.length; i++) {
    const [ax, ay] = polygon[i];
    const [bx, by] = polygon[(i + 1) % polygon.length];
    const side = (bx - ax) * (y - ay) - (x - ax) * (by - ay);
    if (ay <= y && by > y && side > 0) winding++;
    if (ay > y && by <= y && side < 0) winding--;
  }
  return winding !== 0;
}

// Standard sdPolygon (the common GLSL parity/sign formulation), deliberately
// independent from the module's separate ray and distance loops.
function referenceSdf(polygon, x, y) {
  let d = Infinity;
  let sign = 1;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const ex = polygon[j][0] - polygon[i][0];
    const ey = polygon[j][1] - polygon[i][1];
    const vx = x - polygon[i][0];
    const vy = y - polygon[i][1];
    const h = Math.max(0, Math.min(1, (vx * ex + vy * ey) / (ex * ex + ey * ey)));
    d = Math.min(d, (vx - ex * h) ** 2 + (vy - ey * h) ** 2);
    const a = y >= polygon[i][1];
    const b = y < polygon[j][1];
    const c = ex * vy > ey * vx;
    if ((a && b && c) || (!a && !b && !c)) sign = -sign;
  }
  return sign * Math.sqrt(d);
}

function orientation(a, b, c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

const wetPoints = [[0.50, 0.83, 'cross'], [0.28, 0.83, 'near'], [0.72, 0.83, 'far']];
const dryPoints = [[0.50, 0.975], [0.50, 0.50], [0.10, 0.83], [0.90, 0.83], [0.50, 0.96]];
let seed = 0xd01;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}

for (const expansion of [0, 0.25, 0.5, 0.75, 1]) {
  const controls = getPuddlePolygon(expansion);
  const polygon = getSmoothPuddlePolygon(expansion);
  equal(controls.length, 24);
  equal(polygon.length, 96);
  const rx = 0.31 + 0.035 * expansion;
  const ry = 0.086 + 0.018 * expansion;
  const cy = 0.83 + 0.018 * expansion;
  const xs = controls.map(p => p[0]);
  const ys = controls.map(p => p[1]);
  close(Math.min(...xs), 0.50 - rx, 4e-8, 'left extent');
  close(Math.max(...xs), 0.50 + rx, 4e-8, 'right extent');
  close(Math.min(...ys), cy - ry, 4e-8, 'top extent');
  close(Math.max(...ys), cy + ry, 4e-8, 'bottom extent');
  const radialLengths = controls.map(([x, y]) => Math.hypot((x - 0.5) / rx, (y - cy) / ry));
  check(Math.max(...radialLengths) - Math.min(...radialLengths) > 0.12,
    'shoreline undulates substantially away from a geometric ellipse');
  let twiceArea = 0;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    const previous = polygon[(i + polygon.length - 1) % polygon.length];
    const ux = a[0] - previous[0], uy = a[1] - previous[1];
    const vx = b[0] - a[0], vy = b[1] - a[1];
    const turn = Math.atan2(Math.abs(ux * vy - uy * vx), ux * vx + uy * vy) * 180 / Math.PI;
    check(turn < 25, `smooth shoreline turning angle ${turn} < 25 degrees`);
    equal(a.length, 2);
    check(a.every(n => Number.isFinite(n) && n >= 0 && n <= 1), 'normalized finite vertices');
    check(pointInPuddle(...a, expansion), 'closed polygon includes vertices');
    equal(signedDistanceToPuddle(...a, expansion), 0, 'SDF zero at vertices');
    twiceArea += a[0] * b[1] - a[1] * b[0];
    // No intersections between non-adjacent edges.
    for (let j = i + 2; j < polygon.length; j++) {
      if (i === 0 && j === polygon.length - 1) continue;
      const c = polygon[j];
      const d = polygon[(j + 1) % polygon.length];
      check(!(orientation(a, b, c) * orientation(a, b, d) < 0
        && orientation(c, d, a) * orientation(c, d, b) < 0), 'simple polygon');
    }
  }
  check(twiceArea > 0, 'consistent winding');
  for (const [x, y, zone] of wetPoints) {
    equal(classifyWaterZone(x, y, expansion), zone);
    check(pointInPuddle(x, y, expansion));
    check(signedDistanceToPuddle(x, y, expansion) < 0);
  }
  for (const [x, y] of dryPoints) {
    equal(classifyWaterZone(x, y, expansion), '');
    check(!pointInPuddle(x, y, expansion));
    check(signedDistanceToPuddle(x, y, expansion) > 0);
  }
  equal(classifyWaterZone(0.36, 0.83, expansion), 'cross', 'near threshold is strict');
  equal(classifyWaterZone(0.64, 0.83, expansion), 'cross', 'far threshold is strict');
  equal(classifyWaterZone(0.36 - 1e-8, 0.83, expansion), 'near');
  equal(classifyWaterZone(0.64 + 1e-8, 0.83, expansion), 'far');

  const pixelPolygons = [[1280, 720], [1280, 900], [390, 844]].map(([width, height]) => ({
    width, height, vertices: polygon.map(([x, y]) => [x * width, y * height]),
  }));
  let insideCount = 0;
  // 500 reproducible samples per expansion: whole canvas plus shoreline region.
  for (let n = 0; n < 500; n++) {
    const x = n < 250 ? random() : 0.13 + random() * 0.74;
    const y = n < 250 ? random() : 0.69 + random() * 0.29;
    const inside = pointInPuddle(x, y, expansion);
    const distance = signedDistanceToPuddle(x, y, expansion);
    equal(inside, windingContains(polygon, x, y), 'ray cast agrees with winding oracle');
    equal(distance < 0, inside, 'SDF sign agrees with containment');
    for (const {width, height, vertices} of pixelPolygons) {
      equal(referenceSdf(vertices, x * width, y * height) < 0, inside,
        'pixel-space shader SDF sign agrees at desktop, tall and mobile aspects');
    }
    close(distance, referenceSdf(polygon, x, y), 2e-15, 'standard GLSL polygon SDF');
    insideCount += Number(inside);
  }
  check(insideCount > 50 && insideCount < 450, 'samples exercise both inside and outside');
}

equal(classifyWaterZone(0.50, 0.9352, 0), '', 'DRY SHORE in steady geometry');
equal(classifyWaterZone(0.50, 0.9352, 1), 'cross', 'WET WATER in expanded geometry');
check(signedDistanceToPuddle(0.50, 0.9352, 0) > 0);
check(signedDistanceToPuddle(0.50, 0.9352, 1) < 0);
equal(classifyWaterZone(0.50, 0.9352, 0), '', 'collapse restores dry shore');
equal(getPuddlePolygon(-1), getPuddlePolygon(0));
equal(getPuddlePolygon(2), getPuddlePolygon(1));
const modified = getPuddlePolygon();
modified[0][0] = 0;
check(getPuddlePolygon()[0][0] > 0.8, 'caller mutations cannot alter geometry');
for (const invalid of [NaN, Infinity, -Infinity]) {
  equal(pointInPuddle(invalid, 0.83), false);
  equal(pointInPuddle(0.5, invalid), false);
  equal(classifyWaterZone(invalid, 0.83), '');
  equal(signedDistanceToPuddle(invalid, 0.83), Infinity);
}

// Buffer identity, exact Float32 parity, offset views, and no overwritten tail.
const backing = new Float32Array(56).fill(-123);
const out = backing.subarray(3, 53);
for (const expansion of [0, 0.013, 0.5, 0.981, 1]) {
  equal(packPuddleVertsFloat32(expansion, out), out);
  equal(Array.from(out.subarray(0, 48)), getPuddlePolygon(expansion).flat());
  equal(Array.from(backing.subarray(0, 3)), [-123, -123, -123]);
  equal(Array.from(backing.subarray(51)), [-123, -123, -123, -123, -123]);
}
throws(() => packPuddleVertsFloat32(0, []), TypeError);
throws(() => packPuddleVertsFloat32(0, new Float64Array(48)), TypeError);
throws(() => packPuddleVertsFloat32(0, new Float32Array(47)), RangeError);

// Constructor guards plus source audit cover allocations that buffer identity
// alone would miss. Error-path exceptions are intentionally allowed to allocate.
const packSource = source.match(/export function packPuddleVertsFloat32\([^]*?^}/m)?.[0];
check(Boolean(packSource), 'locate packer for valid-path allocation audit');
const packValidPath = packSource.replace(/throw new (?:TypeError|RangeError)\([^;]*\);/g, '');
check(!/\bnew\b|\b(?:Array|Object)\s*\(|=>|\.\.\.|return\s*[\[{]|\b(?:const|let|var)\s+\w+\s*=\s*[\[{]/.test(packValidPath),
  'packer valid path contains no object/array/closure allocation sites');
const OriginalArray = globalThis.Array;
const OriginalFloat32Array = globalThis.Float32Array;
let constructorCalls = 0;
const guard = Original => new Proxy(Original, {
  construct() { constructorCalls++; throw new Error('allocation during pack'); },
  apply() { constructorCalls++; throw new Error('allocation during pack'); },
});
try {
  globalThis.Array = guard(OriginalArray);
  globalThis.Float32Array = guard(OriginalFloat32Array);
  for (let i = 0; i < 10000; i++) {
    if (packPuddleVertsFloat32((i % 101) / 100, out) !== out) throw new Error('buffer changed');
  }
} finally {
  globalThis.Array = OriginalArray;
  globalThis.Float32Array = OriginalFloat32Array;
}
equal(constructorCalls, 0, '10,000 packing frames construct no arrays');

// The smoothed packer has the same zero-allocation/tail-preservation contract.
const smoothBacking = new Float32Array(200).fill(-123);
const smoothOut = smoothBacking.subarray(3, 197);
for (const expansion of [0, .013, .5, .981, 1]) {
  equal(packSmoothPuddleVertsFloat32(expansion, smoothOut), smoothOut);
  equal(Array.from(smoothOut.subarray(0, 192)), getSmoothPuddlePolygon(expansion).flat());
  equal(Array.from(smoothBacking.subarray(0, 3)), [-123, -123, -123]);
  equal(Array.from(smoothBacking.subarray(195)), [-123, -123, -123, -123, -123]);
}
throws(() => packSmoothPuddleVertsFloat32(0, []), TypeError);
throws(() => packSmoothPuddleVertsFloat32(0, new Float64Array(192)), TypeError);
throws(() => packSmoothPuddleVertsFloat32(0, new Float32Array(191)), RangeError);
equal(getSmoothPuddlePolygon(-1), getSmoothPuddlePolygon(0));
equal(getSmoothPuddlePolygon(2), getSmoothPuddlePolygon(1));
const smoothPackSource = source.match(/export function packSmoothPuddleVertsFloat32\([^]*?^}/m)[0];
const smoothValidPath = smoothPackSource.replace(/throw new (?:TypeError|RangeError)\([^;]*\);/g, '');
check(!/\bnew\b|\b(?:Array|Object)\s*\(|=>|\.\.\.|return\s*[\[{]|\b(?:const|let|var)\s+\w+\s*=\s*[\[{]/.test(smoothValidPath),
  'smooth packer has no valid-path allocations');
try {
  globalThis.Array = guard(OriginalArray);
  globalThis.Float32Array = guard(OriginalFloat32Array);
  for (let i = 0; i < 10000; i++) {
    if (packSmoothPuddleVertsFloat32((i % 101) / 100, smoothOut) !== smoothOut) throw new Error('buffer changed');
  }
} finally {
  globalThis.Array = OriginalArray;
  globalThis.Float32Array = OriginalFloat32Array;
}
equal(constructorCalls, 0, '10,000 smooth packing frames construct no arrays');
for (const expansion of [0, 1]) {
  check(!pointInPuddle(.43, .732, expansion), 'idle feet stay on the dry back shore');
}
close(sampleDiveState(.34).travelerPos.x, .5, 1e-12, 'leap lands at centre x');
close(sampleDiveState(.34).travelerPos.y, .83, 1e-12, 'leap lands at centre y');
equal(sampleDiveState(1).travelerPos, { x: .43, y: .732 }, 'emerge returns to dry spot');

const phases = ['approach', 'enter', 'underwater', 'flip', 'emerge'];
const edges = [0, 0.18, 0.34, 0.64, 0.78, 1];
equal(canonicalPhaseSeq('steady'), 0);
throws(() => canonicalPhaseSeq('missing'), RangeError);
for (const reducedMotion of [false, true]) {
  for (let i = 0; i < phases.length; i++) {
    const midpoint = (edges[i] + edges[i + 1]) / 2;
    close(canonicalPhaseSeq(phases[i]), midpoint);
    equal(sampleDiveState(midpoint, reducedMotion).phase, phases[i]);
    close(sampleDiveState(midpoint, reducedMotion).progress, 0.5);
    equal(sampleDiveState(edges[i], reducedMotion).phase, phases[i]);
    close(sampleDiveState(edges[i], reducedMotion).progress, 0);
    if (i > 0) equal(sampleDiveState(edges[i] - 1e-10, reducedMotion).phase, phases[i - 1]);
  }
  const threshold = reducedMotion ? 0.50 : 0.70;
  equal(sampleDiveState(threshold - 1e-10, reducedMotion).worldFlipped, false);
  equal(sampleDiveState(threshold, reducedMotion).worldFlipped, true);
  equal(sampleDiveState(threshold + 1e-10, reducedMotion).worldFlipped, true);
  equal(sampleDiveState(1, reducedMotion).phase, 'emerge');
  equal(sampleDiveState(1, reducedMotion).progress, 1);
  equal(sampleDiveState(-1, reducedMotion), sampleDiveState(0, reducedMotion));
  equal(sampleDiveState(2, reducedMotion), sampleDiveState(1, reducedMotion));
  for (let i = 0; i <= 1000; i++) {
    const sample = sampleDiveState(i / 1000, reducedMotion);
    check(phases.includes(sample.phase));
    check(sample.progress >= 0 && sample.progress <= 1);
    check(sample.diveDepth >= 0 && sample.diveDepth <= 1);
    check(sample.flipSweep >= 0 && sample.flipSweep <= 1);
    check(sample.travelerAlpha >= 0 && sample.travelerAlpha <= 1);
    check(Number.isFinite(sample.cameraZoom) && sample.cameraZoom >= 1);
    check(Number.isFinite(sample.travelerPos.x) && Number.isFinite(sample.travelerPos.y));
    if (reducedMotion) {
      equal(sample.cameraZoom, 1, 'reduced motion has no zoom');
      equal(sample.diveDepth, 0, 'reduced motion has no plunge');
      equal(sample.travelerPos, { x: 0.43, y: 0.732 }, 'reduced motion has no camera/traveler travel');
    }
    equal(sample, sampleDiveState(i / 1000, reducedMotion), 'pure deterministic timeline');
  }
  equal(sampleDiveState(0, reducedMotion).travelerPos, sampleDiveState(1, reducedMotion).travelerPos);
  equal(sampleDiveState(0, reducedMotion).cameraZoom, 1);
  equal(sampleDiveState(1, reducedMotion).cameraZoom, 1);
}

// Each focus case is exercised from either starting world, in both motion modes,
// then returned in the opposite direction with a newly selected focus.
for (const reducedMotion of [false, true]) {
  for (const startWorld of ['rain', 'lantern']) {
    for (const selection of ['near', 'far', 'none', 'near-off', 'far-off']) {
      const machine = createDiveStateMachine({ reducedMotion, world: startWorld, discovery: 'far' });
      const live = machine.getState();
      equal(machine.state, live);
      check(Object.isFrozen(live) && Object.isFrozen(live.travelerPos), 'read-only live state');
      equal(live.phase, 'steady');
      const duration = reducedMotion ? 450 : 4200;
      const swapTime = duration * (reducedMotion ? 0.5 : 0.7);
      equal(live.durationMs, duration);
      const carried = selection.endsWith('-off') ? 'none' : selection;
      if (selection !== 'none') {
        const focus = selection.startsWith('near') ? 'near' : 'far';
        equal(machine.toggleFocus(focus), true);
        equal(live.focus, focus);
        if (selection.endsWith('-off')) {
          equal(machine.toggleFocus(focus), true);
          equal(live.focus, 'none');
        }
      }
      equal(machine.cross(), true);
      equal(live.phase, 'approach');
      equal(machine.cross(), false, 'same-frame double-click rejected');
      machine.update(50);
      equal(machine.cross(), false, 'double-click within 100ms rejected');
      equal(live.elapsedMs, 50, 'rejected cross does not reset timing');
      equal(machine.toggleFocus('near'), false, 'focus cannot change during travel');
      machine.update(swapTime - 50 - 0.01);
      equal(live.world, startWorld, 'world unchanged before threshold');
      equal(live.discovery, 'far', 'destination discovery not applied early');
      machine.update(0.01);
      equal(live.worldFlipped, true, 'flip at exact threshold');
      equal(live.world, startWorld === 'rain' ? 'lantern' : 'rain');
      equal(live.discovery, carried, 'only carried focus becomes discovery');
      equal(live.focus, 'none', 'focus consumed at crossing');
      machine.update(duration - swapTime - 0.01);
      equal(live.transitioning, true, 'still active just before completion');
      equal(machine.cross(), false, 'guard lasts through emerge');
      equal(machine.update(0.01), live, 'stable state view across updates');
      equal(live.elapsedMs, duration);
      equal(live.seq, 1);
      equal(live.phase, 'steady');
      equal(live.transitioning, false, 'complete at exact duration');
      machine.update(duration * 2);
      equal(live.world, startWorld === 'rain' ? 'lantern' : 'rain', 'idle updates never repeat swap');

      const returnFocus = carried === 'near' ? 'far' : carried === 'far' ? 'near' : 'none';
      machine.toggleFocus(returnFocus);
      equal(machine.cross(), true, 'guard releases for return journey');
      equal(live.worldFlipped, false, 'each journey resets flip threshold');
      machine.update(duration + 100); // A long frame must still cross exactly once.
      equal(live.world, startWorld, 'bidirectional return parity');
      equal(live.discovery, returnFocus, 'return carries current focus, not stale discovery');
      equal(live.elapsedMs, duration, 'overshoot clamps at completion');
      equal(live.transitioning, false);
      machine.reset();
      equal(live.world, startWorld);
      equal(live.discovery, 'far');
      equal(live.focus, 'none');
      equal(live.seq, 0);
      equal(live.phase, 'steady');
    }
  }
}

// Dry clicks cannot start a journey when the consumer gates cross by the zone.
const clicks = createDiveStateMachine();
function clickWater(x, y, expansion = 0) {
  const zone = classifyWaterZone(x, y, expansion);
  if (zone === 'cross') return clicks.cross();
  if (zone) return clicks.toggleFocus(zone);
  return false;
}
for (const [x, y] of [...dryPoints, [0.5, 0.9352]]) {
  equal(clickWater(x, y), false);
  equal(clicks.state.phase, 'steady');
}
equal(clickWater(0.5, 0.9352, 1), true, 'expanded water allows crossing');
clicks.reset();
equal(clickWater(0.5, 0.83), true);
equal(clicks.state.phase, 'approach');
clicks.reset();
equal(clicks.state.transitioning, false, 'reset unlocks an active journey');
equal(clicks.cross(), true);
clicks.update(4200);
equal(clicks.state.world, 'lantern');

const toggles = createDiveStateMachine();
toggles.toggleFocus('near');
toggles.toggleFocus('far');
equal(toggles.state.focus, 'far', 'switching focus replaces it');
toggles.toggleFocus('none');
equal(toggles.state.focus, 'none', 'explicit focus clear');
throws(() => toggles.toggleFocus('boat'), RangeError);
throws(() => createDiveStateMachine({ world: 'unknown' }), RangeError);
throws(() => createDiveStateMachine({ focus: 'boat' }), RangeError);
throws(() => createDiveStateMachine({ discovery: 'manta' }), RangeError);
for (const invalid of [-1, NaN, Infinity]) throws(() => toggles.update(invalid), RangeError);

// Portrait mobile (390x844) composition contract: a large puddle that still lies on the ground (>= 2.0:1),
// comfortable near/cross/far touch zones, dry-stone rejection right outside rim, and SDF parity.
const mobileAspect = 390 / 844;
for (const expansion of [0, 1]) {
  const radii = getPuddleRadii(expansion, mobileAspect);
  const pxW = 2 * radii.rx * 390;
  const pxH = 2 * radii.ry * 844;
  check(pxW / pxH >= 2.0, `390x844 puddle pixel aspect >= 2.0, not a dome (got ${(pxW / pxH).toFixed(2)})`);
  check(pxH >= 130, `390x844 puddle tall enough to read the other world (got ${pxH.toFixed(1)}px)`);
  check(pxW >= 290 && pxW <= 365, `390x844 puddle width comfortable (got ${pxW.toFixed(1)}px)`);
  equal(classifyWaterZone(0.50, 0.83, expansion, mobileAspect), 'cross', 'mobile center cross');
  equal(classifyWaterZone(0.28, 0.83, expansion, mobileAspect), 'near', 'mobile near zone');
  equal(classifyWaterZone(0.72, 0.83, expansion, mobileAspect), 'far', 'mobile far zone');
  equal(classifyWaterZone(0.04, 0.83, expansion, mobileAspect), '', 'mobile left dry stone');
  equal(classifyWaterZone(0.96, 0.83, expansion, mobileAspect), '', 'mobile right dry stone');
  equal(classifyWaterZone(0.50, 0.72, expansion, mobileAspect), '', 'mobile back dry stone');
  equal(classifyWaterZone(0.50, 0.985, expansion, mobileAspect), '', 'mobile front dry stone');
  if (expansion === 0) {
    equal(classifyWaterZone(0.50, 0.92, 0, mobileAspect), '', 'mobile steady front rim dry stone');
  }
  const poly = getSmoothPuddlePolygon(expansion, mobileAspect);
  for (let i = 0; i < 200; i++) {
    const x = 0.02 + random() * 0.96;
    const y = 0.70 + random() * 0.28;
    const inside = pointInPuddle(x, y, expansion, mobileAspect);
    const sdf = signedDistanceToPuddle(x, y, expansion, mobileAspect);
    check(inside ? sdf <= 0 : sdf >= 0, 'mobile SDF sign matches pointInPuddle');
    close(sdf, referenceSdf(poly, x, y), 1e-6, 'mobile SDF matches reference');
  }
}

console.log(`PASS: ${assertions.toLocaleString('en-US')} assertions; smooth geometry/turning angles, mobile 390x844 aspect compensation, 2,500+ SDF samples, zero-allocation packing, timeline, and bidirectional carry-over.`);
