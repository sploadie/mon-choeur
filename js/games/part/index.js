// "Ma partition" as seen by the shell (pathway, song cards).

import { buildPartModel, hasNotes } from './core/model.js';
import { rules } from './core/exercises.js';
import { knownTwice } from '../shared/ladder.js';
import { enc } from '../../ui/router.js';
import { icons } from '../../ui/icons.js';

const cache = new WeakMap(); // song object -> Map(partId -> model)

export function getPartModel(song, partId) {
  if (!cache.has(song)) cache.set(song, new Map());
  const byPart = cache.get(song);
  if (!byPart.has(partId)) byPart.set(partId, buildPartModel(song, partId));
  return byPart.get(partId);
}

export const partGame = {
  id: 'part',
  available: true,
  icon: icons.notes,
  titleKey: 'game.part.title',
  descKey: 'game.part.desc',
  unavailableKey: 'part.unavailable',
  availableFor(song, partId) {
    return hasNotes(song, partId) && getPartModel(song, partId).items.length > 0;
  },
  route: (songId) => `#/chant/${enc(songId)}/partition`,
  continueRoute: (songId) => `#/chant/${enc(songId)}/partition/seance`,
  mastery(song, partId, state) {
    const model = getPartModel(song, partId);
    return rules.averageMastery(state?.items, model.items.map((i) => i.id));
  },
  ready(song, partId, state) {
    const model = getPartModel(song, partId);
    return knownTwice(state?.items, model.items.map((i) => i.id));
  },
};
