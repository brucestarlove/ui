/**
 * Starscape gallery — TypeScript declarations. See gallery.js.
 */

/** The image after (+1) or before (-1) i, wrapping at the ends. */
export declare const step: (i: number, delta: number, n: number) => number;
export declare const position: (i: number, n: number) => string;
export interface Source {
  url: string;
  w: number;
}
/**
 * A srcset's width candidates, smallest first, read as the HTML standard reads
 * them: a URL runs to whitespace, so commas inside one (CDN paths, data: URLs)
 * stay. A candidate counts only with exactly one width above zero ("960w");
 * density candidates and anything malformed are skipped.
 */
export declare function parseSrcset(srcset: string | null | undefined): Source[];
/** The smallest candidate at least `need` pixels wide, or the largest there is. */
export declare const pickSource: (set: Source[], need: number) => Source | null;
/**
 * The image's drawn size on a stage of sw × sh. Fit shows all of it, filling
 * the width shows it as wide as the stage for scrolling; neither enlarges it.
 */
export declare function fitBox(w: number, h: number, sw: number, sh: number, fill: boolean): {
  width: number;
  height: number;
};
/** Whether filling the width is worth offering: the image overflows the stage and fit shrinks it to under three quarters. */
export declare function canFill(w: number, h: number, sw: number, sh: number): boolean;
/**
 * A touch gesture's verdict: 1 for the next image (finger moved left), -1 for
 * the previous one, 0 for neither. It must be mostly horizontal, and either
 * long (48 px) or a quick flick (24 px at 0.4 px a millisecond).
 */
export declare function swipe(dx: number, dy: number, ms: number): -1 | 0 | 1;
/** A size from data-width or data-height: a finite number above zero, or else the fallback (at least 1). */
export declare function dimension(value: string | undefined, fallback: number): number;
/** Whether the browser has a modal dialog. Without one, the thumbnails stay plain links to the images. */
export declare function supportsDialog(scope?: {
  HTMLDialogElement?: unknown;
}): boolean;
/** Words the lightbox says. Pass your own to initGalleries to translate them. */
export declare const LABELS: {
  close: string;
  previous: string;
  next: string;
  fill: string;
  fit: string;
  /** The lightbox's name when the gallery has no aria-label or aria-labelledby. */
  dialog: string;
  position: (i: number, n: number) => string;
};
export type Labels = typeof LABELS;
export interface GalleryOptions {
  labels?: Partial<Labels>;
}
/**
 * Enhances every [data-gallery] under root (or root itself) that isn't yet:
 * safe to call again, and on markup added later. Returns a function that
 * undoes what this call did.
 *
 * An open lightbox holds one history entry, its URL unchanged, so Back
 * closes it; closed any other way, it steps back over the entry. The undo
 * closes an open lightbox and takes its entry with it.
 */
export declare function initGalleries(root?: ParentNode, options?: GalleryOptions): () => void;
