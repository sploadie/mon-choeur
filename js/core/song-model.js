// Read-only helpers over a choir-song file (format 1.x). No DOM.

export const SUPPORTED_MAJOR = 1;

export class SongFormatError extends Error {
  /** @param {'not-a-song'|'unsupported-version'|'incomplete-file'|'duplicate'} code */
  constructor(code, detail = null) {
    super(`${code}${detail ? `: ${detail}` : ''}`);
    this.code = code;
    this.detail = detail;
  }
}

/** Light structural check used when loading/importing. Throws SongFormatError. */
export function checkSong(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data) || data.format !== 'choir-song') {
    throw new SongFormatError('not-a-song');
  }
  const major = Number.parseInt(String(data.formatVersion ?? ''), 10);
  if (major !== SUPPORTED_MAJOR) throw new SongFormatError('unsupported-version', String(data.formatVersion));
  const ok = typeof data.id === 'string' && data.id
    && typeof data.meta?.title === 'string'
    && Array.isArray(data.parts)
    && Array.isArray(data.phrases)
    && Array.isArray(data.lyrics?.tracks);
  if (!ok) throw new SongFormatError('incomplete-file');
  return data;
}

/**
 * The raw songs of a file holding several: a `choir-songs` bundle or a plain array.
 * Returns null when the data is not such a file. Throws SongFormatError on a bundle this
 * version cannot read.
 */
export function songsInBundle(data) {
  if (Array.isArray(data)) return data;
  if (data?.format !== 'choir-songs') return null;
  const major = Number.parseInt(String(data.formatVersion ?? ''), 10);
  if (major !== SUPPORTED_MAJOR) throw new SongFormatError('unsupported-version', String(data.formatVersion));
  if (!Array.isArray(data.songs)) throw new SongFormatError('incomplete-file');
  return data.songs;
}

export function partById(song, id) {
  return song.parts.find((p) => p.id === id) ?? null;
}

export function partName(song, id) {
  return partById(song, id)?.name ?? id;
}

/** Voice parts that have at least one non-vocalise lyric line. */
export function singableParts(song) {
  const withWords = new Set();
  for (const t of song.lyrics.tracks) {
    if (t.lines?.some((l) => !l.vocalise)) t.parts?.forEach((p) => withWords.add(p));
  }
  return song.parts.filter((p) => p.kind === 'voice' && withWords.has(p.id));
}

/** The part to pre-select in the part chooser, or null. */
export function suggestedPart(song) {
  const singable = singableParts(song);
  const hint = song.hints?.suggestedPart;
  if (hint && singable.some((p) => p.id === hint)) return hint;
  return singable.length === 1 ? singable[0].id : null;
}

export function isIncomplete(song) {
  return song.source?.complete === false || song.roadmap?.complete === false;
}

const SECTION_TYPE_FR = {
  intro: 'Introduction', verse: 'Couplet', 'pre-chorus': 'Pré-refrain', refrain: 'Refrain',
  bridge: 'Pont', interlude: 'Interlude', coda: 'Coda', outro: 'Final', other: 'Passage',
};

export function sectionLabel(section) {
  if (!section) return 'Chant';
  return section.label || SECTION_TYPE_FR[section.type] || 'Passage';
}

export function sectionTypeLabel(type) {
  return SECTION_TYPE_FR[type] ?? 'Passage';
}

/** Every lyric line id in the song (all parts): used to prune stale progress. */
export function allLineIds(song) {
  return new Set(song.lyrics.tracks.flatMap((t) => (t.lines ?? []).map((l) => l.id)));
}
