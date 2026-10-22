import * as React from 'react';
import type { CopyOptions } from '@starlove/ui/copy';
import { useCopy } from '../useCopy';
import { cx } from './cx';

/* ---------------- Pill ---------------- */

/** Pill looks beyond the outline default. Maps to `data-variant`. */
export type PillVariant = 'filled' | 'primary' | 'off';

export interface PillProps extends Omit<React.AllHTMLAttributes<HTMLElement>, 'as' | 'size'> {
  /** `filled`, `primary` (filled, with the binary-star rim on hover and focus) or `off` (dashed, not interactive). Omit for the outline. */
  variant?: PillVariant;
  /** `lg`: the call-to-action size. */
  size?: 'lg';
  /** The element: an `<a>` with `href`, a `<span>` for `off`, else a `<button type="button">`. */
  as?: React.ElementType;
}

/**
 * A small rounded button or link. Pair with `import '@starlove/ui/components/panel';`.
 *
 *   <Pill href="https://www.npmjs.com/package/@starlove/ui" variant="filled">npm</Pill>
 *   <Pill variant="off">Soon</Pill>
 */
export const Pill = React.forwardRef<HTMLElement, PillProps>(function Pill(
  { variant, size, as, className, type, ...rest },
  ref,
) {
  const Comp = (as ?? (rest.href != null ? 'a' : variant === 'off' ? 'span' : 'button')) as React.ElementType;
  return (
    <Comp
      ref={ref}
      className={cx('pill', className)}
      data-variant={variant}
      data-size={size}
      type={Comp === 'button' ? (type ?? 'button') : type}
      {...rest}
    />
  );
});

/** The out arrow for a link that leaves the site. */
function OutArrow() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M5 11 11 5M6 5h5v5" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ---------------- Panel ---------------- */

export type PanelProps = React.HTMLAttributes<HTMLDivElement>;

/**
 * The panel's surface: a padded grid of its parts. Pair with
 * `import '@starlove/ui/components/panel';`.
 */
export const Panel = React.forwardRef<HTMLDivElement, PanelProps>(function Panel({ className, ...rest }, ref) {
  return <div ref={ref} className={cx('panel', className)} {...rest} />;
});

export interface PanelHeadProps extends React.HTMLAttributes<HTMLElement> {
  /** The element: `summary` (the default, which opens and closes its `<details>`, with + and −) or a heading. */
  as?: React.ElementType;
}

/** The mono, spaced, uppercase header. */
export const PanelHead = React.forwardRef<HTMLElement, PanelHeadProps>(function PanelHead(
  { as: Comp = 'summary', className, ...rest },
  ref,
) {
  return <Comp ref={ref} className={cx('panel-head', className)} {...rest} />;
});

export interface PanelSectionProps extends React.DetailsHTMLAttributes<HTMLDetailsElement> {
  /** The words in its mono header. */
  label: React.ReactNode;
  /** Open at first; it opens and closes on its own after that. */
  defaultOpen?: boolean;
}

/** A part of the panel under a rule, edge to edge, that opens under its mono header: the second disclosure. */
export const PanelSection = React.forwardRef<HTMLDetailsElement, PanelSectionProps>(function PanelSection(
  { label, defaultOpen, className, children, ...rest },
  ref,
) {
  return (
    <details ref={ref} className={cx('panel-section', className)} open={defaultOpen || undefined} {...rest}>
      <summary className="panel-head">{label}</summary>
      {children}
    </details>
  );
});

export type PanelLinksProps = React.HTMLAttributes<HTMLUListElement>;

/** A list of pill links, each with a detail. Holds `<PanelLink>`s. */
export const PanelLinks = React.forwardRef<HTMLUListElement, PanelLinksProps>(function PanelLinks(
  { className, ...rest },
  ref,
) {
  return <ul ref={ref} className={cx('panel-links', className)} role="list" {...rest} />;
});

export interface PanelLinkProps extends Omit<React.LiHTMLAttributes<HTMLLIElement>, 'value'> {
  /** Where the pill goes. Without it the pill is `off`: dashed, not a link. */
  href?: string;
  /** A mono value beside the pill: a handle, a command. */
  value?: React.ReactNode;
  /** A quiet note beside the pill, or after the value. */
  note?: React.ReactNode;
  /** The pill's look. Default `filled`, or `off` without an `href`. */
  variant?: PillVariant;
  /** Show the out arrow. Default: when `href` starts with http. */
  external?: boolean;
  /** The link's rel. */
  rel?: string;
}

/** One row of `<PanelLinks>`: a pill (its children are the pill's words), then its detail. */
export const PanelLink = React.forwardRef<HTMLLIElement, PanelLinkProps>(function PanelLink(
  { href, value, note, variant, external, rel, children, ...rest },
  ref,
) {
  const out = external ?? (href != null && /^https?:/.test(href));
  return (
    <li ref={ref} {...rest}>
      <Pill href={href} rel={rel} variant={variant ?? (href == null ? 'off' : 'filled')}>
        {children}
        {out && <OutArrow />}
      </Pill>
      {(value != null || note != null) && (
        <span className="panel-detail">
          {value != null && <code>{value}</code>}
          {value != null && note != null && ' '}
          {note != null && <span className="panel-note">{note}</span>}
        </span>
      )}
    </li>
  );
});

export interface PanelRowsProps extends React.HTMLAttributes<HTMLUListElement> {
  /** Translated words for the Copy pills (`@starlove/ui/copy`). Read once, on mount. */
  copyLabels?: CopyOptions['labels'];
}

/** Rows of a name, a value and a Copy pill. Holds `<PanelRow>`s, and runs their Copy pills. */
export const PanelRows = React.forwardRef<HTMLUListElement, PanelRowsProps>(function PanelRows(
  { copyLabels, className, ...rest },
  forwarded,
) {
  const local = React.useRef<HTMLUListElement | null>(null);
  const setRef = React.useCallback(
    (node: HTMLUListElement | null) => {
      local.current = node;
      if (typeof forwarded === 'function') forwarded(node);
      else if (forwarded) forwarded.current = node;
    },
    [forwarded],
  );
  useCopy(local, { labels: copyLabels });
  return <ul ref={setRef} className={cx('panel-rows', className)} role="list" {...rest} />;
});

export interface PanelRowProps extends Omit<React.LiHTMLAttributes<HTMLLIElement>, 'value'> {
  /** The row's name. */
  name: React.ReactNode;
  /** A mono handle under the name. */
  handle?: React.ReactNode;
  /** A quiet note under the name. */
  note?: React.ReactNode;
  /** The mono value: selects whole on a click, and the Copy pill copies it. */
  value: React.ReactNode;
  /** What the Copy pill copies, for screen readers: "the import for everything". Default: the name, when it's text. */
  copyName?: string;
  /** The Copy pill's word. Default "Copy". */
  copyLabel?: string;
  /** Leave out the Copy pill. */
  noCopy?: boolean;
}

/** One row of `<PanelRows>`: the name (with an optional handle and note), the value and its Copy pill. */
export const PanelRow = React.forwardRef<HTMLLIElement, PanelRowProps>(function PanelRow(
  { name, handle, note, value, copyName, copyLabel = 'Copy', noCopy, ...rest },
  ref,
) {
  const id = React.useId();
  const what = copyName ?? (typeof name === 'string' ? name : undefined);
  return (
    <li ref={ref} {...rest}>
      <span className="panel-who">
        <span className="panel-name">{name}</span>
        {handle != null && <span className="panel-handle">{handle}</span>}
        {note != null && <span className="panel-note">{note}</span>}
      </span>
      <code className="panel-value" id={id}>
        {value}
      </code>
      {!noCopy && (
        <Pill data-copy-target={`#${id}`}>
          {copyLabel}
          {what && <span className="visually-hidden">{` ${what}`}</span>}
        </Pill>
      )}
    </li>
  );
});
