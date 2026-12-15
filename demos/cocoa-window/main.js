'use strict';

const params = new URLSearchParams(location.search);
const flag = name => params.get(name) === '1';
const still = flag('still');
const auto = flag('auto');
// 录屏器在每个光圈处停下来截图，再推进 30 帧。正常演示多留些时间看提示。
const cueDuration = still ? 1 : 2.5;
const byId = id => document.getElementById(id);
const canvas = byId('c'), title = byId('title'), say = byId('say');
const begin = byId('begin');
const ring = byId('ring'), note = byId('note'), again = byId('again');
const scene = createWindowScene(canvas, flag('smooth'));

// 每段从上一次点按的回应开始。停在光圈处，直到下一次点按。
const steps = [
  { prompt:'点点小熊的红杯子。', lines:[[2.7,'对面的小窗里，\n也有人在看雪吗？']] },
  { prompt:'点点白雾，画一颗心。', lines:[[0,'呼，热气爬上了玻璃。'],[3.25,'小熊伸出一只爪子。']] },
  { prompt:'再点一下，画另一半。', lines:[[0,'吱呀，弯了一个弯。'],[2.35,'咦，只有半颗心。']] },
  { prompt:'点亮街灯吧。', lines:[[0,'再画一个弯。'],[2.2,'一颗心，画好啦！']] },
  { prompt:'点点对面的小窗。', lines:[[0,'啪嗒！'],[2,'雪地变成了金黄色。']] },
  { prompt:'点点心尖，敲敲玻璃。', lines:[[0,'小兔探出头来。'],[2.35,'它在跟小熊招手呢。']] },
  { lines:[[0,'笃，笃。'],[2,'笃，笃。小兔也敲了两下。'],[5,'大心里，\n亮起一颗小小的心。'],[8.5,'晚安，窗那边的朋友。']] },
];
let step, age, time, lastFrame, ready = false;
let muted = flag('mute');
const wait = () => step === 0 ? 5.5 : 5;
const waiting = () => step < 6 && age >= wait();
const goal = () => ready && waiting() ? scene.target(step) : null;
const over = () => step === 6 && age >= 12;
function start(act) {
  step = act - 1;
  time = 0;
  age = step === 0 ? 0 : step === 6 ? 9 : wait();
  scene.reset();
  sound.song(step);
}

function captions() {
  const part = steps[step];
  const cover = step === 0 && age < 2.45;
  title.classList.toggle('gone', !cover);
  document.body.classList.toggle('cover', cover);
  begin.hidden = !cover;
  again.hidden = !over();
  let line = '', until = wait();
  if (waiting()) {
    line = part.prompt;
    until = Infinity;
  } else if (!cover) {
    until = step === 6 ? Infinity : wait();
    for (const [at, text] of part.lines) {
      if (at > age) { until = at; break; }
      line = text;
    }
  }
  if (line && say.textContent !== line) say.textContent = line;
  say.classList.toggle('on', !!line && age < until - .5);
  // 封面借用红杯光圈，不给录屏接口增加第七个等待点。
  const point = cover ? scene.target(0) : goal();
  ring.hidden = !point;
  if (point) {
    const [x,y] = point;
    ring.style.left = x + 'px';
    ring.style.top = y + 'px';
    ring.classList.toggle('call', age > wait() + 5);
  }
}
function draw() {
  if (!ready) return;
  scene.draw(step, age, time, waiting() ? age - wait() : 0);
}
function advance() {
  step++;
  age = 0;
  sound.song(step);
  sound.action(step);
}
// dt 以秒计。时间跨过光圈时把剩余部分带入下一段，低帧率时也不延长停顿。
function stepTime(dt) {
  if (!ready || !Number.isFinite(dt) || dt < 0) return;
  time += dt;
  age += dt;
  while (auto && step < 6 && age + 1e-9 >= wait() + cueDuration) {
    const rest = age - wait() - cueDuration;
    advance();
    age = Math.max(0,rest);
  }
  captions();
  sound.tick(step === 6 ? age : 0);
}
function frame(now) {
  if (!document.hidden) {
    stepTime(lastFrame == null ? 0 : (now-lastFrame)/1000);
    lastFrame = now;
    draw();
  }
  requestAnimationFrame(frame);
}

function tap(x,y) {
  if (!ready || still) return;
  sound.wake();
  // 封面上也可以直接点杯子。别处的轻触只留下涟漪。
  if (waiting() || step === 0) {
    const [u,v] = scene.target(step);
    const dx = Math.abs(x-u), dy = Math.abs(y-v);
    const radius = Math.max(40, scene.scale * (step === 0 ? 65 : 75));
    // 杯身中央的 54 × 54 始终可点。外围遇到小熊时优先和小熊互动。
    const cup = step === 0 && dx <= 27 && dy <= 27;
    if (cup || (Math.hypot(dx,dy) <= radius && !scene.onBear(x,y))) {
      advance();
      captions();
      draw();
      return;
    }
  }
  const bear = scene.touch(x,y,time);
  sound.touch(bear);
}
canvas.addEventListener('pointerup', e => {
  if (e.isPrimary && e.button === 0) tap(e.clientX, e.clientY-canvas.getBoundingClientRect().top);
});
function toggle() {
  muted = !muted;
  sound.mute(muted);
  if (!muted && !still) sound.wake();
  note.setAttribute('aria-pressed', String(!muted));
}
note.addEventListener('click', toggle);
begin.addEventListener('click', () => {
  if (!ready || still || step !== 0) return;
  age = wait();
  captions();
  draw();
});
again.addEventListener('click', () => {
  sound.wake();
  start(1);
  captions();
  draw();
});
window.addEventListener('keydown', e => {
  if (e.repeat || !ready) return;
  if (e.code === 'KeyM') toggle();
  if (e.code === 'Space' || e.code === 'Enter') {
    if (document.activeElement === begin || (e.code === 'Enter' && document.activeElement === note)) return;
    e.preventDefault();
    if (still) return;
    if (over()) again.click();
    else if (waiting() || step === 0) tap(...scene.target(step));
  }
});
document.addEventListener('visibilitychange', () => { lastFrame = null; });
document.body.classList.toggle('still', still);
sound.mute(muted);
note.setAttribute('aria-pressed', String(!muted));
const walk = {
  step: stepTime,
  draw,
  get goal() { return goal(); },
  get said() { return say.classList.contains('on') ? say.textContent : ''; },
  get over() { return ready && over(); }
};

const portrait = new Image(), landscape = new Image();
function resize() {
  const wide = canvas.clientWidth > canvas.clientHeight;
  const art = wide ? landscape : portrait;
  if (!art.complete || !art.naturalWidth) return;
  scene.resize(art,wide);
  const [x,y] = scene.target(0);
  document.body.style.setProperty('--below-cup', (canvas.clientHeight-y)+'px');
  begin.style.left = x+'px';
  begin.style.top = y+'px';
  if (!ready) {
    const act = Number(params.get('act'));
    start(Number.isInteger(act) && act >= 1 && act <= 7 ? act : 1);
    ready = true;
    window.__WALK__ = walk;
    if (!still) requestAnimationFrame(frame);
  }
  captions();
  draw();
}
portrait.onload = landscape.onload = resize;
window.addEventListener('resize',resize);
portrait.src = './art/window.png';
landscape.src = './art/window-wide.png';
