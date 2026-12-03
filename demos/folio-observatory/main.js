import { INITIAL_NOTES, createJournalStore, parseQueryParams, createSpringAccordionState, setSpringTarget, stepSpring } from './d04-logic.mjs';
import { createAudioEngine } from '../../shared/audio-engine.js';
import { createFeelEngine, createCornerControls } from '../../shared/feel-engine.js';
import { createEditorialUiSoundscape } from '../../shared/soundscapes/d04-d06-d15-editorial-ui.js';

const query = parseQueryParams(location.search);
const store = createJournalStore(query);
const audioEngine = createAudioEngine({ initialMuted: true });
const feelEngine = createFeelEngine(query.reducedMotion ? { initialReducedMotion: true } : {});
const soundscape = createEditorialUiSoundscape(audioEngine, { quietScale: 0.7 });
const notes = document.querySelector('#notes');
const live = document.querySelector('#live');
const undoButton = document.querySelector('#undo');
const rows = new Map();
const jobs = new Map();
const noteById = new Map(INITIAL_NOTES.map(note => [note.id, note]));
let raf = 0;
let reducedMotion = feelEngine.isReducedMotion();
const options = () => ({ motion: store.getState().settings.motion, reducedMotion });

function updateTelemetry() {
  document.body.dataset.runningSprings = String(jobs.size);
  if (!jobs.size && raf) { cancelAnimationFrame(raf); raf = 0; }
}

function paintDetail(row) {
  const { spring, detail, inner } = row;
  const progress = Math.min(1, Math.max(0, spring.height / (row.fullHeight || 1)));
  detail.style.height = `${spring.height}px`;
  inner.style.opacity = String(progress);
  inner.style.transform = `translateY(${(1 - progress) * -3}px)`;
  if (spring.settled) {
    detail.hidden = spring.target === 0;
    detail.style.height = spring.target > 0 ? 'auto' : '0px';
    inner.style.transform = '';
  }
}

function finishJob(key, job, audible = true) {
  jobs.delete(key);
  if (job.kind === 'exit') job.row.element.remove();
  else if (audible && !reducedMotion) soundscape.playSpringTick({ reducedMotion });
}

function frame(now) {
  raf = 0;
  for (const [key, job] of jobs) {
    stepSpring(job.spring, now - job.last, options());
    job.last = now;
    if (job.kind === 'exit') {
      job.row.element.style.height = `${job.spring.height}px`;
      job.row.element.style.opacity = String(Math.min(1, job.spring.height / job.initialHeight));
    } else paintDetail(job.row);
    if (job.spring.settled) finishJob(key, job);
  }
  updateTelemetry();
  if (jobs.size) raf = requestAnimationFrame(frame);
}

function startJob(key, job) {
  jobs.set(key, { ...job, last: performance.now() });
  updateTelemetry();
  if (!raf) raf = requestAnimationFrame(frame);
}

function settleAll() {
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  for (const [key, job] of jobs) {
    stepSpring(job.spring, 0, { motion: 'instant' });
    if (job.kind === 'detail') paintDetail(job.row);
    finishJob(key, job, false);
  }
  updateTelemetry();
}

function makeRow(note) {
  const element = document.createElement('li');
  element.className = 'note';
  element.dataset.id = note.id;
  // These strings come only from the immutable, local archival collection.
  element.innerHTML = `<article class="note-content" aria-labelledby="open-${note.id}">
    <p class="note-meta">${note.meta}</p>
    <div class="note-heading"><h2><button type="button" class="open" id="open-${note.id}" aria-expanded="false" aria-controls="detail-${note.id}">${note.title}<svg class="chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m5.5 3 5 5-5 5"/></svg></button></h2>
    <button type="button" class="remove" aria-label="移除 ${note.title}">移除</button></div>
    <p class="summary">${note.summary}</p>
    <div class="detail" id="detail-${note.id}" role="region" aria-labelledby="open-${note.id}" aria-hidden="true" hidden><div class="detail-inner"><div class="observation"><p class="detail-label">现场补记 <span lang="en">/ ${note.specimen}</span></p><p class="detail-text">${note.detail}</p></div></div></div>
  </article>`;
  const row = { element, open: element.querySelector('.open'), remove: element.querySelector('.remove'), detail: element.querySelector('.detail'), inner: element.querySelector('.detail-inner'), spring: createSpringAccordionState(), fullHeight: 0 };
  row.open.addEventListener('click', () => toggleNote(note.id));
  row.remove.addEventListener('click', () => removeNote(note.id));
  rows.set(note.id, row);
  return row;
}

function restoreDetail(row, expanded) {
  row.detail.hidden = !expanded;
  row.open.setAttribute('aria-expanded', String(expanded));
  row.detail.setAttribute('aria-hidden', String(!expanded));
  row.fullHeight = expanded ? row.inner.getBoundingClientRect().height : 0;
  row.spring = createSpringAccordionState({ height: row.fullHeight, target: row.fullHeight });
  paintDetail(row);
}

function refreshDock() {
  const state = store.getState();
  undoButton.disabled = !state.removedStack.length;
  document.querySelector('#note-count').textContent = `${String(state.order.length).padStart(2, '0')} 则手记`;
  document.querySelector('#empty').hidden = state.order.length !== 0;
}

function moveFocus(target) {
  const el = target.type === 'remove-button'
    ? rows.get(target.id)?.remove
    : target.type === 'heading'
      ? document.querySelector('#notebook')
      : null;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const inView = rect.top >= 0 && rect.bottom <= window.innerHeight;
  el.focus({ preventScroll: inView });
  if (!inView && typeof el.scrollIntoView === 'function') {
    el.scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });
  }
}

function toggleNote(id) {
  const opening = store.toggle(id);
  if (opening === null) return null;
  const row = rows.get(id);
  row.detail.hidden = false;
  row.fullHeight = row.inner.getBoundingClientRect().height;
  row.open.setAttribute('aria-expanded', String(opening));
  row.detail.setAttribute('aria-hidden', String(!opening));
  setSpringTarget(row.spring, opening ? row.fullHeight : 0, options());
  soundscape.playAccordionFold(opening, { reducedMotion });
  if (row.spring.settled) { jobs.delete(id); paintDetail(row); updateTelemetry(); }
  else startJob(id, { kind: 'detail', row, spring: row.spring });
  return opening;
}

function removeNote(id) {
  const result = store.remove(id);
  if (!result) return null;
  const row = rows.get(id);
  jobs.delete(id);
  const initialHeight = row.element.getBoundingClientRect().height;
  row.element.style.height = `${initialHeight}px`;
  row.element.classList.add('is-exiting');
  row.element.inert = true;
  row.element.setAttribute('aria-hidden', 'true');
  const spring = createSpringAccordionState({ height: initialHeight, target: 0, ...options() });
  if (spring.settled) row.element.remove();
  else startJob(`exit-${id}`, { kind: 'exit', row, spring, initialHeight });
  moveFocus(result.nextFocusTarget);
  live.textContent = `已移除《${noteById.get(id).title}》，可撤销。`;
  soundscape.playItemRemove();
  refreshDock();
  updateTelemetry();
  return result;
}

function undo() {
  const result = store.undo();
  if (!result) return null;
  const { restoredId: id, index, wasExpanded } = result;
  jobs.delete(`exit-${id}`);
  const row = rows.get(id);
  row.element.classList.remove('is-exiting');
  row.element.style.height = '';
  row.element.style.opacity = '';
  row.element.inert = false;
  row.element.removeAttribute('aria-hidden');
  const nextId = store.getState().order[index + 1];
  notes.insertBefore(row.element, nextId ? rows.get(nextId).element : null);
  restoreDetail(row, wasExpanded);
  refreshDock();
  moveFocus(result.focusTarget);
  live.textContent = `已恢复《${noteById.get(id).title}》及原来的${wasExpanded ? '展开' : '折叠'}状态。`;
  soundscape.playItemUndo();
  updateTelemetry();
  return result;
}

function renderCollection() {
  notes.replaceChildren();
  rows.clear();
  const state = store.getState();
  for (const id of state.order) {
    const row = makeRow(noteById.get(id));
    notes.append(row.element);
    restoreDetail(row, state.expandedMap[id]);
  }
  refreshDock();
}

function reset() {
  settleAll();
  const focusWasInNotes = notes.contains(document.activeElement);
  store.reset();
  renderCollection();
  if (focusWasInNotes) moveFocus({ type: 'heading' });
  live.textContent = '已重置，四则手记回到最初的折叠状态。';
  soundscape.playFocusTick();
  return store.getState();
}

function syncSettings() {
  const { settings } = store.getState();
  for (const [key, value] of Object.entries(settings)) {
    document.body.dataset[key] = value;
    document.querySelector(`input[name="${key}"][value="${value}"]`).checked = true;
  }
  document.body.dataset.reducedMotion = String(reducedMotion);
}

function setSettings(patch) {
  const before = store.getState().settings;
  const settings = store.setSettings(patch);
  syncSettings();
  if (settings.motion === 'instant') settleAll();
  if (before.skin !== settings.skin) soundscape.playPaperToggle(settings.skin === 'paper');
  if (Object.keys(settings).some(key => settings[key] !== before[key])) soundscape.playFocusTick();
  return settings;
}

function onReducedMotionChange(isReduced) {
  reducedMotion = typeof isReduced === 'boolean' ? isReduced : feelEngine.isReducedMotion();
  syncSettings();
  if (reducedMotion) settleAll();
}
feelEngine.onReducedMotionChange(onReducedMotionChange);
document.querySelector('.settings').addEventListener('change', event => {
  if (event.target.matches('input[type="radio"]')) setSettings({ [event.target.name]: event.target.value });
});
document.querySelector('.settings').addEventListener('submit', event => event.preventDefault());
undoButton.addEventListener('click', undo);
document.querySelector('#reset').addEventListener('click', reset);
document.addEventListener('keydown', event => {
  const editing = event.target.closest('textarea, [contenteditable]:not([contenteditable="false"]), input:not([type="radio"]):not([type="button"])');
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z' && !event.shiftKey && !event.altKey && !editing && store.getState().removedStack.length) {
    event.preventDefault();
    undo();
  }
});

createCornerControls({
  audioEngine, feelEngine, onReset: reset, position: 'top-right', theme: 'light', showSound: true, showReducedMotion: true,
  toolbarLabel: '声音与辅助设置',
  labels: { unmute: '开启纸页声音', mute: '关闭纸页声音', motionReduced: '开启减少动态效果', motionFull: '关闭减少动态效果', reset: '重置手记' },
});

syncSettings();
renderCollection();
// Observe width only: animating height never feeds back into another measurement.
let lastWidth = notes.getBoundingClientRect().width;
const resizeObserver = new ResizeObserver(() => {
  const width = notes.getBoundingClientRect().width;
  if (Math.abs(width - lastWidth) < 0.1) return;
  lastWidth = width;
  const state = store.getState();
  for (const id of state.order) {
    const row = rows.get(id);
    if (row.detail.hidden) continue;
    row.fullHeight = row.inner.getBoundingClientRect().height;
    if (jobs.has(id)) {
      setSpringTarget(row.spring, state.expandedMap[id] ? row.fullHeight : 0, options());
      jobs.get(id).last = performance.now();
    } else restoreDetail(row, state.expandedMap[id]);
  }
});
resizeObserver.observe(notes);
document.addEventListener('visibilitychange', () => { if (document.hidden) settleAll(); });

window.__D04__ = {
  getState: () => ({ ...store.getState(), reducedMotion, runningSprings: jobs.size, springs: Object.fromEntries([...rows].filter(([id]) => store.getState().order.includes(id)).map(([id, row]) => [id, { ...row.spring }])) }),
  toggleNote, removeNote, undo, reset, setSettings,
};
document.body.dataset.ready = 'true';
