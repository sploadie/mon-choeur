// "Ma partition" exercises: (model, spec, seed) -> plain data, and the rules that score them.
// No DOM, no audio; deterministic per seed.

import { makeRng, shuffle } from '../../lyrics/core/rng.js';
import { moveInScale } from '../../../music/pitch.js';
import { makeLadder } from '../../shared/ladder.js';
import { itemById } from './model.js';

/** Per-phrase exercises, easiest first. */
export const LADDER = ['listen', 'firstnote', 'rhythm', 'compare', 'singalong', 'memory'];

export function isApplicable(type, item) {
  switch (type) {
    case 'firstnote': return !item.doubtful;
    case 'compare': return !item.doubtful && item.notes.length >= 3;
    case 'rhythm': return item.syllables.filter((s) => s.noteIndex >= 0).length >= 3;
    default: return true;
  }
}

export const rules = makeLadder({
  ladder: LADDER,
  selfGraded: ['singalong', 'memory'],
  memoryType: 'memory',
  alwaysPassed: ['listen'],
  isApplicable,
});

/** Three notes in ascending order: hers and two others 2–5 semitones away, near her range. */
export function firstNoteChoices(item, range, rng) {
  const answer = item.notes[0].midi;
  const low = Math.min(range.low, answer) - 2;
  const high = Math.max(range.high, answer) + 2;
  const cands = shuffle([-5, -4, -3, -2, 2, 3, 4, 5].map((o) => answer + o).filter((m) => m >= low && m <= high), rng);
  const pairs = [];
  for (const a of cands) for (const b of cands) if (a < b && b - a >= 2) pairs.push([a, b]);
  const across = pairs.find(([a, b]) => a < answer && b > answer);
  const pair = across ?? pairs[0] ?? [answer - 3, answer + 3];
  return { choices: [answer, ...pair].sort((x, y) => x - y), answer };
}

/** Her phrase with one note moved one or two steps of the scale. */
export function alteredVersion(item, fifths, rng) {
  const candidates = item.notes
    .map((n, i) => ({ n, i }))
    .filter(({ n, i }) => i > 0 && !n.doubtful && (n.endQ - n.startQ) >= 0.5);
  const pool = candidates.length ? candidates : item.notes.map((n, i) => ({ n, i })).filter(({ i }) => i > 0);
  const { n, i } = pool[Math.floor(rng() * pool.length)];
  const steps = shuffle([1, -1, 2, -2], rng);
  let midi = n.midi;
  for (const s of steps) {
    const m = moveInScale(n.midi, s, fifths);
    const prev = item.notes[i - 1]?.midi;
    const next = item.notes[i + 1]?.midi;
    if (m !== n.midi && m !== prev && m !== next) {
      midi = m;
      break;
    }
  }
  if (midi === n.midi) midi = moveInScale(n.midi, 1, fifths);
  const notes = item.notes.map((x, k) => (k === i ? { ...x, midi, altered: true } : x));
  return { notes, index: i };
}

/**
 * Score taps against syllable onsets (all in the same clock, seconds).
 * Taps are first matched loosely to estimate a constant delay (headphones, screen), then
 * matched again tightly with that delay removed.
 */
export function scoreTaps(onsets, taps, { loose = 0.35, tight = 0.18 } = {}) {
  const offsets = [];
  for (const o of onsets) {
    let best = null;
    for (const t of taps) if (Math.abs(t - o) <= loose && (best == null || Math.abs(t - o) < Math.abs(best - o))) best = t;
    if (best != null) offsets.push(best - o);
  }
  offsets.sort((a, b) => a - b);
  const delay = offsets.length >= 3 ? Math.min(0.35, Math.max(-0.1, offsets[Math.floor(offsets.length / 2)])) : 0;
  const used = new Set();
  let hits = 0;
  const marks = onsets.map((o) => {
    let bestK = -1;
    taps.forEach((t, k) => {
      if (used.has(k)) return;
      const d = Math.abs(t - delay - o);
      if (d <= tight && (bestK < 0 || d < Math.abs(taps[bestK] - delay - o))) bestK = k;
    });
    if (bestK >= 0) {
      used.add(bestK);
      hits++;
      return true;
    }
    return false;
  });
  const ratio = onsets.length ? hits / Math.max(onsets.length, taps.length) : 0;
  const stars = ratio >= 0.85 ? 3 : ratio >= 0.65 ? 2 : 1;
  return { hits, total: onsets.length, extra: taps.length - hits, delay, ratio, stars, marks };
}

/**
 * @param {ReturnType<import('./model.js').buildPartModel>} model
 * @param {{type: string, phraseId: string}} spec
 */
export function createExercise(model, spec, seed) {
  const rng = makeRng(seed);
  const item = itemById(model, spec.phraseId);
  if (!item) return null;
  if (!isApplicable(spec.type, item)) return null;
  const base = { type: spec.type, phraseId: item.id, item };
  switch (spec.type) {
    case 'firstnote':
      return { ...base, ...firstNoteChoices(item, model.range, rng) };
    case 'compare': {
      const { notes, index } = alteredVersion(item, model.fifths, rng);
      const rightIsA = rng() < 0.5;
      return { ...base, versions: rightIsA ? [item.notes, notes] : [notes, item.notes], right: rightIsA ? 0 : 1, alteredIndex: index };
    }
    case 'rhythm':
      return { ...base, onsets: item.syllables.filter((s) => s.noteIndex >= 0).map((s) => s.start) };
    default:
      return base;
  }
}
