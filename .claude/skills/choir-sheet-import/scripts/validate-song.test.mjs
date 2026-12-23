// Run: node --test scripts/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { validateSong, eventQuarters, normalizeLetters, validateBundle } from './validate-song.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const example = () => JSON.parse(readFileSync(join(HERE, '..', 'examples', 'lanterns-on-the-river.song.json'), 'utf8'));
const paths = (list) => list.map((e) => e.path);

test('the example song is valid with no warnings', () => {
  const r = validateSong(example());
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings, []);
});

test('a lyrics-only file (no music, no layout) is valid', () => {
  const s = example();
  delete s.music;
  delete s.layout;
  for (const m of s.measures) delete m.system;
  assert.deepEqual(validateSong(s).errors, []);
});

test('unsupported major version is an error', () => {
  const s = example();
  s.formatVersion = '2.0';
  const r = validateSong(s);
  assert.ok(r.errors.some((e) => e.path === '$.formatVersion' && /unsupported major/.test(e.message)));
});

test('newer minor version with an unknown field loads with a warning only', () => {
  const s = example();
  s.formatVersion = '1.3';
  s.meta.mood = 'joyful';
  const r = validateSong(s);
  assert.deepEqual(r.errors, []);
  assert.ok(paths(r.warnings).includes('$.meta.mood'));
});

test('broken phrase reference is an error at the line path', () => {
  const s = example();
  s.lyrics.tracks[0].lines[1].phrase = 'ph9';
  const r = validateSong(s);
  assert.ok(paths(r.errors).includes('$.lyrics.tracks[0].lines[1].phrase'));
});

test('syllables that do not match the line text are an error', () => {
  const s = example();
  s.lyrics.tracks[0].lines[0].text = 'Light the lantern on the river';
  const r = validateSong(s);
  assert.ok(paths(r.errors).includes('$.lyrics.tracks[0].lines[0].text'));
});

test('punctuation and case do not matter when matching syllables', () => {
  const s = example();
  s.lyrics.tracks[0].lines[0].text = 'Light the lanterns, on the river!';
  assert.deepEqual(validateSong(s).errors, []);
});

test('a measure that is too short is a warning, not an error', () => {
  const s = example();
  s.music.S[0].events.pop();
  const r = validateSong(s);
  assert.deepEqual(r.errors, []);
  assert.ok(r.warnings.some((w) => w.path === '$.music.S[0]' && /needs 4/.test(w.message)));
});

test('unknown part and unknown measure references are errors', () => {
  const s = example();
  s.lyrics.tracks[0].parts = ['Sop'];
  s.phrases[0].lastMeasure = 99;
  const r = validateSong(s);
  assert.ok(paths(r.errors).includes('$.lyrics.tracks[0].parts[0]'));
  assert.ok(paths(r.errors).includes('$.phrases[0].lastMeasure'));
});

test('a note without pitch and a bad pitch are errors', () => {
  const s = example();
  delete s.music.S[0].events[0].pitch;
  s.music.S[0].events[1].pitch = 'H4';
  const r = validateSong(s);
  assert.ok(paths(r.errors).includes('$.music.S[0].events[0].pitch'));
  assert.ok(paths(r.errors).includes('$.music.S[0].events[1].pitch'));
});

test('duration arithmetic handles dots and triplets', () => {
  assert.equal(eventQuarters({ duration: 'quarter', dots: 1 }), 1.5);
  assert.equal(eventQuarters({ duration: 'half', dots: 2 }), 3.5);
  assert.equal(eventQuarters({ duration: 'eighth', tuplet: { actual: 3, normal: 2 } }), 1 / 3);
});

test('letter normalisation keeps accents and drops punctuation', () => {
  assert.equal(normalizeLetters("Là-haut, l'été !"), 'làhautlété');
});

test('a file of several songs: each song is checked, repeated ids are errors', () => {
  const other = { ...example(), id: 'other-song' };
  const good = validateBundle({ format: 'choir-songs', formatVersion: '1.0', songs: [example(), other] });
  assert.deepEqual(good.map((r) => [r.id, r.errors.length]), [[example().id, 0], ['other-song', 0]]);
  const twice = validateBundle([example(), example()]);
  assert.deepEqual(paths(twice[1].errors), ['$.id']);
  assert.deepEqual(paths(validateBundle({ format: 'choir-songs', formatVersion: '1.0', songs: [] })[0].errors), ['$.songs']);
});
