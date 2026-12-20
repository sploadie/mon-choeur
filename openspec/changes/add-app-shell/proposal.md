# Proposal

## Why

The games need a home: something Mum opens from her iPhone home screen that lists her songs,
remembers her voice part and progress, works without network, and that we can update by
pushing files, with no App Store and no server (see docs/hosting.md).

## What Changes

- Static PWA (no build step): `index.html`, ES modules, CSS, web manifest, icons, service
  worker for offline use and update-on-next-launch.
- **Song library**: loads `songs/index.json` + song files shipped with the site, plus songs
  imported from a `.song.json` file on the phone; validates the format version.
- **Song pathway screen**: the per-song journey from the product concept: three game slots
  (Lyrics live; Notes and Harmony shown as "coming soon"), per-phrase progress, mastery %.
- **Voice part choice** per song, pre-selected from the file's hint, confirmed by the singer.
- **Progress storage** on the device with persistence request and manual save/restore to a
  file.
- **Senior-friendly UI foundation**: large type, large tap targets, adjustable text size,
  calm visuals, one primary action per screen, all UI strings in one file (French first).
- Deployment to GitHub Pages documented and scripted.

## Capabilities

### New Capabilities
- `song-library`: which songs are available, how they are loaded and imported.
- `practice-progress`: what progress is stored, where, and how it is saved/restored.
- `app-shell`: installable offline web app, navigation, part choice, accessibility baseline.

### Modified Capabilities
- None.

## Impact

- New site files at the repo root (`index.html`, `js/`, `css/`, `icons/`, `songs/`,
  `manifest.webmanifest`, `sw.js`), `package.json` with dev-only scripts (`serve`, `test`,
  `validate-songs`), `.claude/launch.json` for local preview.
- Consumes the choir-song format from change `add-song-format`.
- Hosting: a GitHub repository with Pages enabled (needs the developer's GitHub account).
