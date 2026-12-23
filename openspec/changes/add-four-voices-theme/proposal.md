# Proposal

## Why

The app works but looks muted: cream and dark teal on every screen. The owner explored five
light, colorful directions and chose "Quatre voix", where each voice has its own color, so color
tells the singer which part she is in instead of being decoration.

## What Changes

- **One color per voice:** soprano yellow, alto coral, tenor green, bass blue. A song's screens
  take the color of the voice chosen for it; screens that belong to no song stay neutral.
- **New look on every screen:** voice tiles on the song cards and in the voice chooser, a colored
  header, four-voice ribbons on the home and end screens, level bars instead of dots.
- **Right and wrong** look the same in every voice color: solid green with a check, or a red
  outline with a cross.
- **Light and dark versions,** following the phone by default, with a new setting to force one:
  "Automatique", "Clair", "Sombre".
- **Fonts shipped with the app:** Bricolage Grotesque for the interface, Newsreader for lyrics.
  They work offline, with no request to another site.
- **Fix:** the voice chooser's title reads "Ma partition" instead of "Quelle voix chantez‑vous ?",
  because two strings share the key `part.title`.

Out of scope: drawing the other voices' notes on the listening screens (issue #2), and a new app
icon.

## Capabilities

### New Capabilities
- `appearance`: the color of each voice, the light and dark versions and the setting that
  chooses, how answers and progress are shown, and the fonts.

### Modified Capabilities
- None. The accessibility baseline of `app-shell` (change `add-app-shell`) still applies as is.

## Impact

- `css/app.css`: new color tokens and component styles.
- `js/ui/`: shared components, home, voice chooser, song and settings screens; a new `theme.js`.
- `js/games/*/ui/`: hubs, end screens, melody picture, player volumes.
- `js/core/`: `settings.theme` in the stored progress, and the voice of a part.
- `index.html`: sets the theme before the first paint and preloads the fonts.
- New `fonts/` folder, added to the build and so to the offline cache.
- Overlaps with the open pull request #1 in `settings.js`, `app.js`, `fr.js`, `song-model.js` and
  `core.test.mjs`.
