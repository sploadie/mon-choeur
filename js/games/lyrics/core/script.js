// The singer's lyrics, in the order she sings them, derived only from the song file.

import { tokenize, normalizeLetters } from './text.js';
import { sectionLabel } from '../../../core/song-model.js';

/**
 * @typedef {object} ScriptLine
 * @property {number} index        position in the sung sequence
 * @property {string} lineId
 * @property {string} phraseId
 * @property {string|null} sectionId
 * @property {number} verse
 * @property {number} pass
 * @property {number} stepIndex
 * @property {string} text
 * @property {string} norm        letters only, for comparisons
 * @property {ReturnType<typeof tokenize>} words
 * @property {boolean} vocalise
 * @property {boolean} doubtful   low-confidence transcription
 */

const firstMeasure = (line) => line.syllables?.[0]?.measure ?? 0;

/** Build the sung sequence of one part. */
export function buildScript(song, partId) {
  const phrases = song.phrases ?? [];
  const phraseById = new Map(phrases.map((p) => [p.id, p]));
  const sortedPhrases = phrases
    .map((p, i) => ({ p, i }))
    .sort((a, b) => a.p.firstMeasure - b.p.firstMeasure || a.i - b.i)
    .map(({ p }) => p);

  // phraseId -> verse -> [{ line, track }]
  const byPhrase = new Map();
  for (const track of song.lyrics?.tracks ?? []) {
    if (!track.parts?.includes(partId)) continue;
    const verse = track.verse ?? 1;
    for (const line of track.lines ?? []) {
      if (!phraseById.has(line.phrase)) continue;
      if (!byPhrase.has(line.phrase)) byPhrase.set(line.phrase, new Map());
      const verses = byPhrase.get(line.phrase);
      if (!verses.has(verse)) verses.set(verse, []);
      verses.get(verse).push({ line, track });
    }
  }
  for (const verses of byPhrase.values()) {
    for (const list of verses.values()) list.sort((a, b) => firstMeasure(a.line) - firstMeasure(b.line));
  }

  let steps = (song.roadmap?.steps ?? []).filter((s) => s.firstMeasure <= s.lastMeasure);
  let usedFallback = false;
  if (!steps.length && sortedPhrases.length) {
    usedFallback = true;
    steps = [{
      firstMeasure: sortedPhrases[0].firstMeasure,
      lastMeasure: Math.max(...sortedPhrases.map((p) => p.lastMeasure)),
      pass: 1,
      verse: 1,
    }];
  }

  const lines = [];
  steps.forEach((step, stepIndex) => {
    const verse = step.verse ?? 1;
    for (const ph of sortedPhrases) {
      if (ph.firstMeasure < step.firstMeasure || ph.firstMeasure > step.lastMeasure) continue;
      const verses = byPhrase.get(ph.id);
      if (!verses) continue;
      // Lyrics printed once under a repeated passage apply to every verse.
      const chosen = verses.get(verse) ?? verses.get(1);
      if (!chosen) continue;
      for (const { line, track } of chosen) {
        lines.push({
          index: lines.length,
          lineId: line.id,
          phraseId: ph.id,
          sectionId: ph.section ?? null,
          verse: track.verse ?? 1,
          pass: step.pass ?? 1,
          stepIndex,
          text: line.text,
          norm: normalizeLetters(line.text),
          words: tokenize(line.text),
          vocalise: !!line.vocalise,
          doubtful: !!line.uncertain || (line.confidence != null && line.confidence < 0.6),
        });
      }
    }
  });

  return {
    partId,
    lines,
    orderComplete: !usedFallback && song.roadmap?.complete !== false,
    language: song.meta?.languages?.[0] ?? null,
  };
}

/** Distinct lines to memorise, in first-sung order (vocalises excluded). */
export function learningItems(script) {
  const seen = new Set();
  const items = [];
  for (const l of script.lines) {
    if (l.vocalise || seen.has(l.lineId)) continue;
    seen.add(l.lineId);
    items.push(l);
  }
  return items;
}

/**
 * Groups shown in the lyrics hub: a section, split by verse when the part sings several
 * verses in it ("Couplet 1", "Couplet 2"). Ordered by first appearance.
 */
export function buildGroups(song, script) {
  const sections = new Map((song.sections ?? []).map((s) => [s.id, s]));
  const versesBySection = new Map();
  for (const l of script.lines) {
    if (!versesBySection.has(l.sectionId)) versesBySection.set(l.sectionId, new Set());
    versesBySection.get(l.sectionId).add(l.verse);
  }
  const groups = new Map();
  const placed = new Set();
  for (const l of script.lines) {
    if (placed.has(l.lineId)) continue;
    placed.add(l.lineId);
    const multi = (versesBySection.get(l.sectionId)?.size ?? 1) > 1;
    const key = `${l.sectionId ?? '-'}|${multi ? l.verse : 0}`;
    if (!groups.has(key)) {
      const section = sections.get(l.sectionId);
      let label = sectionLabel(section);
      if (multi) label = section?.type === 'verse' ? `Couplet ${l.verse}` : `${label} (texte ${l.verse})`;
      groups.set(key, { key, sectionId: l.sectionId, verse: multi ? l.verse : null, label, lines: [], itemIds: [] });
    }
    const g = groups.get(key);
    g.lines.push(l);
    if (!l.vocalise) g.itemIds.push(l.lineId);
  }
  return [...groups.values()];
}

/** Index of the next line to sing (not a vocalise) after position i, or -1. */
export function nextSungIndex(script, i) {
  for (let j = i + 1; j < script.lines.length; j++) if (!script.lines[j].vocalise) return j;
  return -1;
}

/** Index of the previous line (vocalises included, as context), or -1. */
export function previousIndex(script, i) {
  return i > 0 ? i - 1 : -1;
}

/** Everything a game screen needs about one song + part. */
export function buildModel(song, partId) {
  const script = buildScript(song, partId);
  const items = learningItems(script);
  const groups = buildGroups(song, script);
  const groupOf = new Map();
  for (const g of groups) for (const id of g.itemIds) groupOf.set(id, g.key);
  const firstIndex = new Map(items.map((l) => [l.lineId, l.index]));
  return { song, partId, script, items, groups, groupOf, firstIndex };
}
