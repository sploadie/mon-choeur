# Design

## Context

Input is a phone photo of an A4 choir arrangement in a plastic sleeve (see the reference
page: "REFRAINS", measures 26–45, staves S / A / T B that merge into S A / T B on some systems,
a piano cue on the last system, chord symbols, repeat sign, "2ème fois : à la CODA", yellow
and pink highlighter over the soprano line, an illegible pink scribble in the margin). Agents
reading such photos get lyrics and structure right far more often than exact pitches.

## Goals / Non-Goals

**Goals:**
- One format that serves the lyrics game now and note/harmony games later.
- Easy for an LLM to write by hand: flat where possible, ids short, few cross-references.
- Honest about uncertainty, so games can skip shaky data.

**Non-Goals:**
- Full engraving fidelity (MusicXML already does that; we only need what helps learning).
- Audio. Playback, if any, will be synthesised from `music` by a later change.

## Decisions

1. **Custom JSON over MusicXML/MEI.** MusicXML is verbose, hard for an LLM to emit
   consistently, and awkward to consume in a no-build web app. Our format borrows its proven
   concepts (syllabic begin/middle/end, lyric extend, ties, fifths-based keys, barline repeats,
   volta endings) with simpler JSON. An exporter to MusicXML can be added later if needed.

2. **Lyrics are independent of notes.** Lyrics live in `lyrics.tracks[].lines[].syllables[]`
   with their measure, not attached to note events. Reason: lyrics are reliable, notes are
   not; the lyrics game must not depend on notes. Alignment to notes is derivable by order
   (n-th non-tied, non-melisma note of the track's first part ↔ n-th syllable), the same rule
   MusicXML renderers use.

3. **Tracks, not parts, own lyrics.** One printed lyric line under a shared S A staff belongs
   to a track with `parts: ["S","A"]`; separate staves give separate tracks. "Lyrics of part X"
   is the union of tracks containing X, ordered by measure. This mirrors the page exactly, so
   transcription has no guessing.

4. **Line `text` plus syllables (redundant on purpose).** `text` is the readable sentence a
   game shows ("Wherever you are"); syllables are the printed truth. The validator checks they
   agree (letters only, case-insensitive), which catches transcription slips.

5. **Phrases are the learning unit.** Part-independent measure ranges, 2–4 bars, usually one
   lyric line. Lyrics-game "sections" and progress are keyed by phrase id, so they survive
   re-transcription as long as ids stay stable.

6. **Roadmap is explicit and may be incomplete.** Repeats, voltas and D.C./coda are kept in
   `measures` as printed, and agents also write the unrolled order in `roadmap.steps` with
   pass/verse numbers. Games read only the roadmap; `complete: false` tells them the order is a
   best effort.

7. **Validator = tiny schema interpreter + semantic checks, no dependencies.** It reads
   `song.schema.json` (subset: `$ref`, `type`, `enum`, `const`, `required`, `properties`,
   `additionalProperties`, `items`, `pattern`, `minimum`/`maximum`, `minItems`) so the schema
   stays the single structural source of truth, then runs semantic rules. Runs on Node ≥ 18 with
   `node validate-song.mjs file.song.json`.

8. **Skill folder location:** `.claude/skills/choir-sheet-import/` so Claude Code agents in this
   repo discover it automatically; self-contained so it can be zipped for other agents.

9. **Example song is invented.** The real sheets are copyrighted arrangements; the repo's
   example uses original lyrics and melody but reproduces the reference page's structure.
   Real song files are produced by agents from Mum's own sheets for private use.

## Risks / Trade-offs

- [Agents produce plausible but wrong notes] → notes optional, confidence per event, games
  that use notes must show "check with your sheet" and never punish on low-confidence data.
- [Format grows ad hoc as games need more] → `formatVersion` MAJOR.MINOR; additive fields bump
  MINOR, consumers ignore unknown fields.
- [Copyright of lyrics in a public repo] → see docs/hosting.md: keep song files out of public
  view or host privately; the repo itself only contains the invented example.
- [Validator subset diverges from full JSON Schema] → schema uses only the supported keywords;
  the validator fails loudly on an unsupported keyword.
