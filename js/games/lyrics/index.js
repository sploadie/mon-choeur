// The lyrics game as seen by the shell (pathway, song cards).

import { buildModel } from './core/script.js';
import { averageMastery, isReady } from './core/mastery.js';
import { enc } from '../../ui/router.js';
import { icons } from '../../ui/icons.js';

const cache = new WeakMap(); // song object -> Map(partId -> model)

export function getModel(song, partId) {
  if (!cache.has(song)) cache.set(song, new Map());
  const byPart = cache.get(song);
  if (!byPart.has(partId)) byPart.set(partId, buildModel(song, partId));
  return byPart.get(partId);
}

export const lyricsGame = {
  id: 'lyrics',
  available: true,
  icon: icons.lyrics,
  titleKey: 'game.lyrics.title',
  descKey: 'game.lyrics.desc',
  route: (songId) => `#/chant/${enc(songId)}/paroles`,
  continueRoute: (songId) => `#/chant/${enc(songId)}/paroles/seance`,
  mastery(song, partId, state) {
    const model = getModel(song, partId);
    return averageMastery(state?.items, model.items.map((l) => l.lineId));
  },
  ready(song, partId, state) {
    const model = getModel(song, partId);
    return isReady(state?.items, model.items.map((l) => l.lineId), state?.chainDone);
  },
};
