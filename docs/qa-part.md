# Ma partition: QA checklist

Legend: ✅ checked, ⬜ still to check, 📱 needs the real iPhone.

Test songs: the demo "La Lanterne du lac" (Soprano) and the invented
`test/fixtures/le-verger-sous-la-neige.song.json` (Soprano), which copies the hard parts of
her real pages: tempo and metre changes, a rit. and a fermata, a voice resting while another
sings alone, a unison passage, a repeat with a coda jump, and a doubtful note nobody checked.
Her real pages are never copied into the repo (copyright); real transcriptions stay in the
git-ignored `private/` folder.

## Checked in the browser preview (iPhone size, 375 × 812), 2026-12-20

- ✅ Song screen: "Ma partition" playable when her voice has notes; greyed out with "Pas de notes pour votre voix dans ce chant" when it has none (no "Bientôt" tag); opening its link directly goes back to the song
- ✅ Hub: sections → her phrases with measure numbers and 6 level dots; phrases where she rests are left out (Verger: alto solo m6, "Alti" m12–13); doubtful phrase tagged "notes à vérifier"; unchecked-notes notice on Verger only
- ✅ Session on the demo: 6 exercises (Écouter → Ma première note → Taper le rythme, twice) to the end screen
- ✅ Session on Verger: the "Ouh" vocalise skips the rhythm exercise
- ✅ Doubtful phrase ladder: listen → rhythm → sing along → memory (no first note, no compare)
- ✅ Écouter: plays from the lead-in at 85 %, bars and syllables light up together, "Réécouter" / "J'ai écouté"
- ✅ Ma première note: the first word of the phrase, three notes "Plus grave / Au milieu / Plus aiguë", each plays when touched; wrong pick shakes and greys out
- ✅ Taper le rythme: simulated taps all 0.2 s late (Bluetooth-like) still score 8/8 and 3 stars; hits and misses marked on the syllables
- ✅ Quelle est la bonne ?: two versions, wrong pick costs stars (1 star), right one turns green
- ✅ Chanter avec: plays twice then asks the three grades
- ✅ De mémoire: others only, then "Écouter ma voix" reveals the picture and plays her voice, then grades
- ✅ Phrase link for a phrase she doesn't sing goes back to her phrase list
- ✅ Player: phrase or whole song, speed 60–100 %, loop, 4 mixes, a volume per voice; whole-song mode highlights the line being sung
- ✅ Leaving any screen stops the sound
- ✅ Text size 150 %: no horizontal scroll on the exercise screens
- ✅ Dark mode: bars, highlighted syllable and buttons readable
- ✅ No console errors
- ✅ Built site: the service worker precache lists all new files (game, music, shared ladder)
- ✅ Fixing notes ("Corriger les notes", in "Écouter le chant" or from the hub's unchecked-notes notice): opens on the first doubtful phrase; doubtful notes outlined in red dashes
- ✅ "Note à vérifier suivante" jumps to the doubtful Fa (Verger, m15); ▲ twice → Sol, each step plays; the doubt outline goes away
- ✅ "Annuler" twice brings back Sol♭ then Fa (doubtful again); the button greys out when nothing is left to undo
- ✅ Touching a note on the picture selects it and plays it
- ✅ Tied note (example song, m19–20): ▼ moves both written halves to La♭, still one note of the same length
- ✅ "Cette phrase est juste" on every phrase → "Toutes vos phrases sont vérifiées.", the hub notice disappears, exercises use the fixed notes
- ✅ "Exporter le chant corrigé" hands the share sheet `le-verger-sous-la-neige.song.json` (49 KB) with the fixed note and `notesChecked: true`; the edited file passes the validator
- ✅ Passages she doesn't sing (Verger m6 alto solo, "Et moi…" Alti): fixing opens on the alto, "Voix à corriger" offers Alto / Ténor / Basse; an alto fix leaves the soprano untouched, the alto plays in front, confirm and undo work per voice
- ✅ Passages where several voices sing show the selector with her voice first ("Soprano (ma voix)"); moving to another passage goes back to her voice
- ⬜ VoiceOver pass on a real iPhone (labels are set: note choices "Note 1, Plus grave", volumes "Volume : Alto")

## Still to check on the iPhone 📱

- ⬜ Sound plays with the silent switch on (audio session "playback")
- ⬜ Sound comes back after locking the phone or switching apps
- ⬜ Taper le rythme with wired and Bluetooth headphones (delay is compensated, but check it feels fair)
- ⬜ Offline after one visit
- ⬜ Volumes: her voice clearly in front in "Ma voix devant"
- ⬜ Fixing notes by ear: the ▲ ▼ keys are big enough, and each step is clearly heard
