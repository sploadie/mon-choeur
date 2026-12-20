# Spec Delta

## Purpose

Decides which songs the singer can practise and how song files get into the app, whether
shipped with the site or imported on the phone.

## ADDED Requirements

### Requirement: Bundled songs
The app SHALL list every song named in `songs/index.json`, loading each song file from the
site, and SHALL show title, voice-part choice status and overall mastery for each.

#### Scenario: New song deployed
- **WHEN** a new song file and index entry are deployed and the app is opened
- **THEN** the song appears in "My songs" without losing progress on other songs

### Requirement: Imported songs
The app SHALL let the singer import a `.song.json` file from the phone (Files, AirDrop) and
SHALL keep it on the device. An imported song with the same id as an existing one SHALL
replace it after confirmation, keeping progress for phrase ids that still exist.

#### Scenario: Import a corrected song
- **WHEN** the singer imports a file whose id matches a song she has practised
- **THEN** the app asks to confirm, replaces the song, and keeps progress on unchanged phrases

### Requirement: Format check on load
The app SHALL refuse song files that are not `choir-song` or whose major version it does not
support, with a plain-language message, and SHALL ignore unknown fields.

#### Scenario: Wrong file imported
- **WHEN** the singer imports a photo or an unrelated JSON file
- **THEN** the app says "This file is not a song for this app" and nothing changes

### Requirement: Example song hidden by default
The invented example song SHALL only be listed when no other song is available or when a
developer flag is set.

#### Scenario: First deploy without real songs
- **WHEN** `songs/index.json` lists no songs
- **THEN** the example song is shown so the app can be tried
