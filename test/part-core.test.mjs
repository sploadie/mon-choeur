import test from 'node:test';
import assert from 'node:assert/strict';
import { readJson, demoSong, englishExample } from './helpers.mjs';
import { buildPartModel, hasNotes, mixVoices, itemById, runsOf } from '../js/games/part/core/model.js';
import { createExercise, firstNoteChoices, alteredVersion, scoreTaps, rules, isApplicable } from '../js/games/part/core/exercises.js';
import { composeSession, isSessionValid } from '../js/games/part/core/session.js';
import { makeRng } from '../js/games/lyrics/core/rng.js';
import { scaleOf } from '../js/music/pitch.js';

const verger = () => readJson('test/fixtures/le-verger-sous-la-neige.song.json');

test('part model: phrases of her part, verses learnt once, vocalises included', () => {
  const s = buildPartModel(demoSong(), 'S');
  assert.deepEqual(s.items.map((i) => i.id), ['ph1', 'ph2', 'ph3', 'ph4', 'ph5', 'ph6', 'ph7', 'ph8', 'ph9', 'ph10']);
  assert.equal(itemById(s, 'ph1').text, 'Au bord de l’eau, le soir descend'.replace('’', "'"));
  const t = buildPartModel(demoSong(), 'T');
  assert.deepEqual(t.items.map((i) => i.id), ['ph1', 'ph3', 'ph5', 'ph6', 'ph7', 'ph8', 'ph9', 'ph10']);
  assert.equal(itemById(t, 'ph1').vocalise, true);
  assert.equal(s.groups.map((g) => g.label).join(','), 'Couplets,Refrain,Coda');
});

test('part model: syllables on her notes, lead-in measure', () => {
  const s = buildPartModel(demoSong(), 'S');
  const ph1 = itemById(s, 'ph1');
  assert.deepEqual(ph1.syllables.map((x) => x.noteIndex), [0, 1, 2, 3, 5, 6, 7, 8]);
  assert.equal(ph1.leadStartQ, ph1.startQ); // first measure of the song: no lead-in
  const ph2 = itemById(s, 'ph2');
  assert.equal(ph2.startQ - ph2.leadStartQ, 4);
});

test('part model: the singer’s real-page features (test song)', () => {
  const s = buildPartModel(verger(), 'S');
  assert.deepEqual(s.items.map((i) => i.id), ['ph1', 'ph3', 'ph4', 'ph6', 'ph7', 'ph8']);
  assert.equal(itemById(s, 'ph6').doubtful, true);
  assert.equal(itemById(s, 'ph7').doubtful, false);
  assert.equal(s.needsCheckNotice, true);
  const a = buildPartModel(verger(), 'A');
  assert.deepEqual(a.items.map((i) => i.id), ['ph1', 'ph2', 'ph3', 'ph4', 'ph5', 'ph6', 'ph7', 'ph8']);
  assert.equal(itemById(a, 'ph6').doubtful, false);
  assert.equal(itemById(a, 'ph2').notes.length, 12); // sixteenth notes included
  assert.equal(buildPartModel(demoSong(), 'S').needsCheckNotice, false);
});

test('part model: availability needs notes for her part', () => {
  assert.equal(hasNotes(demoSong(), 'S'), true);
  assert.equal(hasNotes(verger(), 'Pno'), true);
  const en = englishExample();
  assert.equal(typeof hasNotes(en, 'A'), 'boolean');
  const noMusic = { ...demoSong(), music: undefined };
  assert.equal(hasNotes(noMusic, 'S'), false);
});

test('part exercises: doubtful phrases skip the exact-pitch exercises', () => {
  const s = buildPartModel(verger(), 'S');
  const ph6 = itemById(s, 'ph6');
  assert.equal(isApplicable('firstnote', ph6), false);
  assert.equal(isApplicable('compare', ph6), false);
  assert.equal(rules.nextExerciseType({ level: 1 }, ph6), 'rhythm');
  assert.equal(rules.nextExerciseType({ level: 3 }, ph6), 'singalong');
  assert.equal(createExercise(s, { type: 'firstnote', phraseId: 'ph6' }, 1), null);
  const vocalise = itemById(s, 'ph1');
  assert.equal(isApplicable('rhythm', vocalise), false);
});

test('part exercises: first-note choices', () => {
  const s = buildPartModel(demoSong(), 'S');
  for (let seed = 0; seed < 30; seed++) {
    const item = s.items[seed % s.items.length];
    const { choices, answer } = firstNoteChoices(item, s.range, makeRng(seed));
    assert.equal(choices.length, 3);
    assert.ok(choices.includes(answer));
    assert.deepEqual([...choices].sort((a, b) => a - b), choices);
    assert.ok(choices[1] - choices[0] >= 2 && choices[2] - choices[1] >= 2, choices.join(' '));
    assert.ok(choices.every((m) => m === answer || (Math.abs(m - answer) >= 2 && Math.abs(m - answer) <= 5)));
  }
});

test('part exercises: the altered version changes one note, in the key, never the first', () => {
  const song = verger();
  const s = buildPartModel(song, 'S');
  const item = itemById(s, 'ph7');
  const scale = scaleOf(s.fifths);
  for (let seed = 0; seed < 30; seed++) {
    const { notes, index } = alteredVersion(item, s.fifths, makeRng(seed));
    const diffs = notes.map((n, i) => (n.midi !== item.notes[i].midi ? i : -1)).filter((i) => i >= 0);
    assert.deepEqual(diffs, [index]);
    assert.ok(index > 0);
    assert.ok(scale.has(notes[index].midi % 12));
  }
  const ex = createExercise(s, { type: 'compare', phraseId: 'ph7' }, 'x');
  assert.equal(ex.versions[ex.right], item.notes);
});

test('part exercises: rhythm taps, constant delay compensated', () => {
  const onsets = [1, 1.5, 2, 3, 3.25, 3.5];
  assert.equal(scoreTaps(onsets, onsets).stars, 3);
  const late = scoreTaps(onsets, onsets.map((o) => o + 0.22));
  assert.equal(late.stars, 3);
  assert.ok(Math.abs(late.delay - 0.22) < 1e-9);
  assert.equal(scoreTaps(onsets, [1, 2]).stars, 1);
  const doubled = scoreTaps(onsets, [...onsets, ...onsets.map((o) => o + 0.1)]);
  assert.ok(doubled.stars < 3);
  assert.equal(scoreTaps(onsets, []).hits, 0);
});

test('part session: passes over a couplet, due phrases of others first', () => {
  const s = buildPartModel(demoSong(), 'S');
  const fresh = composeSession({ model: s, itemsState: {}, today: '2026-12-20', rng: makeRng(1) });
  assert.deepEqual(fresh.entries.map((e) => e.lineId), [...Array(6).fill(['ph1', 'ph2', 'ph3', 'ph4']).flat(), undefined]);
  assert.equal(isSessionValid(fresh, s), true);
  const state = { ph6: { level: 2, box: 1, due: '2026-12-19', knewDays: [] } };
  const next = composeSession({ model: s, itemsState: state, today: '2026-12-20', rng: makeRng(1) });
  assert.deepEqual([next.entries[0].lineId, next.entries[0].mode], ['ph6', 'review']);
});

test('part session: the whole couplet closes it once every phrase can be known', () => {
  const s = buildPartModel(demoSong(), 'S');
  const nearly = Object.fromEntries(s.groups[0].itemIds.map((id) => [id, { level: 5, box: 1, due: null, knewDays: [] }]));
  const ses = composeSession({ model: s, itemsState: nearly, today: '2026-12-20', rng: makeRng(1) });
  assert.deepEqual(ses.entries[4], { kind: 'group', type: 'close', groupKey: s.groups[0].key });
  assert.equal(isSessionValid(ses, s), true);
  assert.equal(isSessionValid({ entries: [{ kind: 'group', groupKey: 'gone' }] }, s), false);
});

test('stretches of a couplet: together when they follow, apart after a repeat', () => {
  const s = buildPartModel(demoSong(), 'S');
  for (const g of s.groups) {
    const runs = runsOf(s, g.key);
    assert.deepEqual(runs.flatMap((r) => r.items.map((i) => i.id)).sort(), [...g.itemIds].sort());
    assert.equal(runs.length, 1);
    assert.ok(runs[0].leadStartQ <= runs[0].startQ && runs[0].startQ < runs[0].endQ);
  }
  // Second ending: played after going back to the start of the section.
  const inst = (measure, startQ) => ({ measure, startQ });
  const item = (id, startQ, endQ, measures) => ({ id, startQ, leadStartQ: startQ, endQ, measures });
  const model = {
    groups: [{ key: 'g', itemIds: ['a', 'b1', 'b2'] }],
    items: [item('a', 0, 8, [1, 2]), item('b1', 8, 12, [3, 3]), item('b2', 20, 24, [4, 4])],
    perf: { instances: [inst(1, 0), inst(2, 4), inst(3, 8), inst(1, 12), inst(2, 16), inst(4, 20)] },
  };
  assert.deepEqual(runsOf(model, 'g').map((r) => r.items.map((i) => i.id)), [['a', 'b1'], ['b2']]);
});

test('part mix: presets', () => {
  const s = buildPartModel(demoSong(), 'A');
  const gains = (preset) => Object.fromEntries(mixVoices(s, preset).map((v) => [v.partId, v.gain]));
  assert.equal(gains('without-mine').A, 0);
  assert.ok(gains('without-mine').S > 0);
  assert.equal(gains('only-mine').T, 0);
  assert.ok(gains('focus').A > gains('focus').S);
  assert.equal(mixVoices(s, 'focus').find((v) => v.partId === 'A').pan, 0);
});
