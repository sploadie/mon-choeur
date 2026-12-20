# Lyrics game: QA checklist

Legend: ✅ checked, ⬜ still to check, 📱 needs the real iPhone.

## Checked in the browser preview (iPhone size, 375 × 812), 2026-12-20

- ✅ Fresh profile: home shows the demo song; voice chooser on first open; "Valider" disabled until a choice
- ✅ Song screen: voice line with "Changer", Lyrics card with mastery, other games "Bientôt"
- ✅ Session: Discover → Missing word → Build → … → end screen; progress "Exercice i sur n"
- ✅ Closing and reopening mid-session resumes at the same exercise with results kept
- ✅ Missing word: wrong choice shakes and greys out, the right one turns green, 2 blanks on long lines
- ✅ Elided words: "l'" stays in the line, choices have no apostrophe ("eau", not "l'eau")
- ✅ Build the line: wrong taps shake; after 2 in a row, the right word is highlighted with a hint
- ✅ Put in order: same 2-mistake hint
- ✅ Stars: 0 mistakes = 3, 1 mistake = 2, more = 1; praise matches
- ✅ First letters: prompt, "Montrer la phrase", three grades; "Pas encore" puts the line back to today (box 0)
- ✅ From memory: "…" prompt after the previous line, reveal, "Je savais" → level 5, review tomorrow, day counted for readiness
- ✅ End screen: stars, French plurals, streak, mastery bar, "Encore une séance"
- ✅ Hub: groups ("Couplet 1", "Couplet 2", "Refrain", "Coda"), level dots, "à revoir", vocalises muted
- ✅ Second song (English, Tenor, vocalise lines): session plays, vocalises never asked
- ✅ Import logic: a valid song is added and replaces the demo on the home screen; a non-song JSON is refused (`not-a-song`)
- ⬜ Import through the file picker and the French error toast
- ✅ Text size 150 %: no horizontal scroll; the answers follow the question instead of covering it
- ✅ Dark mode: contrast OK on cards, choices, chips, notices
- ✅ Accessibility tree: target line announced "À apprendre", blanks "(mot manquant)", order slots "(à placer)", stars and level dots labelled
- ✅ Built site: service worker caches 42 files; app and songs load with the server stopped

## Checked on the live site (https://sploadie.github.io/mon-choeur/), 2026-12-20

- ✅ First deploy from CI (`workflow_dispatch` on `main`): test, build and deploy jobs green
- ✅ iPhone size (375 × 812): home, voice chooser, song screen, a full 7-exercise session, end screen
- ✅ Manifest (`standalone`, start and scope `./`), icons, song files: all served with the right types
- ✅ All 42 files the service worker pre-caches answer 200, so its install can succeed
- ⬜ Service worker registration on the live site: the test browser refuses service workers on
  every remote site (squoosh.app fails the same way), so this is left to the iPhone check below

## Still to check

- 📱 Install from Safari (*Sur l'écran d'accueil*), icon and name, full screen, safe areas (notch, home bar)
- 📱 Offline after install (airplane mode), then an update after a push
- 📱 Import a `.song.json` from Files / AirDrop / Mail; backup through the share sheet; restore
- 📱 VoiceOver: buttons read in French, the exercise title is focused on each new exercise
- 📱 iOS text size setting (Dynamic Type) combined with the in-app size
- ⬜ A real transcribed song with repeats, voltas and a coda (from the import skill)
- ⬜ Mum's feedback: wording of instructions, session length, star feedback
