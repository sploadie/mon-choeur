// Exercise generators: (model, spec, seed) -> plain data. No DOM; deterministic per seed.

import { makeRng, shuffle, shuffleChanged } from './rng.js';
import { isContentWord, initials, choiceLabel, elisionPrefix } from './text.js';
import { wordPool, wordChoices, nextLineChoices } from './distractors.js';
import { nextSungIndex } from './script.js';

/** Per-line exercises, easiest first. Level n = LADDER[n - 1] passed. */
export const LADDER = ['discover', 'missing', 'build', 'letters', 'memory'];
export const GROUP_TYPES = ['next', 'order', 'whole'];

export const levelOf = (type) => LADDER.indexOf(type) + 1;

export function isApplicable(type, line) {
  if (type === 'build') return line.words.length >= 3;
  if (type === 'missing') return line.words.length >= 2;
  return true;
}

function itemLine(model, lineId) {
  const i = model.firstIndex.get(lineId);
  if (i == null) throw new Error(`unknown line ${lineId}`);
  return model.script.lines[i];
}

function previousContext(model, line) {
  const prev = model.script.lines[line.index - 1];
  return prev ? { text: prev.text, vocalise: prev.vocalise } : null;
}

const MAX_BUILD_WORDS = 8;
const MAX_ORDER_LINES = 5;
const LINES_BEFORE = 2; // shown above the line to discover, so that it all fits on a phone

/**
 * @param {ReturnType<import('./script.js').buildModel>} model
 * @param {{type: string, lineId?: string, groupKey?: string}} spec
 * @param {string|number} seed
 * @returns {object|null} null when the exercise does not apply (e.g. too few words)
 */
export function createExercise(model, spec, seed) {
  const rng = makeRng(seed);
  const lang = model.script.language;
  switch (spec.type) {
    case 'discover': {
      const line = itemLine(model, spec.lineId);
      const group = model.groups.find((g) => g.key === model.groupOf.get(line.lineId));
      const all = group?.lines ?? [line];
      const at = all.findIndex((l) => l.lineId === line.lineId);
      const from = Math.max(0, at - LINES_BEFORE);
      return {
        type: 'discover',
        lineId: line.lineId,
        groupLabel: group?.label ?? '',
        cut: from > 0, // the couplet starts higher up
        lines: all.slice(from, at + 1).map((l) => ({ text: l.text, vocalise: l.vocalise, target: l.lineId === line.lineId })),
      };
    }
    case 'missing': {
      const line = itemLine(model, spec.lineId);
      if (!isApplicable('missing', line)) return null;
      const idx = line.words.map((_, i) => i);
      let candidates = idx.filter((i) => isContentWord(line.words[i], lang));
      if (!candidates.length) candidates = idx.filter((i) => line.words[i].norm.length >= 2);
      if (!candidates.length) candidates = idx;
      const count = line.words.length >= 6 && candidates.length >= 2 ? 2 : 1;
      const blanks = shuffle(candidates, rng).slice(0, count).sort((a, b) => a - b);
      const pool = wordPool(model.song);
      return {
        type: 'missing',
        lineId: line.lineId,
        prev: previousContext(model, line),
        words: line.words.map((w) => w.display),
        questions: blanks.map((b) => {
          const word = line.words[b];
          const answer = choiceLabel(word);
          const prefix = answer === word.bare ? '' : elisionPrefix(word);
          return { blank: b, prefix, answer, choices: shuffle([answer, ...wordChoices(word, pool, rng, lang)], rng) };
        }),
      };
    }
    case 'build': {
      const line = itemLine(model, spec.lineId);
      if (!isApplicable('build', line)) return null;
      const n = line.words.length;
      const cuts = n > MAX_BUILD_WORDS ? [0, Math.ceil(n / 2), n] : [0, n];
      const rounds = [];
      for (let r = 0; r < cuts.length - 1; r++) {
        const words = line.words.slice(cuts[r], cuts[r + 1]).map((w) => ({ display: w.display, norm: w.norm }));
        rounds.push({ start: cuts[r], words, order: shuffleChanged(words.map((_, i) => i), rng) });
      }
      return { type: 'build', lineId: line.lineId, prev: previousContext(model, line), text: line.text, rounds };
    }
    case 'letters': {
      const line = itemLine(model, spec.lineId);
      return { type: 'letters', lineId: line.lineId, prev: previousContext(model, line), prompt: initials(line.text), text: line.text };
    }
    case 'memory': {
      const line = itemLine(model, spec.lineId);
      const group = model.groups.find((g) => g.key === model.groupOf.get(line.lineId));
      return { type: 'memory', lineId: line.lineId, prev: previousContext(model, line), groupLabel: group?.label ?? '', text: line.text };
    }
    case 'next': {
      const group = model.groups.find((g) => g.key === spec.groupKey);
      if (!group) return null;
      const ids = new Set(group.itemIds);
      const positions = model.script.lines
        .filter((l) => ids.has(l.lineId) && nextSungIndex(model.script, l.index) >= 0)
        .map((l) => l.index);
      if (!positions.length) return null;
      const chosen = shuffle(positions, rng).slice(0, 3).sort((a, b) => a - b);
      return {
        type: 'next',
        groupKey: group.key,
        groupLabel: group.label,
        questions: chosen.map((i) => nextLineChoices(model.script, i, rng)).filter(Boolean),
      };
    }
    case 'order': {
      const group = model.groups.find((g) => g.key === spec.groupKey);
      if (!group) return null;
      let lines = group.lines.filter((l) => !l.vocalise).map((l) => ({ text: l.text, norm: l.norm }));
      if (lines.length < 2) return null;
      if (lines.length > MAX_ORDER_LINES) {
        const start = Math.floor(rng() * (lines.length - MAX_ORDER_LINES + 1));
        lines = lines.slice(start, start + MAX_ORDER_LINES);
      }
      return { type: 'order', groupKey: group.key, groupLabel: group.label, lines, order: shuffleChanged(lines.map((_, i) => i), rng) };
    }
    case 'whole': {
      const group = model.groups.find((g) => g.key === spec.groupKey);
      if (!group?.itemIds.length) return null;
      return {
        type: 'whole',
        groupKey: group.key,
        groupLabel: group.label,
        lines: group.lines.map((l) => ({ text: l.text, vocalise: l.vocalise, prompt: l.vocalise ? null : initials(l.text) })),
      };
    }
    case 'chain': {
      const questions = [];
      for (let i = -1; i < model.script.lines.length; i++) {
        if (i >= 0 && model.script.lines[i].vocalise) continue;
        const q = nextLineChoices(model.script, i, rng);
        if (q) questions.push(q);
      }
      return questions.length ? { type: 'chain', questions } : null;
    }
    default:
      throw new Error(`unknown exercise type ${spec.type}`);
  }
}
