# Design

## Context

The lyrics game is done and deployed. Songs may carry `music`: per part, per measure, note and
rest events (pitch, duration, dots, tuplets, ties, fermatas, confidence). Syllables point to a
measure and, when readable, a beat. The roadmap unrolls repeats. The singer's real pages (four
photos from her folder) show what real files will contain: shared S A and T B staves, a
4-sharp and a 3-flat key, tempo changes (♩=100 then ♩=60), metre changes (4/4 → 3/4 → 4/4),
"rit." and fermatas, a refrain repeat with "2ème fois : à la CODA", a unison section ("Tous")
followed by an "Alti" entry, vocalise lines, pickups, sixteenth notes, and her own highlighter
on the soprano line.

Constraints: static PWA, no build step, no dependencies, offline, iPhone Safari, older user.

## Goals / Non-Goals

Goals: hear her part clearly in context; learn first notes, rhythm and melody of each phrase;
same progress model as the lyrics game; never teach a note the file is unsure of as if it
were certain.

Non-goals (this change): microphone input, sampled instruments, staff notation, editing notes
in the app, improving how notes are read from photos.

## Decisions

### D1. A shared, pure timeline (`js/music/timeline.js`)

`buildPerformance(song)` returns the sung order of measure instances (roadmap steps unrolled;
volta measures whose `ending.numbers` exclude the pass are skipped) and a tempo map.
`partNotes(performance, partId)` returns sounding notes with `start`/`end` in quarter notes from
the start of the performance and in seconds.

- Durations: whole 4 … 32nd 0.125 quarters, dots `× (2 − 1/2^dots)`, tuplets
  `× normal/actual`. Grace notes are ignored (no time).
- Ties: a `tie: start` note and its `continue`/`stop` notes of the same pitch become one
  sounding note.
- Measure length: from the time signature in force; a `pickup` measure lasts as long as its
  longest part.
- Tempo: `attributes.tempo` then `measures[].tempo`; `beatUnit` (quarter, half, eighth, dotted)
  converts to quarter-note bpm. Missing tempo: 80.
- `tempo-change` directions whose text says rit./rall. slow down linearly to 75 % until the
  end of that measure (or `endMeasure`); "a tempo" or a new tempo mark resets.
- Fermata on any part at a position: the timeline holds that note's span twice as long for
  every part (one shared clock).
- Seconds are computed once from quarter positions through a piecewise tempo function; the
  player applies the user's speed factor on top.

Why pure and shared: the Harmony game needs the same timeline; pure code is testable with
`node --test` like the lyrics core.

### D2. Syllables on notes

For each lyric line of the part, its syllables are matched to the sounding notes in the
phrase's measures: a syllable with a beat goes to the note starting there (±1/48 quarter);
otherwise syllables take the next unused note in order, skipping notes that continue a
melisma (`extend`) or a slur. Result: each note knows its syllable (or none), each syllable
knows its start time. Used for lyric highlighting, the rhythm game and the melody picture.

### D3. Player (`js/music/player.js`)

Web Audio. Each note is two oscillators (fundamental + soft octave) through a low-pass filter
and an ADSR gain, into a per-part gain and a stereo panner, into a master gain.

- Her part: brighter timbre (triangle), centred, gain 1. Others: soft sine-like "organ",
  panned left/right, gain 0.3 by default. Mix presets: `focus` (hers loud), `equal`,
  `only-mine`, `without-mine`.
- A clip (a phrase plus one lead-in measure, or a section) is scheduled entirely when it
  starts (at most a few hundred nodes). Stop disconnects the clip's bus. Loop reschedules at
  the end.
- Speed factor 0.6–1.0 divides seconds. Count-in: one measure of soft clicks.
- Progress callback via `requestAnimationFrame` on `currentTime` drives lyric highlighting.
- iPhone: the AudioContext is created and resumed inside a tap; where available,
  `navigator.audioSession.type = 'playback'` so the mute switch does not silence it.
  If audio cannot start, the exercise says so in plain French.

Why synthesis, not samples: zero download, works offline today, clean pitches; samples can
replace the voice function later without touching the games.

### D4. Learning items are phrases

The part's script comes from the lyrics game's `buildScript` (vocalises kept). Items are the
distinct phrases she sings, in first-sung order; the verse-1 line provides the syllables shown.
A phrase has notes only if her part has at least one sounding note in its measures; phrases
without notes are not items. Item state is keyed by phrase id (stable ids per FORMAT.md).

### D5. Ladder, mastery and session reuse

Ladder: `listen`, `firstnote`, `rhythm`, `compare`, `singalong`, `memory` (levels 1–6).
Self-graded: `singalong`, `memory`. The lyrics game's mastery rules (stars, boxes, Leitner
intervals, "not yet" back to box 0, readiness on two different days) are extracted into a
shared factory parameterised by ladder and self-graded types; the lyrics game uses it
unchanged. Readiness for this game: every item "Je savais" in *De mémoire* on two different
days (no whole-song run in v1).

Session: up to 4 due reviews, then climb the next 2 unfinished phrases by up to 3 rungs each,
max 10 entries, "Pas encore" schedules one retry; resumable like the lyrics session.

### D6. Exercise details

- **Écouter**: phrase with one lead-in measure, mix `focus`, speed 0.85; melody picture and
  lyrics highlight; "Réécouter"; passes after one full listen.
- **Ma première note**: plays the lead-in measure of the *other* parts, then offers three
  notes in ascending pitch: the right one and two others 2–5 semitones away, inside her
  range. Each button plays its note; "Valider" checks. Mistakes → stars as in lyrics.
- **Taper le rythme**: count-in, then the phrase (mix `focus`); one big button to tap on every
  syllable. Taps are matched to syllable onsets within ±0.35 s; the median offset of matched
  taps is subtracted (Bluetooth and screen latency) and taps are re-scored within ±0.18 s.
  Stars: ≥ 85 % hits → 3, ≥ 65 % → 2, else 1; extra taps count as misses.
- **Quelle est la bonne ?**: versions A and B of her line alone, one with a single note moved
  one or two scale steps (key signature aware). Never the first note, never a doubtful note,
  never a tied continuation. Wrong pick → hear both again; stars from mistakes.
- **Chanter avec**: mix `focus`, plays twice; grade knew/almost/not yet.
- **De mémoire**: lead-in, then the phrase with `without-mine`; then "Écouter la réponse"
  plays `only-mine`; grade.

Exercises that need exact pitches (`firstnote`, `compare`) are not applicable to doubtful
phrases (D7) and count as passed rungs, like lyrics exercises that do not apply.

### D7. Doubtful notes

A phrase is doubtful for her part if any event of her part in its measures has `uncertain` or
`confidence < 0.6`, or a `confidence.issues` entry with severity warning/error names her part
and one of its measures. Doubtful phrases show a "notes à vérifier" tag. The hub shows a notice
when her part has no `notesChecked: true` and the song's `confidence.notes` is below 0.9 or
missing ("Les notes viennent d'une photo et n'ont pas été vérifiées : en cas de doute, la
partition fait foi.").

### D8. Melody picture

A small SVG per phrase: each sounding note is a rounded bar, x from time, y from pitch (her
part's range in the phrase, min 7 semitones tall), syllables under their notes, the current
note highlighted while playing. No staff, no clefs.

### D9. Test songs and real pages

Invented songs only in the repository (the singer's pages are published works and the repo is
public). They are written in a compact text notation (`scripts/notation.mjs`: `C4q`, `Eb4e.`,
`rq`, ties `~`, fermata `^`, lyrics with hyphens and `_` for melismas) and converted to
`music` + syllable beats, so notes and syllables always agree. Fixtures:

1. `la-lanterne-du-lac` (demo): SATB on S A / T B staves, two verses, repeat with voltas,
   coda with split S / A staves, "ouh / ah" for T B, rall.
2. `le-verger-sous-la-neige` (test only): mirrors the hard parts of her pages: ♩=100 intro on
   "ouh" with rit. and a fermata, then ♩=60, metre change 4/4 → 3/4 → 4/4, A and T B singing
   different words at the same time, sixteenth notes, a pickup, a unison "Tous" section
   (all four parts), then an "Alti" entry with sopranos resting, refrain repeat with
   "2ème fois : à la Coda", yellow highlight on the soprano line.

Her real transcriptions go in `private/` (git-ignored) and can be loaded with the import
button for manual testing.

### D10. Fixing notes in the player

Reading notes from a photo will make mistakes, mostly in pitch (a line too high or low, a missed
♯/♭). The practice player gets a "Corriger les notes" mode for the chosen phrase:

- The melody picture becomes selectable (a full-height touch zone per note); ◀ ▶ move between
  notes, ▲ ▼ move the selected note a semitone, and every change plays the note. Doubtful notes
  are outlined, and "Note à vérifier suivante" jumps to the next one, across phrases.
- Semitones rather than scale steps: one rule reaches every note, including a missed accidental,
  and each step is heard. Names are shown in French (Do, Ré, Mi♭…), spelled with the key's
  sharps or flats.
- `partNotes` keeps, for each played note, the events it came from (`refs`: measure and index),
  so a tied note is changed as one. Edits are pure functions on the song JSON
  (`js/games/part/core/edit.js`) and return a new song object, so cached models rebuild.
- A changed note gets `confidence: 1` and loses `uncertain`. "Cette phrase est juste" does the
  same for all her events in the phrase's measures and takes her voice out of warning issues on
  those measures (an issue left with no voice becomes `info`). When every phrase of her part has
  been confirmed, `parts[].notesChecked` becomes true. Which phrases were confirmed is kept in
  her progress, not in the song: no format change.
- The edited song is saved as her own copy (like an import, same id, so it replaces the demo or
  the imported file) and is part of her backup. "Annuler" restores the previous version, as many
  times as there were changes on this screen. "Exporter le chant corrigé" shares the JSON file
  (iPhone share sheet, or a download elsewhere) so the fix can be passed on.
- Any voice can be fixed, not only hers: a wrong alto note sounds wrong in the player too, and
  some passages are sung only by other voices. The voice being fixed is hers by default; on a
  passage she doesn't sing it is the first voice that sings there, and a voice selector appears
  when several do. That voice is put in front while playing. Confirmed phrases are kept per
  voice. A passage nobody sings (piano only) says so.
- Rhythm is not editable: changing a length must keep the measure full, which needs a harder
  screen. A wrong rhythm is reported to whoever imports the song.

## Risks / Trade-offs

- Synth sound is plain → acceptable for learning pitches; samples later behind the same API.
- Wrong notes from photo import would be taught → D7 marking, `notesChecked`, pitch exercises
  skip doubtful phrases; import improvements are a separate change.
- Mute switch on older iOS → audioSession where available; a hint in the exercise otherwise.
- Tap latency differs per phone and headphones → automatic offset compensation.
- Old iPhones and many scheduled nodes → clips are short; whole-song playback is per section.

## Migration Plan

Additive. Format 1.1 is backward compatible (1.0 files stay valid). Progress for the new game
lives under its own game id `part`; nothing in lyrics progress changes.

## Open Questions

- Which voice does she sing? Her highlights suggest soprano; the app asks anyway.
- Does she read music? If yes, staff notation could come later as an option.
- Headphones or speaker? Affects default mix and latency compensation.
