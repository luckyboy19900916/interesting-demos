// 《红叶找春天》 - a four-season pop-up book for small readers.
// The paper world (engine/) is Papertrails by Shikhar, MIT. This file runs the story on top of it.
// URL: ?chapter=1..4  ?auto=1 (walks by itself, through real pointer events)  ?mute=1  ?quality=low|med|high
import * as THREE from 'three';
import { CONFIG, QUALITY } from '../engine/core/config.js';
import { bus } from '../engine/core/events.js';
import { state } from '../engine/core/state.js';
import { createLoop } from '../engine/core/loop.js';
import { loadAssets } from '../engine/assets/loader.js';
import { createWFC } from '../engine/world/wfc.js';
import { createWorld } from '../engine/world/world.js';
import { createTraveller } from '../engine/player/traveller.js';
import { createControls } from '../engine/player/controls.js';
import { createFollowCamera } from '../engine/camera/follow.js';
import { createRenderer } from '../engine/render/renderer.js';
import { createLights } from '../engine/render/lights.js';
import { createPost } from '../engine/render/post.js';
import { createMaterials } from '../engine/render/materials.js';
import { createPaperAudio } from '../engine/audio/paper.js';
import { createMusic } from '../engine/audio/music.js';
import { createDayNight } from '../engine/render/daynight.js';
import { createLife } from '../engine/life/life.js';
import { createAnimals } from '../engine/life/animals.js';
import { createProgress } from '../engine/game/progress.js';
import { createLanterns } from '../engine/game/lanterns.js';
import { loadCards } from './cards.js';
import { createLeaf } from './leaf.js';
import { SEED, TILES, CHAPTERS } from './chapters.js';

const params = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
const phone = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
const quality = QUALITY[params.get('quality')] ? params.get('quality') : phone ? 'low' : 'med';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (phone) Object.assign(QUALITY.low, { maxDpr: 1.5, msaa: 2, anisotropy: 4 });
CONFIG.player.speed = 1.4;
CONFIG.game.lanterns.catchRadius = 1.1;
state.seed = SEED;
state.quality = quality;
state.hush = true; // the book opens flat

async function boot() {
  const canvas = $('book');
  const scene = new THREE.Scene();
  const { renderer } = createRenderer({ canvas, quality });
  const materials = createMaterials({ quality });
  const assets = await loadAssets({ materials, renderer, quality });
  materials.setTextures(assets.textures);
  const lights = createLights({ scene, quality });
  const wfc = createWFC({ seed: SEED });
  for (const fn of ['get', 'peek']) {
    const base = wfc[fn].bind(wfc);
    wfc[fn] = (x, z) => { const c = base(x, z); const t = c && TILES[x + ',' + z]; if (!t) return c; const [id, rot] = t.split(':'); return { ...c, tileId: id, model: id, rot: rot === undefined ? c.rot : +rot }; };
  }
  const world = createWorld({ scene, assets, wfc, materials, quality });
  const traveller = createTraveller({ scene, assets, world, materials });
  const follow = createFollowCamera({ aspect: innerWidth / Math.max(1, innerHeight) });
  const controls = createControls({ domElement: canvas, camera: follow.camera, traveller });
  const post = createPost({ renderer, scene, camera: follow.camera, quality });
  const audio = createPaperAudio({ muted: params.get('mute') === '1' });
  const music = createMusic({ audio });
  const daynight = createDayNight({ scene });
  const life = createLife({ scene, assets, wfc, world, daynight, camera: follow.camera, quality, seed: SEED });
  const animals = createAnimals({ scene, renderer, world, wfc, traveller, daynight, assets, seed: SEED, quality });
  const progress = createProgress({ seed: SEED, persist: false });
  const game = { armed: true };
  const lanterns = createLanterns({ scene, world, wfc, traveller, follow, progress, assets, life, daynight, music, game });
  const cards = await loadCards({ scene, renderer });
  const leaf = createLeaf({ cards, ground: (x, z) => world.heightAt(x, z) || 0 });
  const star = cards.make('star', 0.3, { middle: true, glow: true });
  star.mesh.material.emissiveIntensity = 0.5;
  const hint = cards.make('star', 0.26, { middle: true, glow: true });
  hint.mesh.material.emissiveIntensity = 0.3;

  // one shared depth material for the engine's plain meshes (see Papertrails' main.js): no per-frame program churn
  const plainDepth = new THREE.MeshDepthMaterial();
  scene.traverse((o) => { if (o.isMesh && !o.isBatchedMesh && !o.isInstancedMesh && o.castShadow && !o.customDepthMaterial) o.customDepthMaterial = plainDepth; });

  // ---- framing ---------------------------------------------------------------------------------------------
  let dpr = Math.min(devicePixelRatio || 1, QUALITY[quality].maxDpr);
  const base = { distance: CONFIG.camera.distance, screenUp: CONFIG.camera.screenUp };
  let shot = null; // { from, to, t, dur }: the closing pull-back
  function resize() {
    const w = Math.max(1, innerWidth); const h = Math.max(1, innerHeight);
    const tall = w / h < 0.8;
    CONFIG.camera.distance = tall ? 12.6 : base.distance;
    CONFIG.camera.screenUp = tall ? 0.95 : base.screenUp;
    if (!shot) follow.setPose(null);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    follow.setAspect(w / h); post.setSize(w, h);
    bus.emit('resize', { width: w, height: h, dpr });
  }
  addEventListener('resize', resize);

  // a phone that cannot keep up gets a softer picture instead of a slow one
  let slowN = 0; let slowT = 0;
  function watchSpeed(ms) {
    if (ms > 250 || params.has('auto')) return;
    slowT += ms; slowN++;
    if (slowN < 90) return;
    const avg = slowT / slowN; slowN = slowT = 0;
    if (avg > 27 && dpr > 0.8) { dpr = Math.max(0.8, dpr - 0.25); resize(); }
  }

  // ---- the story's tools -------------------------------------------------------------------------------------
  const waits = []; // { fn, done }
  const until = (fn) => new Promise((done) => waits.push({ fn, done }));
  const wait = (sec) => { let t = 0; return until((dt) => (t += dt) >= sec); };
  let free = false; // may the reader walk?
  let target = null;
  const me = () => ({ x: traveller.position.x, z: traveller.position.z });
  const dist = (x, z) => Math.hypot(traveller.position.x - x, traveller.position.z - z);
  const sayEl = $('say'); const slip = sayEl.firstElementChild;
  let lineNow = ''; let lineT = null;
  function line(text) {
    if (text === lineNow) return;
    lineNow = text; clearTimeout(lineT);
    const open = () => { slip.textContent = text; sayEl.classList.add('on'); };
    if (sayEl.classList.contains('on')) { sayEl.classList.remove('on'); if (text) lineT = setTimeout(open, 260); } else if (text) open();
  }
  let props = []; // cards of the running chapter
  const tools = {
    leaf, star, me, until, wait, line,
    say(text, sec) { line(text); return wait(sec ?? 1.5 + text.length * 0.13); },
    goal(x, z) { target = x === undefined ? null : { x, z }; },
    async near(x, z, r = 0.7) { target = { x, z }; await Promise.all([until(() => dist(x, z) < r), wait(1.8)]); target = null; }, // never so quick that a line goes unread
    /** Resolves with the index of the first spot the reader reaches. */
    async first(spots, r) {
      let k = -1;
      await until(() => {
        let best = 1e9;
        spots.forEach(([x, z], i) => { const d = dist(x, z); if (d < r) k = i; if (d < best) { best = d; target = { x, z }; } });
        return k >= 0;
      });
      target = null;
      return k;
    },
    /** The nearest unlit lamp of the road (a lamp only exists once its tile stands). */
    async lamp() {
      let hit = null;
      await until(() => {
        let best = 1e9;
        for (const l of lanterns.lamps()) if (!l.lit && Math.abs(l.x - CHAPTERS[n].start[0]) < 2) { const d = dist(l.x, l.z); if (d < best) { best = d; hit = l; } }
        return hit !== null;
      });
      return hit;
    },
    lit: () => progress.lanternCount(),
    card(name, h, o) { const c = cards.make(name, h, o); props.push(c); return c; },
    sound: (kind) => music.chime(kind),
    /** The leaf leaves over the top of the page. */
    async away() { const p = leaf.card.group.position; await wait(0.5); await leaf.to(p.x + 1.2, p.z - 7, { dur: 2.3, arc: 1.6, y: 2.6 }); leaf.card.show(false); await wait(0.5); },
    camera(to, dur) { shot = { from: { ...follow.pose }, to, t: 0, dur }; },
    tap: () => new Promise((done) => addEventListener('pointerup', done, { once: true })),
  };

  // A reader who stands around or wanders off gets a paper star, a few steps away on the side the story goes on.
  let lost = 0; let goal = null;
  function help(dt) {
    if (!free || !target || !goal || goal.x !== target.x || goal.z !== target.z) {
      goal = free && target ? { ...target } : null;
      lost = 0; hint.show(false); leaf.wave = false;
      return;
    }
    lost += dt;
    if (lost < 9) return;
    const d = dist(goal.x, goal.z); const k = Math.min(1, 1.9 / d);
    if (d < 3) { // it is right there: the leaf waves (a lamp already has its own star)
      hint.show(false);
      if (leaf.card.shown && Math.hypot(leaf.at.x - goal.x, leaf.at.z - goal.z) < 0.5) leaf.wave = true;
      if (leaf.wave || star.shown) return;
    }
    leaf.wave = false;
    const x = traveller.position.x + (goal.x - traveller.position.x) * k; const z = traveller.position.z + (goal.z - traveller.position.z) * k;
    if (!hint.shown) hint.at(x, z).show();
    const p = hint.group.position; const e = Math.min(1, dt * 3);
    p.x += (x - p.x) * e; p.z += (z - p.z) * e; p.y = (world.heightAt(p.x, p.z) || 0) + 0.55 + Math.sin(state.time * 3) * 0.06;
    hint.mesh.rotation.y = Math.sin(state.time * 2.2) * 0.9;
  }

  // ---- pages ---------------------------------------------------------------------------------------------------
  function setScene(ch) {
    for (const c of props) { c.snap(false); scene.remove(c.group); }
    props = [];
    leaf.card.snap(false); leaf.glow = ch.night ? 0.3 : 0; leaf.hover = 0.34; star.snap(false); hint.snap(false);
    progress.reset();
    shot = null; follow.setPose(null);
    daynight.grade.force(ch.biome); daynight.set(ch.night, true);
    traveller.teleport(ch.start[0], ch.start[1], 0, -1);
    controls.clearTarget();
    follow.snap(traveller);
  }
  let snapWanted = null; // resolves with a still of the finished frame
  const pageEl = $('turn'); const page = $('leaf-page');
  async function turnPage(ch) {
    free = false; target = null; line('');
    state.hush = true; // everything folds flat ...
    await wait(1.5);
    await new Promise((done) => { snapWanted = done; });
    pageEl.classList.add('on');
    page.style.transform = 'none'; page.style.opacity = '1'; page.style.filter = 'none';
    setScene(ch); // ... the next page is already lying underneath ...
    await wait(0.25);
    let k = 0;
    await until((dt) => {
      k = Math.min(1, k + dt / (still ? 0.5 : 1.25));
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      if (still) page.style.opacity = String(1 - e);
      else { page.style.transform = `rotateY(${-e * 97}deg) skewY(${-Math.sin(Math.PI * e) * 2.2}deg)`; page.style.filter = `brightness(${1 - 0.45 * Math.sin(Math.PI * Math.min(1, e * 0.9))})`; }
      return k >= 1;
    });
    pageEl.classList.remove('on');
    state.hush = false; // ... and stands up
    await wait(1.1);
    free = true;
  }

  // ---- one tick ----------------------------------------------------------------------------------------------
  const idle = { x: 0, z: 0 };
  const _right = new THREE.Vector3();
  function listen() {
    _right.setFromMatrixColumn(follow.camera.matrixWorld, 0);
    const l = Math.hypot(_right.x, _right.z) || 1;
    state.listener.rightX = _right.x / l; state.listener.rightZ = _right.z / l;
  }
  function update(dt) {
    state.time = loop.time; state.frame = loop.frame;
    const input = controls.getInput(dt) || idle;
    if (!free) controls.clearTarget();
    traveller.update(dt, free ? input : idle);
    const p = traveller.position; const t = state.traveller;
    t.x = p.x; t.y = p.y; t.z = p.z; t.dirX = traveller.moveDir.x; t.dirZ = traveller.moveDir.z; t.speed = traveller.speed;
    state.listener.x = p.x; state.listener.z = p.z; listen();
    world.update(dt, p, traveller.moveDir);
    if (shot) {
      shot.t = Math.min(1, shot.t + dt / shot.dur);
      const e = shot.t * shot.t * (3 - 2 * shot.t); const o = {};
      for (const k in shot.to) o[k] = shot.from[k] + (shot.to[k] - shot.from[k]) * e;
      follow.setPose(o);
    }
    follow.update(dt, traveller);
    daynight.update(dt);
    life.update(dt, p, follow.camera);
    animals.update(dt);
    lanterns.update(dt);
    lights.update(dt, traveller, follow.camera);
    materials.update(dt);
    leaf.update(dt); cards.update(dt);
    if (star.shown) star.mesh.rotation.y = Math.sin(state.time * 1.8) * 0.9;
    help(dt);
    if (auto) auto(dt);
    for (let i = waits.length - 1; i >= 0; i--) if (waits[i].fn(dt)) waits.splice(i, 1)[0].done();
  }
  let prev = 0;
  function render(dt) {
    if (window.__BOOK__ && window.__BOOK__.draw === false && !snapWanted) return; // tests: story without pictures
    post.setFocus(follow.focusPoint);
    post.render(dt);
    if (snapWanted) {
      page.width = canvas.width; page.height = canvas.height;
      page.getContext('2d').drawImage(canvas, 0, 0);
      const done = snapWanted; snapWanted = null; done();
    }
    const now = performance.now(); if (prev) watchSpeed(now - prev); prev = now;
  }
  const loop = createLoop({ update, render });

  // ---- tests: ?auto=1 reads the book by itself, tapping the screen where the story wants the reader --------------
  let auto = null;
  if (params.get('auto') === '1') {
    let t = 0; const v = new THREE.Vector3();
    auto = (dt) => {
      if ((t -= dt) > 0 || !free || !target) return;
      t = 0.7;
      v.set(target.x, 0, target.z).project(follow.camera);
      const at = { clientX: Math.min(0.94, Math.max(0.06, v.x / 2 + 0.5)) * innerWidth, clientY: Math.min(0.94, Math.max(0.1, 0.5 - v.y / 2)) * innerHeight, pointerId: 1, isPrimary: true, bubbles: true, button: 0, buttons: 1, pointerType: 'touch' };
      canvas.dispatchEvent(new PointerEvent('pointerdown', at)); window.dispatchEvent(new PointerEvent('pointerup', { ...at, buttons: 0 }));
    };
  }

  // ---- sound button ------------------------------------------------------------------------------------------
  const btn = $('sound');
  const paint = () => { btn.setAttribute('aria-pressed', String(audio.muted)); btn.setAttribute('aria-label', audio.muted ? '打开声音' : '关闭声音'); music.refresh(); };
  btn.addEventListener('click', () => { audio.setMuted(!audio.muted); paint(); });
  addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) btn.click(); });
  // a phone lets sound start only as a finger lifts, and nothing should play on from a page that has been put away
  for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, (e) => { if (e.isTrusted) audio.unlock(); });
  document.addEventListener('visibilitychange', () => { const c = audio.context; if (c) document.hidden ? c.suspend() : c.resume(); });
  paint();

  // ---- open the book -----------------------------------------------------------------------------------------
  let n = Math.min(CHAPTERS.length, Math.max(1, parseInt(params.get('chapter') || '1', 10))) - 1;
  await animals.ready;
  resize();
  setScene(CHAPTERS[n]);
  update(0); follow.snap(traveller); listen(); world.faceCamera(); render(0);
  loop.start();
  window.__BOOK__ = { get chapter() { return CHAPTERS[n].id; }, get line() { return lineNow; }, get free() { return free; }, get target() { return target; }, get hint() { return hint.shown; }, get flat() { return state.hush === true; }, me, world, lanterns, follow, rounds: 0, get dpr() { return dpr; } };
  const cover = $('cover'); $('go').textContent = '点一下，翻开书'; cover.classList.add('ready');
  if (!auto) await new Promise((done) => { addEventListener('pointerup', done, { once: true }); addEventListener('keydown', done, { once: true }); });
  else await wait(0.6);
  cover.classList.add('gone'); setTimeout(() => cover.remove(), 700);
  await wait(0.3);
  state.hush = false; // the village stands up
  await wait(1.5);
  free = true;
  for (;;) {
    await CHAPTERS[n].play(tools);
    n = (n + 1) % CHAPTERS.length;
    if (n === 0) window.__BOOK__.rounds++;
    await turnPage(CHAPTERS[n]);
  }
}

boot().catch((err) => { const go = $('go'); if (go) go.textContent = '这本书打不开，请换个浏览器试试'; console.error('[book]', err); throw err; });
