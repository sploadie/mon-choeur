import { shareFile } from '../share.js';
import { h } from '../h.js';
import { screen, topBar, button, filePicker, confirmDialog, toast, notice } from '../components.js';
import { icons } from '../icons.js';
import { t } from '../../i18n/index.js';
import { app } from '../../app.js';
import { refresh } from '../router.js';
import { TEXT_SCALES, THEMES } from '../../core/progress.js';
import { APP_VERSION } from '../../version.js';

const titles = (songs) => songs.map((s) => `« ${s.meta.title} »`).join(', ');

/** Import a file of one or several songs. */
async function importSongs(text) {
  let parsed;
  try {
    parsed = app.parseImport(text);
  } catch (e) {
    toast(t(`settings.error.${e.code ?? 'not-a-song'}`, { detail: e.detail ?? '' }), 'error');
    return;
  }
  const { added, replaced, rejected } = parsed;
  let songs = [...added, ...replaced];
  if (replaced.length) {
    const several = songs.length > 1;
    const ok = await confirmDialog({
      title: t('settings.import.replace.title', { n: replaced.length }),
      text: t('settings.import.replace.text', { n: replaced.length, titles: titles(replaced) }),
      confirmLabel: t('settings.import.replace.ok'),
      ...(several ? { cancelLabel: t('settings.import.replace.keep') } : {}),
    });
    if (!ok) songs = added; // the songs she already has stay as they are
    if (!songs.length) return;
  }
  if (!await app.commitImport(songs)) {
    toast(t('settings.error.storage'), 'error');
    return;
  }
  const ok = t('settings.import.ok', { n: songs.length, title: songs[0].meta.title });
  if (rejected.length) toast(`${ok} ${t('settings.import.rejected', { n: rejected.length })}`, 'error');
  else toast(ok, 'success');
  refresh();
}

async function saveBackup() {
  const text = app.backupText();
  const name = `mon-choeur-sauvegarde-${app.today()}.json`;
  if (await shareFile(name, text)) toast(t('settings.backup.ok'), 'success');
}

async function restoreBackup(text) {
  const ok = await confirmDialog({ title: t('settings.restore.title'), text: t('settings.restore.text') });
  if (!ok) return;
  try {
    await app.restore(text);
    toast(t('settings.restore.ok'), 'success');
    refresh();
  } catch {
    toast(t('settings.restore.error'), 'error');
  }
}

async function checkForUpdate() {
  const reg = await navigator.serviceWorker?.getRegistration?.();
  if (!reg) {
    toast(t('settings.update.done'));
    return;
  }
  await reg.update();
  if (reg.waiting) {
    reg.waiting.postMessage('skip-waiting');
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  } else {
    toast(t('settings.update.done'));
  }
}

export function settingsScreen() {
  const scale = app.progress.settings.textScale ?? 1;
  const sizeButtons = h('div.segmented', { role: 'radiogroup', 'aria-label': t('settings.text') },
    TEXT_SCALES.map((s) => h('button.segment', {
      type: 'button',
      role: 'radio',
      'aria-checked': String(s === scale),
      onClick: () => {
        app.progress.settings.textScale = s;
        app.save();
        app.applyTextScale();
        refresh();
      },
    }, h('span.segment-sample', { style: { fontSize: `${s * 1.1}rem` } }, 'Aa'), h('span', t(`settings.text.${s}`)))));

  const theme = app.progress.settings.theme ?? 'auto';
  const themeButtons = h('div.segmented', { role: 'radiogroup', 'aria-label': t('settings.theme') },
    THEMES.map((v) => h('button.segment', {
      type: 'button',
      role: 'radio',
      'aria-checked': String(v === theme),
      onClick: () => {
        app.progress.settings.theme = v;
        app.save();
        app.applyTheme();
        refresh();
      },
    }, t(`settings.theme.${v}`))));

  // With no other song the demo is always listed (the home screen is never empty),
  // so the switch is shown on and locked, with the reason under it.
  const demoOnly = !(app.library?.entries ?? []).some((e) => e.origin !== 'demo');
  const demoToggle = h('div',
    h('label.toggle',
      h('input', {
        type: 'checkbox',
        checked: demoOnly || !!app.progress.settings.showDemo,
        disabled: demoOnly,
        'aria-describedby': demoOnly ? 'demo-help' : null,
        onChange: async (e) => {
          app.progress.settings.showDemo = e.target.checked;
          app.save();
          await app.reloadLibrary();
        },
      }),
      h('span', t('settings.demo'))),
    demoOnly ? h('p.muted.small', { id: 'demo-help' }, t('settings.demo.only')) : null);

  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone;

  return screen({
    header: topBar({ back: '#/' }),
    children: [
      h('h1', t('settings.title')),
      h('section.section', h('h2.section-title', t('settings.text')), sizeButtons),
      h('section.section',
        h('h2.section-title', t('settings.theme')),
        themeButtons,
        h('p.muted.small', t('settings.theme.help'))),
      h('section.section',
        h('h2.section-title', t('settings.songs')),
        filePicker(t('settings.import'), importSongs),
        h('p.muted.small', t('settings.import.help'))),
      h('section.section',
        h('h2.section-title', t('settings.progress')),
        app.persisted === true ? notice(t('settings.persist.yes'), { icon: icons.check, variant: 'success' })
          : notice(t('settings.persist.no'), { variant: 'warning' }),
        button(t('settings.backup'), { variant: 'secondary', icon: icons.download, onClick: saveBackup }),
        h('p.muted.small', t('settings.backup.help')),
        filePicker(t('settings.restore'), restoreBackup)),
      h('section.section',
        h('h2.section-title', t('settings.about')),
        standalone ? null : notice(t('settings.install')),
        demoToggle,
        button(t('settings.update'), { variant: 'secondary', icon: icons.refresh, onClick: checkForUpdate }),
        h('p.muted.small', t('settings.version', { v: APP_VERSION }))),
    ],
  });
}
