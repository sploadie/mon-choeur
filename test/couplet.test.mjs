import test from 'node:test';
import assert from 'node:assert/strict';
import { planSession, partsOf, isKnown, isWholeKnown, applyWhole, nextInGroup } from '../js/games/shared/couplet.js';
import { rules } from '../js/games/lyrics/core/mastery.js';
import { demoSong } from './helpers.mjs';
import { buildModel } from '../js/games/lyrics/core/script.js';
import { createExercise } from '../js/games/lyrics/core/exercises.js';
import { makeRng } from '../js/games/lyrics/core/rng.js';

const today = '2026-12-24';
const demo = buildModel(demoSong(), 'S');
const demoLine = demo.script.lines[demo.firstIndex.get('SA-1')];
const base = { rules, today, itemOf: () => demoLine };
const ids = (prefix, n) => Array.from({ length: n }, (_, k) => `${prefix}${k + 1}`);
const known = (due = null) => ({ level: rules.ladder.length, box: 2, due, last: '2026-12-20', knewDays: [] });
const order = (entries) => entries.map((e) => (e.kind === 'item' ? e.lineId : `[${e.groupKey}]`));

test('a long couplet is cut in equal parts', () => {
  assert.deepEqual(partsOf(ids('a', 8)).map((p) => p.length), [4, 4]);
  assert.deepEqual(partsOf(ids('a', 7)).map((p) => p.length), [7]);
  assert.deepEqual(partsOf(ids('a', 15)).map((p) => p.length), [5, 5, 5]);
  assert.deepEqual(partsOf([]), []);
});

test('sessions stay within 10 entries whatever the couplet length', () => {
  for (let n = 1; n <= 20; n++) {
    const groups = [{ key: 'a', itemIds: ids('a', n) }, { key: 'b', itemIds: ids('b', 3) }];
    const itemsState = { b1: known('2026-12-01'), b2: known('2026-12-02'), b3: known('2026-12-03') };
    const plan = planSession({ ...base, groups, itemsState });
    assert.ok(plan.length <= 10, `${n} lines: ${plan.length}`);
    assert.ok(plan.some((e) => e.mode === 'pass' && e.groupKey === 'a'));
  }
});

test('second part of a long couplet once the first is known', () => {
  const groups = [{ key: 'a', itemIds: ids('a', 8) }];
  const itemsState = Object.fromEntries(ids('a', 4).map((id) => [id, known('2027-01-01')]));
  const plan = planSession({ ...base, groups, itemsState });
  assert.deepEqual(order(plan).slice(0, 4), ['a5', 'a6', 'a7', 'a8']);
  assert.deepEqual([plan[0].i, plan[0].n], [5, 8]);
});

test('a finished couplet gives way to the next, a known but unfinished one does not', () => {
  const groups = [{ key: 'a', itemIds: ids('a', 4) }, { key: 'b', itemIds: ids('b', 4) }];
  const itemsState = Object.fromEntries(ids('a', 4).map((id) => [id, known('2027-01-01')]));
  assert.deepEqual(order(planSession({ ...base, groups, itemsState })).slice(0, 5), ['a1', 'a2', 'a3', 'a4', '[a]']);
  const wholes = { a: { last: today, done: today, knew: null } };
  assert.equal(order(planSession({ ...base, groups, itemsState, wholes }))[0], 'b1');
});

test('one couplet only: no warm-up', () => {
  const groups = [{ key: 'a', itemIds: ids('a', 4) }, { key: 'b', itemIds: ids('b', 4) }];
  const plan = planSession({ ...base, groups, itemsState: { a1: known('2026-12-01') }, only: 'b' });
  assert.ok(plan.every((e) => e.groupKey === 'b'));
  assert.deepEqual(planSession({ ...base, groups, only: 'gone' }), []);
});

test('the whole couplet: known only without help, lost when a line is forgotten', () => {
  const group = { key: 'a', itemIds: ['a1', 'a2'] };
  const items = { a1: known(), a2: known() };
  const itemOf = () => demoLine;
  assert.equal(isKnown(rules, items, group.itemIds, itemOf), true);
  const helped = applyWhole(undefined, { grade: 'knew', helped: true }, today);
  assert.deepEqual(helped, { last: today, done: today, knew: null });
  const knew = applyWhole(helped, { grade: 'knew' }, today);
  assert.equal(isWholeKnown(rules, { items, wholes: { a: knew } }, group, itemOf), true);
  assert.equal(isWholeKnown(rules, { items: { ...items, a2: { ...known(), level: 2 } }, wholes: { a: knew } }, group, itemOf), false);
  assert.equal(applyWhole(undefined, { grade: 'notyet' }, today).done, null);
  assert.equal(isWholeKnown(rules, undefined, group, itemOf), false);
});

test('next line in the couplet', () => {
  const groups = [{ key: 'a', itemIds: ['a1', 'a2'] }, { key: 'b', itemIds: ['b1'] }];
  assert.equal(nextInGroup(groups, 'a1'), 'a2');
  assert.equal(nextInGroup(groups, 'a2'), null);
  assert.equal(nextInGroup(groups, 'zz'), null);
});

test('whole-couplet exercise: every line, with its first letters', () => {
  const g = demo.groups[0];
  const ex = createExercise(demo, { type: 'whole', groupKey: g.key }, makeRng(1));
  assert.equal(ex.lines.length, g.lines.length);
  assert.ok(ex.lines.every((l) => l.vocalise || (l.prompt && l.prompt !== l.text)));
  assert.equal(createExercise(demo, { type: 'whole', groupKey: 'gone' }, makeRng(1)), null);
});
