# Spec Delta

## Purpose

Learning a couplet as a whole, between the single line and the whole song, in "Les paroles" and in
"Ma partition". "Couplet" stands for any group of lines shown on the hub: verse, refrain, coda.

## ADDED Requirements

### Requirement: A pass goes through the couplet in order
A pass SHALL give one exercise per line, from the first line of the couplet to the last. Each line
SHALL get its own next exercise, and a line already known SHALL get the from-memory exercise. The
screen SHALL say which couplet and which line she is on.

#### Scenario: New couplet
- **WHEN** she starts a couplet of four new lines
- **THEN** she discovers line 1, 2, 3 and 4, then gets the missing word of line 1, 2, 3 and 4

#### Scenario: One line already known
- **WHEN** line 2 is known and the others are new
- **THEN** the pass is: discover line 1, line 2 from memory, discover line 3, discover line 4

#### Scenario: Not yet
- **WHEN** she answers "Pas encore" on line 2 during the last pass
- **THEN** the pass goes on to line 3 and line 2 comes back after the last line

### Requirement: Daily session by couplet
The daily session SHALL work on the first couplet that is not finished, after a warm-up of a few
due lines from other couplets. It SHALL cover all the lines of that couplet, several times, whatever
their number.

#### Scenario: New couplet of four lines
- **WHEN** she starts a couplet of four new lines and makes no mistake
- **THEN** the session takes every line from "Découvrir" to "De mémoire", then ends with the whole couplet

#### Scenario: Couplet of twelve lines
- **WHEN** she starts a new couplet of 12 lines
- **THEN** the session goes through the 12 lines three times before the recap

#### Scenario: Reviews elsewhere
- **WHEN** a line of couplet 1 is due and she is working on couplet 2
- **THEN** the session starts with that line, then goes through couplet 2

#### Scenario: Couplet finished
- **WHEN** every line of couplet 1 is known and she has passed it in one go
- **THEN** the next session works on the couplet after it

### Requirement: Exercises follow each other without a button
After an exercise, the praise and the stars SHALL play, then the next exercise SHALL open by itself.
A touch on the screen SHALL open it sooner. A result with something to read SHALL stay longer. The
recap, with "Encore", SHALL show only at the end of the session.

#### Scenario: Next exercise
- **WHEN** she finishes an exercise that is not the last one
- **THEN** she sees the praise and the stars for a little over a second, then the next exercise

#### Scenario: Again
- **WHEN** she touches "Encore" after a couplet started from line 3
- **THEN** the couplet starts again from line 1

#### Scenario: Leaving
- **WHEN** she touches "Quitter" while the praise is showing
- **THEN** she goes back to the hub and no exercise opens

### Requirement: The whole couplet in one go
Once every line is known, the session SHALL end with the whole couplet. In "Les paroles" she
recites it, reveals it line by line, with the first letters as an optional help. In "Ma partition"
she listens to it, sings it with her voice, then with the other voices only; the first two steps
can be skipped. Both SHALL end with "Je savais / Presque / Pas encore".

#### Scenario: Recited without help
- **WHEN** she answers "Je savais" without having asked for the first letters
- **THEN** the couplet shows "Su en entier"

#### Scenario: A line is forgotten later
- **WHEN** she then fails a line of that couplet
- **THEN** "Su en entier" disappears until the line is known again

#### Scenario: Percentages
- **WHEN** she passes or fails a whole couplet
- **THEN** her mastery percentage does not change

### Requirement: A long couplet fits on the screen
When reciting a couplet, only the next line SHALL wait as an empty box, with the number of lines
above. Lines already revealed SHALL make room when the screen is full. The line just revealed SHALL
always stay. The first letters, when asked for, SHALL show for the whole couplet until the first
line is revealed.

#### Scenario: Twelve lines on a small phone
- **WHEN** she reveals line 8 of 12 at the normal text size
- **THEN** line 8 and the button are both on the screen, without scrolling

### Requirement: Couplets at any time
Each couplet SHALL offer a pass and the whole couplet from the game's hub, whatever the level of
its lines. Touching a line on the hub SHALL start the couplet from that line, then go through all of
it.

#### Scenario: From a line
- **WHEN** she touches line 3 of a couplet of four lines
- **THEN** she works on lines 3 and 4, then on lines 1 to 4, before the recap

#### Scenario: From the card
- **WHEN** she touches "Travailler ce passage" on the refrain
- **THEN** a pass over the refrain starts, without lines from other couplets
