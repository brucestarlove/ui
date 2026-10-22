// The prefs fixture's module. ?static skips it (only theme-init runs), ?legacy=biz|orbit
// migrates an old key, ?noreveal skips reveal. The tests reach the modules through window.__prefs.
import * as prefs from '/packages/css/src/prefs.js';
import { initReveal } from '/packages/css/src/reveal.js';

const params = new URLSearchParams(location.search);
const LEGACY = {
  biz: { theme: { key: 'ss-theme', map: { night: 'dark', day: 'light' } } },
  orbit: { theme: 'mab_theme' },
};
const w = window;
w.__events = [];
document.addEventListener(prefs.PREFS_EVENT, (e) => w.__events.push(e.detail));
w.__prefs = { ...prefs, initReveal };
if (!params.has('static')) {
  w.__undo = [prefs.initPrefs(LEGACY[params.get('legacy')] ? { legacy: LEGACY[params.get('legacy')] } : {})];
  if (!params.has('noreveal')) w.__undo.push(initReveal());
}
document.documentElement.setAttribute('data-ready', '');
