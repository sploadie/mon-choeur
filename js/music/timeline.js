// A song file as a timed performance: measures in sung order, notes of each part with start
// and end times. Pure (no DOM, no audio): shared by the games and the player.
//
// Positions are in quarter notes ("q") from the start of the performance; times in seconds at
// the written tempo (the player applies the singer's speed on top).

import { toMidi } from './pitch.js';

const QUARTERS = { whole: 4, half: 2, quarter: 1, eighth: 0.5, '16th': 0.25, '32nd': 0.125 };
const UNIT_QUARTERS = { half: 2, quarter: 1, 'dotted-quarter': 1.5, eighth: 0.5 };
const EPS = 1 / 48;
export const DEFAULT_BPM = 80;
const RIT_END = 0.75; // tempo factor reached at the end of a rit./rall.
const FERMATA_HOLD = 2; // a note under a fermata lasts this many times longer
const RIT = /\b(rit|ritard|ritenuto|rall|rallentando|ralentir|cédez|cedez)\b/i;

export function eventQuarters(ev) {
  if (ev.grace) return 0;
  let q = (QUARTERS[ev.duration] ?? 0) * (2 - 1 / 2 ** (ev.dots ?? 0));
  if (ev.tuplet?.actual) q *= (ev.tuplet.normal ?? 2) / ev.tuplet.actual;
  return q;
}

export const isDoubtfulEvent = (ev) => !!ev.uncertain || (typeof ev.confidence === 'number' && ev.confidence < 0.6);

/** Beat number (1-based, in the metre's beat unit) -> quarters from the start of the measure. */
export const beatToQuarters = (beat, time) => ((beat ?? 1) - 1) * (4 / (time?.beatType ?? 4));

function measureInfo(song) {
  const sorted = [...(song.measures ?? [])].sort((a, b) => a.number - b.number);
  const info = new Map();
  let time = song.attributes?.time?.beats ? song.attributes.time : { beats: 4, beatType: 4 };
  let tempo = song.attributes?.tempo?.bpm ? song.attributes.tempo : null;
  for (const m of sorted) {
    if (m.time?.beats) time = m.time;
    if (m.tempo?.bpm) tempo = m.tempo;
    info.set(m.number, { measure: m, time, tempo });
  }
  return { sorted, info };
}

const quarterBpm = (tempo) => (tempo?.bpm ? tempo.bpm * (UNIT_QUARTERS[tempo.beatUnit] ?? 1) : DEFAULT_BPM);

/** Events of each part indexed by measure number. */
function musicIndex(song) {
  const byPart = new Map();
  for (const [part, measures] of Object.entries(song.music ?? {})) {
    byPart.set(part, new Map((measures ?? []).map((pm) => [pm.measure, pm.events ?? []])));
  }
  return byPart;
}

/**
 * @returns {{
 *   instances: {index: number, measure: number, pass: number, verse: number, stepIndex: number,
 *               startQ: number, lengthQ: number, time: object}[],
 *   totalQ: number, seconds: (q: number) => number, duration: number, partIds: string[],
 *   music: Map<string, Map<number, object[]>>, song: object }}
 */
export function buildPerformance(song) {
  const { sorted, info } = measureInfo(song);
  const music = musicIndex(song);

  let steps = (song.roadmap?.steps ?? []).filter((s) => s.firstMeasure <= s.lastMeasure);
  if (!steps.length && sorted.length) {
    steps = [{ firstMeasure: sorted[0].number, lastMeasure: sorted.at(-1).number, pass: 1, verse: 1 }];
  }

  const lengthOf = (n) => {
    const { measure, time } = info.get(n);
    const nominal = (time.beats * 4) / time.beatType;
    if (!measure.pickup) return nominal;
    let longest = 0;
    for (const byMeasure of music.values()) {
      const evs = byMeasure.get(n);
      if (evs) longest = Math.max(longest, evs.reduce((s, e) => s + eventQuarters(e), 0));
    }
    return longest || nominal;
  };

  const instances = [];
  let q = 0;
  steps.forEach((step, stepIndex) => {
    const pass = step.pass ?? 1;
    for (const m of sorted) {
      if (m.number < step.firstMeasure || m.number > step.lastMeasure) continue;
      if (m.ending?.numbers?.length && !m.ending.numbers.includes(pass)) continue;
      const lengthQ = lengthOf(m.number);
      instances.push({
        index: instances.length, measure: m.number, pass, verse: step.verse ?? 1, stepIndex,
        startQ: q, lengthQ, time: info.get(m.number).time, bpm: quarterBpm(info.get(m.number).tempo),
      });
      q += lengthQ;
    }
  });

  const seconds = buildClock(song, instances, music);
  return {
    song, instances, music, totalQ: q, seconds,
    duration: seconds(q),
    partIds: [...music.keys()],
  };
}

/** Piecewise-linear map from quarter position to seconds (tempo, rit., fermatas). */
function buildClock(song, instances, music) {
  // Slow-downs: [startQ, endQ, kind]
  const rits = [];
  for (const d of song.directions ?? []) {
    if (d.type !== 'tempo-change' || !RIT.test(d.text ?? '')) continue;
    instances.forEach((inst, i) => {
      if (inst.measure !== d.measure) return;
      const start = inst.startQ + beatToQuarters(d.beat, inst.time);
      let end = inst.startQ + inst.lengthQ;
      const endMeasure = d.endMeasure ?? d.measure;
      for (let j = i; j < instances.length && instances[j].stepIndex === inst.stepIndex; j++) {
        if (instances[j].measure === endMeasure) {
          end = d.endBeat != null && endMeasure !== d.measure
            ? instances[j].startQ + beatToQuarters(d.endBeat, instances[j].time)
            : instances[j].startQ + instances[j].lengthQ;
          break;
        }
      }
      if (end > start) rits.push([start, end]);
    });
  }
  const fermatas = [];
  for (const byMeasure of music.values()) {
    for (const inst of instances) {
      let q = inst.startQ;
      for (const ev of byMeasure.get(inst.measure) ?? []) {
        const len = eventQuarters(ev);
        if (ev.fermata && len > 0) fermatas.push([q, q + len]);
        q += len;
      }
    }
  }

  const total = instances.length ? instances.at(-1).startQ + instances.at(-1).lengthQ : 0;
  const cuts = new Set([0, total]);
  for (const inst of instances) cuts.add(inst.startQ);
  for (const [a, b] of [...rits, ...fermatas]) {
    cuts.add(a);
    cuts.add(b);
  }
  for (const [a, b] of rits) for (let x = a; x < b; x += 0.125) cuts.add(x);
  const points = [...cuts].filter((x) => x >= 0 && x <= total).sort((a, b) => a - b);

  const bpmAt = (q) => {
    let lo = 0;
    let hi = instances.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (instances[mid].startQ <= q + 1e-9) lo = mid;
      else hi = mid - 1;
    }
    return instances[lo]?.bpm ?? DEFAULT_BPM;
  };
  const factorAt = (q) => {
    let f = 1;
    for (const [a, b] of rits) if (q >= a && q < b) f = Math.min(f, 1 - (1 - RIT_END) * ((q - a) / (b - a)));
    for (const [a, b] of fermatas) if (q >= a && q < b) f = Math.min(f, 1 / FERMATA_HOLD);
    return f;
  };

  const qs = [0];
  const ts = [0];
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (b - a < 1e-9) continue;
    const mid = (a + b) / 2;
    const secPerQ = 60 / (bpmAt(mid) * factorAt(mid));
    qs.push(b);
    ts.push(ts.at(-1) + (b - a) * secPerQ);
  }
  return (q) => {
    if (q <= 0) return 0;
    if (q >= qs.at(-1)) return ts.at(-1) + (q - qs.at(-1)) * (60 / DEFAULT_BPM);
    let lo = 0;
    let hi = qs.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (qs[mid] <= q) lo = mid;
      else hi = mid;
    }
    return ts[lo] + ((q - qs[lo]) / (qs[hi] - qs[lo])) * (ts[hi] - ts[lo]);
  };
}

/**
 * Sounding notes of one part (ties merged), in performance order.
 * @returns {{pitch: string, midi: number, startQ: number, endQ: number, start: number, end: number,
 *            measure: number, instance: number, offsetQ: number, fermata: boolean, doubtful: boolean}[]}
 */
export function partNotes(perf, partId) {
  const byMeasure = perf.music.get(partId);
  if (!byMeasure) return [];
  const notes = [];
  let open = null; // note that a following tie continues
  for (const inst of perf.instances) {
    let q = inst.startQ;
    (byMeasure.get(inst.measure) ?? []).forEach((ev, index) => {
      const len = eventQuarters(ev);
      if (ev.type === 'note' && len > 0) {
        const continues = (ev.tie === 'stop' || ev.tie === 'continue')
          && open && open.pitch === ev.pitch && Math.abs(open.endQ - q) < EPS;
        let current = null;
        if (continues) {
          current = open;
          current.endQ = q + len;
          current.fermata ||= !!ev.fermata;
          current.doubtful ||= isDoubtfulEvent(ev);
          current.refs.push({ measure: inst.measure, index });
        } else {
          const midi = toMidi(ev.pitch);
          if (midi != null) {
            current = {
              pitch: ev.pitch, midi, startQ: q, endQ: q + len, measure: inst.measure, instance: inst.index,
              offsetQ: q - inst.startQ, fermata: !!ev.fermata, doubtful: isDoubtfulEvent(ev),
              refs: [{ measure: inst.measure, index }], // written events this note comes from
            };
            notes.push(current);
          }
        }
        open = ev.tie === 'start' || ev.tie === 'continue' ? current : null;
      } else if (len > 0) {
        open = null;
      }
      q += len;
    });
  }
  for (const n of notes) {
    n.start = perf.seconds(n.startQ);
    n.end = perf.seconds(n.endQ);
  }
  return notes;
}

/** Instances [from, to] (inclusive indexes) where a phrase is sung for the first time, or null. */
export function phraseSpan(perf, phrase, { occurrence = 0 } = {}) {
  let seen = 0;
  for (let i = 0; i < perf.instances.length; i++) {
    if (perf.instances[i].measure !== phrase.firstMeasure) continue;
    let j = i;
    while (j + 1 < perf.instances.length
      && perf.instances[j + 1].measure === perf.instances[j].measure + 1
      && perf.instances[j + 1].measure <= phrase.lastMeasure) j++;
    if (seen++ === occurrence) {
      const a = perf.instances[i];
      const b = perf.instances[j];
      return { from: i, to: j, startQ: a.startQ, endQ: b.startQ + b.lengthQ, start: perf.seconds(a.startQ), end: perf.seconds(b.startQ + b.lengthQ) };
    }
  }
  return null;
}

/** Notes overlapping [startQ, endQ). */
export const notesIn = (notes, startQ, endQ) => notes.filter((n) => n.endQ > startQ + 1e-9 && n.startQ < endQ - 1e-9);

/**
 * Attach a lyric line's syllables to the notes of its span (verse-1 words, first occurrence).
 * Syllables with a beat go to the note starting there; others take the next unused note, held
 * syllables absorbing the extra notes when there are more notes than syllables left.
 * @returns {{text: string, noteIndex: number, start: number, syllabic?: string}[]} noteIndex
 *          into `notes`, -1 when no note was found.
 */
export function attachSyllables(line, notes, perf) {
  const result = [];
  const syl = line?.syllables ?? [];
  let next = 0;
  const instTime = new Map(perf.instances.map((i) => [i.index, i.time]));
  syl.forEach((s, k) => {
    let idx = -1;
    if (s.measure != null && s.beat != null) {
      const at = (n) => n.measure === s.measure && Math.abs(n.offsetQ - beatToQuarters(s.beat, instTime.get(n.instance))) < EPS;
      idx = notes.findIndex((n, i) => i >= next && at(n));
      if (idx < 0) idx = notes.findIndex(at);
    }
    if (idx < 0 && next < notes.length) idx = next;
    if (idx >= 0) {
      next = idx + 1;
      const nextHasBeat = syl[k + 1]?.beat != null;
      if (s.extend && !nextHasBeat) next += Math.max(0, (notes.length - next) - (syl.length - k - 1));
    }
    result.push({ text: s.text, syllabic: s.syllabic, noteIndex: idx, start: idx >= 0 ? notes[idx].start : null });
  });
  return result;
}
