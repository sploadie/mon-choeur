// The "Quatre voix" theme: voices of parts, the light/dark setting, contrast of every color pair.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { voiceOf, voiceLabel } from '../js/core/song-model.js';
import { emptyProgress, migrate, makeBackup, readBackup } from '../js/core/progress.js';
import { resolveTheme } from '../js/ui/theme.js';

const song = {
  parts: [
    ['S', 'Soprano'], ['A', 'Alto'], ['T', 'Ténor'], ['B', 'Basse'], ['S1', 'Soprano 1'], ['A2', 'Alto 2'],
    ['Sop1', 'Soprano 1'], ['Mezzo', 'Mezzo-soprano'], ['Bar', 'Baryton'], ['Solo', 'Solo'],
  ].map(([id, name]) => ({ id, name, kind: 'voice' })).concat({ id: 'B1', name: 'Bass guitar', kind: 'instrument' }),
};

test('voices: standard ids, divisi, names; none for a solo or an instrument', () => {
  const got = Object.fromEntries(song.parts.map((p) => [p.id, voiceOf(song, p.id)]));
  assert.deepEqual(got, {
    S: 'S', A: 'A', T: 'T', B: 'B', S1: 'S', A2: 'A', Sop1: 'S', Mezzo: 'S', Bar: 'B', Solo: null, B1: null,
  });
  assert.equal(voiceOf(song, null), null);
  assert.deepEqual(['S', 'S1', 'Sop1', 'Mezzo', 'Solo'].map((id) => voiceLabel(song, id)), ['S', 'S1', 'S1', 'S', null]);
});

test('theme: follows the phone unless a version is chosen', () => {
  assert.equal(resolveTheme('auto', true), 'dark');
  assert.equal(resolveTheme('auto', false), 'light');
  assert.equal(resolveTheme('light', true), 'light');
  assert.equal(resolveTheme('dark', false), 'dark');
  assert.equal(resolveTheme(undefined, true), 'dark');
});

test('theme setting: default, unknown value, backup', () => {
  assert.equal(emptyProgress().settings.theme, 'auto');
  const old = migrate({ version: 1, settings: { textScale: 1.25 }, songs: { x: { part: 'A', parts: {} } } });
  assert.equal(old.settings.theme, 'auto');
  assert.equal(old.settings.textScale, 1.25);
  assert.equal(migrate({ version: 1, settings: { theme: 'sepia' } }).settings.theme, 'auto');
  const p = emptyProgress();
  p.settings.theme = 'dark';
  assert.equal(readBackup(makeBackup(p, {})).progress.settings.theme, 'dark');
});

// --- Contrast, read from the stylesheet ---------------------------------------------

const css = readFileSync(new URL('../css/app.css', import.meta.url), 'utf8');

/** The hex tokens of one rule, found by its exact selector. */
function tokens(selector) {
  const at = css.indexOf(`\n${selector} {`);
  assert.ok(at >= 0, `rule not found: ${selector}`);
  const body = css.slice(at, css.indexOf('}', at));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})\b/g)].map((m) => [m[1], m[2]]));
}

function contrast(a, b) {
  const lum = (hex) => [1, 3, 5]
    .map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test('contrast: text is readable for every voice, in light and in dark', () => {
  const root = tokens(':root');
  for (const dark of [false, true]) {
    const base = { ...root, ...(dark ? tokens('[data-theme="dark"]') : {}) };
    for (const v of ['s', 'a', 't', 'b', 'x']) {
      const c = { ...base, ...tokens(`[data-voice="${v}"]`), ...(dark ? tokens(`[data-theme="dark"] [data-voice="${v}"]`) : {}) };
      const grounds = ['bg', 'surface', 'surface-2', 'voice-soft'];
      const pairs = [
        ['on-voice', 'voice'], ['on-btn', 'btn'], ['on-success', 'success'], ['bg', 'ink'],
        ['success-text', 'success-soft'], ['danger-text', 'danger-soft'], ['danger-text', 'surface'], ['ink', 'warning-soft'],
        ...grounds.flatMap((g) => [['ink', g], ['muted', g], ['success-text', g]]),
      ];
      for (const [fg, bg] of pairs) {
        const r = contrast(c[fg], c[bg]);
        assert.ok(r >= 4.5, `${dark ? 'dark' : 'light'} ${v}: --${fg} on --${bg} is ${r.toFixed(2)}`);
      }
      assert.ok(contrast(c.control, c.bg) >= 3, `${dark ? 'dark' : 'light'}: --control on --bg`);
    }
  }
});

test('voice colors: the tokens used by the ribbons match each voice', () => {
  const root = tokens(':root');
  for (const v of ['s', 'a', 't', 'b']) assert.equal(root[`voice-${v}`], tokens(`[data-voice="${v}"]`).voice);
});

test('French strings: no key is written twice', () => {
  const src = readFileSync(new URL('../js/i18n/fr.js', import.meta.url), 'utf8');
  const keys = [...src.matchAll(/^\s+'([\w.-]+)':/gm)].map((m) => m[1]);
  assert.ok(keys.length > 150);
  assert.deepEqual(keys.filter((k, i) => keys.indexOf(k) !== i), []);
});
