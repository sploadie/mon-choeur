# Tasks

## 1. Foundations

- [x] 1.1 Add `voiceOf()` and `voiceLetter()` to `song-model.js`; verify with unit tests (standard ids, divisi, names, solo, instrument)
- [x] 1.2 Add `settings.theme` with its default and migration, and `js/ui/theme.js` (resolve, apply, follow the phone); verify with unit tests
- [x] 1.3 Set the theme in `index.html` before the first paint; verify a reload with "Sombre" stored shows no light frame
- [x] 1.4 Ship the fonts in `fonts/` with their licences, in the build and the dev server; verify `npm run build` lists them in the precache

## 2. Look

- [x] 2.1 Rewrite the color tokens (light, dark, four voices, neutral); verify with a unit test that reads `css/app.css` and checks the contrast of every combination
- [x] 2.2 Restyle the shared components (header, buttons, notices, progress, level bars, right and wrong answers); verify on the lyrics exercises
- [x] 2.3 Restyle home, voice chooser, song and settings screens; verify against the design canvas at 390×844
- [x] 2.4 Restyle both hubs, the end screens, the melody picture, the player and the note fixer; verify with the test song

## 3. Setting and strings

- [x] 3.1 Add "Apparence" to the settings; verify each choice applies at once and survives a reload and a backup
- [x] 3.2 Move the voice chooser's strings to `voice.*`; verify the title on screen and with a test that rejects duplicate keys

## 4. Integration

- [x] 4.1 Check every screen across the four voices, light and dark, 390×844 and 375×667, and the three text sizes (combinations in `docs/qa-theme.md`); verify there is no horizontal scroll
- [x] 4.2 Check that the built site works offline with its fonts
- [ ] 4.3 Check on a real iPhone: status bar color, forced version, fonts offline; record the results in `docs/qa-theme.md`
