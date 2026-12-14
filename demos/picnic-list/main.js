// 星期六去野餐: a hand-drawn planning page, drawn with the Looseleaf ink engine (MIT, vendor/ink)
import { Ink } from './vendor/ink/builder.js';
import * as SH from './vendor/ink/shapes.js';
import { bandFill, blobFill, highlight, solidFill, wash } from './vendor/ink/fills.js';
import { roundRectPoly, ellipsePoly, polyPath } from './vendor/ink/geom.js';
import { renderSticker, drawSkeleton } from './vendor/ink/art-draw.js';
import { stickers } from './vendor/ink/art/stickers/index.js';
import { doodles } from './vendor/ink/art/doodles/index.js';
import { inkDefsSvg, paperCss, deskCss } from './vendor/ink/textures.js';
import { runRecipe } from './vendor/ink/recipes/index.js';
import { checkboxRecipe } from './vendor/ink/recipes/checkbox-ink.js';
import { switchRecipe, switchThumbRecipe } from './vendor/ink/recipes/switch-ink.js';
import { tape } from './vendor/ink/paper/props.js';

const page = document.getElementById('page');
const desk = document.getElementById('desk');
desk.insertAdjacentHTML('afterbegin', inkDefsSvg({ kinds: ['felt', 'marker', 'graphite', 'waxy', 'stamp'] }));
desk.style.cssText += ';' + deskCss({ seed: 7 });

// ---------- little helpers that turn ink into markup ----------
const box = (pad, w, h) => `viewBox="${-pad} ${-pad} ${w + 2 * pad} ${h + 2 * pad}" style="left:${-pad}px;top:${-pad}px;width:${w + 2 * pad}px;height:${h + 2 * pad}px"`;
function inked(seed, w, h, draw, pad = 10) {
  const ink = new Ink(seed, { tier: 'hi' });
  draw(ink);
  return `<svg class="ink" ${box(pad, w, h)}>${ink.toSvg({ w, h, pad }).svg}</svg>`;
}
function recipe(r, seed, w, h, params = {}, show = ['rest']) {
  const f = runRecipe(r, { box: { w, h }, params, seed, tier: 'hi', density: 'normal', dir: 'ltr' });
  const g = f.layers.filter((k) => show.includes(k)).map((k) => `<g data-layer="${k}">${f.parts[k]}</g>`).join('');
  return `<svg class="ink" ${box(f.pad, w, h)}>${g}</svg>`;
}
function sticker(name, size, seed, at, extra = '') {
  const def = stickers[name] ?? doodles[name];
  const r = renderSticker(def, size, seed ?? name);
  const s = size / Math.max(r.w, r.h) * 1;
  const W = (r.w + 2 * r.pad) * s, H = (r.h + 2 * r.pad) * s;
  return `<svg class="stk" viewBox="${-r.pad} ${-r.pad} ${r.w + 2 * r.pad} ${r.h + 2 * r.pad}" style="left:${at[0] - W / 2}px;top:${at[1] - H / 2}px;width:${W}px;height:${H}px${extra}">${r.svg}</svg>`;
}
function taped(seed, at, len = 54, kind = 'masking', color, rot = 0) {
  const r = tape(seed, { kind, length: len, height: 16, color });
  return `<svg class="tape" viewBox="${-r.pad} ${-r.pad} ${r.w + 2 * r.pad} ${r.h + 2 * r.pad}" style="left:${at[0] - len / 2 - r.pad}px;top:${at[1] - 8 - r.pad}px;width:${r.w + 2 * r.pad}px;height:${r.h + 2 * r.pad}px;transform:rotate(${rot}deg)">${r.svg}</svg>`;
}
const tx = (x, y, s, cls = 'md', style = '') => `<span class="tx ${cls}" style="left:${x}px;top:${y}px;${style}">${s}</span>`;

// ---------- what is on the page right now ----------
const S = {
  items: [
    { name: '樱桃', st: 'cherries', on: true },
    { name: '小蛋糕', st: 'cake-slice', on: true },
    { name: '冰淇淋', st: 'ice-cream-cone', on: false },
    { name: '气球', st: 'balloon-bunch', on: false },
  ],
  friends: ['bunny', 'fox'],
  tray: ['frog', 'bee', 'turtle', 'owl'],
  sunny: false,
  hearts: 12,
};

// ---------- the cards, drawn at their own size ----------
const CARDS = {
  list(w, h) {
    const tabs = ['周五', '周六', '周日'];
    let ink = inked('list', w, h, (k) => {
      const tw = 36;
      SH.box(k, 10, 10, tw * 3, 22, { pen: 'ink.fine', corner: 3 });
      for (let i = 1; i < 3; i++) SH.line(k, 10 + tw * i, 12, 10 + tw * i, 30, { pen: 'pencil.fine' });
      highlight(k, 10 + tw + 4, 13, tw - 8, 16, { pen: 'm_lemon' });
      SH.underline(k, 12, 64, 92, { pen: 'blue', kind: 'single' });
      const y0 = 76, dy = Math.min(30, (h - 120) / 4);
      S.items.forEach((it, i) => {
        if (it.on) SH.strike(k, 40, y0 + i * dy + 10, it.name.length * 16 + 4, { pen: 'red.fine' });
      });
      const py = h - 22, pw = w - 92;
      const body = roundRectPoly(80, py, pw, 10, 3);
      solidFill(k, body, 'paper-shade', { alpha: 1, material: 'wash' });
      const n = S.items.filter((x) => x.on).length;
      if (n) solidFill(k, roundRectPoly(80, py, pw * n / 4, 10, 3), 'marker', { alpha: 0.9 });
      SH.box(k, 80, py, pw, 10, { pen: 'ink', corner: 3, opts: { width: 1.05 } });
    });
    let out = ink + tabs.map((t, i) => tx(10 + 36 * i + 18, 15, t, 'sm', 'transform:translateX(-50%);color:var(--ll-ink)')).join('');
    out += tx(12, 44, '要带的东西', 'lg');
    const y0 = 76, dy = Math.min(30, (h - 120) / 4);
    S.items.forEach((it, i) => {
      const y = y0 + i * dy;
      out += `<div style="left:12px;top:${y + 1}px;width:18px;height:18px">${recipe(checkboxRecipe, 'cb' + i, 18, 18, {}, it.on ? ['rest', 'checked'] : ['rest'])}</div>`;
      out += tx(40, y + 3, it.name, it.on ? 'md done' : 'md');
      out += sticker(it.st, 26, it.st, [w - 26, y + 10]);
    });
    out += tx(12, h - 25, `装好 ${S.items.filter((x) => x.on).length}/4`, 'sm');
    return out;
  },
  weather(w, h) {
    let out = inked('wx', w, h, (k) => {
      SH.squiggle(k, 12, h - 12, 40, { pen: 'blue.fine' });
    });
    out += tx(12, 12, '星期六', 'sm');
    out += `<div style="left:${w - 46}px;top:9px;width:34px;height:18px">${recipe(switchRecipe, 'sw', 34, 18, {}, S.sunny ? ['rest', 'checked'] : ['rest'])}</div>`;
    out += `<div style="left:${w - 46 + (S.sunny ? 17 : 1)}px;top:10px;width:16px;height:16px">${recipe(switchThumbRecipe, 'th', 16, 16)}</div>`;
    out += sticker(S.sunny ? 'sun-shades' : 'raindrop-pal', Math.min(58, h - 44), 'wx1', [w / 2, h / 2 + 4]);
    out += tx(w - 12, h - 22, S.sunny ? '晴天！' : '会下雨吗？', 'sm', 'transform:translateX(-100%)');
    out += taped('wxt', [w / 2, 0], 50, 'washi-dots', 'sky', -3);
    return out;
  },
  tray(w, h) {
    const cw = (w - 30) / 2, ch = (h - 36) / 2;
    let out = inked('tray', w, h, (k) => {
      for (let i = 0; i < 4; i++) SH.dashedBox(k, 10 + (i % 2) * (cw + 10), 26 + (i >> 1) * (ch + 4), cw, ch, { r: 4, pen: 'pencil', opts: { color: 'pencil', width: 0.9 } });
    });
    out += tx(12, 10, '朋友贴纸', 'sm');
    S.tray.forEach((n, i) => { out += sticker(n, Math.min(cw, ch) - 2, n, [10 + (i % 2) * (cw + 10) + cw / 2, 26 + (i >> 1) * (ch + 4) + ch / 2]); });
    return out;
  },
  friends(w, h) {
    const r = Math.min(19, (w - 40) / 10), gap = (w - 24 - 8 * r) / 3;
    const cx = (i) => 12 + r + i * (2 * r + gap), cy = 34 + r;
    let out = inked('fr', w, h, (k) => {
      for (let i = 0; i < 4; i++) {
        if (i < S.friends.length) {
          blobFill(k, ellipsePoly(cx(i), cy, r - 1, r - 1, 28), ['bubblegum', 'tangerine', 'grass', 'lemon'][i], { alpha: 0.45, mis: 1.4 });
          SH.loop(k, cx(i), cy, r + 1, r + 1, { pen: 'ink', turns: 1.08, opts: { width: 0.9 } });
        } else SH.dashedBox(k, cx(i) - r, cy - r, 2 * r, 2 * r, { r, pen: 'pencil', opts: { color: 'pencil', width: 0.9 } });
      }
      k.dot(14, h - 17, 3.2, 'f_grass');
    });
    out += tx(12, 12, '谁一起去？', 'md');
    S.friends.forEach((n, i) => { out += sticker(n, 2 * r - 2, 'av' + n, [cx(i), cy], ';filter:none'); });
    for (let i = S.friends.length; i < 4; i++) out += tx(cx(i), cy - 8, '+', 'lg', 'transform:translateX(-50%);color:var(--ll-pencil-mark)');
    out += tx(22, h - 23, `${S.friends.length} 个人 · 还能再叫 ${4 - S.friends.length} 个`, 'sm');
    return out;
  },
  hearts(w, h) {
    const hs = Math.min(46, h - 36);
    let out = inked('ht', w, h, (k) => { SH.underline(k, w * 0.56 - 22, h - 16, 48, { pen: 'redfelt', kind: 'single' }); });
    out += tx(12, 12, '开心值', 'sm', 'color:var(--ll-ink)');
    out += heart(hs, [12 + hs / 2 + 4, 26 + (h - 26) / 2]);
    out += tx(w * 0.56 + 4, 26 + (h - 26) / 2 - 17, String(S.hearts), '', 'transform:translateX(-50%);font-size:34px;font-weight:700');
    return out;
  },
  calendar(w, h) {
    const days = '日一二三四五六';
    const cw = (w - 20) / 7, top = 50, rh = (h - top - 8) / 5;
    const start = 2;
    const pos = (d) => { const i = d - 1 + start; return [10 + (i % 7) * cw + cw / 2, top + Math.floor(i / 7) * rh + rh / 2]; };
    let out = inked('cal', w, h, (k) => {
      const [x, y] = pos(12);
      SH.loop(k, x, y + 1, cw / 2 + 3, rh / 2 + 1, { pen: 'terracotta', turns: 1.15 });
      SH.line(k, 10, 44, w - 10, 44, { pen: 'pencil.fine' });
      SH.arrow(k, w - 50, 22, w - 58, 22, { pen: 'ink.fine' });
      SH.arrow(k, w - 26, 22, w - 18, 22, { pen: 'ink.fine' });
    });
    out += tx(12, 14, '十二月', 'md');
    for (let i = 0; i < 7; i++) out += tx(10 + i * cw + cw / 2, 31, days[i], 'sm', 'transform:translateX(-50%);font-size:11px');
    for (let d = 1; d <= 31; d++) {
      const [x, y] = pos(d);
      out += tx(x, y - 6, String(d), '', `transform:translateX(-50%);font-size:12px;${d === 12 ? 'font-weight:700' : 'color:var(--ll-ink-soft)'}`);
    }
    const [sx, sy] = pos(12);
    out += sticker('sun', 18, 'calsun', [sx + cw * 0.55, sy - rh * 0.55], ';filter:none');
    return out;
  },
  blanket(w, h) {
    const bx = 12, by = h * 0.5, bw = w - 24, bh = h * 0.34;
    let out = inked('bl', w, h, (k) => {
      // the hill and the gingham blanket
      const hill = [];
      for (let i = 0; i <= 12; i++) hill.push([w * i / 12, h * 0.4 - Math.sin(i / 12 * 5.2 + 0.6) * h * 0.035]);
      hill.push([w, h], [0, h]);
      k.flat('under', polyPath(hill, 10), 'sticky-green', 0.9);
      for (let i = 0; i < 9; i++) {
        const gx = 10 + i * 15 + (i % 3) * 3, gy = h * 0.43 + (i % 4) * (h * 0.13) + (i * 37 % 11);
        if (gy > by - 4 && gy < by + bh + 6) continue;
        k.stroke([[gx, gy], [gx + 2, gy - 6]], 'green.fine', { alpha: 0.6 });
        k.stroke([[gx + 4, gy], [gx + 5, gy - 5]], 'green.fine', { alpha: 0.6 });
      }
      const quad = (u0, u1, v0, v1) => {
        const P = (u, v) => [bx + 6 * (1 - v) + (bw - 6 + 0 * v) * u + (v * u * 6) - 0 , by + bh * v + 2 * u];
        return [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)];
      };
      const flat = (q, c, a) => k.flat('wash', polyPath(q, 10), c, a);
      flat(quad(0, 1, 0, 1), 'photo', 1);
      for (let i = 0; i < 9; i += 2) flat(quad(i / 9, (i + 1) / 9, 0, 1), 'tomato', 0.3);
      for (let j = 0; j < 5; j += 2) flat(quad(0, 1, j / 5, (j + 1) / 5), 'tomato', 0.31);
      SH.box(k, bx + 1, by, bw - 2, bh + 1, { pen: 'ink.fine', corner: 2, opts: { alpha: 0.6 } });
    });
    out += tx(12, 12, '野餐垫', 'sm');
    out += sticker('bunny', 50, 'bun', [w / 2, by - 6]);
    S.items.forEach((it, i) => { if (it.on) out += sticker(it.st, 26, 'bl' + it.st, [bx + 18 + i * 26, by + bh * 0.55]); });
    out += sticker('sunflower', 26, 'sf', [w - 22, h * 0.3], ';filter:none');
    return out;
  },
  go(w, h) {
    const bw = Math.min(w - 40, 150), bh = 44, bx = (w - bw) / 2, by = h / 2 - bh / 2 + 4;
    let out = inked('go', w, h, (k) => {
      const body = roundRectPoly(bx, by, bw, bh, 5);
      k.poly('under', body, 'photo', 1);
      bandFill(k, body, 'marker', { passes: 2, alpha: 0.9 });
      SH.box(k, bx, by, bw, bh, { pen: 'ink', corner: 5 });
    });
    out += tx(12, 12, '准备好了吗？', 'sm', 'color:var(--ll-ink)');
    out += tx(w / 2, by + bh / 2 - 13, '出发！', '', 'transform:translateX(-50%);font-family:Book,serif;font-size:26px;letter-spacing:.12em;color:var(--ll-ink)');
    out += tx(w / 2, by + bh + 10, '带上好吃的 · 叫上好朋友', 'sm', 'transform:translateX(-50%);font-size:11px');
    return out;
  },
  note(w, h) {
    let out = inked('nt', w, h, () => {});
    out += tx(14, 22, '别忘了：', 'md');
    out += tx(14, 48, '早点睡觉哦', 'md', 'color:var(--ll-ink-you)');
    out += sticker('moon-sleepy', Math.min(44, h - 60), 'moon', [w - 34, h - 30]);
    out += taped('ntt', [w / 2 + 6, 0], 46, 'masking', undefined, 4);
    return out;
  },
};

function heart(size, at) {
  const r = drawSkeleton(doodles.heart, size, 'heart', { accent: 'tomato' });
  return `<svg class="stk" viewBox="${-r.pad} ${-r.pad} ${r.w + 2 * r.pad} ${r.h + 2 * r.pad}" style="left:${at[0] - (r.w + 2 * r.pad) / 2}px;top:${at[1] - (r.h + 2 * r.pad) / 2}px;width:${r.w + 2 * r.pad}px;height:${r.h + 2 * r.pad}px">${r.svg}</svg>`;
}

// ---------- two layouts: a tall phone page and a wide one ----------
const STOCK = { list: 'graph', weather: 'blue', tray: 'kraft', friends: 'paper', hearts: 'pink', calendar: 'paper', blanket: 'card', go: 'green', note: 'yellow' };
const SHADOW = { list: 'paper', weather: 'sticky', tray: 'slip', friends: 'card', hearts: 'sticky', calendar: 'paper', blanket: 'card', go: 'sticky', note: 'sticky' };
const TILT = { list: -0.3, weather: 0.8, tray: -0.6, friends: 0.4, hearts: -0.9, calendar: 0.3, blanket: 0.6, go: -0.4, note: 1.4 };
const TALL = {
  W: 390, H: 780, head: [195, 18],
  list: [12, 92, 212, 236], friends: [12, 338, 212, 112], calendar: [12, 460, 212, 176],
  weather: [234, 92, 144, 104], tray: [234, 206, 144, 124], hearts: [234, 340, 144, 90], blanket: [234, 440, 144, 196],
  go: [12, 646, 212, 120], note: [234, 646, 144, 120],
};
const WIDE = {
  W: 766, H: 392, head: [383, 4],
  list: [12, 52, 212, 210], friends: [12, 272, 212, 110],
  weather: [234, 52, 144, 106], tray: [234, 168, 144, 106], hearts: [234, 284, 144, 98],
  calendar: [388, 52, 212, 176], go: [388, 238, 212, 144],
  blanket: [610, 52, 144, 210], note: [610, 272, 144, 110],
};
const GRAPH = 'background-image:linear-gradient(to right, color-mix(in srgb, var(--ll-check-rule) 46%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--ll-check-rule) 46%, transparent) 1px, transparent 1px);background-size:16px 16px;background-position:-1px -1px';

let L;
function layout() {
  const vw = innerWidth, vh = innerHeight;
  L = vw > vh * 1.15 ? WIDE : TALL;
  const k = Math.min(vw / L.W, vh / L.H);
  page.style.width = L.W + 'px';
  page.style.height = L.H + 'px';
  page.style.transform = `translate(${(vw - L.W * k) / 2}px, ${L === WIDE ? (vh - L.H * k) / 2 : Math.min((vh - L.H * k) / 2, 24)}px) scale(${k})`;
  let html = `<div id="head" style="left:${L.head[0] - 180}px;top:${L.head[1]}px;width:360px"><h1>星期六去野餐</h1>${L === TALL ? '<small>小兔把要带的东西一样样打勾</small>' : ''}</div>`;
  for (const id of Object.keys(CARDS)) {
    const [x, y, w, h] = L[id];
    const paper = paperCss(STOCK[id], { seed: id.length * 13 });
    const lines = id === 'list' ? ';' + GRAPH : '';
    html += `<div class="card" id="${id}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${paper}${lines};box-shadow:var(--ll-shadow-${SHADOW[id]});transform:rotate(${TILT[id]}deg)">${CARDS[id](w, h)}</div>`;
  }
  page.innerHTML = html;
  if (L === WIDE) {
    const hd = document.getElementById('head');
    hd.style.cssText = 'left:14px;top:6px;width:auto;text-align:left';
    hd.querySelector('h1').style.cssText = 'font-size:28px;text-indent:0;display:inline-block';
    hd.insertAdjacentHTML('beforeend', '<small style="display:inline-block;margin-left:14px;text-indent:0">小兔把要带的东西一样样打勾</small>');
  }
}
layout();
addEventListener('resize', () => { clearTimeout(layout.t); layout.t = setTimeout(layout, 120); });
window.__WALK__ = { S, layout };
