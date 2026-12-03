import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_NOTES, createJournalStore, parseQueryParams, createSpringAccordionState, setSpringTarget, stepSpring, computeContrastRatio } from './d04-logic.mjs';

test('archival data and validated query settings', () => {
  assert.equal(INITIAL_NOTES.length, 4);
  assert.deepEqual(parseQueryParams('?skin=plain&motion=instant&focus=default&expanded=moss,frost,moss,unknown&reducedMotion=1'), {
    skin: 'plain', motion: 'instant', focus: 'default', expanded: ['moss', 'frost'], reducedMotion: true,
  });
  assert.deepEqual(parseQueryParams('?skin=no&motion=no&focus=no'), { skin: 'paper', motion: 'spring', focus: 'guided', expanded: [], reducedMotion: false });
});

test('168ms opening: bounded single paper lift and exact settlement', () => {
  const s = createSpringAccordionState({ target: 100 });
  assert.equal(s.duration, 168);
  let peak = 0, signChanges = 0, lastSign = 1;
  for (let i = 0; i < 168; i++) {
    stepSpring(s, 1);
    peak = Math.max(peak, s.height);
    const sign = Math.sign(s.v);
    if (sign && sign !== lastSign) { signChanges++; lastSign = sign; }
    assert.ok(s.height >= 0 && s.height <= 103.2);
    if (i < 167) assert.equal(s.settled, false);
  }
  assert.ok(peak > 101 && peak <= 103.2);
  assert.equal(signChanges, 1, 'one lift and return, no wobble');
  assert.equal(s.height, 100);
  assert.equal(s.v, 0);
  assert.equal(s.settled, true);
});

test('134ms critical close is monotonic and never negative', () => {
  const s = createSpringAccordionState({ height: 100, target: 0 });
  let previous = 100;
  assert.equal(s.duration, 134);
  for (let i = 0; i < 134; i++) {
    stepSpring(s, 1);
    assert.ok(s.height >= 0 && s.height <= previous);
    previous = s.height;
  }
  assert.equal(s.height, 0);
  assert.equal(s.v, 0);
  assert.equal(s.settled, true);
});

test('reversal preserves physical position and velocity, including 60ms triple click', () => {
  for (const delay of [1, 8, 16, 20, 29, 60, 120, 165]) {
    const s = createSpringAccordionState({ target: 120 });
    stepSpring(s, delay);
    for (const target of [0, 120, 0, 120]) {
      const { height, v } = s;
      setSpringTarget(s, target);
      assert.equal(s.height, height);
      assert.equal(s.v, v);
      stepSpring(s, 20);
      assert.ok(s.height >= 0 && s.height <= 120 * 1.032);
    }
    stepSpring(s, 1000);
    assert.equal(s.height, 120);
    assert.equal(s.settled, true);
  }
});

test('analytical spring is independent of frame rate', () => {
  const a = createSpringAccordionState({ target: 100 });
  const b = createSpringAccordionState({ target: 100 });
  stepSpring(a, 120);
  for (let i = 0; i < 120; i++) stepSpring(b, 1);
  assert.ok(Math.abs(a.height - b.height) < 1e-10);
  assert.ok(Math.abs(a.v - b.v) < 1e-9);
});

test('instant and reduced motion settle synchronously, even mid-flight', () => {
  for (const opts of [{ motion: 'instant' }, { reducedMotion: true }]) {
    const s = createSpringAccordionState({ target: 80, ...opts });
    assert.equal(s.duration, 0);
    assert.equal(s.height, 80);
    assert.equal(s.v, 0);
    const moving = createSpringAccordionState({ target: 80 });
    stepSpring(moving, 20);
    stepSpring(moving, 0, opts);
    assert.equal(moving.height, 80);
    assert.equal(moving.duration, 0);
    assert.equal(moving.settled, true);
  }
});

function permutations(items) { return items.length ? items.flatMap((id, i) => permutations(items.filter((_, j) => i !== j)).map(rest => [id, ...rest])) : [[]]; }
test('all 24 removal orders restore exact order and expanded states via LIFO', () => {
  const ids = INITIAL_NOTES.map(n => n.id);
  for (const removalOrder of permutations(ids)) {
    const store = createJournalStore({ expanded: ['moss', 'frost'] });
    const initial = store.getState();
    const snapshots = [];
    for (const id of removalOrder) {
      snapshots.push(store.getState());
      const before = store.getState();
      const index = before.order.indexOf(id);
      const result = store.remove(id);
      assert.deepEqual(store.getState().removedStack.at(-1), { id, index, wasExpanded: before.expandedMap[id] });
      const remaining = store.getState().order;
      assert.deepEqual(result.nextFocusTarget, remaining.length ? { type: 'remove-button', id: remaining[index] ?? remaining[index - 1] } : { type: 'heading' });
    }
    for (const id of [...removalOrder].reverse()) {
      const before = snapshots.pop();
      const restored = store.undo();
      assert.deepEqual(restored, { restoredId: id, index: before.order.indexOf(id), wasExpanded: before.expandedMap[id], focusTarget: { type: 'remove-button', id } });
      assert.deepEqual(store.getState(), before);
    }
    assert.deepEqual(store.getState(), initial);
  }
});

test('default focus is honest; reset and snapshots do not leak mutable state', () => {
  const store = createJournalStore({ focus: 'default' });
  assert.equal(store.toggle('moss'), true);
  assert.deepEqual(store.remove('moss').nextFocusTarget, { type: 'none' });
  assert.equal(store.remove('moss'), null);
  assert.equal(store.toggle('unknown'), null);
  const snapshot = store.getState();
  snapshot.order.length = 0;
  snapshot.removedStack[0].index = 99;
  assert.equal(store.getState().order.length, 3);
  assert.equal(store.undo().index, 0);
  store.reset();
  assert.equal(store.undo(), null);
  assert.ok(Object.values(store.getState().expandedMap).every(value => value === false));
  assert.equal(store.getState().settings.focus, 'default');
});

test('AAA text and strong focus contrast in both skins', () => {
  for (const background of ['#f6f2e7', '#fcfcfa']) {
    for (const ink of ['#1d2420', '#3f4640', '#16432f', '#7c3424']) assert.ok(computeContrastRatio(ink, background) >= 7, `${ink} on ${background}`);
  }
  assert.ok(computeContrastRatio('#16432f', '#dad0bc') >= 7);
  assert.equal(computeContrastRatio('#000', '#fff'), 21);
});
