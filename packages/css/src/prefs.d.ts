/**
 * Starscape preferences — TypeScript declarations. See prefs.js.
 */

export type ThemeMode = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';
export type MotionMode = 'system' | 'reduce' | 'full';

/** Fired on document when the theme or motion changes. */
export declare const PREFS_EVENT: 'starscape:prefs';
/** localStorage keys for the saved choices. */
export declare const THEME_KEY: 'starscape-theme';
export declare const MOTION_KEY: 'starscape-motion';

/** The sun/moon button's accessible names. */
export declare const LABELS: { toLight: string; toDark: string };

export interface PrefsDetail {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  motion: MotionMode;
  reducedMotion: boolean;
}

/** An app's old saved choice: its key, or the key and a map from its values to Starscape's. */
export type LegacySpec = string | { key: string; map?: Record<string, string> };

export interface PrefsOptions {
  /**
   * Move an app's old saved choices to the shared keys once, e.g. starscape.biz:
   * `{ theme: { key: 'ss-theme', map: { night: 'dark', day: 'light' } } }`, Orbit:
   * `{ motion: { key: 'mab_reduce_motion', map: { true: 'reduce', false: 'full' } } }`.
   * A value the spec can't read stays where it was; the old key goes only once
   * the new one holds the choice. A newer shared choice always wins.
   */
  legacy?: { theme?: LegacySpec; motion?: LegacySpec };
  /** The sun/moon button's words, for every toggle on the page. */
  labels?: Partial<{ toLight: string; toDark: string }>;
}

/** What a page applies on load: a preview parameter, else the saved choice, else null (keep the markup's). Pure. */
export declare function initialPrefs(
  search: string,
  stored: Record<string, string | null | undefined>,
): { theme: ThemeMode | null; motion: MotionMode | null; shot: boolean };

export declare function themeMode(): ThemeMode;
export declare function resolvedTheme(): ResolvedTheme;
export declare function motionMode(): MotionMode;
export declare function reducedMotion(): boolean;
/** Capture mode (?shot): one still frame. */
export declare function capture(): boolean;

export declare function setTheme(mode: ThemeMode, options?: { save?: boolean }): void;
export declare function setMotion(mode: MotionMode, options?: { save?: boolean }): void;

/** Subscribe to every change; returns an unsubscribe. */
export declare function onPrefs(fn: (detail: PrefsDetail) => void): () => void;

/**
 * Wire up [data-set-theme], [data-theme-toggle], [data-set-motion], the
 * theme-color meta, the OS settings and other tabs. Idempotent and reference
 * counted: each call returns its own undo.
 */
export declare function initPrefs(options?: PrefsOptions): () => void;
