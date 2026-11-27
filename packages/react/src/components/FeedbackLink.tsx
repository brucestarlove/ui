import * as React from 'react';
import { feedbackUrl, type FeedbackApp } from '@starlove/ui/feedback-link';
import { cx } from './cx';
import { tooltip, type TooltipPlacement } from './tooltip';

export interface FeedbackLinkProps
  extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'children' | 'href'> {
  /** Which app this is: one of `orbit`, `nebula`, `account`, `suite`, `pulse`
   *  or `starscape-app`. Anything else throws. */
  app: FeedbackApp;
  /** The app's version, a plain release name such as `2.0.0`. Leave it out in
   *  development. A value that is not one is left out of the link. */
  version?: string;
  /** Show the word "Feedback" beside the bubble (a menu, a footer). Without
   *  it the link is the bubble alone. */
  label?: boolean;
  /** Which side the tooltip opens on (default `top`). Mount
   *  `useTooltipPlacement()` near the root to flip it near an edge. */
  placement?: TooltipPlacement;
}

/**
 * The one "send feedback" button every Starscape app carries: a speech bubble
 * with an exclamation mark, a plain link to the feedback form at starscape.app
 * that opens in a new tab, so an app keeps what is on screen. The link carries
 * the app's id and version and nothing else (`feedbackUrl` in
 * `@starlove/ui/feedback-link`). No JavaScript; hover and keyboard focus show
 * the tooltip. `className`, `ref` and other anchor props pass through; `href`,
 * `target`, `rel`, the accessible name, the tooltip and the content are fixed.
 *
 *   <FeedbackLink app="orbit" version={__APP_VERSION__} />          // the bubble alone
 *   <FeedbackLink app="orbit" version={__APP_VERSION__} label />    // with the word
 *
 * Pair with `import '@starlove/ui/components/feedback-link';` and
 * `import '@starlove/ui/components/tooltip';` (the tooltip is `[data-tooltip]`).
 */
export const FeedbackLink = React.forwardRef<HTMLAnchorElement, FeedbackLinkProps>(
  function FeedbackLink({ app, version, label, placement, className, ...rest }, ref) {
    return (
      <a
        {...rest}
        ref={ref}
        className={cx('feedback-link', className)}
        href={feedbackUrl({ app, version })}
        target="_blank"
        rel="noopener noreferrer"
        referrerPolicy="no-referrer"
        aria-label="Send feedback"
        data-variant={label ? 'label' : undefined}
        aria-labelledby={undefined}
        dangerouslySetInnerHTML={undefined}
        {...tooltip('Report a problem or share an idea', placement)}
      >
        {label ? 'Feedback' : null}
      </a>
    );
  },
);
