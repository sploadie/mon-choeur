import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demoSong, englishExample } from './helpers.mjs';
import { addDays, daysBetween } from '../js/core/dates.js';
import { checkSong, SongFormatError, singableParts, suggestedPart, isIncomplete, allLineIds } from '../js/core/song-model.js';
import {
  emptyProgress, migrate, gameState, recordPracticeDay, currentStreak, pruneSong, makeBackup, readBackup,
} from '../js/core/progress.js';
import { createStore, memoryBackend, KEYS } from '../js/core/storage.js';
import { loadLibrary, parseSongsFile } from '../js/core/library.js';

test('dates: month and year boundaries', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(daysBetween('2026-12-30', '2027-01-02'), 3);
});

test('song model: format checks', () => {
  assert.equal(checkSong(demoSong()).id, 'la-lanterne-du-lac');
  assert.throws(() => checkSong({ hello: 1 }), (e) => e instanceof SongFormatError && e.code === 'not-a-song');
  assert.throws(() => checkSong({ ...demoSong(), formatVersion: '2.0' }), (e) => e.code === 'unsupported-version');
  assert.doesNotThrow(() => checkSong({ ...demoSong(), formatVersion: '1.4', futureField: true }));
  const broken = demoSong();
  delete broken.lyrics;
  assert.throws(() => checkSong(broken), (e) => e.code === 'incomplete-file');
});

test('song model: singable parts and suggestion', () => {
  assert.deepEqual(singableParts(demoSong()).map((p) => p.id), ['S', 'A', 'T', 'B']);
  assert.equal(suggestedPart(demoSong()), null);
  assert.equal(suggestedPart(englishExample()), 'S');
  assert.equal(isIncomplete(englishExample()), true);
  assert.equal(isIncomplete(demoSong()), false);
  assert.ok(allLineIds(demoSong()).has('SA-v2-3'));
});

test('progress: migrate tolerates garbage and keeps known data', () => {
  assert.deepEqual(migrate(null), emptyProgress());
  assert.deepEqual(migrate('oops'), emptyProgress());
  const m = migrate({ version: 1, settings: { textScale: 7 }, songs: { x: { part: 'A', parts: {} } } });
  assert.equal(m.settings.textScale, 1);
  assert.equal(m.songs.x.part, 'A');
  assert.equal(m.streak.count, 0);
  const future = { version: 9, whatever: true };
  assert.equal(migrate(future), future);
});

test('progress: streak counts consecutive days', () => {
  const p = emptyProgress();
  recordPracticeDay(p, '2026-12-20');
  recordPracticeDay(p, '2026-12-20');
  recordPracticeDay(p, '2026-12-21');
  assert.equal(p.streak.count, 2);
  assert.equal(currentStreak(p, '2026-12-22'), 2);
  assert.equal(currentStreak(p, '2026-12-23'), 0);
  recordPracticeDay(p, '2026-12-25');
  assert.equal(p.streak.count, 1);
  assert.equal(p.streak.best, 2);
});

test('progress: prune drops removed lines and stale sessions only', () => {
  const p = emptyProgress();
  const g = gameState(p, 'song', 'A', 'lyrics');
  g.items = { keep: { level: 3 }, gone: { level: 5 } };
  g.session = { entries: [] };
  pruneSong(p, 'song', new Set(['keep']));
  assert.deepEqual(Object.keys(g.items), ['keep']);
  assert.equal(g.session, null);
});

test('progress: backup round trip, rejects other files', () => {
  const p = emptyProgress();
  gameState(p, 's', 'S', 'lyrics').items = { a: { level: 2 } };
  const text = makeBackup(p, { s: demoSong() });
  const back = readBackup(text);
  assert.equal(back.progress.songs.s.parts.S.games.lyrics.items.a.level, 2);
  assert.equal(back.importedSongs.s.id, 'la-lanterne-du-lac');
  assert.throws(() => readBackup('{"format":"choir-song"}'), /not-a-backup/);
  assert.throws(() => readBackup('not json'), /not-a-backup/);
});

test('storage: survives corrupt values and round-trips', () => {
  const backend = memoryBackend();
  backend.setItem(KEYS.progress, '{corrupt');
  const store = createStore(backend);
  assert.deepEqual(store.loadProgress(), emptyProgress());
  const p = emptyProgress();
  p.settings.textScale = 1.5;
  store.saveProgress(p);
  assert.equal(createStore(backend).loadProgress().settings.textScale, 1.5);
  const failing = { getItem: () => null, setItem: () => { throw new Error('quota'); } };
  assert.equal(createStore(failing).saveProgress(p), false);
});

const fakeFetch = (files) => async (path) => {
  if (!(path in files)) throw new Error('404');
  return structuredClone(files[path]);
};

test('library: demo shown only when nothing else is available', async () => {
  const files = {
    'songs/index.json': { songs: [], demo: ['demo/la-lanterne-du-lac.song.json'] },
    'songs/demo/la-lanterne-du-lac.song.json': demoSong(),
  };
  let lib = await loadLibrary({ fetchJson: fakeFetch(files) });
  assert.deepEqual(lib.entries.map((e) => e.origin), ['demo']);

  lib = await loadLibrary({ fetchJson: fakeFetch(files), importedSongs: { x: englishExample() } });
  assert.deepEqual(lib.entries.map((e) => [e.song.id, e.origin]), [['lanterns-on-the-river', 'imported']]);

  lib = await loadLibrary({ fetchJson: fakeFetch(files), importedSongs: { x: englishExample() }, showDemo: true });
  assert.equal(lib.entries.length, 2);
});

test('library: imported song overrides bundled one with the same id; bad files reported', async () => {
  const bundled = demoSong();
  const imported = demoSong();
  imported.meta.title = 'Version corrigée';
  const files = {
    'songs/index.json': { songs: ['a.song.json', 'broken.song.json', 'missing.song.json'], demo: [] },
    'songs/a.song.json': bundled,
    'songs/broken.song.json': { format: 'other' },
  };
  const lib = await loadLibrary({ fetchJson: fakeFetch(files), importedSongs: { [imported.id]: imported } });
  assert.equal(lib.entries.length, 1);
  assert.equal(lib.entries[0].song.meta.title, 'Version corrigée');
  assert.equal(lib.entries[0].origin, 'imported');
  assert.deepEqual(lib.errors.map((e) => e.code).sort(), ['not-a-song', 'unreachable']);
});

test('library: parseSongsFile reads a file of one song', () => {
  const { songs, rejected } = parseSongsFile(JSON.stringify(demoSong()));
  assert.deepEqual(songs.map((s) => s.id), ['la-lanterne-du-lac']);
  assert.deepEqual(rejected, []);
  assert.throws(() => parseSongsFile('\u0089PNG...'), (e) => e.code === 'not-a-song');
  assert.throws(() => parseSongsFile('{"format":"other"}'), (e) => e.code === 'not-a-song');
});

const bundle = (songs, extra = {}) => JSON.stringify({ format: 'choir-songs', formatVersion: '1.0', songs, ...extra });

test('library: parseSongsFile reads a file of several songs', () => {
  const both = [demoSong(), englishExample()];
  const ids = ['la-lanterne-du-lac', 'lanterns-on-the-river'];
  assert.deepEqual(parseSongsFile(bundle(both)).songs.map((s) => s.id), ids);
  assert.deepEqual(parseSongsFile(JSON.stringify(both)).songs.map((s) => s.id), ids);
});

test('library: one bad song does not block the others', () => {
  const broken = { ...englishExample(), lyrics: null };
  const { songs, rejected } = parseSongsFile(bundle([broken, demoSong(), demoSong(), 42]));
  assert.deepEqual(songs.map((s) => s.id), ['la-lanterne-du-lac']);
  assert.deepEqual(rejected.map((r) => r.code), ['incomplete-file', 'duplicate', 'not-a-song']);
  assert.equal(rejected[0].title, broken.meta.title);
});

test('library: a file of several songs with nothing usable is refused', () => {
  assert.throws(() => parseSongsFile(bundle([])), (e) => e.code === 'not-a-song');
  assert.throws(() => parseSongsFile('[]'), (e) => e.code === 'not-a-song');
  assert.throws(() => parseSongsFile(bundle([{ ...demoSong(), formatVersion: '2.0' }])), (e) => e.code === 'unsupported-version');
  assert.throws(() => parseSongsFile(bundle([demoSong()], { formatVersion: '2.0' })), (e) => e.code === 'unsupported-version');
  assert.throws(() => parseSongsFile(bundle(null)), (e) => e.code === 'incomplete-file');
});

test('French strings: plurals and variables', async () => {
  const { t, tList } = await import('../js/i18n/index.js');
  assert.equal(t('end.stars', { n: 1 }), '1 étoile gagnée');
  assert.equal(t('end.stars', { n: 0 }), '0 étoile gagnée');
  assert.equal(t('end.stars', { n: 15 }), '15 étoiles gagnées');
  assert.equal(t('missing.key'), 'missing.key');
  assert.ok(tList('praise.3').length > 1);
  const fr = (await import('../js/i18n/fr.js')).default;
  for (const [key, value] of Object.entries(fr)) {
    const forms = Array.isArray(value) ? value : typeof value === 'object' ? [value.one, value.other] : [value];
    for (const f of forms) {
      assert.equal(typeof f, 'string', key);
      assert.ok(!/\(s\)/.test(f), `${key} uses (s)`);
    }
  }
});
