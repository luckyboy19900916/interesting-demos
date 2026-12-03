/** DOM-free field journal model. Heights are px, velocities px/s, step times ms. */
export const INITIAL_NOTES = Object.freeze([
  { id: 'moss', specimen: 'No. 01', title: '苔藓记号', summary: '注意潮湿边缘颜色随光线的变化。', detail: '在样区外侧取景，保留测量尺与影子作为比对。清晨潮气未散时，叶尖折射呈灰青，午后转为哑光橄榄。', meta: '01 · 潮间带样区' },
  { id: 'shingle', specimen: 'No. 02', title: '海边纸瓦', summary: '一块旧瓦被海水磨出轻微弧面。', detail: '两次观察都从同一侧拍摄，额外记录手指没有遮住的截面。边缘盐霜在干燥二十分钟后最容易辨认。', meta: '02 · 砾石南坡' },
  { id: 'frost', specimen: 'No. 03', title: '午前薄霜', summary: '阳光经过栏杆前，露珠被薄霜覆盖。', detail: '把时间记到分钟，不必为了重拍改变观察顺序。逆光下霜晶维持不足七分钟，宜先记温度再拍特写。', meta: '03 · 木栈北端' },
  { id: 'seeds', specimen: 'No. 04', title: '两枚种子', summary: '同一支果荚上的种子呈现不同重量。', detail: '先称单枚，再记录纸袋的皮重。不从单一果荚推断整片样区，须留样编号待次日复称。', meta: '04 · 沙丘灌丛' },
].map(Object.freeze));

export const SPRING_SPEC = Object.freeze({ openMs: 168, closeMs: 134, dampingRatio: 0.76, maxOvershoot: 1.032 });
const defaults = Object.freeze({ motion: 'spring', skin: 'paper', focus: 'guided' });
const choices = { motion: ['spring', 'instant'], skin: ['paper', 'plain'], focus: ['guided', 'default'] };
const ids = INITIAL_NOTES.map(note => note.id);
function validSettings(settings = {}) {
  return Object.fromEntries(Object.entries(choices).filter(([key, values]) => values.includes(settings[key])).map(([key]) => [key, settings[key]]));
}

export function parseQueryParams(search = '') {
  const params = new URLSearchParams(search);
  return {
    ...defaults, ...validSettings(Object.fromEntries(params)),
    expanded: [...new Set((params.get('expanded') || '').split(',').filter(id => ids.includes(id)))],
    reducedMotion: params.get('reducedMotion') === '1',
  };
}

export function createJournalStore(options = {}) {
  let order = [...ids];
  let expandedMap = Object.fromEntries(ids.map(id => [id, options.expanded?.includes(id) || false]));
  let removedStack = [];
  let settings = { ...defaults, ...validSettings(options.settings || options) };
  const getState = () => ({ order: [...order], expandedMap: { ...expandedMap }, removedStack: removedStack.map(item => ({ ...item })), settings: { ...settings } });
  return {
    getState,
    toggle(id) {
      if (!order.includes(id)) return null;
      expandedMap[id] = !expandedMap[id];
      return expandedMap[id];
    },
    remove(id) {
      const index = order.indexOf(id);
      if (index < 0) return null;
      const record = { id, index, wasExpanded: expandedMap[id] };
      removedStack.push(record);
      order.splice(index, 1);
      delete expandedMap[id];
      const adjacent = order[index] ?? order[index - 1];
      const nextFocusTarget = settings.focus === 'default' ? { type: 'none' }
        : adjacent ? { type: 'remove-button', id: adjacent } : { type: 'heading' };
      return { ...record, nextFocusTarget };
    },
    undo() {
      const record = removedStack.pop();
      if (!record) return null;
      const { id, index, wasExpanded } = record;
      order.splice(index, 0, id);
      expandedMap[id] = wasExpanded;
      return { restoredId: id, index, wasExpanded, focusTarget: { type: 'remove-button', id } };
    },
    reset() {
      order = [...ids];
      expandedMap = Object.fromEntries(ids.map(id => [id, false]));
      removedStack = [];
      return getState();
    },
    setSettings(patch) {
      settings = { ...settings, ...validSettings(patch) };
      return { ...settings };
    },
  };
}

function settle(state) {
  state.height = state.target;
  state.v = 0;
  state.settled = true;
  return state;
}

export function createSpringAccordionState({ height = 0, target = height, v = 0, motion = 'spring', reducedMotion = false } = {}) {
  const state = { height: Math.max(0, height), v, target: Math.max(0, target), extent: Math.max(0, height, target), elapsed: 0, duration: 0, settled: false, motion, reducedMotion };
  return setSpringTarget(state, target, { motion, reducedMotion });
}

/** Retarget in place: never overwrite a live height or velocity on reversal. */
export function setSpringTarget(state, target, options = {}) {
  state.target = Math.max(0, target);
  state.motion = options.motion ?? state.motion;
  state.reducedMotion = options.reducedMotion ?? state.reducedMotion;
  state.elapsed = 0;
  state.opening = state.target > 0;
  state.extent = Math.max(state.extent, state.target);
  state.ceiling = Math.max(state.height, state.extent * SPRING_SPEC.maxOvershoot);
  state.duration = state.motion === 'instant' || state.reducedMotion ? 0 : state.opening ? 168 : 134;
  state.settled = state.height === state.target && state.v === 0;
  if (state.duration === 0) settle(state);
  return state;
}

/**
 * Exact solution of x'' + 2ζω x' + ω²(x-target) = 0 (unit mass).
 * Open: ζ=.76, 2.54% single overshoot. Its second target crossing is
 * calibrated to 168ms, so we settle before a second oscillation can occur.
 * Close: ζ=1, ω=78rad/s; residual at 134ms is <0.034% from rest.
 * Unilateral paper stops dissipate outward velocity at 0 / 1.032× height.
 * Analytical integration remains stable even after a background-tab pause.
 */
export function stepSpring(state, deltaMs, options = {}) {
  if (options.motion === 'instant' || options.reducedMotion === true || state.motion === 'instant' || state.reducedMotion) {
    state.duration = 0;
    return settle(state);
  }
  if (state.settled || !Number.isFinite(deltaMs) || deltaMs <= 0) return state;
  const dt = Math.min(deltaMs, state.duration - state.elapsed) / 1000;
  const x = state.height - state.target;
  const v = state.v;
  if (state.opening) {
    const zeta = SPRING_SPEC.dampingRatio;
    const wd = (2 * Math.PI - Math.acos(zeta)) / (SPRING_SPEC.openMs / 1000);
    const omega = wd / Math.sqrt(1 - zeta * zeta);
    const a = zeta * omega;
    const b = (v + a * x) / wd;
    const decay = Math.exp(-a * dt);
    const cos = Math.cos(wd * dt), sin = Math.sin(wd * dt);
    state.height = state.target + decay * (x * cos + b * sin);
    state.v = decay * ((b * wd - a * x) * cos - (x * wd + a * b) * sin);
  } else {
    const omega = 78;
    const b = v + omega * x;
    const decay = Math.exp(-omega * dt);
    state.height = state.target + (x + b * dt) * decay;
    state.v = (v - omega * b * dt) * decay;
  }
  if (state.height < 0) { state.height = 0; state.v = Math.max(0, state.v); }
  if (state.height > state.ceiling) { state.height = state.ceiling; state.v = Math.min(0, state.v); }
  state.elapsed = Math.min(state.duration, state.elapsed + deltaMs);
  if (state.elapsed >= state.duration) settle(state);
  return state;
}

export function computeContrastRatio(hexA, hexB) {
  const luminance = hex => {
    let value = hex.replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(value)) value = [...value].map(c => c + c).join('');
    if (!/^[0-9a-f]{6}$/i.test(value)) throw new TypeError('Expected a 3- or 6-digit hex color');
    const rgb = [0, 2, 4].map(i => parseInt(value.slice(i, i + 2), 16) / 255)
      .map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
  };
  const a = luminance(hexA), b = luminance(hexB);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
