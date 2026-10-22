import * as React from 'react';
import { useCopy } from '../useCopy';
import { cx } from './cx';

export interface CodeBlockProps extends React.HTMLAttributes<HTMLElement> {
  /** Filename/label shown in the header. Omit to hide the header. */
  name?: React.ReactNode;
  /** Code as a string (rendered inside `<pre><code>`); or pass children. */
  code?: string;
  /** Gutter line numbers. */
  numbered?: boolean;
  /** Soft-wrap long lines instead of horizontal scroll. */
  wrap?: boolean;
  /**
   * Your own Copy handler: shows a Copy button that calls it. Without it, a
   * `code` string gets a Copy button that `@starlove/ui/copy` runs.
   */
  onCopy?: () => void;
  /** The Copy button's word. Default "Copy". */
  copyLabel?: string;
  /** The word the built-in Copy button shows for two seconds after it copies. Default "Copied". */
  copiedLabel?: string;
}

/**
 * Code block with optional filename header + copy button. With no `onCopy` but
 * a `code` string, the Copy button copies the code through `@starlove/ui/copy`:
 * it reads "Copied" for two seconds, a polite live region says so, and if the
 * clipboard refuses, the code is selected for Ctrl+C. Without JavaScript (server
 * rendering before hydration) that button is hidden.
 *
 * Pair with `import '@starlove/ui/components/code-block';`.
 */
export const CodeBlock = React.forwardRef<HTMLElement, CodeBlockProps>(
  function CodeBlock(
    { name, code, numbered, wrap, onCopy, copyLabel = 'Copy', copiedLabel, className, children, ...rest },
    forwarded,
  ) {
    const local = React.useRef<HTMLElement | null>(null);
    const setRef = React.useCallback(
      (node: HTMLElement | null) => {
        local.current = node;
        if (typeof forwarded === 'function') forwarded(node);
        else if (forwarded) forwarded.current = node;
      },
      [forwarded],
    );
    const codeId = React.useId();
    const builtIn = !onCopy && code != null;
    useCopy(local, copiedLabel ? { labels: { copied: copiedLabel } } : undefined);
    const showHeader = name != null || onCopy || code != null;

    return (
      <figure ref={setRef} className={cx('code-block', className)} {...rest}>
        {showHeader && (
          <figcaption className="code-block-head">
            {name != null && <span className="code-block-name">{name}</span>}
            {onCopy ? (
              <button type="button" className="code-block-copy" onClick={onCopy}>
                {copyLabel}
              </button>
            ) : builtIn ? (
              <button type="button" className="code-block-copy" data-copy-target={`#${codeId}`}>
                {copyLabel}
                {typeof name === 'string' && <span className="visually-hidden">{` ${name}`}</span>}
              </button>
            ) : null}
          </figcaption>
        )}
        <pre
          data-numbered={numbered ? '' : undefined}
          data-wrap={wrap ? '' : undefined}
        >
          <code id={builtIn ? codeId : undefined}>{code ?? children}</code>
        </pre>
      </figure>
    );
  },
);
