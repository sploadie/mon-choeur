# Hosting study: getting the app onto an iPhone without the App Store

Goal: Mum opens an icon on her iPhone home screen and practises her songs.
Constraints: no Apple developer account, no Xcode, no App Store, near-zero upkeep.

## Options considered

| Option | Works on iPhone? | Effort | Verdict |
|---|---|---|---|
| **A. Single HTML file opened from the Files app** | ❌ Files/Quick Look preview does not run JavaScript; opening local HTML in Safari is not reliably possible (reports say it stopped working on recent iOS). Third-party "HTML viewer" apps exist but add an App Store dependency and an unknown app. | Low to build, high friction to use | **Rejected** for the phone. Still fine on a desktop for testing. |
| **B. Static site + "Add to Home Screen" (PWA)** | ✅ Opens full screen from a home-screen icon, works offline with a service worker, keeps progress in local storage. | Low: push files, done | **Chosen.** |
| C. Native app (Xcode / TestFlight) | ✅ | High: dev licence, yearly re-signing | Rejected (explicitly out of scope). |
| D. Hosted app with a backend (accounts, DB) | ✅ | Medium–high: server to run, login for Mum | Not needed: one user, data fits on the phone. |

## Chosen setup: static PWA on a free static host

- **No build step.** Plain HTML + CSS + JavaScript ES modules. What's in the repo *is* the site,
  so any agent (or person) can change a file and redeploy by pushing.
- **Host: GitHub Pages** (free, HTTPS, deploys on `git push`, the repo already lives in git).
  Equivalent fall-backs with the same files: Cloudflare Pages, Netlify (drag-and-drop a folder).
  HTTPS matters: service workers, and microphone access for future singing games, require a
  secure context.
- **Install on the phone once:** open the URL in Safari → Share → *Add to Home Screen*. From then
  on it launches like an app (no Safari bars), and works offline after the first load.
- **Songs ship with the site** as JSON files in `songs/` plus `songs/index.json`. Adding a song =
  an agent produces the JSON with the import skill, commits it, pushes; the phone picks it up on the
  next launch (service worker update). A secondary "import a .song.json file" button (Files /
  AirDrop) covers songs added without redeploying.
- **Privacy:** a GitHub Pages site is public by URL. Song files contain lyrics from Mum's
  choir sheets; keep the repo private-ish in spirit by not linking it anywhere and using
  an unguessable repo name, or use Cloudflare Pages with Cloudflare Access if this matters.
  (Private GitHub Pages needs a paid plan.)

## Data persistence on iOS

- Progress is stored on the device (localStorage / IndexedDB). Safari's 7-day storage cap is
  reported **not** to apply to home-screen web apps, but behaviour has varied across iOS
  versions. Mitigations, all cheap:
  1. Call `navigator.storage.persist()` at startup (supported since Safari 17).
  2. Tell Mum to always open the app from the home-screen icon, not from Safari.
  3. Provide "Save my progress" / "Restore my progress" (export/import a small JSON file) in
     settings, as a safety net.

## Local development

- Any static server: `npx serve .` or `python -m http.server`. ES modules do not load over
  `file://`, so a server is needed even on the desktop.
- Test on the real phone by opening the deployed URL; iOS-specific quirks (safe areas, audio
  unlock on first tap, home-screen mode) only show up there.

## Sources

- WebKit, "Updates to Storage Policy" (storage quotas, persistent mode, home-screen web apps): https://webkit.org/?p=14403
- Apple developer forums, "Safari iOS PWA Data Persistence Beyond 7 Days": https://developer.apple.com/forums/thread/710157
- WebKit bug 237350 (home-screen app cookies deleted after 7 days, iOS 15): https://bugs.webkit.org/show_bug.cgi?id=237350
- Hostsmith, "Open HTML file on iPhone" (Files preview does not run JS): https://hostsmith.net/blog/open-html-file-on-iphone/
- Apple Community, "Open a local html file on my iPhone": https://discussions.apple.com/thread/256001921
