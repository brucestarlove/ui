/**
 * Starscape v3 — nav-dialog: the phone menu, as a native modal <dialog>.
 *
 * Framework-free and dependency-free. Pairs with components/nav-dialog.css;
 * the markup contract and bindings (plain HTML, Astro, React) are in the
 * package README, "Nav dialog". Rebuilt from starscape.biz's phone menu
 * (src/scripts/chrome.ts, initMenu; 2026-10-21) on showModal(), so the page
 * behind is inert, focus stays inside and Escape closes it, all for free.
 *
 *   import { initNavDialogs } from '@starlove/ui/nav-dialog';
 *   const undo = initNavDialogs();   // every dialog[data-nav-dialog] on the page
 *   // …
 *   undo();
 *
 * A button with data-nav-dialog-open="<the dialog's id>" opens it. It closes
 * on its [data-nav-dialog-close] button, on Escape, on any link inside it
 * (same-page anchors too: the anchor still scrolls), and when the media query
 * in its data-close-media starts to match (the app's wide layout). Focus goes
 * back to the button that opened it, and that button's aria-expanded is
 * "true" while it's open.
 *
 * Idempotent. SSR-safe: without a DOM, or a modal dialog, it does nothing.
 * Returns a teardown function.
 */

/** Whether the browser has a modal dialog. Without one, the page keeps its no-JavaScript menu: the link to the site map. */
export function supportsDialog(scope = globalThis) {
  const D = scope.HTMLDialogElement;
  return typeof D === 'function' && typeof D.prototype?.showModal === 'function';
}

const enhanced = new WeakMap();
const noop = () => {};

/**
 * Enhances every dialog[data-nav-dialog] under root (or root itself) that
 * isn't yet: safe to call again, and on markup added later. Returns a
 * function that undoes what this call did.
 */
export function initNavDialogs(root, options = {}) {
  if (typeof document === 'undefined' || !supportsDialog()) return noop;
  root ??= document;
  // The shared "JavaScript runs" mark: theme-init sets it before first paint;
  // set here too for apps without it. It shows the menu button and hides the
  // no-JavaScript link (components/nav-dialog.css).
  const html = document.documentElement;
  if (!html.hasAttribute('data-js')) html.setAttribute('data-js', '');
  const found = [...root.querySelectorAll('dialog[data-nav-dialog]')];
  if (root instanceof HTMLDialogElement && root.matches('[data-nav-dialog]')) found.unshift(root);
  const undo = [];
  for (const dialog of found) {
    if (enhanced.has(dialog)) continue;
    const off = enhance(dialog, options);
    enhanced.set(dialog, off);
    undo.push(() => {
      off();
      enhanced.delete(dialog);
    });
  }
  return () => undo.splice(0).forEach((f) => f());
}

function enhance(dialog, options) {
  const id = dialog.id;
  const media = dialog.getAttribute('data-close-media') || options.closeMedia || '';
  /** The button that opened it, which gets focus back. */
  let opener = null;
  /** What had focus before it opened, where the dialog's own close puts focus back. */
  let before = null;
  /** Whether closing returns focus: not when the window widened and the button went with the phone layout. */
  let restore = true;
  let shown = false;
  /** The attributes this script added to each opener, to take off again. */
  const added = new Map();

  const openers = () => (id ? [...document.querySelectorAll(`[data-nav-dialog-open="${CSS.escape(id)}"]`)] : []);

  function mark(el) {
    if (added.has(el)) return;
    const mine = [];
    for (const [name, value] of [['aria-controls', id], ['aria-haspopup', 'dialog'], ['aria-expanded', 'false']]) {
      if (el.hasAttribute(name)) continue;
      el.setAttribute(name, value);
      mine.push(name);
    }
    added.set(el, mine);
  }

  function expand(on) {
    for (const el of openers()) {
      mark(el);
      el.setAttribute('aria-expanded', String(on));
    }
  }

  function open(from) {
    if (dialog.open) return;
    const focused = document.activeElement;
    try {
      dialog.showModal();
    } catch {
      return; // not in the document, or open without being modal: leave it be
    }
    opener = from;
    before = focused;
    restore = true;
    shown = true;
    expand(true);
    // Close first, as on starscape.biz; an [autofocus] inside wins (the browser has focused it already).
    if (!dialog.querySelector('[autofocus]')) dialog.querySelector('[data-nav-dialog-close]')?.focus();
  }

  /** Closes it from here; the 'close' event covers Escape and an app's own dialog.close(). */
  function shut(back = true) {
    if (!dialog.open) return;
    restore = back;
    dialog.close();
    // Now, not on the 'close' event a task later: a same-page link scrolls and
    // moves focus straight after this click handler, and that must come last.
    settle();
  }

  function settle() {
    if (!shown) return;
    shown = false;
    expand(false);
    const back = opener;
    const was = before;
    opener = before = null;
    if (!restore || !back?.isConnected) return;
    // Back to the button. The dialog's own close puts focus back where it was
    // before, which isn't the button when a click didn't focus it (Safari);
    // anywhere else, the app has moved focus on purpose, so it stays there.
    const active = document.activeElement;
    if (!active || active === document.body || active === was || dialog.contains(active)) back.focus({ preventScroll: true });
  }

  const onOpenerClick = (e) => {
    const from = e.target instanceof Element ? e.target.closest('[data-nav-dialog-open]') : null;
    if (!from || from.getAttribute('data-nav-dialog-open') !== id || e.defaultPrevented) return;
    e.preventDefault();
    open(from);
  };

  const onDialogClick = (e) => {
    const t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    if (t.closest('[data-nav-dialog-close]')) {
      shut();
      return;
    }
    // Any link closes it, same-page anchors included. A modified click opens
    // a new tab or window and leaves this page as it is, menu and all.
    const a = t.closest('a[href]');
    if (a && dialog.contains(a) && !(e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) shut();
  };

  const onClose = () => settle();
  const onMedia = (m) => {
    if (m.matches) shut(false);
  };

  openers().forEach(mark);
  document.addEventListener('click', onOpenerClick);
  dialog.addEventListener('click', onDialogClick);
  dialog.addEventListener('close', onClose);
  const mq = media ? matchMedia(media) : null;
  mq?.addEventListener('change', onMedia);

  return () => {
    document.removeEventListener('click', onOpenerClick);
    dialog.removeEventListener('click', onDialogClick);
    dialog.removeEventListener('close', onClose);
    mq?.removeEventListener('change', onMedia);
    if (dialog.open) dialog.close();
    shown = false;
    opener = null;
    for (const [el, mine] of added) {
      mine.forEach((name) => el.removeAttribute(name));
      if (el.hasAttribute('aria-expanded')) el.setAttribute('aria-expanded', 'false');
    }
    added.clear();
  };
}
