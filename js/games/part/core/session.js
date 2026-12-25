// The daily "Ma partition" session: couplet by couplet, like the lyrics session.
// Same shape and rules (serialisable, resumable, "Pas encore" retries).

import { planSession } from '../../shared/couplet.js';
import { rules } from './exercises.js';
import { itemById } from './model.js';

export { advance, isFinished, entrySeed, sessionStars } from '../../lyrics/core/session.js';

export function composeSession({ model, itemsState = {}, wholes = {}, today, only = null, from = null, rng }) {
  return {
    id: `${today}-${Math.floor(rng() * 1e9).toString(36)}`,
    day: today,
    index: 0,
    entries: planSession({
      groups: model.groups, itemOf: (id) => itemById(model, id), itemsState, wholes, rules, today, only, from, alwaysClose: false,
    }),
    results: [],
  };
}

export function isSessionValid(session, model) {
  if (!session?.entries) return false;
  const ids = new Set(model.items.map((i) => i.id));
  const keys = new Set(model.groups.map((g) => g.key));
  return session.entries.every((e) => (e.kind === 'item' ? ids.has(e.lineId) : e.kind === 'group' && keys.has(e.groupKey)));
}
