# Spec Delta

## Purpose

Defines the choir-song JSON file: the single contract between agents that transcribe printed
choir sheets and the learning games that consume them.

## ADDED Requirements

### Requirement: Format identification
A song file SHALL be a UTF-8 JSON object with `format` equal to `"choir-song"`, a
`formatVersion` string of the form `MAJOR.MINOR`, and a kebab-case `id` unique within the
library. Consumers MUST reject files whose major version they do not support.

#### Scenario: Unsupported major version
- **WHEN** a consumer that supports version 1 loads a file with `formatVersion` `"2.0"`
- **THEN** it rejects the file with an error naming the unsupported version

#### Scenario: Newer minor version
- **WHEN** a version-1.0 consumer loads a file with `formatVersion` `"1.3"`
- **THEN** it loads the file and ignores fields it does not know

### Requirement: Parts and staff layout
A song file SHALL list its parts (voices and instruments) with stable ids, and SHALL describe
each engraved system with its page, measure range and staves, where one staff MAY carry
several parts (e.g. "S A" or "T B").

#### Scenario: Shared staff
- **WHEN** a system engraves soprano and alto on one staff
- **THEN** that staff lists parts `["S","A"]` and each part still has its own note events

### Requirement: Measures carry musical context
Each transcribed measure SHALL appear once in `measures`, numbered as printed, with optional
key/time/tempo changes, chord symbols, barlines (including repeat signs), volta endings,
rehearsal marks, free text and navigation marks (segno, coda, to-coda, D.C., D.S., fine)
with the passes they apply to.

#### Scenario: Conditional jump
- **WHEN** the sheet reads "2ème fois : à la CODA" at the end of measure 37
- **THEN** measure 37 has a navigation entry of type `to-coda` with `passes` `[2]` and the original text

### Requirement: Sections, phrases and roadmap
A song file SHALL group measures into sections (verse, refrain…) and into short learning
phrases, and SHALL give a performance roadmap: the ordered measure ranges as sung, with the
pass and verse number of each, and a flag saying whether the roadmap is complete.

#### Scenario: Partial song
- **WHEN** only one page of a multi-page song was photographed
- **THEN** `roadmap.complete` is `false` and `source.complete` is `false` with a note on what is missing

### Requirement: Lyrics as tracks, lines and syllables
Lyrics SHALL be stored as tracks, each sung by one or more parts for one verse, made of lines
tied to a phrase. Each line SHALL have readable `text` and the printed syllables in order,
each with its measure, syllabic role (single/begin/middle/end) and melisma extension. Lines
sung on vowels only SHALL be flagged `vocalise`.

#### Scenario: Lyrics of one part
- **WHEN** a game asks for the alto's lyrics
- **THEN** it gets every line of every track whose `parts` include `"A"`, ordered by first measure

#### Scenario: Hyphenated word
- **WHEN** the sheet prints "be - lieve"
- **THEN** the syllables are `be` (begin) and `lieve` (end) and the line text contains `believe`

### Requirement: Optional note events
A song file MAY contain, per part, measure-by-measure note and rest events with pitch
(scientific notation), duration, dots, ties and dynamics. Consumers MUST work when notes are
absent for some or all parts.

#### Scenario: Lyrics-only transcription
- **WHEN** a file has lyrics but no `music` section
- **THEN** it is valid and the lyrics game can use it

### Requirement: Singer's markings are preserved
A song file SHALL record handwritten or highlighter marks found on the sheet (type, colour,
page, measures, targeted parts and lyrics, legible text) and MAY summarise which part they
suggest the singer sings.

#### Scenario: Highlighted part
- **WHEN** the soprano lyrics are highlighted in yellow on every system
- **THEN** annotations record the highlights and `hints.highlightedParts` is `["S"]`

### Requirement: Uncertainty is explicit
A song file SHALL carry a confidence summary (0–1 for overall, lyrics, notes) and a list of
issues, each pointing to where the problem is. Any object MAY carry `confidence` and
`uncertain` (a reason). Unreadable values SHALL be `null` or omitted, never guessed silently.

#### Scenario: Illegible note
- **WHEN** a note head in measure 40 is hidden by a highlighter stroke
- **THEN** the event carries `uncertain` with the reason and an issue points to measure 40 and the part

### Requirement: Validation tool
The project SHALL provide a validator that checks a song file against the schema and semantic
rules (unique ids, every referenced measure/part/phrase/track exists, syllables match line
text, measure durations match the time signature), reports errors and warnings with JSON
paths, and exits non-zero on errors.

#### Scenario: Broken reference
- **WHEN** a line references phrase `ph9` that does not exist
- **THEN** the validator reports an error at that line's path and exits with code 1

#### Scenario: Duration mismatch
- **WHEN** a 4/4 measure's events add up to 3 beats
- **THEN** the validator reports a warning, not an error
