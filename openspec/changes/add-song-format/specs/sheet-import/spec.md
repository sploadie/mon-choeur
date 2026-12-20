# Spec Delta

## Purpose

Gives any AI agent a repeatable procedure for turning photos of printed choir sheet music
into a valid choir-song JSON file that the games can use.

## ADDED Requirements

### Requirement: Self-contained skill package
The import skill SHALL live in one folder containing its instructions, the format reference,
the JSON Schema, the validator and a worked example, with no references outside the folder,
so it can be zipped and given to an agent that has no access to the repository.

#### Scenario: Agent outside the repo
- **WHEN** the skill folder is uploaded alone to another agent
- **THEN** the agent has everything needed to produce and validate a song file

### Requirement: Image-only input
The skill SHALL assume the only input is one or more photos of printed pages (possibly
skewed, in plastic sleeves, with highlighter and handwriting) and SHALL tell the agent how to
read titles, staves, measure numbers, lyrics, chords, dynamics, repeats and navigation text.

#### Scenario: Highlighted sheet
- **WHEN** lyrics are covered by yellow and pink highlighter
- **THEN** the agent transcribes the lyrics underneath and records the highlights as annotations

### Requirement: Lyrics first, then notes
The skill SHALL make lyrics and structure the priority and SHALL let the agent omit note
events it cannot read reliably, recording that in the confidence summary.

#### Scenario: Low-resolution photo
- **WHEN** note heads cannot be read but lyrics can
- **THEN** the produced file has lyrics, structure and no `music` for the unreadable parts, and `confidence.notes` is low

### Requirement: Multi-page merge
The skill SHALL support photos of several pages of one song, numbering measures continuously
as printed, and SHALL support adding pages to an existing song file later.

#### Scenario: Second batch of photos
- **WHEN** the agent receives page 3 for a song that already has pages 1–2
- **THEN** it extends the existing file, keeps existing ids stable and updates `source` and `roadmap`

### Requirement: Validate before delivering
The skill SHALL require the agent to run the validator (or, without a runtime, walk the
checklist) and fix all errors before delivering, then report the warnings and issues in a
short summary to the user.

#### Scenario: Validator error
- **WHEN** the validator reports an error
- **THEN** the agent fixes the file and re-runs the validator before delivering

### Requirement: Faithful transcription
The skill SHALL forbid inventing content: lyrics, notes or structure not visible on the
photos SHALL be left out and listed as issues, not filled from memory of the song.

#### Scenario: Agent recognises the song
- **WHEN** the agent recognises a famous song but a page is missing
- **THEN** it does not fill the missing lyrics from memory and marks the source incomplete
