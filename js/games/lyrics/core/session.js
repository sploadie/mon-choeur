// The daily practice session behind the "Continuer" button. Serialisable, resumable.
//
// session = { id, day, index, entries: Entry[], results: Result[] }
// Entry: { kind: 'item', lineId, mode: 'review'|'pass'|'climb'|'retry' }  (see shared/couplet.js)
//      | { kind: 'group', type: 'close'|'whole'|'next'|'order', groupKey }
//      | { kind: 'song', type: 'chain' }

import { rules } from './mastery.js';
import { planSession, allKnown } from '../../shared/couplet.js';

export { MAX_ENTRIES } from '../../shared/couplet.js';
const MAX_WITH_RETRIES = 13;

/**
 * @param {object} o
 * @param {ReturnType<import('./script.js').buildModel>} o.model
 * @param {Record<string, object>} o.itemsState
 * @param {Record<string, object>} [o.wholes]
 * @param {string} o.today
 * @param {boolean} o.chainDone
 * @param {string|null} [o.only]  a group key: this couplet only
 * @param {() => number} o.rng
 */
export function composeSession({ model, itemsState = {}, wholes = {}, today, chainDone = false, only = null, rng }) {
  const itemOf = (id) => model.script.lines[model.firstIndex.get(id)];
  let entries = planSession({ groups: model.groups, itemOf, itemsState, wholes, rules, today, only });

  // Every line known, nothing to review, the full run never done: it takes the couplet's place.
  if (only == null && !chainDone && allKnown(rules, itemsState, model.groups, itemOf)
      && !entries.some((e) => e.mode === 'review')) {
    entries = [...entries.filter((e) => e.kind === 'item' && e.groupKey === entries[0].groupKey), { kind: 'song', type: 'chain' }];
  }

  return {
    id: `${today}-${Math.floor(rng() * 1e9).toString(36)}`,
    day: today,
    index: 0,
    entries,
    results: [],
  };
}

/** Where a missed line comes back: after the pass, never in the middle of the couplet. */
function retryAt(entries, index) {
  const key = entries.slice(index).find((e) => e.mode === 'pass')?.groupKey;
  if (key == null) return Math.min(entries.length, index + 3);
  let at = entries.findLastIndex((e) => e.mode === 'pass' && e.groupKey === key) + 1;
  while (entries[at]?.mode === 'retry') at++; // several missed lines come back in order
  return at;
}

export const isFinished = (session) => !session || session.index >= session.entries.length;

/** Record the result of the current entry and move on. "Not yet" schedules one retry. */
export function advance(session, result) {
  const entries = [...session.entries];
  const current = entries[session.index];
  if (result?.grade === 'notyet' && current?.kind === 'item'
      && entries.length < MAX_WITH_RETRIES
      && !entries.some((e, i) => i > session.index && e.kind === 'item' && e.lineId === current.lineId)) {
    entries.splice(retryAt(entries, session.index), 0, { kind: 'item', lineId: current.lineId, mode: 'retry' });
  }
  return { ...session, entries, index: session.index + 1, results: [...session.results, result] };
}

/** Seed for the exercise of entry i: stable across reloads. */
export const entrySeed = (session, i = session.index) => `${session.id}:${i}`;

export function sessionStars(session) {
  return session.results.reduce((s, r) => s + (r?.stars ?? 0), 0);
}

/** Drop a stored session that references lines the song no longer has. */
export function isSessionValid(session, model) {
  if (!session?.entries) return false;
  const lines = new Set(model.items.map((l) => l.lineId));
  const groups = new Set(model.groups.map((g) => g.key));
  return session.entries.every((e) => (e.kind === 'item' ? lines.has(e.lineId) : e.kind === 'group' ? groups.has(e.groupKey) : true));
}
