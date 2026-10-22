/**
 * Starscape sky speeds — TypeScript declarations. See sky-speed.js.
 */

export interface SkySpeed {
  /** Degrees of trail gained per second while the sky is on screen. */
  drift: number;
  /** Seconds for one full turn of the sky. */
  period: number;
  /** Degrees of exposure at which the development stops. */
  max: number;
}
/**
 * When the trails grow as fast as the sky turns, their tails hold still and
 * only the heads move on, which is how a real long exposure develops.
 */
export declare const matchedDrift: (period: number) => number;
export declare const SPEEDS: {
  /**
   * The speed Bruce chose on 2026-10-19: the sky turns once a minute while the
   * trails grow 0.75° a second, stopping at 160° (10h 40m). The default.
   */
  readonly approved: {
    readonly drift: 0.75;
    readonly period: 60;
    readonly max: 160;
  };
  /** Visibly alive: a four-minute turn, trails matched to it. */
  readonly developing: {
    readonly drift: number;
    readonly period: 240;
    readonly max: 240;
  };
  /** A time-lapse: a turn every ninety seconds, trails matched to it. */
  readonly timelapse: {
    readonly drift: number;
    readonly period: 90;
    readonly max: 300;
  };
};
export type SpeedName = keyof typeof SPEEDS;
export declare const NAMES: SpeedName[];
export declare const KEYS: readonly ['drift', 'period', 'max'];
/** The full turn (360°) belongs to the footer, so the hero stops short of it. */
export declare const LIMITS: Record<keyof SkySpeed, readonly [number, number]>;
/**
 * Reads ?speed=<preset>, then any ?drift=, ?period= or ?max= override, each
 * held inside its limits. Without a known preset it starts from `base`
 * (default: the approved speed).
 */
export declare function parseSpeed(params: URLSearchParams, base?: SkySpeed): SkySpeed;
