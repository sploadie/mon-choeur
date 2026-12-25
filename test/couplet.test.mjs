import test from 'node:test';
import assert from 'node:assert/strict';
import { planSession, isKnown, isWholeKnown, applyWhole } from '../js/games/shared/couplet.js';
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

const passesOf = (plan) => plan.filter((e) => e.mode === 'pass').length;

test('a session is one whole couplet, long enough to learn it', () => {
  for (let n = 1; n <= 20; n++) {
    const groups = [{ key: 'a', itemIds: ids('a', n) }, { key: 'b', itemIds: ids('b', 6) }];
    const itemsState = Object.fromEntries(ids('b', 6).map((id, k) => [id, known(`2026-12-0${k + 1}`)]));
    const plan = planSession({ ...base, groups, itemsState });
    const passes = passesOf(plan) / n;
    assert.ok(Number.isInteger(passes) && passes >= 3 && passes <= rules.ladder.length, `${n} lines: ${passes} passes`);
    assert.deepEqual(plan.slice(4, 4 + n).map((e) => e.lineId), ids('a', n)); // after 4 reviews
    assert.equal(plan.filter((e) => e.mode === 'review').length, 4);
    assert.deepEqual(plan.at(-1), { kind: 'group', type: 'close', groupKey: 'a' });
  }
  const four = planSession({ ...base, groups: [{ key: 'a', itemIds: ids('a', 4) }] });
  assert.equal(passesOf(four), 4 * rules.ladder.length);
});

test('from a line: to the end of the couplet, then all of it', () => {
  const groups = [{ key: 'a', itemIds: ids('a', 4) }];
  const itemsState = Object.fromEntries(ids('a', 4).map((id) => [id, known('2027-01-01')]));
  const plan = (from) => order(planSession({ ...base, groups, itemsState, only: 'a', from }));
  assert.deepEqual(plan('a3'), ['a3', 'a4', 'a1', 'a2', 'a3', 'a4', '[a]']);
  assert.deepEqual(plan('a1'), ['a1', 'a2', 'a3', 'a4', '[a]']);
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

test('whole-couplet exercise: every line, with its first letters', () => {
  const g = demo.groups[0];
  const ex = createExercise(demo, { type: 'whole', groupKey: g.key }, makeRng(1));
  assert.equal(ex.lines.length, g.lines.length);
  assert.ok(ex.lines.every((l) => l.vocalise || (l.prompt && l.prompt !== l.text)));
  assert.equal(createExercise(demo, { type: 'whole', groupKey: 'gone' }, makeRng(1)), null);
});
