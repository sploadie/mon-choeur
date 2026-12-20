// Fixing notes read from a photo. Pure functions on the song JSON: each returns a new song and
// leaves the one it was given untouched, so cached models rebuild from the new object.

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const FRENCH = { C: 'Do', D: 'Ré', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };
const FRENCH_ACC = { '': '', n: '', '#': '♯', '##': '♯♯', b: '♭', bb: '♭♭' };

export const LOWEST = 12; // C0, the format's lowest pitch
export const HIGHEST = 119; // B8

/** 63 -> "Eb4" in a flat key, "D#4" otherwise. */
export function midiToPitch(midi, fifths = 0) {
  const m = Math.min(HIGHEST, Math.max(LOWEST, Math.round(midi)));
  const names = fifths < 0 ? FLAT_NAMES : SHARP_NAMES;
  return `${names[m % 12]}${Math.floor(m / 12) - 1}`;
}

/** "Eb4" -> "Mi♭" (no octave: the picture shows how high it is). */
export function frenchName(pitch) {
  const m = /^([A-G])(##|#|bb|b|n)?-?\d$/.exec(String(pitch ?? ''));
  return m ? FRENCH[m[1]] + FRENCH_ACC[m[2] ?? ''] : '?';
}

const clone = (song) => structuredClone(song);
const measuresOf = (song, partId) => song.music?.[partId] ?? [];

function eventAt(song, partId, ref) {
  return measuresOf(song, partId).find((pm) => pm.measure === ref.measure)?.events?.[ref.index] ?? null;
}

function markSure(ev) {
  if (ev.type === 'note') ev.confidence = 1;
  delete ev.uncertain;
}

/**
 * Give a played note a new pitch. `refs` are the written events it comes from (several when
 * tied), all changed together. The changed note counts as checked.
 */
export function setNotePitch(song, partId, refs, midi, fifths = 0) {
  const out = clone(song);
  const pitch = midiToPitch(midi, fifths);
  for (const ref of refs) {
    const ev = eventAt(out, partId, ref);
    if (!ev || ev.type !== 'note') continue;
    ev.pitch = pitch;
    markSure(ev);
  }
  return out;
}

/**
 * "Cette phrase est juste": her events in these measures count as checked, and her voice is
 * taken out of warnings about those measures (a warning left with no voice becomes info).
 */
export function confirmMeasures(song, partId, measures) {
  const out = clone(song);
  const set = new Set(measures);
  for (const pm of measuresOf(out, partId)) {
    if (!set.has(pm.measure)) continue;
    delete pm.uncertain;
    for (const ev of pm.events ?? []) markSure(ev);
  }
  const allParts = (out.parts ?? []).map((p) => p.id);
  for (const issue of out.confidence?.issues ?? []) {
    if (issue.severity !== 'warning' && issue.severity !== 'error') continue;
    if (issue.measure == null || !set.has(issue.measure)) continue;
    const concerned = issue.parts?.length ? issue.parts : allParts;
    if (!concerned.includes(partId)) continue;
    const rest = concerned.filter((p) => p !== partId);
    if (rest.length) {
      issue.parts = rest;
    } else {
      issue.severity = 'info';
      issue.message = `${issue.message} (vérifié)`;
    }
  }
  return out;
}

/** Measures a phrase item covers: its own range plus any note that starts before it (pickup). */
export function itemMeasures(item) {
  const set = new Set();
  for (let m = item.measures[0]; m <= item.measures[1]; m++) set.add(m);
  for (const n of item.notes) for (const r of n.refs ?? []) set.add(r.measure);
  return [...set].sort((a, b) => a - b);
}

/** Her voice's notes were checked by a person (or not). */
export function setPartChecked(song, partId, checked = true) {
  const out = clone(song);
  const part = (out.parts ?? []).find((p) => p.id === partId);
  if (part) part.notesChecked = checked;
  return out;
}
