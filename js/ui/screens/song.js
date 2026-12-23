import { h, svg } from '../h.js';
import { screen, topBar, button, progressBar, notice, voiceKey } from '../components.js';
import { icons } from '../icons.js';
import { t } from '../../i18n/index.js';
import { app } from '../../app.js';
import { navigate, enc } from '../router.js';
import { partName, isIncomplete } from '../../core/song-model.js';
import { peekGameState } from '../../core/progress.js';
import { GAMES, isAvailable } from '../../games/registry.js';
import { lyricsGame } from '../../games/lyrics/index.js';

function gameCard(game, index, song, part) {
  const title = `${index + 1} · ${t(game.titleKey)}`;
  if (!isAvailable(game, song, part)) {
    const reason = game.available && game.unavailableKey ? t(game.unavailableKey) : t(game.descKey);
    return h('li', h('div.card.game-card.disabled', { 'aria-disabled': 'true' },
      svg(game.icon, 'icon game-icon'),
      h('div.game-text', h('h3', title, game.available ? null : [' ', h('span.tag', t('common.soon'))]), h('p.muted', reason))));
  }
  const state = peekGameState(app.progress, song.id, part, game.id);
  return h('li', h('a.card.game-card', { href: game.route(song.id) },
    svg(game.icon, 'icon game-icon'),
    h('div.game-text',
      h('h3', title),
      h('p.muted', t(game.descKey)),
      progressBar(game.mastery(song, part, state), { label: t('game.mastery') })),
    svg(icons.chevron, 'icon chevron')));
}

function handwrittenNotes(song) {
  const notes = (song.annotations ?? []).filter((a) => a.type === 'handwriting' && a.text);
  if (!notes.length) return null;
  return h('section.section',
    h('h2.section-title', svg(icons.pencil), t('song.notes.title')),
    h('ul.plain-list', notes.map((a) => h('li',
      h('span.handwriting', `« ${a.text} »`),
      a.firstMeasure != null ? h('span.muted', ` — ${t('song.notes.measure', { n: a.firstMeasure })}`) : null))));
}

export function songScreen({ id }) {
  const entry = app.entry(id);
  if (!entry) return navigate('/', { replace: true });
  const { song } = entry;
  const part = app.partOf(id);
  if (!part) return navigate(`/chant/${enc(id)}/voix`, { replace: true });

  const lyricsState = peekGameState(app.progress, id, part, 'lyrics');
  const started = Object.keys(lyricsState?.items ?? {}).length > 0;
  const ready = lyricsGame.ready(song, part, lyricsState);
  const issues = (song.confidence?.issues ?? []).filter((i) => i.severity !== 'info').length;

  const hero = [
    h('h1', song.meta.title),
    song.meta.subtitle ? h('p.lead', song.meta.subtitle) : null,
    h('p.part-line',
      h('span', t('song.myPart', { part: partName(song, part) })),
      h('a.link', { href: `#/chant/${enc(id)}/voix` }, t('song.changePart'))),
  ];
  const children = [
    ready ? notice(t('song.ready'), { icon: icons.badge, variant: 'success' }) : null,
    isIncomplete(song) ? notice(t('song.incomplete')) : null,
    issues ? notice(t('song.issues', { n: issues }), { variant: 'warning' }) : null,
    h('section.section',
      h('h2.section-title', t('song.games')),
      h('ol.game-list', GAMES.map((g, i) => gameCard(g, i, song, part)))),
    handwrittenNotes(song),
  ];

  return screen({
    voice: voiceKey(song, part),
    header: topBar({ back: '#/' }),
    hero,
    children: children.filter(Boolean),
    bottom: button(started ? t('song.continue') : t('song.start'), { href: lyricsGame.continueRoute(id), icon: icons.play }),
  });
}
