#!/usr/bin/env node
// Validator for choir-song JSON files (format 1.x). No dependencies, Node >= 18.
//
//   node validate-song.mjs <file.song.json> [more files...] [--json]
//
// A file may also hold several songs (a `choir-songs` bundle, *.songs.json): each one is checked.
// Exit code 0 = no errors (warnings allowed), 1 = errors found, 2 = usage / unreadable file.
// Also usable as a module: import { validateSong, loadSchema } from './validate-song.mjs'.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

export const SUPPORTED_MAJOR = 1;

const HERE = dirname(fileURLToPath(import.meta.url));
const DEFAULT_SCHEMA_PATH = join(HERE, '..', 'reference', 'song.schema.json');

export function loadSchema(path = DEFAULT_SCHEMA_PATH) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

// ---------------------------------------------------------------------------
// Minimal JSON Schema interpreter (only the keywords the song schema uses).
// Unknown properties (additionalProperties: false) are reported as warnings so
// that files written for a newer minor version still load.

const ANNOTATION_KEYWORDS = new Set(['$schema', '$id', '$defs', 'title', 'description', 'examples']);
const SUPPORTED_KEYWORDS = new Set([
  '$ref', 'type', 'enum', 'const', 'required', 'properties', 'additionalProperties',
  'items', 'pattern', 'minimum', 'maximum', 'minItems', 'minLength',
]);

function typeOf(v) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  return typeof v; // 'object' | 'string' | 'number' | 'boolean'
}

function matchesType(v, t) {
  if (t === 'integer') return Number.isInteger(v);
  if (t === 'number') return typeof v === 'number' && Number.isFinite(v);
  return typeOf(v) === t;
}

function resolveRef(root, ref) {
  if (!ref.startsWith('#/')) throw new Error(`Unsupported $ref ${ref}`);
  return ref.slice(2).split('/').reduce((node, key) => {
    if (node == null || !(key in node)) throw new Error(`Unresolvable $ref ${ref}`);
    return node[key];
  }, root);
}

function checkSchema(value, schema, path, root, report) {
  for (const k of Object.keys(schema)) {
    if (!SUPPORTED_KEYWORDS.has(k) && !ANNOTATION_KEYWORDS.has(k)) {
      throw new Error(`Schema uses unsupported keyword "${k}" (at ${path}); extend validate-song.mjs first`);
    }
  }
  if (schema.$ref) return checkSchema(value, resolveRef(root, schema.$ref), path, root, report);

  if ('const' in schema && value !== schema.const) {
    return report.error(path, `must be ${JSON.stringify(schema.const)}`);
  }
  if (schema.enum && !schema.enum.includes(value)) {
    return report.error(path, `must be one of ${schema.enum.map((e) => JSON.stringify(e)).join(', ')} (got ${JSON.stringify(value)})`);
  }
  if (schema.type) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some((t) => matchesType(value, t))) {
      return report.error(path, `must be ${types.join(' or ')} (got ${typeOf(value)})`);
    }
  }
  if (typeof value === 'string') {
    if (schema.minLength != null && value.length < schema.minLength) report.error(path, `must not be empty`);
    if (schema.pattern && !new RegExp(schema.pattern, 'u').test(value)) {
      report.error(path, `"${value}" does not match pattern ${schema.pattern}`);
    }
  }
  if (typeof value === 'number') {
    if (schema.minimum != null && value < schema.minimum) report.error(path, `must be >= ${schema.minimum}`);
    if (schema.maximum != null && value > schema.maximum) report.error(path, `must be <= ${schema.maximum}`);
  }
  if (Array.isArray(value)) {
    if (schema.minItems != null && value.length < schema.minItems) report.error(path, `needs at least ${schema.minItems} item(s)`);
    if (schema.items) value.forEach((item, i) => checkSchema(item, schema.items, `${path}[${i}]`, root, report));
  }
  if (typeOf(value) === 'object') {
    for (const req of schema.required ?? []) {
      if (!(req in value)) report.error(path, `missing required property "${req}"`);
    }
    const props = schema.properties ?? {};
    for (const [k, v] of Object.entries(value)) {
      const childPath = `${path}.${k}`;
      if (k in props) checkSchema(v, props[k], childPath, root, report);
      else if (schema.additionalProperties === false) report.warning(childPath, `unknown property (typo, or field from a newer format version?)`);
      else if (typeOf(schema.additionalProperties) === 'object') checkSchema(v, schema.additionalProperties, childPath, root, report);
    }
  }
}

// ---------------------------------------------------------------------------
// Semantic rules.

const DURATION_QUARTERS = { whole: 4, half: 2, quarter: 1, eighth: 0.5, '16th': 0.25, '32nd': 0.125 };

export function eventQuarters(ev) {
  let q = DURATION_QUARTERS[ev.duration] ?? 0;
  const dots = ev.dots ?? 0;
  q *= 2 - 1 / 2 ** dots;
  if (ev.tuplet) q *= ev.tuplet.normal / ev.tuplet.actual;
  return q;
}

/** Letters and digits only, lower-cased: used to compare syllables with line text. */
export function normalizeLetters(s) {
  return s.normalize('NFC').toLocaleLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

function semanticChecks(song, report) {
  const major = Number(String(song.formatVersion ?? '').split('.')[0]);
  if (major !== SUPPORTED_MAJOR) {
    report.error('$.formatVersion', `unsupported major version ${song.formatVersion} (this validator supports ${SUPPORTED_MAJOR}.x)`);
    return;
  }

  const uniq = (items, label, path) => {
    const seen = new Set();
    (items ?? []).forEach((it, i) => {
      if (it?.id == null) return;
      if (seen.has(it.id)) report.error(`${path}[${i}].id`, `duplicate ${label} id "${it.id}"`);
      seen.add(it.id);
    });
    return seen;
  };

  const partIds = uniq(song.parts, 'part', '$.parts');
  const voiceIds = new Set((song.parts ?? []).filter((p) => p.kind === 'voice').map((p) => p.id));
  const systemIds = uniq(song.layout?.systems, 'system', '$.layout.systems');
  const sectionIds = uniq(song.sections, 'section', '$.sections');
  const phrases = new Map((song.phrases ?? []).map((p) => [p.id, p]));
  uniq(song.phrases, 'phrase', '$.phrases');
  uniq(song.lyrics?.tracks, 'lyric track', '$.lyrics.tracks');
  const pageIndexes = new Set((song.source?.pages ?? []).map((p) => p.index));

  const checkPart = (id, path) => { if (!partIds.has(id)) report.error(path, `unknown part "${id}"`); };

  // Measures: unique, ascending, effective time signature per measure.
  const measureNumbers = new Set();
  const timeAt = new Map();
  let time = song.attributes?.time ?? null;
  let prev = -Infinity;
  (song.measures ?? []).forEach((m, i) => {
    const p = `$.measures[${i}]`;
    if (measureNumbers.has(m.number)) report.error(`${p}.number`, `duplicate measure ${m.number}`);
    if (m.number <= prev) report.warning(`${p}.number`, `measures should be listed in ascending order (${m.number} after ${prev})`);
    prev = Math.max(prev, m.number);
    measureNumbers.add(m.number);
    if (m.system != null && !systemIds.has(m.system)) report.error(`${p}.system`, `unknown system "${m.system}"`);
    if (m.time) time = m.time;
    timeAt.set(m.number, { time, pickup: !!m.pickup });
  });
  const checkMeasure = (n, path, level = 'error') => {
    if (n != null && !measureNumbers.has(n)) report[level](path, `measure ${n} is not listed in $.measures`);
  };
  const checkRange = (obj, path) => {
    checkMeasure(obj.firstMeasure, `${path}.firstMeasure`);
    checkMeasure(obj.lastMeasure, `${path}.lastMeasure`);
    if (obj.firstMeasure != null && obj.lastMeasure != null && obj.firstMeasure > obj.lastMeasure) {
      report.error(path, `firstMeasure ${obj.firstMeasure} is after lastMeasure ${obj.lastMeasure}`);
    }
  };

  (song.source?.pages ?? []).forEach((pg, i) => {
    if (pg.firstMeasure != null || pg.lastMeasure != null) checkRange(pg, `$.source.pages[${i}]`);
  });
  if (song.source && song.source.complete === false && !song.source.missing) {
    report.warning('$.source.missing', 'source is incomplete: say what is missing');
  }

  (song.layout?.systems ?? []).forEach((s, i) => {
    const p = `$.layout.systems[${i}]`;
    checkRange(s, p);
    if (pageIndexes.size && !pageIndexes.has(s.page)) report.error(`${p}.page`, `page ${s.page} is not in $.source.pages`);
    s.staves?.forEach((st, j) => st.parts?.forEach((id, k) => checkPart(id, `${p}.staves[${j}].parts[${k}]`)));
  });

  (song.sections ?? []).forEach((s, i) => checkRange(s, `$.sections[${i}]`));
  (song.phrases ?? []).forEach((ph, i) => {
    const p = `$.phrases[${i}]`;
    checkRange(ph, p);
    if (ph.section != null && !sectionIds.has(ph.section)) report.error(`${p}.section`, `unknown section "${ph.section}"`);
  });
  (song.roadmap?.steps ?? []).forEach((st, i) => checkRange(st, `$.roadmap.steps[${i}]`));

  // Lyrics.
  const lineIds = new Set();
  const partsWithLyrics = new Set();
  (song.lyrics?.tracks ?? []).forEach((tr, ti) => {
    const tp = `$.lyrics.tracks[${ti}]`;
    tr.parts?.forEach((id, k) => { checkPart(id, `${tp}.parts[${k}]`); partsWithLyrics.add(id); });
    let lastMeasure = -Infinity;
    (tr.lines ?? []).forEach((line, li) => {
      const lp = `${tp}.lines[${li}]`;
      if (lineIds.has(line.id)) report.error(`${lp}.id`, `duplicate line id "${line.id}" (line ids are unique across tracks)`);
      lineIds.add(line.id);
      const phrase = phrases.get(line.phrase);
      if (!phrase) report.error(`${lp}.phrase`, `unknown phrase "${line.phrase}"`);
      const syl = line.syllables ?? [];
      syl.forEach((s, si) => {
        const sp = `${lp}.syllables[${si}]`;
        checkMeasure(s.measure, `${sp}.measure`);
        if (s.measure < lastMeasure) report.warning(`${sp}.measure`, `syllable goes back in time (measure ${s.measure} after ${lastMeasure})`);
        lastMeasure = Math.max(lastMeasure, s.measure ?? lastMeasure);
        if (phrase && (s.measure < phrase.firstMeasure || s.measure > phrase.lastMeasure)) {
          report.warning(`${sp}.measure`, `measure ${s.measure} is outside phrase "${phrase.id}" (${phrase.firstMeasure}-${phrase.lastMeasure})`);
        }
        const role = s.syllabic ?? 'single';
        const next = syl[si + 1]?.syllabic ?? 'single';
        if ((role === 'begin' || role === 'middle') && !(next === 'middle' || next === 'end')) {
          report.warning(`${sp}.syllabic`, `"${s.text}" is ${role} but the next syllable is not middle/end`);
        }
      });
      if (syl.length && line.text) {
        const a = normalizeLetters(syl.map((s) => s.text).join(''));
        const b = normalizeLetters(line.text);
        if (a !== b) report.error(`${lp}.text`, `text "${line.text}" does not match its syllables "${syl.map((s) => s.text).join(' ')}"`);
      }
    });
  });
  for (const id of voiceIds) {
    if (!partsWithLyrics.has(id)) report.warning('$.lyrics.tracks', `voice part "${id}" has no lyric track`);
  }

  // Music.
  for (const [partId, measures] of Object.entries(song.music ?? {})) {
    const pp = `$.music.${partId}`;
    checkPart(partId, pp);
    const seen = new Set();
    (measures ?? []).forEach((pm, i) => {
      const mp = `${pp}[${i}]`;
      checkMeasure(pm.measure, `${mp}.measure`);
      if (seen.has(pm.measure)) report.error(`${mp}.measure`, `measure ${pm.measure} appears twice for part ${partId}`);
      seen.add(pm.measure);
      let total = 0;
      let hasMeasureRest = false;
      (pm.events ?? []).forEach((ev, ei) => {
        const ep = `${mp}.events[${ei}]`;
        if (ev.type === 'note' && !ev.pitch) report.error(`${ep}.pitch`, 'a note needs a pitch');
        if (ev.type === 'rest' && ev.pitch) report.error(`${ep}.pitch`, 'a rest has no pitch');
        if (ev.measureRest) hasMeasureRest = true;
        if (!ev.grace) total += eventQuarters(ev);
      });
      const info = timeAt.get(pm.measure);
      if (info?.time && !info.pickup && !hasMeasureRest && pm.events?.length) {
        const expected = (info.time.beats * 4) / info.time.beatType;
        if (Math.abs(total - expected) > 1e-6) {
          report.warning(mp, `events last ${total} quarter(s) but ${info.time.beats}/${info.time.beatType} needs ${expected}`);
        }
      }
    });
  }

  (song.directions ?? []).forEach((d, i) => {
    const p = `$.directions[${i}]`;
    d.parts?.forEach((id, k) => checkPart(id, `${p}.parts[${k}]`));
    checkMeasure(d.measure, `${p}.measure`, 'warning');
    checkMeasure(d.endMeasure, `${p}.endMeasure`, 'warning');
  });
  (song.annotations ?? []).forEach((a, i) => {
    const p = `$.annotations[${i}]`;
    a.parts?.forEach((id, k) => checkPart(id, `${p}.parts[${k}]`));
    checkMeasure(a.firstMeasure, `${p}.firstMeasure`, 'warning');
    checkMeasure(a.lastMeasure, `${p}.lastMeasure`, 'warning');
    if (a.page != null && pageIndexes.size && !pageIndexes.has(a.page)) report.error(`${p}.page`, `page ${a.page} is not in $.source.pages`);
  });
  song.hints?.highlightedParts?.forEach((id, k) => checkPart(id, `$.hints.highlightedParts[${k}]`));
  if (song.hints?.suggestedPart) checkPart(song.hints.suggestedPart, '$.hints.suggestedPart');
  (song.confidence?.issues ?? []).forEach((iss, i) => iss.parts?.forEach((id, k) => checkPart(id, `$.confidence.issues[${i}].parts[${k}]`)));
}

/** Validate a parsed song. Returns { errors: [{path, message}], warnings: [{path, message}] }. */
export function validateSong(song, schema = loadSchema()) {
  const errors = [];
  const warnings = [];
  const report = {
    error: (path, message) => errors.push({ path, message }),
    warning: (path, message) => warnings.push({ path, message }),
  };
  checkSchema(song, schema, '$', schema, report);
  if (typeOf(song) === 'object') semanticChecks(song, report);
  return { errors, warnings };
}

/** The songs of a file holding several (bundle or plain array), or null for any other file. */
export function songsIn(data) {
  if (Array.isArray(data)) return data;
  return data?.format === 'choir-songs' ? data.songs ?? [] : null;
}

/** Validate every song of a bundle. Returns one { id, errors, warnings } per song, problems of the bundle itself first. */
export function validateBundle(data, schema = loadSchema()) {
  const songs = songsIn(data);
  const errors = [];
  if (!Array.isArray(data)) {
    const major = Number.parseInt(String(data.formatVersion ?? ''), 10);
    if (major !== SUPPORTED_MAJOR) errors.push({ path: '$.formatVersion', message: `unsupported version ${data.formatVersion}` });
  }
  if (!Array.isArray(songs) || !songs.length) {
    errors.push({ path: '$.songs', message: 'must be a non-empty array of songs' });
    return [{ id: null, errors, warnings: [] }];
  }
  const seen = new Set();
  const results = songs.map((song, i) => {
    const r = validateSong(song, schema);
    if (seen.has(song?.id)) r.errors.push({ path: '$.id', message: `song id "${song.id}" appears twice in the file` });
    seen.add(song?.id);
    return { id: song?.id ?? `songs[${i}]`, ...r };
  });
  return errors.length ? [{ id: null, errors, warnings: [] }, ...results] : results;
}

// ---------------------------------------------------------------------------
// CLI

function main(argv) {
  const json = argv.includes('--json');
  const files = argv.filter((a) => !a.startsWith('--'));
  if (!files.length) {
    console.error('Usage: node validate-song.mjs <file.song.json> [...] [--json]');
    return 2;
  }
  const schema = loadSchema();
  let exit = 0;
  const results = [];
  for (const file of files) {
    let song;
    try {
      song = JSON.parse(readFileSync(resolve(file), 'utf8'));
    } catch (e) {
      results.push({ file, errors: [{ path: '$', message: `cannot read/parse: ${e.message}` }], warnings: [] });
      exit = Math.max(exit, 2);
      continue;
    }
    for (const r of songsIn(song) ? validateBundle(song, schema) : [validateSong(song, schema)]) {
      const { id, ...found } = r;
      results.push({ file: id ? `${file} → ${id}` : file, ...found });
      if (r.errors.length) exit = Math.max(exit, 1);
    }
  }
  if (json) {
    console.log(JSON.stringify(results, null, 2));
  } else {
    for (const r of results) {
      const status = r.errors.length ? 'INVALID' : 'OK';
      console.log(`${status}  ${r.file}  (${r.errors.length} error(s), ${r.warnings.length} warning(s))`);
      for (const e of r.errors) console.log(`  error    ${e.path}: ${e.message}`);
      for (const w of r.warnings) console.log(`  warning  ${w.path}: ${w.message}`);
    }
  }
  return exit;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
