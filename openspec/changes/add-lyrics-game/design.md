# Design

## Context

Runs inside the shell from `add-app-shell`; reads songs in choir-song 1.0 format. The singer
is an older, non-technical user on an iPhone: no typing, no dragging, no timers.

## Goals / Non-Goals

**Goals:** fully data-driven; deterministic, testable exercise generation; polished,
calm feel on a phone.

**Non-Goals:** audio (spoken or sung), microphone, pronunciation help for foreign lyrics (a
later idea: `speechSynthesis` could read lines aloud), competitive or social features.

## Decisions

1. **Pipeline of pure functions** in `js/games/lyrics/core/`:
   - `script.js`: `buildScript(song, partId)` → ordered `ScriptLine[]`
     `{ lineId, phraseId, sectionId, text, words[], vocalise, pass, verse, stepIndex }`
     (roadmap-unrolled, vocalises kept as context). Unit of truth for all exercises.
   - `exercises.js`: one generator per exercise type: `(script, target, rng) → Exercise`
     plain-data object (prompt, choices, answer). No DOM.
   - `distractors.js`: word and line distractor selection (normalised comparison, length
     similarity, confusable-line heuristics).
   - `mastery.js`: levels, stars, mastery %, Leitner-style review intervals.
   - `session.js`: builds and advances a practice session; serialisable for resume.
   - Seeded RNG (`mulberry32`) so a given seed reproduces an exercise in tests and bug reports.

2. **Word tokenisation** from line `text` (not syllables): split on spaces, keep apostrophes
   and hyphens inside words (French "l'été", "peut-être"), strip punctuation for comparison
   but display it. "Content words" for Missing word = not in a small stop-word list per
   language (fr, en, la to start) and length ≥ 3, falling back to any word.

3. **Mastery model** per (song, part, line) — a line is one phrase in one verse, keyed by `lineId`, so
   verse 2 of a refrain is learnt separately from verse 1:
   `level` 0–5 (highest passed exercise), `recall` history of last 3 self-grades,
   `box` 0–5 → interval days [0,1,3,7,14,30], `due` date. Mastery % = level × 15 + recall
   bonus (max 25). "Passed" = ≥ 2 stars for objective exercises, "I knew it"/"Almost" for
   self-graded.

4. **Session composition:** up to 4 due reviews (oldest first, exercise = current level),
   then the first line with level < 5 in sung order (next 2–3 exercises up its ladder),
   then one section-order exercise; cap 10. Stored after every answer.

5. **UI:** one exercise per screen; prompt at top, line context (previous line faded) above
   the question, answers as full-width buttons in the lower half (thumb zone). Feedback:
   gentle colour + icon + short text; correct answers advance after a short pause with a
   "Next" button always available. Animations ≤ 200 ms, respect `prefers-reduced-motion`.
   Optional haptics via `navigator.vibrate` are not available on iOS, so none.

6. **Texts in French** by default, from the shell's strings file; encouraging messages rotate
   from a small list.

## Risks / Trade-offs

- [Self-grading is lenient] → it is meant to be: motivation matters more than rigour; the
  objective exercises before it keep the level honest.
- [Very short lines (1–2 words) make weak exercises] → merge adjacent short lines of the same
  phrase for Build/Missing; skip Build the line for lines under 3 words.
- [Repeated identical lines (refrain ×2) make order questions ambiguous] → order exercises
  compare by text, not id; any line with the same text is accepted.
- [Bad transcription confuses the singer] → song screen shows the file's issues count and a
  "Report a mistake" note in settings for the developer; low-confidence lines are marked with
  a small "check your sheet" hint.

## Open Questions

- Mum's part for the reference song (highlights suggest Soprano; the concept note says Alto);
  the game asks anyway, so this only affects test data.
