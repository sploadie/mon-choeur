# Tasks

## 1. Foundations

- [ ] 1.1 Add `voiceOf()` and `voiceLetter()` to `song-model.js`; verify with unit tests (standard ids, divisi, names, solo, instrument)
- [ ] 1.2 Add `settings.theme` with its default and migration, and `js/ui/theme.js` (resolve, apply, follow the phone); verify with unit tests
- [ ] 1.3 Set the theme in `index.html` before the first paint; verify a reload with "Sombre" stored shows no light frame
- [ ] 1.4 Ship the fonts in `fonts/` with their licences, in the build and the dev server; verify `npm run build` lists them in the precache

## 2. Look

- [ ] 2.1 Rewrite the color tokens (light, dark, four voices, neutral); verify with a unit test that reads `css/app.css` and checks the contrast of every combination
- [ ] 2.2 Restyle the shared components (header, buttons, notices, progress, level bars, right and wrong answers); verify on the lyrics exercises
- [ ] 2.3 Restyle home, voice chooser, song and settings screens; verify against the design canvas at 390×844
- [ ] 2.4 Restyle both hubs, the end screens, the melody picture, the player and the note fixer; verify with the test song

## 3. Setting and strings

- [ ] 3.1 Add "Apparence" to the settings; verify each choice applies at once and survives a reload and a backup
- [ ] 3.2 Move the voice chooser's strings to `voice.*`; verify the title on screen and with a test that rejects duplicate keys

## 4. Integration

- [ ] 4.1 Check every screen in the four voices, light and dark, at 390×844 and 375×667, and at the three text sizes; verify there is no horizontal scroll
- [ ] 4.2 Check that the built site works offline with its fonts
- [ ] 4.3 Check on a real iPhone: status bar color, forced version, fonts offline; record the results in `docs/qa-theme.md`
