/**
 * Starscape star chart data contract — TypeScript declarations. See star-chart-data.js.
 */

/** How far along a star is, lower is brighter: 1 Shipped · 2 Live, early · 3 In development · 4 Prototype · 5 Idea. */
export type Magnitude = 1 | 2 | 3 | 4 | 5;
/** A point on the 1000 × 640 chart. */
export type Point = [number, number];

/** The stages in words, by magnitude. */
export declare const MAGNITUDES: Readonly<Record<Magnitude, string>>;
/** The chart's coordinate space, with the centre star at the pole. */
export declare const CHART: { readonly width: 1000; readonly height: 640; readonly pole: readonly [500, 320] };

export interface StarLink {
  label: string;
  /** A full https address. */
  href: string;
}
export interface StarImage {
  night: string;
  day?: string;
  alt: string;
  /** Alt text for the day image, when it shows something different. */
  alt_day?: string;
}

/** One project or product, as a site writes it. */
export interface Star {
  /** Its stable id: lowercase words joined by hyphens, never reused. Also a URL fragment. */
  slug: string;
  /** The one star at the pole (each site's other site): no family, no position. */
  centre?: boolean;
  /** Its constellation: a family's id. Every star but the centre has one. */
  family?: string;
  name: string;
  /** Its label on the chart. */
  short: string;
  magnitude: Magnitude;
  /** Where it sits on the chart, in its constellation's quadrant. Every star but the centre has one. */
  position?: Point;
  one_liner: string;
  body: string;
  facts?: string[];
  links?: StarLink[];
  image?: StarImage;
  /** false keeps it off the chart. Default true. */
  public?: boolean;
  /** A site's flag for words awaiting confirmation. Default false. */
  confirm?: boolean;
}

/** A constellation: a family of products. */
export interface Family {
  id: string;
  name: string;
  /** The line under its name on the full chart. */
  blurb: string;
  /** Where its name sits; it also names the quadrant its stars keep to. */
  label: Point;
}

/** A line of a constellation's figure: two stars of the same family. */
export type Figure = [string, string];

/** The records as a site writes them: the centre among the stars. */
export interface ChartRecords<S extends Star = Star> {
  stars: S[];
  families: Family[];
  figures: Figure[];
}

/** A drawn star: every star but the centre has a family and a position. */
export type PlacedStar<S extends Star = Star> = S & { family: string; position: Point; facts: string[]; links: StarLink[]; public: boolean; confirm: boolean };
/** The centre star, at the pole. */
export type CentreStar<S extends Star = Star> = S & { centre: true; position: Point; facts: string[]; links: StarLink[]; public: boolean; confirm: boolean };

/** The records ready to draw (prepareChartData): what renderStarChart takes. */
export interface ChartData<S extends Star = Star> {
  /** The public stars in catalogue order, the centre apart. The chart draws and walks them in this order. */
  stars: PlacedStar<S>[];
  /** The constellations that have stars. */
  families: Family[];
  /** The lines between public stars. */
  figures: Figure[];
  /** The star at the pole, when there is one and it's public. */
  centre?: CentreStar<S>;
}

export interface ValidateOptions {
  /** Ids your page already uses: a slug may not take one. The default charts' ids are always reserved. */
  reserved?: readonly string[];
  /** Keys of your own that a record may carry (`{ star: ['case_study'] }`). Anything else unknown is an error. */
  keys?: { star?: readonly string[]; family?: readonly string[] };
  /** Whether an image file exists. Without it, image files aren't checked. */
  imageExists?: (file: string) => boolean;
  /** Your copy rules: the problems in a record's words, each reported with the record's name. */
  copy?: (text: string) => readonly string[] | undefined;
}

/** Every rule the records break, in words a person can act on. Empty when all is well. Never throws. */
export declare function validateChartData(data: unknown, options?: ValidateOptions): string[];

/**
 * The records ready to draw: the public stars in catalogue order, the
 * constellations with stars, the lines between public stars and the centre
 * at the pole. Throws, listing every problem, when a record breaks a rule.
 */
export declare function prepareChartData<S extends Star>(data: ChartRecords<S>, options?: ValidateOptions): ChartData<S>;

/** Constellation by constellation, brightest first; equal magnitudes keep their order. */
export declare function catalogueOrder<T extends { family?: string; magnitude: number }>(stars: readonly T[], families: readonly Pick<Family, 'id'>[]): T[];

/** The order the arrow keys and a site's cards follow: the centre, then each constellation's stars. */
export declare function walkOrder<T>(data: { stars: readonly T[]; centre?: T }): T[];

/** The ids a chart puts on the page, from its id prefix: its glow gradient and its label knockout. */
export declare function chartIds(id: string): [string, string];
/** A chart's id prefix unless you give one: `star-chart-teaser` or `star-chart-full`. */
export declare function defaultChartId(mode?: 'teaser' | 'full'): string;
