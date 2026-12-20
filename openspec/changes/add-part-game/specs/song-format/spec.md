# Spec Delta

## ADDED Requirements

### Requirement: Checked notes per part
Format 1.1 SHALL allow `parts[].notesChecked: true` to record that a person compared that
part's notes with the printed sheet. It is optional; 1.0 files remain valid and mean "not
checked".

#### Scenario: Soprano checked
- **WHEN** a choir member has checked the soprano notes of a transcribed song
- **THEN** the file sets `notesChecked: true` on part `S` and the validator accepts it
