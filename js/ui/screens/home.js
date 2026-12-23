import { h, svg } from '../h.js';
import { screen, topBar, iconLink, progressBar, notice, button, ribbons, voiceKey, voiceTile } from '../components.js';
import { icons } from '../icons.js';
import { t } from '../../i18n/index.js';
import { app } from '../../app.js';
import { enc } from '../router.js';
import { partName } from '../../core/song-model.js';
import { currentStreak, peekGameState } from '../../core/progress.js';
import { lyricsGame } from '../../games/lyrics/index.js';

function songCard({ song, origin }) {
  const part = app.partOf(song.id);
  const state = part ? peekGameState(app.progress, song.id, part, 'lyrics') : null;
  const mastery = part ? lyricsGame.mastery(song, part, state) : 0;
  const ready = part ? lyricsGame.ready(song, part, state) : false;
  const tag = origin === 'demo' ? t('home.demo') : origin === 'imported' ? t('home.imported') : null;
  return h('li',
    h('a.song-card', {
      href: part ? `#/chant/${enc(song.id)}` : `#/chant/${enc(song.id)}/voix`,
      'data-voice': part ? voiceKey(song, part) : 'x',
    },
    voiceTile(song, part),
    h('div.song-body',
      h('h2.song-title', song.meta.title),
      h('p.muted', part ? t('home.part', { part: partName(song, part) }) : t('home.part.none')),
      tag ? h('span.tag', tag) : null,
      ready ? h('p.ready', svg(icons.badge), t('home.ready')) : null,
      part ? progressBar(mastery, { label: t('game.lyrics.title') }) : null)));
}

export function homeScreen() {
  const today = app.today();
  const streak = currentStreak(app.progress, today);
  const { entries, errors } = app.library;
  const realErrors = errors.filter((e) => e.file !== 'songs/index.json' || app.online);

  const children = [h('h1', t('home.title'))];
  if (streak > 0) {
    children.push(h('p.streak', svg(icons.flame), streak === 1 ? t('home.streak.one') : t('home.streak.many', { n: streak })));
  }
  if (!app.online) children.push(notice(t('home.offline')));
  if (realErrors.length) children.push(notice(t('home.loadErrors', { n: realErrors.length }), { variant: 'warning' }));

  if (entries.length) {
    children.push(h('ul.song-list', entries.map(songCard)));
  } else {
    children.push(h('div.empty',
      h('h2', t('home.empty.title')),
      h('p.muted', t('home.empty.text')),
      button(t('settings.import'), { href: '#/reglages', variant: 'secondary', icon: icons.upload })));
  }

  return screen({
    header: topBar({ right: iconLink('#/reglages', icons.gear, t('common.settings')), center: h('span.brand', t('app.name')) }),
    children,
    after: ribbons({ filled: true }),
  });
}
