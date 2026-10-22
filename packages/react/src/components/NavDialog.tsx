import * as React from 'react';
import { initNavDialogs, type NavDialogOptions } from '@starlove/ui/nav-dialog';
import { cx } from './cx';

export type { NavDialogOptions };

/**
 * Enhance your own `<dialog data-nav-dialog>` markup: mounts on the element,
 * tears down on unmount (so StrictMode's double mount leaves one binding).
 * Options are read once, on mount; a `data-close-media` on the dialog wins.
 *
 *   const ref = useRef<HTMLDialogElement>(null);
 *   useNavDialog(ref, { closeMedia: '(min-width: 901px)' });
 *
 * Pair with `import '@starlove/ui/components/nav-dialog';`.
 */
export function useNavDialog(
  ref: React.RefObject<HTMLDialogElement | null>,
  options?: NavDialogOptions,
): void {
  const opts = React.useRef(options);
  React.useEffect(() => {
    if (!ref.current) return;
    return initNavDialogs(ref.current, opts.current);
  }, [ref]);
}

export interface NavDialogProps
  extends Omit<React.DialogHTMLAttributes<HTMLDialogElement>, 'open' | 'children'> {
  /** The id its `<NavDialogTrigger controls>` names. */
  id: string;
  /** The dialog's accessible name, and its nav's. Default "Menu". */
  label?: string;
  /** The start of the top row: your brand, usually a link home. */
  brand?: React.ReactNode;
  /** The Close button's text. Default "Close". */
  closeLabel?: string;
  /** Under the links: a theme switch, a call to action. */
  foot?: React.ReactNode;
  /**
   * The app's wide layout as a media query, e.g. `"(min-width: 901px)"`: the
   * dialog closes when it starts to match. Read once, on mount.
   */
  closeMedia?: string;
  /** The links, as `<a>` elements (or a `<ul>` of them); mark the current page with `aria-current="page"`. */
  children: React.ReactNode;
}

/**
 * The phone menu: a full-screen native `<dialog>` with a top row (your brand
 * and Close), big links and a foot. `showModal()` makes the page behind inert,
 * keeps focus inside and closes on Escape; it also closes on Close, on any
 * link, and past `closeMedia`, and focus returns to the trigger. Open it with
 * `<NavDialogTrigger controls={id}>`. Without JavaScript it never opens, and
 * the trigger is a link to your site map instead.
 *
 * Pair with `import '@starlove/ui/components/nav-dialog';`.
 */
export const NavDialog = React.forwardRef<HTMLDialogElement, NavDialogProps>(
  function NavDialog(
    { id, label = 'Menu', brand, closeLabel = 'Close', foot, closeMedia, className, children, ...rest },
    forwarded,
  ) {
    const local = React.useRef<HTMLDialogElement | null>(null);
    const setRef = React.useCallback(
      (node: HTMLDialogElement | null) => {
        local.current = node;
        if (typeof forwarded === 'function') forwarded(node);
        else if (forwarded) forwarded.current = node;
      },
      [forwarded],
    );
    useNavDialog(local);

    return (
      <dialog
        ref={setRef}
        id={id}
        className={cx('nav-dialog', className)}
        aria-label={label}
        data-nav-dialog=""
        data-close-media={closeMedia}
        {...rest}
      >
        <div className="nav-dialog-top">
          {brand}
          <button type="button" className="nav-dialog-close" data-nav-dialog-close="">
            {closeLabel}
          </button>
        </div>
        <nav className="nav-dialog-links" aria-label={label}>
          {children}
        </nav>
        {foot != null && <div className="nav-dialog-foot">{foot}</div>}
      </dialog>
    );
  },
);

export interface NavDialogTriggerProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  /** The `<NavDialog>`'s id. */
  controls: string;
  /** Where the trigger goes without JavaScript: the page's site map or footer nav, e.g. `"#sitemap"`. */
  fallbackHref: string;
}

/**
 * The menu's trigger: a button that opens `<NavDialog id={controls}>`, and
 * beside it a plain link to `fallbackHref` for when JavaScript doesn't run.
 * `<html data-js>` shows one or the other, from the first paint when the app
 * sets it early (theme-init does). Show the pair only where your inline nav
 * doesn't fit; that's your CSS, at your breakpoint.
 */
export const NavDialogTrigger = React.forwardRef<HTMLButtonElement, NavDialogTriggerProps>(
  function NavDialogTrigger({ controls, fallbackHref, className, children = 'Menu', ...rest }, ref) {
    return (
      <>
        <button
          ref={ref}
          type="button"
          className={cx('nav-dialog-open', className)}
          data-nav-dialog-open={controls}
          aria-controls={controls}
          aria-expanded={false}
          aria-haspopup="dialog"
          {...rest}
        >
          {children}
        </button>
        <a className={cx('nav-dialog-fallback', className)} href={fallbackHref}>
          {children}
        </a>
      </>
    );
  },
);
