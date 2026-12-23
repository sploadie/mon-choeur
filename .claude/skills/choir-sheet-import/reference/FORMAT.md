# choir-song format 1.1: reference

One JSON file per song, named `<id>.song.json`. Structural rules are in `song.schema.json`;
this document explains meaning and conventions. A complete, valid example is
`../examples/lanterns-on-the-river.song.json`.

## Several songs in one file

To hand over many songs at once, wrap complete song files in a bundle, named `<name>.songs.json`:

```json
{ "format": "choir-songs", "formatVersion": "1.0", "songs": [ { "format": "choir-song", … }, … ] }
```

- Each entry is a whole song exactly as described below, with its own `id` and `formatVersion`.
- Ids must differ. The app keeps the first song of a repeated id.
- A song the app cannot read is skipped and reported; the others are imported.
- A plain JSON array of songs is accepted too.

## Principles

1. **Transcribe what is printed.** Never fill gaps from memory of a famous song. Unknown →
   `null`/omitted + an entry in `confidence.issues`.
2. **Lyrics and structure first, notes second.** `music` is optional per part. A file with
   perfect lyrics and no notes is far more useful than one with guessed notes.
3. **Measure numbers are the backbone.** Everything (syllables, phrases, chords, marks)
   points to printed measure numbers.
4. **Ids are stable.** Once a song file exists, keep its ids when you extend or fix it: games
   store the singer's progress by phrase id and line id.

## Top level

| Field | Req. | Meaning |
|---|---|---|
| `format` | ✔ | Always `"choir-song"`. |
| `formatVersion` | ✔ | `"1.1"` (`"1.0"` files stay valid). Consumers reject other majors and ignore unknown fields of newer minors. |
| `id` | ✔ | kebab-case slug of the title, e.g. `my-song-title`. Also the file name. |
| `meta` | ✔ | Title and credits. |
| `source` | ✔ | Which photos/pages were used, and whether the song is complete. |
| `parts` | ✔ | The voices and instruments. |
| `attributes` | | Key, time, tempo at the start. |
| `layout` | | Systems and staves as engraved (which parts share a staff). |
| `measures` | ✔ | One entry per transcribed measure, with chords, barlines, navigation. |
| `sections` | | Musical sections (verse, refrain…). |
| `phrases` | ✔ | Short learning units (2–4 measures) used by games. |
| `roadmap` | ✔ | Order in which measures are actually sung (repeats unrolled). |
| `lyrics` | ✔ | Lyric tracks → lines → syllables. |
| `music` | | Note/rest events per part. |
| `directions` | | Dynamics, hairpins, tempo/expression text, breath marks. |
| `annotations` | | The singer's own marks: highlighter, handwriting, circles. |
| `hints` | | Inferences, e.g. which part the singer probably sings. |
| `confidence` | ✔ | 0–1 scores and a list of issues. |

## meta

`title` (required), `subtitle`, `composer`, `lyricist`, `arranger`, `publisher` (label/logo
text on the page), `copyright`, `languages` (ISO codes of the sung lyrics, e.g. `["en"]`,
`["la","fr"]`), `notes`. Use `null` for anything not printed on the provided pages.

## source

- `pages[]`: one per photo/page, `index` 1, 2, 3… in song order; `file` (photo file name if
  known), `printedPageNumber` (as printed, string), `firstMeasure`/`lastMeasure`,
  `quality` (`good`/`fair`/`poor`), `notes`.
- `complete`: `true` only if the pages cover the song from first to last measure.
- `missing`: plain-language description of what is missing (required in practice when
  `complete` is false).
- `transcription`: `agent`, `date` (YYYY-MM-DD), `skill`, `skillVersion`.

## parts

`{ "id": "A", "name": "Alto", "kind": "voice", "printedLabel": "A", "range": {"low":"G3","high":"D5"} }`

- `notesChecked` (1.1, optional): `true` only when a person compared this part's notes with the
  printed sheet. Never set it yourself when transcribing; leave it out.
- Standard ids: `S`, `A`, `T`, `B`; divisi `S1`, `S2`, `A1`…; instruments `Pno`, `Gtr`…;
  solo voice `Solo`. Ids: letters and digits, starting with a letter.
- List **every** part that appears on the pages, even if only in some systems (e.g. a piano
  cue staff on the last system).

## attributes

- `key`: `fifths` = number of sharps (positive) or flats (negative) in the key signature;
  `mode` and `tonic` only if clear (chord symbols and the final chord help; otherwise `null`).
  4 sharps ⇒ `fifths: 4` (E major or C♯ minor).
- `time`: `{ "beats": 4, "beatType": 4 }`; `symbol: "common"` for 𝄴, `"cut"` for 𝄵.
- `tempo`: `bpm`, `beatUnit`, `text` ("Andante", "Swing", "♩ = 72").

Changes later in the song go in the measure where they happen (`measures[].key/time/tempo`).

## layout

`systems[]`: one per line of music on the page, in reading order.
`{ "id": "sys3", "page": 1, "firstMeasure": 34, "lastMeasure": 37, "staves": [...] }`
Each staff: `label` as printed ("S", "S A", "T B", "Pno"), `clef`, and `parts` it carries.
Use `treble-8vb` for a treble clef with a small 8 below (tenor).

## measures

One entry per measure, ascending, numbered as printed. Measure numbers are usually printed
only at the start of each system: count the barlines to number the others.

```json
{ "number": 37, "system": "sys3",
  "chords": [{ "beat": 1, "symbol": "B" }],
  "barline": { "start": null, "end": "regular" },
  "ending": { "numbers": [1], "text": "1." },
  "rehearsal": "B",
  "text": ["REFRAINS"],
  "navigation": [{ "type": "to-coda", "text": "2ème fois : à la CODA", "passes": [2], "position": "end" }] }
```

- `pickup: true` for an anacrusis (incomplete first measure, usually number 0).
- `chords[].symbol` exactly as printed (`C#m`, `G#m7`, `Aadd2`, `E/B`, `Bsus4`); `beat` from 1.
  A chord written as two stacked letters (e.g. E over B) is a slash chord: `"E/B"`.
- `barline.start`: `repeat-start` for `‖:`. `barline.end`: `repeat-end` for `:‖`, `final`
  for the thick end bar, `double` for ‖.
- `ending`: volta bracket ("1.", "2.") over this measure; repeat it on every measure under the
  bracket.
- `navigation[].type`: `segno` (𝄋), `coda` (the coda sign ⊕ where the coda starts), `to-coda`
  ("To Coda", "à la Coda"), `da-capo` (D.C.), `dal-segno` (D.S.), `fine`, `other`.
  `passes`: which time through it applies ("2ème fois" ⇒ `[2]`). Keep original `text`.
- `text`: boxed or bold labels printed above the staff ("REFRAINS", "COUPLET 2", "Solo").

## sections

`{ "id": "refrain", "label": "Refrains", "type": "refrain", "firstMeasure": 26, "lastMeasure": 45 }`
`type`: `intro`, `verse` (couplet), `pre-chorus`, `refrain` (chorus), `bridge` (pont),
`interlude`, `coda`, `outro`, `other`. Use printed labels when present; otherwise infer from
structure and say so in `confidence.issues` (severity `info`).

## phrases (learning units)

`{ "id": "ph3", "section": "refrain", "label": "Once more…", "firstMeasure": 34, "lastMeasure": 37 }`

- Contiguous, non-overlapping, covering every measure that has lyrics, in order.
- Usually 2–4 measures = one sung line, ending at a rest or the end of a lyric sentence.
- Short `label`: first 2–4 words of the main line followed by "…".
- Ids `ph1`, `ph2`… in order. Instrumental-only stretches can be left out.

## roadmap

The order in which the measures are actually performed, with repeats, voltas, D.C./D.S. and
coda jumps unrolled:

```json
{ "complete": false,
  "notes": "Refrain twice, 2nd time to the Coda (on page 3, not provided).",
  "steps": [
    { "firstMeasure": 26, "lastMeasure": 45, "pass": 1, "verse": 1 },
    { "firstMeasure": 26, "lastMeasure": 37, "pass": 2, "verse": 2 } ] }
```

- `pass`: how many times this stretch has been reached (for repeats/voltas).
- `verse`: which lyric verse (`lyrics.tracks[].verse`) is sung during this step.
- Only use measures present in `measures`. If the order depends on pages you do not have, stop
  where knowledge stops and set `complete: false`.

## lyrics

```json
{ "tracks": [
  { "id": "A", "parts": ["A"], "verse": 1, "language": "en",
    "lines": [
      { "id": "A-1", "phrase": "ph1", "text": "Over the hills together",
        "syllables": [
          { "text": "O",    "measure": 28, "beat": 1, "syllabic": "begin" },
          { "text": "ver",  "measure": 28, "beat": 2, "syllabic": "end" },
          { "text": "the",  "measure": 28, "beat": 2.5 },
          { "text": "hills", "measure": 28, "beat": 3, "extend": true },
          { "text": "to",   "measure": 29, "beat": 1, "syllabic": "begin" },
          { "text": "ge",   "measure": 29, "beat": 2, "syllabic": "middle" },
          { "text": "ther", "measure": 29, "beat": 3, "syllabic": "end" } ] } ] } ] }
```

- **Track** = one printed lyric line under one staff, for one verse. `parts`: the parts that
  sing it (a lyric under a shared "S A" staff ⇒ `["S","A"]`). If S and A have their own staves
  with their own lyric lines, make two tracks even if the words are the same.
  Stacked verses ("1. …" / "2. …") ⇒ one track per verse, `verse: 1`, `verse: 2`.
  Track ids: the part ids joined (`S`, `A`, `SA`, `TB`), plus `-v2` for verse 2.
- **Line** = what that track sings in one phrase. `phrase` = the phrase id; `id` unique across
  the whole file (`<trackId>-<n>`). A track has at most one line per phrase.
- `text`: the readable words with hyphens removed, original spelling and accents, sentence
  case, light punctuation if printed or obvious. Letters must equal the syllables' letters
  (the validator checks this).
- `syllables[]`: exactly as printed, one per note that starts a syllable.
  - `syllabic`: `begin`/`middle`/`end` for parts of a hyphenated word ("be - lieve" ⇒ `be`
    begin, `lieve` end); omit for one-syllable words (`single`).
  - `extend: true` when followed by an extender line ("are____"): the syllable is held over
    several notes (melisma).
  - `measure` required; `beat` (1-based, decimals allowed: 2.5 = "and" of 2) when readable.
  - Elisions printed with ‿ ("go‿on"): one syllable with the text `"go on"`.
- `vocalise: true` for lines that are only vowel sounds ("ouh", "ah", "mm", "la la"). Games may
  skip or simplify these.
- Every voice part should be covered by at least one track (validator warns otherwise).
- "Lyrics of part X" = all lines of all tracks whose `parts` include X, ordered by measure.

## music (optional)

Per part id, per measure, the events in order:
```json
"music": { "A": [ { "measure": 26, "events": [
  { "type": "rest", "duration": "quarter" },
  { "type": "rest", "duration": "eighth" },
  { "type": "note", "pitch": "E4", "duration": "eighth", "slur": "start" },
  { "type": "note", "pitch": "E4", "duration": "half", "slur": "stop" } ] } ] }
```
- `pitch`: written pitch in scientific notation, `C4` = middle C, accidental as it **sounds**
  (apply key signature and earlier accidentals in the bar): in 4 sharps, a plain F is `F#4`.
  `n` only if a natural sign matters for clarity. Tenor in `treble-8vb` or bass clef: write
  the sounding pitch (an octave below the treble reading).
- `duration`: `whole`, `half`, `quarter`, `eighth`, `16th`, `32nd`; `dots` 0–2;
  `tuplet` `{ "actual": 3, "normal": 2 }` for triplets.
- `tie` (same pitch held), `slur` (phrase/melisma), `grace`, `fermata`, `articulations`.
- A whole-measure rest: `{ "type": "rest", "duration": "whole", "measureRest": true }`.
- Shared staff (S A, T B): the **upper** note/stem goes to the upper part (S, T), the lower to
  the lower part (A, B). When a single note serves both parts (unison), give it to both.
- Events should fill the measure exactly (validator warns otherwise; pickups excepted).
- `confidence` (0–1) and `uncertain` (reason) on any doubtful event.

## directions

`{ "type": "dynamic", "parts": ["A"], "measure": 26, "beat": 2, "value": "p" }`
`{ "type": "crescendo", "parts": ["A","T","B"], "measure": 26, "beat": 2.5, "endMeasure": 26, "endBeat": 4 }`
Types: `dynamic` (`value`: pp, p, mp, mf, f, ff, sfz, fp…), `crescendo`/`diminuendo` (hairpins
or "cresc."), `tempo-change` (rit., rall., a tempo), `expression` (dolce, legato…),
`breath` (printed ' or ,), `other`. Omit `parts` when it applies to everyone.

## annotations (the singer's own marks)

Not printed music: highlighter, pen/pencil, stickers.
```json
{ "type": "highlight", "color": "yellow", "page": 1, "firstMeasure": 26, "lastMeasure": 29,
  "parts": ["S"], "target": "lyrics", "description": "Yellow highlighter over the soprano lyrics." }
```
- `type`: `highlight`, `handwriting`, `circle`, `underline`, `arrow`, `symbol`, `other`.
- `text`: legible handwritten words; `null` if illegible (say so in `description`).
- `target`: what is marked: `lyrics`, `notes`, `staff`, `margin`, `title`, `other`.
- These marks matter: they show which part the singer follows and what the conductor said.

## hints

- `highlightedParts`: parts whose lyrics/notes the singer marked.
- `suggestedPart`: your best guess of the singer's part, or `null`. The app asks the singer to
  confirm; it never relies on this silently.
- `notes`: anything else useful for game designers.

## confidence

```json
{ "overall": 0.8, "lyrics": 0.95, "structure": 0.8, "notes": 0.5,
  "issues": [ { "severity": "warning", "page": 1, "measure": 40, "parts": ["S"],
                "message": "Note head under pink highlighter; pitch uncertain." } ] }
```
Scores: 1 = certain, 0.5 = coin flip, `null` = not attempted (e.g. `notes: null` when there is
no `music`). Severity: `info` (inference made), `warning` (may be wrong), `error` (known gap).

## Versioning

- 1.1: `parts[].notesChecked`.

- Additive, optional fields → bump minor (`1.1`). Consumers ignore unknown fields.
- Renamed/removed/meaning-changed fields → bump major (`2.0`) and provide a converter.
