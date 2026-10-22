/**
 * Starscape star chart markup — TypeScript declarations. See star-chart-render.js.
 */
import type { ChartData, Magnitude, Star } from './star-chart-data';

/** The words the chart says. Pass your own (`words`) to translate them. */
export interface StarChartWords {
  /** The chart's accessible name. */
  label: string;
  /** The pole's name when no centre star stands there ("Starscape"). */
  pole: string;
  /** The stages, by magnitude. */
  stages: Readonly<Record<Magnitude, string>>;
  /** The line under a star's name on the full chart: "Mag 3 · In development". */
  magnitude: (magnitude: number, stage: string) => string;
  /** The legend's accessible name ("Magnitude scale") and the word that heads it ("Magnitude"). */
  legend: string;
  legendTitle: string;
}

export declare const WORDS: StarChartWords;

export interface StarChartOptions<S extends Star = Star> {
  /** `teaser`: names only, and a star follows its link. `full`: magnitude lines and blurbs, and a star selects in place. Default `teaser`. */
  mode?: 'teaser' | 'full';
  /** The selected star's slug, marked `aria-current="true"` in the markup (the full chart's first card, a deep link…). */
  selected?: string | null;
  /**
   * Each star's link: a function of the star (the centre included), or a
   * string where `{slug}` stands for its slug (`"/projects/#{slug}"`).
   * Default `#slug`. A URL with any scheme but http, https or mailto falls
   * back to `#slug`.
   */
  href?: string | ((star: S) => string);
  /** The id prefix for the chart's gradient and knockout mask: unique per chart on a page. Default `star-chart-<mode>`. */
  id?: string;
  /** The centre's mark: your image's URL, drawn `size` chart units across (default 44, the chart being 1000 wide). Without one, a four-pointed star. */
  mark?: { src: string; size?: number };
  /** Your translations of the chart's words. */
  words?: Partial<Omit<StarChartWords, 'stages'>> & { stages?: Partial<Record<Magnitude, string>> };
  /** false: only the SVG and the tooltip, for a frame of your own (`<div class="star-chart" data-star-chart="…">`). Default true. */
  frame?: boolean;
  /** Classes to add to the frame. */
  className?: string;
}

export interface LegendOptions {
  words?: Partial<Pick<StarChartWords, 'legend' | 'legendTitle'>> & { stages?: Partial<Record<Magnitude, string>> };
  /** Classes to add to the legend. */
  className?: string;
}

/**
 * The star chart as a string of HTML: the frame holding the SVG and the
 * tooltip. Pure, the same in Node and in the browser; every value escaped.
 * Complete without JavaScript: every star a link, the figures drawn, the
 * selected star marked.
 */
export declare function renderStarChart<S extends Star>(data: ChartData<S>, options?: StarChartOptions<S>): string;

/** The magnitude scale to set beside a chart. */
export declare function renderMagnitudeLegend(options?: LegendOptions): string;

/** Whether a URL may go in a link (relative, http, https, mailto) or, with `image`, an image (data:image too). */
export { isSafeUrl } from './url.js';
