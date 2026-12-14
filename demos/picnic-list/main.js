// 星期六去野餐: a hand-drawn planning page, drawn with the Looseleaf ink engine (MIT, vendor/ink).
// Friday night the bunny ticks the last things off the list, invites two more friends, wishes the rain away and goes to bed;
// Saturday morning “出发！” sends the page flying and the picnic blanket fills the desk.
import { Ink } from './vendor/ink/builder.js';
import * as SH from './vendor/ink/shapes.js';
import { bandFill, blobFill, highlight, solidFill } from './vendor/ink/fills.js';
import { roundRectPoly, ellipsePoly, polyPath } from './vendor/ink/geom.js';
import { renderSticker, drawSkeleton } from './vendor/ink/art-draw.js';
import { stickers } from './vendor/ink/art/stickers/index.js';
import { doodles } from './vendor/ink/art/doodles/index.js';
import { inkDefsSvg, paperCss, deskCss } from './vendor/ink/textures.js';
import { runRecipe } from './vendor/ink/recipes/index.js';
import { checkboxRecipe } from './vendor/ink/recipes/checkbox-ink.js';
import { switchRecipe, switchThumbRecipe } from './vendor/ink/recipes/switch-ink.js';
import { tape } from './vendor/ink/paper/props.js';
import * as sound from './sound.js';

const $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const page = $('page');
const desk = $('desk');
desk.insertAdjacentHTML('afterbegin', inkDefsSvg({ kinds: ['felt', 'marker', 'graphite', 'waxy', 'stamp'] }));
desk.style.cssText += ';' + deskCss({ seed: 7 });
page.innerHTML = '<div id="cards"></div><div id="shade"></div><div id="fx"></div><p id="say" role="status"></p>';
const cardsEl = $('cards'); const fx = $('fx'); const shade = $('shade'); const line = $('say');

// ---------- little helpers that turn ink into markup ----------
const box = (pad, w, h) => `viewBox="${-pad} ${-pad} ${w + 2 * pad} ${h + 2 * pad}" style="left:${-pad}px;top:${-pad}px;width:${w + 2 * pad}px;height:${h + 2 * pad}px"`;
function inked(seed, w, h, draw, pad = 10, cls = '') {
  const ink = new Ink(seed, { tier: 'hi' });
  draw(ink);
  return `<svg class="ink ${cls}" ${box(pad, w, h)}>${ink.toSvg({ w, h, pad }).svg}</svg>`;
}
function recipe(r, seed, w, h, params = {}, show = ['rest'], cls = '') {
  const f = runRecipe(r, { box: { w, h }, params, seed, tier: 'hi', density: 'normal', dir: 'ltr' });
  const g = f.layers.filter((k) => show.includes(k)).map((k) => `<g data-layer="${k}">${f.parts[k]}</g>`).join('');
  return `<svg class="ink ${cls}" ${box(f.pad, w, h)}>${g}</svg>`;
}
function sticker(name, size, seed, at, extra = '', cls = '', id = '') {
  const def = stickers[name] ?? doodles[name];
  const r = renderSticker(def, size, seed ?? name);
  const s = size / Math.max(r.w, r.h);
  const W = (r.w + 2 * r.pad) * s, H = (r.h + 2 * r.pad) * s;
  return `<svg ${id ? `id="${id}" ` : ''}class="stk ${cls}" viewBox="${-r.pad} ${-r.pad} ${r.w + 2 * r.pad} ${r.h + 2 * r.pad}" style="left:${at[0] - W / 2}px;top:${at[1] - H / 2}px;width:${W}px;height:${H}px${extra}">${r.svg}</svg>`;
}
function taped(seed, at, len = 54, kind = 'masking', color, rot = 0) {
  const r = tape(seed, { kind, length: len, height: 16, color });
  return `<svg class="tape" viewBox="${-r.pad} ${-r.pad} ${r.w + 2 * r.pad} ${r.h + 2 * r.pad}" style="left:${at[0] - len / 2 - r.pad}px;top:${at[1] - 8 - r.pad}px;width:${r.w + 2 * r.pad}px;height:${r.h + 2 * r.pad}px;transform:rotate(${rot}deg)">${r.svg}</svg>`;
}
function doodle(name, size, seed, at, accent, cls = '', extra = '') {
  const r = drawSkeleton(doodles[name], size, seed, { accent });
  return `<svg class="stk ${cls}" viewBox="${-r.pad} ${-r.pad} ${r.w + 2 * r.pad} ${r.h + 2 * r.pad}" style="left:${at[0] - (r.w + 2 * r.pad) / 2}px;top:${at[1] - (r.h + 2 * r.pad) / 2}px;width:${r.w + 2 * r.pad}px;height:${r.h + 2 * r.pad}px${extra}">${r.svg}</svg>`;
}
const tx = (x, y, s, cls = 'md', style = '') => `<span class="tx ${cls}" style="left:${x}px;top:${y}px;${style}">${s}</span>`;

// ---------- what is on the page right now ----------
const NAME = { frog: '小青蛙', bee: '小蜜蜂', turtle: '小乌龟', owl: '猫头鹰', fox: '小狐狸', bunny: '小兔' };
const FRESH = () => ({
  items: [
    { name: '樱桃', st: 'cherries', on: true },
    { name: '小蛋糕', st: 'cake-slice', on: true },
    { name: '冰淇淋', st: 'ice-cream-cone', on: false },
    { name: '气球', st: 'balloon-bunch', on: false },
  ],
  friends: ['bunny', 'fox'],
  tray: ['frog', 'bee', 'turtle', 'owl'],   // a taken sticker leaves its slot empty
  sunny: false,
  hearts: 12,
  day: 11,        // Friday the 11th; the 12th is Saturday
  picnic: 0,      // 0: planning; 1: out on the grass; 2: home again
  dark: 0,        // night over the desk
  dusk: 0,        // evening light over the desk
  fly: 0,         // how far the balloons have gone up
  fresh: '',      // what just changed, so it can be drawn in
});
let S = FRESH();

// ---------- the cards, drawn at their own size ----------
const ROW0 = 76; const rowDy = (h) => Math.min(30, (h - 120) / 4);
const CARDS = {
  list(w, h) {
    const tabs = ['周五', '周六', '周日'];
    const n = S.items.filter((x) => x.on).length;
    const py = h - 22, pw = w - 92;
    let out = inked('list', w, h, (k) => {
      const tw = 36;
      SH.box(k, 10, 10, tw * 3, 22, { pen: 'ink.fine', corner: 3 });
      for (let i = 1; i < 3; i++) SH.line(k, 10 + tw * i, 12, 10 + tw * i, 30, { pen: 'pencil.fine' });
      highlight(k, 10 + tw + 4, 13, tw - 8, 16, { pen: 'm_lemon' });
      SH.underline(k, 12, 64, 92, { pen: 'blue', kind: 'single' });
      solidFill(k, roundRectPoly(80, py, pw, 10, 3), 'paper-shade', { alpha: 1, material: 'wash' });
    });
    out += inked('bar' + n, w, h, (k) => { if (n) solidFill(k, roundRectPoly(80, py, pw * n / 4, 10, 3), 'marker', { alpha: 0.9 }); }, 10, S.fresh.startsWith('item') ? 'draw' : '');
    out += inked('barbox', w, h, (k) => SH.box(k, 80, py, pw, 10, { pen: 'ink', corner: 3, opts: { width: 1.05 } }));
    out += tabs.map((t, i) => tx(10 + 36 * i + 18, 15, t, 'sm', 'transform:translateX(-50%);color:var(--ll-ink)')).join('');
    out += tx(12, 44, '要带的东西', 'lg');
    const dy = rowDy(h);
    S.items.forEach((it, i) => {
      const y = ROW0 + i * dy, fresh = S.fresh === 'item' + i ? 'draw' : '';
      out += `<div style="left:12px;top:${y + 1}px;width:18px;height:18px">${recipe(checkboxRecipe, 'cb' + i, 18, 18)}${it.on ? recipe(checkboxRecipe, 'cb' + i, 18, 18, {}, ['checked'], fresh) : ''}</div>`;
      out += tx(40, y + 3, it.name, it.on ? 'md done' : 'md');
      if (it.on) out += inked('st' + i, w, h, (k) => SH.strike(k, 40, y + 10, it.name.length * 16 + 4, { pen: 'red.fine' }), 10, fresh);
      out += sticker(it.st, 26, it.st, [w - 26, y + 10]);
    });
    out += tx(12, h - 25, `装好 ${n}/4`, 'sm');
    return out;
  },
  weather(w, h) {
    const fresh = S.fresh === 'sun';
    let out = inked('wx', w, h, (k) => { SH.squiggle(k, 12, h - 12, 40, { pen: 'blue.fine' }); });
    out += tx(12, 12, '星期六', 'sm');
    out += `<div style="left:${w - 46}px;top:9px;width:34px;height:18px">${recipe(switchRecipe, 'sw', 34, 18, {}, S.sunny ? ['rest', 'checked'] : ['rest'])}</div>`;
    out += `<div class="${fresh ? 'slide' : ''}" style="left:${w - 46 + (S.sunny ? 17 : 1)}px;top:10px;width:16px;height:16px">${recipe(switchThumbRecipe, 'th', 16, 16)}</div>`;
    out += sticker(S.sunny ? 'sun-shades' : 'raindrop-pal', Math.min(58, h - 44), 'wx1', [w / 2, h / 2 + 4], '', fresh ? 'pop' : '', 'wxs');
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
    S.tray.forEach((n, i) => { if (n) out += sticker(n, Math.min(cw, ch) - 2, n, traySpot(i, w, h)); });
    return out;
  },
  friends(w, h) {
    const r = avatarR(w), cy = 34 + r;
    let out = inked('fr' + S.friends.length, w, h, (k) => {
      for (let i = 0; i < 4; i++) {
        const cx = avatarX(i, w);
        if (i < S.friends.length) {
          blobFill(k, ellipsePoly(cx, cy, r - 1, r - 1, 28), ['bubblegum', 'tangerine', 'grass', 'lemon'][i], { alpha: 0.45, mis: 1.4 });
          SH.loop(k, cx, cy, r + 1, r + 1, { pen: 'ink', turns: 1.08, opts: { width: 0.9 } });
        } else SH.dashedBox(k, cx - r, cy - r, 2 * r, 2 * r, { r, pen: 'pencil', opts: { color: 'pencil', width: 0.9 } });
      }
      k.dot(14, h - 17, 3.2, 'f_grass');
    });
    out += tx(12, 12, '谁一起去？', 'md');
    S.friends.forEach((n, i) => { out += sticker(n, 2 * r - 2, 'av' + n, [avatarX(i, w), cy], ';filter:none', S.fresh === n ? 'pop' : ''); });
    for (let i = S.friends.length; i < 4; i++) out += tx(avatarX(i, w), cy - 8, '+', 'lg', 'transform:translateX(-50%);color:var(--ll-pencil-mark)');
    const left = 4 - S.friends.length;
    out += tx(22, h - 23, left ? `${S.friends.length} 个人 · 还能再叫 ${left} 个` : '4 个人 · 叫齐啦！', 'sm');
    return out;
  },
  hearts(w, h) {
    const hs = Math.min(46, h - 36);
    let out = inked('ht', w, h, (k) => { SH.underline(k, 64, h - 16, 50, { pen: 'redfelt', kind: 'single' }); });
    out += tx(12, 12, '开心值', 'sm', 'color:var(--ll-ink)');
    out += doodle('heart', hs, 'heart', [12 + hs / 2 + 4, 26 + (h - 26) / 2], 'tomato');
    const big = S.hearts >= 100;
    out += tx(66, 26 + (h - 26) / 2 - 17, String(S.hearts), S.fresh === 'hearts' ? 'bump' : '', `font-size:${big ? 30 : 34}px;font-weight:700;transform-origin:0 50%`);
    return out;
  },
  calendar(w, h) {
    const days = '日一二三四五六';
    const cw = (w - 20) / 7, top = 50, rh = (h - top - 8) / 5;
    const pos = (d) => calPos(d, w, h);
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
      out += tx(x, y - 6, String(d), '', `transform:translateX(-50%);font-size:12px;${d === 12 ? 'font-weight:700' : d < S.day ? 'color:var(--ll-pencil-mark)' : 'color:var(--ll-ink-soft)'}`);
    }
    if (S.day > 11) {   // a pencil cross over Friday
      const [x, y] = pos(11);
      out += inked('x11', w, h, (k) => { SH.line(k, x - 7, y - 6, x + 7, y + 7, { pen: 'pencil' }); SH.line(k, x + 7, y - 6, x - 7, y + 7, { pen: 'pencil' }); }, 10, S.fresh === 'cal' ? 'draw' : '');
    }
    const [sx, sy] = pos(12);
    out += sticker('sun', S.day > 11 ? 24 : 18, 'calsun', [sx + cw * 0.55, sy - rh * 0.55], ';filter:none', S.fresh === 'cal' ? 'pop' : '');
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
        const P = (u, v) => [bx + 6 * (1 - v) + (bw - 6) * u + v * u * 6, by + bh * v + 2 * u];
        return [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)];
      };
      const flat = (q, c, a) => k.flat('wash', polyPath(q, 10), c, a);
      flat(quad(0, 1, 0, 1), 'photo', 1);
      for (let i = 0; i < 9; i += 2) flat(quad(i / 9, (i + 1) / 9, 0, 1), 'tomato', 0.3);
      for (let j = 0; j < 5; j += 2) flat(quad(0, 1, j / 5, (j + 1) / 5), 'tomato', 0.31);
      SH.box(k, bx + 1, by, bw - 2, bh + 1, { pen: 'ink.fine', corner: 2, opts: { alpha: 0.6 } });
    });
    out += sticker('sunflower', 26, 'sf', [w - 22, h * 0.3], ';filter:none');
    if (!S.picnic) {
      out += tx(12, 12, '野餐垫', 'sm');
      out += sticker('bunny', 50, 'bun', [w / 2, by - 6]);
      S.items.forEach((it, i) => { if (it.on) out += sticker(it.st, 26, 'bl' + it.st, itemOnBlanket(i, w, h), '', S.fresh === 'land' + i ? 'pop' : ''); });
      return out;
    }
    out += tx(12, 12, '星期六 · 野餐', 'sm');
    out += doodle('sun', 30, 'psun', [w * 0.2, h * 0.17], 'lemon');
    const hop = S.picnic === 1 && S.fresh === 'out';
    S.friends.forEach((n, i) => { const [x, y, s] = seat(i, w, h); const d = 0.15 + i * 0.28; const anim = S.picnic !== 1 ? '' : hop ? `;animation:hop .6s cubic-bezier(.3,1.5,.5,1) ${d}s both,bob 2.6s ease-in-out ${d + 0.8}s infinite` : `;animation:bob 2.6s ease-in-out ${i * 0.4}s infinite`; out += sticker(n, s, 'pk' + n, [x, y], anim, '', 'seat' + i); });
    [0, 1, 2].forEach((i, j) => { out += sticker(S.items[i].st, 26, 'pk' + i, [bx + bw * (0.2 + 0.3 * j), by + bh * 0.58], hop ? `;animation-delay:${1.2 + j * 0.15}s` : '', hop ? 'pop' : ''); });
    if (S.fly < 1) {
      const [ax, ay] = seat(0, w, h);
      out += `<div id="bal" style="left:0;top:0;width:${w}px;height:${h}px">${inked('string', w, h, (k) => k.stroke([[ax + 10, ay - 6], [ax + 20, ay - 18], [ax + 30, ay - 28]], 'ink.fine', { alpha: 0.8 }))}${sticker('balloon-bunch', 36, 'pkbal', [ax + 32, ay - 46])}</div>`;
    }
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
    out += sticker('moon-sleepy', Math.min(44, h - 60), 'moon', moonSpot(w, h));
    out += taped('ntt', [w / 2 + 6, 0], 46, 'masking', undefined, 4);
    return out;
  },
};
// where things sit inside their cards
const traySpot = (i, w, h) => { const cw = (w - 30) / 2, ch = (h - 36) / 2; return [10 + (i % 2) * (cw + 10) + cw / 2, 26 + (i >> 1) * (ch + 4) + ch / 2]; };
const avatarR = (w) => Math.min(19, (w - 40) / 10);
const avatarX = (i, w) => { const r = avatarR(w), gap = (w - 24 - 8 * r) / 3; return 12 + r + i * (2 * r + gap); };
const calPos = (d, w, h) => { const cw = (w - 20) / 7, top = 50, rh = (h - top - 8) / 5, i = d - 1 + 2; return [10 + (i % 7) * cw + cw / 2, top + Math.floor(i / 7) * rh + rh / 2]; };
const itemOnBlanket = (i, w, h) => [12 + 18 + i * 26, h * 0.5 + h * 0.34 * 0.55];
const moonSpot = (w, h) => [w - 34, h - 30];
/** The picnic: who sits where on the blanket card, [x, y, size]. */
const seat = (i, w, h) => { const by = h * 0.5, bh = h * 0.34; return [[w * 0.5, by - 12, 44], [w * 0.2, by - 2, 34], [w * 0.8, by - 2, 34], [w * 0.82, by + bh + 8, 32]][i]; };

// ---------- two layouts: a tall phone page and a wide one ----------
const STOCK = { list: 'graph', weather: 'blue', tray: 'kraft', friends: 'paper', hearts: 'pink', calendar: 'paper', blanket: 'card', go: 'green', note: 'yellow' };
const SHADOW = { list: 'paper', weather: 'sticky', tray: 'slip', friends: 'card', hearts: 'sticky', calendar: 'paper', blanket: 'card', go: 'sticky', note: 'sticky' };
const TILT = { list: -0.3, weather: 0.8, tray: -0.6, friends: 0.4, hearts: -0.9, calendar: 0.3, blanket: 0.6, go: -0.4, note: 1.4 };
const TALL = {
  W: 390, H: 780, head: [195, 18], say: [40, 8, 310, 80], out: [195, 448, 2.35],
  list: [12, 92, 212, 236], friends: [12, 338, 212, 112], calendar: [12, 460, 212, 176],
  weather: [234, 92, 144, 104], tray: [234, 206, 144, 124], hearts: [234, 340, 144, 90], blanket: [234, 440, 144, 196],
  go: [12, 646, 212, 120], note: [234, 646, 144, 120],
};
const WIDE = {
  W: 766, H: 392, head: [383, 4], say: [14, 2, 738, 46], out: [383, 222, 1.55],
  list: [12, 52, 212, 210], friends: [12, 272, 212, 110],
  weather: [234, 52, 144, 106], tray: [234, 168, 144, 106], hearts: [234, 284, 144, 98],
  calendar: [388, 52, 212, 176], go: [388, 238, 212, 144],
  blanket: [610, 52, 144, 210], note: [610, 272, 144, 110],
};
const GRAPH = 'background-image:linear-gradient(to right, color-mix(in srgb, var(--ll-check-rule) 46%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--ll-check-rule) 46%, transparent) 1px, transparent 1px);background-size:16px 16px;background-position:-1px -1px';

/** How each card is moved about: slid off the desk (away), or the blanket brought to the middle and made big (zoom). */
const MOVE = {}; for (const id of Object.keys(CARDS)) MOVE[id] = { away: 0, zoom: 0 };
let L; let K = 1; let OX = 0; let OY = 0;
function layout() {
  const vw = innerWidth, vh = innerHeight;
  L = vw > vh * 1.15 ? WIDE : TALL;
  K = Math.min(vw / L.W, vh / L.H);
  OX = (vw - L.W * K) / 2; OY = L === WIDE ? (vh - L.H * K) / 2 : Math.min((vh - L.H * K) / 2, 24);
  page.style.width = L.W + 'px';
  page.style.height = L.H + 'px';
  page.style.transform = `translate(${OX}px, ${OY}px) scale(${K})`;
  const wide = L === WIDE;
  let html = `<div id="head" class="${wide ? 'wide' : ''}" style="${wide ? 'left:14px;top:6px' : `left:${L.head[0] - 180}px;top:${L.head[1]}px;width:360px`}"><h1>星期六去野餐</h1><small>小兔把要带的东西一样样打勾</small></div>`;
  for (const id of Object.keys(CARDS)) {
    const [x, y, w, h] = L[id];
    const paper = paperCss(STOCK[id], { seed: id.length * 13 });
    const lines = id === 'list' ? ';' + GRAPH : '';
    html += `<div class="card" id="${id}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${paper}${lines};box-shadow:var(--ll-shadow-${SHADOW[id]})">${CARDS[id](w, h)}</div>`;
  }
  cardsEl.innerHTML = html;
  const [sx, sy, sw, sh] = L.say;
  line.style.cssText = `left:${sx}px;top:${sy}px;width:${sw}px;height:${sh}px`;
  line.classList.toggle('wide', wide);
  for (const id of Object.keys(CARDS)) place(id);
  fx.querySelectorAll('.star,.zz').forEach((e) => e.remove()); stars = 0;
}
function paint(id) { const el = $(id); if (!el) return; const [, , w, h] = L[id]; el.innerHTML = CARDS[id](w, h); }
function place(id) {
  const el = $(id); if (!el) return; const m = MOVE[id]; const [x, y, w, h] = L[id];
  if (!m.away && !m.zoom) { el.style.transform = `rotate(${TILT[id]}deg)`; el.style.zIndex = ''; return; }
  const [cx, cy, s] = L.out; const z = ease(m.zoom), a = ease(m.away);
  const dx = (cx - x - w / 2) * z, dy = (cy - y - h / 2) * z + a * (L.H + 160 - y);
  el.style.transform = `translate(${dx}px,${dy}px) scale(${lerp(1, s, z)}) rotate(${TILT[id] * (1 - z) + a * (id.length % 2 ? 9 : -7)}deg)`;
  el.style.zIndex = m.zoom ? 3 : '';
}
/** A point inside a card, in page units, wherever the card has been moved to. */
function cardPt(id, lx, ly) {
  const [x, y, w, h] = L[id]; const m = MOVE[id]; const [cx, cy, s] = L.out; const z = ease(m.zoom), a = ease(m.away);
  const sc = lerp(1, s, z); const mx = x + w / 2 + (cx - x - w / 2) * z, my = y + h / 2 + (cy - y - h / 2) * z + a * (L.H + 160 - y);
  return [mx + (lx - w / 2) * sc, my + (ly - h / 2) * sc];
}
const spot = (px, py) => [OX + px * K, OY + py * K];

// ---------- things that move about on top of the page ----------
function* tween(T, f) { let t = 0, was = time; while (t < 1) { t = Math.min(1, t + (time - was) / T); was = time; f(t); yield 0.001; } }
/** A sticker flies from one place on the page to another, in a little arc. */
function* fly(name, from, to, s0, s1, T = 0.9) {
  const el = document.createElement('div'); el.className = 'fly'; el.innerHTML = sticker(name, 60, 'fly' + name, [0, 0]); fx.appendChild(el);
  const lift = Math.max(40, Math.abs(to[0] - from[0]) * 0.3);
  yield* tween(T, (t) => { const e = ease(t); const x = lerp(from[0], to[0], e), y = lerp(from[1], to[1], e) - Math.sin(Math.PI * e) * lift; el.style.transform = `translate(${x}px,${y}px) scale(${lerp(s0, s1, e) / 60}) rotate(${Math.sin(Math.PI * e) * 14}deg)`; });
  el.remove();
}
function nudge(id) { const el = $(id); if (!el) return; el.classList.remove('nudge'); void el.offsetWidth; el.classList.add('nudge'); }
let stars = 0;
function night(on) {
  if (!on) { fx.querySelectorAll('.star,.zz').forEach((e) => e.remove()); stars = 0; return; }
  if (stars) return; stars = 1;
  let h = ''; for (let i = 0; i < 18; i++) { const x = (i * 97.3 % 1) * L.W, y = 6 + (i * 0.618 % 1) * L.H * 0.95; h += `<i class="star" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;animation-delay:${(i * 0.37 % 2.4).toFixed(2)}s"></i>`; }
  const [, , bw, bh] = L.blanket; const [zx, zy] = cardPt('blanket', bw / 2 + 18, bh * 0.5 - 40);
  for (let i = 0; i < 3; i++) h += `<b class="zz" style="left:${zx + i * 6}px;top:${zy - i * 4}px;font-size:${12 + i * 4}px;animation-delay:${i * 0.8}s">z</b>`;
  fx.insertAdjacentHTML('beforeend', h);
}
function hearts(at, n = 5) {
  let h = ''; for (let i = 0; i < n; i++) h += `<div class="rise" style="position:absolute;left:${at[0] + (i - n / 2) * 18}px;top:${at[1] - (i % 2) * 12}px;animation-delay:${i * 0.22}s">${doodle('heart', 18, 'rh' + i, [0, 0], 'tomato')}</div>`;
  fx.insertAdjacentHTML('beforeend', h);
  setTimeout(() => fx.querySelectorAll('.rise').forEach((e) => e.remove()), 4200);
}

// ---------- the story ----------
let time = 0, tale = null, rest = null, over = false, rounds = 0, hush = 0;
function say(text, s = 0) { line.textContent = text; line.classList.add('on'); hush = s; }
const quiet = () => line.classList.remove('on');
let goal = null, alts = null, picked = -1, patience = 0, wait = 0.6;
/** Wait for a finger on `at` (or, if given, on any of `others`, whose index is then in `picked`). */
function* press(at, w = 1.0, others = null) { goal = at; alts = others; picked = -1; patience = 0; wait = w; yield () => !goal; sound.pop(); }
function fresh(what, ...ids) { S.fresh = what; for (const id of ids) paint(id); S.fresh = ''; }
function* addHearts(n) { for (let i = 0; i < n; i++) { S.hearts++; fresh('hearts', 'hearts'); sound.count(i); yield 0.12; } }

const box_ = (i) => { const [x, y] = L.list; return [x + 21, y + ROW0 + i * rowDy(L.list[3]) + 10]; };
const trayAt = (i) => { const [, , w, h] = L.tray; return cardPt('tray', ...traySpot(i, w, h)); };
const avatarAt = (i) => { const [, , w] = L.friends; return cardPt('friends', avatarX(i, w), 34 + avatarR(w)); };
const wxAt = () => { const [, , w, h] = L.weather; return cardPt('weather', w / 2, h / 2 + 4); };
const moonAt = () => { const [, , w, h] = L.note; return cardPt('note', ...moonSpot(w, h)); };
const goAt = () => { const [, , w, h] = L.go; return cardPt('go', w / 2, h / 2 + 4); };
const balloonAt = () => { const [, , w, h] = L.blanket; const [ax, ay] = seat(0, w, h); return cardPt('blanket', ax + 32, ay - 46); };

function* check(i) {
  const it = S.items[i]; it.on = true; sound.tick(); S.fresh = 'item' + i; paint('list'); S.fresh = ''; yield 0.35; sound.strike(); yield 0.4;
  const [, , lw, lh] = L.list, [, , bw, bh] = L.blanket; sound.peel();
  yield* fly(it.st, cardPt('list', lw - 26, ROW0 + i * rowDy(lh) + 10), cardPt('blanket', ...itemOnBlanket(i, bw, bh)), 26, 26, 0.9);
  sound.stick(); fresh('land' + i, 'blanket'); yield* addHearts(2);
}
function* invite(slot) {
  const name = S.tray[slot]; S.tray[slot] = null; paint('tray'); sound.peel();
  const [, , fw] = L.friends; const [, , tw, th] = L.tray; const cw = (tw - 30) / 2, ch = (th - 36) / 2;
  yield* fly(name, trayAt(slot), avatarAt(S.friends.length), Math.min(cw, ch) - 2, 2 * avatarR(fw) - 2, 0.9);
  S.friends.push(name); sound.stick(); fresh(name, 'friends'); sound.voice(name); yield* addHearts(3);
  return name;
}

function* tell() {
  over = false; const again = rounds++ > 0; const skip = again ? 0 : +(Q.get('act') || 0);
  page.classList.add('story'); goal = null;
  if (again || S.picnic) { S = FRESH(); for (const id in MOVE) MOVE[id] = { away: 0, zoom: 0 }; layout(); }
  sound.song(1); sound.around('day');
  if (skip >= 1) { S.items.forEach((it) => { it.on = true; }); S.hearts = 16; paint('list'); paint('blanket'); paint('hearts'); }
  if (skip >= 2) { S.friends.push('frog', 'bee'); S.tray = [null, null, 'turtle', 'owl']; S.sunny = true; S.hearts = 25; for (const id of ['friends', 'tray', 'weather', 'hearts']) paint(id); }
  if (skip >= 3) { S.day = 12; paint('calendar'); }
  if (skip < 1) {
    say('星期五晚上，小兔在计划明天的野餐。'); yield 3.2;
    say('要带的东西，已经装好两样了。'); nudge('list'); sound.paper(); yield 2.6;
    say('点点冰淇淋，给它打个勾。'); yield* press(() => box_(2)); yield* check(2);
    say('还有气球，也打个勾。'); yield* press(() => box_(3)); yield* check(3);
    say('都装好啦！'); sound.song(2); sound.sparkle(); yield 2.0;
  }
  if (skip < 2) {
    say('谁一起去？小狐狸已经说好了。'); nudge('friends'); sound.voice('fox'); yield 2.8;
    say('点点小青蛙，请它一起去。'); yield* press(() => trayAt(0)); yield* invite(0); say('呱呱！'); yield 1.4;
    say('再请一个朋友，点一张贴纸。');
    yield* press(() => trayAt(1), 1.0, () => [2, 3].map((i) => trayAt(i)));
    const who = yield* invite(picked < 0 ? 1 : picked + 2);
    say({ bee: '小蜜蜂也来，嗡嗡嗡！', turtle: '小乌龟也来，慢慢爬过来了。', owl: '猫头鹰也来，咕咕！' }[who]); yield 2.4;
    say('四个好朋友，正好！'); yield 2.0;
    say('可是，天气卡上画着小雨滴……'); nudge('weather'); sound.drip(); yield 2.8;
    say('点点小雨滴，请雨明天别来。'); yield* press(wxAt);
    sound.drip(); nudge('weather'); yield 0.5; S.sunny = true; sound.click(); fresh('sun', 'weather'); yield 0.25; sound.sparkle(); yield* addHearts(3);
    say('明天是大晴天！'); yield 2.4;
  }
  if (skip < 3) {
    say('该睡觉了，明天要早起。点点月亮。'); yield* press(moonAt);
    sound.night(); sound.song(1, true); sound.around('night'); yield* tween(1.8, (t) => { S.dark = t; });
    night(true); say('晚安，小兔。'); sound.yawn(); yield 3.6;
    night(false); sound.around('day'); yield* tween(1.6, (t) => { S.dark = 1 - t; });
    S.day = 12; sound.morning(); sound.song(2); fresh('cal', 'calendar'); nudge('calendar');
    say('天亮了，星期六到了！'); yield 2.8;
  }
  say('东西带齐了，朋友叫齐了。点“出发！”'); yield* press(goAt);
  sound.fanfare(); $('go').classList.add('press'); yield 0.35; $('go').classList.remove('press'); quiet(); yield 0.3;
  // the page flies off the desk, and the blanket comes to the middle
  sound.swish(); const ids = Object.keys(CARDS).filter((id) => id !== 'blanket');
  yield* tween(1.3, (t) => { ids.forEach((id, i) => { MOVE[id].away = Math.max(0, Math.min(1, t * 1.6 - i * 0.07)); }); });
  S.picnic = 1; S.fresh = 'out'; paint('blanket'); S.fresh = ''; sound.around('out'); sound.song(3);
  yield* tween(1.4, (t) => { MOVE.blanket.zoom = t; });
  [0, 1, 2, 3].forEach((i) => setTimeout(() => sound.voice(S.friends[i]), 300 + i * 280));
  say('大家坐在草地上，一起野餐。'); yield 3.2;
  say('樱桃、小蛋糕、冰淇淋，真好吃！'); yield 2.8;
  say('点点气球，让它飞上天。'); yield* press(balloonAt);
  sound.balloon(); yield* tween(3.4, (t) => { S.fly = t; }); S.fly = 1; paint('blanket');
  say('大家都好开心！'); hearts(cardPt('blanket', L.blanket[2] / 2, L.blanket[3] * 0.35), 6); [0, 1, 2, 3, 4].forEach((k) => setTimeout(() => sound.heart(k), k * 220)); yield 2.8;
  yield* tween(2.4, (t) => { S.dusk = t; }); say('太阳下山了，该回家了。'); yield 2.8;
  quiet(); sound.swish(); sound.around('day'); S.picnic = 2;
  yield* tween(1.4, (t) => { MOVE.blanket.zoom = 1 - t; ids.forEach((id, i) => { MOVE[id].away = Math.max(0, Math.min(1, (1 - t) * 1.6 - (ids.length - 1 - i) * 0.07)); }); S.dusk = 1 - t * 0.4; });
  paint('blanket');
  say('小兔在本子上记下：今天的开心值——'); yield 1.6;
  while (S.hearts < 100) { S.hearts = Math.min(100, S.hearts + 4); fresh('hearts', 'hearts'); sound.count(S.hearts / 4); yield 0.06; }
  nudge('hearts'); sound.sparkle(); say('一百分！'); yield 2.2;
  sound.song(1, true); yield* tween(2.0, (t) => { S.dusk = 0.6 * (1 - t); S.dark = 0.55 * t; });
  say('晚安，小兔。下个星期六见。'); sound.chime(); yield 3.6;
  sound.song(0); over = true; quiet(); yield 0.4; $('again').hidden = false;
}
const begin = () => { tale = tell(); rest = null; };
function on_(dt) { if (!tale) return; if (typeof rest === 'number') { rest -= dt; if (rest > 0) return; } else if (rest && !rest()) return; const r = tale.next(); if (r.done) tale = null; else rest = r.value; }
$('again').addEventListener('click', () => { $('again').hidden = true; quiet(); begin(); });
const mark = $('ring'), auto = Q.has('auto');
function step(dt) {
  time += dt; patience += dt; if (hush > 0 && (hush -= dt) <= 0) quiet(); on_(dt);
  if (auto) { if (!tale && !over && time > 2) begin(); if (goal && patience > 1.4) goal = null; }
  const gl = goal && patience > wait ? goal() : null; mark.classList.toggle('on', !!gl);
  if (gl) { const [x, y] = spot(...gl); mark.style.transform = `translate(${x}px,${y}px)`; }
  sound.play();
}
let was = '';
function draw() {
  for (const id of Object.keys(CARDS)) { const m = MOVE[id]; const k = `${m.away.toFixed(3)},${m.zoom.toFixed(3)}`; if (m.k !== k) { m.k = k; place(id); } }
  // dusk is a warm wash and night a deep blue one, both laid over the whole desk
  const night_ = S.dark, eve = S.dusk * (1 - night_);
  const now = `${night_.toFixed(3)},${eve.toFixed(3)}`;
  if (now !== was) {
    was = now;
    const c = [lerp(255, 236, eve), lerp(255, 160, eve), lerp(255, 120, eve)].map((v, i) => lerp(v, [44, 58, 120][i], night_));
    shade.style.background = `rgb(${c.map(Math.round).join(' ')})`; shade.style.opacity = Math.min(1, night_ * 0.9 + eve * 0.5).toFixed(3);
    line.classList.toggle('dark', night_ > 0.45);
  }
  const bal = $('bal');
  if (bal) { const f = S.fly; bal.style.transform = f ? `translate(${Math.sin(f * 7) * 10 * f}px,${-f * f * 360}px)` : ''; bal.style.opacity = f > 0.8 ? ((1 - f) / 0.2).toFixed(3) : ''; }
}

// ------------------------------------------------------------------ a finger
const CARD_IDS = Object.keys(CARDS);
function cardAt(px, py) {
  for (const id of [...CARD_IDS].reverse()) {
    const [x, y, w, h] = L[id]; const m = MOVE[id]; if (m.away > 0.5) continue;
    const [ax, ay] = cardPt(id, 0, 0), [bx, by] = cardPt(id, w, h);
    if (px >= ax && px <= bx && py >= ay && py <= by) return id;
  }
  return null;
}
function tap(cx, cy) {
  if (!tale && !over) { begin(); return; }
  const far = (p) => { const [a, b] = spot(...p); return Math.hypot(cx - a, cy - b); }, near = Math.max(44, Math.min(innerWidth, innerHeight) * 0.12);
  if (goal) {
    const opts = [[-1, goal()], ...(alts ? alts().map((p, i) => [i, p]) : [])].map(([i, p]) => [i, far(p)]).filter(([, d]) => d < near).sort((a, b) => a[1] - b[1]);
    if (opts.length) { picked = opts[0][0]; goal = null; return; }
  }
  const px = (cx - OX) / K, py = (cy - OY) / K; const id = cardAt(px, py);
  if (!id) return;
  if (S.picnic === 1 && id === 'blanket') {
    const [, , w, h] = L.blanket;
    for (let i = 0; i < S.friends.length; i++) { const [x, y] = seat(i, w, h); if (far(cardPt('blanket', x, y)) < near * 0.7) { sound.voice(S.friends[i]); const el = $('seat' + i); if (el) { el.classList.remove('hop', 'bump'); void el.getBoundingClientRect(); el.classList.add('bump'); } return; } }
    sound.paper(); return;
  }
  if (id === 'hearts' && tale) { S.hearts = Math.min(99, S.hearts + 1); fresh('hearts', 'hearts'); sound.count(S.hearts); return; }
  if (id === 'friends') { for (let i = 0; i < S.friends.length; i++) if (far(avatarAt(i)) < near * 0.6) { sound.voice(S.friends[i]); nudge(id); return; } }
  if (id === 'tray') { for (let i = 0; i < 4; i++) if (S.tray[i] && far(trayAt(i)) < near * 0.6) { sound.voice(S.tray[i]); nudge(id); return; } }
  if (id === 'weather') { (S.sunny ? sound.sparkle : sound.drip)(); nudge(id); return; }
  nudge(id); sound.paper();
}
desk.addEventListener('pointerup', (e) => tap(e.clientX, e.clientY));
const button = $('snd'); let offNow = false; function toggle() { offNow = !offNow; sound.wake(); sound.mute(offNow); button.classList.toggle('off', offNow); button.setAttribute('aria-pressed', String(!offNow)); } button.addEventListener('click', toggle);
addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) toggle(); if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && document.activeElement?.tagName !== 'BUTTON') { sound.wake(); if (!tale && !over) begin(); else { picked = -1; goal = null; } } });

layout();
addEventListener('resize', () => { clearTimeout(layout.t); layout.t = setTimeout(layout, 120); });
let last = 0;
function loop(now) { requestAnimationFrame(loop); const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now; step(dt); draw(); window.__FRAME__ = (window.__FRAME__ || 0) + 1; }
await document.fonts.load('24px Book', '野').catch(() => {});
requestAnimationFrame(loop);
window.__WALK__ = {
  step, draw, renderer: { render() {} }, info: {}, begin, sound, get S() { return S; }, layout,
  spot: (x, y) => spot(x, y), get goal() { const gl = goal && patience > wait ? goal() : null; return gl ? [gl[0], gl[1]] : null; },
  get over() { return over; }, get said() { return line.classList.contains('on') ? line.textContent : ''; },
};
