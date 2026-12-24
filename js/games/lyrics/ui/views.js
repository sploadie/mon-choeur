// One view per exercise type. A view returns { body: Node[], action: Node } and calls
// done(result) exactly once: { stars } for objective exercises, { grade } for self-graded.

import { h, replace } from '../../../ui/h.js';
import { button, flash } from '../../../ui/components.js';
import { icons } from '../../../ui/icons.js';
import { t } from '../../../i18n/index.js';
import { normalizeLetters } from '../core/text.js';
import { starsFromMistakes, starsFromGrade } from '../core/mastery.js';

const SUCCESS_DELAY = 550;
const vocal = (text) => `(${text}…)`;

function intro(titleKey, helpKey, extra = null) {
  return [h('p.ex-kicker', t(titleKey)), h('h1.ex-help', t(helpKey)), extra];
}

function context(prev, label = t('ex.before')) {
  if (!prev) return null;
  return h('div.context', h('span.context-label', label), h('p.lyric.faded', prev.vocalise ? vocal(prev.text) : prev.text));
}

/** Stars for exercises made of several questions. */
function starsForQuestions(mistakes, questions) {
  if (mistakes === 0) return 3;
  return mistakes <= Math.max(1, Math.round(questions / 4)) ? 2 : 1;
}

function once(fn) {
  let called = false;
  return (...args) => {
    if (called) return;
    called = true;
    fn(...args);
  };
}

/**
 * Hide lines until the screen needs no scrolling: from the top, then those after `keep`, which
 * always stays. `dots` ("…") stands for the lines hidden above. Call it once the exercise is on
 * the page.
 */
function fitScreen(rows, dots, keep) {
  const tooTall = () => document.documentElement.scrollHeight > window.innerHeight;
  const at = rows.indexOf(keep);
  for (const el of [...rows.slice(0, at), ...rows.slice(at + 1)]) {
    if (!tooTall()) return;
    if (el.hidden) continue;
    el.hidden = true;
    if (rows.indexOf(el) < at) dots.hidden = false;
  }
}

const moreAbove = (hidden) => h('li.lyric.more-above', { 'aria-hidden': 'true', hidden }, '…');

// --- Discover ------------------------------------------------------------------

function discover(ex, done) {
  const dots = moreAbove(!ex.cut);
  const rows = ex.lines.map((l) => h(`li.lyric${l.target ? '.target' : ''}${l.vocalise ? '.vocalise' : ''}`,
    { 'aria-current': l.target ? 'true' : null },
    l.target ? h('span.visually-hidden', t('a11y.target')) : null,
    l.vocalise ? vocal(l.text) : l.text));
  const list = h('ol.lyric-list', dots, rows);
  requestAnimationFrame(() => fitScreen(rows, dots, rows.at(-1)));
  const action = h('div.action-slot', button(t('ex.discover.done'), { icon: icons.check, onClick: () => done({ stars: 3 }) }));
  return { body: [...intro('ex.discover.title', 'ex.discover.help'), h('p.group-label', ex.groupLabel), list], action };
}

// --- Missing word --------------------------------------------------------------

function splitDisplay(display) {
  const m = display.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u);
  return { lead: m[1], core: m[2], trail: m[3] };
}

function missing(ex, done) {
  let q = 0;
  let mistakes = 0;
  const filled = new Set();
  const lineEl = h('p.lyric.big.line-with-blanks');
  const choicesEl = h('div.choices');

  const renderLine = () => replace(lineEl, ex.words.map((w, i) => {
    const qi = ex.questions.findIndex((x) => x.blank === i);
    if (qi < 0 || filled.has(i)) return [h(`span${filled.has(i) ? '.filled' : ''}`, w), ' '];
    const { lead, trail } = splitDisplay(w);
    return [lead, ex.questions[qi].prefix, h(`span.blank${qi === q ? '.current' : ''}`, h('span.visually-hidden', t('a11y.blank'))), trail, ' '];
  }));

  const renderChoices = () => {
    const question = ex.questions[q];
    replace(choicesEl, question.choices.map((c) => {
      const b = h('button.choice', { type: 'button' }, c);
      b.addEventListener('click', () => {
        if (normalizeLetters(c) === normalizeLetters(question.answer)) {
          b.classList.add('correct');
          choicesEl.classList.add('locked');
          filled.add(question.blank);
          q++;
          renderLine();
          setTimeout(() => {
            if (q < ex.questions.length) {
              choicesEl.classList.remove('locked');
              renderLine();
              renderChoices();
            } else {
              finish({ stars: starsFromMistakes(mistakes) });
            }
          }, SUCCESS_DELAY);
        } else {
          mistakes++;
          b.classList.add('wrong');
          b.disabled = true;
          b.setAttribute('aria-label', `${c} : ${t('ex.wrong')}`);
          flash(b, 'shake');
        }
      });
      return b;
    }));
  };

  const finish = once(done);
  renderLine();
  renderChoices();
  return { body: [...intro('ex.missing.title', 'ex.missing.help'), context(ex.prev), lineEl], action: choicesEl };
}

// --- Build the line --------------------------------------------------------------

function build(ex, done) {
  let r = 0;
  let pos = 0;
  let mistakes = 0;
  let wrongStreak = 0;
  const placed = [];
  const assembled = h('p.lyric.big.assembled', { 'aria-live': 'polite' });
  const hint = h('p.hint.muted', { hidden: true }, t('ex.hint'));
  const chips = h('div.chips');
  const finish = once(done);

  const renderAssembled = () => replace(assembled, placed.length
    ? [placed.join(' '), h('span.caret', { 'aria-hidden': 'true' })]
    : h('span.caret', { 'aria-hidden': 'true' }));

  const renderRound = () => {
    const round = ex.rounds[r];
    pos = 0;
    replace(chips, round.order.map((wi) => {
      const word = round.words[wi];
      const chip = h('button.chip', { type: 'button', dataset: { norm: word.norm } }, word.display.replace(/[,.;:!?…»«"]+$/u, '').replace(/^[«"]+/u, ''));
      chip.addEventListener('click', () => {
        const expected = round.words[pos];
        if (word.norm === expected.norm) {
          chip.disabled = true;
          chip.classList.add('used');
          chips.querySelectorAll('.pulse').forEach((c) => c.classList.remove('pulse'));
          hint.hidden = true;
          placed.push(expected.display);
          pos++;
          wrongStreak = 0;
          renderAssembled();
          if (pos === round.words.length) {
            r++;
            if (r < ex.rounds.length) setTimeout(renderRound, 300);
            else setTimeout(() => finish({ stars: starsFromMistakes(mistakes) }), 300);
          }
        } else {
          mistakes++;
          wrongStreak++;
          flash(chip, 'shake');
          if (wrongStreak >= 2) {
            const right = [...chips.querySelectorAll('.chip:not(.used)')].find((c) => c.dataset.norm === expected.norm);
            right?.classList.add('pulse');
            hint.hidden = false;
          }
        }
      });
      return chip;
    }));
  };

  renderAssembled();
  renderRound();
  return { body: [...intro('ex.build.title', 'ex.build.help'), context(ex.prev), assembled, hint], action: chips };
}

// --- Self-graded: first letters / from memory -------------------------------------

function selfGraded(ex, done, { titleKey, helpKey, prompt }) {
  const finish = once(done);
  const reveal = h('div.reveal', { hidden: true }, h('p.lyric.big.revealed', ex.text));
  const slot = h('div.action-slot');
  const grades = () => h('div.grades',
    h('p.grade-question', t('ex.grade.question')),
    button(t('ex.grade.knew'), { variant: 'success', icon: icons.check, onClick: () => finish({ grade: 'knew', stars: starsFromGrade('knew') }) }),
    button(t('ex.grade.almost'), { variant: 'secondary', onClick: () => finish({ grade: 'almost', stars: starsFromGrade('almost') }) }),
    button(t('ex.grade.notyet'), { variant: 'secondary', onClick: () => finish({ grade: 'notyet', stars: starsFromGrade('notyet') }) }));
  replace(slot, button(t('ex.show'), {
    onClick: () => {
      reveal.hidden = false;
      prompt.classList.add('dimmed');
      replace(slot, grades());
      slot.querySelector('button')?.focus();
    },
  }));
  return { body: [...intro(titleKey, helpKey), prompt, reveal], action: slot };
}

function letters(ex, done) {
  const prompt = h('div.prompt', context(ex.prev), h('p.lyric.big.initials', ex.prompt));
  return selfGraded(ex, done, { titleKey: 'ex.letters.title', helpKey: 'ex.letters.help', prompt });
}

function memory(ex, done) {
  const prompt = h('div.prompt',
    ex.prev ? context(ex.prev) : h('p.context-label', t('ex.memory.start', { group: ex.groupLabel })),
    h('div.memory-box', { 'aria-hidden': 'true' }, '…'));
  return selfGraded(ex, done, { titleKey: 'ex.memory.title', helpKey: 'ex.memory.help', prompt });
}

// --- The whole couplet ------------------------------------------------------------

function whole(ex, done) {
  const finish = once(done);
  let helped = false;
  const rows = ex.lines.map((l) => {
    const n = ex.lines.filter((x) => !x.vocalise).indexOf(l) + 1;
    return { l, el: l.vocalise
      ? h('li.lyric.whole-vocalise', vocal(l.text))
      : h('li.lyric.whole-line', { 'aria-label': t('ex.whole.hidden', { n }) }, '…') };
  });
  const hidden = rows.filter((r) => !r.l.vocalise);
  const dots = moreAbove(true);
  const list = h('ol.whole-list', dots, rows.map((r) => r.el));
  // Only the next line to say is waiting; the ones after it would push the button off the screen.
  const hideAfter = (r) => rows.slice(rows.indexOf(r) + 1).forEach((x) => { x.el.hidden = true; });
  hideAfter(hidden[0]);
  const slot = h('div.action-slot');

  const grade = (g) => () => finish({ grade: g, stars: helped && g === 'knew' ? 2 : starsFromGrade(g), helped });
  const grades = () => h('div.grades',
    h('p.grade-question', t('ex.grade.question')),
    button(t('ex.grade.knew'), { variant: 'success', icon: icons.check, onClick: grade('knew') }),
    button(t('ex.grade.almost'), { variant: 'secondary', onClick: grade('almost') }),
    button(t('ex.grade.notyet'), { variant: 'secondary', onClick: grade('notyet') }));

  const letters = button(t('ex.whole.letters'), {
    variant: 'secondary',
    onClick: () => {
      helped = true;
      // The letters of the whole couplet: she reads down to the button.
      for (const r of rows) r.el.hidden = false;
      for (const r of hidden) r.el.textContent = r.l.prompt;
      list.classList.add('with-letters');
      letters.remove();
    },
  });
  let shown = 0;
  const label = h('span', t('ex.whole.first'));
  const show = h('button.btn.btn-primary', { type: 'button' }, label);
  show.addEventListener('click', () => {
    const r = hidden[shown++];
    r.el.hidden = false; // it may have made room for the line before
    r.el.textContent = r.l.text;
    r.el.removeAttribute('aria-label');
    r.el.classList.add('shown');
    letters.remove(); // too late for a hint: she is checking now
    const next = hidden[shown];
    if (next) {
      rows.slice(rows.indexOf(r) + 1, rows.indexOf(next) + 1).forEach((x) => { x.el.hidden = false; });
      hideAfter(next);
    }
    label.textContent = t('ex.whole.next');
    if (shown === hidden.length) {
      replace(slot, grades());
      slot.querySelector('button')?.focus({ preventScroll: true });
    }
    fitScreen(rows.map((x) => x.el), dots, r.el);
    r.el.scrollIntoView?.({ block: 'nearest' });
  });
  replace(slot, h('div.stack', show, letters));
  return { body: [...intro('ex.whole.title', 'ex.whole.help', h('p.group-label', t('ex.whole.count', { group: ex.groupLabel, n: hidden.length }))), list], action: slot };
}

// --- What comes next / whole song -------------------------------------------------

function nextLine(ex, done, { titleKey = 'ex.next.title', counter = false } = {}) {
  let qi = 0;
  let mistakes = 0;
  const finish = once(done);
  const counterEl = counter ? h('p.muted.counter') : null;
  const currentEl = h('div.context.current');
  const choicesEl = h('div.choices.choices-lines');

  const render = () => {
    const q = ex.questions[qi];
    if (counterEl) counterEl.textContent = t('ex.chain.progress', { i: qi + 1, n: ex.questions.length });
    replace(currentEl, q.current == null
      ? h('p.lyric.faded', t('ex.next.start'))
      : [h('span.context-label', t('ex.next.after')), h('p.lyric', q.currentVocalise ? vocal(q.current) : q.current)]);
    choicesEl.classList.remove('locked');
    replace(choicesEl, q.choices.map((c) => {
      const b = h('button.choice.choice-line', { type: 'button' }, c);
      b.addEventListener('click', () => {
        if (normalizeLetters(c) === q.answerNorm) {
          b.classList.add('correct');
          choicesEl.classList.add('locked');
          setTimeout(() => {
            qi++;
            if (qi < ex.questions.length) render();
            else finish({ stars: starsForQuestions(mistakes, ex.questions.length) });
          }, SUCCESS_DELAY);
        } else {
          mistakes++;
          b.classList.add('wrong');
          b.disabled = true;
          flash(b, 'shake');
        }
      });
      return b;
    }));
  };
  render();
  const help = ex.groupLabel ? h('p.group-label', ex.groupLabel) : null;
  return { body: [...intro(titleKey, 'ex.next.help', help), counterEl, currentEl], action: choicesEl };
}

// --- Put the lines in order ---------------------------------------------------------

function order(ex, done) {
  let mistakes = 0;
  let wrongStreak = 0;
  const finish = once(done);
  const hint = h('p.hint.muted', { hidden: true }, t('ex.hint'));
  const placed = [];
  const listEl = h('ol.order-list');
  const choicesEl = h('div.choices.choices-lines');

  const renderList = () => replace(listEl, ex.lines.map((_, i) => (i < placed.length
    ? h('li.lyric.placed', placed[i])
    : h('li.slot', h('span.visually-hidden', t('a11y.slot'))))));

  replace(choicesEl, ex.order.map((li) => {
    const line = ex.lines[li];
    const b = h('button.choice.choice-line', { type: 'button', dataset: { norm: line.norm } }, line.text);
    b.addEventListener('click', () => {
      const expected = ex.lines[placed.length];
      if (line.norm === expected.norm) {
        placed.push(line.text);
        b.classList.add('used');
        b.classList.remove('pulse');
        b.disabled = true;
        hint.hidden = true;
        wrongStreak = 0;
        renderList();
        if (placed.length === ex.lines.length) setTimeout(() => finish({ stars: starsFromMistakes(mistakes) }), 300);
      } else {
        mistakes++;
        wrongStreak++;
        flash(b, 'shake');
        if (wrongStreak >= 2) {
          [...choicesEl.querySelectorAll('.choice:not(.used)')].find((c) => c.dataset.norm === expected.norm)?.classList.add('pulse');
          hint.hidden = false;
        }
      }
    });
    return b;
  }));
  renderList();
  return { body: [...intro('ex.order.title', 'ex.order.help', h('p.group-label', ex.groupLabel)), listEl, hint], action: choicesEl };
}

export function exerciseView(ex, done) {
  switch (ex.type) {
    case 'discover': return discover(ex, done);
    case 'missing': return missing(ex, done);
    case 'build': return build(ex, done);
    case 'letters': return letters(ex, done);
    case 'memory': return memory(ex, done);
    case 'next': return nextLine(ex, done);
    case 'whole': return whole(ex, done);
    case 'chain': return nextLine(ex, done, { titleKey: 'ex.chain.title', counter: true });
    case 'order': return order(ex, done);
    default: throw new Error(`no view for ${ex.type}`);
  }
}
