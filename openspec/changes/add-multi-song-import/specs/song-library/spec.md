# Spec Delta

## ADDED Requirements

### Requirement: Import several songs from one file
The app SHALL import every song of a file that holds several songs, in one action, and SHALL say
how many were added. Files of one song SHALL keep working with the same button.

#### Scenario: Whole programme in one file
- **WHEN** the singer imports a file holding ten new songs
- **THEN** all ten appear in "My songs" and the app says that 10 songs were added

#### Scenario: Some songs already exist
- **WHEN** the file holds songs she already has and new ones
- **THEN** the app asks once, naming the songs that would be replaced; if she keeps hers, only
  the new songs are added

#### Scenario: One song is unreadable
- **WHEN** one song of the file is incomplete or has an unsupported version
- **THEN** the other songs are imported and the app says that one song could not be read

### Requirement: Import is all or nothing when storage is full
The app SHALL tell the singer when the phone cannot store the imported songs, and SHALL then
leave her songs and progress as they were.

#### Scenario: No room left
- **WHEN** saving the imported songs fails
- **THEN** the app says that nothing was added, and the song list is unchanged
