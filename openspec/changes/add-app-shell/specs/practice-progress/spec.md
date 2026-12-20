# Spec Delta

## Purpose

Keeps the singer's choices and learning progress on her phone, safely, across app updates,
and lets it be backed up and restored.

## ADDED Requirements

### Requirement: Progress kept on the device
The app SHALL store, per song: the chosen voice part, and per phrase and game: mastery
level, last practice date, next review date and best result; plus the practice-day streak.
Nothing SHALL be sent to any server.

#### Scenario: Reopen next day
- **WHEN** the singer closes the app and reopens it the next day from the home screen
- **THEN** her part choice, mastery and streak are as she left them

### Requirement: Persistence requested
At startup the app SHALL request persistent storage from the browser where supported, and
SHALL work normally if the request is refused.

#### Scenario: Browser refuses persistence
- **WHEN** the persistence request is denied
- **THEN** the app keeps working and the settings screen recommends saving a backup

### Requirement: Backup and restore
The settings screen SHALL export all progress to a file and restore it from such a file,
after confirmation, replacing current progress.

#### Scenario: New phone
- **WHEN** the singer restores a backup file on a new phone
- **THEN** all songs show the same progress as on the old phone

### Requirement: Progress survives song and app updates
Stored progress SHALL be versioned and keyed by song id, part id and phrase id, so that app
updates and re-imported songs keep matching progress and drop only progress for phrases that
no longer exist.

#### Scenario: App update with new storage version
- **WHEN** an app update changes the progress data layout
- **THEN** existing progress is migrated, not reset
