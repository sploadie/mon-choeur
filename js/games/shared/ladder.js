// Levels, stars, mastery and spaced review for items climbed through a ladder of exercises.
// Shared by the games: each game gives its ladder, its self-graded exercises and which
// exercise counts as "known from memory".
//
// Item state: { level: 0..ladder.length, box: 0-5, due: day|null, last: day|null,
//   recall: grade[] (last 3), knewDays: day[] (days with "I knew it" on the memory exercise),
//   best: { [type]: stars } }

import { addDays } from '../../core/dates.js';

export const INTERVALS = [0, 1, 3, 7, 14, 30];
export const GRADES = ['knew', 'almost', 'notyet'];

export function emptyItem() {
  return { level: 0, box: 0, due: null, last: null, recall: [], knewDays: [], best: {} };
}

export function starsFromMistakes(mistakes) {
  if (mistakes <= 0) return 3;
  return mistakes === 1 ? 2 : 1;
}

export function starsFromGrade(grade) {
  return grade === 'knew' ? 3 : grade === 'almost' ? 2 : 1;
}

/**
 * @param {object} o
 * @param {string[]} o.ladder              exercise types, easiest first (level n = ladder[n-1] passed)
 * @param {string[]} o.selfGraded          types answered with knew/almost/notyet
 * @param {string} o.memoryType            the type whose "knew" counts for readiness
 * @param {(type: string, item: object) => boolean} o.isApplicable
 * @param {string[]} [o.alwaysPassed]      types passed by doing them (e.g. listening)
 */
export function makeLadder({ ladder, selfGraded, memoryType, isApplicable, alwaysPassed = [] }) {
  const SELF = new Set(selfGraded);
  const ALWAYS = new Set(alwaysPassed);
  const levelOf = (type) => ladder.indexOf(type) + 1;
  const firstSelfLevel = Math.min(...selfGraded.map(levelOf));
  const perLevel = 75 / ladder.length;

  function isPassed(type, result) {
    if (ALWAYS.has(type)) return true;
    if (SELF.has(type)) return result.grade === 'knew' || result.grade === 'almost';
    return (result.stars ?? 0) >= 2;
  }

  /** Pure: returns the updated item. */
  function applyResult(item, type, result, today) {
    const next = { ...emptyItem(), ...item, best: { ...(item?.best ?? {}) } };
    const level = levelOf(type);
    const stars = result.grade ? starsFromGrade(result.grade) : result.stars ?? 1;
    next.best[type] = Math.max(next.best[type] ?? 0, stars);
    next.last = today;
    if (SELF.has(type) && result.grade) next.recall = [...(next.recall ?? []), result.grade].slice(-3);
    if (type === memoryType && result.grade === 'knew' && !next.knewDays.includes(today)) {
      next.knewDays = [...next.knewDays, today].slice(-5);
    }
    if (isPassed(type, result)) {
      if (level > next.level) {
        next.level = level;
        next.box = Math.max(next.box, 1);
        next.due = addDays(today, INTERVALS[1]);
      } else if (next.due == null || next.due <= today) {
        // Practised before its date: the date stays, so that frequent passes don't put it off.
        next.box = Math.min(next.box + 1, INTERVALS.length - 1);
        next.due = addDays(today, INTERVALS[next.box]);
      }
    } else {
      next.box = 0;
      next.due = today;
      // A failed recall goes back to the last guided exercise, never lower.
      if (level >= firstSelfLevel) next.level = Math.min(next.level, firstSelfLevel - 1);
    }
    return next;
  }

  /** Which exercise to do next for this item. */
  function nextExerciseType(state, item) {
    const level = state?.level ?? 0;
    for (let l = level; l < ladder.length; l++) {
      if (isApplicable(ladder[l], item)) return ladder[l];
    }
    return memoryType;
  }

  /** Highest level reachable, counting non-applicable rungs as passed. */
  function effectiveLevel(state, item) {
    let level = state?.level ?? 0;
    while (level < ladder.length && !isApplicable(ladder[level], item)) level++;
    return level;
  }

  /** 0-100. The ladder gives up to 75, recent recall up to 25. */
  function itemMastery(state) {
    if (!state) return 0;
    const lvl = state.level ?? 0;
    const base = lvl * perLevel;
    const bonus = lvl >= firstSelfLevel
      ? Math.min(25, (state.recall ?? []).reduce((s, g) => s + (g === 'knew' ? 10 : g === 'almost' ? 5 : 0), 0))
      : 0;
    return Math.max(0, Math.min(100, base + bonus));
  }

  function averageMastery(itemsState, ids) {
    if (!ids.length) return 0;
    return Math.round(ids.reduce((s, id) => s + itemMastery(itemsState?.[id]), 0) / ids.length);
  }

  return {
    ladder, levelOf, isApplicable, isPassed, applyResult, nextExerciseType, effectiveLevel, itemMastery, averageMastery,
  };
}

export function isDue(state, today) {
  return !!state && (state.level ?? 0) >= 1 && state.due != null && state.due <= today;
}

/** Every item known from memory on 2 different days (+ any extra condition the game adds). */
export function knownTwice(itemsState, ids) {
  return ids.length > 0 && ids.every((id) => (itemsState?.[id]?.knewDays?.length ?? 0) >= 2);
}
