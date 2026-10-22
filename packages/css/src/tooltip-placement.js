/**
 * Starscape v3 — tooltip placement for the CSS tooltip (components/tooltip).
 *
 *   import { setupTooltipPlacement } from '@starlove/ui/tooltip-placement';
 *   const undo = setupTooltipPlacement();   // once, anywhere; safe to call again
 *
 * The tooltip itself is CSS: a [data-tooltip] trigger's ::after, shown on
 * :hover and :focus-visible, on the side data-tooltip-placement names (top by
 * default). It works with no JavaScript. This engine adds three things:
 *
 *   1. The flip. On hover and focus it measures the trigger and sets
 *      data-tooltip-resolved to the side that fits: the preferred one when it
 *      has room (verticalGap above or below, horizontalGap beside), else the
 *      opposite. tooltip.css prefers data-tooltip-resolved when it's set.
 *   2. Clearance below a sticky or fixed header. Room above is measured from
 *      the header's bottom edge, not the window's top, and a tooltip short of
 *      it opens below: it never opens underneath the header. The header is
 *      found by the `header` selector (default "header, .topbar": those whose
 *      position is fixed or sticky, that start above the trigger, overlap it
 *      from side to side and don't contain it), or given as `insetTop`, in px
 *      or as a function of the trigger.
 *   3. Escape dismisses the tooltip on show without moving the pointer or
 *      focus (WCAG 1.4.13): it sets data-tooltip-dismissed, which tooltip.css
 *      hides. The next hover or focus shows it again; the window coming back
 *      into focus doesn't count. That Escape goes no further (preventDefault),
 *      so a dialog around the trigger closes on the next one.
 *
 * Placement is checked again on scroll and resize while a tooltip shows.
 * Idempotent and reference counted: each call returns its own undo, and the
 * listeners go with the last one (the first call's options hold). SSR-safe.
 */

/** Where the engine looks for sticky and fixed headers, unless told otherwise. */
export const HEADER_SELECTOR = 'header, .topbar';

const noop = () => {};
let users = 0;
let unwire = null;

/**
 * @param {import('./tooltip-placement').TooltipPlacementOptions} [options]
 * @returns {() => void} undo
 */
export function setupTooltipPlacement(options = {}) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return noop;
  if (users++ === 0) unwire = wire(options);
  let done = false;
  return () => {
    if (done) return;
    done = true;
    if (--users > 0) return;
    unwire?.();
    unwire = null;
  };
}

const finite = (n) => (typeof n === 'number' && Number.isFinite(n) ? n : 0);
const isTrigger = (el) => el instanceof Element && el.hasAttribute('data-tooltip');

function wire(options) {
  const verticalGap = typeof options.verticalGap === 'number' ? options.verticalGap : 80;
  const horizontalGap = typeof options.horizontalGap === 'number' ? options.horizontalGap : 240;
  const insetTop = options.insetTop;
  const headers = options.header === undefined ? HEADER_SELECTOR : options.header;

  /** How far down from the window's top a sticky or fixed header covers the trigger's column. */
  function clearance(el, rect) {
    if (typeof insetTop === 'number') return finite(insetTop);
    if (typeof insetTop === 'function') {
      try {
        return finite(insetTop(el));
      } catch {
        return 0;
      }
    }
    if (!headers) return 0;
    let bottom = 0;
    for (const h of document.querySelectorAll(headers)) {
      if (h.contains(el)) continue; // a trigger in the header: the header is its own ground
      const position = getComputedStyle(h).position;
      if (position !== 'fixed' && position !== 'sticky') continue;
      const r = h.getBoundingClientRect();
      if (r.height === 0 || r.top > rect.top || r.right <= rect.left || r.left >= rect.right) continue;
      bottom = Math.max(bottom, r.bottom);
    }
    return bottom;
  }

  /** Sets data-tooltip-resolved on one trigger. */
  function resolve(el) {
    const preferred = el.getAttribute('data-tooltip-placement') || 'top';
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth || document.documentElement.clientWidth;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    let resolved = preferred;
    if (preferred === 'top' || preferred === 'bottom') {
      const inset = Math.max(0, clearance(el, rect));
      const above = rect.top - inset; // room above, below any header
      const below = vh - rect.bottom;
      if (preferred === 'top') {
        // Short of room above: below, if it has room, and always when a header
        // is in the way, since nobody can read a tooltip underneath it.
        if (above < verticalGap && (below >= verticalGap || inset > 0)) resolved = 'bottom';
      } else if (below < verticalGap && above >= verticalGap) {
        resolved = 'top';
      }
    } else if (preferred === 'left') {
      if (rect.left < horizontalGap && vw - rect.right >= horizontalGap) resolved = 'right';
    } else if (preferred === 'right') {
      if (vw - rect.right < horizontalGap && rect.left >= horizontalGap) resolved = 'left';
    } else {
      return; // a placement it doesn't know: the CSS decides
    }
    el.setAttribute('data-tooltip-resolved', resolved);
  }

  /** The triggers whose tooltip shows now: under the pointer, and with keyboard focus. */
  function showing() {
    const list = [...document.querySelectorAll('[data-tooltip]:hover')];
    const focused = document.activeElement;
    if (isTrigger(focused) && focused.matches(':focus-visible') && !list.includes(focused)) list.push(focused);
    return list.filter((el) => el.getAttribute('data-tooltip') && !el.hasAttribute('data-tooltip-dismissed'));
  }

  const findTrigger = (target) => (target instanceof Element ? target.closest('[data-tooltip]') : null);
  const undismiss = (el) => el.removeAttribute('data-tooltip-dismissed');
  /** The trigger that had focus when the window lost it: focus coming back to it isn't a new focus. */
  let leftWith = null;

  function onOver(e) {
    const el = findTrigger(e.target);
    if (!el) return;
    // A new hover: the pointer came onto the trigger from outside it.
    if (!(e.relatedTarget instanceof Node && el.contains(e.relatedTarget))) undismiss(el);
    resolve(el);
  }

  function onFocusIn(e) {
    const el = findTrigger(e.target);
    if (el) {
      if (e.relatedTarget || el !== leftWith) undismiss(el);
      resolve(el);
    }
    leftWith = null;
  }

  function onFocusOut(e) {
    const el = findTrigger(e.target);
    leftWith = el && !e.relatedTarget && !document.hasFocus() ? el : null;
  }

  function onKeyDown(e) {
    if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing) return;
    const shown = showing();
    if (!shown.length) return;
    for (const el of shown) el.setAttribute('data-tooltip-dismissed', '');
    e.preventDefault();
  }

  // Scrolling carries triggers under a sticky header, and resizing changes
  // the room: check whatever shows again, once a frame at most.
  let frame = 0;
  function onMove() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      showing().forEach(resolve);
    });
  }

  // mouseover and focusin bubble, so delegated listeners cover the document.
  document.addEventListener('mouseover', onOver, true);
  document.addEventListener('focusin', onFocusIn, true);
  document.addEventListener('focusout', onFocusOut, true);
  document.addEventListener('keydown', onKeyDown);
  window.addEventListener('scroll', onMove, { passive: true, capture: true });
  window.addEventListener('resize', onMove, { passive: true });

  return () => {
    document.removeEventListener('mouseover', onOver, true);
    document.removeEventListener('focusin', onFocusIn, true);
    document.removeEventListener('focusout', onFocusOut, true);
    document.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('scroll', onMove, { capture: true });
    window.removeEventListener('resize', onMove);
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    leftWith = null;
    for (const el of document.querySelectorAll('[data-tooltip-resolved], [data-tooltip-dismissed]')) {
      el.removeAttribute('data-tooltip-resolved');
      el.removeAttribute('data-tooltip-dismissed');
    }
  };
}
