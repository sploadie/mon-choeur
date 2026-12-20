# Choir practice app

A home-screen web app (iPhone, no App Store) that helps one choir singer learn her songs:
lyrics first, then her part's notes, then singing with the other voices.

## Where things are

| Path | What |
|---|---|
| `openspec/` | Specs and change plans (managed with the OpenSpec CLI: `openspec list`). |
| `openspec/changes/add-song-format/` | Song JSON format + import skill (implemented). |
| `openspec/changes/add-app-shell/` | PWA frame, song library, progress (planned). |
| `openspec/changes/add-lyrics-game/` | Lyrics Challenge game (planned). |
| `.claude/skills/choir-sheet-import/` | Skill for agents: sheet-music photos → `*.song.json`. Self-contained; zip it to use elsewhere. |
| `docs/hosting.md` | Hosting study and the chosen setup (static PWA on GitHub Pages). |

## Song files

Format reference: `.claude/skills/choir-sheet-import/reference/FORMAT.md`.
Validate: `node .claude/skills/choir-sheet-import/scripts/validate-song.mjs songs/*.song.json`.
Tests: `node --test .claude/skills/choir-sheet-import/scripts/validate-song.test.mjs`.

## Deploying

Pushes to `main` are tested and published to GitHub Pages: see [docs/deploy.md](docs/deploy.md).
QA status of the lyrics game: [docs/qa-lyrics.md](docs/qa-lyrics.md).
