// Practice player: any phrase or the whole song, every voice, her voice in front by default,
// speed, loop and a volume per voice.

import { h, replace } from '../../../ui/h.js';
import { screen, topBar, button, notice } from '../../../ui/components.js';
import { icons } from '../../../ui/icons.js';
import { t } from '../../../i18n/index.js';
import { enc } from '../../../ui/router.js';
import { partName, sectionLabel } from '../../../core/song-model.js';
import { audio, TIMBRES } from '../../../music/player.js';
import { phraseSpan } from '../../../music/timeline.js';
import { mixVoices } from '../core/model.js';
import { partSetup } from './runner.js';
import { melodyView } from './melody.js';
import { measuresLabel } from './views.js';

const SPEEDS = [0.6, 0.7, 0.8, 0.9, 1];
const MIXES = [['focus', 'player.mix.focus'], ['equal', 'player.mix.equal'], ['only-mine', 'player.mix.onlyMine'], ['without-mine', 'player.mix.withoutMine']];

function segmented(name, options, value, onChange) {
  const wrap = h('div.segmented', { role: 'radiogroup', 'aria-label': name });
  const buttons = options.map(([v, label]) => {
    const b = h('button.segment', { type: 'button', role: 'radio', 'aria-checked': String(v === value) }, label);
    b.addEventListener('click', () => {
      buttons.forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      onChange(v);
    });
    return b;
  });
  wrap.append(...buttons);
  return wrap;
}

export function partPlayerScreen({ id }) {
  const ctx = partSetup(id);
  if (!ctx) return null;
  const { song, part, model } = ctx;
  const perf = model.perf;
  const sections = new Map((song.sections ?? []).map((s) => [s.id, s]));

  // What can be played: the whole song, or one phrase (first time it is sung).
  const choices = [{ key: 'all', label: t('player.all'), startQ: 0, endQ: perf.totalQ, item: null }];
  for (const ph of [...(song.phrases ?? [])].sort((a, b) => a.firstMeasure - b.firstMeasure)) {
    const span = phraseSpan(perf, ph);
    if (!span) continue;
    const item = model.items.find((i) => i.id === ph.id) ?? null;
    const label = `${sectionLabel(sections.get(ph.section))} · ${ph.label ?? ph.id}`;
    choices.push({ key: ph.id, label, startQ: item?.leadStartQ ?? span.startQ, endQ: span.endQ, item, measures: [ph.firstMeasure, ph.lastMeasure] });
  }

  const settings = { choice: choices[1] ?? choices[0], speed: 0.8, loop: false, mix: 'focus', custom: {} };
  let playing = false;

  const display = h('div.player-display');
  const lines = model.items.map((it) => ({ it, el: h('li.player-line', it.vocalise ? `(${it.text}…)` : it.text) }));
  let melody = null;

  function renderDisplay() {
    melody = null;
    const c = settings.choice;
    if (c.item) {
      melody = melodyView(c.item);
      replace(display, h('p.muted.small', measuresLabel(c.item)), melody.node);
    } else if (c.key === 'all') {
      replace(display, h('ol.player-lines', lines.map((l) => l.el)));
    } else {
      replace(display, h('p.muted', t('part.measures', { n: c.measures[1] - c.measures[0] + 1, a: c.measures[0], b: c.measures[1] })), notice(t('part.nothing')));
    }
  }

  const onTick = (sec) => {
    melody?.update(sec);
    if (settings.choice.key === 'all') {
      for (const l of lines) {
        const on = sec != null && sec >= l.it.notes[0].start && sec < l.it.notes.at(-1).end;
        l.el.classList.toggle('on', on);
        if (on && !l.el.dataset.seen) {
          l.el.dataset.seen = '1';
          l.el.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
        }
      }
      if (sec == null) lines.forEach((l) => delete l.el.dataset.seen);
    }
  };

  const playSlot = h('div.play-main');
  function renderPlay() {
    replace(playSlot, playing
      ? button(t('player.pause'), { icon: icons.close, variant: 'secondary', onClick: stop })
      : button(t('player.play'), { icon: icons.play, onClick: start }));
  }

  async function start() {
    if (!(await audio.unlock())) {
      replace(playSlot, notice(t('part.noSound'), { variant: 'warning' }), button(t('player.play'), { icon: icons.play, onClick: start }));
      return;
    }
    const c = settings.choice;
    const voices = mixVoices(model, settings.mix, settings.custom)
      .map((v) => ({ ...v, timbre: v.mine ? TIMBRES.mine : TIMBRES.other }));
    const handle = audio.play({ perf, startQ: c.startQ, endQ: c.endQ, voices, speed: settings.speed, loop: settings.loop, onTick });
    if (!handle) return;
    playing = true;
    renderPlay();
    await handle.done;
    if (!settings.loop || !audio.isPlaying()) {
      playing = false;
      onTick(null);
      if (playSlot.isConnected) renderPlay();
    }
  }

  function stop() {
    audio.stop();
    playing = false;
    onTick(null);
    renderPlay();
  }

  const restartIfPlaying = () => {
    if (playing) {
      audio.stop();
      start();
    }
  };

  const select = h('select.big-select', { 'aria-label': t('player.what') },
    choices.map((c) => h('option', { value: c.key, selected: c === settings.choice }, c.label)));
  select.addEventListener('change', () => {
    settings.choice = choices.find((c) => c.key === select.value) ?? choices[0];
    renderDisplay();
    restartIfPlaying();
  });

  const loop = h('input', { type: 'checkbox' });
  loop.addEventListener('change', () => {
    settings.loop = loop.checked;
    restartIfPlaying();
  });

  const voiceIds = perf.partIds;
  const sliders = voiceIds.map((pid) => {
    const preset = mixVoices(model, settings.mix).find((v) => v.partId === pid)?.gain ?? 0.5;
    const input = h('input.volume', { type: 'range', min: 0, max: 100, step: 5, value: Math.round(preset * 100), 'aria-label': t('player.volume', { part: partName(song, pid) }) });
    input.addEventListener('change', () => {
      settings.custom[pid] = Number(input.value) / 100;
      restartIfPlaying();
    });
    return h('label.volume-row',
      h('span', partName(song, pid), pid === part ? h('span.tag', ` ${t('part.mine')}`) : null),
      input);
  });
  const syncSliders = () => {
    const gains = mixVoices(model, settings.mix);
    voiceIds.forEach((pid, k) => { sliders[k].querySelector('input').value = Math.round((gains.find((v) => v.partId === pid)?.gain ?? 0) * 100); });
  };

  renderDisplay();
  renderPlay();

  const children = [
    h('h1', t('player.title')),
    h('p.muted.lead', `${song.meta.title} · ${partName(song, part)}`),
    h('label.field', h('span.field-label', t('player.what')), select),
    display,
    h('section.section',
      h('h2.section-title', t('player.speed')),
      segmented(t('player.speed'), SPEEDS.map((s) => [s, t('player.speed.value', { n: Math.round(s * 100) })]), settings.speed, (v) => {
        settings.speed = v;
        restartIfPlaying();
      })),
    h('label.toggle', loop, h('span', t('player.loop'))),
    h('section.section',
      h('h2.section-title', t('player.mix')),
      segmented(t('player.mix'), MIXES.map(([v, k]) => [v, t(k)]), settings.mix, (v) => {
        settings.mix = v;
        settings.custom = {};
        syncSliders();
        restartIfPlaying();
      }),
      h('details.fine', h('summary', t('player.volume', { part: '' }).trim()), ...sliders)),
  ];

  return screen({
    header: topBar({ back: `#/chant/${enc(id)}/partition` }),
    children,
    bottom: playSlot,
    cls: 'player-screen',
  });
}
