# Spec Delta

## Purpose

How the app looks and what its colors mean: one color per voice, a light and a dark version the
singer can choose, and answers and progress that stay readable in every combination.

## ADDED Requirements

### Requirement: One color per voice
Each voice SHALL have its own color, the same everywhere in the app. Screens that belong to a
song SHALL use the color of the voice chosen for that song. The voice's letter or name SHALL
always be shown as well, so that color is never the only clue.

#### Scenario: Song sung as alto
- **WHEN** the singer opens a song for which she chose "Alto"
- **THEN** the song's screens use the alto color

#### Scenario: Divided voices
- **WHEN** a song has the parts "Soprano 1" and "Soprano 2"
- **THEN** both use the soprano color, and their tiles read "S1" and "S2"

#### Scenario: Part that is none of the four voices
- **WHEN** the chosen part is a solo
- **THEN** the song's screens use the neutral color and everything stays readable

#### Scenario: Voice not chosen yet
- **WHEN** a song has no chosen voice
- **THEN** its card on the home screen shows the four voices together

### Requirement: Light and dark versions
The app SHALL have a light and a dark version, and SHALL follow the phone's appearance unless the
singer chose one in the settings, including when the phone changes while the app is open.

#### Scenario: Follows the phone
- **WHEN** the setting is "Automatique" and the phone switches to dark
- **THEN** the app switches to dark without being reopened

#### Scenario: Forced light
- **WHEN** the setting is "Clair" and the phone is in dark mode
- **THEN** every screen stays light

### Requirement: Appearance setting
The settings SHALL offer "Automatique", "Clair" and "Sombre", with "Automatique" as the default.
A choice SHALL apply at once, SHALL be kept for the next launches, and SHALL be part of the
backup.

#### Scenario: Next launch
- **WHEN** the singer chose "Sombre" and opens the app again on a phone in light mode
- **THEN** the app is dark from the first image, with no light flash

#### Scenario: Progress saved by an older version
- **WHEN** the stored progress has no appearance setting, or one the app does not know
- **THEN** the app uses "Automatique" and keeps the rest of the progress

### Requirement: Answers look the same in every voice
A right answer and a wrong answer SHALL each look the same in every voice color, and SHALL be
told apart by a mark as well as by color.

#### Scenario: Right answer in the tenor color
- **WHEN** a tenor touches the right word on a green screen
- **THEN** the word is solid dark green with a check mark, clearly apart from the background

#### Scenario: Wrong answer
- **WHEN** she touches a wrong word
- **THEN** it gets a red outline and a cross

### Requirement: Readable in every combination
Text SHALL have a contrast of at least 4.5:1 against its background for every voice, in light and
in dark.

#### Scenario: Eight combinations
- **WHEN** the colors of the four voices are checked in light and in dark
- **THEN** every pair of text and background colors reaches 4.5:1

### Requirement: Fonts work offline
The fonts SHALL come with the app, SHALL be available offline after the first load, and the app
SHALL NOT request them from another site.

#### Scenario: No network
- **WHEN** the app is opened in airplane mode after its first load
- **THEN** it shows the same fonts as online
