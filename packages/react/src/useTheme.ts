import { useCallback, useEffect, useState } from 'react';
import {
  initPrefs,
  onPrefs,
  resolvedTheme,
  setTheme,
  themeMode,
  type PrefsOptions,
} from '@starlove/ui/prefs';

export type ThemeMode = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

interface State {
  mode: ThemeMode;
  resolved: ResolvedTheme;
}

const read = (): State => ({ mode: themeMode(), resolved: resolvedTheme() });

/**
 * Theme controller for Starscape v3, on `@starlove/ui/prefs`. Returns the
 * current mode (system | light | dark), the theme in effect (light | dark),
 * and a setter that saves the choice (localStorage `starscape-theme`) and sets
 * `<html data-theme>`.
 *
 * The state is read from `<html>`, which `theme-init.js` sets before first
 * paint, so an app's own default (`<html data-theme="dark">` in its markup)
 * holds until someone chooses. Without theme-init, the first mount applies the
 * saved choice. It follows the OS in system mode, other tabs, and every
 * control prefs wires (`[data-set-theme]`, `[data-theme-toggle]`), so several
 * components can share it.
 *
 *   const theme = useTheme();
 *   theme.setMode(theme.resolved === 'dark' ? 'light' : 'dark');
 *
 * Prefs options (legacy keys to migrate, labels) count on the page's first
 * mount.
 */
export function useTheme(options?: PrefsOptions): {
  mode: ThemeMode;
  resolved: ResolvedTheme;
  setMode: (m: ThemeMode) => void;
} {
  const [state, setState] = useState<State>(read);

  useEffect(() => {
    const undo = initPrefs(options);
    const update = () =>
      setState((s) => {
        const next = read();
        return next.mode === s.mode && next.resolved === s.resolved ? s : next;
      });
    const off = onPrefs(update);
    update();
    return () => {
      off();
      undo();
    };
    // Options count once, like initPrefs's own.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setMode = useCallback((m: ThemeMode) => setTheme(m), []);

  return { mode: state.mode, resolved: state.resolved, setMode };
}
