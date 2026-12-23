// Puts several song files into one `choir-songs` file, to import them on the phone in one go.
//   node scripts/bundle-songs.mjs <out.songs.json> <a.song.json> [b.song.json ...]
// Real songs are under copyright: keep them, and the bundle, in private/ (git-ignored).
import { readFileSync, writeFileSync } from 'node:fs';
import { validateBundle, loadSchema } from '../.claude/skills/choir-sheet-import/scripts/validate-song.mjs';

const [out, ...files] = process.argv.slice(2);
if (!out?.endsWith('.songs.json') || !files.length) {
  console.error('Usage: node scripts/bundle-songs.mjs <out.songs.json> <a.song.json> [b.song.json ...]');
  process.exit(2);
}

const bundle = {
  format: 'choir-songs',
  formatVersion: '1.0',
  songs: files.map((f) => JSON.parse(readFileSync(f, 'utf8'))),
};
let failed = false;
for (const { id, errors, warnings } of validateBundle(bundle, loadSchema())) {
  console.log(`${errors.length ? 'INVALID' : 'OK'}  ${id}  (${errors.length} error(s), ${warnings.length} warning(s))`);
  for (const e of errors) console.log(`  error    ${e.path}: ${e.message}`);
  if (errors.length) failed = true;
}
if (failed) {
  console.error('Nothing written: fix the errors first.');
  process.exit(1);
}
// One song per line: compact, and still readable in a diff.
writeFileSync(out, `{"format":"${bundle.format}","formatVersion":"${bundle.formatVersion}","songs":[\n${bundle.songs.map((s) => JSON.stringify(s)).join(',\n')}\n]}\n`);
console.log(`${out}: ${bundle.songs.length} song(s)`);
