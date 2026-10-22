/**
 * Starscape v3 — preferences: the theme, reduced motion and capture mode.
 *
 * One plain-JS layer for every Starscape app. The state lives on <html>:
 *
 *   data-theme="light|dark"     absent: follow the OS (prefers-color-scheme)
 *   data-motion="reduce|full"   absent: follow the OS (prefers-reduced-motion)
 *   data-shot                   capture mode (?shot): one still frame, for
 *                               screenshots and social cards
 *   data-js                     JavaScript runs, so controls that need it show
 *
 * theme-init.js applies the saved choices before first paint, so no page
 * flashes the wrong theme; this module wires up the controls and keeps
 * everything in step:
 *
 *   [data-set-theme="light|dark|system"]    buttons, e.g. the Night/Day switch
 *                                           (components/theme-switch); their
 *                                           aria-pressed follows the theme
 *   [data-theme-toggle]                     the sun/moon button
 *                                           (components/theme-toggle): flips
 *                                           light and dark; its label says what
 *                                           a press will do
 *   [data-set-motion="reduce|full|system"]  buttons; aria-pressed follows
 *   meta[name="theme-color"][data-light][data-dark]   follows the theme
 *
 *   import { initPrefs, setTheme, resolvedTheme, onPrefs } from '@starlove/ui/prefs';
 *   const undo = initPrefs();      // once; calling it again is safe
 *
 * Choices are saved in localStorage (starscape-theme, starscape-motion), the
 * keys useTheme and useMotion have always used. SSR-safe: without a DOM every
 * reader returns the default and every writer does nothing.
 */

export const PREFS_EVENT = 'starscape:prefs';
export const THEME_KEY = 'starscape-theme';
export const MOTION_KEY = 'starscape-motion';

const THEMES = ['system', 'light', 'dark'];
const MOTIONS = ['system', 'reduce', 'full'];
const DARK = '(prefers-color-scheme: dark)';
const REDUCE = '(prefers-reduced-motion: reduce)';

/** The sun/moon button's words. Translate them with initPrefs({ labels }), or per button with data-label-to-light and data-label-to-dark. */
export const LABELS = {
  toLight: 'Switch to light theme',
  toDark: 'Switch to dark theme',
};

const hasDOM = () => typeof document !== 'undefined';
const root = () => document.documentElement;
const matches = (query) => !!mediaList(query)?.matches;

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // Storage is blocked: the choice lasts for this page only.
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* As above. */
  }
}
function forget(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* As above. */
  }
}

/**
 * What a page applies on load, from its query string and the saved choices:
 * a preview parameter wins and isn't saved (?theme=, ?motion=), then the saved
 * choice, then null, which keeps what the markup says (or follows the OS).
 * Pure, so theme-init.js's copy of it is tested against this one.
 *
 * @param {string} search   location.search
 * @param {Record<string, string | null | undefined>} stored  saved values by key
 */
export function initialPrefs(search, stored) {
  const params = new URLSearchParams(search || '');
  const pick = (name, key, valid) => {
    const asked = params.get(name);
    if (valid.includes(asked)) return asked;
    const saved = stored[key];
    return valid.includes(saved) ? saved : null;
  };
  return {
    theme: pick('theme', THEME_KEY, THEMES),
    motion: pick('motion', MOTION_KEY, MOTIONS),
    shot: params.has('shot'),
  };
}

/** The theme mode on <html>: 'light', 'dark', or 'system' when it follows the OS. */
export function themeMode() {
  if (!hasDOM()) return 'system';
  const t = root().getAttribute('data-theme');
  return t === 'light' || t === 'dark' ? t : 'system';
}

/** The theme in effect: the mode, or the OS's choice in system mode. */
export function resolvedTheme() {
  const mode = themeMode();
  if (mode !== 'system') return mode;
  return matches(DARK) ? 'dark' : 'light';
}

/** The motion mode on <html>: 'reduce', 'full', or 'system' when it follows the OS. */
export function motionMode() {
  if (!hasDOM()) return 'system';
  const m = root().getAttribute('data-motion');
  return m === 'reduce' || m === 'full' ? m : 'system';
}

/** Whether motion is reduced: the mode, or the OS's setting in system mode. */
export function reducedMotion() {
  const mode = motionMode();
  if (mode === 'reduce') return true;
  if (mode === 'full') return false;
  return matches(REDUCE);
}

/** Capture mode (?shot): one still frame, no transitions, for renders and social cards. */
export function capture() {
  return hasDOM() && root().hasAttribute('data-shot');
}

function apply(attr, value) {
  if (value === 'system') root().removeAttribute(attr);
  else root().setAttribute(attr, value);
}

/** Sets the theme ('light', 'dark' or 'system'), saves it unless { save: false }, and tells everyone. */
export function setTheme(mode, { save = true } = {}) {
  if (!hasDOM() || !THEMES.includes(mode)) return;
  apply('data-theme', mode);
  if (save) write(THEME_KEY, mode);
  changed();
}

/** Sets motion ('reduce', 'full' or 'system'), saves it unless { save: false }, and tells everyone. */
export function setMotion(mode, { save = true } = {}) {
  if (!hasDOM() || !MOTIONS.includes(mode)) return;
  apply('data-motion', mode);
  if (save) write(MOTION_KEY, mode);
  changed();
}

/** Calls fn whenever the theme or motion changes, from a control, a setter, another tab or the OS. Returns an unsubscribe. */
export function onPrefs(fn) {
  if (!hasDOM()) return () => {};
  const listener = (e) => fn(e.detail);
  document.addEventListener(PREFS_EVENT, listener);
  return () => document.removeEventListener(PREFS_EVENT, listener);
}

function detail() {
  return { theme: themeMode(), resolvedTheme: resolvedTheme(), motion: motionMode(), reducedMotion: reducedMotion() };
}

function changed() {
  sync();
  document.dispatchEvent(new CustomEvent(PREFS_EVENT, { detail: detail() }));
}

let labels = LABELS;

/** Brings every control and the theme-color meta in step with <html>. */
function sync() {
  const mode = themeMode();
  const resolved = resolvedTheme();
  for (const b of document.querySelectorAll('[data-set-theme]')) {
    const value = b.getAttribute('data-set-theme');
    if (!THEMES.includes(value)) continue;
    // A switch without a System button shows the theme in effect as pressed.
    const group = b.closest('[role="group"]') || b.parentElement;
    const hasSystem = !!group && !!group.querySelector('[data-set-theme="system"]');
    const pressed = value === mode || (mode === 'system' && !hasSystem && value === resolved);
    b.setAttribute('aria-pressed', String(pressed));
  }
  for (const b of document.querySelectorAll('[data-theme-toggle]')) {
    const word = resolved === 'dark'
      ? b.getAttribute('data-label-to-light') || labels.toLight
      : b.getAttribute('data-label-to-dark') || labels.toDark;
    b.setAttribute('aria-label', word);
  }
  const motion = motionMode();
  for (const b of document.querySelectorAll('[data-set-motion]')) {
    const value = b.getAttribute('data-set-motion');
    if (MOTIONS.includes(value)) b.setAttribute('aria-pressed', String(value === motion));
  }
  const meta = document.querySelector('meta[name="theme-color"][data-light][data-dark]');
  if (meta) meta.setAttribute('content', meta.getAttribute(resolved === 'dark' ? 'data-dark' : 'data-light'));
}

function onClick(e) {
  if (e.defaultPrevented || !(e.target instanceof Element)) return;
  const set = e.target.closest('[data-set-theme]');
  if (set) return setTheme(set.getAttribute('data-set-theme'));
  if (e.target.closest('[data-theme-toggle]')) return setTheme(resolvedTheme() === 'dark' ? 'light' : 'dark');
  const motion = e.target.closest('[data-set-motion]');
  if (motion) setMotion(motion.getAttribute('data-set-motion'));
}

function onStorage(e) {
  // Another tab chose: follow it here too, without saving again.
  if (e.key === THEME_KEY && THEMES.includes(e.newValue)) setTheme(e.newValue, { save: false });
  else if (e.key === MOTION_KEY && MOTIONS.includes(e.newValue)) setMotion(e.newValue, { save: false });
}

/**
 * Moves an app's old saved choice to the shared key once, then forgets the old
 * key. A spec is the old key, or { key, map } when its values differ
 * (starscape.biz: { key: 'ss-theme', map: { night: 'dark', day: 'light' } }).
 * A choice already saved under the shared key wins.
 */
function migrate(legacy) {
  const kinds = { theme: [THEME_KEY, THEMES, 'data-theme'], motion: [MOTION_KEY, MOTIONS, 'data-motion'] };
  for (const kind of Object.keys(kinds)) {
    const spec = legacy[kind];
    if (!spec) continue;
    const [target, valid, attr] = kinds[kind];
    const { key, map } = typeof spec === 'string' ? { key: spec } : spec;
    const old = read(key);
    if (old === null || key === target) continue;
    // A newer choice wins: the old key has nothing left to give.
    if (read(target) !== null) {
      forget(key);
      continue;
    }
    const value = map && Object.prototype.hasOwnProperty.call(map, old) ? map[old] : old;
    // A value this spec can't read stays where it is, for a corrected spec to
    // move later; forgetting it first lost the choice for good (Secu, 3.4.0).
    if (!valid.includes(value)) continue;
    write(target, value);
    // Forget the old key only once the new one holds the choice.
    if (read(target) === value) forget(key);
    // A preview parameter still wins for this page.
    if (!new URLSearchParams(location.search).has(kind)) apply(attr, value);
  }
}

let users = 0;
let applied = false;
let unwire = null;

/** A media query list, or null where matchMedia is missing, returns nothing or throws. */
function mediaList(query) {
  try {
    return typeof matchMedia === 'function' ? matchMedia(query) ?? null : null;
  } catch {
    return null;
  }
}

/** Listen to a media query list, old Safari's addListener included; returns the undo. */
function listen(list, fn) {
  if (typeof list?.addEventListener === 'function') {
    list.addEventListener('change', fn);
    return () => list.removeEventListener('change', fn);
  }
  if (typeof list?.addListener === 'function') {
    list.addListener(fn);
    return () => list.removeListener(fn);
  }
  return () => {};
}

function wire() {
  document.addEventListener('click', onClick);
  const offDark = listen(mediaList(DARK), changed);
  const offReduce = listen(mediaList(REDUCE), changed);
  addEventListener('storage', onStorage);
  return () => {
    document.removeEventListener('click', onClick);
    offDark();
    offReduce();
    removeEventListener('storage', onStorage);
  };
}

/**
 * Wires up the controls, the OS settings and other tabs. On the page's first
 * call it applies the saved choices too, for apps without theme-init.js (the
 * same rule, so the result is the same). Safe to call from several places,
 * React hooks included: each call returns its own undo, and the listeners go
 * when the last one is undone.
 *
 * @param {{ legacy?: { theme?: LegacySpec, motion?: LegacySpec }, labels?: Partial<typeof LABELS> }} [options]
 */
export function initPrefs(options = {}) {
  if (!hasDOM()) return () => {};
  root().setAttribute('data-js', '');
  if (options.labels && users === 0) labels = { ...LABELS, ...options.labels };
  if (!applied) {
    applied = true;
    const init = initialPrefs(location.search, { [THEME_KEY]: read(THEME_KEY), [MOTION_KEY]: read(MOTION_KEY) });
    if (init.theme) apply('data-theme', init.theme);
    if (init.motion) apply('data-motion', init.motion);
    if (init.shot) root().setAttribute('data-shot', '');
  }
  if (options.legacy) migrate(options.legacy);
  if (users++ === 0) unwire = wire();
  sync();
  let done = false;
  return () => {
    if (done) return;
    done = true;
    if (--users === 0) {
      unwire?.();
      unwire = null;
      labels = LABELS;
    }
  };
}
