/**
 * Starscape v3 — scroll-aware: marks that the page has scrolled.
 *
 * Framework-free and dependency-free. The mark goes on once window.scrollY
 * passes a threshold (strictly greater), in one of two forms:
 *
 *   import { setupScrollAware } from '@starlove/ui/scroll-aware';
 *
 *   // A class on <body>: body.is-scrolled past 4 px, which the .topbar
 *   // (components/topbar.css) lights its glass from. useScrollAware's default.
 *   const undo = setupScrollAware();
 *
 *   // Or an attribute on an element, "true" past the threshold and "false"
 *   // before it: starscape.biz's header lift (src/scripts/chrome.ts,
 *   // initHeader; 2026-10-21).
 *   setupScrollAware({ target: header, attribute: 'data-elevated', threshold: 24 });
 *
 * It marks at once, so a page that opens already scrolled (a reload, a #link)
 * starts marked, and then follows one passive scroll listener per mark.
 * Idempotent per target: calls for the same target and mark share that
 * listener, each returns its own undo, and the smallest threshold among them
 * decides. The last undo removes the listener and puts the target back as it
 * was. A threshold of Infinity never passes, so it binds nothing. SSR-safe:
 * without a DOM it does nothing.
 */

/** Marks by target, then by 'class:<name>' or 'attr:<name>'. */
const bindings = new WeakMap();
const noop = () => {};

/**
 * @param {import('./scroll-aware').ScrollAwareOptions} [options]
 * @returns {() => void} undo
 */
export function setupScrollAware(options = {}) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return noop;
  const threshold = typeof options.threshold === 'number' && !Number.isNaN(options.threshold) ? options.threshold : 4;
  if (threshold === Infinity) return noop;
  const target = options.target === undefined ? document.body : options.target;
  if (!target) return noop;
  const attribute = options.attribute || '';
  const className = options.className || 'is-scrolled';
  const key = attribute ? `attr:${attribute}` : `class:${className}`;

  let marks = bindings.get(target);
  if (!marks) bindings.set(target, (marks = new Map()));
  let mark = marks.get(key);
  if (!mark) {
    mark = bind(target, attribute, className);
    marks.set(key, mark);
  }
  const user = { threshold };
  mark.users.add(user);
  mark.update();

  let done = false;
  return () => {
    if (done) return;
    done = true;
    mark.users.delete(user);
    if (mark.users.size > 0) return mark.update();
    marks.delete(key);
    mark.unbind();
  };
}

function bind(target, attribute, className) {
  // What was there before, to put back on the last undo.
  const before = attribute ? target.getAttribute(attribute) : target.classList.contains(className);
  /** @type {boolean | null} the mark as last written */
  let on = null;
  const users = new Set();
  const update = () => {
    let threshold = Infinity;
    for (const u of users) threshold = Math.min(threshold, u.threshold);
    const now = window.scrollY > threshold;
    if (now === on) return; // only write when it changes
    on = now;
    if (attribute) target.setAttribute(attribute, String(now));
    else target.classList.toggle(className, now);
  };
  window.addEventListener('scroll', update, { passive: true });
  return {
    users,
    update,
    unbind() {
      window.removeEventListener('scroll', update);
      if (!attribute) target.classList.toggle(className, before);
      else if (before === null) target.removeAttribute(attribute);
      else target.setAttribute(attribute, before);
    },
  };
}
