/**
 * Starscape v3 — reveal: sections ease in as they arrive.
 *
 *   <section data-reveal>…</section>
 *
 *   import '@starlove/ui/utilities/reveal';
 *   import { initReveal } from '@starlove/ui/reveal';
 *   const undo = initReveal();
 *
 * Elements hide only once this runs (it sets <html data-reveal-on>), so a page
 * is complete without JavaScript. Nothing hides under reduced motion or in
 * capture mode (?shot), and turning reduced motion on later shows everything
 * at once. Each element gets data-revealed when it arrives and is then left
 * alone. Call initReveal() again for markup added later: elements it already
 * watches are skipped.
 *
 * Ported from starscape.biz (src/scripts/reveal.ts, 2026-10-21).
 */
import { capture, onPrefs, reducedMotion } from './prefs.js';

const watched = new WeakSet();
let observer = null;
let users = 0;
let offPrefs = null;

function showAll() {
  for (const el of document.querySelectorAll('[data-reveal]')) el.setAttribute('data-revealed', '');
}

/**
 * @param {{ root?: ParentNode, rootMargin?: string }} [options]
 * @returns {() => void} undo: stops watching and shows everything
 */
export function initReveal(options = {}) {
  if (typeof document === 'undefined') return () => {};
  const html = document.documentElement;
  html.setAttribute('data-js', '');
  if (capture() || reducedMotion() || typeof IntersectionObserver !== 'function') return () => {};
  const root = options.root ?? document;
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.setAttribute('data-revealed', '');
        observer.unobserve(e.target);
      }
    },
    { rootMargin: options.rootMargin ?? '0px 0px -10% 0px' },
  );
  html.setAttribute('data-reveal-on', '');
  // This call's own elements, so its undo can let go of them even while
  // another caller keeps the observer (the 3.4.0 security review): an observer
  // holds its targets, and a single-page app detaches them.
  const mine = [];
  for (const el of root.querySelectorAll('[data-reveal]')) {
    if (watched.has(el) || el.hasAttribute('data-revealed')) continue;
    watched.add(el);
    mine.push(el);
    observer.observe(el);
  }
  offPrefs ??= onPrefs(() => {
    if (reducedMotion() || capture()) showAll();
  });
  users++;
  let done = false;
  return () => {
    if (done) return;
    done = true;
    for (const el of mine) {
      observer?.unobserve(el);
      watched.delete(el);
      el.setAttribute('data-revealed', '');
    }
    if (--users > 0) return;
    observer?.disconnect();
    observer = null;
    offPrefs?.();
    offPrefs = null;
    showAll();
    html.removeAttribute('data-reveal-on');
  };
}
