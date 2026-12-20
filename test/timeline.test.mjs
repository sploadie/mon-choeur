import test from 'node:test';
import assert from 'node:assert/strict';
import { readJson, demoSong } from './helpers.mjs';
import { parseVoice } from '../scripts/notation.mjs';
import { toMidi, moveInScale, midiToHz } from '../js/music/pitch.js';
import { buildPerformance, partNotes, phraseSpan, notesIn, attachSyllables } from '../js/music/timeline.js';

const verger = () => readJson('test/fixtures/le-verger-sous-la-neige.song.json');
const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

/** A small song from notation, for timing tests. */
function tiny(voices, { bpm = 60, directions = [], measures = null, roadmap = null } = {}) {
  const music = Object.fromEntries(Object.entries(voices).map(([p, src]) => [p, parseVoice(src)]));
  const count = Math.max(...Object.values(music).map((m) => m.length));
  return {
    attributes: { time: { beats: 4, beatType: 4 }, tempo: { bpm, beatUnit: 'quarter' } },
    measures: measures ?? Array.from({ length: count }, (_, i) => ({ number: i + 1 })),
    roadmap: roadmap ?? { steps: [] },
    directions,
    music,
  };
}

test('pitch: MIDI, frequency, scale steps', () => {
  assert.equal(toMidi('C4'), 60);
  assert.equal(toMidi('Eb4'), 63);
  assert.equal(toMidi('B#3'), 60);
  assert.equal(toMidi('F##2'), 43);
  assert.equal(toMidi('nonsense'), null);
  close(midiToHz(69), 440);
  assert.equal(moveInScale(64, 1, 0), 65); // E4 -> F4 in C major
  assert.equal(moveInScale(67, -2, -3), 63); // G4 -> Eb4 in E flat major
  assert.equal(moveInScale(66, 1, 0), 67); // F#4 (not in C) -> G4
});

test('timeline: repeat with first and second endings (demo roadmap)', () => {
  const perf = buildPerformance(demoSong());
  const order = perf.instances.map((i) => i.measure);
  assert.equal(order.length, 34);
  assert.equal(order.filter((m) => m === 15).length, 1);
  assert.equal(order.filter((m) => m === 16).length, 1);
  assert.equal(order.filter((m) => m === 3).length, 2);
  assert.deepEqual(order.slice(13, 17), [14, 15, 1, 2]);
  assert.equal(perf.instances[15].verse, 2);
});

test('timeline: no roadmap plays measures once in order', () => {
  const perf = buildPerformance(tiny({ S: 'C4w | D4w | E4w' }));
  assert.deepEqual(perf.instances.map((i) => i.measure), [1, 2, 3]);
  close(perf.duration, 12);
});

test('timeline: tempo change ♩=100 then ♩=60, metre change 3/4 -> 4/4 -> 3/4', () => {
  const perf = buildPerformance(verger());
  const at = (m) => perf.instances.find((i) => i.measure === m);
  close(perf.seconds(at(2).startQ + 1) - perf.seconds(at(2).startQ), 0.6);
  close(perf.seconds(at(6).startQ + 1) - perf.seconds(at(6).startQ), 1);
  assert.equal(at(6).startQ - at(5).startQ, 3);
  assert.equal(at(8).startQ - at(7).startQ, 4);
  assert.equal(at(9).startQ - at(8).startQ, 3);
  // Refrain twice (14-17 then 14-16), then the coda.
  assert.deepEqual(perf.instances.map((i) => i.measure).slice(-7), [16, 17, 14, 15, 16, 18, 19]);
});

test('timeline: tied notes sound as one note', () => {
  const s = partNotes(buildPerformance(demoSong()), 'S');
  const last = s.at(-1);
  assert.equal(last.pitch, 'A4');
  assert.equal(last.endQ - last.startQ, 6); // half note tied to a whole note
  assert.equal(last.measure, 19);
  assert.equal(last.fermata, true);
});

test('timeline: a fermata holds every part', () => {
  const plain = buildPerformance(tiny({ S: 'C4h C4h | C4w', B: 'C3w | C3w' }));
  const held = buildPerformance(tiny({ S: 'C4h^ C4h | C4w', B: 'C3w | C3w' }));
  close(plain.seconds(4), 4);
  close(held.seconds(4), 6);
  const bass = partNotes(held, 'B');
  close(bass[1].start, 6);
});

test('timeline: rit. slows down gradually to about 75 %', () => {
  const perf = buildPerformance(tiny({ S: 'C4w | C4w' }, { directions: [{ type: 'tempo-change', measure: 1, beat: 1, text: 'rit.' }] }));
  const m1 = perf.seconds(4);
  assert.ok(m1 > 4.55 && m1 < 4.65, `measure 1 lasts ${m1}`);
  close(perf.seconds(8) - m1, 4);
});

test('timeline: pickup measure lasts as long as its notes', () => {
  const song = tiny({ S: 'C4q | D4w' }, { measures: [{ number: 0, pickup: true }, { number: 1 }] });
  song.music.S[0].measure = 0;
  song.music.S[1].measure = 1;
  const perf = buildPerformance(song);
  assert.equal(perf.instances[1].startQ, 1);
});

test('timeline: notes of a part, doubtful flag, instrument part', () => {
  const perf = buildPerformance(verger());
  const s = partNotes(perf, 'S');
  assert.ok(s.some((n) => n.measure === 15 && n.doubtful));
  assert.equal(s.filter((n) => n.doubtful).length, 2); // the refrain is sung twice
  const pno = partNotes(perf, 'Pno');
  assert.equal(pno.length, 6);
  assert.deepEqual(partNotes(perf, 'X'), []);
});

test('timeline: phrase spans, first and second time', () => {
  const song = demoSong();
  const perf = buildPerformance(song);
  const ph1 = song.phrases.find((p) => p.id === 'ph1');
  const first = phraseSpan(perf, ph1);
  assert.deepEqual([first.from, first.to], [0, 1]);
  const again = phraseSpan(perf, ph1, { occurrence: 1 });
  assert.deepEqual([again.from, again.to], [15, 16]);
  assert.equal(notesIn(partNotes(perf, 'S'), first.startQ, first.endQ).length, 9);
});

test('timeline: syllables on notes, with beats and with a melisma', () => {
  const song = demoSong();
  const perf = buildPerformance(song);
  const ph9 = song.phrases.find((p) => p.id === 'ph9');
  const span = phraseSpan(perf, ph9);
  const notes = notesIn(partNotes(perf, 'S'), span.startQ, span.endQ);
  const line = song.lyrics.tracks.find((t) => t.id === 'S').lines.find((l) => l.id === 'S-9');
  const syl = attachSyllables(line, notes, perf);
  assert.equal(notes.length, 10);
  assert.deepEqual(syl.map((x) => x.noteIndex), [0, 1, 2, 3, 4, 5, 6, 7, 8]); // "loin" holds notes 8 and 9
});

test('timeline: syllables without beats fill notes in order, held syllables absorb extras', () => {
  const perf = buildPerformance(tiny({ S: 'C4q D4q E4q F4q | G4w' }));
  const notes = partNotes(perf, 'S');
  const line = { syllables: [{ text: 'un' }, { text: 'deux', extend: true }, { text: 'trois' }] };
  assert.deepEqual(attachSyllables(line, notes, perf).map((x) => x.noteIndex), [0, 1, 4]);
});
