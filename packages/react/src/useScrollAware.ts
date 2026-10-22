import { useEffect, type RefObject } from 'react';
import { setupScrollAware, type ScrollAwareOptions } from '@starlove/ui/scroll-aware';

export interface UseScrollAwareOptions extends Omit<ScrollAwareOptions, 'target'> {
  /**
   * Where the mark goes: an element, or a ref to one (read when the effect
   * runs). Default `document.body`. A ref that isn't attached, or `null`,
   * binds nothing.
   */
  target?: Element | RefObject<Element | null> | null;
}

const isRef = (t: unknown): t is RefObject<Element | null> =>
  typeof t === 'object' && t !== null && 'current' in t;

/**
 * Marks that the page has scrolled, through `@starlove/ui/scroll-aware`.
 * By default it toggles `body.is-scrolled` once `window.scrollY` passes
 * 4 px, which the `.topbar` (`components/topbar.css`) lights its glass from.
 * Or it sets an attribute on your element, `"true"` past the threshold and
 * `"false"` before it, as starscape.biz's header does:
 *
 *   useScrollAware();                                   // body.is-scrolled past 4 px
 *   useScrollAware({ threshold: 80 });                  // a later trigger
 *   useScrollAware({ className: 'has-scrolled' });      // another class
 *   const header = useRef<HTMLElement>(null);
 *   useScrollAware({ target: header, attribute: 'data-elevated', threshold: 24 });
 *
 * It marks on mount (a page can open scrolled), listens passively, and puts
 * the target back as it was on unmount. Hooks that share a target and mark
 * share one listener, and the smallest threshold decides; the mark stays
 * until the last of them unmounts. `threshold: Infinity` binds nothing.
 */
export function useScrollAware({
  threshold = 4,
  className = 'is-scrolled',
  target,
  attribute,
}: UseScrollAwareOptions = {}): void {
  useEffect(() => {
    const el = isRef(target) ? target.current : target;
    if (target !== undefined && !el) return;
    return setupScrollAware({ threshold, className, attribute, ...(el ? { target: el } : {}) });
  }, [threshold, className, attribute, target]);
}
