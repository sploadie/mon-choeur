// Which songs are available: bundled with the site (songs/index.json) and imported on
// the phone. No DOM; `fetchJson` is injected so this runs in tests.

import { checkSong, songsInBundle, SongFormatError } from './song-model.js';

/**
 * @param {object} o
 * @param {(path: string) => Promise<any>} o.fetchJson
 * @param {Record<string, object>} o.importedSongs  id -> song JSON
 * @param {boolean} [o.showDemo]  force the demo songs to be listed
 * @returns {Promise<{ entries: {song: object, origin: 'bundled'|'imported'|'demo'}[], errors: {file: string, code: string}[] }>}
 */
export async function loadLibrary({ fetchJson, importedSongs = {}, showDemo = false }) {
  const errors = [];
  let index = { songs: [], demo: [] };
  try {
    index = { songs: [], demo: [], ...(await fetchJson('songs/index.json')) };
  } catch {
    errors.push({ file: 'songs/index.json', code: 'unreachable' });
  }

  const loadAll = async (files) => {
    const out = [];
    for (const file of files) {
      try {
        out.push(checkSong(await fetchJson(`songs/${file}`)));
      } catch (e) {
        errors.push({ file, code: e instanceof SongFormatError ? e.code : 'unreachable' });
      }
    }
    return out;
  };

  const byId = new Map();
  for (const song of await loadAll(index.songs ?? [])) byId.set(song.id, { song, origin: 'bundled' });
  for (const [id, raw] of Object.entries(importedSongs)) {
    try {
      const song = checkSong(raw);
      byId.set(song.id, { song, origin: 'imported' });
    } catch (e) {
      errors.push({ file: `import:${id}`, code: e.code ?? 'not-a-song' });
    }
  }
  if (byId.size === 0 || showDemo) {
    for (const song of await loadAll(index.demo ?? [])) {
      if (!byId.has(song.id)) byId.set(song.id, { song, origin: 'demo' });
    }
  }

  const entries = [...byId.values()].sort((a, b) => a.song.meta.title.localeCompare(b.song.meta.title, 'fr'));
  return { entries, errors };
}

/**
 * Parse an imported file's text: one song, or several in one file (a `choir-songs` bundle, or
 * a plain JSON array of songs). In a file of several songs, a bad song does not block the
 * others: it is listed in `rejected`. Throws SongFormatError when no song can be used.
 * @param {string} text
 * @returns {{ songs: object[], rejected: {title: string|null, code: string}[] }}
 */
export function parseSongsFile(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new SongFormatError('not-a-song');
  }
  const list = songsInBundle(data);
  if (!list) return { songs: [checkSong(data)], rejected: [] };

  const byId = new Map();
  const rejected = [];
  let firstError = null;
  for (const raw of list) {
    try {
      const song = checkSong(raw);
      if (byId.has(song.id)) throw new SongFormatError('duplicate', song.id);
      byId.set(song.id, song);
    } catch (e) {
      firstError ??= e;
      rejected.push({ title: typeof raw?.meta?.title === 'string' ? raw.meta.title : null, code: e.code });
    }
  }
  if (!byId.size) throw firstError ?? new SongFormatError('not-a-song');
  return { songs: [...byId.values()], rejected };
}
