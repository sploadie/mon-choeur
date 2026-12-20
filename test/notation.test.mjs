import test from 'node:test';
import assert from 'node:assert/strict';
import { parseVoice, parseLyricLine, placeSyllables, eventQuarters } from '../scripts/notation.mjs';

const fourFour = () => ({ beats: 4, beatType: 4 });

test('notation: durations, dots, triplets, rests, fermata, doubt', () => {
  const [m] = parseVoice('Eb4q. F#4e Bb3e3 C4e3 D4e3 rq G4h^ A4q?');
  assert.deepEqual(m.events.map(eventQuarters), [1.5, 0.5, 1 / 3, 1 / 3, 1 / 3, 1, 2, 1]);
  assert.equal(m.events[0].pitch, 'Eb4');
  assert.equal(m.events[0].dots, 1);
  assert.deepEqual(m.events[2].tuplet, { actual: 3, normal: 2 });
  assert.equal(m.events[5].type, 'rest');
  assert.equal(m.events[6].fermata, true);
  assert.equal(m.events[7].uncertain.length > 0, true);
  assert.throws(() => parseVoice('H4q'), /bad token/);
});

test('notation: ties across measures, whole-measure rest', () => {
  const ms = parseVoice('C4h E4h~ | E4q~ E4q R', 5);
  assert.equal(ms[1].measure, 6);
  assert.equal(ms[0].events[1].tie, 'start');
  assert.equal(ms[1].events[0].tie, 'continue');
  assert.equal(ms[1].events[1].tie, 'stop');
  assert.equal(ms[1].events[2].measureRest, true);
  assert.throws(() => parseVoice('C4h~ D4h'), /tie/);
});

test('notation: lyric line with hyphens and held syllables', () => {
  const { text, syllables } = parseLyricLine('Au bord de l’eau_ le soir des-cend');
  assert.equal(text, 'Au bord de l’eau le soir descend');
  assert.deepEqual(syllables.map((s) => s.text), ['Au', 'bord', 'de', 'l’eau', 'le', 'soir', 'des', 'cend']);
  assert.equal(syllables[3].extend, true);
  assert.equal(syllables[6].syllabic, 'begin');
  assert.equal(syllables[7].syllabic, 'end');
});

test('notation: syllables placed on notes, ties and melismas skipped, beat in the metre', () => {
  const ms = parseVoice('re C4e D4q~ D4e E4e F4e G4e | A4h. ', 1);
  const syl = parseLyricLine('Quand le_ jour').syllables;
  placeSyllables(syl, ms, { from: 1, to: 2, timeAt: (n) => (n === 2 ? { beats: 3, beatType: 4 } : fourFour()), holds: { 1: 4 } });
  assert.deepEqual(syl.map((s) => [s.measure, s.beat]), [[1, 1.5], [1, 2], [2, 1]]);
  const tooFew = parseLyricLine('un deux').syllables;
  assert.throws(() => placeSyllables(tooFew, ms, { from: 1, to: 2, timeAt: fourFour }), /6 notes but the syllables use 2/);
});
