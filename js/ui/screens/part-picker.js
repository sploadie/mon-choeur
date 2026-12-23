import { h, svg } from '../h.js';
import { screen, topBar, button, voiceKey, voiceTile } from '../components.js';
import { icons } from '../icons.js';
import { t } from '../../i18n/index.js';
import { app } from '../../app.js';
import { navigate, enc } from '../router.js';
import { singableParts, suggestedPart } from '../../core/song-model.js';

export function partPickerScreen({ id }) {
  const entry = app.entry(id);
  if (!entry) return navigate('/', { replace: true });
  const { song } = entry;
  const current = app.partOf(id);
  const suggestion = suggestedPart(song);
  let selected = current ?? suggestion;
  const parts = singableParts(song);

  const validate = button(t('voice.validate'), {
    icon: icons.check,
    onClick: () => {
      app.setPart(id, selected);
      navigate(`/chant/${enc(id)}`, { replace: true });
    },
    disabled: !selected,
  });

  const options = parts.map((p) => {
    const opt = h('button.voice-card', {
      type: 'button',
      role: 'radio',
      'aria-checked': String(p.id === selected),
      onClick: () => {
        selected = p.id;
        for (const o of list.children) o.setAttribute('aria-checked', String(o.dataset.part === selected));
        validate.disabled = false;
      },
      dataset: { part: p.id, voice: voiceKey(song, p.id) },
    },
    voiceTile(song, p.id),
    h('span.voice-body',
      h('span.choice-text',
        h('span.choice-title', p.name),
        p.id === suggestion ? h('span.choice-sub', t('voice.suggested')) : null),
      h('span.radio-mark', svg(icons.check))));
    return opt;
  });
  const list = h('div.choice-list', { role: 'radiogroup', 'aria-label': t('voice.title') }, options);

  return screen({
    header: topBar({ back: current ? `#/chant/${enc(id)}` : '#/' }),
    children: [
      h('h1', t('voice.title')),
      h('p.muted.lead', t('voice.subtitle', { title: song.meta.title })),
      list,
      h('p.muted.small', t('voice.note')),
    ],
    bottom: validate,
  });
}
