# Tasks

## 1. Scaffolding

- [ ] 1.1 Create `index.html`, `css/`, `js/core`, `js/ui`, `js/games`, `js/i18n/fr.js`, `songs/index.json`, `package.json` (dev scripts), `.claude/launch.json`; verify `npm run serve` serves the page and `npm test` runs (0 tests OK)
- [ ] 1.2 Add `h()` helper, hash router and screen registry in `js/ui/`; verify navigating `#/` → `#/settings` → back works in the browser preview

## 2. Song library

- [ ] 2.1 Implement `js/core/song-model.js` (format check, part list, lyric lines of a part, phrases) with `node --test` tests using the skill's example song
- [ ] 2.2 Implement bundled loading from `songs/index.json` + example fallback; verify the example appears when the index is empty
- [ ] 2.3 Implement file import (input type=file, accept .json) with format check, replace-confirmation and storage; verify by importing the example and a non-song JSON in the preview

## 3. Progress

- [ ] 3.1 Implement `js/core/progress.js` (versioned model, migrations, streak, prune unknown phrase ids) with unit tests
- [ ] 3.2 Implement storage adapter (localStorage + persist request) and backup export/restore in settings; verify round-trip in the preview

## 4. Screens

- [ ] 4.1 "My songs" list with mastery per song; verify on 375×667 and 390×844 viewports
- [ ] 4.2 Voice-part chooser (first open, pre-selected suggestion, changeable later); verify with the example song
- [ ] 4.3 Song pathway screen (game registry, Lyrics active, others "coming soon", Continue button); verify layout and navigation
- [ ] 4.4 Settings: text size (3 steps), backup/restore, import song, about/version; verify text scaling has no horizontal scroll at 150%

## 5. PWA and deploy

- [ ] 5.1 Manifest, icons (180/192/512, maskable), `apple-mobile-web-app-*` meta, safe-area CSS; verify standalone display in the preview's manifest check
- [ ] 5.2 Service worker (versioned cache-first shell, network-first index); verify offline reload works in the preview with network disabled
- [ ] 5.3 Write `docs/deploy.md` (GitHub Pages setup, adding a song, installing on the iPhone) and a `release` script stamping the SW version; verify the documented steps on a test repo

## Workflow follow-up

- Real-device check on Mum's iPhone (install, offline, text size) before archiving.
