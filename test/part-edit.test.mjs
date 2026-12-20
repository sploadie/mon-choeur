import test from 'node:test';
import assert from 'node:assert/strict';
import { readJson, demoSong } from './helpers.mjs';
import { buildPartModel, itemById } from '../js/games/part/core/model.js';
import { midiToPitch, frenchName, setNotePitch, confirmMeasures, itemMeasures, setPartChecked } from '../js/games/part/core/edit.js';

const verger = () => readJson('test/fixtures/le-verger-sous-la-neige.song.json');

test('pitch names: spelled with the key, French names without octave', () => {
  assert.equal(midiToPitch(63, -3), 'Eb4');
  assert.equal(midiToPitch(61, 2), 'C#4');
  assert.equal(midiToPitch(60), 'C4');
  assert.equal(midiToPitch(500), 'B8');
  assert.equal(frenchName('Eb4'), 'Mi♭');
  assert.equal(frenchName('F#3'), 'Fa♯');
  assert.equal(frenchName('G5'), 'Sol');
});

test('fixing a doubtful note: new pitch, no longer doubtful, original song untouched', () => {
  const song = verger();
  const before = JSON.stringify(song);
  const model = buildPartModel(song, 'S');
  const item = model.items.find((i) => i.notes.some((n) => n.doubtful));
  const k = item.notes.findIndex((n) => n.doubtful);
  const note = item.notes[k];
  const fixed = setNotePitch(song, 'S', note.refs, note.midi + 2, model.fifths);
  assert.equal(JSON.stringify(song), before);
  const after = itemById(buildPartModel(fixed, 'S'), item.id).notes[k];
  assert.equal(after.midi, note.midi + 2);
  assert.equal(after.doubtful, false);
});

test('a tied note changes as one and still sounds as one note', () => {
  const song = demoSong();
  const model = buildPartModel(song, 'S');
  const item = model.items.find((i) => i.notes.some((n) => n.refs.length > 1));
  const k = item.notes.findIndex((n) => n.refs.length > 1);
  const note = item.notes[k];
  const fixed = setNotePitch(song, 'S', note.refs, note.midi - 1, model.fifths);
  const again = itemById(buildPartModel(fixed, 'S'), item.id);
  assert.equal(again.notes.length, item.notes.length);
  assert.equal(again.notes[k].midi, note.midi - 1);
  assert.equal(again.notes[k].endQ - again.notes[k].startQ, note.endQ - note.startQ);
});

test('confirming a phrase clears its doubt and her voice from the warning', () => {
  const song = verger();
  const model = buildPartModel(song, 'S');
  const item = model.items.find((i) => i.doubtful);
  const measures = itemMeasures(item);
  const done = confirmMeasures(song, 'S', measures);
  assert.equal(itemById(buildPartModel(done, 'S'), item.id).doubtful, false);
  for (const issue of done.confidence.issues) {
    if (issue.measure != null && measures.includes(issue.measure) && issue.severity !== 'info') {
      assert.ok(issue.parts?.length && !issue.parts.includes('S'));
    }
  }
  // Other voices keep their warnings.
  const sameAlto = buildPartModel(done, 'A').items.map((i) => i.doubtful);
  assert.deepEqual(sameAlto, buildPartModel(song, 'A').items.map((i) => i.doubtful));
});

test('part checked removes the unchecked-notes notice', () => {
  const song = verger();
  assert.equal(buildPartModel(song, 'S').needsCheckNotice, true);
  assert.equal(buildPartModel(setPartChecked(song, 'S'), 'S').needsCheckNotice, false);
});
