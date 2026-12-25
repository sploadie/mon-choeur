// Learning by couplet, shared by the games: which couplet to work on, passes over its lines from
// first to last, and the whole couplet in one go. No DOM.
// "Couplet" = any group of lines of the hub { key, itemIds }: verse, refrain, coda...
//
// Pass entry:  { kind: 'item', mode: 'pass', lineId, groupKey, i, n }  line i of n in the couplet
// Close entry: { kind: 'group', type: 'close', groupKey }  the game decides what it plays

import { isDue } from './ladder.js';

const TARGET = 24; // exercises of a session on a short couplet: it can go from new to known
const MIN_PASSES = 3; // on a long one, even if that makes more
const MAX_WARMUP = 4;

/** Every line passed from memory, and not failed since. */
export function isKnown(rules, itemsState, ids, itemOf) {
  return ids.length > 0 && ids.every((id) => rules.effectiveLevel(itemsState?.[id], itemOf(id)) >= rules.ladder.length);
}

/** "Su en entier": in one go without help, and no line forgotten since. */
export const isWholeKnown = (rules, state, group, itemOf) => !!state?.wholes?.[group.key]?.knew
  && isKnown(rules, state.items, group.itemIds, itemOf);

/** Record a whole-couplet turn. `helped`: she used the first letters. */
export function applyWhole(state = {}, { grade, helped = false }, today) {
  return {
    last: today,
    done: grade === 'notyet' ? state.done ?? null : today,
    knew: grade === 'knew' && !helped ? today : state.knew ?? null,
  };
}

/**
 * Entries of a session: a warm-up, then one couplet, all of its lines, several times.
 * @param {object} o
 * @param {{key: string, itemIds: string[]}[]} o.groups   in sung order
 * @param {(id: string) => object} o.itemOf
 * @param {Record<string, object>} [o.itemsState]
 * @param {Record<string, object>} [o.wholes]
 * @param {ReturnType<import('./ladder.js').makeLadder>} o.rules
 * @param {string} o.today
 * @param {string|null} [o.only]       work on this couplet only, with no warm-up
 * @param {string|null} [o.from]       line to start from; the couplet is then sung through again
 * @param {boolean} [o.alwaysClose]    false: close only when the whole couplet can be reached
 */
export function planSession({
  groups, itemOf, itemsState = {}, wholes = {}, rules, today, only = null, from = null, alwaysClose = true,
}) {
  const known = (ids) => isKnown(rules, itemsState, ids, itemOf);
  /** Exercises left before the line is known. */
  const stepsLeft = (id) => {
    const level = itemsState[id]?.level ?? 0;
    return rules.ladder.slice(level).filter((type) => rules.isApplicable(type, itemOf(id))).length;
  };
  const dueIn = (ids) => ids.filter((id) => isDue(itemsState[id], today)).length;
  const lastOf = (ids) => ids.reduce((m, id) => (m > (itemsState[id]?.last ?? '') ? m : itemsState[id]?.last ?? ''), '');

  const real = groups.filter((g) => g.itemIds.length && (only == null || g.key === only));
  // The first couplet not finished. All done: most due lines first, then practised the longest ago.
  const g = real.find((x) => !known(x.itemIds) || !wholes[x.key]?.done)
    ?? [...real].sort((a, b) => dueIn(b.itemIds) - dueIn(a.itemIds)
      || (lastOf(a.itemIds) < lastOf(b.itemIds) ? -1 : lastOf(a.itemIds) > lastOf(b.itemIds) ? 1 : 0))[0];
  if (!g) return [];

  const lines = g.itemIds;
  const n = lines.length;
  const warm = only != null ? [] : groups.flatMap((x) => x.itemIds)
    .filter((id) => !lines.includes(id) && isDue(itemsState[id], today))
    .sort((a, b) => (itemsState[a].due < itemsState[b].due ? -1 : itemsState[a].due > itemsState[b].due ? 1 : 0))
    .slice(0, MAX_WARMUP);

  const need = Math.max(1, ...lines.map(stepsLeft));
  const passes = Math.min(need, Math.max(MIN_PASSES, Math.floor(TARGET / n)));
  const pass = (ids) => ids.map((lineId) => ({ kind: 'item', lineId, mode: 'pass', groupKey: g.key, i: lines.indexOf(lineId) + 1, n }));
  // Started in the middle: that first stretch comes on top, so every line gets all its passes.
  const start = Math.max(0, lines.indexOf(from));

  const entries = warm.map((lineId) => ({ kind: 'item', lineId, mode: 'review' }));
  if (start > 0) entries.push(...pass(lines.slice(start)));
  for (let p = 0; p < passes; p++) entries.push(...pass(lines));
  if (alwaysClose || lines.every((id) => stepsLeft(id) <= passes)) entries.push({ kind: 'group', type: 'close', groupKey: g.key });
  return entries;
}

/** Every line of the song known? */
export const allKnown = (rules, itemsState, groups, itemOf) => isKnown(rules, itemsState, groups.flatMap((g) => g.itemIds), itemOf);
