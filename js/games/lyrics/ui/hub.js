// "Les paroles": overview of the singer's lines, grouped by section, with entry points.

import { h, svg } from '../../../ui/h.js';
import { screen, topBar, button, progressBar, notice, levelBars, voiceKey } from '../../../ui/components.js';
import { icons } from '../../../ui/icons.js';
import { t, formatDay } from '../../../i18n/index.js';
import { app } from '../../../app.js';
import { navigate, enc } from '../../../ui/router.js';
import { partName } from '../../../core/song-model.js';
import { peekGameState } from '../../../core/progress.js';
import { getModel } from '../index.js';
import { rules, averageMastery, isDue, effectiveLevel } from '../core/mastery.js';
import { isFinished, isSessionValid } from '../core/session.js';
import { isWholeKnown } from '../../shared/couplet.js';

export function lyricsHubScreen({ id }) {
  const entry = app.entry(id);
  if (!entry) return navigate('/', { replace: true });
  const part = app.partOf(id);
  if (!part) return navigate(`/chant/${enc(id)}/voix`, { replace: true });

  const { song } = entry;
  const model = getModel(song, part);
  const state = peekGameState(app.progress, id, part, 'lyrics');
  const items = state?.items ?? {};
  const today = app.today();
  const base = `#/chant/${enc(id)}/paroles`;
  const ids = model.items.map((l) => l.lineId);
  const inProgress = state?.session && state.session.day === today && !isFinished(state.session) && isSessionValid(state.session, model);

  const header = topBar({ back: `#/chant/${enc(id)}` });
  if (!ids.length) {
    return screen({ voice: voiceKey(song, part), header, children: [h('h1', t('lyrics.title')), notice(t('lyrics.nothing'))] });
  }

  const itemOf = (lineId) => model.script.lines[model.firstIndex.get(lineId)];

  const groupSection = (g) => {
    const lines = g.lines.map((l) => {
      if (l.vocalise) {
        return h('li.line-row.vocalise', h('span.lyric', `(${l.text}…)`), h('span.muted.small', t('lyrics.vocalise')));
      }
      const it = items[l.lineId];
      return h('li', h('a.line-row', { href: `${base}/ligne/${enc(l.lineId)}`, 'aria-label': `${l.text}. ${t('lyrics.lineAction')}` },
        h('span.lyric', l.text),
        h('span.line-meta',
          levelBars(effectiveLevel(it, l)),
          isDue(it, today) ? h('span.tag.tag-due', t('lyrics.due')) : null)));
    });
    const actions = [];
    const work = g.itemIds.length ? button(t('group.work'), { variant: 'secondary', icon: icons.play, href: `${base}/groupe/${enc(g.key)}/travail` }) : null;
    if (g.itemIds.length >= 2) actions.push(button(t('lyrics.group.whole'), { variant: 'ghost', href: `${base}/groupe/${enc(g.key)}/entier` }));
    if (g.itemIds.length) actions.push(button(t('lyrics.group.next'), { variant: 'ghost', href: `${base}/groupe/${enc(g.key)}/suite` }));
    if (g.itemIds.length >= 2) actions.push(button(t('lyrics.group.order'), { variant: 'ghost', href: `${base}/groupe/${enc(g.key)}/ordre` }));
    return h('section.card.group-card',
      h('div.group-head', h('h2', g.label), g.itemIds.length ? h('span.muted.small', t('common.percent', { n: averageMastery(items, g.itemIds) })) : null),
      isWholeKnown(rules, state, g, itemOf) ? h('p.ready.group-known', svg(icons.badge), t('group.known')) : null,
      h('ul.line-list', lines),
      work,
      actions.length ? h('div.group-actions', actions) : null);
  };

  const chain = h('a.card.chain-card', { href: `${base}/chanson` },
    svg(icons.lyrics, 'icon game-icon'),
    h('div',
      h('h2', t('lyrics.chain')),
      h('p.muted', state?.chainDone ? t('lyrics.chain.done', { date: formatDay(state.chainDone) }) : t('lyrics.chain.hint'))),
    svg(state?.chainDone ? icons.check : icons.chevron, 'icon chevron'));

  return screen({
    voice: voiceKey(song, part),
    header,
    hero: [
      h('h1', t('lyrics.title')),
      h('p.lead', `${song.meta.title} · ${partName(song, part)}`),
      progressBar(averageMastery(items, ids), { label: t('game.mastery') }),
    ],
    children: [
      model.script.orderComplete ? null : notice(t('lyrics.orderIncomplete'), { variant: 'warning' }),
      ...model.groups.filter((g) => g.itemIds.length || g.lines.length).map(groupSection),
      chain,
    ].filter(Boolean),
    bottom: h('div.stack',
      button(inProgress ? t('lyrics.session.resume') : t('lyrics.session'), { href: `${base}/seance`, icon: icons.play }),
      h('p.muted.small.center', t('lyrics.session.hint'))),
  });
}
