// Application state shared by all screens: progress, songs, persistence.

import { createStore, requestPersistence } from './core/storage.js';
import { loadLibrary, parseSongsFile } from './core/library.js';
import { songState, pruneSong, makeBackup, readBackup } from './core/progress.js';
import { allLineIds } from './core/song-model.js';
import { dayString } from './core/dates.js';
import { applyTheme, watchPhoneTheme } from './ui/theme.js';

async function fetchJson(path) {
  const res = await fetch(path, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${res.status} ${path}`);
  return res.json();
}

export const app = {
  store: null,
  progress: null,
  imported: {},
  library: { entries: [], errors: [] },
  persisted: null,
  online: navigator.onLine,

  today: () => dayString(),

  save() {
    this.store.saveProgress(this.progress);
  },

  entry(songId) {
    return this.library.entries.find((e) => e.song.id === songId) ?? null;
  },

  partOf(songId) {
    return this.progress.songs?.[songId]?.part ?? null;
  },

  setPart(songId, partId) {
    songState(this.progress, songId).part = partId;
    this.save();
  },

  applyTextScale() {
    document.documentElement.style.setProperty('--scale', String(this.progress.settings.textScale ?? 1));
  },

  applyTheme() {
    applyTheme(this.progress.settings.theme ?? 'auto');
  },

  async reloadLibrary() {
    this.library = await loadLibrary({
      fetchJson,
      importedSongs: this.imported,
      showDemo: !!this.progress.settings.showDemo,
    });
  },

  /**
   * Read a file of one or several songs. `added` are new, `replaced` have the id of a song
   * already listed. Throws SongFormatError. Does not save until confirmed.
   */
  parseImport(text) {
    const { songs, rejected } = parseSongsFile(text);
    return {
      added: songs.filter((s) => !this.entry(s.id)),
      replaced: songs.filter((s) => this.entry(s.id)),
      rejected,
    };
  },

  /** Save imported songs, all or none. Returns false when the phone has no room for them. */
  async commitImport(songs) {
    const imported = { ...this.imported };
    for (const song of songs) imported[song.id] = song;
    if (!this.store.saveImportedSongs(imported)) return false;
    this.imported = imported;
    for (const song of songs) pruneSong(this.progress, song.id, allLineIds(song));
    this.save();
    await this.reloadLibrary();
    return true;
  },

  /** Keep an edited song as her own copy (same id, so it replaces the demo or the imported file). */
  async saveSong(song) {
    this.imported = { ...this.imported, [song.id]: song };
    this.store.saveImportedSongs(this.imported);
    await this.reloadLibrary();
  },

  backupText() {
    return makeBackup(this.progress, this.imported);
  },

  async restore(text) {
    const { progress, importedSongs } = readBackup(text);
    this.progress = progress;
    this.imported = importedSongs;
    this.save();
    this.store.saveImportedSongs(this.imported);
    this.applyTextScale();
    this.applyTheme();
    await this.reloadLibrary();
  },
};

export async function initApp() {
  app.store = createStore(window.localStorage);
  app.progress = app.store.loadProgress();
  app.imported = app.store.loadImportedSongs();
  app.applyTextScale();
  app.applyTheme();
  watchPhoneTheme();
  window.addEventListener('online', () => { app.online = true; });
  window.addEventListener('offline', () => { app.online = false; });
  requestPersistence().then((v) => { app.persisted = v; });
  await app.reloadLibrary();
}
