# Quatre voix theme: QA checklist

Legend: ✅ checked, ⬜ still to check, 📱 needs the real iPhone.

Test songs: the demo "La Lanterne du lac" and `test/fixtures/le-verger-sous-la-neige.song.json`.

## Checked in Chromium, 2026-12-23

- ✅ Every screen and exercise: 390 × 844 in alto and tenor (light) and tenor and soprano (dark); 375 × 667 in bass (light)
- ✅ Text size 125 % at 390 × 844 (tenor), and 150 % at 375 × 667 (soprano light, alto and bass dark): no horizontal scroll, no word cut in the middle on the screens looked at
- ✅ "Automatique" follows the phone while the app is open; "Clair" stays light on a dark phone; "Sombre" survives a reload
- ✅ "Sombre" is applied before any app code runs, so there is no light flash
- ✅ Progress saved without the setting opens in "Automatique" and keeps the text size
- ✅ No request to another site; fonts load offline from the built site after the first visit
- ✅ Right and wrong answers told apart on the tenor green, in light and dark
- ✅ Voice chooser's title is "Quelle voix chantez‑vous ?"
- ✅ `theme-color` follows the header: voice color in a song, plain elsewhere
- ✅ No console errors

Contrast of every voice in light and dark is a unit test (`test/theme.test.mjs`).

## To check

- ⬜ 📱 Status bar of the installed app: color, and legible clock when "Sombre" or "Clair" is forced against the phone
- ⬜ 📱 Fonts and theme in airplane mode, from the home screen
- ⬜ 📱 Volume sliders, switches and the "Quoi ?" list in Safari
- ⬜ 📱 The melody picture during playback, in a light and a dark version
- ⬜ VoiceOver on the voice chooser and the "Apparence" setting
