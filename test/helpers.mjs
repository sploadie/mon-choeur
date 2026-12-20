import { readFileSync } from 'node:fs';

export const readJson = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
export const demoSong = () => readJson('songs/demo/la-lanterne-du-lac.song.json');
export const englishExample = () => readJson('.claude/skills/choir-sheet-import/examples/lanterns-on-the-river.song.json');
