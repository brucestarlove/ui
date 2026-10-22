/**
 * Starscape sky maths — TypeScript declarations. See sky-math.js.
 */

export declare const clamp: (v: number, a: number, b: number) => number;
export declare const ease: (t: number) => number;
/** A small seeded random generator, so every visit sees the same sky. */
export declare function mulberry32(seed: number): () => number;
/** Degrees of arc as minutes of exposure: four minutes a degree. */
export declare const exposureMinutes: (deg: number) => number;
/** Exposure as hours and minutes, for a speed panel. */
export declare function exposureText(deg: number): string;
/** Below 560px of slot width the wordmark stacks, so the letters stay large enough to be windows. */
export declare const WORDMARK_STACK_BELOW = 560;
/** starscape.biz's wordmark: STARSCAPE on one line, or STAR over SCAPE in a narrow slot. */
export declare const wordmarkLines: (width: number) => string[];
/** The trail canvas radius: from the pole to the farthest corner of the sky, plus a margin. */
export declare const reach: (w: number, h: number, px: number, py: number) => number;
/**
 * Scrolling collects light: the hero exposes from `from` to `to` degrees
 * (default 12° to 152°) as it goes up past the top of the window.
 */
export declare const heroTarget: (scrolled: number, heroHeight: number, from?: number, to?: number) => number;
/** The footer completes from 150° to one full turn as it arrives. */
export declare const footerTarget: (top: number, height: number, vh: number) => number;
/** One pixel of arc at this radius, in degrees: the smallest new trail anyone could see. */
export declare const degreesPerPixel: (radius: number) => number;
/**
 * The exposure after another frame of development: drift degrees a second, up
 * to max. A frame counts for at most one second, so a stalled frame or a tab
 * coming back can't leap, and the light already collected is never taken back.
 */
export declare const develop: (target: number, drift: number, ms: number, max: number) => number;
/**
 * How far to draw the trails this frame, or null for nothing yet: a still sky
 * at once, a developing one in slivers worth a pixel at the rim, a far target
 * a few degrees a frame (more on a slow device).
 */
export declare function nextExposure(E: number, target: number, o: {
  still: boolean;
  developing: boolean;
  minStep: number;
  frames: number;
}): number | null;
/** How many 60 fps frames a step stands for: one to fifteen, or one after the loop slept between slivers. */
export declare const stepFrames: (ms: number, afterSleep: boolean) => number;
