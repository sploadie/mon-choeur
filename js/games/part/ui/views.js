// One view per "Ma partition" exercise. A view returns { body: Node[], action: Node } and calls
// done(result) once: { stars } for objective exercises, { grade, stars } for self-graded ones.

import { h, replace } from '../../../ui/h.js';
import { button, flash, notice } from '../../../ui/components.js';
import { icons } from '../../../ui/icons.js';
import { t } from '../../../i18n/index.js';
import { audio, TIMBRES } from '../../../music/player.js';
import { starsFromGrade, starsFromMistakes } from '../../shared/ladder.js';
import { mixVoices } from '../core/model.js';
import { scoreTaps } from '../core/exercises.js';
import { melodyView, sungLine } from './melody.js';

const LISTEN_SPEED = 0.85;

function once(fn) {
  let called = false;
  return (...args) => {
    if (called) return;
    called = true;
    fn(...args);
  };
}

export function measuresLabel(item) {
  const [a, b] = item.measures;
  return t('part.measures', { n: b - a + 1, a, b });
}

function intro(titleKey, helpKey, item) {
  return [
    h('p.ex-kicker', t(titleKey), h('span.ex-measures', ` · ${measuresLabel(item)}`)),
    h('h1.ex-help', t(helpKey)),
  ];
}

/** Voices for the player, with her timbre. */
function voicesFor(model, preset, custom = null) {
  return mixVoices(model, preset, custom).map((v) => ({ ...v, timbre: v.mine ? TIMBRES.mine : TIMBRES.other }));
}

/**
 * Play a phrase. Resolves true at the natural end, false if stopped or if sound failed.
 * @param {object} o  { lead, preset, custom, speed, countIn, onTick, notes (replace her notes) }
 */
export async function playPhrase(model, item, o = {}) {
  const ok = await audio.unlock();
  if (!ok) return { ok: false };
  let voices = voicesFor(model, o.preset ?? 'focus', o.custom);
  if (o.notes) {
    voices = voices.map((v) => (v.mine ? { ...v, notes: o.notes } : v));
  }
  const handle = audio.play({
    perf: model.perf,
    startQ: o.lead ? item.leadStartQ : item.startQ,
    endQ: o.endQ ?? item.endQ,
    voices,
    speed: o.speed ?? 1,
    countIn: !!o.countIn,
    onTick: o.onTick,
  });
  if (!handle) return { ok: false };
  o.onStart?.(handle);
  const finished = await handle.done;
  return { ok: true, finished, handle };
}

function soundProblem(slot) {
  slot.replaceChildren(notice(t('part.noSound'), { variant: 'warning' }));
}

function gradeButtons(finish) {
  return h('div.grades',
    h('p.grade-question', t('ex.grade.question')),
    button(t('ex.grade.knew'), { variant: 'success', icon: icons.check, onClick: () => finish({ grade: 'knew', stars: starsFromGrade('knew') }) }),
    button(t('ex.grade.almost'), { variant: 'secondary', onClick: () => finish({ grade: 'almost', stars: starsFromGrade('almost') }) }),
    button(t('ex.grade.notyet'), { variant: 'secondary', onClick: () => finish({ grade: 'notyet', stars: starsFromGrade('notyet') }) }));
}

/** A play button that shows "playing…" with a stop button while it plays. */
function playButton(label, run, { icon = icons.play, variant = 'primary' } = {}) {
  const slot = h('div.play-slot');
  const idle = () => replace(slot, button(label, { icon, variant, onClick: go }));
  async function go() {
    replace(slot, h('div.playing', h('span.playing-dot', { 'aria-hidden': 'true' }), h('span', t('pex.playing')),
      button(t('pex.stop'), { variant: 'ghost', onClick: () => audio.stop() })));
    await run();
    if (slot.isConnected) idle();
  }
  idle();
  return slot;
}

// --- Écouter -----------------------------------------------------------------------

function listen(ex, done, model) {
  const { item } = ex;
  const melody = melodyView(item);
  const slot = h('div.action-slot');
  const finish = once(done);
  const run = async () => {
    const r = await playPhrase(model, item, { lead: true, speed: LISTEN_SPEED, onTick: melody.update });
    if (!r.ok) return soundProblem(slot);
    if (r.finished) {
      replace(slot,
        button(t('pex.listen.done'), { icon: icons.check, onClick: () => finish({ stars: 3 }) }),
        playButton(t('pex.listen.again'), run, { variant: 'secondary' }));
    }
    return undefined;
  };
  replace(slot, playButton(t('pex.listen.play'), run));
  return { body: [...intro('pex.listen.title', 'pex.listen.help', item), melody.node, h('p.muted.small', t('part.silent'))], action: slot };
}

// --- Ma première note ----------------------------------------------------------------

function firstNote(ex, done, model) {
  const { item } = ex;
  const finish = once(done);
  let mistakes = 0;
  let selected = null;
  const feedback = h('p.ex-feedback', { role: 'status' });
  const firstWord = (item.text.split(/\s+/)[0] ?? '').replace(/[^\p{L}\p{N}’']+$/u, '');

  const playIntro = () => playPhrase(model, item, {
    lead: true, endQ: item.startQ > item.leadStartQ ? item.startQ : item.startQ + 2, preset: 'without-mine',
  });

  const validate = button(t('pex.firstnote.validate'), { icon: icons.check, disabled: true, onClick: check });
  const choiceButtons = ex.choices.map((midi, i) => {
    const key = i === 0 ? 'pex.firstnote.low' : i === ex.choices.length - 1 ? 'pex.firstnote.high' : 'pex.firstnote.mid';
    const b = h('button.choice.note-choice', { type: 'button', 'aria-pressed': 'false', 'aria-label': t('pex.firstnote.choice', { n: i + 1 }) + ', ' + t(key) },
      h('span.note-icon', { 'aria-hidden': 'true' }, '♪'), h('span', t(key)));
    b.style.setProperty('--lift', `${i * 0.6}rem`);
    b.addEventListener('click', async () => {
      if (b.disabled) return;
      selected = midi;
      choiceButtons.forEach((x) => {
        x.classList.toggle('selected', x === b);
        x.setAttribute('aria-pressed', String(x === b));
      });
      validate.disabled = false;
      if (await audio.unlock()) audio.playNote(midi);
    });
    return b;
  });

  async function check() {
    if (selected == null) return;
    const b = choiceButtons[ex.choices.indexOf(selected)];
    if (selected === ex.answer) {
      b.classList.add('correct');
      choiceButtons.forEach((x) => { x.disabled = true; });
      validate.disabled = true;
      // Hear the lead-in into the right note.
      await playPhrase(model, item, { lead: true, endQ: Math.min(item.endQ, item.notes[0].endQ), preset: 'focus' });
      finish({ stars: starsFromMistakes(mistakes) });
      return;
    }
    mistakes++;
    flash(b, 'shake');
    b.classList.remove('selected');
    b.classList.add('wrong');
    b.disabled = true;
    selected = null;
    validate.disabled = true;
    feedback.textContent = t('pex.firstnote.wrong');
  }

  const body = [
    ...intro('pex.firstnote.title', 'pex.firstnote.help', item),
    h('p.lyric', t('pex.firstnote.word', { w: firstWord })),
    playButton(t('pex.firstnote.intro'), playIntro, { variant: 'secondary' }),
    h('p.muted.small', t('pex.firstnote.pick')),
    h('div.choices.note-choices', choiceButtons),
    feedback,
  ];
  return { body, action: h('div.action-slot', validate) };
}

// --- Taper le rythme -----------------------------------------------------------------

function rhythm(ex, done, model) {
  const { item } = ex;
  const finish = once(done);
  const line = sungLine(item);
  const slot = h('div.action-slot');
  const result = h('p.ex-feedback', { role: 'status' });

  async function start() {
    const taps = [];
    let handle = null;
    const pad = h('button.tap-pad', { type: 'button' }, t('pex.rhythm.tap'));
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      taps.push(audio.now());
      flash(pad, 'tapped');
    });
    replace(slot, pad);
    const r = await playPhrase(model, item, {
      countIn: true, speed: LISTEN_SPEED, preset: 'focus',
      onStart: (hd) => { handle = hd; },
    });
    if (!r.ok) return soundProblem(slot);
    if (!r.finished) return replace(slot, button(t('pex.rhythm.start'), { icon: icons.play, onClick: start }));
    const s0 = model.perf.seconds(item.startQ);
    const onsets = ex.onsets.map((w) => handle.startAt + (w - s0) / LISTEN_SPEED);
    const score = scoreTaps(onsets, taps);
    const sylWithNote = item.syllables.map((s, k) => ({ s, k })).filter(({ s }) => s.noteIndex >= 0);
    sylWithNote.forEach(({ k }, j) => line.spans[k]?.classList.add(score.marks[j] ? 'hit' : 'miss'));
    result.textContent = t('pex.rhythm.result', { n: score.hits, total: score.total });
    replace(slot);
    finish({ stars: score.stars });
    return undefined;
  }

  replace(slot, button(t('pex.rhythm.start'), { icon: icons.play, onClick: start }));
  return { body: [...intro('pex.rhythm.title', 'pex.rhythm.help', item), line.node, result], action: slot };
}

// --- Quelle est la bonne ? ------------------------------------------------------------

function compare(ex, done, model) {
  const { item } = ex;
  const finish = once(done);
  let mistakes = 0;
  const feedback = h('p.ex-feedback', { role: 'status' });
  const letters = ['A', 'B'];
  const play = (k) => () => playPhrase(model, item, { notes: ex.versions[k], preset: 'only-mine', speed: 0.9 });
  const players = h('div.compare-play', letters.map((v, k) => playButton(t('pex.compare.play', { v }), play(k), { variant: 'secondary' })));
  const picks = letters.map((v, k) => {
    const b = button(t('pex.compare.pick', { v }), {
      onClick: () => {
        if (k === ex.right) {
          b.classList.add('correct');
          picks.forEach((x) => { x.disabled = true; });
          setTimeout(() => finish({ stars: mistakes ? 1 : 3 }), 400);
        } else {
          mistakes++;
          flash(b, 'shake');
          b.disabled = true;
          feedback.textContent = t('pex.compare.wrong');
        }
      },
    });
    return b;
  });
  const words = sungLine(item);
  return {
    body: [...intro('pex.compare.title', 'pex.compare.help', item), words.node, players, h('p.grade-question', t('pex.compare.which')), feedback],
    action: h('div.action-slot.two-picks', picks),
  };
}

// --- Chanter avec ---------------------------------------------------------------------

function singalong(ex, done, model) {
  const { item } = ex;
  const finish = once(done);
  const melody = melodyView(item);
  const slot = h('div.action-slot');
  const run = async () => {
    for (let k = 0; k < 2; k++) {
      const r = await playPhrase(model, item, { lead: k === 0, onTick: melody.update });
      if (!r.ok) return soundProblem(slot);
      if (!r.finished) return undefined;
    }
    replace(slot, gradeButtons(finish));
    slot.querySelector('button')?.focus();
    return undefined;
  };
  replace(slot, playButton(t('pex.singalong.play'), run));
  return { body: [...intro('pex.singalong.title', 'pex.singalong.help', item), melody.node], action: slot };
}

// --- De mémoire -----------------------------------------------------------------------

function memory(ex, done, model) {
  const { item } = ex;
  const finish = once(done);
  const words = sungLine(item);
  const slot = h('div.action-slot');
  const answer = melodyView(item, { words: false });
  answer.node.hidden = true;
  const run = async () => {
    const r = await playPhrase(model, item, { lead: true, preset: 'without-mine' });
    if (!r.ok) return soundProblem(slot);
    if (!r.finished) return undefined;
    replace(slot,
      playButton(t('pex.memory.answer'), async () => {
        answer.node.hidden = false;
        await playPhrase(model, item, { preset: 'only-mine', onTick: answer.update });
        replace(slot, gradeButtons(finish));
      }, { variant: 'primary' }));
    return undefined;
  };
  replace(slot, playButton(t('pex.memory.play'), run));
  return { body: [...intro('pex.memory.title', 'pex.memory.help', item), words.node, answer.node], action: slot };
}

export function partExerciseView(ex, done, model) {
  switch (ex.type) {
    case 'listen': return listen(ex, done, model);
    case 'firstnote': return firstNote(ex, done, model);
    case 'rhythm': return rhythm(ex, done, model);
    case 'compare': return compare(ex, done, model);
    case 'singalong': return singalong(ex, done, model);
    case 'memory': return memory(ex, done, model);
    default: throw new Error(`unknown exercise ${ex.type}`);
  }
}

// --- The whole couplet ----------------------------------------------------------------

/** Her phrases as a list; the one being sung lights up. */
export function phraseList(items) {
  const lines = items.map((it) => ({ it, el: h('li.player-line', it.vocalise ? `(${it.text}…)` : it.text) }));
  let current = null;
  const update = (sec) => {
    const now = sec == null ? null : lines.find((l) => sec >= l.it.notes[0].start && sec < l.it.notes.at(-1).end) ?? null;
    if (now === current) return;
    current?.el.classList.remove('on');
    now?.el.classList.add('on');
    // Follow the music inside the list only, without moving the page.
    if (now) list.scrollTo?.({ top: now.el.offsetTop - list.offsetTop - list.clientHeight / 3, behavior: 'smooth' });
    current = now;
  };
  const list = h('ol.player-lines', lines.map((l) => l.el));
  return { node: list, update };
}

const WHOLE_STEPS = [
  { key: 'listen', preset: 'focus' },
  { key: 'with', preset: 'focus' },
  { key: 'without', preset: 'without-mine' },
];

/** Listen, sing with her voice, sing without it. ex: { runs, groupLabel } */
export function wholeView(ex, done, model) {
  const finish = once(done);
  const list = phraseList(ex.runs.flatMap((r) => r.items));
  const stepEl = h('span.ex-measures');
  const help = h('h1.ex-help');
  const slot = h('div.action-slot');
  let step = 0;

  const show = () => {
    const s = WHOLE_STEPS[step];
    stepEl.textContent = ` · ${t('pex.whole.step', { i: step + 1, n: WHOLE_STEPS.length })}`;
    help.textContent = t(`pex.whole.${s.key}.help`);
    const run = async () => {
      // A second ending is not next to the rest in time: one stretch after the other.
      for (const r of ex.runs) {
        const res = await playPhrase(model, r, { lead: true, preset: s.preset, onTick: list.update });
        if (!res.ok) return soundProblem(slot);
        if (!res.finished) {
          list.update(null);
          return undefined;
        }
      }
      list.update(null);
      if (step < WHOLE_STEPS.length - 1) next();
      else replace(slot, gradeButtons(finish), playButton(t('pex.whole.again'), run, { variant: 'secondary' }));
      return undefined;
    };
    replace(slot, h('div.stack',
      playButton(t(`pex.whole.${s.key}.play`), run),
      step < WHOLE_STEPS.length - 1 ? button(t('pex.whole.skip'), { variant: 'secondary', onClick: () => { audio.stop(); next(); } }) : null));
  };
  const next = () => {
    step++;
    list.update(null);
    list.node.scrollTop = 0;
    show();
  };
  show();
  return {
    body: [h('p.ex-kicker', t('pex.whole.title'), stepEl), help, h('p.group-label', ex.groupLabel), list.node],
    action: slot,
  };
}
