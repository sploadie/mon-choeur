# Learning by couplet: QA checklist

Legend: ✅ checked, ⬜ still to check, 📱 needs the real iPhone.

Test song: the demo "La Lanterne du lac", in soprano.

## Sessions without a button between exercises, Chromium, 2026-12-25

- ✅ Praise and stars play, the next exercise opens after 1.3 s; a touch opens it sooner, a double touch on the last answer doesn't
- ✅ "Quitter" during the praise goes back to the hub, and nothing opens afterwards
- ✅ A line touched on the hub: from that line to the end, then the whole couplet, then one recap; "Encore" starts at line 1
- ✅ New couplet of 4 lines in one session: 21 exercises in "Les paroles", 24 in "Ma partition"; of 12 lines: 37
- ✅ Couplet fully learned, in both games: the whole couplet, then the recap; "Encore une séance" goes on with the refrain
- ⬜ 📱 The pace on the real iPhone, and the sound of the next exercise

## Checked in Chromium, 2026-12-24

Playback was sped up for the long runs, except where noted.

- ✅ "Les paroles", six days in a row from nothing: lines come in order, the whole couplet closes day 3, then the refrain starts (before the longer sessions of 2026-12-25; 390 × 844, light)
- ✅ "Ma partition", five days in a row: two passes over the section each day (before the longer sessions of 2026-12-25)
- ✅ "En entier" at the end of a session in both games, at 375 × 667 with text at 150 %, dark: no horizontal scroll, no cut button
- ✅ "Pas encore" during the last pass: the line comes back after the last line
- ✅ "Su en entier" shows after "Je savais", and not when the first letters were shown
- ✅ "Travailler ce passage" and "Réciter en entier" from a card
- ✅ Singing a whole section at real speed: the four phrases light up in order; a step can be skipped
- ✅ Practice player: whole sections in the list; "Corriger les notes" goes to a phrase of that section
- ✅ A session saved half-way by the previous version goes on, in both games
- ✅ An address with an unknown section goes back to the hub
- ✅ A couplet of 12 invented lines (2026-12-25): "Découvrir" and "En entier" need no scrolling at 390 × 844 and 375 × 667 with normal text. With larger text on the small screen, some steps still scroll
- ✅ A mistake in "Remettre dans l'ordre" blinks red twice; with reduced motion, it stays red for a second
- ✅ No console errors

Second endings are covered by a unit test only (`test/part-core.test.mjs`).

## To check

- ⬜ 📱 A daily session in each game, sound included
- ⬜ 📱 The list follows the music without moving the page during "En entier"
- ⬜ 📱 Choosing a whole section in the "Quoi ?" list
- ⬜ 📱 The same long couplet with Safari's bars and from the home screen
- ⬜ A section with a second ending, from her real songs
