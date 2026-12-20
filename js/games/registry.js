// The games of every song pathway, in order. New games plug in here.

import { lyricsGame } from './lyrics/index.js';
import { icons } from '../ui/icons.js';

export const GAMES = [
  lyricsGame,
  { id: 'part', available: false, icon: icons.notes, titleKey: 'game.part.title', descKey: 'game.part.desc' },
  { id: 'harmony', available: false, icon: icons.harmony, titleKey: 'game.harmony.title', descKey: 'game.harmony.desc' },
];

export const playableGames = () => GAMES.filter((g) => g.available);
