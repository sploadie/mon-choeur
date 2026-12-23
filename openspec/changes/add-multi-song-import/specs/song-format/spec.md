# Spec Delta

## ADDED Requirements

### Requirement: Song bundle
Several songs SHALL be deliverable in one `*.songs.json` file: an object with
`format: "choir-songs"`, a `formatVersion`, and a `songs` array of complete songs with distinct
ids. The validator SHALL check every song of the bundle.

#### Scenario: Validate a bundle
- **WHEN** the validator runs on a bundle in which one song has an error
- **THEN** it reports each song by id and exits with an error
