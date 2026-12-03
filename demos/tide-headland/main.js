import { createAudioEngine } from '../../shared/audio-engine.js';
import { createFeelEngine, createCornerControls } from '../../shared/feel-engine.js';
import { createTideWeatherSoundscape } from '../../shared/soundscapes/d08-d13-tide-weather.js';
import { clamp, parseQueryParams, computeWeatherState, computeResponsiveCrop, stepClock, COASTLINE } from './d08-logic.mjs';

const root = document.querySelector('#stage-root');
let canvas = document.querySelector('#shore');
const slider = document.querySelector('#passage');
const playButton = document.querySelector('#play');
const stillButton = document.querySelector('#still');
const initial = parseQueryParams(location.search);
const audioEngine = createAudioEngine({ initialMuted: true });
const feelEngine = createFeelEngine(initial.reducedMotion === null ? {} : { initialReducedMotion: initial.reducedMotion });
const soundscape = createTideWeatherSoundscape(audioEngine);
let state = { phase: initial.phase, t: 0, still: initial.still, paused: false, reducedMotion: feelEngine.isReducedMotion() };
let renderer = null;
let plates = [];
let frame = 0;
let previousTime = null;
let lastTick = -Infinity;
let contextLost = false;

const vertexSource = `#version 300 es
precision highp float;
out vec2 vUV;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUV = vec2(p.x, 1.0 - p.y);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
// The CPU helper and shader share these exact piecewise coastline landmarks.
const coastSource = COASTLINE.slice(1).map(([v, u], i) => {
  const [pv, pu] = COASTLINE[i];
  return `if (v <= ${v.toFixed(6)}) return mix(${pu.toFixed(6)}, ${u.toFixed(6)}, clamp((v - ${pv.toFixed(6)}) / ${(v - pv).toFixed(6)}, 0.0, 1.0));`;
}).join('\n');
const fragmentSource = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 fragColor;
uniform sampler2D uMist;
uniform sampler2D uRain;
uniform sampler2D uDusk;
uniform vec4 uCrop;
uniform vec3 uWeights;
uniform vec3 uWeather; // rain, wetness, beacon
uniform float uTime;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float coast(float v) { ${coastSource} return 0.37; }
float lighthouse(vec2 p) {
  return smoothstep(0.195, 0.220, p.x) * (1.0 - smoothstep(0.315, 0.332, p.x))
    * smoothstep(0.115, 0.135, p.y) * (1.0 - smoothstep(0.468, 0.482, p.y));
}
float waterMask(vec2 p) {
  float boat = length((p - vec2(0.811, 0.479)) / vec2(0.021, 0.030));
  return smoothstep(0.482, 0.507, p.y)
    * smoothstep(coast(p.y) + 0.008, coast(p.y) + 0.033, p.x)
    * smoothstep(1.0, 1.5, boat);
}
float drizzle(vec2 uv, float layer) {
  float scale = 1.0 + layer * 0.47;
  vec2 p = vec2(uv.x + uv.y * 0.13, uv.y) * vec2(162.0, 38.0) / scale;
  p.y -= uTime * (2.0 + layer * 0.65);
  vec2 id = floor(p);
  vec2 f = fract(p);
  float seed = hash(id + layer * 39.0);
  float x = 0.2 + seed * 0.6;
  float thin = 1.0 - smoothstep(0.012, 0.052, abs(f.x - x));
  float lengthFade = smoothstep(0.08, 0.24, f.y) * (1.0 - smoothstep(0.42, 0.85, f.y));
  return thin * lengthFade * smoothstep(0.73, 0.96, seed) / scale;
}
void main() {
  vec2 uv = vUV * uCrop.xy + uCrop.zw;
  float sea = waterMask(uv);
  // Deterministic still frames (uTime=0) preserve quiet rain & beacon glow frozen cleanly;
  // water swell displacement ramps gently once playback advances.
  float motionLive = 1.0 - exp(-uTime * 1.4);
  float depth = smoothstep(0.482, 1.0, uv.y);
  float swell = sin(uv.y * 108.0 + uv.x * 9.0 - uTime * 0.65);
  swell += 0.38 * sin(uv.y * 239.0 - uv.x * 18.0 + uTime * 0.92);
  swell += 0.16 * sin(uv.y * 421.0 + uv.x * 35.0 - uTime * 1.25);
  vec2 displacement = vec2(swell * 0.0011, sin(uv.x * 83.0 + uv.y * 140.0 + uTime * 0.55) * 0.00045);
  vec2 sampleUV = clamp(uv + displacement * sea * depth * motionLive, vec2(0.0), vec2(1.0));
  vec3 weights = uWeights;
  // Pigment-front variation changes the partition, never the sum or landmarks.
  vec2 brushCell = floor(uv * vec2(490.0, 720.0) + vec2(sin(uv.y * 194.0) * 2.0, 0.0));
  float grain = hash(brushCell) - 0.5;
  float transferA = grain * 0.14 * weights.x * weights.y;
  float transferB = grain * 0.14 * weights.y * weights.z;
  weights += vec3(transferA, -transferA + transferB, -transferB);
  vec3 paint = texture(uMist, sampleUV).rgb * weights.x
    + texture(uRain, sampleUV).rgb * weights.y + texture(uDusk, sampleUV).rgb * weights.z;
  float brush = sin(uv.y * 610.0 + sin(uv.x * 44.0) * 3.0 + uTime * 0.45);
  float glint = pow(max(0.0, swell * 0.6), 4.0) * (0.5 + 0.5 * brush);
  paint += vec3(0.64, 0.77, 0.73) * glint * sea * motionLive * 0.024;
  float horizon = exp(-pow((uv.y - 0.513) / 0.023, 2.0));
  paint += vec3(0.72, 0.78, 0.70) * horizon * sea * (0.006 + 0.004 * motionLive * sin(uv.x * 83.0 - uTime * 0.25));
  // Stationary basalt sheen: luminance changes only; sampling stays rock-solid.
  float rock = (1.0 - smoothstep(coast(uv.y) - 0.025, coast(uv.y), uv.x)) * smoothstep(0.50, 0.64, uv.y);
  float darkStone = 1.0 - smoothstep(0.15, 0.40, dot(paint, vec3(0.2126, 0.7152, 0.0722)));
  paint += vec3(0.45, 0.57, 0.57) * rock * darkStone * uWeather.y
    * pow(max(0.0, sin(uv.x * 190.0 + uv.y * 276.0)), 16.0) * 0.022;
  float rain = drizzle(uv, 0.0) + drizzle(uv + vec2(0.11, 0.37), 1.0) + drizzle(uv + vec2(0.47, 0.19), 2.0);
  rain *= (1.0 - lighthouse(uv)) * uWeather.x;
  paint += vec3(0.74, 0.82, 0.80) * rain * 0.165;
  // Sparse cove rings, flattened by perspective, with continuous birth/death.
  vec2 ringGrid = uv * vec2(60.0, 110.0);
  vec2 ringCell = floor(ringGrid);
  float ringSeed = hash(ringCell);
  float age = fract(uTime * 0.28 + ringSeed);
  float radius = length((fract(ringGrid) - 0.5) * vec2(1.0, 1.7));
  float ring = (1.0 - smoothstep(0.018, 0.055, abs(radius - age * 0.44)))
    * sin(age * 3.14159265) * smoothstep(0.93, 1.0, ringSeed);
  paint += vec3(0.64, 0.76, 0.74) * ring * sea * depth * uWeather.x * 0.075;
  vec2 lamp = (uv - vec2(0.283594, 0.216667)) * vec2(1.7777778, 1.0);
  float distanceToLamp = length(lamp);
  float roofShield = smoothstep(-0.048, 0.012, lamp.y);
  float halo = (exp(-distanceToLamp * 24.0) * 0.085 + exp(-distanceToLamp * 115.0) * 0.135) * (0.45 + 0.55 * roofShield);
  float beamAngle = 0.055 + sin(uTime * 0.18) * 0.075;
  float shaft = exp(-pow((lamp.y - lamp.x * beamAngle) / (0.014 + abs(lamp.x) * 0.14), 2.0))
    * exp(-distanceToLamp * 3.8) * smoothstep(0.008, 0.038, lamp.x) * 0.025;
  vec3 amber = vec3(1.0, 0.66, 0.28);
  paint += amber * (halo + shaft) * uWeather.z * (0.95 + 0.05 * sin(uTime * 0.7));
  float pathCenter = 0.283594 + (uv.y - 0.472222) * 0.10;
  float lightPath = exp(-pow((uv.x - pathCenter) / (0.028 + depth * 0.15), 2.0));
  paint += amber * lightPath * sea * uWeather.z * (0.022 + glint * 0.10) * depth;
  fragColor = vec4(paint, 1.0);
}`;

function createWebGLRenderer(gl) {
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const message = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(message);
    }
    return shader;
  };
  const program = gl.createProgram();
  const vertex = compile(gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const names = ['uMist', 'uRain', 'uDusk', 'uCrop', 'uWeights', 'uWeather', 'uTime'];
  const uniforms = Object.fromEntries(names.map(name => [name, gl.getUniformLocation(program, name)]));
  plates.forEach((plate, i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, plate);
    gl.uniform1i(uniforms[names[i]], i);
  });
  gl.disable(gl.DITHER);
  return {
    type: 'webgl2',
    draw(weather, crop) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform4f(uniforms.uCrop, crop.uvScaleX, crop.uvScaleY, crop.uvOffsetX, crop.uvOffsetY);
      gl.uniform3f(uniforms.uWeights, weather.mistWeight, weather.rainWeight, weather.duskWeight);
      gl.uniform3f(uniforms.uWeather, weather.rainIntensity, weather.wetness, weather.beaconIntensity);
      gl.uniform1f(uniforms.uTime, state.t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

function createFallbackRenderer() {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Canvas 2D unavailable');
  return {
    type: 'canvas2d',
    draw(weather, crop) {
      const source = [crop.uvOffsetX * 1280, crop.uvOffsetY * 720, crop.uvScaleX * 1280, crop.uvScaleY * 720];
      ctx.globalAlpha = 1;
      ctx.drawImage(plates[0], ...source, 0, 0, canvas.width, canvas.height);
      const remaining = weather.mistWeight + weather.rainWeight;
      ctx.globalAlpha = remaining > 0 ? weather.rainWeight / remaining : 0;
      ctx.drawImage(plates[1], ...source, 0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = weather.duskWeight;
      ctx.drawImage(plates[2], ...source, 0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 1;
    },
  };
}

function isPlaying() { return !state.still && !state.paused && !state.reducedMotion; }
function paint() {
  if (!renderer || contextLost) return;
  const rect = canvas.getBoundingClientRect();
  // Cap fragment work to ~1.8M pixels while retaining crisp mobile detail.
  const dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1800000 / (rect.width * rect.height)));
  const width = Math.max(1, Math.round(rect.width * dpr));
  const height = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
  renderer.draw(computeWeatherState(state.phase / 100), computeResponsiveCrop(rect.width, rect.height));
  root.dataset.ready = 'true';
  document.querySelector('#load-status').hidden = true;
}
function animate(now) {
  frame = 0;
  if (document.hidden || contextLost) { previousTime = null; return; }
  state = stepClock(state, previousTime === null ? 0 : (now - previousTime) / 1000);
  previousTime = now;
  paint();
  if (isPlaying()) frame = requestAnimationFrame(animate);
}
function requestPaint() {
  if (!frame && !document.hidden) frame = requestAnimationFrame(animate);
}
function sync() {
  const weather = computeWeatherState(state.phase / 100);
  root.dataset.phase = String(state.phase);
  root.dataset.still = String(state.still);
  root.dataset.playing = String(isPlaying());
  root.dataset.reducedMotion = String(state.reducedMotion);
  document.querySelector('#stage').textContent = weather.stageLabel;
  document.querySelector('#material').textContent = weather.materialLabel;
  slider.value = String(state.phase);
  slider.style.setProperty('--progress', `${state.phase}%`);
  slider.setAttribute('aria-valuetext', `${weather.stageLabel}，${Math.round(state.phase)}`);
  document.querySelectorAll('.chapter-markers button').forEach(button => button.setAttribute('aria-pressed', String(state.phase === Number(button.dataset.phase))));
  playButton.setAttribute('aria-label', isPlaying() ? '暂停风雨' : state.reducedMotion ? '已减少动态；请在右上角开启动态' : '播放风雨');
  playButton.setAttribute('aria-pressed', String(!isPlaying()));
  playButton.setAttribute('aria-disabled', String(state.reducedMotion));
  playButton.querySelector('path').setAttribute('d', isPlaying() ? 'M7 5v10M13 5v10' : 'M7 4l8 6-8 6Z');
  stillButton.setAttribute('aria-pressed', String(state.still));
  const quiet = state.still || state.paused || state.reducedMotion;
  // Always send normalized phase: the shared API accepts both scales, so 1
  // must mean dusk rather than the slider's first one-percent step.
  soundscape.setWeatherPhase(state.phase / 100, { still: quiet, reducedMotion: state.reducedMotion });
  soundscape.setStill(quiet);
  paint();
  requestPaint();
}
function setPhase(value, tick = false) {
  state.phase = clamp(value, 0, 100);
  if (tick && performance.now() - lastTick > 140) {
    soundscape.playScrubTick(state.phase / 100);
    lastTick = performance.now();
  }
  sync();
}
function setStill(value) {
  state.still = Boolean(value);
  if (state.still) {
    state.t = 0;
  } else {
    state.paused = false;
  }
  previousTime = null;
  sync();
}
function togglePlay() {
  if (state.reducedMotion) return;
  if (state.still || state.paused) { state.still = false; state.paused = false; }
  else state.paused = true;
  previousTime = null;
  sync();
}
function reset() {
  state = { ...state, phase: initial.phase, t: 0, still: initial.still, paused: false };
  previousTime = null;
  feelEngine.reset();
  sync();
}

createCornerControls({ audioEngine, feelEngine, onReset: reset, position: 'top-right', theme: 'dark', showSound: true, showReducedMotion: true,
  toolbarLabel: '声音与动态', labels: { mute: '关闭海声', unmute: '聆听海声', motionFull: '开启动画', motionReduced: '减少动态', reset: '回到初始时段' } });
feelEngine.onReducedMotionChange(reducedMotion => {
  state.reducedMotion = reducedMotion;
  previousTime = null;
  sync();
});
soundscape.startAmbience();
slider.addEventListener('input', () => setPhase(slider.value, true));
playButton.addEventListener('click', togglePlay);
stillButton.addEventListener('click', () => setStill(!state.still));
document.querySelectorAll('.chapter-markers button').forEach(button => button.addEventListener('click', () => setPhase(button.dataset.phase, true)));

function bindCanvas() {
  let drag = null;
  const onMove = event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.axis && Math.hypot(dx, dy) > 7) {
      drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (drag.axis === 'x') {
        try { canvas.setPointerCapture(event.pointerId); } catch {}
      }
    }
    if (drag.axis !== 'x') return;
    setPhase(drag.phase + dx / Math.max(1, canvas.clientWidth) * 100, true);
  };
  const release = event => {
    if (!drag || (event && drag.id !== event.pointerId)) return;
    try { canvas.releasePointerCapture(drag.id); } catch {}
    drag = null;
  };
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, phase: state.phase, axis: null };
  });
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
}
bindCanvas();
window.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.target.isContentEditable) return;
  const formControl = event.target.closest('input, textarea, select, [role="textbox"]');
  if (formControl && formControl !== slider) return;
  // The timeline keeps native range navigation, but scene shortcuts still work
  // after scrubbing with the keyboard.
  if (formControl === slider && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) return;
  // Focused buttons retain native Space activation.
  if (event.code === 'Space' && event.target.closest('button')) return;
  const key = event.key.toLowerCase();
  if (key === 'arrowleft' || key === 'arrowright') setPhase(state.phase + (key === 'arrowleft' ? -1 : 1) * (event.shiftKey ? 10 : 2), true);
  else if (['1', '2', '3'].includes(key)) setPhase((Number(key) - 1) * 50, true);
  else if (event.code === 'Space') { if (!event.repeat) togglePlay(); }
  else if (key === 'f') setStill(!state.still);
  else if (key === 'r') reset();
  else return;
  event.preventDefault();
});
window.addEventListener('resize', requestPaint);
document.addEventListener('visibilitychange', () => {
  previousTime = null;
  if (document.hidden) { cancelAnimationFrame(frame); frame = 0; }
  else requestPaint();
});
Object.defineProperty(window, '__D08__', {
  value: Object.freeze({ getState: () => Object.freeze({ ...state, playing: isPlaying(), renderer: renderer?.type ?? null, ready: root.dataset.ready === 'true' }),
    setPhase: p => setPhase(p), setStill, togglePlay, reset }), writable: false, configurable: false,
});

function mountRenderer() {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true });
  if (gl) {
    try { renderer = createWebGLRenderer(gl); }
    catch (error) {
      console.error('Coastal shader failed; using painted Canvas 2D fallback.', error);
      const replacement = canvas.cloneNode();
      canvas.replaceWith(replacement);
      canvas = replacement;
      bindCanvas();
      renderer = createFallbackRenderer();
    }
  } else renderer = createFallbackRenderer();
  root.dataset.renderer = renderer.type;
  if (renderer.type === 'webgl2') {
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      contextLost = true;
      previousTime = null;
      root.dataset.ready = 'false';
    });
    canvas.addEventListener('webglcontextrestored', () => {
      contextLost = false;
      renderer = createWebGLRenderer(gl);
      sync();
    });
  }
  sync();
}
sync();
Promise.all(['mist', 'rain', 'dusk'].map(name => new Promise((resolve, reject) => {
  const plate = new Image();
  plate.onload = () => plate.naturalWidth === 1280 && plate.naturalHeight === 720 ? resolve(plate) : reject(new Error(`Unexpected ${name} plate dimensions`));
  plate.onerror = () => reject(new Error(`Unable to load cape-${name}.png`));
  plate.src = `./assets/cape-${name}.png`;
}))).then(images => { plates = images; mountRenderer(); }).catch(error => {
  console.error(error);
  document.querySelector('#load-status').textContent = '海色暂未抵达 · 请刷新重试';
});
