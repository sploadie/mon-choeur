// Wrong answers that are plausible but never equivalent to the right one.

import { isContentWord, coreWord, matchCase, choiceLabel, tokenize, normalizeLetters } from './text.js';
import { shuffle } from './rng.js';
import { nextSungIndex } from './script.js';

const FALLBACK_WORDS = {
  fr: ['lumière', 'chemin', 'toujours', 'soleil', 'jardin', 'silence', 'rivière', 'étoile', 'matin', 'voyage', 'printemps', 'chanson'],
  en: ['light', 'river', 'morning', 'garden', 'silence', 'journey', 'shadow', 'summer', 'golden', 'evening'],
};

/** Every word sung in the song (all parts), as tokens. */
export function wordPool(song) {
  const pool = [];
  for (const t of song.lyrics?.tracks ?? []) {
    for (const l of t.lines ?? []) if (!l.vocalise) pool.push(...tokenize(l.text));
  }
  return pool;
}

/**
 * Two (or `count`) distractor labels for a hidden word.
 * Different from the answer ignoring case/punctuation; same "kind" (content vs. small word);
 * similar length preferred.
 */
export function wordChoices(answer, pool, rng, lang, count = 2) {
  const key = (t) => normalizeLetters(choiceLabel(t));
  const seen = new Set([key(answer)]);
  const candidates = [];
  for (const t of shuffle(pool, rng)) {
    const k = key(t);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    candidates.push(t);
  }
  const answerIsContent = isContentWord(answer, lang);
  const answerLen = coreWord(answer).length;
  candidates.sort((a, b) => {
    const kindA = isContentWord(a, lang) === answerIsContent ? 0 : 1;
    const kindB = isContentWord(b, lang) === answerIsContent ? 0 : 1;
    if (kindA !== kindB) return kindA - kindB;
    const da = Math.min(3, Math.abs(coreWord(a).length - answerLen));
    const db = Math.min(3, Math.abs(coreWord(b).length - answerLen));
    return da - db; // stable sort keeps the random order within a tier
  });
  const labels = candidates.slice(0, count).map((t) => matchCase(choiceLabel(t), answer.bare));
  const fallback = FALLBACK_WORDS[lang?.slice(0, 2)] ?? FALLBACK_WORDS.fr;
  for (const w of shuffle(fallback, rng)) {
    if (labels.length >= count) break;
    const norm = normalizeLetters(w);
    if (!seen.has(norm)) {
      seen.add(norm);
      labels.push(matchCase(w, answer.bare));
    }
  }
  return labels;
}

/**
 * Choices for "what comes after line i?" (i = -1: "how does the song start?").
 * Distractors prefer the classic traps: what follows the same line elsewhere (repeats),
 * the same phrase in another verse, lines starting with the same word, nearby lines.
 */
export function nextLineChoices(script, i, rng, count = 2) {
  const lines = script.lines;
  const j = nextSungIndex(script, i);
  if (j < 0) return null;
  const correct = lines[j];
  const current = i >= 0 ? lines[i] : null;
  const sung = lines.filter((l) => !l.vocalise);

  const tiers = [[], [], [], [], []];
  if (current) {
    lines.forEach((l, k) => {
      if (k !== i && l.norm === current.norm) {
        const n = nextSungIndex(script, k);
        if (n >= 0) tiers[0].push(lines[n]);
      }
    });
  }
  for (const l of sung) {
    if (l.phraseId === correct.phraseId) tiers[1].push(l);
    if (l.words[0]?.norm === correct.words[0]?.norm) tiers[2].push(l);
    if (Math.abs(l.index - j) <= 3) tiers[3].push(l);
    tiers[4].push(l);
  }

  const exclude = new Set([correct.norm]);
  if (current) exclude.add(current.norm);
  const picked = [];
  for (const tier of tiers) {
    for (const l of shuffle(tier, rng)) {
      if (picked.length >= count) break;
      if (exclude.has(l.norm)) continue;
      exclude.add(l.norm);
      picked.push(l.text);
    }
  }
  return {
    fromIndex: i,
    current: current?.text ?? null,
    currentVocalise: current?.vocalise ?? false,
    choices: shuffle([correct.text, ...picked], rng),
    answer: correct.text,
    answerNorm: correct.norm,
  };
}
