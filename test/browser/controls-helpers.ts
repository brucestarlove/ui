// Helpers for the controls specs (select.spec.ts, list-items.spec.ts): colours read from computed
// styles, composited over the element's ancestors, and WCAG contrast; ring sampling.
import type { Locator, Page } from '@playwright/test';

/**
 * The text contrast of an element against what is behind it: its own background and every
 * ancestor's background colour, composited down to an opaque base (the page's paper or the night
 * sky's navy when every layer is translucent). Background images are not read: measure on solid
 * surfaces. Returns the ratio and the colours used.
 */
export const textContrast = (el: Locator) =>
  el.evaluate((node) => {
    type C = [number, number, number, number];
    // Any CSS colour (rgb, color(srgb …), oklch from a relative colour) to sRGB through a 1px canvas.
    const cx = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true })!;
    const parse = (s: string): C => {
      cx.clearRect(0, 0, 1, 1);
      cx.fillStyle = 'rgba(0, 0, 0, 0)';
      cx.fillStyle = s;
      cx.fillRect(0, 0, 1, 1);
      const d = cx.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2], d[3] / 255];
    };
    const over = (top: C, under: C): C => {
      const a = top[3] + under[3] * (1 - top[3]);
      if (a === 0) return [0, 0, 0, 0];
      const ch = (i: number) => (top[i] * top[3] + under[i] * under[3] * (1 - top[3])) / a;
      return [ch(0), ch(1), ch(2), a];
    };
    const lum = ([r, g, b]: C) => {
      const f = (v: number) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const layers: C[] = [];
    let opacity = 1;
    for (let e: Element | null = node as Element; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      layers.push(parse(s.backgroundColor));
      opacity *= Number(s.opacity);
    }
    const dark = document.documentElement.getAttribute('data-theme') === 'dark'
      || (!document.documentElement.getAttribute('data-theme') && matchMedia('(prefers-color-scheme: dark)').matches);
    let bg: C = dark ? [11, 19, 43, 1] : [246, 241, 231, 1];
    for (const l of layers.reverse()) bg = over(l, bg);
    const fgRaw = parse(getComputedStyle(node as Element).color);
    let fg = over(fgRaw, bg);
    // An element (or an ancestor) at reduced opacity blends its text into what lies behind it.
    if (opacity < 1) fg = over([fg[0], fg[1], fg[2], opacity], bg);
    const L1 = lum(fg);
    const L2 = lum(bg);
    const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const hex = (c: C) => '#' + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
    return { ratio: Math.round(ratio * 100) / 100, fg: hex(fg), bg: hex(bg) };
  });

/** Samples a pseudo-element's background-position several times over more than one sweep period. */
export async function ringPositions(el: Locator, pseudo = '::after', samples = 4, gapMs = 700) {
  // Two frames first: WebKit can report the background shorthand's reset position on the first read.
  await el.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const seen: string[] = [];
  for (let i = 0; i < samples; i++) {
    seen.push(await el.evaluate((e, p) => getComputedStyle(e, p).backgroundPosition, pseudo));
    await el.page().waitForTimeout(gapMs);
  }
  return seen;
}

/** The ring as drawn: its pseudo-element's opacity, mask and animation name. */
export const ringStyle = (el: Locator, pseudo = '::after') =>
  el.evaluate((e, p) => {
    const s = getComputedStyle(e, p);
    return {
      content: s.content,
      opacity: Number(s.opacity),
      animation: s.animationName,
      playState: s.animationPlayState,
      image: s.backgroundImage,
      inset: s.inset,
    };
  }, pseudo);

/** Waits two animation frames in the page. */
export const twoFrames = (page: Page) =>
  page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
