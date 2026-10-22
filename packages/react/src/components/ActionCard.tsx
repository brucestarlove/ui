import * as React from 'react';
import { Pill, type PillProps } from './Panel';
import { cx } from './cx';

/** The panel's id, shared by the toggle (aria-controls) and the panel. */
const PanelIdContext = React.createContext<string | undefined>(undefined);

export interface ActionCardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The panel's id, which the toggle's aria-controls names. Default: a generated one. */
  panelId?: string;
}

/**
 * A card whose main pill opens a panel across it: starscape.biz's support
 * card, every part of it, for any use. Compose it from its parts, in this
 * order, so the panel comes straight after its toggle in the page (the next
 * Tab goes into it) while the link keeps its place beside the toggle:
 *
 *   <ActionCard>
 *     <ActionCardCopy>
 *       <ActionCardLabel>Starscape UI</ActionCardLabel>
 *       <ActionCardTitle>Use it in your app.</ActionCardTitle>
 *       <ActionCardText>Two packages …</ActionCardText>
 *     </ActionCardCopy>
 *     <ActionCardToggle>Get started</ActionCardToggle>
 *     <ActionCardPanel>…<PanelLinks/>…<PanelSection label="Import paths"><PanelRows/></PanelSection></ActionCardPanel>
 *     <ActionCardLink href="/docs">Read the docs</ActionCardLink>
 *   </ActionCard>
 *
 * No state of its own: a native `<details>` opens the panel, so it works
 * before hydration and without JavaScript. Pair with
 * `import '@starlove/ui/components/action-card';` and `'@starlove/ui/components/panel'`.
 */
export const ActionCard = React.forwardRef<HTMLDivElement, ActionCardProps>(function ActionCard(
  { panelId: given, className, children, ...rest },
  ref,
) {
  const generated = React.useId();
  const panelId = given ?? generated;
  return (
    <div ref={ref} className={cx('action-card', className)} {...rest}>
      <PanelIdContext.Provider value={panelId}>{children}</PanelIdContext.Provider>
    </div>
  );
});

export type ActionCardCopyProps = React.HTMLAttributes<HTMLDivElement>;

/** The card's words: its label, heading and paragraph. */
export const ActionCardCopy = React.forwardRef<HTMLDivElement, ActionCardCopyProps>(function ActionCardCopy(
  { className, ...rest },
  ref,
) {
  return <div ref={ref} className={cx('action-card-copy', className)} {...rest} />;
});

export type ActionCardLabelProps = React.HTMLAttributes<HTMLParagraphElement>;

/** The mono, spaced, uppercase label with its + mark. */
export const ActionCardLabel = React.forwardRef<HTMLParagraphElement, ActionCardLabelProps>(function ActionCardLabel(
  { className, ...rest },
  ref,
) {
  return <p ref={ref} className={cx('action-card-label', className)} {...rest} />;
});

export interface ActionCardTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  /** The heading's level. Default `h2`. */
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
}

/** The display heading. */
export const ActionCardTitle = React.forwardRef<HTMLHeadingElement, ActionCardTitleProps>(function ActionCardTitle(
  { as: Comp = 'h2', className, ...rest },
  ref,
) {
  return <Comp ref={ref} className={cx('action-card-title', className)} {...rest} />;
});

export type ActionCardTextProps = React.HTMLAttributes<HTMLParagraphElement>;

/** The muted paragraph; its links are underlined. */
export const ActionCardText = React.forwardRef<HTMLParagraphElement, ActionCardTextProps>(function ActionCardText(
  { className, ...rest },
  ref,
) {
  return <p ref={ref} className={cx('action-card-text', className)} {...rest} />;
});

export interface ActionCardToggleProps extends React.DetailsHTMLAttributes<HTMLDetailsElement> {
  /** Open at first; it opens and closes on its own after that. */
  defaultOpen?: boolean;
}

/**
 * The primary pill that opens the panel; its chevron turns. A `<details>`
 * holding only its `<summary>`, so the panel can take a row of its own across
 * the card. Its children are the pill's words.
 */
export const ActionCardToggle = React.forwardRef<HTMLDetailsElement, ActionCardToggleProps>(function ActionCardToggle(
  { defaultOpen, className, children, ...rest },
  ref,
) {
  const panelId = React.useContext(PanelIdContext);
  return (
    <details ref={ref} className={cx('action-card-more', className)} open={defaultOpen || undefined} {...rest}>
      <summary className="pill" data-variant="primary" data-size="lg" aria-controls={panelId}>
        {children}
        <svg className="action-card-chevron" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path d="M4 6.5 8 10.5l4-4" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
    </details>
  );
});

export type ActionCardPanelProps = React.HTMLAttributes<HTMLDivElement>;

/** The panel across the card, below the buttons. Hidden while the toggle is closed. */
export const ActionCardPanel = React.forwardRef<HTMLDivElement, ActionCardPanelProps>(function ActionCardPanel(
  { className, id, ...rest },
  ref,
) {
  const panelId = React.useContext(PanelIdContext);
  return <div ref={ref} className={cx('action-card-panel panel', className)} id={panelId ?? id} {...rest} />;
});

export type ActionCardLinkProps = Omit<PillProps, 'as' | 'size'>;

/** The ghost pill link beside the toggle (it follows the panel in the page). */
export const ActionCardLink = React.forwardRef<HTMLElement, ActionCardLinkProps>(function ActionCardLink(
  { className, ...rest },
  ref,
) {
  return <Pill ref={ref} as="a" size="lg" className={cx('action-card-link', className)} {...rest} />;
});
