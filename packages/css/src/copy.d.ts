/**
 * Starscape copy — TypeScript declarations. See copy.js.
 */

/** Words the module says. Pass your own to initCopy to translate them. */
export declare const LABELS: {
  /** The word a button shows for two seconds after it copies. */
  copied: string;
  /** Said after a copy. `what` is the button's hidden suffix, trimmed ("the install command"), or "". */
  done: (what: string) => string;
  /** Said when the clipboard refuses and the text has been selected instead. */
  selected: (what: string) => string;
  /** Said when the clipboard refuses and nothing on the page shows the text. */
  failed: (what: string) => string;
};
export type CopyLabels = typeof LABELS;
/** How long a button reads "Copied". */
export declare const COPIED_MS: number;
/** How long the live region waits, emptied, before it speaks. */
export declare const SPEAK_MS: number;
export interface CopyOptions {
  /** Your own words, to translate the module's. */
  labels?: Partial<CopyLabels>;
}
/**
 * Makes every copy button under root (or root itself) work, now and as
 * they're added: `button[data-copy="text"]` and `button[data-copy-target="#id"]`.
 * Sets <html data-js>, which shows them (components/copy.css).
 * Returns a function that undoes what this call did.
 */
export declare function initCopy(root?: Document | Element | DocumentFragment, options?: CopyOptions): () => void;
