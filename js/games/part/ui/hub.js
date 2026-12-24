// "Ma partition": her phrases grouped by section, with level dots and entry points.

import { h, svg } from '../../../ui/h.js';
import { screen, topBar, button, progressBar, notice, levelBars, voiceKey } from '../../../ui/components.js';
import { icons } from '../../../ui/icons.js';
import { t } from '../../../i18n/index.js';
import { app } from '../../../app.js';
import { enc } from '../../../ui/router.js';
import { partName } from '../../../core/song-model.js';
import { peekGameState } from '../../../core/progress.js';
import { isDue } from '../../shared/ladder.js';
import { rules } from '../core/exercises.js';
import { itemById } from '../core/model.js';
import { isFinished, isSessionValid } from '../core/session.js';
import { isWholeKnown } from '../../shared/couplet.js';
import { partSetup } from './runner.js';
import { measuresLabel } from './views.js';

export function partHubScreen({ id }) {
  const ctx = partSetup(id);
  if (!ctx) return null;
  const { song, part, model } = ctx;
  const state = peekGameState(app.progress, id, part, 'part');
  const items = state?.items ?? {};
  const today = app.today();
  const base = `#/chant/${enc(id)}/partition`;
  const ids = model.items.map((i) => i.id);
  const inProgress = state?.session && state.session.day === today && !isFinished(state.session) && isSessionValid(state.session, model);

  const groupSection = (g) => h('section.card.group-card',
    h('div.group-head', h('h2', g.label), h('span.muted.small', t('common.percent', { n: rules.averageMastery(items, g.itemIds) }))),
    isWholeKnown(rules, state, g, (pid) => itemById(model, pid)) ? h('p.ready.group-known', svg(icons.badge), t('group.known')) : null,
    h('ul.line-list', g.itemIds.map((pid) => {
      const it = itemById(model, pid);
      const st = items[pid];
      const text = it.vocalise ? `(${it.text}…)` : it.text;
      return h('li', h('a.line-row', { href: `${base}/phrase/${enc(pid)}`, 'aria-label': `${text}. ${t('part.phraseAction')}` },
        h('span.lyric', text),
        h('span.line-meta',
          h('span.muted.small', measuresLabel(it)),
          levelBars(rules.effectiveLevel(st, it), rules.ladder.length),
          it.doubtful ? h('span.tag.tag-doubt', t('part.doubtful')) : null,
          isDue(st, today) ? h('span.tag.tag-due', t('lyrics.due')) : null)));
    })),
    button(t('group.work'), { variant: 'secondary', icon: icons.play, href: `${base}/groupe/${enc(g.key)}/travail` }),
    g.itemIds.length >= 2
      ? h('div.group-actions', button(t('part.group.whole'), { variant: 'ghost', href: `${base}/groupe/${enc(g.key)}/entier` }))
      : null);

  const playerCard = h('a.card.chain-card', { href: `${base}/lecteur` },
    svg(icons.play, 'icon game-icon'),
    h('div', h('h2', t('part.player')), h('p.muted', t('part.player.hint'))),
    svg(icons.chevron, 'icon chevron'));

  return screen({
    voice: voiceKey(song, part),
    header: topBar({ back: `#/chant/${enc(id)}` }),
    hero: [
      h('h1', t('part.title')),
      h('p.lead', `${song.meta.title} · ${partName(song, part)}`),
      progressBar(rules.averageMastery(items, ids), { label: t('game.mastery') }),
    ],
    children: [
      model.needsCheckNotice ? notice(t('part.unchecked'), { variant: 'warning' }) : null,
      model.needsCheckNotice ? button(t('fix.start'), { variant: 'secondary', href: `${base}/corriger` }) : null,
      playerCard,
      ...model.groups.map(groupSection),
    ].filter(Boolean),
    bottom: h('div.stack',
      button(inProgress ? t('part.session.resume') : t('part.session'), { href: `${base}/seance`, icon: icons.play }),
      h('p.muted.small.center', t('part.session.hint'))),
  });
}
