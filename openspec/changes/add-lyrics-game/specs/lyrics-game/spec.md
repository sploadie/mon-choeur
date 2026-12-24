# Spec Delta

## Purpose

Helps the singer memorise the lyrics of her own part, in the order she sings them, through
short, forgiving exercises driven entirely by the song file.

## ADDED Requirements

### Requirement: Lyrics of the chosen part in sung order
The game SHALL build its content from the song file only: the lines of every lyric track that
includes the chosen part, ordered by the roadmap, taking each step's verse. Lines for one
phrase from several tracks of the part SHALL be merged in measure order.

#### Scenario: Refrain sung twice with two verses
- **WHEN** the roadmap has steps (26–45, verse 1) then (26–37, verse 2)
- **THEN** the sung sequence is the verse 1 lines of 26–45 followed by the verse 2 lines of 26–37

#### Scenario: Shared staff then own staff
- **WHEN** the alto sings on an "A" staff in phrase 1 and on an "S A" staff in phrase 3
- **THEN** both lines are part of the alto's lyrics

### Requirement: Graceful fallback without roadmap
If the roadmap is absent or empty, the game SHALL use phrase order once, and SHALL tell the
singer the order may be incomplete when `roadmap.complete` is false.

#### Scenario: Incomplete song
- **WHEN** the song file says the source is incomplete
- **THEN** the song screen shows "Only part of this song has been imported" and the game still works

### Requirement: Vocalises shown, not quizzed
Lines flagged `vocalise` SHALL appear in reading exercises as context (e.g. "(ouh…)") and
SHALL NOT be the target of any question.

#### Scenario: Vocalise phrase
- **WHEN** the alto only sings "ouh" in a phrase
- **THEN** that phrase is shown in context and marked as needing no memorisation

### Requirement: Lines are the learning items
The unit the singer learns SHALL be a lyric line: one phrase of her part sung with one verse's
words. A phrase sung with verse 1 words and again with verse 2 words SHALL be two items; a
phrase sung twice with the same words SHALL be one item.

#### Scenario: Two verses on the same music
- **WHEN** measures 1–8 are sung with verse 1 then with verse 2
- **THEN** each phrase of 1–8 gives two items, one per verse, grouped as "Couplet 1" and "Couplet 2"

### Requirement: Exercise ladder per line
Each line SHALL offer, in order of difficulty: Discover, Missing word, Build the line, First
letters, From memory. Passing an exercise SHALL unlock the next level for that line;
earlier levels remain replayable. Lines too short for an exercise SHALL skip it. Discover SHALL
show the line with at most the two lines before it, and never the lines after it.

#### Scenario: Level unlocked
- **WHEN** the singer completes Missing word for line 2 with at least two stars
- **THEN** Build the line becomes available for line 2

#### Scenario: Discover in a long couplet
- **WHEN** she discovers line 8 of a couplet of 12 lines
- **THEN** she sees lines 6, 7 and 8, and reaches the button without scrolling

### Requirement: Missing-word choices
A missing-word question SHALL hide one content word of the target line and offer exactly
three tappable answers: the correct word and two distractors taken from the same song,
different from the answer when compared ignoring case and punctuation, preferring words of
similar length.

#### Scenario: Distractor quality
- **WHEN** the hidden word is "door"
- **THEN** the two other choices are different words from the song, not "Door" or "door,"

#### Scenario: Elided word
- **WHEN** the hidden word is "l'eau"
- **THEN** "l'" stays visible before the blank and the choices are "eau" and two words without an apostrophe

### Requirement: Build the line by tapping
Build the line SHALL show the line's words shuffled as large buttons (at most 8 words per
round; longer lines are split into halves), the singer taps them in order, and a wrong tap
SHALL shake the button, blink it in the warning color and leave her answer unchanged. After two wrong taps in a row the right
button SHALL be highlighted with a short hint. The same applies to "Put the lines in order". With
reduced motion, the warning color SHALL show without blinking.

#### Scenario: Long line
- **WHEN** the target line has 12 words
- **THEN** the exercise is played as two rounds of 6 words

### Requirement: Self-graded recall
First letters and From memory SHALL show a prompt, a large "Show me" button, then the full
line with three self-grades: "I knew it", "Almost", "Not yet". No typing SHALL be required.

#### Scenario: Not yet
- **WHEN** the singer answers "Not yet"
- **THEN** the line is scheduled again within the same session and its level is not lowered below Build the line

### Requirement: Section and whole-song order exercises
The game SHALL offer "What comes next?" (choose the next line among three) and "Put the lines
in order" (tap lines in sequence, max 5) per section, and a whole-song chain following the
roadmap. Distractors SHALL prefer confusable lines (same first word, other verse, line after a
repeat).

#### Scenario: Repeat trap
- **WHEN** the next line differs between the first and second pass of a repeat
- **THEN** "What comes next?" on the second pass offers the first-pass line as a distractor

### Requirement: Scoring without pressure
Each exercise SHALL award 1–3 stars from mistakes and hints used, SHALL never show a fail
state or a timer by default, and SHALL end with an encouraging message and the stars earned.

#### Scenario: Several mistakes
- **WHEN** the singer makes 3 mistakes in a missing-word round
- **THEN** she still completes it, earns 1 star and sees an encouraging message

### Requirement: Mastery and spaced review
Each line SHALL have a mastery value (0–100) from its highest passed level and recent
self-grades, and a next-review date that grows after successes (1, 3, 7, 14, 30 days) and
resets to the same day after "Not yet". A success before that date SHALL leave it as it is. Section and song mastery SHALL be averages over
lines that need memorisation.

#### Scenario: Review comes back
- **WHEN** a line mastered 3 days ago reaches its review date
- **THEN** it is included in the next practice session

### Requirement: Daily practice session
"Continue" SHALL start a session of about 10 exercises: a few due reviews, then passes over the
lines of one couplet, then an exercise on that couplet (see `add-couplet-run`). The session
SHALL be resumable if the app is closed.

#### Scenario: Closed mid-session
- **WHEN** the singer closes the app after 4 exercises and reopens it
- **THEN** "Continue" resumes at exercise 5 with the 4 results kept

### Requirement: Rehearsal readiness
A song SHALL show "Ready for rehearsal" when every memorisable line has passed From memory
with "I knew it" on two different days and the whole-song chain is completed.

#### Scenario: Badge earned
- **WHEN** the last line gets its second-day "I knew it" and the chain is done
- **THEN** the song card shows the readiness badge
