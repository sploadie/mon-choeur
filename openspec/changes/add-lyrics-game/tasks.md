# Tasks

## 1. Core logic (no DOM)

- [x] 1.1 `script.js`: `buildScript(song, part)` with roadmap unrolling, verse selection, multi-track merge, vocalise flag, fallback without roadmap; verify with `node --test` cases (repeat + verse 2, shared staff, no roadmap)
- [x] 1.2 Tokeniser + stop-word lists (fr, en, la) + seeded RNG; verify tests for apostrophes, hyphens, punctuation display vs. comparison
- [x] 1.3 `distractors.js` (word and confusable-line distractors); verify tests: no duplicate/equivalent choices, repeat-trap distractor present
- [x] 1.4 `exercises.js` generators for the 5 phrase exercises + 2 section exercises + whole-song chain; verify each generator has a deterministic test with a fixed seed
- [x] 1.5 `mastery.js` (levels, stars, mastery %, review intervals, readiness); verify tests for unlock, "Not yet" reset, readiness on two distinct days
- [x] 1.6 `session.js` (compose, advance, serialise/resume); verify tests for due-first ordering, cap 10, resume after reload

## 2. Test data

- [x] 2.1 Add a second invented fixture with 2 verses, a volta, a D.C. al Coda and French lyrics with apostrophes; verify it passes the song validator and drives the 1.x tests

## 3. UI

- [x] 3.1 Lyrics hub screen (sections → phrases with level dots, mastery, Continue); verify in preview at 375×667 and 150% text
- [x] 3.2 Exercise screens: Discover, Missing word, Build the line, First letters, From memory; verify each by playing the example song in the preview
- [x] 3.3 Section exercises (What comes next?, Put in order) and whole-song chain; verify with the repeat fixture
- [x] 3.4 Session flow (start, progress dots, end screen with stars, resume); verify close/reopen mid-session in the preview
- [ ] 3.5 Feedback and polish pass: copy, animations, reduced motion, dark mode, VoiceOver labels; verify with a checklist in `docs/qa-lyrics.md`

## 4. Integration

- [x] 4.1 Register the game in the pathway, wire mastery to song cards and readiness badge; verify end-to-end on the example song from a fresh profile
- [ ] 4.2 Real-device test on an iPhone (installed PWA, offline); record findings in `docs/qa-lyrics.md`

## Workflow follow-up

- Iterate on polish with the user and Mum's feedback before archiving.
