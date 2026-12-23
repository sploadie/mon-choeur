# Proposal

## Why

The singer's choir works on a whole programme (about ten songs). Importing one file per song
means ten trips through the iPhone file picker. She should get one file and import it once.

## What Changes

- **One file, several songs**: a `choir-songs` bundle (`*.songs.json`) wraps complete song files.
  A plain JSON array of songs is accepted too. Files of one song keep working.
- **Import screen**: the same button reads both kinds of file. If some songs already exist, one
  question covers them all; answering "Garder les miens" still adds the new songs.
- **A bad song does not block the others**: it is skipped and counted in the message.
- **No silent loss**: if the phone has no room for the file, the app says so and changes nothing.
- **Tools**: the validator checks every song of a bundle, and `npm run bundle` builds one.

Out of scope: choosing songs one by one inside a file, bundles in `songs/index.json`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities
- `song-library`: importing a file that holds several songs.
- `song-format`: the `choir-songs` bundle.

## Impact

- `js/core/song-model.js`, `js/core/library.js`, `js/app.js`, `js/ui/screens/settings.js`,
  `js/i18n/fr.js`, tests in `test/core.test.mjs`.
- The import skill (`SKILL.md`, `FORMAT.md`, validator) and the new `scripts/bundle-songs.mjs`.
- Stored data is unchanged: songs are still saved one by one under their id.
