// Hash router: '#/chant/:id/paroles' style patterns. Works on any sub-path and offline.

import { syncThemeColor } from './theme.js';

const routes = [];
let outlet = null;
let current = null;
let notFound = () => null;

export function route(pattern, render) {
  const keys = [];
  const re = new RegExp(`^${pattern.replace(/\/:(\w+)/g, (_, k) => { keys.push(k); return '/([^/]+)'; })}/?$`);
  routes.push({ re, keys, render });
}

export function setNotFound(render) {
  notFound = render;
}

export function navigate(path, { replace = false } = {}) {
  const hash = `#${path}`;
  if (replace) {
    history.replaceState(null, '', hash);
    resolve();
  } else if (location.hash === hash) {
    resolve();
  } else {
    location.hash = hash;
  }
}

export function currentPath() {
  return location.hash.replace(/^#/, '') || '/';
}

async function resolve() {
  const path = currentPath();
  for (const r of routes) {
    const m = path.match(r.re);
    if (!m) continue;
    const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));
    return show(() => r.render(params));
  }
  return show(() => notFound());
}

async function show(render) {
  if (current?.cleanup) current.cleanup();
  const view = await render();
  if (!view) return;
  current = view;
  outlet.replaceChildren(view.el ?? view);
  syncThemeColor();
  window.scrollTo(0, 0);
  // Move focus to the screen title for screen readers / keyboard users.
  const title = outlet.querySelector('h1');
  if (title) {
    title.setAttribute('tabindex', '-1');
    title.focus({ preventScroll: true });
  }
}

export function startRouter(el) {
  outlet = el;
  window.addEventListener('hashchange', resolve);
  resolve();
}

export const refresh = () => resolve();

export const enc = (s) => encodeURIComponent(s);
