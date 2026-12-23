# Spec Delta

## Purpose

The installable, offline web app frame: navigation from the song list to a song's learning
pathway and its games, the voice-part choice, and the accessibility baseline all games share.

## ADDED Requirements

### Requirement: Installable and offline
The app SHALL be installable from Safari's "Add to Home Screen", launch full screen with its
own name and icon, and SHALL work offline after the first successful load.

#### Scenario: No network
- **WHEN** the phone is in airplane mode and the singer opens the app from the home screen
- **THEN** her songs and games work as usual

### Requirement: Updates applied on next launch
When a new version is deployed, the app SHALL download it in the background and use it on the
next launch, without interrupting a game in progress and without losing progress.

#### Scenario: Deploy during practice
- **WHEN** a new version is deployed while the singer is in a game
- **THEN** the game continues and the next launch uses the new version

### Requirement: Song pathway screen
Opening a song SHALL show its learning pathway: the games that are
built (Lyrics, My part) with their mastery, and a single highlighted "Continue" action that
starts the most useful next activity. A game that is not built SHALL NOT be shown.

#### Scenario: Open a song in progress
- **WHEN** the singer opens a song she practised yesterday
- **THEN** she sees per-game mastery and one big "Continue" button

#### Scenario: Game not built
- **WHEN** a planned game (Harmony) is not built
- **THEN** the song screen does not mention it

### Requirement: Voice part choice
The first time a song is opened, the app SHALL ask which part she sings, listing only voice
parts that have lyrics, pre-selecting the song's suggested part. The choice SHALL be
changeable later from the song screen.

#### Scenario: Suggested part
- **WHEN** a song file suggests part "S" and she opens it for the first time
- **THEN** "Soprano" is pre-selected and she confirms with one tap

### Requirement: Senior-friendly baseline
Every screen SHALL use body text of at least 20 CSS px (scalable up to 150% in settings), tap
targets of at least 56 px, WCAG AA contrast, no time limits by default, no drag-only
interactions, and SHALL offer a clearly labelled way back on every screen.

#### Scenario: Larger text
- **WHEN** the singer sets text size to "Very large"
- **THEN** all screens scale text without horizontal scrolling on an iPhone SE-sized screen

### Requirement: Single source of UI strings
All user-visible text SHALL come from one strings file per language, French first.

#### Scenario: Wording change
- **WHEN** a label is reworded in the strings file
- **THEN** every screen using it shows the new wording
