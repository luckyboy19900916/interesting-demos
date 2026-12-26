// Canvas coordinates are logical pixels. The same draw functions run in the browser and the local renderer.
const clamp = (n, a, b) => Math.max(a, Math.min(n, b));
const mix = (a, b, t) => a + (b - a) * t;
const tau = 2 * Math.PI;
const uiFont = '"Avenir Next", "PingFang SC", "Heiti SC", "Microsoft YaHei", sans-serif';
const printFont = 'Georgia, "Songti SC", "STSong", serif';
function box(c, x, y, w, h, r, fill, edge, line = 1) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (edge) { c.strokeStyle = edge; c.lineWidth = line; c.stroke(); }
}
function oval(c, x, y, rx, ry, fill, edge, line = 1) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, tau);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (edge) { c.strokeStyle = edge; c.lineWidth = line; c.stroke(); }
}
function path(c, points, stroke, width = 1, fill) {
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i+1]);
  if (fill) { c.closePath(); c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}
function label(c, value, x, y, size, color, weight = 500, align = 'left', family = uiFont) {
  c.fillStyle = color;
  c.font = weight + ' ' + size + 'px ' + family;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillText(value, x, y);
}
function ramp(c, y, h, stops) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  stops.forEach((col, i) => g.addColorStop(i / (stops.length - 1), col));
  return g;
}
function sceneWidth(wrap){
  if(!document.body.matches('.solo,.dedicated')){
    // A height-limited canvas on a desktop still uses landscape controls.
    return window.innerWidth>965&&wrap.closest('.adaptive')?Math.max(660,wrap.clientWidth):wrap.clientWidth;
  }
  // A wide canvas still fits a short phone in landscape.
  return window.innerWidth>window.innerHeight&&window.innerHeight<500?Math.max(660,window.innerWidth):window.innerWidth;
}
function mount(canvas, scene) {
  const c = canvas.getContext('2d');
  const live = document.getElementById('live');
  let frame, prev, message = '', moved = false;
  function paint() {
    moved = false;
    c.setTransform(canvas.width / scene.w, 0, 0, canvas.height / scene.h, 0, 0);
    c.lineJoin = c.lineCap = 'round';
    scene.draw(c);
    const next = scene.describe();
    if (next !== message) { live.textContent = message = next; }
  }
  const detach=scene.attach?.(canvas,paint);
  function resize() {
    const wrap = canvas.parentElement;
    scene.resize?.(sceneWidth(wrap));
    wrap.style.setProperty('--ratio',scene.w / scene.h);
    const width=wrap.clientWidth;
    if(!width)return;
    canvas.style.aspectRatio = scene.w + ' / ' + scene.h;
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(width * dpr * scene.h / scene.w);
    paint();
  }
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas.parentElement);
  resize();
  const point = e => {
    const r = canvas.getBoundingClientRect();
    return {id:e.pointerId, shift:e.shiftKey, x:(e.clientX - r.left) * scene.w / r.width, y:(e.clientY - r.top) * scene.h / r.height};
  };
  const events = new AbortController();
  const listen = (el, type, fn) => el.addEventListener(type, fn, {signal:events.signal});
  listen(canvas, 'pointerdown', e => {
    canvas.focus({preventScroll:true});
    canvas.setPointerCapture(e.pointerId);
    scene.down(point(e));
    paint();
  });
  // Deliver every sample, but draw the latest pose once per display frame.
  listen(canvas, 'pointermove', e => {
    if (canvas.hasPointerCapture(e.pointerId)) { scene.move(point(e)); moved = true; }
    else if (scene.hover && e.pointerType==='mouse') {scene.hover(point(e));moved=true;}
  });
  if (scene.hover) listen(canvas,'pointerleave',()=>{scene.hover(null);paint();});
  for (const type of ['pointerup', 'pointercancel']) listen(canvas, type, e => {
    scene.up(point(e), type === 'pointercancel');
    paint();
  });
  listen(canvas, 'keydown', e => {
    if (scene.key(e.key, e.repeat, e)) { e.preventDefault(); paint(); }
  });
  listen(canvas, 'keyup', e => scene.release?.(e.key));
  const freeze = () => { prev = undefined; scene.blur(); paint(); };
  listen(window, 'resize', resize);
  listen(window, 'blur', freeze);
  listen(document, 'visibilitychange', () => { if (document.hidden) freeze(); });
  function loop(t) {
    const dt = prev === undefined ? 0 : Math.min(.08, (t - prev) / 1000);
    prev = t;
    if (!document.hidden && (scene.tick(dt) || moved)) paint();
    frame = requestAnimationFrame(loop);
  }
  frame = requestAnimationFrame(loop);
  return () => { detach?.(); events.abort(); watcher.disconnect(); cancelAnimationFrame(frame); };
}
