/**
 * Starscape v3 — gallery size plan, for server-side bindings that make their
 * own image files (an Astro component, a build script…). Pure
 * arithmetic: no DOM, no framework. Optional: the lightbox doesn't need it.
 *
 *   import { fullWidths, thumbPlan } from '@starlove/ui/gallery-plan';
 */
/** The full-size widths to make: the ladder below the source's width, then the source width (never wider). */
export function fullWidths(sourceWidth, ladder = [960, 1600, 2400]) {
  const top = Math.min(sourceWidth, ladder[ladder.length - 1] ?? sourceWidth);
  return [...ladder.filter((w) => w < top), top];
}
/**
 * The thumbnail files for a source cover-cropped to width × height: 1x and 2x,
 * each capped at what the source holds, since a crop is never enlarged. A
 * second density that adds less than a quarter is dropped. width and height
 * are the drawn size, for the img's attributes.
 */
export function thumbPlan(sourceWidth, sourceHeight, width, height) {
  const most = 1 / Math.max(width / sourceWidth, height / sourceHeight);
  const at = (d) => ({ width: Math.round(width * d), height: Math.round(height * d), density: Math.round(d * 1000) / 1000 });
  const sizes = [at(Math.min(1, most))];
  if (most >= 1.25)
    sizes.push(at(Math.min(2, most)));
  return { width, height, sizes };
}
