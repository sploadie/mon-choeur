# Deploying Mon Chœur

The app is a static site. GitHub Actions tests it and publishes it to GitHub Pages on every
push to `main`. There are no servers, accounts or keys to look after.

- Repository: `github.com/sploadie/mon-choeur`
- Live app: <https://sploadie.github.io/mon-choeur/>

## What happens on a push

`.github/workflows/ci.yml` runs on every push and pull request:

1. `npm test`: unit tests (song validator, app core, lyrics engine, French strings).
2. `npm run validate-songs`: every `songs/**/*.song.json` against the choir-song format, and
   `songs/index.json` against the files.
3. `openspec validate --all --strict`: the plans in `openspec/`.
4. `npm run build`: copies the app into `_site/` and stamps the service worker with a version
   (`YYYY-MM-DD-<commit>`) and the list of files to keep offline.

If all of that passes **on `main`** and the repository is **public**, the `deploy` job uploads
`_site/` to GitHub Pages. A red check means nothing was published and the live app is unchanged.
While the repository is private the deploy job is skipped (free GitHub plans only serve Pages
from public repositories); tests still run on every push.

## Going live (one time)

Done on 2026-12-20; kept here in case it needs redoing (for example after a fork). To publish the app:

1. Make the repository public: *Settings → General → Danger Zone → Change visibility*, or
   `gh repo edit sploadie/mon-choeur --visibility public --accept-visibility-change-consequences`.
2. Turn on Pages from Actions: *Settings → Pages → Source: GitHub Actions*, or
   `gh api -X POST repos/sploadie/mon-choeur/pages -f build_type=workflow`.
3. Start a deploy: *Actions → CI → Run workflow* on `main`, or `gh workflow run ci.yml`
   (or push any commit). The app appears at the address above within a minute or two.

## How the phone picks up a new version

The service worker downloads the new version in the background the next time the app is
opened with a connection. It takes over **at the following launch**, never in the middle of an
exercise. To force it, use *Réglages → Chercher une mise à jour*. Progress is not touched by
updates (it lives in the phone's storage, not in the app files).

## Adding a song

1. Give an agent the sheet photos and the `choir-sheet-import` skill
   (`.claude/skills/choir-sheet-import/`). It produces `<id>.song.json`.
2. Check it: `node .claude/skills/choir-sheet-import/scripts/validate-song.mjs <file>`.
3. Either:
   - **Bundle it**: put the file in `songs/`, add `"<id>.song.json"` to `"songs"` in
     `songs/index.json`, commit and push. It appears for everyone after the deploy.
   - **Send it**: send the file to the phone (AirDrop, e-mail, Files) and use
     *Réglages → Importer un chant*. It stays on that phone only.

Privacy: GitHub Pages sites are public, so bundled song files (including lyrics) can be read
by anyone who finds the URL. Songs imported on the phone never leave it. Prefer importing on
the phone for anything that should stay private.

## Installing on the iPhone

1. Open the live app in **Safari**.
2. Tap *Partager* (the square with an arrow), then *Sur l'écran d'accueil*, then *Ajouter*.
3. Open it from the new "Mon Chœur" icon: it runs full screen and works offline.

Save a backup now and then (*Réglages → Enregistrer une sauvegarde*). iOS can clear a web
app's storage if the phone runs out of space or the app goes unused for weeks.

## Working locally

```
npm run serve          # http://localhost:8080 (no caching, no service worker cache)
npm run check          # tests + song validation
npm run build          # _site/, as deployed
node scripts/serve.mjs 8081 _site   # try the built site, offline mode included
```
