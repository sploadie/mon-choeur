# Design

## Context

See proposal.md for the motivation. All colors were tokens in `css/app.css`, with a dark set under
`prefers-color-scheme`. Constraints: no build step, no request to other sites, iPhone Safari
first, an older singer. Voices come from the song file: standard ids `S A T B`, divisi `S1`, `A2`,
and free ids such as `Solo` (FORMAT.md, "parts").

## Goals / Non-Goals

**Goals:** the look agreed on the design canvas; one place to change a voice's color; no change to
exercises, progress or the song format.

**Non-Goals:** the other voices' notes on the melody picture (issue #2); a new app icon; letting
the singer pick her own colors.

## Decisions

### D1. The voice is an attribute, the colors are CSS variables

`data-voice="s|a|t|b|x"` on an element sets `--voice` (full color) and `--voice-soft` (tint) for
everything inside it. `screen({ voice })` puts it on the screen; a song card, a volume row or the
melody picture can carry its own. `x` is the neutral color for a solo or an unknown part.
`voiceOf(song, partId)` in `song-model.js` gives the letter from the part id, then from its name.

Alternative: a class or inline colors per screen. Rejected: nested voices (a list of cards, the
fixer on another voice) would need extra rules.

### D2. Text on a voice color is always dark ink

The four colors are light enough for dark ink in both versions (7:1 or more), so a colored header
is the same in light and dark. White text would fail on yellow and green.

### D3. Progress and levels are drawn in ink, not in the voice color

Yellow on white is close to invisible. Ink works on all four tints, and leaves the voice color to
mean "voice" only.

### D4. The theme is resolved in JS and written on `<html data-theme>`

`js/ui/theme.js` turns the setting and `prefers-color-scheme` into `light` or `dark`, and listens
for changes. A few lines at the top of `index.html` do the same before the first paint, so there is
no flash of the wrong version. The CSS then has one dark block.

Alternatives: the dark block written twice (media query plus attribute), which drifts; or
`light-dark()`, which needs Safari 17.5 and would leave an older iPhone without colors.

The setting lives in `settings.theme` of `choir.progress.v1`, next to `textScale`, so it is in the
backup. A missing or unknown value becomes `auto`; the version number does not change.

### D5. Fonts: two variable files, Latin only

Bricolage Grotesque and Newsreader (both SIL OFL, licences in `fonts/`), as WOFF2 in the `latin`
subset, which covers French and English. A character outside it falls back to the system font.
They are preloaded, and `font-display: swap` keeps the text visible while they load. The build
copies `fonts/`, so the service worker precaches them.

### D6. Same strings, one renamed group

The voice chooser's strings move from `part.*` to `voice.*`, which removes the clash on
`part.title`. A test now fails if a key is written twice in `fr.js`.

## Risks / Trade-offs

- [Tenor green next to the green of a right answer] → right answers are solid dark green with a
  check, never a tint.
- [The status bar of the installed app may not follow a forced version on iOS] → `theme-color` is
  updated with the header color; to check on a real iPhone.
- [Fonts add weight to the first load] → two files, cached for good; the app works before they
  arrive.
- [Pull request #1 touches the same files] → whichever merges second needs a small merge.
