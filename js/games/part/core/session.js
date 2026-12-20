// The daily "Ma partition" session: due reviews first, then the next phrases up the ladder.
// Same shape and rules as the lyrics session (serialisable, resumable, "Pas encore" retries).

import { shuffle } from '../../lyrics/core/rng.js';
import { isDue } from '../../shared/ladder.js';
import { rules } from './exercises.js';

export { advance, isFinished, entrySeed, sessionStars } from '../../lyrics/core/session.js';

export const MAX_ENTRIES = 10;
const MAX_REVIEWS = 4;

export function composeSession({ model, itemsState = {}, today, rng }) {
  const entries = [];
  const order = model.items;
  const due = order
    .filter((it) => isDue(itemsState[it.id], today))
    .sort((a, b) => (itemsState[a.id].due < itemsState[b.id].due ? -1 : itemsState[a.id].due > itemsState[b.id].due ? 1 : a.index - b.index))
    .slice(0, MAX_REVIEWS);
  for (const it of due) entries.push({ kind: 'item', lineId: it.id, mode: 'review' });
  const inSession = new Set(due.map((it) => it.id));

  let climbed = 0;
  for (const it of order) {
    if (entries.length >= MAX_ENTRIES || climbed >= 2) break;
    if (inSession.has(it.id)) continue;
    const remaining = rules.ladder.length - rules.effectiveLevel(itemsState[it.id], it);
    if (remaining <= 0) continue;
    const steps = Math.min(3, remaining, MAX_ENTRIES - entries.length);
    for (let s = 0; s < steps; s++) entries.push({ kind: 'item', lineId: it.id, mode: 'climb' });
    inSession.add(it.id);
    climbed++;
  }

  if (!entries.length) {
    const ahead = shuffle(order, rng)
      .sort((a, b) => ((itemsState[a.id]?.due ?? '') < (itemsState[b.id]?.due ?? '') ? -1 : 1))
      .slice(0, MAX_REVIEWS);
    for (const it of ahead) entries.push({ kind: 'item', lineId: it.id, mode: 'review' });
  }

  return {
    id: `${today}-${Math.floor(rng() * 1e9).toString(36)}`,
    day: today,
    index: 0,
    entries: entries.slice(0, MAX_ENTRIES),
    results: [],
  };
}

export function isSessionValid(session, model) {
  if (!session?.entries) return false;
  const ids = new Set(model.items.map((i) => i.id));
  return session.entries.every((e) => e.kind === 'item' && ids.has(e.lineId));
}
