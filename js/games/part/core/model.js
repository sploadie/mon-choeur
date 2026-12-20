// "Ma partition": what the singer learns, derived from the song file only.
// Items are the phrases her part sings (first-sung order, verses sung on the same notes counted
// once), each with its notes, words, lead-in and doubt status.

import { buildScript } from '../../lyrics/core/script.js';
import { buildPerformance, partNotes, phraseSpan, notesIn, attachSyllables, beatToQuarters } from '../../../music/timeline.js';
import { sectionLabel, partById } from '../../../core/song-model.js';

const EPS = 1e-6;

/** True when the song has at least one note for this part. */
export function hasNotes(song, partId) {
  return (song.music?.[partId] ?? []).some((m) => (m.events ?? []).some((e) => e.type === 'note'));
}

function doubtfulMeasures(song, partId) {
  const set = new Set();
  for (const issue of song.confidence?.issues ?? []) {
    if (issue.severity !== 'warning' && issue.severity !== 'error') continue;
    if (issue.measure == null) continue;
    if (issue.parts?.length && !issue.parts.includes(partId)) continue;
    set.add(issue.measure);
  }
  return set;
}

/** Start of the line: earlier than the phrase when its first syllable is a pickup. */
function lineStartQ(perf, span, line) {
  const first = line?.syllables?.[0];
  const prev = perf.instances[span.from - 1];
  if (first?.measure != null && prev && first.measure === prev.measure && first.measure < perf.instances[span.from].measure) {
    return prev.startQ + beatToQuarters(first.beat ?? 1, prev.time);
  }
  return span.startQ;
}

/**
 * @returns {{
 *   song: object, partId: string, perf: object, voices: Map<string, object[]>,
 *   items: object[], groups: object[], checked: boolean, needsCheckNotice: boolean, fifths: number }}
 */
export function buildPartModel(song, partId) {
  const perf = buildPerformance(song);
  const voices = new Map(perf.partIds.map((id) => [id, partNotes(perf, id)]));
  const mine = voices.get(partId) ?? [];
  const script = buildScript(song, partId);
  const phrases = new Map((song.phrases ?? []).map((p) => [p.id, p]));
  const sections = new Map((song.sections ?? []).map((s) => [s.id, s]));
  const lineById = new Map(song.lyrics.tracks.flatMap((t) => t.lines.map((l) => [l.id, l])));
  const shaky = doubtfulMeasures(song, partId);

  const items = [];
  const seen = new Set();
  for (const sl of script.lines) {
    if (seen.has(sl.phraseId)) continue;
    const phrase = phrases.get(sl.phraseId);
    if (!phrase) continue;
    const span = phraseSpan(perf, phrase);
    if (!span) continue;
    const line = lineById.get(sl.lineId);
    const startQ = lineStartQ(perf, span, line);
    const notes = notesIn(mine, startQ, span.endQ).filter((n) => n.startQ >= startQ - EPS);
    if (!notes.length) continue;
    seen.add(sl.phraseId);
    const lead = perf.instances[span.from - 1] ?? null;
    const leadStartQ = lead ? Math.min(lead.startQ, startQ) : startQ;
    const doubtful = notes.some((n) => n.doubtful)
      || [...shaky].some((m) => m >= phrase.firstMeasure && m <= phrase.lastMeasure);
    items.push({
      id: sl.phraseId,
      index: items.length,
      phrase,
      sectionId: phrase.section ?? null,
      lineId: sl.lineId,
      text: sl.text,
      vocalise: sl.vocalise,
      words: sl.words.length,
      startQ,
      endQ: span.endQ,
      leadStartQ,
      notes,
      syllables: attachSyllables(line, notes, perf),
      doubtful,
      measures: [phrase.firstMeasure, phrase.lastMeasure],
    });
  }

  const groups = [];
  for (const it of items) {
    let g = groups.find((x) => x.sectionId === it.sectionId);
    if (!g) {
      g = { key: it.sectionId ?? '-', sectionId: it.sectionId, label: sectionLabel(sections.get(it.sectionId)), itemIds: [] };
      groups.push(g);
    }
    g.itemIds.push(it.id);
  }

  const part = partById(song, partId);
  const checked = part?.notesChecked === true;
  const conf = song.confidence?.notes;
  return {
    song,
    partId,
    perf,
    voices,
    items,
    groups,
    checked,
    needsCheckNotice: !checked && !(typeof conf === 'number' && conf >= 0.9),
    fifths: song.attributes?.key?.fifths ?? 0,
    range: rangeOf(part, mine),
  };
}

function rangeOf(part, notes) {
  const midis = notes.map((n) => n.midi);
  const low = Math.min(...midis);
  const high = Math.max(...midis);
  return { low: Number.isFinite(low) ? low : 60, high: Number.isFinite(high) ? high : 72 };
}

export const itemById = (model, id) => model.items.find((i) => i.id === id) ?? null;

/**
 * Player voices for a mix.
 * @param {'focus'|'equal'|'only-mine'|'without-mine'} preset
 * @param {Record<string, number>} [custom]  partId → gain, overrides the preset
 */
export function mixVoices(model, preset = 'focus', custom = null) {
  const others = model.perf.partIds.filter((id) => id !== model.partId);
  const gainOf = (id) => {
    if (custom && custom[id] != null) return custom[id];
    const mine = id === model.partId;
    switch (preset) {
      case 'only-mine': return mine ? 1 : 0;
      case 'without-mine': return mine ? 0 : 0.85;
      case 'equal': return mine ? 0.9 : 0.75;
      default: return mine ? 1 : 0.3;
    }
  };
  return model.perf.partIds.map((id) => {
    const k = others.indexOf(id);
    return {
      partId: id,
      notes: model.voices.get(id) ?? [],
      gain: gainOf(id),
      pan: id === model.partId ? 0 : others.length > 1 ? -0.5 + (k / (others.length - 1)) : 0.4,
      mine: id === model.partId,
    };
  });
}
