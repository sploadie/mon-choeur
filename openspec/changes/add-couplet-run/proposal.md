# Proposal

## Why

The singer trains one line, or the whole song, and nothing in between. The daily session gives up
to three exercises in a row on the same line, so she never feels a couplet as a whole. The owner
asked for one exercise per line, flowing from the beginning of the couplet to its end.

## What Changes

- **A pass over the couplet:** the daily session picks the next couplet (or refrain, or other
  section) and goes through its lines from first to last, one exercise per line. The next pass
  gives each line its next, harder exercise.
- **Known lines stay in the pass,** as a from-memory turn, so the couplet has no holes.
- **The whole couplet in one go,** once every line is known: recited in "Les paroles", sung with
  the other voices in "Ma partition". It earns the mark "Su en entier".
- **On each couplet's card:** "Travailler ce passage" starts a pass, "Réciter en entier" or
  "Chanter en entier" starts the whole couplet at any time.
- **After a single line,** "Phrase suivante" goes on to the next one.
- **Practice player:** a whole section can be chosen, as the "Ma partition" spec already said.

The percentages and "Prête pour la répétition" are computed as before, from the lines.

Out of scope: recordings, a microphone, the other voices' notes on the picture (issue #2).

## Capabilities

### New Capabilities
- `couplet-practice`: passes over a couplet, the whole couplet, and how the daily session uses them.

### Modified Capabilities
- `lyrics-game` and `part-game` (changes not archived yet, so their specs are edited in place):
  the content of the daily session, and when the review interval grows.

## Impact

- New `js/games/shared/couplet.js` (pure), used by the session of both games.
- `js/games/shared/ladder.js`: a line practised before its review date keeps that date.
- Runners, hubs and views of both games, the practice player, `fr.js`, `app.css`.
- Stored progress: a new optional `wholes` map per game. Nothing else changes, nothing to import.
