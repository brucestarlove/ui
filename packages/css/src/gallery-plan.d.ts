/**
 * Starscape gallery size plan — TypeScript declarations. See gallery-plan.js.
 */

/** The full-size widths to make: the ladder below the source's width, then the source width (never wider). */
export declare function fullWidths(sourceWidth: number, ladder?: readonly number[]): number[];
export interface ThumbSize {
  width: number;
  height: number;
  density: number;
}
/**
 * The thumbnail files for a source cover-cropped to width × height: 1x and 2x,
 * each capped at what the source holds, since a crop is never enlarged. A
 * second density that adds less than a quarter is dropped. width and height
 * are the drawn size, for the img's attributes.
 */
export declare function thumbPlan(sourceWidth: number, sourceHeight: number, width: number, height: number): {
  width: number;
  height: number;
  sizes: ThumbSize[];
};
