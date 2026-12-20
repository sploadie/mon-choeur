# Tasks

## 1. Format definition

- [x] 1.1 Write `reference/FORMAT.md` (field-by-field reference with conventions) and verify every requirement in specs/song-format is covered by a section
- [x] 1.2 Write `reference/song.schema.json` using only the validator's supported keywords and verify it parses as JSON

## 2. Validator

- [x] 2.1 Write `scripts/validate-song.mjs` (schema subset interpreter + semantic rules + CLI) and verify it runs with no dependencies on Node 18+
- [x] 2.2 Add `scripts/validate-song.test.mjs` covering: valid example passes, unsupported major version, broken phrase reference, syllables/text mismatch, duration mismatch warning; verify with `node --test`

## 3. Example and skill

- [x] 3.1 Write `examples/lanterns-on-the-river.song.json` (invented song mirroring the reference page's structure) and verify it validates with zero errors
- [x] 3.2 Write `SKILL.md` (procedure, reading guide for this kind of sheet, checklist, delivery summary) and verify it only references files inside the skill folder

## Workflow follow-up

- Archive the change once the user has reviewed the format and the skill.
