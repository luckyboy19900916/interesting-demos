#!/usr/bin/env node
/**
 * X28 Mastercraft — Automated Verification Suite for shared/
 * Checks:
 *  1. Node ESM syntax check across all shared/ JS files
 *  2. AudioEngine math, seamless noise loops (<= -1 dBTP, zero-click wrap), bus graph topology,
 *     mute/visibility/ducking isolation, and anti-repeat Foley trigger invariants
 *  3. FeelEngine trauma^2 shake, ID-guarded overlapping hit-stop, exact area-preserving squash spring,
 *     60Hz vs 144Hz substep parity, input buffer, coyote timer, WCAG 2.3.1 <= 3 Hz flash guard,
 *     and whisper-quiet ARIA corner control pill DOM behavior
 *  4. Full instrumented MockAudioContext exercise of all 4 Wave 1 soundscapes (D01, D07, D14, D10):
 *     zero raw square/sawtooth waves, zero bus-bypass, zero click-prone expRamp(0),
 *     domain-specific physics hooks, and SHA-256 portfolio acoustic uniqueness audit.
 */

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import {
  BUS_NAMES,
  MASTER_CEILING_DB,
  createAudioEngine,
  createSeededRng,
  dbToGain,
  generateSeamlessNoiseSamples,
  midiToHz,
  semitonesToRatio,
  sliderToDb,
  sliderToGain,
} from './audio-engine.js';

import {
  createCameraShake,
  createCornerControls,
  createCoyoteTimer,
  createFeelEngine,
  createFlashGuard,
  createHitStopController,
  createInputBuffer,
  createSquashSpring,
} from './feel-engine.js';

import { createRainHarborSoundscape, SOUNDSCAPE_SPEC as D01_SPEC } from './soundscapes/d01-rain-harbor.js';
import { createPapercraftSoundscape, SOUNDSCAPE_SPEC as D07_SPEC } from './soundscapes/d07-papercraft.js';
import {
  computeForestFilterTarget,
  createWindForestSoundscape,
  SOUNDSCAPE_SPEC as D14_SPEC,
} from './soundscapes/d14-wind-forest.js';
import {
  createMossbridgeSoundscape,
  resolveCombatHysteresis,
  SOUNDSCAPE_SPEC as D10_SPEC,
} from './soundscapes/d10-mossbridge.js';
import { createFogHarbourSoundscape, SOUNDSCAPE_SPEC as D02_SPEC } from './soundscapes/d02-fog-harbour.js';
import {
  computeFlightWindParams,
  createCanyonFlightSoundscape,
  SOUNDSCAPE_SPEC as D03_SPEC,
} from './soundscapes/d03-canyon-flight.js';
import { createWindowSeatsSoundscape, SOUNDSCAPE_SPEC as D09_SPEC } from './soundscapes/d09-window-seats.js';
import {
  computeWeatherMix,
  createTideWeatherSoundscape,
  SOUNDSCAPE_SPEC as D08_D13_SPEC,
} from './soundscapes/d08-d13-tide-weather.js';
import { createOwlGlimpseSoundscape, SOUNDSCAPE_SPEC as D05_SPEC } from './soundscapes/d05-owl-glimpse.js';
import {
  createEditorialUiSoundscape,
  SOUNDSCAPE_SPEC as D04_D06_D15_SPEC,
} from './soundscapes/d04-d06-d15-editorial-ui.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const results = [];

function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
    console.log(`PASS  ${name}`);
  } catch (err) {
    results.push({ name, ok: false, err });
    console.error(`FAIL  ${name}\n  -> ${err.message}`);
  }
}

// ---------------------------------------------------------------------------
// Instrumented Mock Web AudioContext for deterministic Node verification
// ---------------------------------------------------------------------------
class MockAudioParam {
  constructor(initialValue = 0, name = 'param', audit = null) {
    this.value = initialValue;
    this.name = name;
    this.events = [];
    this._audit = audit;
  }
  setValueAtTime(v, t) {
    this.value = v;
    this.events.push({ op: 'set', v, t });
    return this;
  }
  linearRampToValueAtTime(v, t) {
    this.value = v;
    this.events.push({ op: 'linear', v, t });
    return this;
  }
  exponentialRampToValueAtTime(v, t) {
    if (v <= 0 && this._audit) {
      this._audit.illegalExpRamps.push({ name: this.name, v, t });
    }
    this.value = v;
    this.events.push({ op: 'exp', v, t });
    return this;
  }
  setTargetAtTime(v, t, tc) {
    this.value = v;
    this.events.push({ op: 'target', v, t, tc });
    return this;
  }
  cancelScheduledValues(t) {
    this.events.push({ op: 'cancel', t });
    return this;
  }
  cancelAndHoldAtTime(t) {
    this.events.push({ op: 'cancelHold', t });
    return this;
  }
}

class MockNode {
  constructor(kind, ctx) {
    this.kind = kind;
    this.ctx = ctx;
    this.outputs = [];
    ctx._audit.nodes.push(this);
  }
  connect(dest) {
    this.outputs.push(dest);
    this.ctx._audit.edges.push({ from: this, to: dest });
    return dest;
  }
  disconnect() {
    this.outputs.length = 0;
  }
}

class MockGainNode extends MockNode {
  constructor(ctx) {
    super('GainNode', ctx);
    this.gain = new MockAudioParam(1, 'gain', ctx._audit);
  }
}

class MockBiquadFilterNode extends MockNode {
  constructor(ctx) {
    super('BiquadFilterNode', ctx);
    this.type = 'lowpass';
    this.frequency = new MockAudioParam(350, 'frequency', ctx._audit);
    this.Q = new MockAudioParam(1, 'Q', ctx._audit);
    this.gain = new MockAudioParam(0, 'filterGain', ctx._audit);
  }
}

class MockStereoPannerNode extends MockNode {
  constructor(ctx) {
    super('StereoPannerNode', ctx);
    this.pan = new MockAudioParam(0, 'pan', ctx._audit);
  }
}

class MockDynamicsCompressorNode extends MockNode {
  constructor(ctx) {
    super('DynamicsCompressorNode', ctx);
    this.threshold = new MockAudioParam(-24, 'threshold', ctx._audit);
    this.knee = new MockAudioParam(30, 'knee', ctx._audit);
    this.ratio = new MockAudioParam(12, 'ratio', ctx._audit);
    this.attack = new MockAudioParam(0.003, 'attack', ctx._audit);
    this.release = new MockAudioParam(0.25, 'release', ctx._audit);
    this.reduction = 0;
  }
}

class MockOscillatorNode extends MockNode {
  constructor(ctx) {
    super('OscillatorNode', ctx);
    this._type = 'sine';
    this.frequency = new MockAudioParam(440, 'frequency', ctx._audit);
    this.detune = new MockAudioParam(0, 'detune', ctx._audit);
    this.started = false;
    this.stopped = false;
  }
  get type() {
    return this._type;
  }
  set type(v) {
    this._type = v;
    if (v === 'square' || v === 'sawtooth') {
      this.ctx._audit.harshOscTypes.push(v);
    }
  }
  start() {
    this.started = true;
  }
  stop() {
    this.stopped = true;
  }
}

class MockBufferSourceNode extends MockNode {
  constructor(ctx) {
    super('AudioBufferSourceNode', ctx);
    this.buffer = null;
    this.loop = false;
    this.started = false;
    this.stopped = false;
  }
  start() {
    this.started = true;
  }
  stop() {
    this.stopped = true;
  }
}

class MockAudioBuffer {
  constructor(numberOfChannels, length, sampleRate) {
    this.numberOfChannels = numberOfChannels;
    this.length = length;
    this.sampleRate = sampleRate;
    this._channels = Array.from({ length: numberOfChannels }, () => new Float32Array(length));
  }
  getChannelData(ch) {
    return this._channels[ch];
  }
}

class MockAudioContext {
  constructor() {
    this.sampleRate = 44100;
    this.currentTime = 1.0;
    this.state = 'running';
    this._audit = {
      nodes: [],
      edges: [],
      harshOscTypes: [],
      illegalExpRamps: [],
      suspendedCalls: 0,
      resumedCalls: 0,
    };
    this.destination = { kind: 'AudioDestinationNode' };
  }
  advance(sec) {
    this.currentTime += sec;
  }
  createGain() {
    return new MockGainNode(this);
  }
  createBiquadFilter() {
    return new MockBiquadFilterNode(this);
  }
  createStereoPanner() {
    return new MockStereoPannerNode(this);
  }
  createDynamicsCompressor() {
    return new MockDynamicsCompressorNode(this);
  }
  createOscillator() {
    return new MockOscillatorNode(this);
  }
  createBufferSource() {
    return new MockBufferSourceNode(this);
  }
  createBuffer(channels, length, sampleRate) {
    return new MockAudioBuffer(channels, length, sampleRate);
  }
  suspend() {
    this.state = 'suspended';
    this._audit.suspendedCalls++;
    return Promise.resolve();
  }
  resume() {
    this.state = 'running';
    this._audit.resumedCalls++;
    return Promise.resolve();
  }
  close() {
    this.state = 'closed';
    return Promise.resolve();
  }
}

// ---------------------------------------------------------------------------
// 1. Node Syntax Check across all shared JS modules
// ---------------------------------------------------------------------------
test('1. Node ESM syntax checks pass for all shared modules', () => {
  const files = [
    'audio-engine.js',
    'feel-engine.js',
    'soundscapes/d01-rain-harbor.js',
    'soundscapes/d07-papercraft.js',
    'soundscapes/d14-wind-forest.js',
    'soundscapes/d10-mossbridge.js',
    'soundscapes/d02-fog-harbour.js',
    'soundscapes/d03-canyon-flight.js',
    'soundscapes/d09-window-seats.js',
    'soundscapes/d08-d13-tide-weather.js',
    'soundscapes/d05-owl-glimpse.js',
    'soundscapes/d04-d06-d15-editorial-ui.js',
    'verify-shared.mjs',
  ];
  for (const rel of files) {
    execFileSync(process.execPath, ['--check', path.join(__dirname, rel)], { stdio: 'pipe' });
  }
});

// ---------------------------------------------------------------------------
// 2. Audio Engine Math, Seamless Loops & Bus Topology
// ---------------------------------------------------------------------------
test('2. Squared slider-to-dB mapping & acoustic math helpers', () => {
  assert.equal(sliderToGain(0), 0);
  assert.equal(sliderToGain(-0.5), 0);
  assert.equal(sliderToGain(0.5), 0.25);
  assert.equal(sliderToGain(1), 1);
  assert.equal(sliderToGain(2), 1);
  assert.equal(sliderToDb(0), -Infinity);
  assert.ok(Math.abs(sliderToDb(0.5) - -12.0412) < 0.01);
  assert.equal(sliderToDb(1), 0);
  assert.equal(dbToGain(-120), 0);
  assert.ok(Math.abs(dbToGain(-6) - 0.501187) < 0.001);
  assert.ok(Math.abs(midiToHz(69) - 440) < 1e-9);
  assert.ok(Math.abs(semitonesToRatio(12) - 2) < 1e-9);
});

test('3. Seamless stereo noise buffers obey <= -1 dBTP, zero DC, smooth loop seam', () => {
  const maxPeakAllowed = dbToGain(-1.0); // ~0.89125
  for (const type of ['white', 'pink', 'brown']) {
    const L = generateSeamlessNoiseSamples(22050, { type, seed: 4242 });
    const R = generateSeamlessNoiseSamples(22050, { type, seed: 4242 ^ 0x9e3779b9 });
    let sum = 0;
    let peak = 0;
    let diffs = 0;
    for (let i = 0; i < L.length; i++) {
      assert.ok(Number.isFinite(L[i]), `${type} sample ${i} finite`);
      sum += L[i];
      peak = Math.max(peak, Math.abs(L[i]));
      if (Math.abs(L[i] - R[i]) > 1e-4) diffs++;
    }
    const dc = Math.abs(sum / L.length);
    const seamJump = Math.abs(L[L.length - 1] - L[0]);
    assert.ok(dc < 1e-4, `${type} DC offset ${dc} < 1e-4`);
    assert.ok(peak <= maxPeakAllowed, `${type} peak ${peak} <= -1 dBTP (${maxPeakAllowed})`);
    assert.ok(seamJump < 0.025, `${type} loop seam discontinuity ${seamJump} < 0.025`);
    assert.ok(diffs > L.length * 0.9, `${type} L/R stereo channels decorrelated`);
  }
});

test('4. Named bus graph, soft limiter ceiling <= -1 dBTP, mute/ducking/visibility isolation', () => {
  const engine = createAudioEngine({
    AudioContextClass: MockAudioContext,
    autoUnlock: false,
    autoVisibilityFade: false,
  });
  const ctx = engine.ensureContext();
  assert.ok(ctx, 'AudioContext initialized');

  for (const name of BUS_NAMES) {
    assert.ok(engine.getBus(name), `Bus "${name}" exists`);
  }

  // Verify strict topology: music -> musicDuck -> master; ambience/sfx/ui -> master; master -> ... -> limiter -> trim -> destination
  const music = engine.getBus('music');
  const musicDuck = engine.getBus('musicDuck');
  const master = engine.getBus('master');
  const ambience = engine.getBus('ambience');
  const sfx = engine.getBus('sfx');
  const ui = engine.getBus('ui');

  assert.ok(music.outputs.includes(musicDuck), 'music routes into musicDuck');
  assert.ok(musicDuck.outputs.includes(master), 'musicDuck routes into master');
  assert.ok(ambience.outputs.includes(master), 'ambience routes into master');
  assert.ok(sfx.outputs.includes(master), 'sfx routes into master');
  assert.ok(ui.outputs.includes(master), 'ui routes into master');

  // Walk master chain to verify DynamicsCompressor + ceiling trim <= -1 dBTP before destination
  const muteNode = master.outputs[0];
  const visNode = muteNode.outputs[0];
  const limiterNode = visNode.outputs[0];
  const trimNode = limiterNode.outputs[0];
  assert.equal(limiterNode.kind, 'DynamicsCompressorNode', 'master chain contains DynamicsCompressor soft limiter');
  assert.ok(trimNode.gain.value <= dbToGain(-1.0), 'master ceiling trim <= -1 dBTP');
  assert.ok(Math.abs(trimNode.gain.value - dbToGain(MASTER_CEILING_DB)) < 1e-6);
  assert.ok(trimNode.outputs.includes(ctx.destination), 'master chain ends at destination');

  // Verify connectToBus forbids bypassing into master or destination
  assert.throws(() => engine.connectToBus(ctx.createGain(), 'master'), /named source bus/);
  assert.throws(() => engine.connectToBus(ctx.createGain(), 'musicDuck'), /named source bus/);

  // Verify duckMusic ONLY ducks musicDuck and NEVER alters user music slider
  const prevMusicSlider = engine.getBusVolume('music');
  const prevMusicGain = music.gain.value;
  engine.duckMusic({ depthDb: -7, attackSec: 0.02, holdSec: 0.08, releaseSec: 0.4 });
  assert.equal(engine.getBusVolume('music'), prevMusicSlider, 'music slider unchanged by duckMusic');
  assert.equal(music.gain.value, prevMusicGain, 'music gain untouched by duckMusic');
  assert.ok(musicDuck.gain.events.some((e) => e.op === 'linear' && e.v < 0.5), 'musicDuck attenuated smoothly');
  assert.ok(musicDuck.gain.events.some((e) => e.op === 'target' && e.v === 1.0), 'musicDuck recovers smoothly');

  // Verify mute toggle & subscriber notifications without altering master volume slider
  let muteEvents = 0;
  engine.onMuteChange(() => muteEvents++);
  assert.equal(engine.isMuted(), false);
  engine.setMuted(true);
  assert.equal(engine.isMuted(), true);
  assert.equal(muteNode.gain.value, 0, 'masterMuteGain ramped to 0 on mute');
  assert.equal(engine.getBusVolume('master'), 0.9, 'master slider preserved when muted');
  engine.toggleMuted();
  assert.equal(engine.isMuted(), false);
  assert.equal(muteEvents, 2);

  // Verify visibilitychange smooth fade
  engine.handleVisibilityChange(true);
  assert.equal(visNode.gain.value, 0, 'visibilityGain faded to 0 when tab hidden');
  engine.handleVisibilityChange(false);
  assert.equal(visNode.gain.value, 1, 'visibilityGain faded back to 1 when tab shown');

  engine.dispose();
});

test('5. Multi-variant Foley helper prevents consecutive repeats and enforces cooldown/polyphony', () => {
  const engine = createAudioEngine({ AudioContextClass: MockAudioContext, autoUnlock: false, autoVisibilityFade: false });
  const ctx = engine.ensureContext();
  const rng = createSeededRng(9911);
  const picked = [];

  const foley = engine.createFoleyTrigger({
    bus: 'sfx',
    cooldownMs: 40,
    maxPolyphony: 3,
    pitchSemitones: 0.8,
    gainDb: 1.8,
    filterJitter: 0.1,
    rng,
    variants: [0, 1, 2, 3].map(() => ({ variantIndex, pitchRatio, gainScale, filterScale }) => {
      picked.push({ variantIndex, pitchRatio, gainScale, filterScale });
      return 0.12;
    }),
  });

  // Cooldown guard check
  assert.ok(foley.trigger(), 'first trigger succeeds');
  assert.equal(foley.trigger(), null, 'immediate duplicate blocked by cooldown');

  // Polyphony cap check
  ctx.advance(0.05);
  assert.ok(foley.trigger(), '2nd concurrent voice succeeds');
  ctx.advance(0.05);
  assert.ok(foley.trigger(), '3rd concurrent voice succeeds');
  ctx.advance(0.01); // now 0.11s since 1st (dur 0.12s -> 3 still active), cooldown bypassed check
  assert.equal(foley.trigger({ ignoreCooldown: true }), null, '4th voice blocked by maxPolyphony=3');

  // Anti-repeat check over 120 invocations
  for (let i = 0; i < 120; i++) {
    ctx.advance(0.15);
    assert.ok(foley.trigger());
  }
  for (let i = 1; i < picked.length; i++) {
    assert.notEqual(picked[i].variantIndex, picked[i - 1].variantIndex, `no consecutive repeat at #${i}`);
    assert.ok(picked[i].pitchRatio >= semitonesToRatio(-0.81) && picked[i].pitchRatio <= semitonesToRatio(0.81));
    assert.ok(picked[i].gainScale >= dbToGain(-1.81) && picked[i].gainScale <= dbToGain(1.81));
    assert.ok(picked[i].filterScale >= 0.89 && picked[i].filterScale <= 1.11);
  }
  engine.dispose();
});

// ---------------------------------------------------------------------------
// 3. Feel Engine, Physics Parity & Accessibility Tests
// ---------------------------------------------------------------------------
test('6. Trauma-squared summed-sine shake decays in real time strictly to (0, 0, 0)', () => {
  const shake = createCameraShake({ decayPerSec: 2.0, maxOffsetX: 10, maxOffsetY: 10, maxRollRad: 0.02 });
  shake.addTrauma(0.6);
  shake.addTrauma(0.9);
  assert.equal(shake.getTrauma(), 1.0, 'trauma clamped to 1.0');

  const s1 = { ...shake.sampleShake(0.01) };
  assert.ok(s1.intensity > 0.9 && Math.abs(s1.x) <= 10 && Math.abs(s1.y) <= 10);

  // Reduced motion zeroes output immediately
  const sRm = shake.sampleShake(0.01, undefined, { reducedMotion: true });
  assert.equal(sRm.x, 0);
  assert.equal(sRm.y, 0);
  assert.equal(sRm.roll, 0);

  // Decay strictly to 0 within 1 / decayPerSec + epsilon
  for (let i = 0; i < 35; i++) shake.sampleShake(1 / 60);
  const rest = shake.sampleShake(1 / 60);
  assert.equal(shake.getTrauma(), 0);
  assert.equal(rest.x, 0);
  assert.equal(rest.y, 0);
  assert.equal(rest.roll, 0);
});

test('7. ID-guarded overlapping hit-stop ignores stale release & restores timeScale === 1.0', () => {
  const hs = createHitStopController({ maxHitStopMs: 150, stopScale: 0, useTimers: false });

  // Trigger #1 (60ms)
  const h1 = hs.triggerHitStop(60, 'hit-1');
  assert.equal(hs.getTimeScale(), 0);

  // Advance 30ms, trigger overlapping #2 (60ms)
  hs.step(0.03);
  const h2 = hs.triggerHitStop(60, 'hit-2');
  assert.equal(hs.getTimeScale(), 0);

  // Stale release from #1 MUST be rejected by ID guard!
  assert.equal(hs.release(h1.token), false, 'stale token #1 rejected');
  assert.equal(hs.release('hit-1'), false, 'stale id hit-1 rejected');
  assert.equal(hs.getTimeScale(), 0, 'timeScale remains frozen after stale release');

  // At t=65ms (35ms after #2, past #1 expiry), #2 is STILL active
  hs.step(0.035);
  assert.equal(hs.isActive(), true);
  assert.equal(hs.getTimeScale(), 0);

  // At t=95ms (65ms after #2), hit-stop cleanly finishes -> timeScale === 1.0
  hs.step(0.03);
  assert.equal(hs.isActive(), false);
  assert.equal(hs.getTimeScale(), 1.0);

  // Cap check: requesting 400ms caps strictly at 150ms
  const capped = hs.triggerHitStop(400, 'boss');
  assert.equal(capped.durationMs, 150);
  assert.equal(hs.release(capped.token), true);
  assert.equal(hs.getTimeScale(), 1.0);
});

test('8. Area-preserving squash spring preserves scaleX*scaleY===1, 60Hz/144Hz parity, strict (1,1) rest', () => {
  const spring60 = createSquashSpring();
  const spring144 = createSquashSpring();
  spring60.trigger(1.3);
  spring144.trigger(1.3);

  // Compare 0.25s trajectory at 60 Hz vs 144 Hz
  for (let i = 0; i < 15; i++) {
    const out = spring60.step(1 / 60);
    assert.ok(Math.abs(out.scaleX * out.scaleY - 1.0) < 1e-12, 'exact area preservation at 60Hz');
  }
  for (let i = 0; i < 36; i++) {
    const out = spring144.step(1 / 144);
    assert.ok(Math.abs(out.scaleX * out.scaleY - 1.0) < 1e-12, 'exact area preservation at 144Hz');
  }
  const s60 = spring60.getScale();
  const s144 = spring144.getScale();
  assert.ok(Math.abs(s60.scaleX - s144.scaleX) < 0.015, `60Hz (${s60.scaleX}) vs 144Hz (${s144.scaleX}) parity`);

  // Rapid re-triggers must not drift and must strictly settle to exact (1, 1)
  spring60.trigger(0.75);
  spring60.step(0.02);
  spring60.trigger(1.28);
  for (let i = 0; i < 180; i++) spring60.step(1 / 60);
  const rest = spring60.getScale();
  assert.equal(rest.settled, true);
  assert.equal(rest.scaleX, 1);
  assert.equal(rest.scaleY, 1);
});

test('9. Input buffer, coyote timer & WCAG 2.3.1 flash-rate guard (<= 3 Hz)', () => {
  const buf = createInputBuffer({ windowMs: 130 });
  buf.press('jump');
  buf.step(0.08);
  assert.equal(buf.has('jump'), true);
  assert.equal(buf.consume('jump'), true, 'consumes buffered press within 130ms');
  assert.equal(buf.consume('jump'), false, 'second consume returns false');

  buf.press('dive');
  buf.step(0.15);
  assert.equal(buf.consume('dive'), false, 'expired outside window');

  const coyote = createCoyoteTimer({ graceMs: 100 });
  coyote.update(true, 0.016);
  coyote.update(false, 0.06);
  assert.equal(coyote.canAct(), true);
  assert.equal(coyote.consume(), true);
  assert.equal(coyote.canAct(), false, 'consume prevents double action in coyote window');

  const flash = createFlashGuard({ maxPerSecond: 3 });
  assert.equal(flash.requestFlash(0.8, { nowMs: 100 }).allowed, true);
  assert.equal(flash.requestFlash(0.8, { nowMs: 250 }).allowed, true);
  assert.equal(flash.requestFlash(0.8, { nowMs: 400 }).allowed, true);
  const blocked = flash.requestFlash(0.8, { nowMs: 550 });
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.reason, 'wcag-rate-limit');
  // Once 100ms stamp ages out past 1101ms, new flash is allowed
  assert.equal(flash.requestFlash(0.8, { nowMs: 1105 }).allowed, true);
  // Reduced motion always blocks strong flashes
  const rmBlocked = flash.requestFlash(0.9, { nowMs: 2500, reducedMotion: true });
  assert.equal(rmBlocked.allowed, false);
  assert.equal(rmBlocked.reason, 'reduced-motion');
});

test('10. FeelEngine unified feedback() + createCornerControls ARIA/touch/sync DOM verification', () => {
  const audio = createAudioEngine({ AudioContextClass: MockAudioContext, autoUnlock: false, autoVisibilityFade: false });
  const feel = createFeelEngine({ initialReducedMotion: false });

  const fb = feel.feedback('large', { id: 'crit-1' });
  assert.ok(fb.trauma > 0.7 && fb.hitStop.active && fb.flash.allowed);
  const frame = feel.update(1 / 60);
  assert.equal(frame.simDt, 0, 'simDt paused during hit-stop while realDt still decays shake');

  // Minimal DOM mock to test createCornerControls cleanly in Node
  const createEl = (tag) => {
    const attrs = new Map();
    const listeners = new Map();
    const children = [];
    return {
      tagName: tag.toUpperCase(),
      id: '',
      type: '',
      className: '',
      title: '',
      innerHTML: '',
      textContent: '',
      style: {},
      children,
      parentNode: null,
      setAttribute(k, v) {
        attrs.set(k, String(v));
      },
      getAttribute(k) {
        return attrs.get(k) ?? null;
      },
      appendChild(child) {
        child.parentNode = this;
        children.push(child);
        return child;
      },
      removeChild(child) {
        const idx = children.indexOf(child);
        if (idx >= 0) children.splice(idx, 1);
        child.parentNode = null;
      },
      addEventListener(evt, fn) {
        if (!listeners.has(evt)) listeners.set(evt, new Set());
        listeners.get(evt).add(fn);
      },
      removeEventListener(evt, fn) {
        listeners.get(evt)?.delete(fn);
      },
      dispatch(evt, eventObj) {
        for (const fn of listeners.get(evt) || []) fn(eventObj);
      },
    };
  };

  const head = createEl('head');
  const body = createEl('body');
  const mockDoc = {
    head,
    body,
    createElement: createEl,
    getElementById: (id) => head.children.find((c) => c.id === id) || null,
  };

  let resetCalled = 0;
  const controls = createCornerControls({
    document: mockDoc,
    audioEngine: audio,
    feelEngine: feel,
    onReset: () => resetCalled++,
  });

  assert.ok(controls, 'corner controls mounted');
  assert.equal(controls.element.getAttribute('role'), 'toolbar');
  assert.equal(controls.element.children.length, 3, 'mute + reduced-motion + reset buttons');
  assert.ok(head.children[0].textContent.includes('min-width: 44px'), '>=44px touch target enforced in CSS');

  // Clicking mute toggles audioEngine & stops propagation to canvas
  let stopped = false;
  controls.buttons.mute.dispatch('click', { stopPropagation: () => (stopped = true) });
  assert.equal(stopped, true, 'click propagation stopped so canvas never misfires');
  assert.equal(audio.isMuted(), true);
  assert.equal(controls.buttons.mute.getAttribute('aria-pressed'), 'true');

  // Clicking reduced-motion toggles feelEngine
  controls.buttons.reducedMotion.dispatch('click', { stopPropagation() {} });
  assert.equal(feel.isReducedMotion(), true);
  assert.equal(controls.buttons.reducedMotion.getAttribute('aria-pressed'), 'true');

  // Clicking reset invokes callback
  controls.buttons.reset.dispatch('click', { stopPropagation() {} });
  assert.equal(resetCalled, 1);

  controls.destroy();
  assert.equal(body.children.length, 0, 'corner pill cleanly removed on destroy');
  feel.dispose();
  audio.dispose();
});

// ---------------------------------------------------------------------------
// 4. All 4 Bespoke Wave 1 Soundscapes: Bus Audit, Zero Harsh Waves, Hooks & SHA-256 Uniqueness
// ---------------------------------------------------------------------------
function assertCleanAudioAudit(ctx, engine, label) {
  assert.equal(ctx._audit.harshOscTypes.length, 0, `${label}: zero bare square/sawtooth oscillators`);
  assert.equal(ctx._audit.illegalExpRamps.length, 0, `${label}: zero illegal exponentialRamp(0) calls`);

  const destinationEdges = ctx._audit.edges.filter((e) => e.to === ctx.destination);
  assert.equal(
    destinationEdges.length,
    1,
    `${label}: ONLY masterCeilingTrim connects to ctx.destination (found ${destinationEdges.length})`,
  );

  const master = engine.getBus('master');
  const allowedMasterFeeders = new Set([
    engine.getBus('musicDuck'),
    engine.getBus('ambience'),
    engine.getBus('sfx'),
    engine.getBus('ui'),
  ]);
  for (const edge of ctx._audit.edges) {
    if (edge.to === master) {
      assert.ok(allowedMasterFeeders.has(edge.from), `${label}: no sound bypassed source buses into master`);
    }
  }
}

test('11. D01 Rain Harbor soundscape full hook & audio-graph audit', () => {
  const engine = createAudioEngine({ AudioContextClass: MockAudioContext, autoUnlock: false, autoVisibilityFade: false });
  const ctx = engine.ensureContext();
  const sc = createRainHarborSoundscape(engine);

  assert.equal(sc.startAmbience(), true);
  sc.setWorld('rain');
  assert.equal(sc.setHoverWater(true, -0.3), true);
  assert.ok(sc.triggerRipple(0.85, 0.2));
  assert.ok(sc.playDryShoreReject(-0.4));
  sc.setDiveProgress(0.05, 'submerge');
  ctx.advance(0.5);
  sc.setDiveProgress(0.5, 'invert');
  ctx.advance(0.5);
  sc.setWorld('lantern');
  sc.setDiveProgress(1.0, 'surface');
  assert.equal(sc.triggerDiscovery('boat'), true);
  sc.setCarryAmbiance('boat');
  ctx.advance(0.3);
  assert.equal(sc.triggerDiscovery('manta'), true);
  sc.setCarryAmbiance('manta');

  assertCleanAudioAudit(ctx, engine, 'D01');
  sc.dispose();
  engine.dispose();
});

test('12. D07 Papercraft soundscape continuous fold Foley silence-at-rest & hook audit', () => {
  const engine = createAudioEngine({ AudioContextClass: MockAudioContext, autoUnlock: false, autoVisibilityFade: false });
  const ctx = engine.ensureContext();
  const sc = createPapercraftSoundscape(engine);

  assert.equal(sc.startAmbience(), true);
  assert.equal(sc.updateFold(0.1, 0), 0, 'paper crease Foley strictly silent when velocity === 0');
  const movingGain = sc.updateFold(0.35, 0.65, 0.15);
  assert.ok(movingGain > 0.05, 'paper crease Foley audible while unfolding');
  assert.equal(sc.updateFold(0.35, 0), 0, 'paper crease Foley immediately silences when motion stops');

  assert.ok(sc.playStep(true, -0.2));
  ctx.advance(0.2);
  assert.ok(sc.playStep(false, 0.2));
  assert.equal(sc.playBloomChime(0.1), true);
  assert.equal(sc.playBloomChime(0.1), false, 'bloom chime cooldown guards against spam');
  assert.equal(sc.playCameraToggle(), true);
  assert.ok(sc.playOffPaperTap());

  assertCleanAudioAudit(ctx, engine, 'D07');
  sc.dispose();
  engine.dispose();
});

test('13. D14 Wind Forest stereo panner + species resonant bandpass tracking & hook audit', () => {
  const engine = createAudioEngine({ AudioContextClass: MockAudioContext, autoUnlock: false, autoVisibilityFade: false });
  const ctx = engine.ensureContext();
  const sc = createWindForestSoundscape(engine, { autoAmbientNotes: false });

  // Verify pure species acoustic differentiation: oak (low woody) < spruce (mid needle) < birch (high papery)
  const oakTarget = computeForestFilterTarget(-0.75, { oak: 1, birch: 0, spruce: 0 });
  const birchTarget = computeForestFilterTarget(0, { oak: 0, birch: 1, spruce: 0 });
  const spruceTarget = computeForestFilterTarget(0.75, { oak: 0, birch: 0, spruce: 1 });
  assert.ok(oakTarget.foliageHz < spruceTarget.foliageHz && spruceTarget.foliageHz < birchTarget.foliageHz);

  assert.equal(sc.startAmbience(), true);
  assert.equal(sc.triggerGustLaunch('west', 0.9), true);
  sc.updateGust({ intensity: 0.8, pan: -0.7, velocity: 1.2, speciesWeights: { oak: 0.9, birch: 0.1, spruce: 0 } });
  sc.updateGust({ intensity: 0.85, pan: 0.0, velocity: 1.4, speciesWeights: { oak: 0.1, birch: 0.85, spruce: 0.05 } });
  sc.updateGust({ intensity: 0.75, pan: 0.72, velocity: 1.1, speciesWeights: { oak: 0, birch: 0.15, spruce: 0.85 } });
  assert.ok(sc.triggerLeafFlurry(0.2, 5));
  assert.equal(sc.playForestNote({ kind: 'bird', pan: -0.4 }), true);
  assert.equal(sc.playForestNote({ kind: 'chime', pan: 0.5 }), true);
  sc.setPaused(true);
  sc.playResetBreeze();

  // Verify StereoPannerNode tracked left -> center -> right pan targets
  const panners = ctx._audit.nodes.filter((n) => n.kind === 'StereoPannerNode');
  assert.ok(panners.length >= 1, 'StereoPannerNode instantiated');
  const gustPanner = panners.find((p) => p.pan.events.some((e) => e.v < -0.5) && p.pan.events.some((e) => e.v > 0.5));
  assert.ok(gustPanner, 'continuous gust StereoPannerNode dynamically swept from west (-0.7) to east (+0.72)');

  assertCleanAudioAudit(ctx, engine, 'D14');
  sc.dispose();
  engine.dispose();
});

test('14. D10 Mossbridge adaptive hysteresis, 3-tower Foley, ballista ducking & outcomes', () => {
  // Pure hysteresis check: avoid jitter inside [0.14, 0.28]
  assert.equal(resolveCombatHysteresis(false, 0.22).engaged, false, 'does not prematurely engage at 0.22');
  assert.equal(resolveCombatHysteresis(false, 0.32).engaged, true, 'engages cleanly above 0.28');
  assert.equal(resolveCombatHysteresis(true, 0.20).engaged, true, 'stays engaged inside hysteresis band at 0.20');
  assert.equal(resolveCombatHysteresis(true, 0.10).engaged, false, 'releases cleanly below 0.14');

  const engine = createAudioEngine({ AudioContextClass: MockAudioContext, autoUnlock: false, autoVisibilityFade: false });
  const ctx = engine.ensureContext();
  const sc = createMossbridgeSoundscape(engine);

  assert.equal(sc.startAmbience(), true);
  assert.ok(sc.playPlaceTower('archer', -0.4));
  ctx.advance(0.1);
  assert.ok(sc.playPlaceTower('lantern', 0.0));
  ctx.advance(0.1);
  assert.ok(sc.playPlaceTower('ballista', 0.5));
  assert.equal(sc.playUndoTower(0.5), true);
  assert.equal(sc.playWaveHorn(1), true);
  sc.setCombatIntensity(0.75);

  for (const t of ['archer', 'lantern', 'ballista']) {
    ctx.advance(0.12);
    assert.ok(sc.playShot(t, 0.1), `${t} shot triggered`);
    ctx.advance(0.12);
    assert.ok(sc.playImpact(t, true, 0.2), `${t} impact triggered`);
  }

  // Confirm ballista impact cleanly ducked musicDuck bus
  const musicDuck = engine.getBus('musicDuck');
  assert.ok(
    musicDuck.gain.events.some((e) => e.op === 'linear' && e.v < 0.5),
    'ballista impact cleanly ducked musicDuck bus',
  );

  assert.equal(sc.playBreach(), true);
  assert.equal(sc.playOutcome(true), true);
  assert.equal(sc.getState().combatIntensity, 0, 'victory cleanly settles combat tension');
  ctx.advance(0.2);
  assert.equal(sc.playOutcome(false), true);

  assertCleanAudioAudit(ctx, engine, 'D10');
  sc.dispose();
  engine.dispose();
});

test('15. D02 Fog Harbour tide crossfade, hull glide, foghorn, anchor, washback & bell audit', () => {
  const engine = createAudioEngine({ AudioContextClass: MockAudioContext, autoUnlock: false, autoVisibilityFade: false });
  const ctx = engine.ensureContext();
  const sc = createFogHarbourSoundscape(engine);

  assert.equal(sc.startAmbience(), true);
  assert.equal(sc.setTideState('high'), 1);
  sc.setSailState({ speed: 0.75, pan: -0.2 });
  assert.equal(sc.playFoghorn({ distance: 0.7, pan: -0.4 }), true);
  assert.ok(sc.playAnchorDrop(-0.3));
  assert.ok(sc.playWashback(0.3));
  assert.equal(sc.playTideChange('low'), true);
  assert.equal(sc.getState().tideLevel, 0);
  sc.setSailState({ speed: 0, pan: 0 });
  assert.equal(sc.playLighthouseBell(0.4), true);

  assertCleanAudioAudit(ctx, engine, 'D02');
  sc.dispose();
  engine.dispose();
});

test('16. D03 Canyon Flight windrush mapping, ascending gates 1..4, miss airbrake & recovery', () => {
  const slow = computeFlightWindParams(0.25, 0);
  const fastBank = computeFlightWindParams(1.1, 0.8);
  assert.ok(fastBank.windCutoffHz > slow.windCutoffHz, 'higher airspeed + bank raises windrush cutoff');
  assert.ok(fastBank.pan > 0.35, 'banking right pans wing wind right');

  const engine = createAudioEngine({ AudioContextClass: MockAudioContext, autoUnlock: false, autoVisibilityFade: false });
  const ctx = engine.ensureContext();
  const sc = createCanyonFlightSoundscape(engine);

  assert.equal(sc.startAmbience(), true);
  sc.updateFlight({ airspeed: 0.8, bankAngle: -0.6 });
  sc.updateFlight({ airspeed: 1.0, bankAngle: 0.7 });
  for (let gate = 1; gate <= 4; gate++) {
    assert.equal(sc.playGatePass(gate, 4, 0), true);
    ctx.advance(0.2);
  }
  assert.equal(sc.playGateMiss({ offsetPan: -0.3 }), true);
  assert.equal(sc.playRecoveryWhoosh({ pan: 0 }), true);
  assert.equal(sc.playControlModeClick(), true);

  assertCleanAudioAudit(ctx, engine, 'D03');
  sc.dispose();
  engine.dispose();
});

test('17. D09 Window Seats tactile tiles, marimba satisfaction, conflict & resolve chord', () => {
  const engine = createAudioEngine({ AudioContextClass: MockAudioContext, autoUnlock: false, autoVisibilityFade: false });
  const ctx = engine.ensureContext();
  const sc = createWindowSeatsSoundscape(engine);

  assert.equal(sc.startAmbience(), true);
  assert.ok(sc.playTilePickup(-0.3));
  ctx.advance(0.1);
  assert.ok(sc.playTilePlace(0.1));
  ctx.advance(0.1);
  assert.equal(sc.playTileSwap(0.2), true);
  assert.equal(sc.playRuleSatisfied(1, -0.2), true);
  assert.equal(sc.playRuleSatisfied(2, 0), true);
  assert.equal(sc.playRuleSatisfied(3, 0.2), true);
  assert.ok(sc.playRuleConflict(0));
  assert.equal(sc.playUndo(0), true);
  assert.equal(sc.playClear(), true);
  assert.equal(sc.playPuzzleSolved(), true);

  assertCleanAudioAudit(ctx, engine, 'D09');
  sc.dispose();
  engine.dispose();
});

test('18. D08/D13 Tide Weather phase curve (dawn -> drizzle -> twilight beacon) & still pause', () => {
  const dawn = computeWeatherMix(0, false);
  const rain = computeWeatherMix(50, false);
  const dusk = computeWeatherMix(100, false);
  const stillRain = computeWeatherMix(50, true);

  assert.ok(rain.drizzleGain > dawn.drizzleGain && rain.drizzleGain > dusk.drizzleGain, 'drizzle peaks at phase 50');
  assert.ok(dusk.beaconGain > rain.beaconGain && dusk.beaconGain > dawn.beaconGain, 'beacon hum peaks at dusk 100');
  assert.equal(stillRain.drizzleGain, 0, 'still mode cleanly silences active drizzle');

  const engine = createAudioEngine({ AudioContextClass: MockAudioContext, autoUnlock: false, autoVisibilityFade: false });
  const ctx = engine.ensureContext();
  const sc = createTideWeatherSoundscape(engine);

  assert.equal(sc.startAmbience(), true);
  sc.setWeatherPhase(0);
  sc.setWeatherPhase(50);
  sc.setWeatherPhase(100);
  sc.setStill(true);
  assert.equal(sc.playScrubTick(50), true);

  assertCleanAudioAudit(ctx, engine, 'D08/D13');
  sc.dispose();
  engine.dispose();
});

test('19. D05 Owl Glimpse gaze feather rustle, blink whisper & warm lantern click audit', () => {
  const engine = createAudioEngine({ AudioContextClass: MockAudioContext, autoUnlock: false, autoVisibilityFade: false });
  const ctx = engine.ensureContext();
  const sc = createOwlGlimpseSoundscape(engine);

  assert.equal(sc.startAmbience(), true);
  for (const dir of ['left', 'right', 'up', 'down', 'center']) {
    ctx.advance(0.12);
    assert.ok(sc.playGazeShift(dir), `gaze shift ${dir}`);
  }
  assert.ok(sc.playBlink());
  assert.equal(sc.playLanternToggle(true, -0.4), true);
  assert.equal(sc.playLanternToggle(false, 0.4), true);
  assert.equal(sc.playModeSwitch(), true);

  assertCleanAudioAudit(ctx, engine, 'D05');
  sc.dispose();
  engine.dispose();
});

test('20. D04/D06/D15 Editorial UI whisper-quiet stationery micro-Foley & mute/disable audit', () => {
  const engine = createAudioEngine({ AudioContextClass: MockAudioContext, autoUnlock: false, autoVisibilityFade: false });
  const ctx = engine.ensureContext();
  const sc = createEditorialUiSoundscape(engine);

  assert.ok(sc.playAccordionFold(true));
  ctx.advance(0.1);
  assert.ok(sc.playAccordionFold(false));
  assert.ok(sc.playSpringTick());
  assert.ok(sc.playPaperToggle(true));
  assert.equal(sc.playItemRemove(), true);
  assert.equal(sc.playItemUndo(), true);
  ctx.advance(0.1);
  assert.ok(sc.playFocusTick());

  // Respects setEnabled(false) & engine mute cleanly
  sc.setEnabled(false);
  assert.equal(sc.playItemRemove(), false);
  sc.setEnabled(true);
  engine.setMuted(true);
  assert.equal(sc.playItemUndo(), false);

  assertCleanAudioAudit(ctx, engine, 'D04/D06/D15');
  sc.dispose();
  engine.dispose();
});

test('21. Portfolio SHA-256 acoustic uniqueness audit across ALL 10 Wave 1 + Wave 2 soundscapes', () => {
  const specs = [
    D01_SPEC,
    D07_SPEC,
    D14_SPEC,
    D10_SPEC,
    D02_SPEC,
    D03_SPEC,
    D09_SPEC,
    D08_D13_SPEC,
    D05_SPEC,
    D04_D06_D15_SPEC,
  ];
  const hashes = new Map();

  for (const spec of specs) {
    const sampleSig = generateSeamlessNoiseSamples(4096, { type: 'pink', seed: spec.noiseSeed });
    const h = createHash('sha256');
    h.update(JSON.stringify(spec));
    h.update(Buffer.from(sampleSig.buffer, sampleSig.byteOffset, sampleSig.byteLength));
    const digest = h.digest('hex');
    assert.ok(!hashes.has(digest), `Duplicate acoustic SHA-256 detected for ${spec.id}`);
    hashes.set(digest, spec.id);
    console.log(`      SHA-256  ${spec.id.padEnd(25)} ${digest.slice(0, 16)}...  (${spec.key})`);
  }
  assert.equal(hashes.size, 10, 'all 10 Wave 1 + Wave 2 soundscapes have distinct acoustic SHA-256 digests');
});

// Summary
const failed = results.filter((r) => !r.ok);
console.log(`\nSummary: ${results.length - failed.length}/${results.length} passed.`);
if (failed.length > 0) {
  process.exit(1);
}
