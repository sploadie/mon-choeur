# Proposal

## Why

Once she knows the words, the next hurdle is singing *her* notes: finding her first note after
a rest, the rhythm of her line, and the places where her part differs from the melody. Choirs
buy "practice tracks" for this. The song format already carries notes per part, so the app can
play them itself and turn them into short exercises, with no microphone and no per-song work.

## What Changes

- A **music timeline** built from the song file: repeats and voltas unrolled from the roadmap,
  tempo and time-signature changes, rit./rall., fermatas, ties, pickups, and each syllable tied
  to its note. Shared by this game and the future Harmony game.
- A **built-in player** (Web Audio, no samples, works offline): every voice of the song, her
  voice louder and brighter than the others, slower speeds, looping a line, the lyrics lit up as
  they are sung, an optional count-in.
- A **"Ma partition" game** for the singer's part, with the same pathway, session, stars,
  spaced review and readiness as the lyrics game. Learning items are the **phrases** she sings
  (verses share notes, so a phrase is learnt once; "ouh / ah" lines count, they have notes).
  A ladder of six exercises per phrase:
  1. *Écouter*: listen, her voice in front, with the melody picture and lyrics.
  2. *Ma première note*: hear the lead-in, pick her starting note among three.
  3. *Taper le rythme*: tap each syllable while it plays; timing scored, phone latency
     compensated automatically.
  4. *Quelle est la bonne ?*: two versions, one with a wrong note; pick the right one.
  5. *Chanter avec*: sing along with her voice playing; self-graded.
  6. *De mémoire*: the others play, her voice is silent; she sings, then hears the answer;
     self-graded.
- A **practice player screen**: pick a section or phrase, play, loop, speed, volume per voice,
  "only my voice" / "without my voice".
- A **melody picture** (notes drawn as bars going up and down, syllables underneath) instead of
  staff notation, so it helps whether or not she reads music.
- **Doubtful notes are handled, not hidden**: phrases with uncertain notes are marked, and
  exercises that need exact pitches skip them. If nobody has checked a voice's notes against
  the sheet, the hub says so.
- **Format 1.1** (additive): `parts[].notesChecked` records that someone checked that part's
  notes against the paper.
- **Test songs** with invented words and melodies that reproduce the hard features of the
  singer's real pages: shared S A / T B staves, tempo and metre changes, repeat with "2ème fois
  à la Coda", unison passage then an "Alti" entry, vocalise lines, ties, pickups, fermatas.
  The demo song gets notes for all four voices.

- **Fixing notes** in the practice player ("Corriger les notes"): select a note of her phrase,
  move it up or down a semitone at a time and hear it, undo, mark the phrase as right, and
  export the corrected song file. Pitch only; rhythm fixes stay with the importing agent.

Out of scope here (later changes): microphone and pitch feedback, sampled instrument sounds,
staff notation, better note import (second reading, scanning program, check page).

## Capabilities

### New Capabilities
- `music-playback`: turning a song file into a timed performance per part, and playing it on
  the phone (mix, tempo, loop, count-in, lyric highlighting).
- `part-game`: the "Ma partition" game: items, exercises, scoring, session, mastery, practice
  player and handling of doubtful notes.

### Modified Capabilities
- `song-format`: adds the optional per-part `notesChecked` flag (format 1.1).
- `app-shell`: a game card is playable when that game is available for the song and part,
  not only the lyrics game.

## Impact

- New `js/music/` (pure timeline + Web Audio player), new `js/games/part/` (`core/` + `ui/`),
  shared ladder/mastery helpers extracted from the lyrics game, strings in `js/i18n/fr.js`,
  routes in `js/main.js`, styles in `css/app.css`, tests under `test/`.
- `song.schema.json`, `FORMAT.md` and the validator gain `notesChecked` and format 1.1.
- `songs/demo/la-lanterne-du-lac.song.json` gains `music` (and syllable beats); a second
  invented test song under `test/fixtures/`.
- Real transcriptions of the singer's own sheets stay in a git-ignored `private/` folder: the
  repository is public and those songs are under copyright.
