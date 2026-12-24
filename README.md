# Choir practice app

A home-screen web app (iPhone, no App Store) that helps one choir singer learn her songs:
lyrics first, then her part's notes, then singing with the other voices.

## Where things are

Start with [CLAUDE.md](CLAUDE.md): rules, commands, status and next steps.

| Path | What |
|---|---|
| `openspec/` | Specs and change plans (managed with the OpenSpec CLI: `openspec list`). |
| `openspec/changes/add-song-format/` | Song JSON format + import skill (implemented). |
| `openspec/changes/add-app-shell/` | PWA frame, song library, progress (implemented). |
| `openspec/changes/add-lyrics-game/` | Lyrics game "Les paroles" (implemented). |
| `openspec/changes/add-couplet-run/` | Learning by couplet, in both games (implemented). |
| `openspec/changes/add-part-game/` | Notes game "Ma partition": exercises, practice player, note fixer (implemented). |
| `openspec/changes/add-four-voices-theme/` | "Quatre voix" theme: one color per voice, light and dark. |
| `.claude/skills/choir-sheet-import/` | Skill for agents: sheet-music photos → `*.song.json`. Self-contained; zip it to use elsewhere. |
| `docs/hosting.md` | Hosting study and the chosen setup (static PWA on GitHub Pages). |

## Song files

Format reference: `.claude/skills/choir-sheet-import/reference/FORMAT.md`.
Validate: `node .claude/skills/choir-sheet-import/scripts/validate-song.mjs songs/*.song.json`.
Tests: `node --test .claude/skills/choir-sheet-import/scripts/validate-song.test.mjs`.

One file can hold several songs (`*.songs.json`), imported in one go in the app:
`npm run bundle -- private/chants.songs.json private/*.song.json`.

## Deploying

Pushes to `main` are tested and published to GitHub Pages: see [docs/deploy.md](docs/deploy.md).
QA status: [docs/qa-lyrics.md](docs/qa-lyrics.md), [docs/qa-part.md](docs/qa-part.md), [docs/qa-theme.md](docs/qa-theme.md).
