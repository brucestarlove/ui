/**
 * Starscape v3 — sky maths: the pure numbers behind the long-exposure sky.
 *
 * 15° of trail is one hour of exposure; 360° is one sidereal day, 23 h 56 min.
 * No DOM, so it runs anywhere: in the browser under sky.js, at build time (an
 * Astro page can ask how tall a wordmark slot is), and in node:test.
 *
 *   import { heroTarget, footerTarget, exposureMinutes } from '@starlove/ui/sky-math';
 *
 * Ported from starscape.biz (src/scripts/sky-math.ts, 2026-10-22; its tests are
 * test/sky-math.test.mjs here, all 19 of them). One addition: heroTarget takes
 * the range it exposes over, so a sky that opens at 0° (starscape.app's
 * shutter) scrolls from 0°; its defaults are biz's 12° to 152°.
 */
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const pad2 = (n) => String(n).padStart(2, '0');
/** A small seeded random generator, so every visit sees the same sky. */
export function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Degrees of arc as minutes of exposure: four minutes a degree. */
export const exposureMinutes = (deg) => Math.round(deg * 4);
/** Exposure as hours and minutes, for a speed panel. */
export function exposureText(deg) {
  const minutes = exposureMinutes(deg);
  return `${Math.floor(minutes / 60)}h ${pad2(minutes % 60)}m`;
}
/** Below 560px of slot width the wordmark stacks, so the letters stay large enough to be windows. */
export const WORDMARK_STACK_BELOW = 560;
/** starscape.biz's wordmark: STARSCAPE on one line, or STAR over SCAPE in a narrow slot. */
export const wordmarkLines = (width) => (width < WORDMARK_STACK_BELOW ? ['STAR', 'SCAPE'] : ['STARSCAPE']);
/** The trail canvas radius: from the pole to the farthest corner of the sky, plus a margin. */
export const reach = (w, h, px, py) => Math.ceil(Math.max(...[[0, 0], [w, 0], [0, h], [w, h]].map(([x, y]) => Math.hypot(x - px, y - py)))) + 4;
/**
 * Scrolling collects light: the hero exposes from `from` to `to` degrees as you
 * leave it (12° to 152° on starscape.biz). `scrolled` is how far the hero has
 * gone up past the top of the window; for a hero at the top of the page, that's
 * scrollY.
 */
export const heroTarget = (scrolled, heroHeight, from = 12, to = 152) => from + (to - from) * ease(clamp(scrolled / (heroHeight * 0.95), 0, 1));
/** The footer completes from 150° to one full turn as it arrives. */
export const footerTarget = (top, height, vh) => 150 + 210 * ease(clamp((vh - top) / Math.min(height, vh * 1.1), 0, 1));
/** One pixel of arc at this radius, in degrees: the smallest new trail anyone could see. */
export const degreesPerPixel = (radius) => 180 / (Math.PI * radius);
/**
 * The exposure after another frame of development: drift degrees a second, up
 * to max. A frame counts for at most one second, so a stalled frame or a tab
 * coming back can't leap, and the light already collected is never taken back.
 */
export const develop = (target, drift, ms, max) => target >= max ? target : Math.min(max, target + (drift * Math.min(ms, 1000)) / 1000);
/**
 * How far to draw the trails this frame, or null for nothing yet.
 * - A still sky (capture mode, reduced motion) is drawn all at once.
 * - While the sky develops, new trail waits until it is worth a pixel at the
 *   rim (minStep), so the trails lengthen smoothly without a draw every frame.
 * - A far target (the opening shutter, a scroll) is approached a few degrees a
 *   frame. `frames` is how many 60 fps frames have passed, so a slow device
 *   takes bigger steps rather than longer.
 */
export function nextExposure(E, target, o) {
  const gap = target - E;
  if (gap <= 0.01)
    return null;
  if (o.still)
    return target;
  if (o.developing && gap < o.minStep)
    return null;
  return Math.min(target, E + Math.max(0.4, Math.min(5, gap * 0.18)) * o.frames);
}
/**
 * How many 60 fps frames a step stands for: the time since the last frame,
 * from one frame up to fifteen, so a slow device takes bigger steps. After
 * the loop has slept between slivers the gap isn't frame time, so it counts
 * as one frame and a scroll that wakes the loop still eases.
 */
export const stepFrames = (ms, afterSleep) => (afterSleep ? 1 : clamp((ms * 60) / 1000, 1, 15));
