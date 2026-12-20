// Levels, stars, mastery and spaced review for each line the singer learns.
//
// Item state (per song, part, line id):
// { level: 0-5, box: 0-5, due: day|null, last: day|null, recall: grade[] (last 3),
//   knewDays: day[] (days with "I knew it" on From memory), best: { [type]: stars } }

import { addDays } from '../../../core/dates.js';
import { LADDER, levelOf, isApplicable } from './exercises.js';

export const INTERVALS = [0, 1, 3, 7, 14, 30];
export const GRADES = ['knew', 'almost', 'notyet'];
const SELF_GRADED = new Set(['letters', 'memory']);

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

/** result: { stars } for objective exercises, { grade } for self-graded ones. */
export function isPassed(type, result) {
  if (type === 'discover') return true;
  if (SELF_GRADED.has(type)) return result.grade === 'knew' || result.grade === 'almost';
  return (result.stars ?? 0) >= 2;
}

/** Pure: returns the updated item. */
export function applyResult(item, type, result, today) {
  const next = { ...emptyItem(), ...item, best: { ...(item?.best ?? {}) } };
  const level = levelOf(type);
  const stars = result.grade ? starsFromGrade(result.grade) : result.stars ?? 1;
  next.best[type] = Math.max(next.best[type] ?? 0, stars);
  next.last = today;
  if (SELF_GRADED.has(type) && result.grade) next.recall = [...(next.recall ?? []), result.grade].slice(-3);
  if (type === 'memory' && result.grade === 'knew' && !next.knewDays.includes(today)) {
    next.knewDays = [...next.knewDays, today].slice(-5);
  }
  if (isPassed(type, result)) {
    if (level > next.level) {
      next.level = level;
      next.box = Math.max(next.box, 1);
      next.due = addDays(today, INTERVALS[1]);
    } else {
      next.box = Math.min(next.box + 1, INTERVALS.length - 1);
      next.due = addDays(today, INTERVALS[next.box]);
    }
  } else {
    next.box = 0;
    next.due = today;
    if (level >= 4) next.level = Math.min(next.level, 3); // back to "First letters", never lower
  }
  return next;
}

/** Which exercise to do next for this line. */
export function nextExerciseType(item, line) {
  const level = item?.level ?? 0;
  for (let l = level; l < LADDER.length; l++) {
    if (isApplicable(LADDER[l], line)) return LADDER[l];
  }
  return 'memory';
}

/** Highest level reachable, counting non-applicable rungs as passed. */
export function effectiveLevel(item, line) {
  let level = item?.level ?? 0;
  while (level < LADDER.length && !isApplicable(LADDER[level], line)) level++;
  return level;
}

/** 0-100. Ladder gives up to 75, recent recall up to 25. */
export function itemMastery(item) {
  if (!item) return 0;
  const base = (item.level ?? 0) * 15;
  const bonus = (item.level ?? 0) >= 4
    ? Math.min(25, (item.recall ?? []).reduce((s, g) => s + (g === 'knew' ? 10 : g === 'almost' ? 5 : 0), 0))
    : 0;
  return Math.max(0, Math.min(100, base + bonus));
}

export function averageMastery(itemsState, ids) {
  if (!ids.length) return 0;
  return Math.round(ids.reduce((s, id) => s + itemMastery(itemsState?.[id]), 0) / ids.length);
}

export function isDue(item, today) {
  return !!item && (item.level ?? 0) >= 1 && item.due != null && item.due <= today;
}

/** "Ready for rehearsal": every line known from memory on 2 different days + full run done. */
export function isReady(itemsState, ids, chainDone) {
  return ids.length > 0 && !!chainDone && ids.every((id) => (itemsState?.[id]?.knewDays?.length ?? 0) >= 2);
}
