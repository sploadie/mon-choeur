# Mon Chœur: notes for the next session

Read this first. It holds what earlier sessions learned and decided, so work can continue on any machine.

## What this is

- A home-screen web app (PWA, iPhone Safari first) that helps one choir singer learn her songs.
- Live: https://sploadie.github.io/mon-choeur/
- Repo: `sploadie/mon-choeur`. It is **public**.
- The UI is in **French**. Code, comments, commits and docs are in English.
- Every voice is supported (S, A, T, B, solos). The singer chooses her voice for each song.

## Hard rules

1. **Copyright.** The real songs she works on are published works. Never commit their lyrics or notes.
   - Test songs are invented (`songs/demo/`, `test/fixtures/`).
   - Real transcriptions go only in `private/`, which git ignores.
   - The real sheet photos are not in the repo; ask the owner for them if needed.
2. **Branches.** Big features go on a branch (CI runs tests there). Merge to `main` only when the owner says so: every push to `main` deploys.
3. **OpenSpec manages the work.** Plan a change in `openspec/changes/<name>/` (proposal, design, specs, tasks) and tick tasks as they're done.
   - Validate with: `OPENSPEC_TELEMETRY=0 npx --yes @fission-ai/openspec@2 validate --all --strict --no-interactive`
4. **No build step.** The app is vanilla JS ES modules, hash routing and `localStorage`. Don't add frameworks or bundlers.
5. **LF line endings** (`.gitattributes` enforces them). On Windows, when editing with scripts, write with `newline=''` (Python) so files keep LF.

## Commands

| Command | What |
|---|---|
| `npm run serve` | Dev server on http://localhost:8080. The service worker is a no-op in dev. |
| `npm test` | All unit tests (`node --test`), including the import skill's validator tests. |
| `npm run check` | Tests plus validation of every song file. |
| `npm run build` | Builds `_site/` and stamps the service-worker version and precache list. Preview with `node scripts/serve.mjs 8081 _site`. |
| `npm run bundle -- out.songs.json a.song.json b.song.json …` | Puts several songs into one file to import on the phone. Real songs: write it in `private/`. |
| `npm run fixtures` | Rebuilds the demo and test songs from compact notation (`scripts/build-fixtures.mjs`, `scripts/notation.mjs`). |

- `.claude/launch.json` has the preview configs `mon-choeur` (8080) and `mon-choeur-build` (8081).
- CI/CD lives in `.github/workflows/ci.yml`: tests on every push, and a GitHub Pages deploy on `main` only. See `docs/deploy.md`.

## Where things are

| Path | What |
|---|---|
| `js/app.js` | App state: library, progress, settings. `app.saveSong(song)` stores an edited imported song. |
| `js/core/` | Storage, library and progress. |
| `js/games/registry.js` | The game list: `lyricsGame`, `partGame`, and `harmony` (not built, `available: false`, so not shown). |
| `js/games/lyrics/` | Game 1, "Les paroles". Done. |
| `js/games/part/` | Game 2, "Ma partition": the hub, six exercises, a practice player and a note fixer. |
| `js/games/shared/` | `ladder.js` (levels, reviews), `couplet.js` (sessions planned by couplet, the whole couplet) and `flow.js` (praise, then the next exercise by itself), used by both games. |
| `js/music/` | `pitch.js` (pitch ↔ MIDI), `timeline.js` (performance order, ties, tempo, syllables), `player.js` (Web Audio). |
| `js/i18n/fr.js` | Every UI string. `t()` handles plurals `{one, other}` (`one` when \|n\| < 2). |
| `.claude/skills/choir-sheet-import/` | The skill agents use to turn sheet-music photos into `*.song.json`. `reference/FORMAT.md` and `reference/song.schema.json` define the format. |
| `css/app.css`, `js/ui/theme.js` | The "Quatre voix" theme: color tokens, and light / dark / automatic. |
| `fonts/` | Bricolage Grotesque and Newsreader, Latin subset, with their licences. |
| `docs/qa-lyrics.md`, `docs/qa-part.md`, `docs/qa-theme.md`, `docs/qa-couplet.md` | Manual QA checklists and results. |

## Facts that are easy to get wrong

- **Song id.** It is `song.id` at the top level, not `meta.id`. The title is `song.meta.title`.
- **Storage keys.**
  - `choir.songs.v1` is an **object** keyed by song id (not an array).
  - `choir.progress.v1` is `{settings:{textScale, theme, showDemo}, songs:{[id]:{part, parts:{[pid]:{games:{[gameId]:{…}}}}}}}`.
- **Study sessions last 10 minutes to an hour** (the owner, 2026-12-25). Don't add a button between two exercises, and show the recap only when the couplet or the song is done.
- **Sessions by couplet.**
  - A line touched on the hub starts its couplet from that line (`from` in `planSession()`).
  - "Couplet" in the code means any hub group: verse, refrain, coda. In "Ma partition", verses on the same music are one group.
  - A session is: due lines from elsewhere, then passes (`mode:'pass'`, one exercise per line, in order), then a `close` entry. What `close` plays is decided at that moment.
  - The exercise type is chosen when the entry is played, never stored in it.
  - A review date only moves when the line was due, because known lines come back in every pass.
  - `wholes[groupKey] = {last, done, knew}` sits next to `items` in a game's progress. It never changes the percentages.
  - Phrases of a section may not follow each other in time (second endings): play them with `runsOf()`.
- **Long couplets.** A couplet can have 12 lines. An exercise that lists its lines must keep its button on the screen (`fitScreen()` in `js/games/lyrics/ui/views.js`).
- **Colors.**
  - `data-voice="s|a|t|b|x"` on an element sets `--voice` and `--voice-soft` for everything inside it (`x`: a solo or no voice). Get the value from `voiceKey(song, partId)`.
  - Text on a voice color is always `--on-voice`. Progress and levels are drawn in `--ink`, never in the voice color (yellow on white can't be seen).
  - The CSS reads only `<html data-theme>`. The rule is in `js/ui/theme.js` and, for the first paint, in a few lines of `index.html`: change both together.
- **Song format 1.1.**
  - `music[partId]` holds `[{measure, events:[{type, pitch, duration, dots, tuplet, tie, fermata, confidence, uncertain}]}]`.
  - The schema has `additionalProperties:false`. Pitch pattern: `^[A-G](##|#|bb|b|n)?[0-8]$`.
  - `parts[].notesChecked` is true once someone has checked the notes.
- **Doubtful notes.**
  - A note is doubtful when it has `uncertain` set or `confidence < 0.6` (`isDoubtfulEvent` in `timeline.js`).
  - A phrase is doubtful when a warning or error in `confidence.issues` covers one of its measures for that part.
  - A doubtful phrase gets a gentler exercise ladder.
  - The "notes not checked" notice shows when `!notesChecked && !(confidence.notes >= 0.9)`.
- **Note fixing** (`js/games/part/core/edit.js`, UI in `ui/player-screen.js`, route `#/chant/:id/partition/corriger`).
  - Each note from `partNotes` carries `refs:[{measure,index}]`, so a tied note changes as one.
  - Edits clone the song and save it with `app.saveSong`. Undo is supported. The result can be exported as `<id>.song.json`.
  - Any voice that sings the passage can be fixed, not only hers.
- **Player.** `audio.playNote` stops any playback already running. `audio.play()` returns `{done, startAt}`. Leaving a screen (`hashchange`) stops audio.
- **Browser automation.** `javascript_tool` calls time out at 45 s, so run long scripted sessions in chunks. Save the owner's `localStorage` before a test and restore it afterwards.

## Status (2026-12-25)

- **Done and live:**
  - the app shell, the song format and import skill, and game 1 "Les paroles";
  - game 2 "Ma partition", with its hub, six exercises (listen, first note, rhythm taps, compare, sing along, memory), practice player and note fixer.
- `feat/ma-partition` has been merged into `main` and deployed (commit `bbeb8d5`).
- **Merged:** `feat/import-several-songs` (PR #1), importing one `*.songs.json` that holds several songs. Her ten songs are transcribed (soprano, alto, tenor, bass); the file is not in the repo (copyright), the owner has it.
- **Open tasks:**
  - `add-multi-song-import` 3.2: import her real file on her iPhone.
  - `add-part-game` 6.1: check that the built site works offline in the preview (only the precache list has been checked so far).
  - `add-part-game` 6.3: test on a real iPhone (sound with the silent switch on, headphone latency, offline, VoiceOver, size of the ▲▼ keys). Record the results in `docs/qa-part.md`.
  - `add-lyrics-game` 3.5 (polish checklist) and 4.2 (real-iPhone test).
- **Merged:** `feat/four-voices-theme` (PR #3), the "Quatre voix" theme (`add-four-voices-theme`). Left: 4.3, the check on a real iPhone.
- **Merged:** `feat/hide-harmony` (PR #4): the card of game 3 is hidden.
- **Merged:** `feat/couplet-run` (`add-couplet-run`): sessions go through a couplet line by line, then the whole couplet in one go. Left: 3.3, the check on a real iPhone.
- **Merged:** `fix/discover-and-order` (PR #6): "Découvrir" and "En entier" fit a 12-line couplet on the screen; a mistake while ordering lines or words blinks red.
- `feat/flowing-sessions`: exercises follow each other without a button, a session covers a whole couplet (design D2 and D7 of `add-couplet-run`).
- **Ideas not started (wait for the owner):**
  - The other voices' notes on the listening screens (issue #2).
  - A "this note sounds wrong" flag for the singer.
  - The sheet photo shown next to the notes while fixing.
  - Game 3, "harmony": singing with the other voices. The owner finds it not feasible for now (2026-12-23), so its card is hidden.
  - Using the choir's own practice recordings, if it provides any (the owner was asked and hasn't answered).
- **Small leftovers:**
  - `SKILL.md` still says "Skill version: 1.0" although the format is 1.1.
  - The workflow actions use Node 20, which GitHub has deprecated (they still run, forced to Node 24).
