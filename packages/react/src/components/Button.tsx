import * as React from 'react';

/**
 * Built-in button variants. The CSS styles the bare `<button>` element as the
 * primary recipe, so `variant` is omitted for primary and maps to the
 * `data-variant` attribute form (the React-friendly form the CSS exposes) for
 * the rest.
 *
 * `icon` is the one round button: a circle holding a glyph (close, remove, detach). Give it an
 * `aria-label`; the bare button, and every other variant, keeps the app's control radius.
 *
 * Pair with `import '@starlove/ui/components/button';`.
 */
export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'translucent'
  | 'cta'
  | 'command'
  | 'plus'
  | 'icon';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Visual recipe. Defaults to `primary` (the bare-element style — no attribute emitted). */
  variant?: ButtonVariant;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button({ variant = 'primary', type = 'button', ...rest }, ref) {
    return (
      <button
        ref={ref}
        type={type}
        data-variant={variant === 'primary' ? undefined : variant}
        {...rest}
      />
    );
  },
);
