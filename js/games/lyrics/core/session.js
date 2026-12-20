// The daily practice session behind the "Continuer" button. Serialisable, resumable.
//
// session = { id, day, index, entries: Entry[], results: Result[] }
// Entry: { kind: 'item', lineId, mode: 'review'|'climb'|'retry' }
//      | { kind: 'group', type: 'next'|'order', groupKey }
//      | { kind: 'song', type: 'chain' }

import { shuffle } from './rng.js';
import { isDue, effectiveLevel } from './mastery.js';
import { LADDER } from './exercises.js';

export const MAX_ENTRIES = 10;
const MAX_REVIEWS = 4;
const MAX_WITH_RETRIES = 13;

/**
 * @param {object} o
 * @param {ReturnType<import('./script.js').buildModel>} o.model
 * @param {Record<string, object>} o.itemsState
 * @param {string} o.today
 * @param {boolean} o.chainDone
 * @param {() => number} o.rng
 */
export function composeSession({ model, itemsState = {}, today, chainDone = false, rng }) {
  const entries = [];
  const order = model.items;
  const lineOf = new Map(order.map((l) => [l.lineId, l]));

  // 1. Due reviews, most overdue first.
  const due = order
    .filter((l) => isDue(itemsState[l.lineId], today))
    .sort((a, b) => (itemsState[a.lineId].due < itemsState[b.lineId].due ? -1 : itemsState[a.lineId].due > itemsState[b.lineId].due ? 1 : a.index - b.index))
    .slice(0, MAX_REVIEWS);
  for (const l of due) entries.push({ kind: 'item', lineId: l.lineId, mode: 'review' });
  const inSession = new Set(due.map((l) => l.lineId));

  // 2. Climb the ladder on the next unfinished lines, in sung order.
  let lastGroup = due.length ? model.groupOf.get(due[due.length - 1].lineId) : null;
  let climbed = 0;
  for (const l of order) {
    if (entries.length >= MAX_ENTRIES - 1 || climbed >= 2) break;
    if (inSession.has(l.lineId)) continue;
    const remaining = LADDER.length - effectiveLevel(itemsState[l.lineId], lineOf.get(l.lineId));
    if (remaining <= 0) continue;
    const steps = Math.min(3, remaining, MAX_ENTRIES - 1 - entries.length);
    for (let s = 0; s < steps; s++) entries.push({ kind: 'item', lineId: l.lineId, mode: 'climb' });
    inSession.add(l.lineId);
    lastGroup = model.groupOf.get(l.lineId);
    climbed++;
  }

  // 3. Everything learnt and nothing due: practise ahead + the full-song run.
  if (!entries.length) {
    const ahead = shuffle(order, rng)
      .sort((a, b) => ((itemsState[a.lineId]?.due ?? '') < (itemsState[b.lineId]?.due ?? '') ? -1 : 1))
      .slice(0, MAX_REVIEWS);
    for (const l of ahead) entries.push({ kind: 'item', lineId: l.lineId, mode: 'review' });
    if (ahead.length) lastGroup = model.groupOf.get(ahead[ahead.length - 1].lineId);
    if (!chainDone) entries.push({ kind: 'song', type: 'chain' });
  }

  // 4. Finish with an order exercise on the section just practised.
  if (lastGroup && entries.length < MAX_ENTRIES && !entries.some((e) => e.kind === 'song')) {
    const group = model.groups.find((g) => g.key === lastGroup);
    if (group && group.itemIds.length >= 3) entries.push({ kind: 'group', type: 'order', groupKey: group.key });
    else if (group) entries.push({ kind: 'group', type: 'next', groupKey: group.key });
  }

  return {
    id: `${today}-${Math.floor(rng() * 1e9).toString(36)}`,
    day: today,
    index: 0,
    entries: entries.slice(0, MAX_ENTRIES),
    results: [],
  };
}

export const isFinished = (session) => !session || session.index >= session.entries.length;

/** Record the result of the current entry and move on. "Not yet" schedules one retry. */
export function advance(session, result) {
  const entries = [...session.entries];
  const current = entries[session.index];
  if (result?.grade === 'notyet' && current?.kind === 'item'
      && entries.length < MAX_WITH_RETRIES
      && !entries.some((e, i) => i > session.index && e.kind === 'item' && e.lineId === current.lineId)) {
    const at = Math.min(entries.length, session.index + 3);
    entries.splice(at, 0, { kind: 'item', lineId: current.lineId, mode: 'retry' });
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
