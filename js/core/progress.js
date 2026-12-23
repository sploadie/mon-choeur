// The singer's progress: one versioned, JSON-serialisable object. No DOM.
//
// {
//   version: 1,
//   settings: { textScale: 1 | 1.25 | 1.5, theme: 'auto' | 'light' | 'dark', showDemo?: boolean },
//   streak: { lastDay: 'YYYY-MM-DD' | null, count, best },
//   songs: { [songId]: { part: partId | null, parts: { [partId]: { games: { [gameId]: {...} } } } } }
// }

import { addDays } from './dates.js';

export const PROGRESS_VERSION = 1;
export const TEXT_SCALES = [1, 1.25, 1.5];
export const THEMES = ['auto', 'light', 'dark'];

export function emptyProgress() {
  return {
    version: PROGRESS_VERSION,
    settings: { textScale: 1, theme: 'auto' },
    streak: { lastDay: null, count: 0, best: 0 },
    songs: {},
  };
}

const isObj = (v) => v != null && typeof v === 'object' && !Array.isArray(v);

/** Bring any stored value up to the current layout. Never throws; never loses known data. */
export function migrate(raw) {
  if (!isObj(raw)) return emptyProgress();
  // Future layouts go here: if (raw.version === 1) raw = v1toV2(raw) ...
  if (raw.version !== PROGRESS_VERSION && raw.version != null) {
    // Unknown (newer) version: keep it rather than wiping progress.
    return raw;
  }
  const base = emptyProgress();
  const out = {
    ...base,
    ...raw,
    version: PROGRESS_VERSION,
    settings: { ...base.settings, ...(isObj(raw.settings) ? raw.settings : {}) },
    streak: { ...base.streak, ...(isObj(raw.streak) ? raw.streak : {}) },
    songs: isObj(raw.songs) ? raw.songs : {},
  };
  if (!TEXT_SCALES.includes(out.settings.textScale)) out.settings.textScale = 1;
  if (!THEMES.includes(out.settings.theme)) out.settings.theme = 'auto';
  return out;
}

export function songState(progress, songId) {
  progress.songs[songId] ??= { part: null, parts: {} };
  progress.songs[songId].parts ??= {};
  return progress.songs[songId];
}

export function gameState(progress, songId, partId, gameId) {
  const s = songState(progress, songId);
  s.parts[partId] ??= { games: {} };
  s.parts[partId].games ??= {};
  s.parts[partId].games[gameId] ??= {};
  return s.parts[partId].games[gameId];
}

/** Read-only peek: returns null instead of creating state. */
export function peekGameState(progress, songId, partId, gameId) {
  return progress.songs?.[songId]?.parts?.[partId]?.games?.[gameId] ?? null;
}

export function recordPracticeDay(progress, today) {
  const s = progress.streak;
  if (s.lastDay === today) return progress;
  s.count = s.lastDay && addDays(s.lastDay, 1) === today ? s.count + 1 : 1;
  s.lastDay = today;
  s.best = Math.max(s.best ?? 0, s.count);
  return progress;
}

/** Streak to display today: alive if practised today or yesterday. */
export function currentStreak(progress, today) {
  const s = progress.streak;
  if (!s.lastDay) return 0;
  return s.lastDay === today || addDays(s.lastDay, 1) === today ? s.count : 0;
}

/**
 * Drop per-line progress for lines that no longer exist in a (re-imported) song.
 * Each game state may hold an `items` map keyed by line id.
 */
export function pruneSong(progress, songId, validLineIds) {
  const s = progress.songs?.[songId];
  if (!s) return progress;
  for (const part of Object.values(s.parts ?? {})) {
    for (const game of Object.values(part.games ?? {})) {
      if (isObj(game.items)) {
        for (const id of Object.keys(game.items)) if (!validLineIds.has(id)) delete game.items[id];
      }
      if (game.session) game.session = null; // a session may reference removed lines
    }
  }
  return progress;
}

// --- Backup ---------------------------------------------------------------

export function makeBackup(progress, importedSongs, now = new Date()) {
  return JSON.stringify({
    app: 'mon-choeur',
    kind: 'backup',
    version: 1,
    exportedAt: now.toISOString(),
    progress,
    importedSongs: importedSongs ?? {},
  }, null, 1);
}

/** Returns { progress, importedSongs } or throws Error('not-a-backup'). */
export function readBackup(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('not-a-backup');
  }
  if (!isObj(data) || data.app !== 'mon-choeur' || data.kind !== 'backup' || !isObj(data.progress)) {
    throw new Error('not-a-backup');
  }
  return { progress: migrate(data.progress), importedSongs: isObj(data.importedSongs) ? data.importedSongs : {} };
}
