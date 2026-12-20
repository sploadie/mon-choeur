// Persistence adapter over a Web Storage-like backend (localStorage in the browser,
// a Map-backed fake in tests).

import { emptyProgress, migrate } from './progress.js';

export const KEYS = {
  progress: 'choir.progress.v1',
  songs: 'choir.songs.v1',
};

export function memoryBackend() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
  };
}

export function createStore(backend) {
  const read = (key, fallback) => {
    try {
      const raw = backend.getItem(key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  };
  const write = (key, value) => {
    try {
      backend.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false; // quota exceeded / private mode: the app keeps working in memory
    }
  };
  return {
    loadProgress: () => migrate(read(KEYS.progress, emptyProgress())),
    saveProgress: (p) => write(KEYS.progress, p),
    loadImportedSongs: () => {
      const v = read(KEYS.songs, {});
      return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    },
    saveImportedSongs: (songs) => write(KEYS.songs, songs),
  };
}

/** Ask the browser not to evict our storage. Resolves to true/false/null (unsupported). */
export async function requestPersistence(nav = globalThis.navigator) {
  try {
    if (!nav?.storage?.persist) return null;
    if (await nav.storage.persisted?.()) return true;
    return await nav.storage.persist();
  } catch {
    return false;
  }
}
