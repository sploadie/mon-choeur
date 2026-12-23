// Builds the deployable site into _site/: copies only the files the app needs and stamps
// the service worker with a version and the list of files to precache.
//   node scripts/build-site.mjs [version]
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { execSync } from 'node:child_process';

const OUT = '_site';
const INCLUDE = ['index.html', 'manifest.webmanifest', 'sw.js', 'css', 'fonts', 'js', 'icons', 'songs'];

function gitVersion() {
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return 'local';
  }
}

const version = process.argv[2] ?? process.env.SITE_VERSION ?? `${new Date().toISOString().slice(0, 10)}-${gitVersion()}`;

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
for (const item of INCLUDE) cpSync(item, join(OUT, item), { recursive: true });

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

// Precache the app shell; song files are fetched network-first at runtime (but the
// bundled ones are precached too, so the app works offline on first install).
const assets = ['./', ...walk(OUT)
  .map((p) => relative(OUT, p).replaceAll('\\', '/'))
  .filter((p) => p !== 'sw.js')
  .map((p) => `./${p}`)];

const swPath = join(OUT, 'sw.js');
const sw = readFileSync(swPath, 'utf8')
  .replace(`const VERSION = 'dev';`, `const VERSION = ${JSON.stringify(version)};`)
  .replace('const ASSETS = [];', `const ASSETS = ${JSON.stringify(assets, null, 2)};`);
if (!sw.includes(JSON.stringify(version))) throw new Error('sw.js VERSION placeholder not found');
writeFileSync(swPath, sw);

// Expose the version to the app (shown in Réglages).
const versionFile = join(OUT, 'js', 'version.js');
writeFileSync(versionFile, `export const APP_VERSION = ${JSON.stringify(version)};\n`);

console.log(`Built ${OUT}/ version ${version} with ${assets.length} precached files.`);
