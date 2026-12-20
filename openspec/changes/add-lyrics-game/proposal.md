# Proposal

## Why

Knowing the words by heart, in the right order, for her own part, is the most common hurdle
for amateur choir singers and the most feasible thing to teach with lyrics-only data. It is
the first game of every song pathway and the one we polish first.

## What Changes

- A **Lyrics Challenge** game per song, built only from the song file (no per-song code),
  using the singer's chosen part: her lines, in her sung order (repeats and verses unrolled
  from the roadmap), with vocalises shown but not quizzed.
- A **ladder of short exercises per phrase**, from recognition to free recall:
  1. *Discover*: read the phrase in context.
  2. *Missing word*: pick the hidden word among 3 big buttons.
  3. *Build the line*: tap the words in order.
  4. *First letters*: only initials shown; say it, reveal, self-check.
  5. *From memory*: blank; say it, reveal, self-grade.
- **Section exercises**: *What comes next?* and *Put the lines in order* (tap-to-order),
  including the trap spots: repeats, verse 1 vs verse 2, two lines starting alike.
- **Whole-song run**: a "what comes next" chain through the full roadmap.
- **Daily practice session** (~5 min): mixes due reviews (spaced repetition) with the next new
  phrase, so she always has one "Continue" button.
- **Gentle rewards**: 1–3 stars per exercise, mastery % per phrase/section/song, practice-day
  streak, a "ready for rehearsal" badge. No timers, no losing, kind feedback.

## Capabilities

### New Capabilities
- `lyrics-game`: the lyrics learning game: content derivation from a song, exercises, the
  practice session, scoring, mastery and review scheduling.

### Modified Capabilities
- None (builds on `app-shell`, `song-library`, `practice-progress` from `add-app-shell`).

## Impact

- New `js/games/lyrics/` (pure `core/` + `ui/`), strings in `js/i18n/fr.js`, tests under
  `test/`. Registers itself in the pathway's game registry.
- Depends on `add-app-shell` (frame, storage) and `add-song-format` (data).
