# Tasks

## 1. Format and test data

- [x] 1.1 Format 1.1: `parts[].notesChecked` in schema, FORMAT.md, validator; verify validator tests (1.0 and 1.1 files valid)
- [x] 1.2 `scripts/notation.mjs`: compact notation → `music` events + syllables with beats; verify unit tests (dots, ties, triplets, rests, melisma, metre)
- [x] 1.3 Demo song: notes for S A T B, syllable beats, format 1.1; verify `npm run validate-songs` clean and lyrics tests unchanged
- [x] 1.4 Test song `le-verger-sous-la-neige` mirroring the singer's pages (tempo + metre changes, rit., fermata, pickup, unison then "Alti", repeat + coda, different words in A and T B); verify validator clean
- [x] 1.5 `private/` git-ignored for real transcriptions; verify `git check-ignore`

## 2. Timeline (pure)

- [x] 2.1 `js/music/pitch.js` (pitch ↔ MIDI ↔ Hz, scale steps in a key); verify tests
- [x] 2.2 `js/music/timeline.js`: performance order, durations, ties, pickups, tempo map, rit., fermatas; verify tests from the spec scenarios
- [x] 2.3 Syllables attached to notes; verify tests (beats, no beats, melisma)

## 3. Player

- [x] 3.1 `js/music/player.js`: synth voices, per-part gain/pan, mixes, speed, loop, count-in, progress callback, iOS unlock + audioSession; verify in the browser preview
- [x] 3.2 Melody picture component; verify at 375 px and 150 % text

## 4. Game core (pure)

- [x] 4.1 Extract the ladder/mastery rules into a shared factory; verify all lyrics tests still pass
- [x] 4.2 `js/games/part/core/model.js`: items (phrases), clips, doubtful phrases; verify tests on both fixtures
- [x] 4.3 Exercise generators (first-note choices, altered version, rhythm scoring with latency compensation); verify deterministic tests
- [x] 4.4 Session composition for the part game; verify tests (due first, cap, retry)

## 5. UI

- [x] 5.1 Registry: availability per song/part; song card playable with mastery; verify demo (notes) vs English example without notes for some parts
- [x] 5.2 Part hub (sections → phrases, level dots, doubtful tags, unchecked-notes notice, session button, player link); verify in preview
- [x] 5.3 Exercise screens for the six exercises + session runner and end screen; verify a full session on the demo, Soprano
- [x] 5.4 Practice player screen; verify loop, speed, mixes on the test song
- [x] 5.5 French strings, dark mode, 150 % text, VoiceOver labels; verify checklist in `docs/qa-part.md`

## 6. Delivery

- [ ] 6.1 Service worker precache list includes new files; verify the built site works offline in preview
- [x] 6.2 Push branch `feat/ma-partition`, CI green (no deploy from the branch); verify on GitHub
- [ ] 6.3 Real-iPhone check (sound with silent switch, headphones latency, offline); record in `docs/qa-part.md`

## 7. Fixing notes

- [x] 7.1 `partNotes` keeps source event refs; `js/games/part/core/edit.js` (French note names, set pitch with ties, confirm phrase, part checked) with unit tests
- [x] 7.2 `app.saveSong` keeps an edited song as her copy; models rebuild after an edit
- [x] 7.3 Player "Corriger les notes" mode: selectable picture, ◀ ▶ ▲ ▼, next doubtful note, undo, confirm, export; hub notice links to it
- [x] 7.4 Verify in the browser at 375 px: fix a note on the Verger test song, tied note, undo, confirm all phrases, export; record in `docs/qa-part.md`
- [x] 7.5 Fix any voice that sings the chosen passage (hers by default, selector when several, nobody-sings message); verify on the Verger alto-only passages
