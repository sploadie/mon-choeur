// Validates every song file shipped with the app and checks songs/index.json.
//   node scripts/validate-songs.mjs
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { validateSong, loadSchema } from '../.claude/skills/choir-sheet-import/scripts/validate-song.mjs';

const SONGS = 'songs';
const schema = loadSchema();
let failed = false;

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.song.json') ? [join(dir, e.name)] : []);
}

const files = walk(SONGS);
const ids = new Map();
for (const file of files) {
  const song = JSON.parse(readFileSync(file, 'utf8'));
  const { errors, warnings } = validateSong(song, schema);
  const rel = relative(SONGS, file).replaceAll('\\', '/');
  console.log(`${errors.length ? 'INVALID' : 'OK'}  ${rel}  (${errors.length} error(s), ${warnings.length} warning(s))`);
  for (const e of errors) console.log(`  error    ${e.path}: ${e.message}`);
  for (const w of warnings) console.log(`  warning  ${w.path}: ${w.message}`);
  if (errors.length) failed = true;
  if (!rel.endsWith(`${song.id}.song.json`)) {
    console.log(`  error    file name should be ${song.id}.song.json`);
    failed = true;
  }
  if (ids.has(song.id)) {
    console.log(`  error    duplicate song id "${song.id}" (also ${ids.get(song.id)})`);
    failed = true;
  }
  ids.set(song.id, rel);
}

const indexPath = join(SONGS, 'index.json');
if (!existsSync(indexPath)) {
  console.log('INVALID  index.json is missing');
  failed = true;
} else {
  const index = JSON.parse(readFileSync(indexPath, 'utf8'));
  const listed = [...(index.songs ?? []), ...(index.demo ?? [])];
  for (const f of listed) {
    if (!existsSync(join(SONGS, f))) {
      console.log(`INVALID  index.json lists missing file ${f}`);
      failed = true;
    }
  }
  for (const file of files) {
    const rel = relative(SONGS, file).replaceAll('\\', '/');
    if (!listed.includes(rel)) console.log(`warning  ${rel} is not listed in index.json (it will not appear in the app)`);
  }
}

process.exitCode = failed ? 1 : 0;
