/**
 * Starscape sky — TypeScript declarations. See sky.js.
 */

export interface SkyWordmark {
  /** The slot the letters are fitted to: the page's own text (an <h1>), sized by CSS. */
  slot: HTMLElement;
  /**
   * The lines to cut, for the slot's width, or fixed lines. Default: the slot's
   * own words, split at its <wbr> below 560px (`slotLines`).
   */
  lines?: ((width: number) => string[]) | string[];
  /** The face to cut the letters in. Default: the slot's computed font (components/sky.css: --sky-wordmark-font; Hubot Sans Expanded in the Starscape layer). */
  font?: { family?: string; weight?: string | number; stretch?: string };
  /**
   * Where canvas can't stretch type (WebKit), a stretched font is drawn at its
   * normal width and scaled by this much. Default 1.19, tuned for 125%.
   */
  fauxStretch?: number;
}

export interface SkyOptions {
  /** The element at the celestial pole (its centre). */
  pole?: Element | null;
  /** Where the pole is without one, as fractions of the container. Default [0.5, 0.3]. */
  poleFallback?: [number, number];
  /** Cut these letters out of the scrim. */
  wordmark?: SkyWordmark | null;
  /** Stars per square CSS pixel of the sky disc. Default 0.00075. */
  density?: number;
  /** The polar grid. Default true. */
  grid?: boolean;
  /** The finder reticle around the pole. Default true. */
  reticle?: boolean;
  /** The scrim over the sky (parchment by day). Default true. */
  scrim?: boolean;
  /** Seconds for one turn (a real sky takes 86,164). Default 60 (the approved speed). */
  period?: number;
  /** Degrees of trail gained per second while on screen. Default 0.75 (the approved speed). */
  drift?: number;
  /** Where the development stops, in degrees. Default 160 (the approved speed). */
  max?: number;
  /** The stars' seed, so every visit sees the same sky. */
  seed?: number;
  /** Exposure after the opening shutter, in degrees. Default 12; 0 opens on point stars. */
  start?: number;
  /** Exposure under reduced motion, in degrees. Default 24. */
  still?: number;
  /** Stay night in the light theme (a footer, a sign-in page). Default false. */
  alwaysNight?: boolean;
  /** No intro, no spin: one still frame. Default: capture mode (<html data-shot>). */
  instant?: boolean;
  /** Exposure in that still frame, in degrees. Default 18. */
  instantExposure?: number;
  /** Called with the exposure drawn so far, in degrees, after each draw. */
  onExposure?: (deg: number) => void;
}

/** The engine's defaults; `instant` defaults to capture mode. */
export declare const DEFAULTS: Required<Omit<SkyOptions, 'pole' | 'wordmark' | 'onExposure' | 'instant'>>;

/**
 * A wordmark slot's own words: its text on one line, or split at its <wbr>
 * where the slot is narrower than 560px. Uppercased when its CSS says so.
 */
export declare function slotLines(slot: HTMLElement): (width: number) => string[];

/**
 * One sky on one container: appends canvas.sky-trails and canvas.sky-front to
 * `host` and draws until destroy(). One engine per container.
 */
export declare class Sky {
  constructor(host: HTMLElement, options?: SkyOptions);
  /** Degrees of exposure drawn so far. */
  readonly exposure: number;
  /** Expose at least this many degrees (never fewer than already drawn), up to max. */
  setTarget(deg: number): void;
  /** Measure again, after the pole moved without the container resizing. */
  refresh(): void;
  /** Canvases, observers, listeners, timers, the animation and the marks all go. */
  destroy(): void;
}

export interface SkyHeroOptions extends SkyOptions {
  /** Read ?speed=, ?drift=, ?period=, ?max= and ?exposure= from the address. Default true. */
  previews?: boolean;
  /** The exposure the hero reaches as it leaves the screen, in degrees. Default 152. */
  scrollTo?: number;
}

export interface FullTurnOptions extends SkyOptions {
  /** How near the section must come before the sky starts. Default "0px 0px 60% 0px". */
  rootMargin?: string;
  /**
   * The section is the page (the sign-in page): complete the full turn as the
   * page opens rather than as the section scrolls in. Defaults to true when the
   * section says `data-sky-turn="arrived"`.
   */
  arrived?: boolean;
}

/**
 * starscape.biz's hero on a `[data-sky-hero]` section: a `.sky`, a
 * `[data-sky-pole]` star and an optional `.sky-wordmark`. The exposure grows as
 * the hero scrolls away and while it's on screen. Sets data-exposure (minutes)
 * on the section. Returns its undo.
 */
export declare function initSkyHero(section: HTMLElement, options?: SkyHeroOptions): () => void;

/**
 * starscape.biz's full turn on a `[data-sky-turn]` section: it starts when the
 * section comes near and completes 360° as it arrives (or as the page opens,
 * for `data-sky-turn="arrived"`), centred on its `[data-sky-pole]` star,
 * always night. Sets data-exposure (minutes) on the section. Returns its undo.
 */
export declare function initFullTurn(section: HTMLElement, options?: FullTurnOptions): () => void;

/**
 * Every `[data-sky-hero]` and `[data-sky-turn]` under root (or root itself)
 * not yet enhanced. Returns a function that undoes what this call did.
 */
export declare function initSkies(
  root?: ParentNode | null,
  options?: { hero?: SkyHeroOptions; turn?: FullTurnOptions },
): () => void;
