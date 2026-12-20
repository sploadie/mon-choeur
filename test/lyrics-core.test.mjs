import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demoSong, englishExample } from './helpers.mjs';
import { tokenize, initials, isContentWord, normalizeLetters, matchCase } from '../js/games/lyrics/core/text.js';
import { buildScript, buildModel, learningItems } from '../js/games/lyrics/core/script.js';
import { wordChoices, wordPool, nextLineChoices } from '../js/games/lyrics/core/distractors.js';
import { createExercise, LADDER } from '../js/games/lyrics/core/exercises.js';
import {
  applyResult, emptyItem, itemMastery, nextExerciseType, isReady, starsFromMistakes, isDue,
} from '../js/games/lyrics/core/mastery.js';
import { composeSession, advance, isFinished, isSessionValid } from '../js/games/lyrics/core/session.js';
import { makeRng } from '../js/games/lyrics/core/rng.js';

// --- text --------------------------------------------------------------------

test('tokenize keeps elisions and attaches lone punctuation', () => {
  const t = tokenize("Au bord de l'eau, le soir !");
  assert.deepEqual(t.map((w) => w.display), ['Au', 'bord', 'de', "l'eau,", 'le', 'soir !']);
  assert.equal(t[3].bare, "l'eau");
  assert.equal(t[3].norm, 'leau');
  assert.deepEqual(tokenize('peut-être').map((w) => w.bare), ['peut-être']);
});

test('content words skip French small words and elided articles', () => {
  const [au, bord, , eau] = tokenize("Au bord de l'eau");
  assert.equal(isContentWord(au, 'fr'), false);
  assert.equal(isContentWord(bord, 'fr'), true);
  assert.equal(isContentWord(eau, 'fr'), true); // "eau" after removing l'
  assert.equal(isContentWord(tokenize('jusqu’au')[0], 'fr'), false);
});

test('initials and case helpers', () => {
  assert.equal(initials("Au bord de l'eau, le soir !"), "A… b… d… l'e…, l… s… !");
  assert.equal(matchCase('lanterne', 'Allume'), 'Lanterne');
  assert.equal(matchCase('Nuit', 'soir'), 'nuit');
  assert.equal(normalizeLetters("L'Été !"), 'lété');
});

// --- script ------------------------------------------------------------------

test('soprano script follows the roadmap: verse 1, ending 1, verse 2, refrain, coda', () => {
  const s = buildScript(demoSong(), 'S');
  assert.deepEqual(s.lines.map((l) => l.lineId), [
    'SA-1', 'SA-2', 'SA-3', 'SA-4', 'SA-5', 'SA-6', 'SA-7', 'SA-8',
    'SA-v2-1', 'SA-v2-2', 'SA-v2-3', 'SA-v2-4', 'SA-5', 'SA-6', 'SA-7',
    'S-9', 'S-10',
  ]);
  assert.equal(s.orderComplete, true);
  assert.equal(s.lines[12].pass, 2);
});

test('alto gets shared-staff lines and its own coda lines', () => {
  const ids = buildScript(demoSong(), 'A').lines.map((l) => l.lineId);
  assert.ok(ids.includes('SA-1') && ids.includes('A-9') && !ids.includes('S-9'));
});

test('tenor: vocalises kept as context, reused for verse 2, never learning items', () => {
  const s = buildScript(demoSong(), 'T');
  assert.deepEqual(s.lines.slice(0, 2).map((l) => [l.lineId, l.vocalise]), [['TB-1', true], ['TB-3', true]]);
  assert.equal(s.lines.filter((l) => l.lineId === 'TB-1').length, 2); // sung in both passes
  const items = learningItems(s).map((l) => l.lineId);
  assert.deepEqual(items, ['TB-5', 'TB-6', 'TB-7', 'TB-9']);
});

test('no roadmap: phrase order once, flagged as possibly incomplete', () => {
  const song = demoSong();
  delete song.roadmap.steps;
  song.roadmap.steps = [];
  const s = buildScript(song, 'S');
  assert.equal(s.orderComplete, false);
  assert.equal(s.lines.length, 10);
  assert.equal(s.lines[0].lineId, 'SA-1');
});

test('groups split the verses: Couplet 1, Refrain, Couplet 2, Coda', () => {
  const m = buildModel(demoSong(), 'S');
  assert.deepEqual(m.groups.map((g) => g.label), ['Couplet 1', 'Refrain', 'Couplet 2', 'Coda']);
  assert.deepEqual(m.groups[1].itemIds, ['SA-5', 'SA-6', 'SA-7', 'SA-8']);
});

test('english example works too (partial song, highlighted soprano)', () => {
  const m = buildModel(englishExample(), 'S');
  assert.deepEqual(m.items.map((l) => l.lineId), ['S-1', 'S-2', 'SA-3', 'SA-4']);
  assert.equal(m.script.lines.length, 8); // refrain sung twice
  assert.equal(m.script.orderComplete, false);
});

// --- distractors ---------------------------------------------------------------

test('word choices are never equivalent to the answer', () => {
  const song = demoSong();
  const pool = wordPool(song);
  for (let seed = 0; seed < 50; seed++) {
    const answer = tokenize('lanterne,')[0];
    const choices = wordChoices(answer, pool, makeRng(seed), 'fr');
    assert.equal(choices.length, 2);
    for (const c of choices) assert.notEqual(normalizeLetters(c), 'lanterne');
    assert.notEqual(normalizeLetters(choices[0]), normalizeLetters(choices[1]));
  }
});

test('elided words: only the core word is asked, never duplicated by a distractor', () => {
  const pool = tokenize("l'eau eau d'eau soir nuit barques");
  for (let seed = 0; seed < 30; seed++) {
    const choices = wordChoices(tokenize("l'eau,")[0], pool, makeRng(seed), 'fr');
    assert.ok(!choices.some((c) => normalizeLetters(c) === 'eau'), String(choices));
  }
  const m = buildModel(demoSong(), 'S');
  for (let seed = 0; seed < 30; seed++) {
    const ex = createExercise(m, { type: 'missing', lineId: 'SA-1' }, seed);
    for (const q of ex.questions) {
      if (q.blank === 3) {
        assert.equal(q.prefix, "l'");
        assert.equal(q.answer, 'eau');
      }
      assert.ok(q.choices.every((c) => !c.includes("'")), String(q.choices));
    }
  }
});

test('word choices fall back to a word list when the song is tiny', () => {
  const choices = wordChoices(tokenize('soleil')[0], tokenize('soleil soleil'), makeRng(1), 'fr');
  assert.equal(choices.length, 2);
  assert.ok(!choices.some((c) => normalizeLetters(c) === 'soleil'));
});

test('repeat trap: on the 2nd refrain, the 1st-time continuation is offered as distractor', () => {
  const s = buildScript(demoSong(), 'S');
  const secondSA7 = s.lines.findIndex((l, i) => i > 8 && l.lineId === 'SA-7');
  for (let seed = 0; seed < 20; seed++) {
    const q = nextLineChoices(s, secondSA7, makeRng(seed));
    assert.equal(q.answer, 'Et la lanterne brille au loin');
    assert.ok(q.choices.includes('Encore une fois !'), `seed ${seed}: ${q.choices}`);
    assert.equal(new Set(q.choices.map(normalizeLetters)).size, 3);
  }
});

test('verse trap: after verse 2 line 1, the verse 1 line 2 is a preferred distractor', () => {
  const s = buildScript(demoSong(), 'S');
  const i = s.lines.findIndex((l) => l.lineId === 'SA-v2-1');
  const q = nextLineChoices(s, i, makeRng(3));
  assert.equal(q.answer, 'et les étoiles entrent en danse');
  assert.ok(q.choices.includes('les barques dorment doucement'));
});

// --- exercises -----------------------------------------------------------------

test('every exercise type is deterministic per seed', () => {
  const m = buildModel(demoSong(), 'A');
  const specs = [
    ...LADDER.map((type) => ({ type, lineId: 'SA-v2-2' })),
    { type: 'next', groupKey: m.groups[0].key },
    { type: 'order', groupKey: m.groups[1].key },
    { type: 'chain' },
  ];
  for (const spec of specs) {
    const a = createExercise(m, spec, 'seed-1');
    const b = createExercise(m, spec, 'seed-1');
    assert.ok(a, spec.type);
    assert.deepEqual(a, b, spec.type);
  }
});

test('missing word: 2 blanks on long lines, 3 distinct choices including the answer', () => {
  const m = buildModel(demoSong(), 'S');
  const ex = createExercise(m, { type: 'missing', lineId: 'SA-v2-2' }, 7);
  assert.equal(ex.questions.length, 2);
  for (const q of ex.questions) {
    assert.equal(q.choices.length, 3);
    assert.ok(q.choices.includes(q.answer));
    assert.equal(new Set(q.choices.map(normalizeLetters)).size, 3);
  }
  assert.equal(ex.prev.text, 'Au bord de l\'eau, la nuit s\'avance');
});

test('build: long lines are split in two rounds, shuffled', () => {
  const song = demoSong();
  song.lyrics.tracks[0].lines[0].text = 'Au bord de l\'eau le soir descend sur les barques endormies';
  song.lyrics.tracks[0].lines[0].syllables = [{ text: 'Au bord de l\'eau le soir descend sur les barques endormies', measure: 1 }];
  const m = buildModel(song, 'S');
  const ex = createExercise(m, { type: 'build', lineId: 'SA-1' }, 3);
  assert.deepEqual(ex.rounds.map((r) => r.words.length), [6, 5]);
  assert.ok(ex.rounds.every((r) => r.order.some((v, i) => v !== i)));
});

test('build does not apply to 1-2 word lines; chain starts with the first line', () => {
  const m = buildModel(englishExample(), 'T');
  const chain = createExercise(m, { type: 'chain' }, 1);
  assert.equal(chain.questions[0].fromIndex, -1);
  assert.equal(chain.questions[0].answer, 'Light the lanterns on the river');
  const short = { ...m.items[0], words: tokenize('Ah oui') };
  assert.equal(nextExerciseType({ level: 2 }, short), 'letters');
});

test('order: at most 5 lines, never already in order', () => {
  const m = buildModel(demoSong(), 'S');
  const ex = createExercise(m, { type: 'order', groupKey: m.groups[1].key }, 11);
  assert.equal(ex.lines.length, 4);
  assert.ok(ex.order.some((v, i) => v !== i));
});

// --- mastery -------------------------------------------------------------------

test('ladder: pass unlocks next level, "not yet" goes back to first letters', () => {
  const line = buildModel(demoSong(), 'S').items[0];
  let it = emptyItem();
  assert.equal(nextExerciseType(it, line), 'discover');
  it = applyResult(it, 'discover', { stars: 3 }, '2026-12-20');
  it = applyResult(it, 'missing', { stars: starsFromMistakes(1) }, '2026-12-20');
  assert.equal(it.level, 2);
  assert.equal(nextExerciseType(it, line), 'build');
  it = applyResult(it, 'build', { stars: 1 }, '2026-12-20');
  assert.equal(it.level, 2);
  assert.equal(it.due, '2026-12-20');
  it = applyResult(it, 'build', { stars: 3 }, '2026-12-20');
  it = applyResult(it, 'letters', { grade: 'almost' }, '2026-12-20');
  it = applyResult(it, 'memory', { grade: 'knew' }, '2026-12-20');
  assert.equal(it.level, 5);
  assert.equal(it.due, '2026-12-21');
  assert.ok(itemMastery(it) > 75);
  it = applyResult(it, 'memory', { grade: 'notyet' }, '2026-12-21');
  assert.equal(it.level, 3);
  assert.equal(it.due, '2026-12-21');
  assert.equal(nextExerciseType(it, line), 'letters');
});

test('reviews space out: 1, 3, 7, 14, 30 days', () => {
  let it = { ...emptyItem(), level: 5, box: 1 };
  const dues = [];
  let day = '2026-12-01';
  for (let k = 0; k < 5; k++) {
    it = applyResult(it, 'memory', { grade: 'knew' }, day);
    dues.push(it.due);
    day = it.due;
  }
  assert.deepEqual(dues, ['2026-12-04', '2026-12-11', '2026-12-25', '2027-01-24', '2027-02-23']);
  assert.equal(isDue(it, '2027-02-22'), false);
  assert.equal(isDue(it, '2027-02-23'), true);
});

test('readiness needs two different days of "knew it" on every line + full run', () => {
  const ids = ['a', 'b'];
  const items = { a: { knewDays: ['2026-12-01', '2026-12-02'] }, b: { knewDays: ['2026-12-02'] } };
  assert.equal(isReady(items, ids, '2026-12-02'), false);
  items.b.knewDays.push('2026-12-03');
  assert.equal(isReady(items, ids, null), false);
  assert.equal(isReady(items, ids, '2026-12-03'), true);
});

// --- session -------------------------------------------------------------------

test('first session: climbs the first lines then an order exercise, max 10', () => {
  const m = buildModel(demoSong(), 'S');
  const s = composeSession({ model: m, itemsState: {}, today: '2026-12-20', rng: makeRng(1) });
  assert.ok(s.entries.length <= 10);
  assert.deepEqual(s.entries.slice(0, 6).map((e) => e.lineId), ['SA-1', 'SA-1', 'SA-1', 'SA-2', 'SA-2', 'SA-2']);
  assert.equal(s.entries.at(-1).kind, 'group');
});

test('due reviews come first, oldest first', () => {
  const m = buildModel(demoSong(), 'S');
  const itemsState = {
    'SA-3': { ...emptyItem(), level: 5, box: 2, due: '2026-12-19' },
    'SA-1': { ...emptyItem(), level: 5, box: 2, due: '2026-12-18' },
    'SA-2': { ...emptyItem(), level: 5, box: 2, due: '2026-12-30' },
  };
  const s = composeSession({ model: m, itemsState, today: '2026-12-20', rng: makeRng(1) });
  assert.deepEqual(s.entries.slice(0, 2).map((e) => [e.lineId, e.mode]), [['SA-1', 'review'], ['SA-3', 'review']]);
  assert.equal(s.entries[2].lineId, 'SA-4');
});

test('everything mastered: practise ahead and the full-song run', () => {
  const m = buildModel(demoSong(), 'S');
  const itemsState = Object.fromEntries(m.items.map((l) => [l.lineId, { ...emptyItem(), level: 5, box: 3, due: '2027-01-10' }]));
  const s = composeSession({ model: m, itemsState, today: '2026-12-20', rng: makeRng(1) });
  assert.equal(s.entries.filter((e) => e.kind === 'item').length, 4);
  assert.deepEqual(s.entries.at(-1), { kind: 'song', type: 'chain' });
});

test('"not yet" adds one retry later in the session; resume keeps results', () => {
  const m = buildModel(demoSong(), 'S');
  let s = composeSession({ model: m, itemsState: {}, today: '2026-12-20', rng: makeRng(1) });
  const n = s.entries.length;
  s = advance(s, { stars: 3 });
  s = advance(s, { grade: 'notyet', stars: 1 }); // SA-1 still has a step later: no retry needed
  assert.equal(s.entries.length, n);
  s = advance(s, { grade: 'notyet', stars: 1 }); // last SA-1 step: retry 3 entries later
  assert.equal(s.entries.length, n + 1);
  assert.deepEqual(s.entries[5], { kind: 'item', lineId: 'SA-1', mode: 'retry' });
  s = advance(s, { grade: 'notyet', stars: 1 }); // SA-2 has later steps: no retry
  assert.equal(s.entries.length, n + 1);
  const resumed = JSON.parse(JSON.stringify(s));
  assert.equal(resumed.index, 4);
  assert.equal(resumed.results.length, 4);
  assert.equal(isSessionValid(resumed, m), true);
  while (!isFinished(s)) s = advance(s, { stars: 3 });
  assert.equal(isFinished(s), true);
});

test('stored session referencing a removed line is discarded', () => {
  const m = buildModel(demoSong(), 'S');
  assert.equal(isSessionValid({ entries: [{ kind: 'item', lineId: 'gone' }] }, m), false);
});
