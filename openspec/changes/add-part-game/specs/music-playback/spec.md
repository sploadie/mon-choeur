# Spec Delta

## Purpose

Turns a choir-song file into a timed performance for each part and plays it on the phone, so
games can let the singer hear her part in context.

## ADDED Requirements

### Requirement: Performance order from the roadmap
The timeline SHALL play measures in the order given by the roadmap steps, repeating measures
as the steps say, and SHALL skip a volta measure whose ending numbers do not include the
current pass. Without a roadmap it SHALL play the measures once in printed order.

#### Scenario: Repeat with first and second endings
- **WHEN** the roadmap plays measures 1–15 (pass 1), then 1–14 and 16–20 (pass 2)
- **THEN** measure 15 sounds once, measure 16 once, and measures 1–14 twice

### Requirement: Note timing
The timeline SHALL compute each note's start and end from its duration (dots and tuplets
included), the time signature in force, and the tempo in force (tempo marks, beat units,
changes in later measures). Tied notes of the same pitch SHALL sound as one note. Grace notes
SHALL take no time. A pickup measure SHALL last as long as its longest part.

#### Scenario: Tempo change mid-song
- **WHEN** the song starts at ♩=100 and measure 20 is marked ♩=60
- **THEN** a quarter note lasts 0.6 s before measure 20 and 1 s from measure 20

#### Scenario: Metre change
- **WHEN** measure 23 is in 3/4 between measures in 4/4
- **THEN** measure 24 starts 3 quarter notes after measure 23

#### Scenario: Tied note
- **WHEN** a half note E4 is tied to a quarter note E4 in the next measure
- **THEN** one E4 sounds for 3 quarter notes

### Requirement: Expressive timing
"rit." or "rall." SHALL slow the music gradually to about 75 % of the tempo by the end of the
marked span, and a fermata on any part SHALL hold that moment about twice as long for every
part.

#### Scenario: Fermata
- **WHEN** the soprano has a fermata on a half note at the end of measure 18
- **THEN** all parts reach measure 19 about one half note's time later than without it

### Requirement: Syllables attached to notes
Each lyric syllable of a part SHALL be attached to the note it is sung on, using its beat when
present and the order of notes otherwise; notes that continue a held syllable SHALL carry no
syllable.

#### Scenario: Melisma
- **WHEN** "loin" is held over three notes (extender line)
- **THEN** the first note carries "loin" and the next two carry none

### Requirement: Playback mix and control
The player SHALL play any span of the performance with every voice, with the singer's part
louder and more distinct than the others by default, and SHALL offer mixes "only my voice" and
"without my voice", a volume per voice, a slower speed (down to 60 %), looping and a one-measure
count-in. It SHALL report the current time so screens can highlight the syllable being sung.

#### Scenario: Without my voice
- **WHEN** the singer chooses "without my voice" for a phrase
- **THEN** the other parts play and her part is silent

#### Scenario: Slow practice
- **WHEN** she sets the speed to 70 %
- **THEN** the phrase lasts 1/0.7 times as long and keeps the same pitches

### Requirement: Works on the iPhone, offline
Playback SHALL use only the browser's built-in audio (no downloads, no network), start from a
tap, and where the browser allows it, play even when the phone's silent switch is on. If audio
cannot start, the screen SHALL say so in plain French.

#### Scenario: Offline
- **WHEN** the phone is in airplane mode and the app was installed
- **THEN** the player still plays every song that has notes
