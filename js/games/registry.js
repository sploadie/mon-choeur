// The games of every song pathway, in order. New games plug in here.

import { lyricsGame } from './lyrics/index.js';
import { partGame } from './part/index.js';
import { icons } from '../ui/icons.js';

export const GAMES = [
  lyricsGame,
  partGame,
  // Not built, and not shown (available: false).
  { id: 'harmony', available: false, icon: icons.harmony, titleKey: 'game.harmony.title', descKey: 'game.harmony.desc' },
];

/** The games shown to the singer: those that are built. */
export const playableGames = () => GAMES.filter((g) => g.available);

/** Playable for this song and part (a game may need notes the song does not have). */
export const isAvailable = (game, song, partId) => !!game.available && (game.availableFor?.(song, partId) ?? true);
