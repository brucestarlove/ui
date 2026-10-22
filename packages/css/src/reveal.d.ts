/**
 * Starscape reveal — TypeScript declarations. See reveal.js.
 */

export interface RevealOptions {
  /** Where to look for [data-reveal] elements. Default: the document. */
  root?: ParentNode;
  /** When an element counts as arrived. Default '0px 0px -10% 0px'. */
  rootMargin?: string;
}

/** Eases [data-reveal] elements in as they arrive. Returns an undo that shows everything. */
export declare function initReveal(options?: RevealOptions): () => void;
