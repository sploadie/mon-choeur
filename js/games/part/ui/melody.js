// The phrase as a picture: one bar per note (higher = higher pitch, longer = longer note) and
// the words underneath, the note and syllable being sung lit up during playback.

import { h } from '../../../ui/h.js';

const NS = 'http://www.w3.org/2000/svg';
const W = 1000;
const H = 220;
const PAD = 14;

function el(tag, attrs) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

/** The words of a phrase as syllable spans (hyphenated parts joined). */
export function sungLine(item) {
  if (item.vocalise) return { node: h('p.sung-line.vocalise', `(${item.text}…)`), spans: [] };
  const spans = [];
  const p = h('p.sung-line');
  // Punctuation is in the line text, not in the syllables: put it back after each word.
  const words = item.text.split(/\s+/);
  const ends = item.syllables.filter((s) => s.syllabic !== 'begin' && s.syllabic !== 'middle').length;
  let w = 0;
  item.syllables.forEach((s, i) => {
    const joined = s.syllabic === 'begin' || s.syllabic === 'middle';
    let text = s.text;
    if (!joined && ends === words.length) {
      const punct = words[w++].match(/[^\p{L}\p{N}’']+$/u)?.[0] ?? '';
      if (!text.endsWith(punct)) text += punct;
    }
    const span = h('span.syl', text);
    spans.push(span);
    p.append(span);
    if (!joined && i < item.syllables.length - 1) p.append(' ');
  });
  return { node: p, spans };
}

/**
 * @param {object} item     a phrase item (notes, syllables, startQ, endQ)
 * @param {object} [o]
 * @param {object[]} [o.notes]   notes to draw instead of item.notes
 * @param {boolean} [o.words=true]
 * @param {(i: number) => void} [o.onSelect]  makes the notes touchable (fixing notes)
 * @param {boolean} [o.showDoubt]  outline doubtful notes
 * @param {string} [o.voice]      a voiceKey, when the picture is of another voice than hers
 */
export function melodyView(item, { notes = item.notes, words = true, onSelect = null, showDoubt = false, voice = null } = {}) {
  const midis = notes.map((n) => n.midi);
  let low = Math.min(...midis);
  let high = Math.max(...midis);
  if (high - low < 7) {
    const mid = (high + low) / 2;
    low = Math.floor(mid - 3.5);
    high = Math.ceil(mid + 3.5);
  }
  const rows = high - low + 1;
  const rowH = (H - 2 * PAD) / rows;
  const span = Math.max(0.25, item.endQ - item.startQ);
  const svgEl = el('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', class: 'melody-svg', 'aria-hidden': 'true', focusable: 'false' });
  const bars = notes.map((n) => {
    const x = PAD + ((Math.max(n.startQ, item.startQ) - item.startQ) / span) * (W - 2 * PAD);
    const w = Math.max(10, ((Math.min(n.endQ, item.endQ) - Math.max(n.startQ, item.startQ)) / span) * (W - 2 * PAD) - 6);
    const y = PAD + (high - n.midi) * rowH;
    const cls = `bar${n.altered ? ' altered' : ''}${showDoubt && n.doubtful ? ' doubt' : ''}`;
    const r = el('rect', { x, y, width: w, height: Math.max(8, rowH * 0.8), rx: 7, class: cls });
    svgEl.append(r);
    return { r, x };
  }).map(({ r, x }, i, all) => {
    if (onSelect) {
      // A full-height touch zone per note, as wide as the gap to the next one.
      const right = i + 1 < all.length ? all[i + 1].x : W - PAD;
      const hit = el('rect', { x: x - 3, y: 0, width: Math.max(14, right - x), height: H, class: 'hit' });
      hit.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        onSelect(i);
      });
      svgEl.append(hit);
    }
    return r;
  });
  if (onSelect) svgEl.classList.add('selectable');
  const words$ = words ? sungLine(item) : { node: null, spans: [] };
  const root = h('div.melody', { 'data-voice': voice }, svgEl, words$.node);

  let lastNote = -1;
  let lastSyl = -1;
  /** writtenSeconds: position in the song, or null when stopped. */
  function update(sec) {
    let ni = -1;
    if (sec != null) ni = notes.findIndex((n) => n.start <= sec && sec < n.end);
    if (ni !== lastNote) {
      if (lastNote >= 0) bars[lastNote]?.classList.remove('on');
      if (ni >= 0) bars[ni].classList.add('on');
      lastNote = ni;
    }
    let si = -1;
    if (sec != null) {
      item.syllables.forEach((s, k) => {
        if (s.start != null && s.start <= sec + 0.02) si = k;
      });
      const lastEnd = notes.at(-1)?.end ?? 0;
      if (sec >= lastEnd) si = -1;
    }
    if (si !== lastSyl) {
      words$.spans.forEach((sp, k) => sp.classList.toggle('on', k === si));
      lastSyl = si;
    }
  }
  let selected = -1;
  /** Outline note i as the selected one (-1: none). */
  function select(i) {
    if (selected >= 0) bars[selected]?.classList.remove('sel');
    selected = i;
    if (i >= 0) bars[i]?.classList.add('sel');
  }
  return { node: root, update, select, spans: words$.spans };
}
