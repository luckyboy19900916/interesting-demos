/**
 * Friends drawn in the air. Ink rests, opens its eyes, tumbles into the puddle,
 * swims round the child during the dive, and flies in the next world's sky.
 * Canvas 2D above the WebGL stage; no assets, no network.
 */
import { SMOOTH_VERTEX_COUNT, getPuddleRadii, packSmoothPuddleVertsFloat32 } from './puddle-geometry.js';

const COLORS = ['#ffd36b', '#ff9277', '#86e3d4', '#ff9ec7', '#b4c4ff'];
const MAX_FRIENDS = 6;
const REST_SECONDS = 1.5;   // stillness before a drawing wakes
const MIN_INK = 60;         // CSS px; anything shorter was a slip
const STRIPS = 22;
const TAU = Math.PI * 2;

const unit = v => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = unit((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const pop = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

function trace(c, points) {
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length - 2; i += 2) {
    c.quadraticCurveTo(points[i], points[i + 1], (points[i] + points[i + 2]) / 2, (points[i + 1] + points[i + 3]) / 2);
  }
  c.lineTo(points[points.length - 2], points[points.length - 1]);
}
function inkLength(p) {
  let sum = 0;
  for (let i = 2; i < p.length; i += 2) sum += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
  return sum;
}
/** A loop that comes back to where it began is a body; an open line is a limb. */
function isBody({ points: p }) {
  return p.length > 12 && Math.hypot(p[0] - p[p.length - 2], p[1] - p[p.length - 1]) < inkLength(p) * .2;
}
function paintInk(c, strokes, bodyAlpha) {
  c.lineCap = c.lineJoin = 'round';
  for (const s of strokes) if (isBody(s)) {
    trace(c, s.points); c.globalAlpha = bodyAlpha; c.fillStyle = s.color; c.fill(); c.globalAlpha = 1;
  }
  for (const s of strokes) {
    trace(c, s.points);
    c.shadowColor = s.color; c.shadowBlur = 16; c.strokeStyle = s.color; c.lineWidth = 9; c.stroke();
    c.shadowBlur = 0; c.strokeStyle = '#fffaf0'; c.lineWidth = 3.5; c.stroke();
  }
}

export function createFriends(canvas, { onSplash = () => {}, onWake = () => {} } = {}) {
  const ctx = canvas.getContext('2d');
  const verts = new Float32Array(SMOOTH_VERTEX_COUNT * 2);
  const friends = [];
  let W = 1, H = 1, strokes = [], pen = null, rest = 0, clock = 0;
  let nextColor = 0, born = 0, dived = false, ghost = true, ghostClock = 0, dirty = false;

  function resize(width, height) {
    W = width; H = height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dirty = true;
  }

  function begin(x, y) {
    ghost = false;
    pen = { color: COLORS[nextColor++ % COLORS.length], points: [x, y, x + .1, y + .1] };
    strokes.push(pen); rest = 0;
  }
  function extend(x, y) {
    if (!pen) return;
    const p = pen.points;
    if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) > 2.5) p.push(x, y);
  }
  function end() { pen = null; rest = 0; }

  function wake() {
    const ink = strokes; strokes = []; pen = null;
    if (ink.reduce((sum, s) => sum + inkLength(s.points), 0) < MIN_INK) return;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const { points: p } of ink) for (let i = 0; i < p.length; i += 2) {
      x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]);
    }
    const pad = 22; x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
    const w = x1 - x0, h = y1 - y0, scale = Math.min(2, 440 / Math.max(w, h));
    const image = document.createElement('canvas');
    image.width = Math.ceil(w * scale); image.height = Math.ceil(h * scale);
    const c = image.getContext('2d', { willReadFrequently: true });
    c.scale(scale, scale); c.translate(-x0, -y0); paintInk(c, ink, .94);

    // The heavier half is the head, and the eyes go there, on the ink.
    const { data } = c.getImageData(0, 0, image.width, image.height);
    const solid = (x, y) => data[(y * image.width + x) * 4 + 3] > 120;
    let left = 0, right = 0;
    for (let y = 0; y < image.height; y += 3) for (let x = 0; x < image.width; x += 3) {
      if (solid(x, y)) { if (x < image.width / 2) left++; else right++; }
    }
    const facing = right >= left ? 1 : -1;
    const eyeColumn = Math.round(image.width * (facing > 0 ? .72 : .28));
    let top = -1, bottom = -1;
    for (let y = 0; y < image.height; y++) for (let x = eyeColumn - 6; x <= eyeColumn + 6; x += 3) {
      if (solid(x, y)) { if (top < 0) top = y; bottom = y; }
    }
    if (top < 0) { top = image.height * .3; bottom = image.height * .7; }
    const depth = (bottom - top) / scale;
    friends.push({
      image, w, h, facing, seed: born++ * 2.399,
      eye: { x: eyeColumn / scale - w / 2, y: top / scale + depth * .36 - h / 2, r: Math.max(6, Math.min(Math.max(w, h) * .085, depth * .17 + 3)) },
      mode: 'wake', age: 0, x: (x0 + x1) / 2, y: (y0 + y1) / 2, size: Math.max(w, h), turn: 1, rot: 0, from: null,
    });
    if (friends.length > MAX_FRIENDS) friends.shift();
    onWake();
  }

  function steer(f, x, y, size, rate, dt) {
    const k = 1 - Math.exp(-dt * rate), dx = (x - f.x) * k, dy = (y - f.y) * k;
    f.x += dx; f.y += dy; f.size += (size - f.size) * k;
    if (Math.abs(dx) > .05) f.turn += (Math.sign(dx) * f.facing - f.turn) * Math.min(1, dt * 5);
    f.rot += (Math.max(-.4, Math.min(.4, dy * .12)) * Math.sign(f.turn * f.facing || 1) - f.rot) * Math.min(1, dt * 4);
  }

  function update(dt, state, expand) {
    clock += dt; ghostClock += dt;
    if (strokes.length && !pen && (rest += dt) > REST_SECONDS) wake();
    const calm = state.reducedMotion;
    const { ry, cy } = getPuddleRadii(expand, W / H);
    const diving = state.transitioning;
    if (diving && strokes.length) wake();
    for (const f of friends) {
      f.age += dt;
      const s = f.seed, t = calm ? 0 : clock;
      if (diving && state.diveDepth > .25 && f.mode !== 'deep') {
        f.mode = 'deep'; f.x = W * (.5 + .3 * Math.cos(s)); f.y = H * .12; f.size = 60; f.rot = 0;
      }
      if (dived && !diving && f.mode !== 'wake') {
        f.mode = 'sky'; f.age = 0; f.x = W * .5; f.y = H * cy; f.size = 34; f.rot = 0;
      }
      if (f.mode === 'wake' && f.age > 1.15) { f.mode = 'fall'; f.age = 0; f.from = { x: f.x, y: f.y, size: f.size }; }
      if (f.mode === 'fall') {
        const p = unit(f.age / (calm ? .4 : .9)), e = p * p;
        f.x = mix(f.from.x, W * .5, e); f.y = mix(f.from.y, H * cy, e) - Math.sin(p * Math.PI) * H * .07;
        f.size = mix(f.from.size, H * ry * .8, e); f.rot = calm ? 0 : e * TAU;
        if (p >= 1) { f.mode = 'puddle'; f.age = 0; f.rot = 0; onSplash('in'); }
      } else if (f.mode === 'puddle') {
        steer(f, W * (.5 + .21 * Math.sin(t * .55 + s)), H * (cy + ry * .32 * Math.sin(t * .83 + s * 2)), Math.min(H * ry * 1.05, 110), 2.6, dt);
      } else if (f.mode === 'deep') {
        const a = t * 1.15 + s;
        steer(f, W * (.5 + .33 * Math.cos(a)), H * (.43 + .2 * Math.sin(a)), Math.min(W * .40, H * .28), 3.2, dt);
      } else if (f.mode === 'sky') {
        steer(f, W * (.5 + .32 * Math.sin(t * .42 + s)), H * (.26 + .09 * Math.sin(t * .61 + s * 1.7)), Math.min(W * .30, H * .19), 1.7, dt);
      }
    }
    if (dived && !diving && friends.some(f => f.mode === 'sky')) onSplash('out');
    dived = diving;
  }

  function drawEyes(x, y, r, look, openness) {
    const blink = ((clock + x * .01) % 3.3) < .13 ? .12 : 1;
    for (const side of [-1, 1]) {
      ctx.save(); ctx.translate(x + side * r * .98, y); ctx.scale(openness, openness * blink);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = '#fffdf6'; ctx.fill();
      ctx.lineWidth = Math.max(1, r * .14); ctx.strokeStyle = '#26303f'; ctx.stroke();
      ctx.beginPath(); ctx.arc(look * r * .3, r * .08, r * .52, 0, TAU); ctx.fillStyle = '#1b2230'; ctx.fill();
      ctx.beginPath(); ctx.arc(look * r * .3 + r * .16, -r * .14, r * .17, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill();
      ctx.restore();
    }
  }

  function drawFriend(f, alpha, halo) {
    if (alpha < .01) return;
    const scale = f.size / Math.max(f.w, f.h);
    if (halo > 0) {
      const r = f.size * .75, g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
      g.addColorStop(0, `rgba(255,236,190,${halo * alpha})`); g.addColorStop(1, 'rgba(255,236,190,0)');
      ctx.fillStyle = g; ctx.fillRect(f.x - r, f.y - r, r * 2, r * 2);
    }
    const waking = f.mode === 'wake';
    const breathe = waking ? 1 + .1 * Math.sin(unit(f.age / .5) * Math.PI) : 1;
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(f.x, f.y); ctx.rotate(f.rot);
    ctx.scale(scale * breathe * (Math.abs(f.turn) < .12 ? .12 * Math.sign(f.turn || 1) : f.turn), scale * breathe);
    const wag = waking ? smooth(.5, 1, f.age) : 1;
    const sway = x => {
      const tail = f.facing > 0 ? 1 - x : x;
      return Math.sin(clock * 6.5 - tail * 3.4 + f.seed) * tail ** 1.4 * f.h * .12 * wag;
    };
    const sw = f.image.width / STRIPS, dw = f.w / STRIPS, lap = 1.2 / scale; // strips overlap by a screen pixel, hiding the seams
    for (let i = 0; i < STRIPS; i++) {
      ctx.drawImage(f.image, i * sw, 0, sw, f.image.height, -f.w / 2 + i * dw, -f.h / 2 + sway((i + .5) / STRIPS), dw + lap, f.h);
    }
    const open = waking ? pop((f.age - .3) / .35) : 1;
    if (open > 0) drawEyes(f.eye.x, f.eye.y + sway(f.eye.x / f.w + .5), f.eye.r, f.facing, open);
    ctx.restore();
  }

  function clipPuddle(expand, zoom) {
    packSmoothPuddleVertsFloat32(expand, verts, W / H);
    ctx.beginPath();
    for (let i = 0; i < verts.length; i += 2) {
      const x = ((verts[i] - .5) * zoom + .5) * W, y = ((verts[i + 1] - .83) * zoom + .83) * H;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.closePath(); ctx.clip();
  }

  // Before the first touch, a patient light shows what a finger can do.
  function drawGhost(calm) {
    const t = calm ? 3 : ghostClock % 5.4;
    const a = Math.min(W * .2, H * .12), cx = W * .55, cy = H * .30;
    const done = unit((t - .4) / 2.1), alpha = (calm ? .7 : 1 - smooth(4, 4.6, t));
    if (done <= 0 || alpha <= 0) return;
    const at = n => { const q = Math.PI / 2 + n * TAU, c = Math.cos(q), s = Math.sin(q); return [cx + a * (c - s * s / Math.SQRT2), cy + a * 1.2 * c * s]; };
    const points = []; for (let i = 0; i <= 64 * done; i++) points.push(...at(i / 64));
    if (points.length < 6) return;
    ctx.save(); ctx.globalAlpha = alpha;
    if (done >= 1) { trace(ctx, points); ctx.globalAlpha = alpha * .5; ctx.fillStyle = COLORS[0]; ctx.fill(); ctx.globalAlpha = alpha; }
    paintInk(ctx, [{ color: COLORS[0], points }], 0); ctx.globalAlpha = alpha;
    if (done < 1) {
      const x = points[points.length - 2], y = points[points.length - 1];
      ctx.beginPath(); ctx.arc(x, y, 15, 0, TAU); ctx.fillStyle = '#fffaf055'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fffaf0'; ctx.stroke();
    } else drawEyes(cx + a * .38, cy - a * .08, a * .13, 1, calm ? 1 : pop((t - 2.6) / .35));
    ctx.restore();
  }

  function render(state, expand) {
    const ghosting = ghost && !state.transitioning && !friends.length;
    if (!friends.length && !strokes.length && !ghosting) {
      if (dirty) { ctx.clearRect(0, 0, W, H); dirty = false; }
      return;
    }
    dirty = true;
    ctx.clearRect(0, 0, W, H);
    if (ghosting) drawGhost(state.reducedMotion);
    const depth = state.diveDepth, dry = 1 - smooth(.1, .4, depth);
    if (dry > 0 && friends.some(f => f.mode === 'puddle')) {
      ctx.save(); clipPuddle(expand, state.cameraZoom);
      for (const f of friends) if (f.mode === 'puddle') drawFriend(f, dry * .95, 0);
      ctx.restore();
    }
    for (const f of friends) {
      if (f.mode === 'sky') drawFriend(f, dry * smooth(0, .25, f.age), .28);
      else if (f.mode === 'deep') drawFriend(f, smooth(.28, .7, depth), .22);
      else if (f.mode !== 'puddle') drawFriend(f, 1, .18);
    }
    if (strokes.length) paintInk(ctx, strokes, .3);
  }

  function reset() { friends.length = 0; strokes = []; pen = null; dived = false; ghost = true; ghostClock = 0; nextColor = 0; born = 0; dirty = true; }

  return {
    resize, begin, extend, end, update, render, reset,
    hush() { ghost = false; },
    get count() { return friends.length; },
    get modes() { return friends.map(f => f.mode); },
  };
}
