import { ThemeToggle as Toggle } from '@starlove/ui-react';

/**
 * The topbar's sun/moon toggle for the shell and sidebar templates: the
 * package's <ThemeToggle> (moon by night, sun by day, as Orbit's), so the
 * chrome re-skins identically across every demo view.
 */
export function ThemeToggle() {
  return <Toggle className="topbar-ctl-shrink" />;
}
