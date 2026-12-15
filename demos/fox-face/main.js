// 小狐狸，看这里 — one painted picture of a fox cub, brought to life by bending it: a mesh laid over the picture is pulled
// a little here and there every frame, so the head turns and tilts, the eyes follow your finger, the ears flick, the tail
// swishes and the chest breathes. A second picture with the eyes shut is blended in only around the eyes to blink.
// The idea of a gaze-following mesh comes from Mesh Avatar Studio (MIT); no code or pictures from it are used.
import * as sound from './sound.js';

const Q = new URLSearchParams(location.search);
const STILL = Q.has('still'), auto = Q.has('auto');
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
let seed = 5; const R = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };

const bgc = document.getElementById('bg'), canvas = document.getElementById('c'), fxc = document.getElementById('fx');
const bg = bgc.getContext('2d'), fx = fxc.getContext('2d');
const load = (f) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = './art/' + f; });
const [plateTall, plateWide, foxImg, foxShut, berryImg] = await Promise.all(['forest.jpg', 'forest-wide.jpg', 'fox.png', 'fox-closed.png', 'berry.png'].map(load));

// ------------------------------------------------------------------ the fox picture's landmarks, in its own 1024-pixel units
const FOX = {
  eyes: [[375, 398], [603, 398]], eyeR: 50, feet: [456, 976], pivot: [482, 555], head: [484, 355, 305, 210],
  mouth: [489, 492], nose: [489, 451], chest: [470, 660],
  ears: [{ tip: [286, 33], base: [344, 248] }, { tip: [703, 34], base: [644, 251] }],
  tail: { base: [628, 683], tip: [553, 978] },
};
// where it sits on each background, and where the berries and the moon are
const PLATES = {
  tall: { img: plateTall, feet: [493, 1120], k: .84, berry: [250, 975], moon: [838, 140], focus: [520, 900] },
  wide: { img: plateWide, feet: [805, 735], k: .5, berry: [222, 657], moon: [1190, 112], focus: [760, 470] },
};
let P = PLATES.tall, s = 1, ox = 0, oy = 0, W = 0, H = 0, dpr = 1;
function size() {
  W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
  for (const c of [bgc, canvas, fxc]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); c.style.width = W + 'px'; c.style.height = H + 'px'; }
  P = W < H ? PLATES.tall : PLATES.wide; const iw = P.img.width, ih = P.img.height;
  s = Math.max(W / iw, H / ih); ox = clamp(W / 2 - P.focus[0] * s, W - iw * s, 0); oy = clamp(H / 2 - P.focus[1] * s, H - ih * s, 0);
  if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
}
const X = (x) => ox + x * s, Y = (y) => oy + y * s;
// a point on the fox picture -> the screen, before any bending
const fxX = (u) => X(P.feet[0] + (u - FOX.feet[0]) * P.k), fxY = (v) => Y(P.feet[1] + (v - FOX.feet[1]) * P.k);

// ------------------------------------------------------------------ WebGL: the bending mesh
const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, preserveDrawingBuffer: STILL, antialias: true });
const VS = `
attribute vec2 aP; uniform vec2 uScreen, uOrigin; uniform float uScale;
uniform vec2 uLook; uniform float uTilt, uBreath, uEar0, uEar1, uTail, uDroop;
varying vec2 vUV;
vec2 rot(vec2 p, vec2 c, float a) { float s = sin(a), k = cos(a); p -= c; return c + vec2(k * p.x - s * p.y, s * p.x + k * p.y); }
float along(vec2 p, vec2 a, vec2 b, float w) { vec2 d = b - a; float t = clamp(dot(p - a, d) / dot(d, d), 0., 1.); float side = length(p - a - d * t); return t * exp(-side * side / (w * w)); }
void main() {
  vec2 p = aP; vUV = aP / 1024.;
  // how much of the head a point belongs to: the face ellipse, the ears above it, fading out down the neck
  vec2 e = (p - vec2(${FOX.head[0]}., ${FOX.head[1]}.)) / vec2(${FOX.head[2]}., ${FOX.head[3]}.);
  float head = 1. - smoothstep(.9, 1.25, length(e)); head = max(head, step(p.y, 330.) * (1. - smoothstep(250., 300., abs(p.x - 490.))));
  head *= 1. - smoothstep(560., 640., p.y);
  float face = exp(-dot(p - vec2(489., 430.), p - vec2(489., 430.)) / (170. * 170.));
  // the ears flick about their roots, the tail swishes about its root
  p = rot(p, vec2(${FOX.ears[0].base}.), -uEar0 * along(aP, vec2(${FOX.ears[0].base}.), vec2(${FOX.ears[0].tip}.), 110.));
  p = rot(p, vec2(${FOX.ears[1].base}.), uEar1 * along(aP, vec2(${FOX.ears[1].base}.), vec2(${FOX.ears[1].tip}.), 110.));
  p = rot(p, vec2(${FOX.tail.base}.), uTail * along(aP, vec2(${FOX.tail.base}.), vec2(${FOX.tail.tip}.), 150.));
  // breathing: the body swells a little up from the feet
  float body = smoothstep(480., 620., aP.y); p.y = mix(p.y, ${FOX.feet[1]}. + (p.y - ${FOX.feet[1]}.) * (1. + uBreath * .014), body);
  p.y -= uBreath * 5. * (1. - body) * (1. - smoothstep(600., 980., aP.y));
  // the head: looking shifts the face more than the outline (a little depth), tilting turns it about the neck; drooping when sleepy
  p += head * (uLook * vec2(20., 12.) + face * uLook * vec2(16., 10.));
  p = rot(p, vec2(${FOX.pivot}.), (uTilt) * head);
  p.y += head * uDroop * 18.;
  vec2 s = uOrigin + (p - vec2(${FOX.feet}.)) * uScale;
  gl_Position = vec4(s.x / uScreen.x * 2. - 1., 1. - s.y / uScreen.y * 2., 0., 1.);
}`;
const FS = `
precision highp float; uniform sampler2D uOpen, uShut; uniform float uBlink; uniform vec2 uLook; varying vec2 vUV;
void main() {
  vec2 p = vUV * 1024.; vec2 uv = vUV;
  // inside each eye the iris slides toward where the fox is looking
  for (int i = 0; i < 2; i++) { vec2 c = i == 0 ? vec2(${FOX.eyes[0]}.) : vec2(${FOX.eyes[1]}.); float d = length(p - c); float k = 1. - smoothstep(${FOX.eyeR - 14}., ${FOX.eyeR}., d); uv -= k * uLook * vec2(9., 7.) / 1024.; }
  vec4 a = texture2D(uOpen, uv), b = texture2D(uShut, vUV);
  float m = 0.; for (int i = 0; i < 2; i++) { vec2 c = i == 0 ? vec2(${FOX.eyes[0]}.) : vec2(${FOX.eyes[1]}.); m = max(m, 1. - smoothstep(52., 66., length(p - c))); }
  vec4 c = mix(a, b, uBlink * m);
  // trim the thin bright fringe the cut-out left around the fur
  float al = smoothstep(.45, .95, c.a); gl_FragColor = vec4(c.rgb / max(c.a, .001) * al, al);
}`;
function shader(type, src) { const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); return sh; }
const prog = gl.createProgram(); gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog)); gl.useProgram(prog);
const N = 56; const verts = [], idx = [];
for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) verts.push(i / N * 1024, j / N * 1024);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; idx.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); }
const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
const aP = gl.getAttribLocation(prog, 'aP'); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);
function tex(img, unit) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
tex(foxImg, 0); tex(foxShut, 1);
const U = {}; for (const n of ['uScreen', 'uOrigin', 'uScale', 'uLook', 'uTilt', 'uBreath', 'uEar0', 'uEar1', 'uTail', 'uDroop', 'uOpen', 'uShut', 'uBlink']) U[n] = gl.getUniformLocation(prog, n);
gl.uniform1i(U.uOpen, 0); gl.uniform1i(U.uShut, 1);
gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
addEventListener('resize', () => { size(); if (STILL && ready) draw(); }); size(); let ready = false;

// ------------------------------------------------------------------ the story's state
const S0 = () => ({ awake: 0, moon: 0, berry: 0, chew: 0, ear: 0, flies: 0, yawn: 0, sleep: 0 });
const S = S0();
const look = { x: 0, y: 0, tx: 0, ty: 0 }; let wig = 0, lookAt = null, lookUntil = 0, blinkT = 0, ear0 = 0, ear1 = 0, tilt = 0, tiltTo = 0, tailK = 0;
const flies = Array.from({ length: 16 }, (_, i) => ({ a: R(0, 6.28), r: R(.25, .55), y: R(.2, .7), sp: R(.3, .7) * (i % 2 ? 1 : -1), p: R(0, 9) }));
const sparks = []; const zz = [];

// ------------------------------------------------------------------ the loop
let time = 0;
function step(dt) {
  time += dt; patience += dt;
  if (hush > 0 && (hush -= dt) <= 0) quiet();
  on_(dt);
  // where to look: the target of the moment, else the finger, else straight ahead with little glances
  let tx = Math.sin(time * .37) * .15, ty = Math.sin(time * .23) * .1;
  const tgt = lookAt ? lookAt() : (finger && time < lookUntil ? finger : null);
  if (tgt) { const hx = fxX(FOX.head[0]), hy = fxY(FOX.head[1]); tx = clamp((tgt[0] - hx) / (W * .45), -1, 1); ty = clamp((tgt[1] - hy) / (H * .45), -1, 1); }
  const awake = S.awake * (1 - S.sleep);
  look.x += (tx * awake - look.x) * Math.min(1, dt * 5); look.y += (ty * awake - look.y) * Math.min(1, dt * 5);
  tilt += (tiltTo * awake + Math.sin(time * .5) * .02 - tilt) * Math.min(1, dt * 3);
  // blinking now and then while awake
  blinkT -= dt; if (blinkT < 0) blinkT = STILL ? 1e9 : R(2.2, 4.5);   // stills never catch a blink
  ear0 *= Math.exp(-dt * 3); ear1 *= Math.exp(-dt * 3); wig = Math.max(0, wig - dt); if (wig > 0) { const e = Math.min(1, wig); ear0 = (.7 + Math.sin(time * 15) * .25) * e; ear1 = Math.sin(time * 15 + 1.6) * .3 * e; } tailK = Math.sin(time * (1.2 + S.flies)) * (.06 + .08 * S.flies) * (1 - S.sleep * .7);
  for (const p of sparks) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 30 * dt; }
  while (sparks.length && sparks[0].t > 1.6) sparks.shift();
  if (S.sleep > .9 && R() < dt * .7) zz.push({ t: 0, x: R(-10, 10) }); for (const z of zz) z.t += dt; while (zz.length && zz[0].t > 3) zz.shift();
  if (auto && !tale && !over && time > 2) begin();
  if (auto && goal && patience > 1.4) goal = null;
  let gp = goal && patience > wait ? goal() : (!tale && !over && time > 1.2 ? chestSpot() : null);
  if (gp) { const d = ringD || 90; gp = [clamp(gp[0], d / 2 + 6, W - d / 2 - 6), clamp(gp[1], d / 2 + 6, H - d / 2 - 6)]; if (tale && W < H && !free) gp[1] = Math.max(gp[1], 118 + d / 2); if (gp[0] > W - 70 - d / 2) gp[1] = Math.max(gp[1], 64 + d / 2); }   // keep clear of the caption band and the sound button
  mark.classList.toggle('on', !!gp); if (gp) { mark.style.transform = `translate(${gp[0]}px,${gp[1]}px)`; mark.style.setProperty('--d', (ringD || 90) + 'px'); }
  sound.play();
}
const blinkNow = () => { const awake = S.awake * (1 - S.sleep); const b = blinkT < .14 ? 1 - Math.abs(blinkT - .07) / .07 : 0; return clamp(1 - awake + b * awake + Math.pow(Math.sin(Math.PI * S.yawn), .5) * .8); };
const chestSpot = () => [fxX(FOX.chest[0]), fxY(FOX.chest[1] + 20)];
const headSpot = () => [fxX(489) + look.x * 30 * P.k * s, fxY(420) + look.y * 18 * P.k * s];
const mouthSpot = () => [fxX(FOX.mouth[0]) + look.x * 36 * P.k * s, fxY(FOX.mouth[1]) + look.y * 22 * P.k * s + S.sleep * 18 * P.k * s];
const earSpot = () => [fxX(300), fxY(130)];

function draw() {
  // the forest, the moon's glow, fireflies behind
  bg.setTransform(dpr, 0, 0, dpr, 0, 0); bg.globalCompositeOperation = 'source-over';
  bg.drawImage(P.img, ox, oy, P.img.width * s, P.img.height * s);
  bg.fillStyle = `rgba(30,20,70,${.12 + .3 * S.sleep})`; bg.fillRect(0, 0, W, H);
  bg.globalCompositeOperation = 'lighter';
  if (S.moon > 0) { const mx = X(P.moon[0]), my = Y(P.moon[1]), r = 120 * s * 2 * (1 + .1 * Math.sin(time * 2)); const g = bg.createRadialGradient(mx, my, 0, mx, my, r); g.addColorStop(0, `rgba(255,250,220,${.42 * S.moon})`); g.addColorStop(1, 'rgba(255,240,200,0)'); bg.fillStyle = g; bg.beginPath(); bg.arc(mx, my, r, 0, 7); bg.fill(); }
  bg.globalCompositeOperation = 'source-over';
  // the fox
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform2f(U.uScreen, W, H); gl.uniform2f(U.uOrigin, X(P.feet[0]), Y(P.feet[1])); gl.uniform1f(U.uScale, P.k * s);
  gl.uniform2f(U.uLook, look.x, look.y); gl.uniform1f(U.uTilt, tilt); gl.uniform1f(U.uBreath, Math.sin(time * (S.sleep > .5 ? 1.4 : 2.1)) * (1 + S.sleep));
  gl.uniform1f(U.uEar0, ear0 + Math.max(0, Math.sin(time * 9)) * .02 * S.awake); gl.uniform1f(U.uEar1, ear1); gl.uniform1f(U.uTail, tailK); gl.uniform1f(U.uDroop, S.sleep);
  gl.uniform1f(U.uBlink, blinkNow());
  gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
  // in front: the open mouth, the berry, fireflies, sparkles, Zs
  fx.setTransform(dpr, 0, 0, dpr, 0, 0); fx.clearRect(0, 0, W, H);
  const open = Math.max(S.chew > 0 ? Math.abs(Math.sin(S.chew * Math.PI * 3)) * .6 : 0, Math.pow(Math.sin(Math.PI * S.yawn), .4) * 1.1, S.berry > .75 && S.berry < 1 ? (S.berry - .75) * 4 : 0);
  if (open > .02) { const [mx, my] = mouthSpot(); const k = P.k * s; fx.fillStyle = '#4a1a14'; fx.beginPath(); fx.ellipse(mx, my + 6 * k, 30 * k, (6 + 30 * open) * k, 0, 0, 7); fx.fill(); fx.fillStyle = '#e8707a'; fx.beginPath(); fx.ellipse(mx, my + (8 + 22 * open) * k, 18 * k, 9 * open * k, 0, 0, 7); fx.fill(); }
  if (S.berry > 0 && S.berry < 1) { const [bx0, by0] = [X(P.berry[0]), Y(P.berry[1])]; const [mx, my] = mouthSpot(); const t = ease(S.berry); const x = mix(bx0, mx, t), y = mix(by0, my, t) - Math.sin(Math.PI * t) * 160 * s * 2; const z = (60 + 20 * Math.sin(Math.PI * t)) * s * 2 * (1 - t * .4); fx.drawImage(berryImg, x - z / 2, y - z / 2, z, z); }
  if (S.berry === 0) { const z = 60 * s * 2 * (1 + .06 * Math.sin(time * 4)); fx.drawImage(berryImg, X(P.berry[0]) - z / 2, Y(P.berry[1]) - z / 2, z, z); }   // the one ripe berry, waiting on the bush
  if (S.berry >= 1 && S.chew > 0) { const [mx, my] = mouthSpot(); const z = 48 * s * 2 * (1 - S.chew * .8); fx.drawImage(berryImg, mx - z / 2, my - z * .2, z, z); }   // in the mouth, getting smaller
  if (S.flies > 0) { fx.globalCompositeOperation = 'lighter'; const cx = fxX(FOX.head[0]), cy = fxY(FOX.head[1]); for (const f of flies) { const a = f.a + time * f.sp; const x = cx + Math.cos(a) * f.r * W * .9, y = cy + Math.sin(a * .7 + f.p) * f.y * H * .3 - H * .05; const r = 14 * (.6 + .4 * Math.sin(time * 3 + f.p)); const g = fx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(240,255,170,${S.flies})`); g.addColorStop(1, 'rgba(240,255,170,0)'); fx.fillStyle = g; fx.beginPath(); fx.arc(x, y, r, 0, 7); fx.fill(); } fx.globalCompositeOperation = 'source-over'; }
  for (const p of sparks) { fx.globalAlpha = clamp(1 - p.t / 1.6); fx.fillStyle = p.c; fx.beginPath(); fx.arc(p.x, p.y, 3, 0, 7); fx.fill(); } fx.globalAlpha = 1;
  fx.font = `${Math.round(26 * Math.min(1.4, s * 2.2))}px Book, serif`; fx.fillStyle = 'rgba(255,248,220,.9)'; for (const z of zz) { fx.globalAlpha = clamp(1 - z.t / 3); fx.fillText('z', fxX(700) + z.x + z.t * 14, fxY(250) - z.t * 40); } fx.globalAlpha = 1;
}
function burst(x, y, c = '#fff4c0') { for (let i = 0; i < 14; i++) sparks.push({ x, y, vx: R(-80, 80), vy: R(-120, -30), t: 0, c }); }

// ------------------------------------------------------------------ the story
const $ = (id) => document.getElementById(id);
const line = $('say'); let hush = 0;
function say(text, sec = 0) { line.textContent = text; line.classList.add('on'); hush = sec; }
const quiet = () => line.classList.remove('on');
let tale = null, rest = null, over = false, rounds = 0;
let goal = null, patience = 0, wait = .6, ringD = 90;
let free = false;   // a goal that may sit up in the caption band (the moon)
function* press(spot, d = 90, w = .8, high = false) { goal = spot; ringD = d; free = high; patience = 0; wait = w; yield () => !goal; sound.pop(); }
function* tween(T, f) { let t = 0, was = time; while (t < 1) { t = Math.min(1, t + (time - was) / T); was = time; f(t); yield .001; } }
const fly0 = () => { const cx = fxX(FOX.head[0]), cy = fxY(FOX.head[1]); const f = flies[0]; const a = f.a + time * f.sp; return [cx + Math.cos(a) * f.r * W * .9, cy + Math.sin(a * .7 + f.p) * f.y * H * .3 - H * .05]; };
function* tell() {
  over = false; const again = rounds++ > 0; const skip = again ? 0 : +(Q.get('act') || 0);
  $('title').classList.add('gone'); goal = null; Object.assign(S, S0()); lookAt = null; tiltTo = 0;
  sound.song(1);
  if (skip >= 1) { S.awake = 1; S.moon = 1; sound.song(2); }
  if (skip >= 2) { sound.song(3); }
  if (skip < 1) {
    say('天快黑了，小狐狸坐在树桩上打瞌睡。'); yield 3.0;
    say('点点小狐狸，叫醒它。'); yield* press(chestSpot, 110);
    sound.wake2(); ear0 = .35; ear1 = .35; yield* tween(1.2, (t) => { S.awake = t; }); sound.song(2); say('它醒啦，眨眨眼睛。'); yield 1.4;
    say('在屏幕上动动手指，它的眼睛会跟着你。'); lookUntil = time + 99; yield 3.4;
    say('点点天上的月亮。'); yield* press(() => [X(P.moon[0]), Y(P.moon[1])], 80, .8, true);
    lookAt = () => [X(P.moon[0]), Y(P.moon[1])]; sound.shine(); yield* tween(1.2, (t) => { S.moon = t; }); say('它抬头看，月亮出来了。'); yield 2.4; lookAt = null;
  }
  if (skip < 2) {
    say('小狐狸饿了。点点红浆果。'); yield* press(() => [X(P.berry[0]), Y(P.berry[1])], 96);
    lookAt = () => { const t = ease(S.berry); return [mix(X(P.berry[0]), mouthSpot()[0], t), mix(Y(P.berry[1]), mouthSpot()[1], t) - Math.sin(Math.PI * t) * 160 * s * 2]; };
    sound.whoosh(); yield* tween(1.3, (t) => { S.berry = t; }); lookAt = null; sound.chomp(); say('啊呜——好甜！'); yield* tween(2.4, (t) => { S.chew = t; }); S.chew = 0; sound.song(3); burst(...mouthSpot(), '#ffb0b0'); yield 1.0;
    say('点点它的耳朵。'); yield* press(earSpot, 80);
    sound.flick(); wig = 4.2; yield .5; sound.flick(); yield .4; sound.giggle(); say('耳朵痒痒的，抖一抖！'); yield 2.2;
  }
  say('萤火虫飞来了。点点一只萤火虫。'); yield* tween(1.4, (t) => { S.flies = t; });
  yield* press(fly0, 80);
  sound.sparkle(); lookAt = fly0; tiltTo = .16; burst(...fly0(), '#f0ffa0'); sound.song(4); say('它歪着头，看萤火虫转圈圈。'); yield 3.2; lookAt = null; tiltTo = 0;
  say('该睡觉了。点点小狐狸，说晚安。'); yield* press(chestSpot, 110);
  sound.yawn(); say('啊——小狐狸打了个大哈欠。'); yield* tween(3.4, (t) => { S.yawn = t; }); S.yawn = 0; yield* tween(1.6, (t) => { S.sleep = t; }); sound.song(1, true);
  say('小狐狸闭上眼睛，睡着了。'); yield 2.6; sound.chime(); say('晚安，小狐狸。'); yield 2.2;
  sound.song(0); over = true; yield .4; $('again').hidden = false;
}
const begin = () => { tale = tell(); rest = null; };
function on_(dt) { if (!tale) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tale.next(); if (r.done) tale = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); begin(); });
const mark = $('ring');

// ------------------------------------------------------------------ a finger: the fox watches it; taps go on with the story
let finger = null;
canvas.addEventListener('pointermove', (ev) => { finger = [ev.clientX, ev.clientY]; lookUntil = Math.max(lookUntil, time + 2.5); });
canvas.addEventListener('pointerdown', (ev) => { finger = [ev.clientX, ev.clientY]; lookUntil = Math.max(lookUntil, time + 2.5); });
canvas.addEventListener('pointerup', (ev) => tap(ev.clientX, ev.clientY));
function tap(cx, cy) {
  if (!tale && !over) { begin(); return; }
  const near = Math.max(64, Math.min(W, H) * .16); const far = (p) => Math.hypot(cx - p[0], cy - p[1]);
  if (goal && far(goal()) < near) { goal = null; return; }
  if (far(earSpot()) < near * .7 || far([fxX(690), fxY(130)]) < near * .7) { ear0 = .4; ear1 = .4; sound.flick(); return; }
  if (S.awake > .5 && S.sleep < .5 && far(headSpot()) < near) { blinkT = .14; sound.giggle(); return; }
}
const button = $('note'); let offNow = false; function toggle() { offNow = !offNow; sound.wake(); sound.mute(offNow); button.classList.toggle('off', offNow); button.setAttribute('aria-pressed', String(!offNow)); } button.addEventListener('click', toggle);
if (Q.has('mute')) toggle();
addEventListener('keydown', (ev) => { if (ev.code === 'KeyM' && !ev.repeat) toggle(); if ((ev.code === 'Space' || ev.code === 'Enter') && !ev.repeat && document.activeElement?.tagName !== 'BUTTON') { sound.wake(); if (!tale && !over) begin(); else goal = null; } });

let last = performance.now();
function frame(t) { const dt = Math.min(.05, (t - last) / 1000); last = t; step(dt); draw(); if (!STILL) requestAnimationFrame(frame); }
await document.fonts.load('24px Book', '狐').catch(() => {});
if (STILL) { for (let i = 0; i < 40; i++) step(1 / 30); ready = true; draw(); }
else requestAnimationFrame(frame);
window.__WALK__ = {
  step, draw, begin, sound, S,
  get goal() { return goal && patience > wait ? goal() : null; },
  get over() { return over; }, get said() { return line.classList.contains('on') ? line.textContent : ''; },
};
