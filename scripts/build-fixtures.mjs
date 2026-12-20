// Writes the notes of the invented test songs into their song files.
//   node scripts/build-fixtures.mjs
// Songs are invented (words and music): the repository is public, so real sheets never go in.
// Every syllable gets its measure and beat from the notes, and the script fails if a lyric
// line does not use exactly the notes of its measures.

import { readFileSync, writeFileSync } from 'node:fs';
import { parseVoice, parseLyricLine, placeSyllables } from './notation.mjs';

const root = new URL('../', import.meta.url);
const readJson = (p) => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
// Pretty JSON, with small leaf objects (notes, syllables, chords) kept on one line.
const pretty = (data) => JSON.stringify(data, null, 2)
  .replace(/\{\n\s+([^{}[\]]*?)\n\s*\}/g, (_, inner) => `{ ${inner.replace(/,\n\s+/g, ', ')} }`);
const writeJson = (p, data) => writeFileSync(new URL(p, root), `${pretty(data)}\n`);

function timeLookup(song) {
  const sorted = [...song.measures].sort((a, b) => a.number - b.number);
  return (n) => {
    let time = song.attributes?.time ?? { beats: 4, beatType: 4 };
    for (const m of sorted) {
      if (m.number > n) break;
      if (m.time) time = m.time;
    }
    return time;
  };
}

/**
 * Set measure/beat on every syllable of every line, checking that all parts of a track agree.
 * @param {Record<string, Record<number, number>>} holds  lineId → syllable index → notes
 */
function placeAll(song, holds) {
  const timeAt = timeLookup(song);
  const phrases = new Map(song.phrases.map((p) => [p.id, p]));
  const parsed = Object.fromEntries(Object.entries(song.music).map(([id, ms]) => [id, ms]));
  for (const track of song.lyrics.tracks) {
    for (const line of track.lines) {
      const ph = phrases.get(line.phrase);
      const from = line.from ?? ph.firstMeasure;
      const to = line.to ?? ph.lastMeasure;
      delete line.from;
      delete line.to;
      const h = holds[line.id] ?? (line.vocalise ? { 0: Infinity } : {});
      let reference = null;
      for (const part of track.parts) {
        const syl = line.syllables.map((s) => ({ ...s }));
        try {
          placeSyllables(syl, parsed[part], { from, to, timeAt, holds: h });
        } catch (e) {
          throw new Error(`${song.id} line ${line.id} part ${part}: ${e.message}`);
        }
        const key = syl.map((s) => `${s.measure}:${s.beat}`).join(' ');
        if (reference && key !== reference.key) {
          throw new Error(`${song.id} line ${line.id}: parts of track ${track.id} have different rhythms`);
        }
        reference ??= { key, syl };
      }
      line.syllables = reference.syl;
    }
  }
}

function music(voices) {
  return Object.fromEntries(Object.entries(voices).map(([part, [first, src]]) => [part, parseVoice(src, first)]));
}

// ---------------------------------------------------------------------------
// 1. La Lanterne du lac (the demo): F major, 4/4, SATB.

function buildDemo() {
  const path = 'songs/demo/la-lanterne-du-lac.song.json';
  const song = readJson(path);
  song.formatVersion = '1.1';
  song.music = music({
    S: [1, `A4q A4q G4q F4e G4e | A4q Bb4q A4q G4q | F4q G4q A4q Bb4q | A4e G4e F4e G4e A4q G4q |
            A4q C5q C5q Bb4q | A4q G4e F4e G4q G4q | F4e G4e A4q Bb4q C5q | A4e Bb4e C5q Bb4q A4e G4e |
            D5q D5q C5q Bb4q | A4e Bb4e C5e A4e G4q F4q | Bb4q Bb4q A4q G4q | A4q G4q F4q E4q |
            F4q G4e A4e Bb4q C5q | D5q C5q Bb4q A4e G4e | A4e G4e F4q G4q A4e F4e |
            F4q G4q A4q Bb4q | C5q A4e Bb4e A4q G4e F4e | A4h Bb4h | C5h A4h~ | A4w^`],
    A: [1, `F4q F4q E4q C4e D4e | F4q G4q F4q E4q | D4q E4q F4q F4q | F4e E4e D4e E4e F4q E4q |
            F4q A4q A4q G4q | F4q E4e D4e E4q E4q | C4e D4e F4q F4q F4q | F4e G4e A4q G4q F4e E4e |
            F4q F4q F4q F4q | F4e F4e F4e F4e E4q C4q | G4q G4q F4q D4q | F4q E4q D4q C4q |
            D4q E4e F4e F4q A4q | F4q F4q D4q C4e E4e | F4e E4e C4q E4q F4e C4e |
            D4q D4q F4q F4q | F4q F4q E4q C4q | F4h G4h | E4h F4h~ | F4w^`],
    T: [1, `A3w | G3w | R | R | A3w | Bb3h C4h | R | R |
            Bb3q Bb3q A3q Bb3q | C4e C4e A3e C4e C4q A3q | D4q D4q C4q Bb3q | C4q C4q A3q G3q |
            Bb3q Bb3e C4e D4q C4q | D4q C4q Bb3q Bb3e C4e | A3h C4h |
            Bb3q Bb3q C4q D4q | A3q F3e G3e C4q Bb3e A3e | Bb3w | Bb3w | A3w^`],
    B: [1, `F2w | C3w | R | R | F2w | G2h C3h | R | R |
            Bb2q Bb2q Bb2q Bb2q | F2e F2e F2e F2e C3q F2q | G2q G2q G2q G2q | C3q C3q C3q C3q |
            Bb2q Bb2e Bb2e Bb2q F2q | G2q A2q Bb2q C3e Bb2e | F2w |
            Bb2q Bb2q Bb2q Bb2q | F2q F2e F2e C3q C3e F2e | G2w | C3w | F2w^`],
  });
  placeAll(song, {
    'SA-1': { 3: 2 }, 'SA-v2-1': { 3: 2 },
    'SA-2': { 7: 3 },
    'SA-4': { 9: 2 }, 'SA-v2-4': { 9: 2 },
    'SA-7': { 8: 2 }, 'TB-7': { 8: 2 },
    'SA-8': { 4: 2 },
    'S-9': { 8: 2 }, 'TB-9': { 8: 2 },
  });
  for (const p of song.parts) p.notesChecked = true;
  song.confidence.notes = 1;
  song.confidence.issues = [{ severity: 'info', message: 'Chant inventé pour essayer l’application (paroles et musique).' }];
  writeJson(path, song);
  return song;
}

// ---------------------------------------------------------------------------
// 2. Le Verger sous la neige (tests only). Invented, but built to have the hard features of
// the singer's real pages: piano intro, "ouh" with rit. and fermata, tempo change ♩=100 → 60,
// metre changes 3/4 → 4/4 → 3/4 → 4/4, alto alone while tenors and basses sing other words
// with sixteenth notes, a unison passage, an "Alti" entry with sopranos resting, separate S and
// A staves in a repeated refrain with "2ème fois : à la Coda", a doubtful soprano note,
// highlighter on the soprano line.

function line(id, phrase, src, extra = {}) {
  const { text, syllables } = parseLyricLine(src);
  return { id, phrase, text, ...extra, syllables };
}

function buildVerger() {
  const song = {
    format: 'choir-song',
    formatVersion: '1.1',
    id: 'le-verger-sous-la-neige',
    meta: {
      title: 'Le Verger sous la neige',
      subtitle: 'Chant de test (inventé)',
      composer: null, lyricist: null, arranger: null, publisher: null, copyright: null,
      languages: ['fr'],
      notes: 'Inventé pour tester « Ma partition » : reprend la structure des pages réelles sans leur contenu.',
    },
    source: {
      pages: [
        { index: 1, file: null, printedPageNumber: '1', firstMeasure: 1, lastMeasure: 13, quality: 'good', notes: null },
        { index: 2, file: null, printedPageNumber: '2', firstMeasure: 14, lastMeasure: 19, quality: 'fair', notes: 'Surligneur jaune sur la ligne des sopranos.' },
      ],
      complete: true,
      missing: null,
      transcription: { agent: 'test fixture', date: '2026-12-20', skill: 'choir-sheet-import', skillVersion: '1.0' },
    },
    parts: [
      { id: 'S', name: 'Soprano', kind: 'voice', printedLabel: 'S', range: { low: 'C4', high: 'Eb5' } },
      { id: 'A', name: 'Alto', kind: 'voice', printedLabel: 'A', range: { low: 'C4', high: 'Bb4' } },
      { id: 'T', name: 'Ténor', kind: 'voice', printedLabel: 'T', range: { low: 'Eb3', high: 'D4' } },
      { id: 'B', name: 'Basse', kind: 'voice', printedLabel: 'B', range: { low: 'Eb2', high: 'C3' } },
      { id: 'Pno', name: 'Piano', kind: 'instrument', printedLabel: 'Pno' },
    ],
    attributes: {
      key: { fifths: -3, mode: 'minor', tonic: 'C' },
      time: { beats: 3, beatType: 4 },
      tempo: { bpm: 100, beatUnit: 'quarter', text: '♩ = 100' },
    },
    layout: {
      systems: [
        { id: 'sys1', page: 1, firstMeasure: 1, lastMeasure: 5, staves: [
          { label: 'Pno', clef: 'treble', parts: ['Pno'] },
          { label: 'S A', clef: 'treble', parts: ['S', 'A'] },
          { label: 'T B', clef: 'bass', parts: ['T', 'B'] }] },
        { id: 'sys2', page: 1, firstMeasure: 6, lastMeasure: 9, staves: [
          { label: 'A', clef: 'treble', parts: ['S', 'A'] },
          { label: 'T B', clef: 'bass', parts: ['T', 'B'] }] },
        { id: 'sys3', page: 1, firstMeasure: 10, lastMeasure: 11, staves: [
          { label: 'U', clef: 'treble', parts: ['S', 'A', 'T', 'B'] }] },
        { id: 'sys4', page: 1, firstMeasure: 12, lastMeasure: 13, staves: [
          { label: 'S A', clef: 'treble', parts: ['S', 'A'] },
          { label: 'T B', clef: 'bass', parts: ['T', 'B'] }] },
        { id: 'sys5', page: 2, firstMeasure: 14, lastMeasure: 17, staves: [
          { label: 'S', clef: 'treble', parts: ['S'] },
          { label: 'A', clef: 'treble', parts: ['A'] },
          { label: 'T B', clef: 'bass', parts: ['T', 'B'] }] },
        { id: 'sys6', page: 2, firstMeasure: 18, lastMeasure: 19, staves: [
          { label: 'S A', clef: 'treble', parts: ['S', 'A'] },
          { label: 'T B', clef: 'bass', parts: ['T', 'B'] }] },
      ],
    },
    measures: [
      { number: 1, system: 'sys1', chords: [{ beat: 1, symbol: 'Cm' }], text: ['INTRO'] },
      { number: 2, system: 'sys1', chords: [{ beat: 1, symbol: 'G7' }] },
      { number: 3, system: 'sys1', chords: [{ beat: 1, symbol: 'Cm' }] },
      { number: 4, system: 'sys1', chords: [{ beat: 1, symbol: 'G' }] },
      { number: 5, system: 'sys1', chords: [{ beat: 1, symbol: 'Cm' }], barline: { start: null, end: 'double' } },
      { number: 6, system: 'sys2', time: { beats: 4, beatType: 4 }, tempo: { bpm: 60, beatUnit: 'quarter', text: '♩ = 60' }, chords: [{ beat: 1, symbol: 'Cm' }], text: ['COUPLET'] },
      { number: 7, system: 'sys2', chords: [{ beat: 1, symbol: 'Fm' }, { beat: 3, symbol: 'G' }] },
      { number: 8, system: 'sys2', time: { beats: 3, beatType: 4 }, chords: [{ beat: 1, symbol: 'Cm' }] },
      { number: 9, system: 'sys2', time: { beats: 4, beatType: 4 }, chords: [{ beat: 1, symbol: 'Ab' }, { beat: 3, symbol: 'Eb' }] },
      { number: 10, system: 'sys3', chords: [{ beat: 1, symbol: 'Cm' }], text: ['Tous'] },
      { number: 11, system: 'sys3', chords: [{ beat: 1, symbol: 'Fm' }, { beat: 3, symbol: 'Cm' }] },
      { number: 12, system: 'sys4', chords: [{ beat: 1, symbol: 'Ab' }], text: ['Alti'] },
      { number: 13, system: 'sys4', chords: [{ beat: 1, symbol: 'G' }], barline: { start: null, end: 'double' } },
      { number: 14, system: 'sys5', chords: [{ beat: 1, symbol: 'Eb' }], barline: { start: 'repeat-start', end: 'regular' }, text: ['REFRAIN'] },
      { number: 15, system: 'sys5', chords: [{ beat: 1, symbol: 'Ab' }, { beat: 3, symbol: 'Fm' }] },
      { number: 16, system: 'sys5', chords: [{ beat: 1, symbol: 'Ab' }, { beat: 3, symbol: 'Eb' }],
        navigation: [{ type: 'to-coda', text: '2ème fois : à la CODA', passes: [2], position: 'end' }] },
      { number: 17, system: 'sys5', chords: [{ beat: 1, symbol: 'Fm' }, { beat: 3, symbol: 'G' }], barline: { start: null, end: 'repeat-end' } },
      { number: 18, system: 'sys6', chords: [{ beat: 1, symbol: 'Fm' }, { beat: 3, symbol: 'G' }], text: ['CODA'], navigation: [{ type: 'coda', text: 'CODA', position: 'start' }] },
      { number: 19, system: 'sys6', chords: [{ beat: 1, symbol: 'Cm' }], barline: { start: null, end: 'final' } },
    ],
    sections: [
      { id: 'intro', label: 'Intro', type: 'intro', firstMeasure: 1, lastMeasure: 5 },
      { id: 'couplet', label: 'Couplet', type: 'verse', firstMeasure: 6, lastMeasure: 13 },
      { id: 'refrain', label: 'Refrain', type: 'refrain', firstMeasure: 14, lastMeasure: 17 },
      { id: 'coda', label: 'Coda', type: 'coda', firstMeasure: 18, lastMeasure: 19 },
    ],
    phrases: [
      { id: 'ph1', section: 'intro', label: 'Ouh…', firstMeasure: 3, lastMeasure: 5 },
      { id: 'ph2', section: 'couplet', label: 'Le verger dort…', firstMeasure: 6, lastMeasure: 7 },
      { id: 'ph3', section: 'couplet', label: 'Puis tout se tait…', firstMeasure: 8, lastMeasure: 9 },
      { id: 'ph4', section: 'couplet', label: 'Le vent revient…', firstMeasure: 10, lastMeasure: 11 },
      { id: 'ph5', section: 'couplet', label: 'Et moi…', firstMeasure: 12, lastMeasure: 13 },
      { id: 'ph6', section: 'refrain', label: 'Tombe, tombe…', firstMeasure: 14, lastMeasure: 15 },
      { id: 'ph7', section: 'refrain', label: 'On t’attendait…', firstMeasure: 16, lastMeasure: 17 },
      { id: 'ph8', section: 'coda', label: 'La neige dort…', firstMeasure: 18, lastMeasure: 19 },
    ],
    roadmap: {
      complete: true,
      notes: 'Refrain deux fois ; la 2e fois, à la Coda après la mesure 16.',
      steps: [
        { firstMeasure: 1, lastMeasure: 17, pass: 1, verse: 1 },
        { firstMeasure: 14, lastMeasure: 16, pass: 2, verse: 2 },
        { firstMeasure: 18, lastMeasure: 19, pass: 2, verse: 2 },
      ],
    },
    lyrics: {
      tracks: [
        { id: 'SA', parts: ['S', 'A'], verse: 1, language: 'fr', lines: [
          line('SA-1', 'ph1', 'Ouh_', { vocalise: true }),
          line('SA-3', 'ph3', 'Puis tout se tait sous le ciel gris_'),
          line('SA-8', 'ph8', 'la nei-ge dort_'),
        ] },
        { id: 'A', parts: ['A'], verse: 1, language: 'fr', lines: [
          line('A-2', 'ph2', 'Le ver-ger dort, la nei-ge tom-be dou-ce-ment_'),
          line('A-5', 'ph5', 'Et moi je l’at-tends_'),
          line('A-6', 'ph6', 'Tom-be, nei-ge'),
          line('A-7', 'ph7', 'on t’at-ten-dait de-puis l’é-té_'),
        ] },
        { id: 'A-v2', parts: ['A'], verse: 2, language: 'fr', lines: [
          line('A-v2-6', 'ph6', 'Bril-le, dou-ce'),
          line('A-v2-7', 'ph7', 'puis tout s’é-teint', { to: 16 }),
        ] },
        { id: 'S', parts: ['S'], verse: 1, language: 'fr', lines: [
          line('S-6', 'ph6', 'Tom-be, tom-be sur nos jar-dins'),
          line('S-7', 'ph7', 'on t’at-ten-dait de-puis l’é-té_'),
        ] },
        { id: 'S-v2', parts: ['S'], verse: 2, language: 'fr', lines: [
          line('S-v2-6', 'ph6', 'Bril-le, bril-le dans le ma-tin'),
          line('S-v2-7', 'ph7', 'puis tout s’é-teint', { to: 16 }),
        ] },
        { id: 'U', parts: ['S', 'A', 'T', 'B'], verse: 1, language: 'fr', lines: [
          line('U-4', 'ph4', 'Le vent re-vient du fond des bois_'),
        ] },
        { id: 'TB', parts: ['T', 'B'], verse: 1, language: 'fr', lines: [
          line('TB-1', 'ph1', 'Ouh_', { vocalise: true }),
          line('TB-2', 'ph2', 'Les bran-ches se pen-chent sous le froid_'),
          line('TB-3', 'ph3', 'Puis tout se tait sous le ciel gris_'),
          line('TB-5', 'ph5', 'Ouh_', { vocalise: true }),
          line('TB-6', 'ph6', 'Ouh_', { vocalise: true }),
          line('TB-7', 'ph7', 'on t’at-ten-dait de-puis l’é-té_'),
          line('TB-8', 'ph8', 'la nei-ge dort_'),
        ] },
      ],
    },
    music: music({
      Pno: [1, 'C5q Eb5q G5q | F5q D5q B4q'],
      S: [3, `G4h Ab4q | G4h. | G4h^ rq |
              R | R | re G4e Ab4q G4e F4e | Eb4q F4q G4q F4e Eb4e |
              C5q Bb4q Ab4q G4q | F4q G4q Ab4q G4e F4e | R | R |
              Eb5q. D5e C5q Bb4q | Ab4q G4q F4q? Eb4q | C5e Bb4e Ab4q G4h | F4e G4e Ab4q G4h |
              Ab4q G4q F4h | G4w^`],
      A: [3, `Eb4h F4q | D4h. | Eb4h^ rq |
              C4q Eb4q D4q C4q | Eb4s Eb4s D4s C4s D4e Eb4e D4q C4q | re Eb4e F4q Eb4e D4e | C4q D4q Eb4q D4e C4e |
              C5q Bb4q Ab4q G4q | F4q G4q Ab4q G4e F4e | rq C4e D4e Eb4q F4q | G4h. rq |
              rq re Eb4e D4h | rq re C4e D4h | Eb4e Eb4e F4q Eb4h | D4e Eb4e F4q D4h |
              F4q Eb4q D4h | Eb4w^`],
      T: [3, `C4h C4q | B3h. | C4h^ rq |
              rh rq G3e Ab3s G3s | F3e G3e Ab3e G3e F3q G3q | re C4e C4q B3e B3e | G3q Ab3q Bb3q Ab3e G3e |
              C4q Bb3q Ab3q G3q | F3q G3q Ab3q G3e F3e | C4w | B3h. rq |
              Bb3w | Ab3h C4h | Ab3e Ab3e Ab3q Bb3h | Ab3e Bb3e C4q B3h |
              C4q C4q B3h | C4w^`],
      B: [3, `C3h Ab2q | G2h. | C3h^ rq |
              rh rq C3e C3s C3s | Ab2e G2e F2e Eb2e Ab2q G2q | re C3e F2q G2e G2e | Ab2q Ab2q Eb2q Bb2e Ab2e |
              C3q Bb2q Ab2q G2q | F2q G2q Ab2q G2e F2e | Ab2w | G2h. rq |
              Eb2w | Ab2h F2h | Ab2e Ab2e F2q Eb2h | F2e F2e Ab2q G2h |
              F2q G2q G2h | C3w^`],
    }),
    directions: [
      { type: 'tempo-change', measure: 5, beat: 1, text: 'rit.' },
      { type: 'dynamic', parts: ['A'], measure: 14, beat: 1.5, value: 'p' },
      { type: 'dynamic', measure: 18, beat: 1, value: 'mf' },
    ],
    annotations: [
      { type: 'highlight', color: 'yellow', page: 2, firstMeasure: 14, lastMeasure: 17, parts: ['S'], target: 'lyrics', description: 'Surligneur jaune sur les paroles des sopranos.' },
      { type: 'handwriting', color: 'pencil', page: 1, firstMeasure: 12, lastMeasure: 12, parts: ['S'], target: 'margin', text: 'on attend les altos', description: 'Note au crayon dans la marge.' },
    ],
    hints: { highlightedParts: ['S'], suggestedPart: 'S', notes: 'Surlignage sur la ligne des sopranos.' },
    confidence: {
      overall: 0.8, lyrics: 0.95, structure: 0.9, notes: 0.7,
      issues: [
        { severity: 'warning', page: 2, measure: 15, parts: ['S'], message: 'Tête de note sous le surligneur : hauteur incertaine.' },
        { severity: 'info', message: 'Chant inventé pour les tests.' },
      ],
    },
  };

  // Phrase ph2 starts at measure 6 for the altos; the soprano rests there.
  placeAll(song, {
    'SA-3': { 7: 2 }, 'TB-3': { 7: 2 },
    'A-2': {},
    'U-4': { 7: 2 },
  });
  writeJson('test/fixtures/le-verger-sous-la-neige.song.json', song);
  return song;
}

buildDemo();
buildVerger();
console.log('fixtures written');
