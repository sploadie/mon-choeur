// Compact text notation for writing test songs by hand, converted to choir-song `music`
// events and syllable positions. Dev tool only: the app never loads this file.
//
// A voice is measures separated by "|", events separated by spaces:
//   C4q   Eb4e.   F#3h   Bb4e3 (eighth in a triplet)   rq (quarter rest)   R (whole-measure rest)
//   duration letters: w h q e s t (whole … 32nd); "." per dot; "3" = triplet member
//   suffixes: "~" tie to the next note, "^" fermata, "?" uncertain pitch (for doubtful-note tests)
//
// Lyrics: "Au bord de l'eau_ le soir des-cend" → syllables; "-" splits a word, a trailing "_"
// marks a held syllable (extender line). How many notes each syllable takes is given apart
// (`holds`), because two verses can share notes but not melismas.

const DURATIONS = { w: 'whole', h: 'half', q: 'quarter', e: 'eighth', s: '16th', t: '32nd' };
const QUARTERS = { whole: 4, half: 2, quarter: 1, eighth: 0.5, '16th': 0.25, '32nd': 0.125 };
const TOKEN = /^(?:(r)|([A-G](?:##|#|bb|b)?[0-8]))([whqest])(\.{0,2})(3?)([~^?]*)$/;

export function eventQuarters(ev) {
  let q = QUARTERS[ev.duration] * (2 - 1 / 2 ** (ev.dots ?? 0));
  if (ev.tuplet) q *= ev.tuplet.normal / ev.tuplet.actual;
  return q;
}

function parseToken(tok) {
  if (tok === 'R') return { type: 'rest', duration: 'whole', measureRest: true };
  const m = TOKEN.exec(tok);
  if (!m) throw new Error(`bad token "${tok}"`);
  const [, rest, pitch, d, dots, triplet, flags] = m;
  const ev = rest ? { type: 'rest', duration: DURATIONS[d] } : { type: 'note', pitch, duration: DURATIONS[d] };
  if (dots) ev.dots = dots.length;
  if (triplet) ev.tuplet = { actual: 3, normal: 2 };
  if (flags.includes('^')) ev.fermata = true;
  if (flags.includes('~')) ev.tie = 'start';
  if (flags.includes('?')) {
    ev.confidence = 0.4;
    ev.uncertain = 'pitch hard to read (test data)';
  }
  return ev;
}

/**
 * @param {string} src     "A4q A4q G4q F4e G4e | ..."
 * @param {number} first   number of the first measure
 * @returns {{measure: number, events: object[]}[]}
 */
export function parseVoice(src, first = 1) {
  const measures = src.split('|').map((chunk, i) => ({
    measure: first + i,
    events: chunk.trim().split(/\s+/).filter(Boolean).map(parseToken),
  }));
  // Resolve ties: the note after a "~" note continues it (same pitch required).
  const notes = measures.flatMap((m) => m.events.filter((e) => e.type === 'note'));
  for (let i = 0; i < notes.length; i++) {
    const n = notes[i];
    if (n.tie !== 'start' && n.tie !== 'continue') continue;
    const next = notes[i + 1];
    if (!next || next.pitch !== n.pitch) throw new Error(`tie from ${n.pitch} has no matching next note`);
    next.tie = next.tie === 'start' ? 'continue' : 'stop';
  }
  return measures;
}

/** "Au bord de l'eau_ le soir des-cend" → { text, syllables } (no positions yet). */
export function parseLyricLine(src) {
  const syllables = [];
  const words = [];
  for (const word of src.trim().split(/\s+/)) {
    const parts = word.split('-');
    words.push(parts.join('').replace(/_+$/, ''));
    parts.forEach((p, i) => {
      const s = { text: p.replace(/_+$/, '') };
      if (parts.length > 1) s.syllabic = i === 0 ? 'begin' : i === parts.length - 1 ? 'end' : 'middle';
      if (p.endsWith('_')) s.extend = true;
      syllables.push(s);
    });
  }
  return { text: words.join(' '), syllables };
}

/**
 * Give each syllable its measure and beat from one part's notes.
 * @param {object[]} syllables       mutated in place
 * @param {ReturnType<typeof parseVoice>} measures   that part's measures
 * @param {object} o
 * @param {number} o.from            first measure of the line
 * @param {number} o.to              last measure of the line
 * @param {(m: number) => {beatType: number}} o.timeAt
 * @param {Record<number, number>} [o.holds]  syllable index → number of sounding notes
 *        (default 1; Infinity = every remaining note, for "ouh" lines)
 */
export function placeSyllables(syllables, measures, { from, to, timeAt, holds = {} }) {
  const onsets = [];
  for (const m of measures) {
    if (m.measure < from || m.measure > to) continue;
    let q = 0;
    for (const ev of m.events) {
      if (ev.type === 'note' && ev.tie !== 'stop' && ev.tie !== 'continue') onsets.push({ measure: m.measure, q });
      q += eventQuarters(ev);
    }
  }
  let k = 0;
  syllables.forEach((s, i) => {
    const o = onsets[k];
    if (!o) throw new Error(`not enough notes in measures ${from}-${to} for syllable ${i} "${s.text}"`);
    s.measure = o.measure;
    s.beat = Math.round((1 + (o.q * timeAt(o.measure).beatType) / 4) * 1000) / 1000;
    const hold = holds[i] ?? 1;
    k = hold === Infinity ? onsets.length : k + hold;
  });
  if (k !== onsets.length) {
    throw new Error(`measures ${from}-${to}: ${onsets.length} notes but the syllables use ${k}`);
  }
  return syllables;
}

/** Sum of event lengths per measure, to compare with the time signature. */
export function measureLengths(measures) {
  return measures.map((m) => ({ measure: m.measure, quarters: m.events.reduce((s, e) => s + (e.measureRest ? 0 : eventQuarters(e)), 0), full: m.events.some((e) => e.measureRest) }));
}
