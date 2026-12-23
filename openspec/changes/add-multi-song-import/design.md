# Design

## Bundle shape

`{ "format": "choir-songs", "formatVersion": "1.0", "songs": [<song>, …] }`. The wrapper has its
own `format` so an older app refuses it with the usual "not a song" message instead of
half-reading it. Each song keeps its own `formatVersion`, so songs of different minor versions
can travel together.

## Errors

`parseSongsFile` returns `{ songs, rejected }` and throws only when nothing can be used. For a
file of one song this is the previous behaviour. A repeated id keeps the first song.

## Songs she already has

One dialog lists them all. With several songs in the file, the second button reads "Garder les
miens": existing songs stay as they are and the new ones are added. Closing the dialog by
tapping outside does the same, since it never overwrites anything.

## Storage

All songs are written in one `localStorage` write, so an import is all or nothing. The write
could already fail (quota) but the result was ignored: the song looked imported and was gone at
the next launch. `commitImport` now returns `false` and leaves the library untouched.
