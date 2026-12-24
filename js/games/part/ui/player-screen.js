// Practice player: any phrase or the whole song, every voice, her voice in front by default,
// speed, loop and a volume per voice. Also where notes read from a photo get fixed
// ("Corriger les notes"): select a note, move it a semitone at a time, confirm the phrase.

import { h, replace } from '../../../ui/h.js';
import { screen, topBar, button, notice, toast, voiceKey, voiceTile } from '../../../ui/components.js';
import { icons } from '../../../ui/icons.js';
import { t } from '../../../i18n/index.js';
import { app } from '../../../app.js';
import { enc } from '../../../ui/router.js';
import { shareFile } from '../../../ui/share.js';
import { partName, sectionLabel } from '../../../core/song-model.js';
import { gameState } from '../../../core/progress.js';
import { audio, TIMBRES } from '../../../music/player.js';
import { phraseSpan } from '../../../music/timeline.js';
import { mixVoices, runsOf } from '../core/model.js';
import {
  setNotePitch, confirmMeasures, itemMeasures, setPartChecked, frenchName, LOWEST, HIGHEST,
} from '../core/edit.js';
import { getPartModel } from '../index.js';
import { partSetup } from './runner.js';
import { melodyView } from './melody.js';
import { measuresLabel, phraseList } from './views.js';

const SPEEDS = [0.6, 0.7, 0.8, 0.9, 1];
const MIXES = [['focus', 'player.mix.focus'], ['equal', 'player.mix.equal'], ['only-mine', 'player.mix.onlyMine'], ['without-mine', 'player.mix.withoutMine']];

function segmented(name, options, value, onChange, cls = '') {
  const wrap = h(`div.segmented${cls}`, { role: 'radiogroup', 'aria-label': name });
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

/**
 * What can be played: the whole song, a whole section, or one phrase (the first time it is sung).
 * `items`: the phrases shown as a list, for the song and the sections.
 */
function buildChoices(song, model) {
  const perf = model.perf;
  const sections = new Map((song.sections ?? []).map((s) => [s.id, s]));
  const choices = [{ key: 'all', label: t('player.all'), startQ: 0, endQ: perf.totalQ, item: null, items: model.items }];
  const wholes = new Map(model.groups.map((g) => [g.sectionId, runsOf(model, g.key).filter((r) => r.items.length > 1)]));
  for (const ph of [...(song.phrases ?? [])].sort((a, b) => a.firstMeasure - b.firstMeasure)) {
    const span = phraseSpan(perf, ph);
    if (!span) continue;
    const sectionId = ph.section ?? null;
    // The section goes before its first phrase.
    (wholes.get(sectionId) ?? []).forEach((r, k) => {
      const section = sectionLabel(sections.get(sectionId));
      choices.push({
        key: `whole:${sectionId}:${k}`, label: k ? t('player.whole.again', { section, n: k + 1 }) : t('player.whole', { section }), startQ: r.leadStartQ, endQ: r.endQ, item: null, items: r.items,
      });
    });
    wholes.delete(sectionId);
    const item = model.items.find((i) => i.id === ph.id) ?? null;
    const label = `${sectionLabel(sections.get(ph.section))} · ${ph.label ?? ph.id}`;
    choices.push({ key: ph.id, label, startQ: item?.leadStartQ ?? span.startQ, endQ: span.endQ, item, measures: [ph.firstMeasure, ph.lastMeasure] });
  }
  return choices;
}

export function partPlayerScreen({ id, fix: fixAtStart = false }) {
  const ctx = partSetup(id);
  if (!ctx) return null;
  const { part } = ctx;
  let { song, model } = ctx;
  let choices = buildChoices(song, model);

  const firstDoubtful = () => model.items.find((i) => i.doubtful) ?? model.items[0];
  const choiceOf = (key) => choices.find((c) => c.key === key) ?? choices[0];
  const startKey = fixAtStart ? firstDoubtful()?.id : (choices.find((c) => !c.items) ?? choices[0]).key;
  const settings = { key: startKey ?? 'all', speed: 0.8, loop: false, mix: 'focus', custom: {} };
  // The voice being fixed: hers by default, or another voice on passages she doesn't sing.
  const fix = { on: fixAtStart && model.items.length > 0, index: 0, undo: [], part };
  let playing = false;

  const display = h('div.player-display');
  const fixToggle = h('div.fix-toggle');
  let list = null;
  let melody = null;

  // --- Playback ---------------------------------------------------------------------

  const onTick = (sec) => {
    melody?.update(sec);
    list?.update(sec);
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
    const c = choiceOf(settings.key);
    // While fixing another voice, that voice is the one in front.
    const front = fix.on && currentItem() ? fixModel() : model;
    const voices = mixVoices(front, settings.mix, settings.custom)
      .map((v) => ({ ...v, timbre: v.mine ? TIMBRES.mine : TIMBRES.other }));
    const handle = audio.play({ perf: model.perf, startQ: c.startQ, endQ: c.endQ, voices, speed: settings.speed, loop: settings.loop, onTick });
    if (!handle) return;
    playing = true;
    renderPlay();
    const finished = await handle.done;
    if (!playing) return; // stopped from this screen
    if (!settings.loop || !finished || !audio.isPlaying()) {
      playing = false;
      onTick(null);
      if (playSlot.isConnected) renderPlay();
    }
  }

  function stop() {
    playing = false;
    audio.stop();
    onTick(null);
    renderPlay();
  }

  const restartIfPlaying = () => {
    if (playing) {
      stop();
      start();
    }
  };

  // --- Fixing notes -----------------------------------------------------------------

  const modelFor = (pid) => getPartModel(song, pid);
  const fixModel = () => modelFor(fix.part);
  const itemFor = (pid, key) => modelFor(pid).items.find((i) => i.id === key) ?? null;
  /** Voices that sing this passage, hers first. */
  const singers = (key) => [part, ...model.perf.partIds.filter((p) => p !== part)].filter((p) => itemFor(p, key));
  const checkedOf = (pid) => {
    const st = gameState(app.progress, id, pid, 'part');
    st.checkedPhrases ??= [];
    return st;
  };
  const currentItem = () => (fix.on ? itemFor(fix.part, settings.key) : choiceOf(settings.key).item);

  /** Keep the chosen voice if it sings here, else hers, else the first voice that does. */
  function chooseFixPart() {
    const who = singers(settings.key);
    if (!who.includes(fix.part)) fix.part = who[0] ?? part;
  }

  async function playNote(midi) {
    if (playing) stop();
    if (await audio.unlock()) audio.playNote(midi, 0.8);
  }

  /** Save the new song, rebuild everything that depends on it, redraw. */
  async function commit(next) {
    await app.saveSong(next);
    song = app.entry(id)?.song ?? next;
    model = getPartModel(song, part);
    choices = buildChoices(song, model);
    renderAll();
  }

  const remember = () => fix.undo.push({ song, part: fix.part, checked: [...checkedOf(fix.part).checkedPhrases] });

  async function move(delta) {
    const item = currentItem();
    const note = item?.notes[fix.index];
    if (!note) return;
    const midi = note.midi + delta;
    if (midi < LOWEST || midi > HIGHEST) return;
    remember();
    playNote(midi);
    await commit(setNotePitch(song, fix.part, note.refs, midi, model.fifths));
  }

  function selectNote(i, { sound = true } = {}) {
    const item = currentItem();
    if (!item) return;
    fix.index = Math.max(0, Math.min(item.notes.length - 1, i));
    renderAll();
    if (sound) playNote(item.notes[fix.index].midi);
  }

  /** The next note to check after the selected one, across phrases (wrapping around). */
  function nextDoubt() {
    const targets = [];
    const fm = fixModel();
    for (const it of fm.items) {
      if (!it.doubtful) continue;
      const own = it.notes.map((n, k) => (n.doubtful ? k : -1)).filter((k) => k >= 0);
      for (const k of own.length ? own : [0]) targets.push({ key: it.id, index: k });
    }
    if (!targets.length) {
      toast(t('fix.noDoubt'), 'success');
      return;
    }
    const order = fm.items.map((i) => i.id);
    const here = order.indexOf(settings.key);
    const after = targets.find((x) => order.indexOf(x.key) > here || (x.key === settings.key && x.index > fix.index));
    const target = after ?? targets[0];
    settings.key = target.key;
    select.value = target.key;
    if (playing) stop();
    selectNote(target.index);
  }

  async function confirmPhrase() {
    const item = currentItem();
    if (!item) return;
    remember();
    const st = checkedOf(fix.part);
    let next = confirmMeasures(song, fix.part, itemMeasures(item));
    if (!st.checkedPhrases.includes(item.id)) st.checkedPhrases.push(item.id);
    if (fixModel().items.every((i) => st.checkedPhrases.includes(i.id))) next = setPartChecked(next, fix.part, true);
    app.save();
    await commit(next);
    toast(t('fix.confirmed'), 'success');
  }

  async function undo() {
    const last = fix.undo.pop();
    if (!last) return;
    checkedOf(last.part).checkedPhrases = last.checked;
    app.save();
    await commit(last.song);
    toast(t('fix.undone'));
  }

  async function exportSong() {
    if (await shareFile(`${song.id}.song.json`, `${JSON.stringify(song, null, 1)}\n`)) toast(t('fix.exported'), 'success');
  }

  function fixPanel(item) {
    const note = item.notes[fix.index];
    const syl = item.syllables.find((s) => s.noteIndex === fix.index);
    const padBtn = (glyph, label, onClick, disabled = false) => {
      const b = h('button.fix-key', { type: 'button', 'aria-label': label, title: label, disabled }, glyph);
      b.addEventListener('click', onClick);
      return b;
    };
    const fm = fixModel();
    const checked = checkedOf(fix.part).checkedPhrases;
    const confirmed = checked.includes(item.id) && !item.doubtful;
    const total = fm.items.length;
    const done = fm.items.filter((i) => checked.includes(i.id)).length;
    const voiceName = partName(song, fix.part);
    return h('div.fix-panel',
      h('p.fix-info', { 'aria-live': 'polite' },
        h('span', t('fix.note', { i: fix.index + 1, n: item.notes.length })),
        syl ? h('span.lyric', ` « ${syl.text} »`) : null,
        h('strong.fix-name', ` ${frenchName(note.pitch)}`),
        note.doubtful ? h('span.tag.tag-doubt', t('fix.doubt')) : null),
      h('div.fix-pad',
        padBtn('◀', t('fix.prev'), () => selectNote(fix.index - 1), fix.index === 0),
        padBtn('▲', t('fix.up'), () => move(1), note.midi >= HIGHEST),
        padBtn('▼', t('fix.down'), () => move(-1), note.midi <= LOWEST),
        padBtn('▶', t('fix.next'), () => selectNote(fix.index + 1), fix.index >= item.notes.length - 1)),
      h('div.fix-row',
        button(t('fix.nextDoubt'), { variant: 'secondary', onClick: nextDoubt }),
        button(t('fix.undo'), { variant: 'secondary', disabled: fix.undo.length === 0, onClick: undo })),
      confirmed
        ? h('p.ready', '✓ ', t('fix.isConfirmed'))
        : button(t('fix.confirm'), { variant: 'success', icon: icons.check, onClick: confirmPhrase }),
      h('p.muted.small', done === total ? t('fix.allChecked', { part: voiceName }) : t('fix.progress', { part: voiceName, n: done, total })),
      h('p.muted.small', t('fix.limit')),
      button(t('fix.export'), { variant: 'ghost', onClick: exportSong }));
  }

  // --- Rendering --------------------------------------------------------------------

  function renderDisplay() {
    melody = null;
    list = null;
    const c = choiceOf(settings.key);
    if (fix.on && !c.items) {
      chooseFixPart();
      const item = itemFor(fix.part, c.key);
      if (!item) {
        replace(display, h('p.muted', t('part.measures', { n: c.measures[1] - c.measures[0] + 1, a: c.measures[0], b: c.measures[1] })), notice(t('fix.nobody')));
        return;
      }
      const who = singers(c.key);
      fix.index = Math.min(fix.index, item.notes.length - 1);
      melody = melodyView(item, { onSelect: (i) => selectNote(i), showDoubt: true, voice: voiceKey(song, fix.part) });
      melody.select(fix.index);
      replace(display,
        h('p.muted.small', measuresLabel(item)),
        who.length > 1 || fix.part !== part
          ? h('div.fix-voice', h('span.field-label', t('fix.voice')),
            segmented(t('fix.voice'), who.map((p) => [p, p === part ? `${partName(song, p)} (${t('part.mine')})` : partName(song, p)]), fix.part, (v) => {
              fix.part = v;
              fix.index = 0;
              if (playing) stop();
              renderAll();
            }, '.pairs'))
          : null,
        h('p.small', t('fix.hint')),
        melody.node,
        fixPanel(item));
    } else if (c.item) {
      melody = melodyView(c.item);
      replace(display, h('p.muted.small', measuresLabel(c.item)), melody.node);
    } else if (c.items) {
      list = phraseList(c.items);
      replace(display, list.node);
    } else {
      replace(display, h('p.muted', t('part.measures', { n: c.measures[1] - c.measures[0] + 1, a: c.measures[0], b: c.measures[1] })), notice(t('part.nothing')));
    }
  }

  function renderFixToggle() {
    replace(fixToggle, model.items.length
      ? button(fix.on ? t('fix.stop') : t('fix.start'), {
        variant: fix.on ? 'secondary' : 'ghost',
        onClick: () => {
          fix.on = !fix.on;
          const c = choiceOf(settings.key);
          if (fix.on && c.items) {
            settings.key = (c.items.find((i) => i.doubtful) ?? (c.key === 'all' ? firstDoubtful() : c.items[0])).id;
            select.value = settings.key;
            fix.part = part;
          }
          fix.index = 0;
          if (playing) stop();
          renderAll();
        },
      })
      : null);
  }

  function renderAll() {
    renderDisplay();
    renderFixToggle();
  }

  const select = h('select.big-select', { 'aria-label': t('player.what') },
    choices.map((c) => h('option', { value: c.key, selected: c.key === settings.key }, c.label)));
  select.addEventListener('change', () => {
    settings.key = select.value;
    fix.index = 0;
    fix.part = part; // a new passage starts on her voice when she sings it
    if (fix.on && choiceOf(settings.key).items) fix.on = false;
    renderAll();
    restartIfPlaying();
  });

  const loop = h('input', { type: 'checkbox' });
  loop.addEventListener('change', () => {
    settings.loop = loop.checked;
    restartIfPlaying();
  });

  const voiceIds = model.perf.partIds;
  const sliders = voiceIds.map((pid) => {
    const preset = mixVoices(model, settings.mix).find((v) => v.partId === pid)?.gain ?? 0.5;
    const input = h('input.volume', { type: 'range', min: 0, max: 100, step: 5, value: Math.round(preset * 100), 'aria-label': t('player.volume', { part: partName(song, pid) }) });
    input.addEventListener('change', () => {
      settings.custom[pid] = Number(input.value) / 100;
      restartIfPlaying();
    });
    return h('label.volume-row',
      voiceTile(song, pid, 'voice-chip'),
      h('span', partName(song, pid), pid === part ? h('span.tag', ` ${t('part.mine')}`) : null),
      input);
  });
  const syncSliders = () => {
    const gains = mixVoices(model, settings.mix);
    voiceIds.forEach((pid, k) => { sliders[k].querySelector('input').value = Math.round((gains.find((v) => v.partId === pid)?.gain ?? 0) * 100); });
  };

  renderAll();
  renderPlay();

  const children = [
    h('h1', t('player.title')),
    h('p.muted.lead', `${song.meta.title} · ${partName(song, part)}`),
    h('label.field', h('span.field-label', t('player.what')), select),
    display,
    fixToggle,
    h('section.section',
      h('h2.section-title', t('player.speed')),
      segmented(t('player.speed'), SPEEDS.map((s) => [s, t('player.speed.value', { n: Math.round(s * 100) })]), settings.speed, (v) => {
        settings.speed = v;
        restartIfPlaying();
      }, '.small-items')),
    h('label.toggle', loop, h('span', t('player.loop'))),
    h('section.section',
      h('h2.section-title', t('player.mix')),
      segmented(t('player.mix'), MIXES.map(([v, k]) => [v, t(k)]), settings.mix, (v) => {
        settings.mix = v;
        settings.custom = {};
        syncSliders();
        restartIfPlaying();
      }, '.pairs'),
      h('details.fine', h('summary', t('player.volume', { part: '' }).trim()), ...sliders)),
  ];

  return screen({
    voice: voiceKey(song, part),
    header: topBar({ back: `#/chant/${enc(id)}/partition` }),
    children,
    bottom: playSlot,
    cls: 'player-screen.plain',
  });
}
