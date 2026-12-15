// 飞机眨眨眼 — just after the rain, a narrow lane at dusk. 小桃 in her yellow raincoat waits at the corner for her dad.
// Light the street lamps, jump in a puddle, wake the cat on the wall, wave to the plane going over (it blinks back),
// and when a little light comes on at the far end of the lane, it is Dad on his bicycle.
// The painted plates and the girl, cat and bicycle are pictures; everything that moves or glows is drawn here.
import * as sound from './sound.js';

const Q = new URLSearchParams(location.search);
const STILL = Q.has('still'), auto = Q.has('auto');
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
let seed = 11; const R = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };

const canvas = document.getElementById('c'); const g = canvas.getContext('2d');
const load = (f) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = './art/' + f; });
const [plateTall, plateWide, girlA, girlB, catA, catB, bike] = await Promise.all(['alley.jpg', 'alley-wide.jpg', 'girl-a.png', 'girl-b.png', 'cat-a.png', 'cat-b.png', 'bike.png'].map(load));

// ------------------------------------------------------------------ where things are on each plate (in the plate's own pixels)
// Pictures are placed by an anchor: girls by the middle of their boots, the cat by where it lies on the wall, the bike by its front wheel.
const PLATES = {
  tall: {
    img: plateTall, focus: [560, 860],
    lamps: [[226, 283, 144], [697, 661, 54]],
    cat: [865, 966, .35], girl: [300, 1273, .8], far: [668, 974, .19], meetDad: [700, 1140, .78], meetGirl: [610, 1160, .36],
    puddles: [
      [[600, 1057], [659, 1047], [739, 1044], [800, 1058], [774, 1069], [685, 1070]],
      [[257, 1140], [337, 1118], [529, 1096], [600, 1096], [675, 1110], [651, 1119], [752, 1141], [642, 1160], [451, 1178], [318, 1161]],
      [[114, 1379], [248, 1337], [474, 1296], [449, 1287], [569, 1267], [538, 1252], [677, 1248], [821, 1274], [926, 1344], [973, 1416], [711, 1461], [738, 1477], [589, 1473], [283, 1415]]],
    hop: [560, 1370], hopAt: [470, 1350, .84], sky: [160, 420], plane: 120,
  },
  wide: {
    img: plateWide, focus: [780, 515],
    lamps: [[504, 201, 110], [1133, 454, 49]],
    cat: [1352, 646, .39], girl: [530, 855, .57], far: [1017, 674, .16], meetDad: [930, 770, .62], meetGirl: [860, 785, .28],
    puddles: [
      [[907, 710], [970, 703], [1034, 704], [1081, 710], [1030, 715], [953, 715]],
      [[724, 770], [792, 753], [921, 743], [1049, 744], [1153, 756], [1201, 774], [1122, 793], [901, 795], [771, 781]],
      [[188, 960], [229, 940], [402, 904], [623, 879], [598, 874], [692, 864], [868, 857], [987, 880], [969, 890], [1151, 906], [1230, 934], [1208, 948], [1034, 968], [873, 978], [664, 1014], [694, 1023], [477, 1023], [495, 1015], [312, 985]]],
    hop: [840, 868], hopAt: [760, 872, .6], sky: [300, 420], plane: 120,
  },
};
let P = PLATES.tall, s = 1, ox = 0, oy = 0, W = 0, H = 0, dpr = 1;
function size() {
  W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  P = W < H ? PLATES.tall : PLATES.wide; const iw = P.img.width, ih = P.img.height;
  s = Math.max(W / iw, H / ih);   // cover the screen; keep the part that matters in view
  ox = clamp(W / 2 - P.focus[0] * s, W - iw * s, 0); oy = clamp(H / 2 - P.focus[1] * s, H - ih * s, 0);
}
addEventListener('resize', () => { size(); if (STILL && ready) draw(); }); size(); let ready = false;
const X = (x) => ox + x * s, Y = (y) => oy + y * s;
const at = (p) => [X(p[0]), Y(p[1])];

// ------------------------------------------------------------------ the story's state
const S0 = () => ({ into: 0, dark: 0, lamp0: 0, lamp1: 0, hop: 0, cat: 0, fly: 0, blink: 0, wave: 0, dad: 0, come: 0, run: 0, night: 0, bell: 0 });
const S = S0();
const rings = []; function ripple(x, y, big = 1) { rings.push({ x, y, t: 0, big }); if (rings.length > 14) rings.shift(); }
const drops = []; function splash(x, y) { for (let i = 0; i < 16; i++) drops.push({ x, y, vx: R(-120, 120), vy: R(-260, -120), t: 0 }); }
const stars = Array.from({ length: 50 }, () => ({ x: R(0, 1), y: R(0, 1), p: R(0, 9), r: R(.8, 2) }));
const trail = [];

// ------------------------------------------------------------------ the plane: seen from below, crossing from right to left
function planeAt() { const iw = P.img.width; const u = S.fly; return [mix(iw + 260, -260, u), mix(P.sky[1], P.sky[0], u) + Math.sin(u * 3) * 10]; }
function drawPlane(x, y, k, mirror = false) {
  g.save(); g.translate(x, y); g.scale(k * (mirror ? 1 : 1), k * (mirror ? -1 : 1)); g.rotate(-.12);
  const body = '#f6e8f2', shade = '#c8b0d4';
  g.fillStyle = shade; g.beginPath(); g.moveTo(-6, 0); g.lineTo(18, -48); g.lineTo(30, -48); g.lineTo(16, 0); g.lineTo(30, 48); g.lineTo(18, 48); g.closePath(); g.fill();   // wings
  g.beginPath(); g.moveTo(40, 0); g.lineTo(52, -16); g.lineTo(58, -16); g.lineTo(52, 0); g.lineTo(58, 16); g.lineTo(52, 16); g.closePath(); g.fill();   // tail
  g.fillStyle = body; g.beginPath(); g.ellipse(14, 0, 46, 7.5, 0, 0, Math.PI * 2); g.fill();   // body
  g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(4, -2, 30, 3, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = shade; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(14, sd * 22, 6, 3.2, 0, 0, Math.PI * 2); g.fill(); }   // engines
  g.restore();
}
function planeLights(x, y, k, on) {
  const pts = [[27 * k, -48 * k, '#ff4040'], [27 * k, 48 * k, '#40ff80'], [58 * k, 0, '#ffffff']];
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const [dx, dy, c] of pts) { const r = (on ? 26 : 9) * k + 3; const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); }
  g.restore();
}

// ------------------------------------------------------------------ the loop
let time = 0;
function step(dt) {
  time += dt; patience += dt;
  if (hush > 0 && (hush -= dt) <= 0) quiet();
  on_(dt);
  for (const r of rings) r.t += dt; for (const d of drops) { d.t += dt; d.vy += 700 * dt; d.x += d.vx * dt; d.y += d.vy * dt; }
  while (drops.length && drops[0].t > 1.2) drops.shift();
  if (S.fly > 0 && S.fly < 1) { const [px, py] = planeAt(); trail.push([px + 50, py]); if (trail.length > 160) trail.shift(); }
  S.bell = Math.max(0, S.bell - dt);
  if ((dripT -= dt) < 0) { dripT = R(.8, 1.8); const pd = P.puddles[Math.floor(R(0, 3))]; const c = centre(pd); ripple(c[0] + R(-40, 40), c[1] + R(-6, 6), .35); }
  if (auto && !tale && !over && time > 2) begin();
  if (auto && goal && patience > 1.4) goal = null;
  let gl = goal && patience > wait ? goal() : (!tale && !over && time > 1.2 ? girlTop() : null);
  const rd = ringD || 84; if (gl) gl = [clamp(gl[0], rd / 2 + 6, W - rd / 2 - 6), clamp(gl[1], rd / 2 + 6, H - rd / 2 - 6)];
  mark.classList.toggle('on', !!gl); if (gl) { mark.style.transform = `translate(${gl[0]}px,${gl[1]}px)`; mark.style.setProperty('--d', (ringD || 84) + 'px'); }
  sound.play();
}
let dripT = 0;
const centre = (poly) => { let x = 0, y = 0; for (const p of poly) { x += p[0]; y += p[1]; } return [x / poly.length, y / poly.length]; };
function girlFeet() { const h = P.hopAt, i = ease(S.into); const a = [mix(P.girl[0], h[0], i), mix(P.girl[1], h[1], i), mix(P.girl[2], h[2], i)], b = P.meetGirl, k = ease(S.run); return [mix(a[0], b[0], k), mix(a[1], b[1], k) - Math.abs(Math.sin(Math.PI * S.hop)) * 90 - (S.run > 0 && S.run < 1 ? Math.abs(Math.sin(S.run * 18)) * 20 : 0), mix(a[2], b[2], k)]; }
function dadAt() { const a = P.far, b = P.meetDad, k = ease(S.come); return [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]; }

function draw() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  g.drawImage(P.img, ox, oy, P.img.width * s, P.img.height * s);
  // dusk deepens: a cool veil over everything, then the lights are added on top
  const veil = .18 + .34 * S.dark + .2 * S.night; g.fillStyle = `rgba(36,24,70,${veil})`; g.fillRect(0, 0, W, H);
  // stars once it is night
  if (S.night > 0) { g.save(); g.globalCompositeOperation = 'lighter'; for (const st of stars) { const a = S.night * (.5 + .5 * Math.sin(time * 2 + st.p)); g.fillStyle = `rgba(255,248,220,${a})`; g.beginPath(); g.arc(st.x * W, Y(P.sky[0] - 120) + st.y * (Y(P.sky[1] + 120) - Y(P.sky[0] - 120)), st.r, 0, 7); g.fill(); } g.restore(); }
  // the plane's trail, pink in the last light
  if (trail.length > 2) { g.save(); g.lineCap = 'round'; for (let i = 1; i < trail.length; i++) { const a = i / trail.length; g.strokeStyle = `rgba(255,220,236,${a * .5 * (1 - S.night)})`; g.lineWidth = (3 + a * 3) * s * 1.4; g.beginPath(); g.moveTo(X(trail[i - 1][0]), Y(trail[i - 1][1])); g.lineTo(X(trail[i][0]), Y(trail[i][1])); g.stroke(); } g.restore(); }
  // the plane
  if (S.fly > 0 && S.fly < 1) { const [px, py] = planeAt(); const k = P.plane / 100 * s; drawPlane(X(px), Y(py), k); const flash = S.blink > 0 && Math.sin(time * 9) > 0; planeLights(X(px), Y(py), k * (flash ? 2.2 : 1), flash || (S.blink <= 0 && Math.sin(time * 4) > .6)); if (flash) { g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,250,220,.8)'; g.lineWidth = 3; g.beginPath(); g.arc(X(px + 20), Y(py), 70 * k + 20 * Math.sin(time * 9), 0, 7); g.stroke(); g.restore(); } }
  // street lamps: a glow at the shade, a cone of light, a warm pool on the wet road
  g.save(); g.globalCompositeOperation = 'lighter';
  P.lamps.forEach(([lx, ly, w], i) => {
    const on = i ? S.lamp1 : S.lamp0; if (on <= 0) return; const fl = on * (.92 + .08 * Math.sin(time * 9 + i * 3));
    const x = X(lx), y = Y(ly + w * .08), r = w * s * 1.4;
    let gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,236,170,${fl})`); gr.addColorStop(.25, `rgba(255,190,110,${.55 * fl})`); gr.addColorStop(1, 'rgba(255,160,80,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    const ground = Y(ly + w * (i ? 7.5 : 7)); gr = g.createLinearGradient(0, y, 0, ground); gr.addColorStop(0, `rgba(255,200,120,${.28 * fl})`); gr.addColorStop(1, 'rgba(255,180,100,0)'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(x - w * s * .4, y); g.lineTo(x + w * s * .4, y); g.lineTo(x + w * s * 2.2, ground); g.lineTo(x - w * s * 2.2, ground); g.closePath(); g.fill();
    gr = g.createRadialGradient(x, ground, 0, x, ground, w * s * 2.6); gr.addColorStop(0, `rgba(255,190,110,${.35 * fl})`); gr.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = gr; g.save(); g.translate(x, ground); g.scale(1, .3); g.beginPath(); g.arc(0, 0, w * s * 2.6, 0, 7); g.fill(); g.restore();
  });
  g.restore();
  // the puddles: rings, and whatever is bright above them shows in them
  for (const pd of P.puddles) {
    const path = new Path2D(); pd.forEach(([x, y], i) => (i ? path.lineTo(X(x), Y(y)) : path.moveTo(X(x), Y(y)))); path.closePath();
    g.save(); g.clip(path);
    g.globalCompositeOperation = 'lighter';
    const [cx, cy] = centre(pd);
    P.lamps.forEach(([lx], i) => { const on = i ? S.lamp1 : S.lamp0; if (on <= 0) return; const gr = g.createRadialGradient(X(lx), Y(cy), 0, X(lx), Y(cy), 90 * s * 2); gr.addColorStop(0, `rgba(255,200,120,${.5 * on})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); });
    if (S.fly > 0 && S.fly < 1) { const [px] = planeAt(); g.globalAlpha = .55; g.globalCompositeOperation = 'source-over'; drawPlane(X(px), Y(cy + 6), P.plane / 100 * s * .6, true); g.globalAlpha = 1; g.globalCompositeOperation = 'lighter'; }
    if (S.come > 0 || S.dad > 0) { const [dx] = dadAt(); const gr = g.createRadialGradient(X(dx), Y(cy), 0, X(dx), Y(cy), 60 * s * 2); gr.addColorStop(0, `rgba(255,240,190,${.5 * S.dad})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    g.globalCompositeOperation = 'source-over';
    g.restore();
  }
  for (const r of rings) { const k = r.t / 1.6; if (k > 1) continue; g.strokeStyle = `rgba(255,240,250,${(1 - k) * .7})`; g.lineWidth = 2 * (1 - k) + .6; g.beginPath(); g.ellipse(X(r.x), Y(r.y), (20 + k * 120) * s * 1.5 * r.big, (5 + k * 30) * s * 1.5 * r.big, 0, 0, Math.PI * 2); g.stroke(); }
  // the cat on the wall
  { const [cx, cy, k] = P.cat; const img = S.cat > 0 ? catB : catA; const w = img.width * k * s, h = img.height * k * s; g.drawImage(img, X(cx) - w * .5, Y(cy) - h * (348 / 352), w, h); }
  // Dad on his bicycle: first only a lamp at the far end, then coming closer
  if (S.dad > 0) {
    const [dx, dy, k] = dadAt(); const w = bike.width * k * s, h = bike.height * k * s; const bx = X(dx), by = Y(dy) + Math.sin(time * 9) * (S.come > 0 && S.come < 1 ? 1.5 : 0);
    g.globalAlpha = clamp(S.dad * 1.4 - .2); g.drawImage(bike, bx - w * (62 / 128), by - h * (301 / 304), w, h); g.globalAlpha = 1;
    const lx = bx + (64 - 62) * k * s, ly = by - (301 - 154) * k * s; g.save(); g.globalCompositeOperation = 'lighter'; const r = (30 + 40 * k) * s * 1.6 * (1 + .25 * Math.sin(time * 5) * (1 - S.come)); const gr = g.createRadialGradient(lx, ly, 0, lx, ly, r); gr.addColorStop(0, `rgba(255,250,220,${S.dad})`); gr.addColorStop(.3, `rgba(255,230,160,${.5 * S.dad})`); gr.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = gr; g.beginPath(); g.arc(lx, ly, r, 0, 7); g.fill(); g.restore();
  }
  // 小桃
  { const [gx, gy, k] = girlFeet(); const img = S.wave > 0 && Math.sin(time * 7) > -.3 ? girlB : girlA; const w = img.width * k * s, h = img.height * k * s;
    if (S.hop > 0 && S.hop < 1) { const bx = mix(P.girl[0], P.hopAt[0], ease(S.into)), by = mix(P.girl[1], P.hopAt[1], ease(S.into)); g.fillStyle = 'rgba(20,10,40,.25)'; g.beginPath(); g.ellipse(X(bx), Y(by), w * .3, w * .07, 0, 0, 7); g.fill(); }
    g.drawImage(img, X(gx) - w * .5, Y(gy) - h * (604 / 608), w, h); }
  // splashes
  g.fillStyle = 'rgba(240,230,255,.8)'; for (const d of drops) { g.globalAlpha = clamp(1 - d.t / 1.2); g.beginPath(); g.arc(X(d.x), Y(d.y), 2.5 * s * 1.6, 0, 7); g.fill(); } g.globalAlpha = 1;
}

// ------------------------------------------------------------------ the story
const $ = (id) => document.getElementById(id);
const line = $('say'); let hush = 0;
function say(text, sec = 0) { line.textContent = text; line.classList.add('on'); hush = sec; }
const quiet = () => line.classList.remove('on');
let tale = null, rest = null, over = false, rounds = 0;
let goal = null, patience = 0, wait = .6, ringD = 84;
function* press(spot, d = 84, w = .8) { goal = spot; ringD = d; patience = 0; wait = w; yield () => !goal; sound.pop(); }
function* tween(T, f) { let t = 0, was = time; while (t < 1) { t = Math.min(1, t + (time - was) / T); was = time; f(t); yield .001; } }
const girlTop = () => { const [x, y, k] = girlFeet(); return [X(x), Y(y - 608 * k * .5)]; };
function* tell() {
  over = false; const again = rounds++ > 0; const skip = again ? 0 : +(Q.get('act') || 0);
  $('title').classList.add('gone'); goal = null; Object.assign(S, S0()); trail.length = 0;
  sound.song(1);
  if (skip >= 1) { S.dark = .5; S.lamp0 = 1; S.lamp1 = 1; sound.song(2); }
  if (skip >= 2) { S.cat = 1; sound.song(3); }
  if (skip < 1) {
    say('雨停了，小巷里湿漉漉的。'); yield 2.8;
    say('小桃穿着黄雨衣，在巷口等爸爸下班。'); yield* tween(3.0, (t) => { S.dark = t * .5; });
    say('天快黑了。点点路灯。'); yield* press(() => at(P.lamps[0]), 96);
    sound.lamp(); yield* tween(.6, (t) => { S.lamp0 = t; }); say('路灯亮了，一盏，'); yield .6; sound.lamp(true); yield* tween(.6, (t) => { S.lamp1 = t; }); sound.song(2); say('路灯亮了，一盏，两盏。'); yield 2.2;
    say('点点水洼，跳一跳！'); yield* press(() => at(P.hop), 96);
    sound.hop(); yield* tween(.7, (t) => { S.hop = t; S.into = t; }); S.hop = 0; sound.splash(); const [hx, hy] = P.hopAt; splash(hx, hy - 10);
    say('啪嗒！水里的晚霞晃起来了。'); for (let k = 0; k < 6; k++) { ripple(hx + (k % 2 ? 30 : -20), hy - 4, 1.3 + k * .15); yield .5; }
  }
  if (skip < 2) {
    say('墙头上，有谁在睡觉？点点它。'); yield* press(() => at(P.cat), 96);
    sound.meow(); S.cat = .01; yield* tween(2.2, (t) => { S.cat = Math.min(.99, t); }); S.cat = 1; sound.song(3); say('喵——小猫醒了，伸了个大懒腰。'); yield 2.4;
  }
  say('嗡……天上有声音。'); sound.plane(); yield* tween(2.2, (t) => { S.fly = t * .32; });
  say('是飞机！点点它，跟它打招呼。'); goal = () => { const [x, y] = planeAt(); return [X(x + 20), Y(y)]; }; ringD = 96; patience = 0; wait = .3;
  let held = 0; while (goal) { S.fly = Math.min(.5, S.fly + .001 * (1 - held)); held = S.fly >= .5 ? 1 : 0; yield .001; } sound.pop();
  S.wave = 3.2; sound.giggle(); say('小桃挥挥手。'); yield 1.0; S.blink = 2.2; sound.blink(); say('飞机眨眨灯：你好呀！'); yield* tween(2.4, (t) => { S.fly = .5 + t * .14; S.blink = Math.max(0, 2.2 - t * 2.4); S.wave = Math.max(0, 3.2 - t * 3.2); });
  sound.song(4); yield* tween(3.0, (t) => { S.fly = .64 + t * .36; S.dark = .5 + t * .3; }); S.fly = 1;
  say('巷子尽头，亮起一盏小灯。点点它。'); yield* tween(1.2, (t) => { S.dad = t; });
  yield* press(() => { const [x, y, k] = dadAt(); return [X(x), Y(y - 150 * k)]; }, 84);
  sound.bell(); S.bell = 1; say('叮铃铃——是爸爸！'); yield* tween(3.2, (t) => { S.come = t; }); sound.bell();
  say('点点小桃，跑过去吧！'); yield* press(girlTop, 110);
  sound.steps(); yield* tween(1.8, (t) => { S.run = t; }); S.wave = 2.4; sound.giggle(); say('爸爸回来啦。我们回家吧！'); yield 3.0;
  sound.song(1, true); yield* tween(3.0, (t) => { S.night = t; S.lamp0 = 1; }); sound.chime(); say('晚安，小巷。'); yield 2.4;
  sound.song(0); over = true; yield .4; $('again').hidden = false;
}
const begin = () => { tale = tell(); rest = null; };
function on_(dt) { if (!tale) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tale.next(); if (r.done) tale = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); begin(); });
const mark = $('ring');

// ------------------------------------------------------------------ a finger
canvas.addEventListener('pointerup', (ev) => tap(ev.clientX, ev.clientY));
function tap(cx, cy) {
  if (!tale && !over) { begin(); return; }
  const near = Math.max(64, Math.min(W, H) * .16); const far = (p) => Math.hypot(cx - p[0], cy - p[1]);
  if (goal && far(goal()) < near) { goal = null; return; }
  if (far(girlTop()) < near) { sound.giggle(); S.wave = 1.2; return; }
  if (far(at(P.cat)) < near * .8) { sound.meow(); return; }
  for (const [i, l] of P.lamps.entries()) if ((i ? S.lamp1 : S.lamp0) > .5 && far(at(l)) < near * .7) { sound.lamp(i > 0); return; }
  for (const pd of P.puddles) { const path = new Path2D(); pd.forEach(([x, y], i) => (i ? path.lineTo(X(x), Y(y)) : path.moveTo(X(x), Y(y)))); path.closePath(); if (g.isPointInPath(path, cx * dpr, cy * dpr)) { ripple((cx - ox) / s, (cy - oy) / s, 1); sound.plip(); return; } }
}
const button = $('note'); let offNow = false; function toggle() { offNow = !offNow; sound.wake(); sound.mute(offNow); button.classList.toggle('off', offNow); button.setAttribute('aria-pressed', String(!offNow)); } button.addEventListener('click', toggle);
if (Q.has('mute')) toggle();
addEventListener('keydown', (ev) => { if (ev.code === 'KeyM' && !ev.repeat) toggle(); if ((ev.code === 'Space' || ev.code === 'Enter') && !ev.repeat && document.activeElement?.tagName !== 'BUTTON') { sound.wake(); if (!tale && !over) begin(); else goal = null; } });

let last = performance.now();
function frame(t) { const dt = Math.min(.05, (t - last) / 1000); last = t; step(dt); draw(); if (!STILL) requestAnimationFrame(frame); }
await document.fonts.load('24px Book', '巷').catch(() => {});
if (STILL) { for (let i = 0; i < 40; i++) step(1 / 30); ready = true; draw(); }
else requestAnimationFrame(frame);
window.__WALK__ = {
  step, draw, begin, sound, S,
  get goal() { return goal && patience > wait ? goal() : null; },
  get over() { return over; }, get said() { return line.classList.contains('on') ? line.textContent : ''; },
};
