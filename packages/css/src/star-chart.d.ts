/**
 * Starscape star chart in the browser — TypeScript declarations. See star-chart.js.
 */

/** Fired on a full chart's frame when a star is chosen. It bubbles; cancel it to keep the selection as it is. */
export declare const SELECT_EVENT: 'star-chart:select';
/** Where the tooltip looks for headers to keep clear of, unless told otherwise. */
export declare const HEADER_SELECTOR: 'header, .topbar';

export interface StarSelectDetail {
  /** The chosen star. */
  slug: string;
  /** true for a click or tap, false for Enter: a site can bring its card into view after a tap and leave the page still after Enter. */
  pointer: boolean;
}

/** So `addEventListener(SELECT_EVENT, (e) => e.detail.slug)` is typed, on a chart's frame or the document. */
declare global {
  interface HTMLElementEventMap {
    'star-chart:select': CustomEvent<StarSelectDetail>;
  }
  interface DocumentEventMap {
    'star-chart:select': CustomEvent<StarSelectDetail>;
  }
}

export interface StarChartInitOptions {
  /**
   * Headers the tooltip keeps clear of: the fixed or sticky elements this
   * selector matches, in the window's top half, across the chart. Default
   * `"header, .topbar"`; `null` or `""` looks for none.
   */
  header?: string | null;
  /** How far down the window a header covers it, in px, or a function that says (called at every placement). Replaces the `header` lookup. */
  insetTop?: number | (() => number);
}

/**
 * Enhances every `[data-star-chart]` under root (or root itself) that isn't
 * yet: the roving tabindex and the arrow keys, the tooltip, selection in full
 * mode, the figures drawing in. Idempotent: call it again for markup added
 * later. Returns a teardown that puts the markup back as it was. SSR-safe;
 * nothing runs until it's called.
 */
export declare function initStarCharts(root?: ParentNode, options?: StarChartInitOptions): () => void;

/**
 * Marks a chart's selected star (`aria-current="true"`) and, on an enhanced
 * chart, makes it the star Tab enters at. `null` clears the selection. Returns
 * false, changing nothing, when the chart has no such star.
 */
export declare function setCurrent(chart: Element, slug: string | null): boolean;

/** Whether a click belongs to the browser: a modifier key (a new tab or window) or not the main button. */
export declare function modified(event: MouseEvent): boolean;

export type TipPoint = readonly [number, number];

/** Everything placeTip weighs, in the frame's coordinates (px). */
export interface TipLayout {
  /** The star's centre. */
  star: TipPoint;
  /** Every other star's centre. Not the star itself: sitting beside it is the point. */
  others: readonly TipPoint[];
  /** A star's hit area, as a radius. A tooltip that reaches into it covers the star. */
  reach: number;
  /** The tooltip's width and height. */
  size: TipPoint;
  /** The frame's width and height. The tooltip stays inside it from side to side. */
  frame: TipPoint;
  /** The part of the screen a reader can see, top and bottom: below the header, above the window's foot. */
  view: { top: number; bottom: number };
  /** Space between the star and the tooltip. */
  gap: number;
}

/**
 * Where the tooltip opens: its top-left corner, in the frame's coordinates.
 * Below and to the right first; another side wins when it keeps the tooltip
 * on screen and clear of the header, then when it covers fewer other stars,
 * then when it stays inside the frame, then when it needn't be pushed in from
 * the frame's edge. Pure.
 */
export declare function placeTip(layout: TipLayout): [number, number];

declare global {
  interface HTMLElementEventMap {
    'star-chart:select': CustomEvent<StarSelectDetail>;
  }
  interface DocumentEventMap {
    'star-chart:select': CustomEvent<StarSelectDetail>;
  }
}
