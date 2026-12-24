// Levels, stars, mastery and spaced review for each line the singer learns.
// The rules are shared with the other games (../../shared/ladder.js); this file configures them
// for the lyrics ladder.

import { LADDER, isApplicable } from './exercises.js';
import {
  makeLadder, isDue, knownTwice, INTERVALS, GRADES, emptyItem, starsFromMistakes, starsFromGrade,
} from '../../shared/ladder.js';

export const rules = makeLadder({
  ladder: LADDER,
  selfGraded: ['letters', 'memory'],
  memoryType: 'memory',
  alwaysPassed: ['discover'],
  isApplicable,
});

export { INTERVALS, GRADES, emptyItem, starsFromMistakes, starsFromGrade, isDue };
export const {
  isPassed, applyResult, nextExerciseType, effectiveLevel, itemMastery, averageMastery,
} = rules;

/** "Ready for rehearsal": every line known from memory on 2 different days + full run done. */
export function isReady(itemsState, ids, chainDone) {
  return !!chainDone && knownTwice(itemsState, ids);
}
