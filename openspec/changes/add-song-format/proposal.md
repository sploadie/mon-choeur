# Proposal

## Why

Every learning game (lyrics, part mastery, harmony) needs the same song data, and the only
source we have is phone photos of printed choir sheets. We need one fixed, rich JSON format
that AI agents can produce from those photos, so games are written once and songs are added
as data, without per-song code.

## What Changes

- Define the **choir-song JSON format v1**: metadata, source pages, parts and staff layout,
  measures (key, time, chords, barlines, repeats, codas), sections and learning phrases,
  performance roadmap, per-part note events, lyric tracks split into lines and syllables,
  dynamics, the singer's own markings (highlights, handwriting) and confidence/issue reporting.
- Ship a machine-readable **JSON Schema** and a dependency-free **validator CLI** that checks
  the schema plus semantic rules (measure references, syllables vs. line text, durations).
- Ship an **import skill** (`choir-sheet-import`) that tells any agent how to read sheet photos
  like the ones in Mum's folder and produce a valid song file, including how to handle shared
  staves (SA / TB), repeats, unreadable areas and partial songs.
- Ship an invented **example song** that exercises every feature (no copyrighted lyrics).

## Capabilities

### New Capabilities
- `song-format`: the choir-song JSON contract that games consume and import agents produce,
  and its validation rules.
- `sheet-import`: the agent-facing procedure that turns sheet-music photos into a valid
  song file.

### Modified Capabilities
- None (greenfield).

## Impact

- New files under `.claude/skills/choir-sheet-import/` (SKILL.md, reference docs, schema,
  validator, example). The folder is self-contained so it can be zipped and given to agents
  outside this repo (e.g. claude.ai, another assistant).
- Requires Node.js ≥ 18 only to run the validator; the app itself does not depend on it.
- All future games depend on this format; breaking changes must bump `formatVersion`.
