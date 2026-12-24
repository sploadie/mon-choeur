// Learning by couplet, shared by the games: which couplet to work on, passes over its lines from
// first to last, and the whole couplet in one go. No DOM.
// "Couplet" = any group of lines of the hub { key, itemIds }: verse, refrain, coda...
//
// Pass entry:  { kind: 'item', mode: 'pass', lineId, groupKey, i, n }  line i of n in the couplet
// Close entry: { kind: 'group', type: 'close', groupKey }  the game decides what it plays

import { isDue } from './ladder.js';

export const MAX_ENTRIES = 10;
export const MAX_PART = 7; // lines of a couplet worked in one session
const MAX_PASSES = 3;
const MAX_WARMUP = 4;

/** Cut a long couplet in equal parts: 8 lines give 4 + 4. */
export function partsOf(ids, max = MAX_PART) {
  const parts = Math.ceil(ids.length / max);
  const size = Math.ceil(ids.length / Math.max(1, parts));
  return Array.from({ length: parts }, (_, k) => ids.slice(k * size, (k + 1) * size));
}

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

/** The line after this one in its couplet, or null. */
export function nextInGroup(groups, id) {
  const ids = groups.find((g) => g.itemIds.includes(id))?.itemIds ?? [];
  return ids[ids.indexOf(id) + 1] ?? null;
}

/**
 * Entries of a session.
 * @param {object} o
 * @param {{key: string, itemIds: string[]}[]} o.groups   in sung order
 * @param {(id: string) => object} o.itemOf
 * @param {Record<string, object>} [o.itemsState]
 * @param {Record<string, object>} [o.wholes]
 * @param {ReturnType<import('./ladder.js').makeLadder>} o.rules
 * @param {string} o.today
 * @param {string|null} [o.only]       work on this couplet only, with no warm-up
 * @param {boolean} [o.alwaysClose]    false: close only when the whole couplet can be reached
 */
export function planSession({
  groups, itemOf, itemsState = {}, wholes = {}, rules, today, only = null, alwaysClose = true,
}) {
  const top = rules.ladder.length;
  const known = (ids) => isKnown(rules, itemsState, ids, itemOf);
  /** Exercises left before the line is known. */
  const stepsLeft = (id) => {
    const from = itemsState[id]?.level ?? 0;
    return rules.ladder.slice(from).filter((type) => rules.isApplicable(type, itemOf(id))).length;
  };
  const dueIn = (ids) => ids.filter((id) => isDue(itemsState[id], today)).length;
  const lastOf = (ids) => ids.reduce((m, id) => (m > (itemsState[id]?.last ?? '') ? m : itemsState[id]?.last ?? ''), '');

  const real = groups.filter((g) => g.itemIds.length && (only == null || g.key === only));
  const unfinished = real.filter((g) => !known(g.itemIds) || !wholes[g.key]?.done);
  // All done: most due lines first, then practised the longest ago.
  const queue = unfinished.length ? unfinished
    : [...real].sort((a, b) => dueIn(b.itemIds) - dueIn(a.itemIds) || (lastOf(a.itemIds) < lastOf(b.itemIds) ? -1 : lastOf(a.itemIds) > lastOf(b.itemIds) ? 1 : 0)).slice(0, 1);

  /** The part of the couplet to work on: the first with a line to learn, else the oldest. */
  const partOf = (g) => {
    const parts = partsOf(g.itemIds);
    return parts.find((p) => !known(p))
      ?? [...parts].sort((a, b) => dueIn(b) - dueIn(a) || (lastOf(a) < lastOf(b) ? -1 : 1))[0];
  };

  const work = [];
  let used = 0;
  let warm = [];
  for (const g of queue) {
    const part = partOf(g);
    if (!work.length && only == null) {
      warm = groups.flatMap((x) => x.itemIds)
        .filter((id) => !part.includes(id) && isDue(itemsState[id], today))
        .sort((a, b) => (itemsState[a].due < itemsState[b].due ? -1 : itemsState[a].due > itemsState[b].due ? 1 : 0))
        .slice(0, Math.min(MAX_WARMUP, MAX_ENTRIES - 1 - part.length));
      used = warm.length;
    }
    const room = MAX_ENTRIES - used - 1;
    if (work.length && room < part.length) break;
    const need = Math.max(1, ...part.map(stepsLeft));
    const passes = Math.max(1, Math.min(MAX_PASSES, need, Math.floor(room / part.length)));
    const reachable = g.itemIds.every((id) => stepsLeft(id) <= (part.includes(id) ? passes : 0));
    work.push({ g, part, passes, close: alwaysClose || reachable });
    used += part.length * passes + 1;
    if (used >= MAX_ENTRIES) break;
  }

  const inWork = new Set(work.flatMap((w) => w.part));
  const entries = warm.filter((id) => !inWork.has(id)).map((lineId) => ({ kind: 'item', lineId, mode: 'review' }));
  for (const { g, part, passes, close } of work) {
    for (let p = 0; p < passes; p++) {
      for (const lineId of part) {
        entries.push({ kind: 'item', lineId, mode: 'pass', groupKey: g.key, i: g.itemIds.indexOf(lineId) + 1, n: g.itemIds.length });
      }
    }
    if (close) entries.push({ kind: 'group', type: 'close', groupKey: g.key });
  }
  return entries;
}

/** Every line of the song known? */
export const allKnown = (rules, itemsState, groups, itemOf) => isKnown(rules, itemsState, groups.flatMap((g) => g.itemIds), itemOf);
