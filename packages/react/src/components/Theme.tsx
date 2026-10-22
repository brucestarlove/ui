import * as React from 'react';
import { useEffect } from 'react';
import { initReveal, type RevealOptions } from '@starlove/ui/reveal';
import { useTheme } from '../useTheme';
import { cx } from './cx';

const ICON = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

export interface ThemeToggleProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** The accessible name by night, when a press switches to light. */
  labelToLight?: string;
  /** The accessible name by day, when a press switches to dark. */
  labelToDark?: string;
}

/**
 * The sun/moon theme toggle, for the playful apps (Orbit, Nebula): one button
 * that flips light and dark. It shows the theme in effect, the moon by night
 * and the sun by day, straight from `<html data-theme>` (CSS), so it's right
 * on first paint, and
 * `@starlove/ui/prefs` handles the press. Call `event.preventDefault()` in
 * your own onClick to handle it yourself.
 *
 * Pair with `import '@starlove/ui/components/topbar-btn';` and
 * `import '@starlove/ui/components/theme-toggle';`.
 */
export const ThemeToggle = React.forwardRef<HTMLButtonElement, ThemeToggleProps>(function ThemeToggle(
  { labelToLight = 'Switch to light theme', labelToDark = 'Switch to dark theme', className, ...rest },
  ref,
) {
  const { resolved } = useTheme();
  return (
    <button
      ref={ref}
      type="button"
      className={cx('topbar-btn', className)}
      data-variant="theme"
      data-theme-toggle=""
      data-label-to-light={labelToLight}
      data-label-to-dark={labelToDark}
      aria-label={resolved === 'dark' ? labelToLight : labelToDark}
      suppressHydrationWarning
      {...rest}
    >
      <svg className="topbar-icon" data-icon="sun" {...ICON}>
        <circle cx="12" cy="12" r="4.5" />
        <path d="M12 2v2.2M12 19.8V22M3.5 12H5.7M18.3 12h2.2M5.6 5.6l1.5 1.5M16.9 16.9l1.5 1.5M5.6 18.4l1.5-1.5M16.9 7.1l1.5-1.5" />
      </svg>
      <svg className="topbar-icon" data-icon="moon" {...ICON}>
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
      </svg>
    </button>
  );
});

export interface ThemeSwitchProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The dark button's word. Default "Night". */
  darkLabel?: React.ReactNode;
  /** The light button's word. Default "Day". */
  lightLabel?: React.ReactNode;
  /** A third button that follows the OS, when given. */
  systemLabel?: React.ReactNode;
  /** The group's accessible name. Default "Theme". */
  label?: string;
}

/**
 * The Night/Day switch, for the professional surfaces (starscape.biz, sign-in
 * and identity pages): two words in a pill. The values are always light and
 * dark; the words are the product's. The pressed look comes from
 * `<html data-theme>` (CSS), so it's right on first paint, and
 * `@starlove/ui/prefs` handles the presses.
 *
 * Pair with `import '@starlove/ui/components/theme-switch';`.
 */
export const ThemeSwitch = React.forwardRef<HTMLDivElement, ThemeSwitchProps>(function ThemeSwitch(
  { darkLabel = 'Night', lightLabel = 'Day', systemLabel, label = 'Theme', className, ...rest },
  ref,
) {
  const { mode, resolved } = useTheme();
  const hasSystem = systemLabel != null;
  const pressed = (v: 'light' | 'dark' | 'system') =>
    v === mode || (mode === 'system' && !hasSystem && v === resolved);
  return (
    <div ref={ref} className={cx('theme-switch', className)} role="group" aria-label={label} {...rest}>
      <button type="button" data-set-theme="dark" aria-pressed={pressed('dark')} suppressHydrationWarning>
        {darkLabel}
      </button>
      <button type="button" data-set-theme="light" aria-pressed={pressed('light')} suppressHydrationWarning>
        {lightLabel}
      </button>
      {hasSystem && (
        <button type="button" data-set-theme="system" aria-pressed={pressed('system')} suppressHydrationWarning>
          {systemLabel}
        </button>
      )}
    </div>
  );
});

/**
 * Eases `[data-reveal]` elements in as they arrive (`@starlove/ui/reveal`),
 * and shows them all again on unmount. Nothing hides under reduced motion or
 * in capture mode. Pair with `import '@starlove/ui/utilities/reveal';`.
 */
export function useReveal(options?: RevealOptions): void {
  useEffect(() => initReveal(options), [options?.root, options?.rootMargin]);
}
