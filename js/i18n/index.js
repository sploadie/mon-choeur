import fr from './fr.js';

const strings = fr;

/**
 * Translate a key, replacing {vars}. Arrays (variants) are returned as-is by `tList`.
 * A `{ one, other }` entry picks its form from `vars.n` (French: 0 and 1 are singular).
 */
export function t(key, vars = {}) {
  let s = strings[key];
  if (s == null) return key;
  if (Array.isArray(s)) [s] = s;
  else if (typeof s === 'object') s = Math.abs(Number(vars.n)) < 2 ? s.one : s.other;
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`));
}

export function tList(key) {
  const s = strings[key];
  return Array.isArray(s) ? s : s == null ? [key] : [s];
}

export function formatDay(day) {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
}
