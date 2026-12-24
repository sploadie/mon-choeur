# Spec Delta

## Purpose

"Ma partition": teaches the singer the notes of her own part, phrase by phrase, by listening,
choosing and tapping, without a microphone.

## ADDED Requirements

### Requirement: Phrases of her part are the learning items
The game SHALL derive its items from the song file only: the phrases her part sings, in
first-sung order, each learnt once even when several verses sing it, including vocalise
phrases, and only phrases where her part has at least one note.

#### Scenario: Two verses on the same notes
- **WHEN** verse 1 and verse 2 sing phrase ph1 on the same measures
- **THEN** ph1 is one item, shown with the verse-1 words

#### Scenario: Vocalise phrase
- **WHEN** the tenor part sings "Ouh" over phrase ph1
- **THEN** ph1 is an item for a tenor

### Requirement: Exercise ladder per phrase
Each phrase SHALL climb six exercises in order: Écouter, Ma première note, Taper le rythme,
Quelle est la bonne ?, Chanter avec, De mémoire. An exercise that does not apply to a phrase
counts as passed.

#### Scenario: Next exercise
- **WHEN** she has passed Écouter and Ma première note on a phrase
- **THEN** that phrase's next exercise is Taper le rythme

### Requirement: Listening exercises
Écouter SHALL play the phrase after a one-measure lead-in, her voice in front, slightly
slower, with the melody picture and the current syllable highlighted, and SHALL let her replay
it. Chanter avec SHALL play it twice with her voice; De mémoire SHALL play it without her voice,
then let her hear her part; both SHALL end with "Je savais / Presque / Pas encore".

#### Scenario: De mémoire
- **WHEN** she starts De mémoire on a phrase
- **THEN** the lead-in and the other voices play, her part is silent, and a button plays her
  part afterwards

### Requirement: First note
Ma première note SHALL play the lead-in of the other voices, then offer three notes in
ascending pitch, one of them her first note of the phrase, the others 2 to 5 semitones away.
Each choice SHALL sound when tapped and she SHALL confirm with "Valider".

#### Scenario: Wrong first note
- **WHEN** she confirms a note that is not hers
- **THEN** it is marked wrong, she can try again, and her stars drop

### Requirement: Rhythm tapping
Taper le rythme SHALL play a count-in and the phrase, and score taps on one large button
against the syllable start times, after compensating a constant delay between sound and tap.
Stars SHALL be 3 for at least 85 % of syllables hit, 2 for at least 65 %, 1 otherwise.

#### Scenario: Bluetooth delay
- **WHEN** every tap is 0.2 s late because of wireless headphones
- **THEN** the taps still score as on time

### Requirement: Which version is right
Quelle est la bonne ? SHALL play two versions of her phrase, one with a single note moved by one
or two steps of the scale, never the first note, a tied continuation or a doubtful note, and ask
which one is right.

#### Scenario: Altered version
- **WHEN** the phrase is E F G A G
- **THEN** one version is identical and the other changes exactly one of the notes after the
  first, staying in the key

### Requirement: Doubtful notes are flagged
A phrase SHALL be doubtful for her part when one of her notes in it is marked uncertain or below
0.6 confidence, or a warning names her part in its measures. Doubtful phrases SHALL show a tag
and SHALL skip Ma première note and Quelle est la bonne ?. When her part is not marked as
checked and the song's note confidence is below 0.9 or unknown, the game's hub SHALL say the
notes come from a photo and the printed sheet is the reference.

#### Scenario: Uncertain note
- **WHEN** one of her notes in phrase ph4 has `uncertain: "under highlighter"`
- **THEN** ph4 shows "notes à vérifier" and its ladder goes Écouter, Taper le rythme,
  Chanter avec, De mémoire

### Requirement: Session, scoring and readiness like the lyrics game
The game SHALL use the lyrics game's rules for stars (0 mistakes = 3), spaced review, the
daily resumable session (due reviews first, then passes over one section, at most 10 exercises,
see `add-couplet-run`) and
SHALL declare her part ready when every phrase was "Je savais" in De mémoire on two different
days. Progress SHALL be stored per song, part and phrase, separately from the lyrics game.

#### Scenario: Practice tomorrow
- **WHEN** she passed De mémoire on ph2 today
- **THEN** ph2 comes back for review tomorrow in her session

### Requirement: Practice player
The game SHALL offer a player screen where she picks a section or phrase and can play, pause,
loop, change speed and set each voice's volume, with shortcuts "only my voice" and "without my
voice", and the lyrics highlighted as they are sung.

#### Scenario: Loop a hard phrase
- **WHEN** she turns on loop on phrase ph6 at 70 % speed
- **THEN** ph6 repeats at that speed until she stops it

### Requirement: Fixing notes
The practice player SHALL offer a "Corriger les notes" mode for the chosen phrase where she can
select any note of her part, move it up or down a semitone at a time while hearing it, undo her
changes, jump to the next doubtful note, mark the phrase as right, and export the corrected song
file. Changes SHALL be saved on the device, included in her backup, and used by every exercise.

#### Scenario: Fix a wrong note
- **WHEN** she selects the third note of ph6 and presses ▲ twice
- **THEN** the note is two semitones higher, plays each time, is no longer doubtful, and the
  exercises use the new note

#### Scenario: Tied note changes as one
- **WHEN** she raises a note tied across a barline
- **THEN** both tied parts move together and still sound as one note

#### Scenario: Confirm a phrase
- **WHEN** she presses "Cette phrase est juste" on a phrase with doubtful notes
- **THEN** the phrase is no longer marked "notes à vérifier", and once every phrase of her part
  is confirmed the unchecked-notes notice disappears

#### Scenario: Fix a passage she doesn't sing
- **WHEN** she chooses a passage where only the altos sing and opens "Corriger les notes"
- **THEN** the alto notes are shown, in front when playing, and can be fixed and confirmed like
  hers

#### Scenario: Choose which voice to fix
- **WHEN** several voices sing the chosen passage
- **THEN** a voice selector lets her fix any of them, her own voice selected first

#### Scenario: Undo
- **WHEN** she presses "Annuler" after two changes
- **THEN** the last change is reverted, and a second press reverts the first

### Requirement: Melody picture instead of notation
Exercises and the player SHALL show her phrase as a simple picture of notes going up and down
over time, with syllables under their notes and the current note highlighted, without requiring
her to read music.

#### Scenario: Highlight while playing
- **WHEN** the phrase plays
- **THEN** the note being sung and its syllable are highlighted in the picture
