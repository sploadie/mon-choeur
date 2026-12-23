---
name: choir-sheet-import
description: Convert photos of printed choir sheet music (SATB arrangements, lyrics under staves, chord symbols, repeats, highlighter and handwriting) into a choir-song JSON file for the choir learning app. Use when given sheet-music images to import, when adding pages to an existing song file, or when fixing a song file the validator rejects.
---

# Choir sheet → choir-song JSON

**Skill version: 1.1** · Produces format `choir-song` 1.1.

You get **only photos** of printed choir sheets (often phone pictures of A4 pages in plastic
sleeves, slightly skewed, with the singer's highlighter and pencil marks). You produce one
`<id>.song.json` file that the learning games read. The games depend on it entirely, so
**accuracy beats completeness**.

Files in this folder (everything you need; nothing outside it):
- `reference/FORMAT.md`: field-by-field meaning and conventions. **Read it before starting.**
- `reference/song.schema.json`: JSON Schema of the format.
- `examples/lanterns-on-the-river.song.json`: complete valid example (invented song) showing
  shared staves, repeat + "to Coda", vocalises, highlights, uncertainty.
- `scripts/validate-song.mjs`: validator (`node scripts/validate-song.mjs file.song.json`).

## Golden rules

1. **Transcribe, don't remember.** Even if you recognise the song, write only what is visible on
   the photos. Missing pages/words → leave out, set `source.complete: false`, add an issue.
   Never "complete" lyrics or notes from memory.
2. **Lyrics and structure are the priority.** Get every syllable, measure number, phrase and
   repeat right. Notes (`music`) are optional: include a part's notes only if you can read
   them reliably; otherwise omit that part and lower `confidence.notes`.
3. **Say what you are unsure of.** `uncertain: "<reason>"` on the object +
   `confidence.issues[]` entry with page/measure/parts. Never silently guess.
4. **Keep ids stable** when editing an existing file (progress is saved against phrase/line ids).

## Procedure

### 1. Survey all pages first
- Order the photos by printed page number / measure numbers. One `source.pages[]` entry each.
- Note the title (usually page 1 top), composer/arranger/lyricist, publisher or label logo text.
- For each system (line of music), note: first measure number (printed small above the first
  staff), staff labels at the left ("S", "A", "T B", "S A", "Pno"), clefs, key signature
  (count sharps/flats), time signature (first page or where it changes).
- Labels can change between systems: a page may go from three staves (S / A / T B) to two
  (S A / T B), and a piano cue staff ("Pno") may appear on some systems only. Record each
  system's staves in `layout.systems`.

### 2. Measures
- Count barlines in each system to number every measure (printed numbers are only at system
  starts; check that your count reaches the next system's printed number).
- For each measure: chord symbols above (exactly as printed), barlines (‖: and :‖ repeats,
  double bars, final bar), volta brackets ("1.", "2."), boxed labels ("REFRAINS",
  "COUPLET 1"), navigation text and signs (𝄋 segno, ⊕ coda, "To Coda", D.C., D.S., Fine).

French terms commonly found on these sheets:
| Printed | Meaning | Where it goes |
|---|---|---|
| Couplet | verse | `sections[].type: "verse"` |
| Refrain(s) | chorus | `"refrain"` |
| Pont | bridge | `"bridge"` |
| Intro / Final / Fin | intro / ending / fine | `"intro"` / `"outro"` / `navigation: fine` |
| 1ère fois / 2ème fois | 1st / 2nd time | `navigation[].passes` / `ending.numbers` |
| à la Coda / au Coda | to the Coda | `navigation[].type: "to-coda"` |
| D.C. / Da Capo | back to the start | `"da-capo"` |
| bis | sing this bit twice | repeat → roadmap steps; keep "bis" in `measures[].text` |
| Solo / Tutti | one voice / everyone | `measures[].text` + `directions` (`expression`) |

### 3. Lyrics (most important step)
- Work **staff by staff, system by system**. Each lyric line printed under a staff is a track
  for the parts of that staff (`["S"]`, `["A"]`, `["S","A"]`, `["T","B"]`…). Several stacked
  lines with "1.", "2." are separate verses → separate tracks (`verse: 2`, id suffix `-v2`).
- Read syllables left to right. Hyphens ("be - lieve") → `begin`/`middle`/`end`. Underscore
  extender lines ("are____") → `extend: true`. Put each syllable in the measure where its note
  starts; add `beat` if you can see the position.
- **Highlighter**: printed text under yellow/pink/green marker is still readable. Zoom in and
  transcribe it; record the highlight separately in `annotations`.
- Vowel-only lines ("ouh", "ah", "mmm") → `vocalise: true`.
- Write each line's `text` as readable words: syllables joined, hyphens removed, accents and
  apostrophes kept, capital at a sentence start. Its letters must equal the syllables' letters.
- Watch for: the same words sung at different times by different staves (each staff gets its
  own track); lyrics printed only once between two staves (they belong to both: check which
  staff's notes they align with; if both, use one track with both staves' parts).

### 4. Sections and phrases
- `sections`: from printed labels; otherwise infer and add an `info` issue.
- `phrases`: split each section into learning units of ~2–4 measures, usually where a lyric
  line ends (rest, comma, end of sentence, breath mark). Contiguous, ordered, `ph1`, `ph2`…
  Short `label` = first words + "…".
- Every lyric line references the phrase containing its first syllable. A track has at most
  one line per phrase: if a staff sings two short sentences in one phrase, they form one line.

### 5. Roadmap
Unroll repeats into `roadmap.steps` in sung order with `pass` and `verse`. Example: ‖: at 26,
"2ème fois : à la CODA" at the end of 37, :‖ at 45 → pass 1: 26–45; pass 2: 26–37; then the
coda (where ⊕ is printed). If the coda or the rest of the song is on pages you don't have,
stop there and set `complete: false` with a `notes` explanation.

### 6. Directions
Dynamics (p, mf, f…) and hairpins under each staff, tempo/expression text, printed breath
marks → `directions` with the parts of that staff.

### 7. Notes (optional, per part)
Only if the photo is sharp enough to read note heads against staff lines reliably.
- Apply the key signature (4 sharps: F, C, G, D are sharp unless a natural sign is printed) and
  accidentals that last to the end of the bar.
- Shared staff: upper stems/notes → upper part (S or T), lower → lower part (A or B); a single
  note head with stems both ways = both parts on the same pitch.
- Bass clef: lines from bottom G2 B2 D3 F3 A3; spaces A2 C3 E3 G3. Treble: lines E4 G4 B4 D5
  F5; spaces F4 A4 C5 E5.
- Check each measure adds up to the time signature (the validator warns if not).
- Skip the piano part unless it's needed (piano cue staves can be listed in `parts` and
  `layout` without `music`).

### 8. Annotations and hints
- Every highlighter stroke group, pencil/pen word, circle or arrow: `annotations[]` with type,
  colour, page, measures, parts and `target`. Transcribe legible handwriting in `text`.
- If highlights consistently follow one part, set `hints.highlightedParts` and
  `hints.suggestedPart` (the app will ask the singer to confirm).

### 9. Confidence
Fill `confidence.overall/lyrics/structure/notes` honestly (`notes: null` if no `music`) and
list every doubt in `confidence.issues`.

### 10. Validate, fix, deliver
```bash
node scripts/validate-song.mjs <id>.song.json
```
- Fix **all errors** and re-run until it prints `OK`. Review warnings: fix real mistakes;
  leave expected ones (e.g. a measure you deliberately left incomplete) and mention them.
- No JavaScript runtime available? Walk the checklist below by hand instead.
- Deliver the file plus a short summary for the user: title, pages/measures covered, parts,
  whether notes were included, suggested part, and the issues list in plain language.

## Several songs at once
Transcribe and validate each song as its own `<id>.song.json`, then put them together in one
`<name>.songs.json` so the singer imports a single file (see "Several songs in one file" in
`reference/FORMAT.md`). The validator checks every song of such a file.

## Adding pages to an existing song
Load the existing file; append pages to `source.pages` (next `index`), add measures, systems,
phrases (continue numbering `ph<n+1>`), lines (continue `<track>-<n+1>`), extend the roadmap,
update `complete`/`missing`/confidence. Do not renumber or rename existing ids. Re-validate.

## Manual checklist (when you cannot run the validator)
- [ ] `format`, `formatVersion: "1.1"`, kebab-case `id` matching the file name.
- [ ] Every id unique; every `parts`, `phrase`, `section`, `system` reference exists.
- [ ] Every measure referenced anywhere is listed in `measures`; ranges have first ≤ last.
- [ ] Each line's `text` letters = its syllables' letters (ignore case, spaces, punctuation).
- [ ] `begin`/`middle` syllables are followed by `middle`/`end`.
- [ ] Each voice part appears in at least one lyric track.
- [ ] Notes have a `pitch` like `F#4`; rests have none; measures add up to the time signature.
- [ ] `source.complete`/`roadmap.complete` are false if anything is missing, with an explanation.
