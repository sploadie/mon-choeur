// Light or dark: the singer's choice in the settings, or the phone's appearance ('auto').
// index.html does the same in a few lines before the first paint, so there is no flash.

const media = globalThis.matchMedia?.('(prefers-color-scheme: dark)') ?? null;
let setting = 'auto';

/** @returns {'light'|'dark'} */
export function resolveTheme(choice, phoneIsDark) {
  if (choice === 'light' || choice === 'dark') return choice;
  return phoneIsDark ? 'dark' : 'light';
}

export function applyTheme(choice = setting) {
  setting = choice;
  document.documentElement.dataset.theme = resolveTheme(setting, !!media?.matches);
  syncThemeColor();
}

/** The phone's status bar takes the color of the screen's header. */
export function syncThemeColor() {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  const screen = document.querySelector('.screen');
  const voiced = screen?.matches('[data-voice]:not(.ended)');
  meta.content = getComputedStyle(screen ?? document.documentElement).getPropertyValue(voiced ? '--voice' : '--bg').trim();
}

/** Follow the phone while the app is open. */
export function watchPhoneTheme() {
  media?.addEventListener?.('change', () => applyTheme());
}
