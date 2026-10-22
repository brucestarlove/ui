/**
 * Starscape v3 — sky speeds: how fast the exposure keeps developing while
 * someone watches, how fast the sky turns, and where the exposure stops.
 *
 * 15° of trail is one hour, so a drift of d degrees a second adds 4d minutes
 * of exposure every second on screen. Bruce's approved speed is the default
 * everywhere (sky.js reads it from here).
 *
 *   import { SPEEDS, parseSpeed } from '@starlove/ui/sky-speed';
 *
 * Preview them with ?speed=<preset>, or override one at a time with ?drift=,
 * ?period= and ?max= (the hero recipe in sky.js reads them; nothing is saved).
 * Pure and DOM-free. Ported from starscape.biz (src/scripts/sky-speed.ts,
 * 2026-10-22; its tests are test/sky-speed.test.mjs here, all 6). One
 * addition: parseSpeed takes the speed to start from, so an app's own default
 * holds until a preview parameter says otherwise.
 */
/**
 * When the trails grow as fast as the sky turns, their tails hold still and
 * only the heads move on, which is how a real long exposure develops.
 */
export const matchedDrift = (period) => 360 / period;
export const SPEEDS = {
  /**
   * The speed Bruce chose on 2026-10-19 (the concept had 0.5° a second and a
   * ten-minute turn): the sky turns once a minute while the trails grow 0.75° a
   * second, stopping at 160° (10h 40m) after 3 min 17 s on screen. The footer's
   * sky turns at the same rate, because it's the same sky.
   */
  approved: { drift: 0.75, period: 60, max: 160 },
  /** Visibly alive: a four-minute turn, trails matched to it. */
  developing: { drift: matchedDrift(240), period: 240, max: 240 },
  /** A time-lapse: a turn every ninety seconds, trails matched to it. */
  timelapse: { drift: matchedDrift(90), period: 90, max: 300 },
};
export const NAMES = Object.keys(SPEEDS);
export const KEYS = ['drift', 'period', 'max'];
/** The full turn (360°) belongs to the footer, so the hero stops short of it. */
export const LIMITS = {
  drift: [0, 12],
  period: [20, 3600],
  max: [30, 330],
};
const isName = (name) => name !== null && NAMES.includes(name);
/**
 * Reads ?speed=<preset>, then any ?drift=, ?period= or ?max= override, each
 * held inside its limits. Without a known preset it starts from `base`
 * (Bruce's approved speed unless an app passes its own).
 */
export function parseSpeed(params, base = SPEEDS.approved) {
  const name = params.get('speed');
  const speed = { ...(isName(name) ? SPEEDS[name] : base) };
  for (const key of KEYS) {
    const raw = params.get(key);
    const value = raw === null || raw.trim() === '' ? NaN : Number(raw);
    if (!Number.isFinite(value))
      continue;
    const [lo, hi] = LIMITS[key];
    speed[key] = Math.min(hi, Math.max(lo, value));
  }
  return speed;
}
