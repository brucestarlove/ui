/**
 * Starscape tooltip-placement engine — TypeScript declarations. See tooltip-placement.js.
 */

export interface TooltipPlacementOptions {
  /**
   * Pixels needed in the preferred top/bottom direction before the engine
   * accepts it. If less, flips. Default 80 (covers single-line tooltips
   * with margin to spare). Above is measured from a sticky header's bottom.
   */
  verticalGap?: number;

  /**
   * Pixels needed in the preferred left/right direction. Default 240
   * (covers most short tooltip content).
   */
  horizontalGap?: number;

  /**
   * How far down from the window's top a sticky or fixed header covers the
   * page, in px, or a function of the trigger that returns it (called on
   * every hover and focus), e.g. `() => header.getBoundingClientRect().bottom`.
   * Given, it replaces the `header` lookup.
   */
  insetTop?: number | ((trigger: Element) => number);

  /**
   * A selector for the headers to clear: of those it matches, the ones with
   * `position: fixed` or `sticky` that start above the trigger, overlap it
   * from side to side and don't contain it. Default `"header, .topbar"`;
   * `null` or `""` looks for none.
   */
  header?: string | null;
}

/** The default `header` selector. */
export declare const HEADER_SELECTOR: 'header, .topbar';

/**
 * Mount the tooltip placement engine. On hover and focus of any element
 * carrying `data-tooltip`, sets `data-tooltip-resolved` to the placement that
 * fits (preferring `data-tooltip-placement` when it has room), clear of any
 * sticky or fixed header; Escape dismisses the tooltip on show without moving
 * the pointer or focus (`data-tooltip-dismissed`), until the next hover or
 * focus.
 *
 * Idempotent and reference counted: each call returns its own undo, and the
 * last undo removes the listeners and the attributes. SSR-safe.
 */
export declare function setupTooltipPlacement(
  options?: TooltipPlacementOptions
): () => void;
