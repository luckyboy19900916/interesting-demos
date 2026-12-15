import {
  NATIVE_W, NATIVE_H, GUST_ONSET, WAVE_SPEED, CREST_WIDTH, TAIL_WIDTH,
  DEFAULT_TREE_ANCHORS, SPECIES_PROFILES, sampleMultiGust,
  sampleDeterministicLeaves, sampleGustEnvelope,
} from './wind-physics.js';

const W = NATIVE_W, H = NATIVE_H;
const LAYERS = [
  ['clearing-ground', null], ['distant-canopy', 'distant'],
  ['center-birch', 'birch'], ['west-oak', 'oak'],
  ['east-spruce', 'spruce'], ['foreground-shrubs', 'shrubs'],
];
const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
// The envelope below is the equation in wind-physics.js, including its rebound.
// No displacement or lighting term survives a zero envelope.
const FRAGMENT = `#version 300 es
precision highp float;
uniform highp sampler2D uImage;
uniform float uTime, uDisplayGain;
uniform int uMode;
uniform vec4 uGusts[4]; // direction sign, start time, strength, active
uniform vec3 uAnchor;
uniform vec4 uProfile;
out vec4 color;
float envelope(float t, float x, float sign, float strength) {
  float dist = sign > 0.0 ? x : ${W}.0 - x;
  float age = t - ${GUST_ONSET} - dist / ${WAVE_SPEED}.0;
  if (age <= 0.0 || age >= ${CREST_WIDTH + TAIL_WIDTH}) return 0.0;
  if (age <= ${CREST_WIDTH})
    return strength * pow(max(0.0, sin(3.141592653589793 * age / ${CREST_WIDTH})), 1.4);
  return -0.28 * strength * pow(max(0.0, sin(3.141592653589793 * (age - ${CREST_WIDTH}) / ${TAIL_WIDTH})), 1.65);
}
vec2 windAt(float x) {
  vec2 w = vec2(0.0);
  for (int i = 0; i < 4; i++) {
    vec4 g = uGusts[i];
    if (g.w == 0.0) continue;
    float v = envelope(uTime - g.y, x, g.x, g.z) * g.w;
    w += vec2(v * g.x, abs(v));
  }
  return w;
}
void main() {
  vec2 p = floor(vec2(gl_FragCoord.x, 270.0 - gl_FragCoord.y));
  if (p.x < 0.0 || p.x >= ${W}.0 || p.y < 0.0 || p.y >= ${H}.0) discard;
  vec2 w = windAt(p.x);
  vec2 shift = vec2(0.0);
  if (uMode == 2 && p.y < uAnchor.y) {
    // Slight crown coherence retains the per-pixel traveling wave.
    float wind = w.x * .92 + windAt(uAnchor.x).x * .08;
    if (abs(wind) >= .0001) {
      float h = max(1.0, uAnchor.y - uAnchor.z);
      float height = clamp((uAnchor.y - p.y) / (2.0 * h), 0.0, 1.0);
      float foliage = clamp((uAnchor.z - p.y) / (.5 * h), 0.0, 1.0);
      float phase = 6.283185307179586 * uProfile.z * uTime + floor(p.y / 4.0) * .73;
      float flutter = wind * uProfile.y * foliage;
      float bend = uDisplayGain * wind * uProfile.x * height * height / uProfile.w;
      shift = floor(vec2(bend + flutter * sin(phase),
        abs(wind) * uProfile.x * height * height * .12 + flutter * cos(phase * .71) * .35) + .5);
    }
  }
  vec2 source = p - shift;
  if (source.x < 0.0 || source.x >= ${W}.0 || source.y < 0.0 || source.y >= ${H}.0) discard;
  color = texture(uImage, (floor(source) + .5) / vec2(${W}.0, ${H}.0));
  if (color.a < .5) discard;
  bool grass = uMode == 1 && color.g > color.r && color.g > color.b * 1.2;
  if (grass && w.y > .04 && mod(floor(p.y / 2.0), 2.0) == 0.0) {
    source.x = clamp(source.x - sign(w.x), 0.0, 479.0);
    color = texelFetch(uImage, ivec2(source), 0);
  }
  vec3 rgb = floor(color.rgb * 255.0 + .5);
  // Directional dapple bands scroll strictly with active gust direction (zero at rest).
  float band = mod(floor((p.x + p.y * 2.0) / 7.0) - sign(w.x) * floor(uTime * 7.0), 9.0);
  if (w.y > .12 && (uMode == 1 || p.y < uAnchor.y) && band < (uMode == 1 ? 2.0 : 3.0)
      && rgb.g > 65.0 && rgb.r > 50.0 && rgb.g * 5.0 > rgb.b * 6.0) {
    float level = w.y > .65 ? 4.0 : 2.0;
    rgb = floor((rgb * (16.0 - level) + vec3(224.0, 227.0, 126.0) * level) / 16.0 + .5);
  }
  if (grass && w.y > 0.0 && mod(p.x + p.y * 2.0, 4.0) == 0.0)
    rgb = floor(mix(rgb, vec3(178.0, 201.0, 94.0), min(1.0, w.y) * .65) + .5);
  color = vec4(rgb / 255.0, 1.0);
}`;
const QUAD_VERTEX = `#version 300 es
layout(location=0) in vec4 aRect;
layout(location=1) in vec4 aUV;
layout(location=2) in vec4 aTint;
out vec2 uv;
flat out vec4 tint;
void main() {
  vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  vec2 p = aRect.xy + corner * aRect.zw;
  gl_Position = vec4(p.x / 240.0 - 1.0, 1.0 - p.y / 135.0, 0.0, 1.0);
  uv = aUV.xy + corner * aUV.zw;
  tint = aTint;
}`;
const QUAD_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uSprites;
in vec2 uv;
flat in vec4 tint;
out vec4 color;
void main() {
  if (tint.a == 0.0) {
    color = texelFetch(uSprites, ivec2(floor(uv)), 0);
    if (color.a < .5) discard;
    color.a = 1.0;
  } else {
    vec2 p = floor(vec2(gl_FragCoord.x, 270.0 - gl_FragCoord.y));
    if (tint.a == 2.0 && mod(p.x * 7.0 + 3.0 * p.y, 20.0) >= 7.0) discard;
    color = vec4(tint.rgb / 255.0, 1.0);
  }
}`;

function readPixels(img) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  return ctx.getImageData(0, 0, c.width, c.height);
}
async function loadImage(name) {
  const img = new Image(); img.src = new URL(`./assets/${name}.png`, import.meta.url).href;
  await img.decode();
  return readPixels(img);
}
function compile(gl, type, source) {
  const shader = gl.createShader(type); gl.shaderSource(shader, source); gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader); gl.deleteShader(shader); throw new Error(message);
  }
  return shader;
}

export async function createPixelRenderer(canvas, { forceCanvas2D = false } = {}) {
  const images = await Promise.all(LAYERS.map(layer => loadImage(layer[0])));
  const sprites = await loadImage('leaf-sprites');
  // Crop away the sprite-cell padding; the original full-cell downsample made
  // leaves only 2–3 pixels wide, then alpha dissolve erased their few texels.
  const spriteBounds = new Float32Array(16);
  for (let v = 0; v < 4; v++) {
    let left = 16, top = 16, right = 0, bottom = 0;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      if (sprites.data[(y * sprites.width + v * 16 + x) * 4 + 3] < 128) continue;
      left = Math.min(left, x); top = Math.min(top, y);
      right = Math.max(right, x + 1); bottom = Math.max(bottom, y + 1);
    }
    spriteBounds.set([v * 16 + left, top, right - left, bottom - top], v * 4);
  }
  let gl = forceCanvas2D ? null : canvas.getContext('webgl2', {
    alpha: false, antialias: false, depth: false, stencil: false,
    premultipliedAlpha: false, preserveDrawingBuffer: true,
  });
  let ctx, program, locations, textures, quadProgram, quadVAO, quadBuffer, spriteTexture;
  const gustUniforms = new Float32Array(16);
  // Four 64-leaf pools plus trails, 32 wind lines and at most 480 ribbon pixels.
  const STRIDE = 12, quads = new Float32Array(1536 * STRIDE);
  let quadCount = 0, leafCount = 0;
  const pool = sampleDeterministicLeaves(0, 'west', 1, DEFAULT_TREE_ANCHORS, []);
  // These large CPU buffers exist ONLY in the Canvas2D fallback.
  let decisions, frame, signed, magnitude;
  const wind = { wind: 0, signedWind: 0, absWind: 0, frontEnergy: 0 };
  const bounds = LAYERS.map(() => ({ left: 0, right: W, top: 0, bottom: H }));
  function texture(data) {
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, data.width, data.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, data.data);
    return tex;
  }
  function link(vertex, fragment) {
    const result = gl.createProgram();
    const vs = compile(gl, gl.VERTEX_SHADER, vertex), fs = compile(gl, gl.FRAGMENT_SHADER, fragment);
    gl.attachShader(result, vs); gl.attachShader(result, fs); gl.linkProgram(result);
    gl.deleteShader(vs); gl.deleteShader(fs);
    if (!gl.getProgramParameter(result, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(result));
    return result;
  }
  function initializeGL() {
    program = link(VERTEX, FRAGMENT); quadProgram = link(QUAD_VERTEX, QUAD_FRAGMENT);
    gl.disable(gl.DITHER); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    locations = {};
    for (const name of ['uImage', 'uTime', 'uMode', 'uGusts[0]', 'uAnchor', 'uProfile', 'uDisplayGain'])
      locations[name] = gl.getUniformLocation(program, name);
    gl.activeTexture(gl.TEXTURE0); textures = images.map(texture); spriteTexture = texture(sprites);
    gl.useProgram(program); gl.uniform1i(locations.uImage, 0);
    gl.useProgram(quadProgram); gl.uniform1i(gl.getUniformLocation(quadProgram, 'uSprites'), 0);
    quadVAO = gl.createVertexArray(); gl.bindVertexArray(quadVAO);
    quadBuffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, quads.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, STRIDE * 4, i * 16);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(null);
  }
  if (gl) {
    try { initializeGL(); }
    catch (error) {
      console.warn('D14: using the Canvas2D renderer.', error);
      const replacement = canvas.cloneNode(true); canvas.replaceWith(replacement); canvas = replacement; gl = null;
    }
  }
  if (!gl) {
    ctx = canvas.getContext('2d', { alpha: false });
    frame = new ImageData(W, H);
    decisions = LAYERS.map(() => new ImageData(W, H));
    signed = new Float64Array(W); magnitude = new Float64Array(W);
  }
  function resize() {
    const width = canvas.parentElement.clientWidth, height = canvas.parentElement.clientHeight;
    const aspect = width / Math.max(1, height);
    const scale = Math.max(width / W, height / H);   // cover the screen in every orientation (2026-12-14: no letterbox on phones)
    canvas.width = W; canvas.height = H;
    canvas.style.width = `${W * scale}px`; canvas.style.height = `${H * scale}px`;
    if (gl) gl.viewport(0, 0, W, H); else ctx.imageSmoothingEnabled = false;
  }
  function quad(x, y, width, height, u, v, uw, vh, r, g, b, mode) {
    const k = quadCount++ * STRIDE;
    quads[k] = x; quads[k + 1] = y; quads[k + 2] = width; quads[k + 3] = height;
    quads[k + 4] = u; quads[k + 5] = v; quads[k + 6] = uw; quads[k + 7] = vh;
    quads[k + 8] = r; quads[k + 9] = g; quads[k + 10] = b; quads[k + 11] = mode;
  }
  function buildQuads(gusts, time, ribbon) {
    quadCount = 0; leafCount = 0;
    for (let g = 0; g < gusts.length && g < 4; g++) {
      const gust = gusts[g], localT = time - gust.startTime, sign = gust.dir === 'west' ? 1 : -1;
      sampleDeterministicLeaves(localT, gust.dir, gust.strength, DEFAULT_TREE_ANCHORS, pool);
      leafCount += pool.activeCount;
      for (let i = 0; i < 64; i++) {
        const leaf = pool[i];
        if (!leaf.active) continue;
        const k = leaf.variant * 4, u = spriteBounds[k], v = spriteBounds[k + 1];
        const uw = spriteBounds[k + 2], vh = spriteBounds[k + 3];
        const trailX = sign > 0 ? leaf.x - 7 : leaf.x + 4;
        quad(trailX, leaf.y, 3, 1, 0, 0, 0, 0, 99, 112, 52, 1);
        quad(trailX + (sign > 0 ? 2 : 0), leaf.y - 1, 1, 1, 0, 0, 0, 0, 224, 227, 126, 1);
        quad(leaf.x - 4, leaf.y - 4, 8, 8, leaf.flip ? u + uw : u, v,
          leaf.flip ? -uw : uw, vh, 255, 255, 255, 0);
      }
      // Eight deterministic front-relative lines, with 7/20 binary coverage.
      const front = (localT - GUST_ONSET - CREST_WIDTH / 2) * WAVE_SPEED;
      for (let i = 0; i < 8; i++) {
        const distance = front + ((i * 37) % 91) - 45;
        const x = Math.round(sign > 0 ? distance : W - distance);
        if (x < 0 || x >= W || Math.abs(sampleGustEnvelope(localT, x, gust.dir, gust.strength)) < .04) continue;
        const length = 8 + (i * 7) % 13, y = 38 + (i * 29) % 165;
        quad(sign > 0 ? x - length : x, y, length, 1, 0, 0, 0, 0, 224, 227, 126, 2);
      }
    }
    if (ribbon.active) {
      const dx = ribbon.x - ribbon.startX, dy = ribbon.y - ribbon.startY;
      const steps = Math.min(480, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
      for (let i = 0; i <= steps; i++) {
        if (i % 13 > 7) continue;
        const t = steps ? i / steps : 0;
        quad(Math.round(ribbon.startX + dx * t), Math.round(ribbon.startY + dy * t + Math.sin(t * Math.PI * 2) * 3),
          1, 1, 0, 0, 0, 0, 82, 101, 74, 1);
      }
    }
  }
  function updateDecisions(gusts, time) {
    for (let x = 0; x < W; x++) {
      sampleMultiGust(gusts, time, x, wind);
      signed[x] = wind.signedWind; magnitude[x] = wind.absWind;
    }
    for (let layer = 0; layer < LAYERS.length; layer++) {
      const name = LAYERS[layer][1], a = name ? DEFAULT_TREE_ANCHORS[name] : null;
      const profile = name ? SPECIES_PROFILES[name] : null, data = decisions[layer].data;
      const bound = bounds[layer];
      for (let y = bound.top; y < bound.bottom; y++) {
        let height = 0, foliage = 0, sine = 0, cosine = 0;
        if (a && y < a.trunkBaseY) {
          const h = Math.max(1, a.trunkBaseY - a.canopyBottomY);
          height = Math.max(0, Math.min(1, (a.trunkBaseY - y) / (2 * h)));
          foliage = Math.max(0, Math.min(1, (a.canopyBottomY - y) / (.5 * h)));
          const phase = Math.PI * 2 * profile.flutterHz * time + Math.floor(y / 4) * .73;
          sine = Math.sin(phase); cosine = Math.cos(phase * .71);
        }
        for (let x = bound.left; x < bound.right; x++) {
          const i = (y * W + x) * 4;
          let dx = 0, dy = 0;
          if (a && y < a.trunkBaseY) {
            const value = signed[x] * .92 + signed[a.centerX] * .08;
            if (Math.abs(value) >= 1e-4) {
              // Same evaluation order as computePixelShear in wind-physics.js.
              const flutter = value * profile.flutterAmp * foliage;
              const gain = name === 'oak' || name === 'birch' || name === 'spruce' ? 1.8 : 1;
              const bend = gain * value * profile.maxBendPx * height * height / (profile.stiffness ?? 1);
              dx = Math.round(bend + flutter * sine);
              dy = Math.round(Math.abs(value) * profile.maxBendPx * height * height * .12 + flutter * cosine * .35);
            }
          }
          data[i] = dx + 128; data[i + 1] = dy + 128;
          const band = ((Math.floor((x + y * 2) / 7) - Math.sign(signed[x]) * Math.floor(time * 7)) % 9 + 9) % 9;
          data[i + 2] = magnitude[x] > .12 && (!a || y < a.trunkBaseY) && band < (a ? 3 : 2)
            ? (magnitude[x] > .65 ? 4 : 2) : 0;
        }
      }
    }
  }
  function render2D() {
    frame.data.set(images[0].data);
    for (let layer = 0; layer < LAYERS.length; layer++) {
      const pixels = images[layer].data, data = decisions[layer].data;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const d = (y * W + x) * 4;
        let sx = x - (data[d] - 128);
        const sy = y - (data[d + 1] - 128);
        if (sx < 0 || sx >= W || sy < 0 || sy >= H) continue;
        let j = (sy * W + sx) * 4;
        const grass = layer === 0 && pixels[j + 1] > pixels[j] && pixels[j + 1] > pixels[j + 2] * 1.2;
        if (grass && magnitude[x] > .04 && Math.floor(y / 2) % 2 === 0) {
          sx = Math.max(0, Math.min(W - 1, sx - Math.sign(signed[x])));
          j = (sy * W + sx) * 4;
        }
        if (pixels[j + 3] < 128) continue;
        let r = pixels[j], g = pixels[j + 1], b = pixels[j + 2];
        const level = data[d + 2];
        if (level && g > 65 && r > 50 && g * 5 > b * 6) {
          r = Math.round((r * (16 - level) + 224 * level) / 16);
          g = Math.round((g * (16 - level) + 227 * level) / 16);
          b = Math.round((b * (16 - level) + 126 * level) / 16);
        }
        if (grass && magnitude[x] > 0 && (x + y * 2) % 4 === 0) {
          const light = Math.min(1, magnitude[x]) * .65;
          r = Math.round(r + (178 - r) * light);
          g = Math.round(g + (201 - g) * light);
          b = Math.round(b + (94 - b) * light);
        }
        frame.data[d] = r; frame.data[d + 1] = g; frame.data[d + 2] = b;
      }
    }
    // The same small quad list is rasterized only in the CPU fallback.
    for (let q = 0; q < quadCount; q++) {
      const k = q * STRIDE, width = quads[k + 2], height = quads[k + 3], mode = quads[k + 11];
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        const px = quads[k] + x, py = quads[k + 1] + y;
        if (px < 0 || px >= W || py < 0 || py >= H || (mode === 2 && (px * 7 + py * 3) % 20 >= 7)) continue;
        let r = quads[k + 8], g = quads[k + 9], b = quads[k + 10];
        if (mode === 0) {
          const sx = Math.floor(quads[k + 4] + (x + .5) / width * quads[k + 6]);
          const sy = Math.floor(quads[k + 5] + (y + .5) / height * quads[k + 7]);
          const j = (sy * sprites.width + sx) * 4;
          if (sprites.data[j + 3] < 128) continue;
          r = sprites.data[j]; g = sprites.data[j + 1]; b = sprites.data[j + 2];
        }
        const d = (py * W + px) * 4;
        frame.data[d] = r; frame.data[d + 1] = g; frame.data[d + 2] = b;
      }
    }
    ctx.putImageData(frame, 0, 0);
  }
  function renderGL(gusts, time) {
    gl.bindVertexArray(null); gl.useProgram(program);
    gl.uniform1f(locations.uTime, time);
    gustUniforms.fill(0);
    for (let i = 0; i < gusts.length && i < 4; i++) {
      const gust = gusts[i], j = i * 4;
      gustUniforms[j] = gust.dir === 'west' ? 1 : -1;
      gustUniforms[j + 1] = gust.startTime; gustUniforms[j + 2] = gust.strength; gustUniforms[j + 3] = 1;
    }
    gl.uniform4fv(locations['uGusts[0]'], gustUniforms);
    for (let i = 0; i < LAYERS.length; i++) {
      const name = LAYERS[i][1];
      gl.uniform1i(locations.uMode, name ? 2 : 1);
      gl.uniform1f(locations.uDisplayGain, name === 'oak' || name === 'birch' || name === 'spruce' ? 1.8 : 1);
      if (name) {
        const a = DEFAULT_TREE_ANCHORS[name], p = SPECIES_PROFILES[name];
        gl.uniform3f(locations.uAnchor, a.centerX, a.trunkBaseY, a.canopyBottomY);
        gl.uniform4f(locations.uProfile, p.maxBendPx, p.flutterAmp, p.flutterHz, p.stiffness ?? 1);
      }
      gl.bindTexture(gl.TEXTURE_2D, textures[i]); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (quadCount) {
      gl.useProgram(quadProgram); gl.bindVertexArray(quadVAO);
      gl.bindTexture(gl.TEXTURE_2D, spriteTexture); gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
      // WebGL2's offset/length overload avoids allocating a subarray per frame.
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, quads, 0, quadCount * STRIDE);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, quadCount);
      gl.bindVertexArray(null);
    }
  }
  function render(gusts, time, ribbon) {
    buildQuads(gusts, time, ribbon);
    if (gl) renderGL(gusts, time);
    else { updateDecisions(gusts, time); render2D(); }
    return leafCount;
  }
  canvas.addEventListener('webglcontextlost', event => event.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => { initializeGL(); resize(); });
  resize();
  return {
    canvas, render, resize,
    get backend() { return gl ? 'webgl2' : 'canvas2d'; },
    get width() { return W; }, get height() { return H; },
    get offsetY() { return 0; }, get leafCount() { return leafCount; },
    dispose() {
      if (!gl) return;
      for (const tex of textures) gl.deleteTexture(tex);
      gl.deleteTexture(spriteTexture); gl.deleteProgram(program); gl.deleteProgram(quadProgram);
      gl.deleteBuffer(quadBuffer); gl.deleteVertexArray(quadVAO);
    },
  };
}
