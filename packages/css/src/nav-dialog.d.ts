/**
 * Starscape nav-dialog — TypeScript declarations. See nav-dialog.js.
 */

/** Whether the browser has a modal dialog. Without one, the page keeps its no-JavaScript menu: the link to the site map. */
export declare function supportsDialog(scope?: {
  HTMLDialogElement?: unknown;
}): boolean;

export interface NavDialogOptions {
  /**
   * A media query for the app's wide layout, e.g. `"(min-width: 901px)"`: the
   * dialog closes when it starts to match, since the button that opened it
   * goes with the phone layout. A dialog's own `data-close-media` wins.
   */
  closeMedia?: string;
}

/**
 * Enhances every `dialog[data-nav-dialog]` under root (or root itself) that
 * isn't yet: safe to call again, and on markup added later. A button with
 * `data-nav-dialog-open="<the dialog's id>"` opens it with `showModal()`; it
 * closes on its `[data-nav-dialog-close]` button, on Escape, on any link
 * inside it, and when `data-close-media` starts to match. Focus returns to the
 * button that opened it. Sets `<html data-js>`. Returns a function that undoes
 * what this call did.
 */
export declare function initNavDialogs(root?: ParentNode | null, options?: NavDialogOptions): () => void;
