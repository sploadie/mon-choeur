// Shared building blocks. Every screen = header + main content (+ optional bottom bar).

import { h, svg } from './h.js';
import { icons } from './icons.js';
import { t } from '../i18n/index.js';
import { voiceOf, voiceLabel } from '../core/song-model.js';

/** Value of data-voice, which sets the color of everything inside (css/app.css). */
export function voiceKey(song, partId) {
  return (voiceOf(song, partId) ?? 'x').toLowerCase();
}

/**
 * @param {object} o
 * @param {string|null} [o.voice]  a voiceKey: the screen takes that voice's color
 * @param {Node[]|null} [o.hero]   title block on the voice color, above the children
 * @param {Node|null} [o.after]    full-width decoration under the content
 */
export function screen({ header, children = [], bottom = null, cls = '', voice = null, hero = null, after = null }) {
  return h(`div.screen${cls ? `.${cls}` : ''}`, { 'data-voice': voice },
    header,
    hero
      ? h('main', h('div.hero', h('div.hero-inner', ...hero), heroWave()), h('div.content', ...children))
      : h('main.content', ...children),
    after,
    bottom ? h('div.bottom-bar', h('div.bottom-inner', bottom)) : null);
}

function heroWave() {
  const el = h('div', { html: '<svg class="hero-wave" viewBox="0 0 390 36" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H390V12C300 34 250 -2 170 12S50 34 0 14Z"/></svg>' });
  return el.firstChild;
}

/** Four ribbons, one per voice. `filled`: the last one runs to the bottom of the screen. */
export function ribbons({ filled = false } = {}) {
  const wave = (y) => `M-20 ${y}C70 ${y - 56} 130 ${y + 66} 215 ${y + 16}S330 ${y - 64} 420 ${y - 14}`;
  const lines = ['s', 'a', 't', 'b'].map((v, i) => `<path d="${wave(68 + i * 30)}" fill="none" stroke="var(--voice-${v})" stroke-width="30.5"/>`);
  if (filled) lines.push(`<path d="${wave(158)}V260H-20Z" fill="var(--voice-b)"/>`);
  const el = h('div', { html: `<svg class="ribbons${filled ? ' ribbons-home' : ''}" viewBox="0 0 390 ${filled ? 200 : 216}" preserveAspectRatio="none" aria-hidden="true">${lines.join('')}</svg>` });
  return el.firstChild;
}

/** The part's letter on its color; the four voices together when no part is chosen. */
export function voiceTile(song, partId, cls = 'voice-tile') {
  if (!partId) {
    return h(`span.${cls}.all`, { 'aria-hidden': 'true' }, ['S', 'A', 'T', 'B'].map((v) => h('span', { 'data-voice': v.toLowerCase() }, v)));
  }
  const label = voiceLabel(song, partId);
  return h(`span.${cls}${label?.length > 1 ? '.long' : ''}`, { 'data-voice': voiceKey(song, partId), 'aria-hidden': 'true' }, label ?? svg(icons.notes));
}

/** Top bar: back link on the left, optional action on the right. */
export function topBar({ back = null, backLabel = t('common.back'), right = null, center = null }) {
  return h('header.topbar',
    h('div.topbar-inner',
      back
        ? h('a.topbar-back', { href: back, 'aria-label': backLabel }, svg(icons.back), h('span', backLabel))
        : h('span.topbar-spacer'),
      center ? h('div.topbar-center', center) : null,
      right ?? h('span.topbar-spacer')));
}

export function iconLink(href, icon, label) {
  return h('a.icon-btn', { href, 'aria-label': label, title: label }, svg(icon));
}

export function button(label, { onClick, variant = 'primary', icon = null, disabled = false, href = null, cls = '' } = {}) {
  const content = [icon ? svg(icon) : null, h('span', label)];
  const classes = `btn.btn-${variant}${cls ? `.${cls}` : ''}`;
  if (href) return h(`a.${classes}`, { href, role: 'button' }, ...content);
  return h(`button.${classes}`, { type: 'button', onClick, disabled }, ...content);
}

export function progressBar(pct, { label = null } = {}) {
  const value = Math.max(0, Math.min(100, Math.round(pct)));
  return h('div.progress',
    label ? h('div.progress-label', h('span', label), h('span.progress-value', t('common.percent', { n: value }))) : null,
    h('div.progress-track', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': value, 'aria-label': label ?? '' },
      h('div.progress-fill', { style: { width: `${value}%` } })));
}

export function stars(n, max = 3, { big = false } = {}) {
  const wrap = h(`span.stars${big ? '.stars-big' : ''}`, { role: 'img', 'aria-label': `${n} étoile${n > 1 ? 's' : ''} sur ${max}` });
  for (let i = 0; i < max; i++) wrap.append(svg(i < n ? icons.star : icons.starEmpty, `star${i < n ? ' on' : ''}`));
  return wrap;
}

/** Rising bars, one per level. */
export function levelBars(level, max = 5) {
  const wrap = h('span.levels', { role: 'img', 'aria-label': t('common.level', { n: level, max }) });
  for (let i = 0; i < max; i++) {
    const bar = h(`span.level${i < level ? '.on' : ''}`);
    bar.style.setProperty('--i', String(i));
    wrap.append(bar);
  }
  return wrap;
}

export function notice(text, { icon = icons.info, variant = 'info' } = {}) {
  return h(`div.notice.notice-${variant}`, svg(icon), h('p', text));
}

/** Modal confirmation. Resolves true/false. */
export function confirmDialog({ title, text, confirmLabel = t('common.confirm'), cancelLabel = t('common.cancel') }) {
  return new Promise((resolve) => {
    const previous = document.activeElement;
    const close = (value) => {
      overlay.classList.add('closing');
      setTimeout(() => overlay.remove(), 150);
      previous?.focus?.();
      resolve(value);
    };
    const confirmBtn = button(confirmLabel, { onClick: () => close(true) });
    const overlay = h('div.overlay', { onClick: (e) => { if (e.target === overlay) close(false); } },
      h('div.dialog', { role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'dlg-title' },
        h('h2', { id: 'dlg-title' }, title),
        h('p', text),
        h('div.dialog-actions', confirmBtn, button(cancelLabel, { variant: 'secondary', onClick: () => close(false) }))));
    document.body.append(overlay);
    confirmBtn.focus();
  });
}

let toastTimer = null;
export function toast(text, variant = 'info') {
  let el = document.querySelector('.toast');
  if (!el) {
    el = h('div.toast', { role: 'status', 'aria-live': 'polite' });
    document.body.append(el);
  }
  el.textContent = text;
  el.className = `toast toast-${variant} show`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3500);
}

/** Hidden file input + visible button. Calls onFile(text, file). */
export function filePicker(label, onFile, { icon = icons.upload, variant = 'secondary' } = {}) {
  const input = h('input.visually-hidden', { type: 'file', tabindex: '-1', 'aria-hidden': 'true' });
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    input.value = '';
    if (file) onFile(await file.text(), file);
  });
  const btn = button(label, { variant, icon, onClick: () => input.click() });
  return h('div.file-picker', btn, input);
}

/** Re-trigger a CSS animation class (e.g. shake on a wrong answer). */
export function flash(el, cls) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}
