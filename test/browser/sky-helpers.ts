// Test helpers for the sky and the sign-in template, ported from
// starscape.biz's tests/e2e/helpers.ts: the four widths, contrast measured
// over the real pixels behind text (axe can't see a canvas), axe's landmark
// and heading rules, the focus ring's contrast, and no sideways scroll.
import type { Locator, Page } from '@playwright/test';
import { expect } from './helpers';

export const WIDTHS = [1440, 1024, 390, 320] as const;
export const HEIGHT = { 1440: 900, 1024: 768, 390: 844, 320: 640 } as const;

/**
 * axe's landmark and heading rules, which sit in its best-practice set rather
 * than WCAG's tags. Run it inside a `test.use({ bypassCSP: true })` block.
 */
export async function expectSoundLandmarks(page: Page) {
  const { default: AxeBuilder } = await import('@axe-core/playwright');
  const results = await new AxeBuilder({ page })
    .withRules([
      'landmark-banner-is-top-level', 'landmark-complementary-is-top-level', 'landmark-contentinfo-is-top-level',
      'landmark-main-is-top-level', 'landmark-no-duplicate-banner', 'landmark-no-duplicate-contentinfo',
      'landmark-no-duplicate-main', 'landmark-one-main', 'landmark-unique', 'page-has-heading-one', 'heading-order',
    ])
    .options({ preload: false })
    .analyze();
  const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
  expect(summary, summary.join('\n')).toEqual([]);
}

/**
 * The focused element's focus ring against the surface behind it (WCAG 1.4.11
 * asks 3:1): the outline colour, and the first opaque background up the tree.
 * An outline is drawn outside the border box unless its offset is negative, so
 * the search starts at the parent then (biz's started at the element, which is
 * right only for elements without a fill of their own: a pressed Night/Day
 * button has one). Only meaningful while the element matches :focus-visible.
 */
export function focusRingContrast(page: Page) {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement;
    // rgb()/rgba() in 0-255, or color(srgb r g b / a) in 0-1, as color-mix() computes.
    const rgb = (c: string) => {
      const n = (c.match(/[\d.]+/g) ?? []).map(Number);
      return c.startsWith('color(') ? n.map((v, i) => (i < 3 ? v * 255 : v)) : n;
    };
    const lum = ([r, g, b]: number[]) => {
      const f = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const style = getComputedStyle(el);
    let surface: Element | null = parseFloat(style.outlineOffset) >= 0 ? el.parentElement : el;
    let bg = 'rgb(0, 0, 0)';
    while (surface) {
      const c = rgb(getComputedStyle(surface).backgroundColor);
      if (c.length === 3 || (c.length === 4 && c[3] === 1)) { bg = getComputedStyle(surface).backgroundColor; break; }
      surface = surface.parentElement;
    }
    const ring = style.outlineColor;
    const [a, b] = [lum(rgb(ring)), lum(rgb(bg))];
    return { visible: el.matches(':focus-visible'), ring, bg, ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) };
  });
}

/**
 * Contrast of a text element against what is really painted behind it, pixel
 * by pixel (WCAG 1.4.3). axe can't see canvas pixels, so over the sky it
 * measures the page's background colour instead. The element's text is made
 * transparent and captured, and the text's colour is blended over every pixel
 * behind each line of it: the line boxes of a DOM range, which leave out
 * padding, decorative pseudo-elements such as a label's mark, and the empty
 * space after a short last line. Returns the share of those pixels that meet
 * the threshold (3:1 for large text, 4.5:1 otherwise) and the worst ratio.
 */
export async function contrastOverPixels(locator: Locator) {
  const page = locator.page();
  await locator.scrollIntoViewIfNeeded();
  const style = await locator.evaluate((el) => {
    const cs = getComputedStyle(el);
    const range = document.createRange();
    range.selectNodeContents(el);
    const r = range.getBoundingClientRect();
    // Measure the whole text or nothing: a box cut by the viewport would pass on part of it.
    const inside = r.width > 0 && r.height > 0 && r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5;
    const [x, y] = [Math.max(0, Math.floor(r.left)), Math.max(0, Math.floor(r.top))];
    const clip = { x, y, width: Math.min(innerWidth, Math.ceil(r.right)) - x, height: Math.min(innerHeight, Math.ceil(r.bottom)) - y };
    // Each line's own box, relative to the capture.
    const lines = [...range.getClientRects()]
      .filter((b) => b.width > 0 && b.height > 0)
      .map((b) => [Math.round(b.left) - x, Math.round(b.top) - y, Math.round(b.right) - x, Math.round(b.bottom) - y] as [number, number, number, number]);
    return { color: cs.color, size: parseFloat(cs.fontSize), weight: Number(cs.fontWeight) || 400, clip, inside, lines };
  });
  if (!style.inside) throw new Error(`contrastOverPixels: the text box isn't fully on screen (${JSON.stringify(style.clip)}); scroll it into view or use a taller viewport`);
  await locator.evaluate((el) => (el as HTMLElement).style.setProperty('color', 'transparent', 'important'));
  const png = await page.screenshot({ clip: style.clip, animations: 'disabled' });
  await locator.evaluate((el) => (el as HTMLElement).style.removeProperty('color'));
  return page.evaluate(
    async ({ b64, color, size, weight, cssWidth, lines }) => {
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(bitmap, 0, 0);
      const px = ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
      // Device pixels per CSS pixel, and which captured pixels lie behind a line of text.
      const k = bitmap.width / cssWidth;
      const behindText = (i: number) => {
        const [x, y] = [((i / 4) % bitmap.width) / k, Math.floor(i / 4 / bitmap.width) / k];
        return lines.some(([l, t, r, b]) => x >= l && x < r && y >= t && y < b);
      };
      const [r, g, b, a = 1] = color.match(/[\d.]+/g)!.map(Number);
      const lin = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
      const lum = (R: number, G: number, B: number) => 0.2126 * lin(R) + 0.7152 * lin(G) + 0.0722 * lin(B);
      const need = size >= 24 || (size >= 18.66 && weight >= 700) ? 3 : 4.5;
      let ok = 0;
      let seen = 0;
      let worst = Infinity;
      for (let i = 0; i < px.length; i += 4) {
        if (!behindText(i)) continue;
        seen++;
        const [R, G, B] = [px[i]!, px[i + 1]!, px[i + 2]!];
        const lb = lum(R, G, B);
        const lf = lum(a * r! + (1 - a) * R, a * g! + (1 - a) * G, a * b! + (1 - a) * B);
        const ratio = (Math.max(lf, lb) + 0.05) / (Math.min(lf, lb) + 0.05);
        if (ratio >= need) ok++;
        worst = Math.min(worst, ratio);
      }
      if (!seen) throw new Error('contrastOverPixels: no pixels behind the text');
      return { share: ok / seen, worst: Math.round(worst * 100) / 100, need };
    },
    { b64: png.toString('base64'), color: style.color, size: style.size, weight: style.weight, cssWidth: style.clip.width, lines: style.lines },
  );
}

/** A computed colour's red, green and blue in 0-255, from rgb()/rgba() or color(srgb ...). */
export function channels(c: string) {
  const n = (c.match(/[\d.]+/g) ?? []).map(Number);
  return (c.startsWith('color(') ? n.map((v) => v * 255) : n).slice(0, 3);
}

export async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, 'page is wider than the viewport').toBeLessThanOrEqual(0);
}

/** Minutes of exposure so far (15° of trail is one hour), as each sky reports it on its section. */
export const exposure = (page: Page, where: string) =>
  page.locator(where).evaluate((el) => Number((el as HTMLElement).dataset.exposure ?? NaN));

/** The trail canvas's turning animation: running, paused, or none. */
export const trailsState = (page: Page, where: string) =>
  page.locator(`${where} canvas.sky-trails`).evaluate((c) => c.getAnimations()[0]?.playState ?? 'none');

/** How many pixels of a canvas have any paint on them (alpha above `min`). */
export const litPixels = (page: Page, selector: string, min = 8) =>
  page.locator(selector).evaluate((c: HTMLCanvasElement, min) => {
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i]! > min) n++;
    return n;
  }, min);
