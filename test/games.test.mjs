// Which games the song screen shows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playableGames } from '../js/games/registry.js';

test('games: only those that are built are shown', () => {
  assert.deepEqual(playableGames().map((g) => g.id), ['lyrics', 'part']);
});
