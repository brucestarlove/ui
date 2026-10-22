// The scroll-aware fixture. By default it marks the page as the two contracts
// do: body.is-scrolled past 4 px (the .topbar's) and #site-header's
// data-elevated past 24 px (starscape.biz's). ?init=0 sets nothing up, and the
// tests call window.scrollAware.setupScrollAware themselves.
import { setupScrollAware } from '/packages/css/src/scroll-aware.js';

const q = new URLSearchParams(location.search);
window.scrollAware = { setupScrollAware, undo: [] };
if (q.get('init') !== '0') {
  window.scrollAware.undo.push(
    setupScrollAware(),
    setupScrollAware({ target: document.getElementById('site-header'), attribute: 'data-elevated', threshold: 24 }),
  );
}
document.documentElement.setAttribute('data-ready', '');
