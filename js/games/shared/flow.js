// Between two exercises: praise and stars play, then the next one opens by itself.

import { h, replace } from '../../ui/h.js';
import { stars } from '../../ui/components.js';

const PRAISE_MS = 1000; // the stars take half a second to appear
const READ_MS = 2600; // when the result has something to read
const TAP_GUARD_MS = 300; // the tap that ended the exercise, or a double tap, must not skip

/**
 * @param {object} o
 * @param {HTMLElement} o.root    the screen
 * @param {HTMLElement} o.bottom  where the answer buttons were
 * @param {number} o.stars
 * @param {string} o.text
 * @param {boolean} [o.read]      leave time to read the result
 * @param {() => void} o.next     called once; a tap on the screen calls it sooner
 */
export function praiseThenNext({ root, bottom, stars: won, text, read = false, next }) {
  const feedback = h('div.feedback', { role: 'status' },
    h('div.feedback-head', stars(won), h('p.feedback-text', text)));
  replace(bottom, feedback);
  feedback.scrollIntoView?.({ block: 'nearest' });

  const shownAt = Date.now();
  const go = () => {
    clearTimeout(timer);
    root.removeEventListener('click', onTap);
    if (root.isConnected) next(); // she may have left the screen
  };
  const onTap = (e) => {
    if (Date.now() - shownAt < TAP_GUARD_MS || e.target.closest?.('.topbar')) return;
    go();
  };
  const timer = setTimeout(go, read ? READ_MS : PRAISE_MS);
  root.addEventListener('click', onTap);
}
