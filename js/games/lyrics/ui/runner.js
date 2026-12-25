// Plays exercises one after another: the daily session, or a single exercise from the hub.

import { h, svg, replace } from '../../../ui/h.js';
import { button, stars, progressBar, notice, ribbons, voiceKey } from '../../../ui/components.js';
import { syncThemeColor } from '../../../ui/theme.js';
import { icons } from '../../../ui/icons.js';
import { t, tList } from '../../../i18n/index.js';
import { app } from '../../../app.js';
import { navigate, enc } from '../../../ui/router.js';
import { gameState, recordPracticeDay, currentStreak } from '../../../core/progress.js';
import { getModel } from '../index.js';
import { createExercise } from '../core/exercises.js';
import {
  applyResult, emptyItem, nextExerciseType, starsFromGrade, averageMastery, isReady,
} from '../core/mastery.js';
import {
  composeSession, advance, isFinished, entrySeed, sessionStars, isSessionValid,
} from '../core/session.js';
import { rules } from '../core/mastery.js';
import { isKnown, applyWhole } from '../../shared/couplet.js';
import { praiseThenNext } from '../../shared/flow.js';
import { makeRng } from '../core/rng.js';
import { exerciseView } from './views.js';

function praise(result) {
  // "We'll see it again later" is only true of a line.
  if (result.grade === 'notyet' && result.type !== 'whole') return t('praise.notyet');
  const list = tList(`praise.${result.stars}`);
  return list[Math.floor(Math.random() * list.length)];
}

function setup(id) {
  const entry = app.entry(id);
  if (!entry) {
    navigate('/', { replace: true });
    return null;
  }
  const part = app.partOf(id);
  if (!part) {
    navigate(`/chant/${enc(id)}/voix`, { replace: true });
    return null;
  }
  const model = getModel(entry.song, part);
  const gs = gameState(app.progress, id, part, 'lyrics');
  gs.items ??= {};
  return { song: entry.song, part, model, gs };
}

/**
 * @param {string} id song id
 * @param {'session'|'group'|'single'} mode  daily session, passes over one couplet, one exercise
 * @param {object|null} single  entry of the single mode, or { groupKey, lineId? } of the group mode:
 *   `lineId` is the line to start from
 */
function runner(id, mode, single = null) {
  const ctx = setup(id);
  if (!ctx) return null;
  const { model, gs } = ctx;
  const hub = `#/chant/${enc(id)}/paroles`;
  const today = app.today();

  const itemOf = (lineId) => model.script.lines[model.firstIndex.get(lineId)];
  const groupOf = (key) => model.groups.find((g) => g.key === key);
  const known = (key) => isKnown(rules, gs.items, groupOf(key)?.itemIds ?? [], itemOf);
  if (single?.lineId) single = { ...single, groupKey: model.groupOf.get(single.lineId) };
  if ((single?.lineId && !single.groupKey) || (single?.groupKey && !groupOf(single.groupKey)?.itemIds.length)) {
    navigate(`/chant/${enc(id)}/paroles`, { replace: true }); // gone after a re-import
    return null;
  }

  const newSession = () => (mode !== 'single'
    ? composeSession({
      model, itemsState: gs.items, wholes: gs.wholes, today, chainDone: gs.chainDone, only: single?.groupKey ?? null, from: single?.lineId ?? null, rng: makeRng(Date.now()),
    })
    : { id: `single-${Date.now()}`, day: today, index: 0, entries: [single], results: [] });

  let session;
  if (mode === 'session' && gs.session && gs.session.day === today && !isFinished(gs.session) && isSessionValid(gs.session, model)) {
    session = gs.session;
  } else {
    session = newSession();
    if (mode === 'session') {
      gs.session = session;
      app.save();
    }
  }

  const root = h('div.screen.runner', { 'data-voice': voiceKey(ctx.song, ctx.part) });

  const topbar = () => {
    const total = session.entries.length;
    const showCount = mode !== 'single' && total > 1 && !isFinished(session);
    return h('header.topbar',
      h('div.topbar-inner',
        h('a.topbar-back', { href: hub, 'aria-label': t('run.quit') }, svg(icons.close), h('span', t('run.quit'))),
        showCount ? h('div.topbar-center.run-progress',
          h('span.small', t('run.progress', { i: Math.min(session.index + 1, total), n: total })),
          h('div.progress-track.thin', h('div.progress-fill', { style: { width: `${(session.index / total) * 100}%` } }))) : null,
        h('span.topbar-spacer')));
  };

  const focusTitle = () => {
    const title = root.querySelector('h1');
    if (title) {
      title.setAttribute('tabindex', '-1');
      title.focus({ preventScroll: true });
    }
    window.scrollTo(0, 0);
  };

  const specFor = (entry) => {
    if (entry.kind === 'item') {
      return { type: nextExerciseType(gs.items[entry.lineId], itemOf(entry.lineId)), lineId: entry.lineId };
    }
    if (entry.type === 'close') {
      const n = groupOf(entry.groupKey).itemIds.length;
      return { type: known(entry.groupKey) ? 'whole' : n >= 3 ? 'order' : 'next', groupKey: entry.groupKey };
    }
    if (entry.kind === 'group') return { type: entry.type, groupKey: entry.groupKey };
    return { type: 'chain' };
  };

  /** "Couplet 1 · phrase 2 sur 4", during a pass. */
  const place = (entry) => (entry.mode === 'pass'
    ? h('p.run-place', t('run.place', { group: groupOf(entry.groupKey).label, i: entry.i, n: entry.n }))
    : null);

  const persist = () => {
    if (mode === 'session') gs.session = session;
    app.save();
  };

  function step() {
    if (isFinished(session)) return showEnd();
    const entry = session.entries[session.index];
    const spec = specFor(entry);
    const ex = createExercise(model, spec, entrySeed(session));
    if (!ex) {
      session = advance(session, null);
      persist();
      return step();
    }
    const main = h('main.content.exercise');
    const bottom = h('div.bottom-inner');
    const view = exerciseView(ex, (result) => onResult(entry, spec, result, main, bottom));
    replace(main, place(entry), ...view.body);
    replace(bottom, view.action);
    root.classList.remove('ended');
    replace(root, topbar(), main, h('div.bottom-bar', bottom));
    syncThemeColor();
    focusTitle();
    return undefined;
  }

  function onResult(entry, spec, result, main, bottom) {
    const full = { ...result, stars: result.stars ?? starsFromGrade(result.grade), type: spec.type };
    if (entry.kind === 'item') {
      gs.items[entry.lineId] = applyResult(gs.items[entry.lineId] ?? emptyItem(), spec.type, full, today);
    } else if (spec.type === 'chain') {
      gs.chainDone = today;
      gs.chainBest = Math.max(gs.chainBest ?? 0, full.stars);
    } else if (spec.type === 'whole') {
      gs.wholes ??= {};
      gs.wholes[entry.groupKey] = applyWhole(gs.wholes[entry.groupKey], result, today);
    } else {
      gs.groupBest ??= {};
      const key = `${entry.groupKey}|${spec.type}`;
      gs.groupBest[key] = Math.max(gs.groupBest[key] ?? 0, full.stars);
    }
    recordPracticeDay(app.progress, today);
    session = advance(session, full);
    persist();

    main.classList.add('answered');
    praiseThenNext({ root, bottom, stars: full.stars, text: praise(full), next: step });
  }

  function showEnd() {
    const ids = model.items.map((l) => l.lineId);
    const mastery = averageMastery(gs.items, ids);
    const ready = isReady(gs.items, ids, gs.chainDone);
    const won = sessionStars(session);
    const streak = currentStreak(app.progress, today);
    const nothing = session.entries.length === 0;
    // Couplets recited in one go, without help, in this very session.
    const nowKnown = session.entries
      .filter((e, i) => session.results[i]?.type === 'whole' && session.results[i].grade === 'knew' && !session.results[i].helped && known(e.groupKey))
      .map((e) => groupOf(e.groupKey));

    const again = () => {
      if (mode === 'session') gs.session = null;
      if (mode === 'group') single = { groupKey: single.groupKey }; // from the first line this time
      session = newSession();
      persist();
      step();
    };

    const body = nothing
      ? [h('h1', t('lyrics.session')), notice(t('run.empty'), { icon: icons.badge, variant: 'success' })]
      : [
        h('div.end-hero', stars(Math.min(3, Math.max(1, Math.round(won / Math.max(1, session.results.filter(Boolean).length)))), 3, { big: true })),
        h('h1.center', mode === 'session' ? t('end.title') : single.groupKey ? t('end.group') : praise({ stars: session.results.at(-1)?.stars ?? 3 })),
        h('p.center.lead', t('end.stars', { n: won })),
        streak > 0 ? h('p.streak.center', svg(icons.flame), t('end.streak', { n: streak })) : null,
        progressBar(mastery, { label: t('game.mastery') }),
        ...nowKnown.map((g) => notice(t('end.known', { group: g.label }), { icon: icons.badge, variant: 'success' })),
        ready ? notice(t('end.ready'), { icon: icons.badge, variant: 'success' }) : null,
      ];

    const actions = mode === 'session'
      ? h('div.stack', nothing ? null : button(t('end.again'), { onClick: again }), button(t('end.back'), { variant: nothing ? 'primary' : 'secondary', href: `#/chant/${enc(id)}` }))
      : h('div.stack',
        button(t('run.again'), { onClick: again }),
        button(t('run.toHub'), { variant: 'secondary', href: hub }));

    root.classList.add('ended');
    replace(root, topbar(), nothing ? null : ribbons(), h('main.content.end', body), h('div.bottom-bar', h('div.bottom-inner', actions)));
    syncThemeColor();
    focusTitle();
  }

  step();
  return root;
}

export const sessionScreen = ({ id }) => runner(id, 'session');
/** A line touched on the hub: her couplet, from that line. */
export const lineScreen = ({ id, lineId }) => runner(id, 'group', { lineId });
const GROUP_ROUTES = { ordre: 'order', suite: 'next', entier: 'whole' };
export const groupScreen = ({ id, gkey, type }) => (type === 'travail'
  ? runner(id, 'group', { groupKey: gkey })
  : runner(id, 'single', { kind: 'group', type: GROUP_ROUTES[type] ?? 'next', groupKey: gkey }));
export const chainScreen = ({ id }) => runner(id, 'single', { kind: 'song', type: 'chain' });
