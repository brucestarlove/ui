import * as React from 'react';
import { cx } from './cx';
import { tooltip, type TooltipPlacement } from './tooltip';

export interface HelpLinkProps
  extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'children'> {
  /** The docs page to open, anchor included. */
  href: string;
  /** One short sentence saying what the page explains. It is the tooltip and
   *  the accessible name ("<tip> (opens the docs in a new tab)"). */
  tip: string;
  /** Which side the tooltip opens on (default `top`). Mount
   *  `useTooltipPlacement()` near the root to flip it near an edge. */
  placement?: TooltipPlacement;
}

/**
 * A small circled "?" that explains one thing in a tooltip and opens the right
 * docs page in a new tab, so an app keeps what is on screen. A plain link: no
 * JavaScript, hover and keyboard focus show the tooltip. Put it straight after
 * the label's text. `href` is an https:// address or a root-relative path (`/docs/…`);
 * anything else renders nothing and warns. `className`, `ref` and other anchor
 * props pass through; `target`, `rel`, the accessible name, the tooltip and the
 * content are fixed.
 *
 *   <label>Remote agents<HelpLink href="https://docs.starscape.app/orbit/agents/#from-another-computer"
 *     tip="Connect an agent that runs on another computer" /></label>
 *
 * Pair with `import '@starlove/ui/components/help-link';` and
 * `import '@starlove/ui/components/tooltip';` (the tooltip is `[data-tooltip]`).
 */
export const HelpLink = React.forwardRef<HTMLAnchorElement, HelpLinkProps>(
  function HelpLink({ href, tip, placement, className, ...rest }, ref) {
    // An https:// address or a root-relative path; never javascript:, data:, //host or /\host.
    if (typeof href !== 'string' || !/^(https:\/\/|\/(?![\/\\]))/i.test(href)) {
      console.warn(`HelpLink: refused href ${JSON.stringify(href)}; use an https:// address or a root-relative path`);
      return null;
    }
    return (
      <a
        {...rest}
        ref={ref}
        className={cx('help-link', className)}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        referrerPolicy="no-referrer"
        aria-label={`${tip} (opens the docs in a new tab)`}
        aria-labelledby={undefined}
        dangerouslySetInnerHTML={undefined}
        {...tooltip(tip, placement)}
      >
        {null}
      </a>
    );
  },
);
