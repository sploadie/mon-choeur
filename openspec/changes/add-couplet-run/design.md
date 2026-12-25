# Design

## Context

Both games climb a ladder of exercises per line (5 in "Les paroles", 6 in "Ma partition") and
already group the lines by section, split by verse in the lyrics game. Their sessions were
composed line by line: due reviews, then up to three steps on each of two lines.

## Goals / Non-Goals

**Goals:** one exercise per line, in sung order; the same rules in both games; sessions that last
as long as a couplet needs (D7); no loss of existing progress.

**Non-Goals:** new exercises per line; changing how mastery or readiness is computed.

## Decisions

### D1. A session is planned by couplet, in one shared module

`planSession()` in `js/games/shared/couplet.js` works for any game from its groups, items and
ladder rules:

1. **Couplet:** the first one, in sung order, with a line not known yet, or whose whole-couplet
   turn has not been passed. When all are done: the one with the most due lines, then the one
   practised the longest ago.
2. **Warm-up:** due lines of other couplets, most overdue first, 4 at most.
3. **Passes:** about 24 exercises on a short couplet, enough to go from new to known. At least 3
   passes on a long one. Never more than the lines still need.
4. **Close:** the whole couplet if every line is known, else the order exercise as before.

The exercise of each entry is still chosen when it is played, from the line's level at that
moment, so a pass adapts to what she just did.

"Known" means the from-memory exercise was passed and not failed since.

### D2. A long couplet is not cut (changed 2026-12-25)

It was first cut in parts of 7 lines, to keep sessions short. She practises for 10 minutes to an
hour, and the recap has to mean "the couplet is done", so a session now covers all of its lines.

### D3. "Pas encore" waits for the end of the pass

A retry used to be inserted three exercises later, in the middle of the couplet. In a pass it now
comes right after the last line. Nothing is added when a later pass already brings the line back.

### D4. A review interval grows only when the line was due

Known lines are now recited in every pass. If each success still pushed the next review from 1 to
3, 7, 14, 30 days, a line could be put off for a month within a week. A success before the date
now leaves the date as it is. A failure still resets it.

### D5. The whole couplet is graded by the singer and kept apart

`wholes[groupKey] = { last, done, knew }` (days). `done`: "Je savais" or "Presque", the session
moves on to the next couplet. `knew`: "Je savais" without the first letters, shown as "Su en
entier" as long as every line is still known. Lines keep their own state, so her percentage does
not move.

### D6. Singing a couplet with repeats

The phrases of a section are not always next to each other in time: a second ending comes after the
repeat. `runsOf()` groups the phrases that really follow each other, and each run is played in
turn with its lead-in.

### D7. No button between two exercises (added 2026-12-25)

"Continuer" after each exercise, then "Encore" after each single line, broke up a study session.
`praiseThenNext()` in `js/games/shared/flow.js` plays the praise for 1.3 s (2.6 s for the rhythm
result) and moves on. The touch that ended the exercise, or a double touch, can't skip it.
A line touched on the hub is now a starting point in its couplet, not a session of one exercise.

## Risks / Trade-offs

- [Two lines used to climb faster, now a whole couplet climbs together] → that is the request.
- [A daily session can now be 40 exercises long] → it is saved after each one, and goes on where she
  left it the same day. Lines keep their level in every case.
- [A session saved by the previous version] → it is still valid and can be finished.
- [Three listenings of a long couplet take time] → the first two steps can be skipped.
