import { useCallback, useEffect, useState } from 'react';
import {
  initPrefs,
  motionMode,
  onPrefs,
  reducedMotion,
  setMotion,
  type PrefsOptions,
} from '@starlove/ui/prefs';

export type MotionMode = 'system' | 'reduce' | 'full';
export type ResolvedMotion = 'reduce' | 'full';

interface State {
  mode: MotionMode;
  resolved: ResolvedMotion;
}

const read = (): State => ({ mode: motionMode(), resolved: reducedMotion() ? 'reduce' : 'full' });

/**
 * Motion preference controller, on `@starlove/ui/prefs`. Mirrors useTheme:
 * returns the current mode (system | reduce | full), the resolved value after
 * considering the OS setting, and a setter that saves the choice
 * (localStorage `starscape-motion`) and writes `data-motion` on `<html>`.
 *
 * Three meanings:
 *   - "system" → no attribute set; CSS + JS engine follow `prefers-reduced-motion`
 *   - "reduce" → always reduce, regardless of OS preference
 *   - "full"   → ignore OS reduce-motion; use sparingly — accessibility note below
 *
 * Accessibility note: OS-level `prefers-reduced-motion` is often configured
 * because of vestibular sensitivities, migraines, or focus-trap conditions.
 * Don't enable "full" by default for users; it should only flip when the
 * user explicitly chooses it. The default is always "system".
 *
 * In system mode the resolved value tracks the OS in real time, and
 * `[data-set-motion]` buttons anywhere on the page move it too.
 */
export function useMotion(options?: PrefsOptions): {
  mode: MotionMode;
  resolved: ResolvedMotion;
  setMode: (m: MotionMode) => void;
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setMode = useCallback((m: MotionMode) => setMotion(m), []);

  return { mode: state.mode, resolved: state.resolved, setMode };
}
