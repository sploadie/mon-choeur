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

const VOICE_NAMES = [['S', /^(sopran|mezzo)/], ['A', /^(alt|contralt)/], ['T', /^t[eé]nor/], ['B', /^(bass|bar[iy]ton)/]];

/**
 * Which of the four voices a part belongs to, for its color: 'S', 'A', 'T', 'B', or null for a
 * solo or an instrument. Divisi count with their voice ("S1", "Alto 2").
 */
export function voiceOf(song, id) {
  const part = partById(song, id);
  if (part && part.kind !== 'voice') return null;
  const [, letter] = /^([SATB])\d*$/.exec(id ?? '') ?? [];
  if (letter) return letter;
  const name = (part?.name ?? '').toLowerCase();
  return VOICE_NAMES.find(([, re]) => re.test(name))?.[0] ?? null;
}

/** Short label for a part's tile: "A", "S1", or null when it is none of the four voices. */
export function voiceLabel(song, id) {
  const voice = voiceOf(song, id);
  if (!voice) return null;
  const [n = ''] = /\d+$/.exec(id) ?? /\d+$/.exec(partName(song, id)) ?? [];
  return `${voice}${n}`;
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
