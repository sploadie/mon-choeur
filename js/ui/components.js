// Shared building blocks. Every screen = header + main content (+ optional bottom bar).

import { h, svg } from './h.js';
import { icons } from './icons.js';
import { t } from '../i18n/index.js';

export function screen({ header, children = [], bottom = null, cls = '' }) {
  return h(`div.screen${cls ? `.${cls}` : ''}`,
    header,
    h('main.content', ...children),
    bottom ? h('div.bottom-bar', h('div.bottom-inner', bottom)) : null);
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

export function progressBar(pct, { label = null, small = false } = {}) {
  const value = Math.max(0, Math.min(100, Math.round(pct)));
  return h(`div.progress${small ? '.progress-small' : ''}`,
    label ? h('div.progress-label', h('span', label), h('span.progress-value', t('common.percent', { n: value }))) : null,
    h('div.progress-track', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': value, 'aria-label': label ?? '' },
      h('div.progress-fill', { style: { width: `${value}%` } })));
}

export function stars(n, max = 3, { big = false } = {}) {
  const wrap = h(`span.stars${big ? '.stars-big' : ''}`, { role: 'img', 'aria-label': `${n} étoile${n > 1 ? 's' : ''} sur ${max}` });
  for (let i = 0; i < max; i++) wrap.append(svg(i < n ? icons.star : icons.starEmpty, `star${i < n ? ' on' : ''}`));
  return wrap;
}

export function levelDots(level, max = 5) {
  const wrap = h('span.dots', { role: 'img', 'aria-label': t('common.level', { n: level, max }) });
  for (let i = 0; i < max; i++) wrap.append(h(`span.dot${i < level ? '.on' : ''}`));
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
