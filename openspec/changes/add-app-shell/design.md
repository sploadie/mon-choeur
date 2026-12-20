# Design

## Context

Greenfield. Constraints in `openspec/config.yaml` and `docs/hosting.md`: iPhone Safari home-screen
PWA, no build step, no backend, GitHub Pages. Song data per `add-song-format`.

## Goals / Non-Goals

**Goals:** a small, dependable frame that each game plugs into; trivial to deploy; testable
logic without a browser.

**Non-Goals:** accounts, sync between devices, multiple singers per phone, Android polish
(should work, not tuned), audio (later changes).

## Decisions

1. **Vanilla JS ES modules, no framework, no bundler.** The UI is a handful of screens; a
   framework would need a build or a CDN (offline + supply-chain cost). A ~40-line `h()`
   element helper and per-screen render functions are enough. Alternative considered:
   Preact + htm vendored as one file; kept as a fallback if UI complexity grows.

2. **Layering for testability.**
   - `js/core/`: pure logic, no DOM (song model helpers, progress model, scheduling, exercise
     generation). Tested with `node --test` on Node 18+.
   - `js/ui/`: DOM rendering and event wiring per screen.
   - `js/games/<game>/`: each game = `core` (pure) + `ui`. The pathway lists games from a
     registry, so new games plug in without touching the shell.

3. **Hash routing** (`#/`, `#/song/<id>`, `#/song/<id>/lyrics/...`, `#/settings`). Works on
   GitHub Pages sub-paths and in standalone mode with no server rewrites.

4. **Storage: one versioned JSON blob in `localStorage`** (`choir.progress.v1`), written on every
   change. Data is small (KBs). Imported songs are also small (tens of KB) and go under
   `choir.songs.v1`. One simple API instead of IndexedDB; revisit if songs exceed ~1 MB total.
   `navigator.storage.persist()` at startup. Export/import = download/upload of that JSON.

5. **Service worker: cache-first app shell with versioned cache**, network-first for
   `songs/` (so new songs appear when online), cache fallback offline. `sw.js` carries
   `VERSION` and `ASSETS` placeholders; the deploy build stamps them (commit SHA, file list).
   With the placeholders unstamped (local dev) the worker is a pass-through, so local work is
   never stale.

9. **CI/CD on GitHub Actions** (`.github/workflows/ci.yml`): every push and PR runs the unit
   tests, validates all song files and the OpenSpec changes; pushes to `main` then build
   `_site/` (only the files the app needs, via `scripts/build-site.mjs`) and deploy it to
   GitHub Pages with the official `upload-pages-artifact` / `deploy-pages` actions. Pages
   is set to "GitHub Actions" as source once, at repo creation.

10. **Every voice part is supported.** The part chooser lists all voice parts that have
    lyrics; progress is stored per part, so switching part never loses anything.

6. **Strings:** `js/i18n/fr.js` exporting a flat object; `t(key, vars)` helper. French first;
   English file later if wanted.

7. **Visual design:** warm, calm, high-contrast palette; system font (SF Pro on iPhone);
   bottom-anchored primary buttons (thumb reach); respects safe areas and Dynamic Type via
   `rem` + a root scale set from settings; supports dark mode via `prefers-color-scheme`.

8. **Dev tooling (dev-only, nothing shipped):** `package.json` scripts: `serve` (`npx serve`),
   `test` (`node --test`), `validate-songs` (runs the skill's validator over `songs/`).
   `.claude/launch.json` for the browser preview at mobile size.

## Risks / Trade-offs

- [iOS evicts storage] → persistence request, home-screen use, backup/restore (spec'd).
- [Service worker serves stale app] → versioned cache, update on next launch, a hidden
  "force refresh" in settings.
- [Public GitHub Pages exposes copyrighted lyrics] → repo kept unlisted; option to move to
  Cloudflare Pages + Access; songs can also be imported locally instead of deployed.
- [No framework becomes painful] → core/ui split keeps the swap cheap.

## Open Questions

- App name and icon (placeholder: "Mon Chœur"). UI language confirmed: French.
