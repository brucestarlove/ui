/**
 * Starscape v3 — copy: buttons that put text on the clipboard.
 *
 * Framework-free and dependency-free. Ported from starscape.biz's
 * src/scripts/support.ts (the support panel's Copy buttons, 2026-10-21) and
 * made generic; this package is now the shared home. Markup and bindings:
 * the package README, "Copy".
 *
 *   <code id="install">pnpm add @starlove/ui</code>
 *   <button type="button" data-copy-target="#install">Copy<span class="visually-hidden"> the install command</span></button>
 *   <button type="button" data-copy="team@starscape.app">Copy<span class="visually-hidden"> the address</span></button>
 *
 *   import '@starlove/ui/components/copy';   // hides them until JavaScript runs
 *   import { initCopy } from '@starlove/ui/copy';
 *   const undo = initCopy();                 // every copy button on the page, now and later
 *
 * - data-copy="…" copies that text; data-copy-target="#id" copies the
 *   target's text as shown (a code block's .line spans become lines), or a
 *   field's value.
 * - The button's word (its first text, "Copy") reads "Copied" for two
 *   seconds, with data-copied set meanwhile; what follows the word (a visually
 *   hidden " the install command") stays as it is.
 * - A polite live region says what happened. It's emptied first and spoken a
 *   moment later, so the same words twice are still heard.
 * - When the clipboard says no, the text is selected instead (the target, or
 *   the element beside a data-copy button that shows the same text), and the
 *   live region says how to copy it by hand.
 * - Copy buttons need JavaScript: components/copy.css hides them until
 *   <html data-js>, which initCopy sets. Set it before first paint (as
 *   theme-init does) and they arrive with the page, moving nothing.
 *
 * Idempotent: a click is handled once, even when roots nest or one root is
 * initialised twice. CSP-safe: no inline style attributes, only the CSSOM.
 * SSR-safe: without a DOM it does nothing. Returns a teardown function.
 */

/** Words the module says. Pass your own to initCopy to translate them. */
export const LABELS = {
  /** The word a button shows for two seconds after it copies. */
  copied: 'Copied',
  /** Said after a copy. `what` is the button's hidden suffix, trimmed ("the install command"), or "". */
  done: (what) => (what ? `Copied ${what}.` : 'Copied.'),
  /** Said when the clipboard refuses and the text has been selected instead. */
  selected: (what) => `Selected ${what || 'the text'}. Press Ctrl+C or Cmd+C to copy it.`,
  /** Said when the clipboard refuses and nothing on the page shows the text. */
  failed: (what) => `Couldn't copy ${what || 'the text'}.`,
};

/** How long a button reads "Copied". */
export const COPIED_MS = 2000;
/** How long the live region waits, emptied, before it speaks. */
export const SPEAK_MS = 100;

const SELECTOR = 'button[data-copy], button[data-copy-target]';

/** Clicks already handled, so a root around another leaves them alone. */
const handled = new WeakSet();
/** Buttons reading "Copied": the text node, its own words, and the timer that puts them back. */
const shown = new Map();
/** Live regions, by the element they live in: <body>, or an open <dialog>. */
const regions = new Map();
let users = 0;
let speaking;

/** The button's word: its first direct text node with something in it. */
function wordOf(button) {
  for (const node of button.childNodes) {
    if (node.nodeType === 3 && node.data.trim()) return node;
  }
  return null;
}

/** What the button copies, in words: whatever follows its word, trimmed. */
function whatOf(button) {
  const word = wordOf(button);
  let text = '';
  for (let n = word?.nextSibling; n; n = n.nextSibling) text += n.textContent ?? '';
  return text.replace(/\s+/g, ' ').trim();
}

const isField = (el) => el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;

/** An element's text as shown (a code block's .line spans become lines), or a field's value. */
const textOf = (el) => (isField(el) ? el.value : el instanceof HTMLElement ? el.innerText : (el.textContent ?? ''));

/** The element data-copy-target names. "#id" is looked up as an id, so React's useId values work unescaped. */
function targetOf(button) {
  const ref = button.getAttribute('data-copy-target');
  if (!ref) return null;
  const root = button.getRootNode();
  if (ref.startsWith('#')) {
    const id = ref.slice(1);
    const el = root.getElementById?.(id) ?? document.getElementById(id);
    if (el) return el;
  }
  try {
    return root.querySelector?.(ref) ?? null;
  } catch {
    return null; // Not a selector: nothing to copy.
  }
}

/** The text a button copies: data-copy if it has one, else its target's. Null when there's neither. */
function copyTextOf(button) {
  if (button.hasAttribute('data-copy')) return button.getAttribute('data-copy');
  const target = targetOf(button);
  return target ? textOf(target) : null;
}

/** Beside a data-copy button, in the same parent: the element that shows the same text. */
function shownBeside(button, text) {
  const want = text.trim();
  if (!want || !button.parentElement) return null;
  for (const el of button.parentElement.querySelectorAll('*')) {
    if (el === button || el.contains(button) || button.contains(el)) continue;
    if (textOf(el).trim() === want) return el;
  }
  return null;
}

/**
 * Selects an element's text, so Ctrl+C or Cmd+C copies it. ss-ui's body is
 * user-select: none, which leaves a scripted selection empty, so the element
 * is made selectable first (and put back by the teardown).
 */
function select(el, granted) {
  if (isField(el)) {
    el.focus();
    el.select();
    return true;
  }
  const cs = getComputedStyle(el);
  if (cs.userSelect === 'none' || cs.webkitUserSelect === 'none') {
    granted.set(el, [el.style.getPropertyValue('user-select'), el.style.getPropertyValue('-webkit-user-select')]);
    el.style.setProperty('-webkit-user-select', 'text');
    el.style.setProperty('user-select', 'text');
  }
  const selection = getSelection();
  selection?.selectAllChildren(el);
  return Boolean(selection?.toString().trim());
}

/** A visually hidden polite live region in `home`, made once. */
function regionIn(home) {
  let region = regions.get(home);
  if (region?.isConnected) return region;
  region = document.createElement('div');
  region.className = 'visually-hidden';
  region.setAttribute('role', 'status');
  region.setAttribute('aria-live', 'polite');
  region.setAttribute('aria-atomic', 'true');
  region.setAttribute('data-copy-status', '');
  // Hidden through the CSSOM too (CSP-safe), for apps without the utility class.
  Object.assign(region.style, {
    position: 'absolute', width: '1px', height: '1px', margin: '-1px', padding: '0',
    overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: '0',
  });
  home.append(region);
  regions.set(home, region);
  return region;
}

/** Speaks where the button's user can hear it: inside its open dialog (a modal one makes the rest of the page inert), else on <body>. */
function say(button, text) {
  const dialog = button.closest('dialog');
  const region = regionIn(dialog?.open ? dialog : document.body);
  clearTimeout(speaking);
  for (const r of regions.values()) r.textContent = '';
  // The same words written twice change nothing, and a screen reader would stay silent.
  speaking = setTimeout(() => (region.textContent = text), SPEAK_MS);
}

/** Puts the button's own word back. */
function restore(button) {
  const s = shown.get(button);
  if (!s) return;
  clearTimeout(s.timer);
  // Only our word: if a framework has re-rendered the label meanwhile, its text stands.
  if (s.node && s.node.data === s.word) s.node.data = s.original;
  button.removeAttribute('data-copied');
  shown.delete(button);
}

/** The word reads "Copied" for a while; another copy meanwhile restarts the wait. */
function flash(button, word) {
  const node = wordOf(button);
  // A framework may have replaced the label's text node since the last copy.
  if (shown.has(button) && shown.get(button).node !== node) restore(button);
  let s = shown.get(button);
  if (!s) {
    s = { node, original: node?.data, word, timer: 0 };
    shown.set(button, s);
  }
  clearTimeout(s.timer);
  if (node) node.data = word;
  button.setAttribute('data-copied', '');
  s.timer = setTimeout(() => restore(button), COPIED_MS);
}

/**
 * Makes every copy button under root (or root itself) work, now and as
 * they're added. Sets <html data-js>, which shows them (components/copy.css).
 * Returns a function that undoes what this call did.
 *
 * @param {Document | Element | DocumentFragment} [root]  default: the document
 * @param {{ labels?: Partial<typeof LABELS> }} [options]
 * @returns {() => void}
 */
export function initCopy(root, options = {}) {
  if (typeof document === 'undefined') return () => {};
  const scope = root ?? document;
  const L = { ...LABELS, ...options.labels };
  document.documentElement.setAttribute('data-js', '');
  users++;
  // Made now rather than at the first copy: a region that already exists is heard more reliably.
  if (document.body) regionIn(document.body);
  const mine = new Set();
  const granted = new Map();
  let live = true;

  async function copy(button) {
    const text = copyTextOf(button);
    if (text === null) return;
    const what = whatOf(button);
    try {
      if (!navigator.clipboard?.writeText) throw new Error('No clipboard here');
      await navigator.clipboard.writeText(text);
      if (!live) return;
      mine.add(button);
      flash(button, L.copied);
      say(button, L.done(what));
    } catch {
      if (!live) return;
      // The clipboard said no: select the text, so Ctrl+C or Cmd+C copies it.
      const el = targetOf(button) ?? (button.hasAttribute('data-copy') ? shownBeside(button, text) : null);
      say(button, el && select(el, granted) ? L.selected(what) : L.failed(what));
    }
  }

  const onClick = (e) => {
    const button = e.target instanceof Element ? e.target.closest(SELECTOR) : null;
    if (!button || handled.has(e) || !(scope === button || scope.contains(button))) return;
    handled.add(e);
    // Never a form submission, even without type="button".
    e.preventDefault();
    void copy(button);
  };
  scope.addEventListener('click', onClick);

  return () => {
    if (!live) return;
    live = false;
    scope.removeEventListener('click', onClick);
    mine.forEach(restore);
    granted.forEach(([us, webkit], el) => {
      el.style.setProperty('user-select', us);
      el.style.setProperty('-webkit-user-select', webkit);
    });
    if (--users === 0) {
      clearTimeout(speaking);
      regions.forEach((r) => r.remove());
      regions.clear();
    }
  };
}
