/**
 * Starscape scroll-aware — TypeScript declarations. See scroll-aware.js.
 */

export interface ScrollAwareOptions {
  /**
   * The mark goes on once `window.scrollY` is greater than this many pixels.
   * Default 4. `Infinity` never passes, so nothing is bound.
   */
  threshold?: number;
  /** The class toggled on the target, when no `attribute` is given. Default `"is-scrolled"`. */
  className?: string;
  /** Where the mark goes. Default `document.body`; `null` binds nothing. */
  target?: Element | null;
  /**
   * Mark with this attribute instead of a class: `"true"` past the
   * threshold, `"false"` before it (starscape.biz's header: `data-elevated`).
   */
  attribute?: string;
}

/**
 * Marks that the page has scrolled: `body.is-scrolled` by default, or an
 * attribute on a target. Marks at once, then follows a passive scroll
 * listener. Idempotent per target and mark: calls share one listener and the
 * smallest threshold decides; each returns its own undo, and the last undo
 * removes the listener and restores the target. SSR-safe.
 */
export declare function setupScrollAware(options?: ScrollAwareOptions): () => void;
