// Helpers for the star chart's spec (star-chart.spec.ts), ported from
// starscape.biz's tests/e2e/helpers.ts: tooltipReach, coveringPair,
// chartLabels and expectNoHorizontalScroll, with the package's class names,
// plus the knockout signatures and a contrast reading for SVG strokes and
// fills. A chart is named by its frame's selector (`[data-star-chart="full"]`).
import type { Page } from '@playwright/test';
import { expect } from './helpers';

export const WIDTHS = [1440, 1024, 390, 320] as const;
export const HEIGHT = { 1440: 900, 1024: 768, 390: 844, 320: 640 } as const;

/** What marks a star's place: its core, or the centre's mark, as star-chart.js reads it. */
export const CORE = '.star-chart-core, .star-chart-mark';

const svgOf = (chart: string) => `${chart} .star-chart-svg`;
export const tipOf = (page: Page, chart: string) => page.locator(`${chart} .star-chart-tip`);

/** Moves the pointer off the chart and waits for its tooltip to close, so the next hover starts clean. */
async function clearTip(page: Page, chart: string) {
  await page.mouse.move(2, 300);
  await expect(tipOf(page, chart)).not.toHaveAttribute('data-show', 'true');
}

/**
 * Hovers every star on a chart in turn and reports, for each tooltip:
 *   overlapping  the other stars it covers at one of the sampled points, which gives the check teeth;
 *   blocked      the other stars it keeps from the pointer. Five points in each
 *                star's hit area must still land on that star, whatever tooltip shows.
 * A test should require some overlap, or a tooltip that blocks could pass unseen.
 */
export async function tooltipReach(page: Page, chart: string) {
  await page.locator(svgOf(chart)).evaluate((svg) => svg.closest('[data-star-chart]')!.scrollIntoView({ block: 'center' }));
  // elementFromPoint and the mouse only reach what's on screen, below the fixed header.
  const offscreen = await page.locator(svgOf(chart)).evaluate((svg) => {
    const top = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0;
    return [...svg.querySelectorAll<SVGElement>('.star-chart-star')]
      .filter((n) => {
        const r = n.querySelector('.star-chart-hit')!.getBoundingClientRect();
        return r.top < top || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth;
      })
      .map((n) => n.dataset.slug);
  });
  expect(offscreen, 'every star must be on screen: give the test a taller viewport').toEqual([]);
  const tip = tipOf(page, chart);
  const stars = await page.locator(`${chart} .star-chart-star`).evaluateAll((ns) => ns.map((n) => ({ slug: (n as SVGElement).dataset.slug!, name: (n as SVGElement).dataset.name! })));
  const blocked: string[] = [];
  const overlapping: string[] = [];
  for (const { slug, name } of stars) {
    // A tooltip keeps its star while the pointer rests on it, so come at each star from off the chart.
    await clearTip(page, chart);
    const core = (await page.locator(`${chart} .star-chart-star[data-slug="${slug}"]`).locator(CORE).boundingBox())!;
    await page.mouse.move(core.x + core.width / 2, core.y + core.height / 2);
    await expect(tip).toHaveAttribute('data-show', 'true');
    await expect(tip).toContainText(name);
    const seen = await page.locator(svgOf(chart)).evaluate((svg, slug) => {
      const card = svg.parentElement!.querySelector('.star-chart-tip')!.getBoundingClientRect();
      const out = { blocked: [] as string[], overlapping: [] as string[] };
      for (const n of svg.querySelectorAll<SVGElement>('.star-chart-star')) {
        if (n.dataset.slug === slug) continue;
        const hit = n.querySelector('.star-chart-hit')!.getBoundingClientRect();
        const [cx, cy, r] = [hit.left + hit.width / 2, hit.top + hit.height / 2, hit.width / 2];
        const points = [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]].map(([dx, dy]) => [cx + dx * r, cy + dy * r]);
        // Overlap counts only where a sampled point lies under the card, so a card that
        // blocks there must show up as blocked: the check can't pass vacuously.
        const under = points.filter(([x, y]) => x >= card.left && x <= card.right && y >= card.top && y <= card.bottom);
        if (under.length) out.overlapping.push(n.dataset.slug!);
        if (points.some(([x, y]) => document.elementFromPoint(x, y)?.closest('.star-chart-star') !== n)) out.blocked.push(n.dataset.slug!);
      }
      return out;
    }, slug);
    if (seen.overlapping.length) overlapping.push(`${slug}'s tooltip covers ${seen.overlapping.join(', ')}`);
    if (seen.blocked.length) blocked.push(`${slug}'s tooltip blocks ${seen.blocked.join(', ')}`);
  }
  return { blocked, overlapping };
}

/**
 * A star whose tooltip covers another star's centre, at the current size:
 * hovering a, the tooltip sits over b. Null when no tooltip covers a star.
 */
export async function coveringPair(page: Page, chart: string) {
  await page.locator(svgOf(chart)).evaluate((svg) => svg.closest('[data-star-chart]')!.scrollIntoView({ block: 'center' }));
  const slugs = await page.locator(`${chart} .star-chart-star`).evaluateAll((ns) => ns.map((n) => (n as SVGElement).dataset.slug!));
  for (const a of slugs) {
    await clearTip(page, chart);
    const core = (await page.locator(`${chart} .star-chart-star[data-slug="${a}"]`).locator(CORE).boundingBox())!;
    await page.mouse.move(core.x + core.width / 2, core.y + core.height / 2);
    await expect(tipOf(page, chart)).toHaveAttribute('data-show', 'true');
    const found = await page.locator(svgOf(chart)).evaluate(
      (svg, [a, sel]) => {
        const card = svg.parentElement!.querySelector('.star-chart-tip')!.getBoundingClientRect();
        for (const n of svg.querySelectorAll<SVGElement>('.star-chart-star')) {
          if (n.dataset.slug === a) continue;
          const c = n.querySelector(sel)!.getBoundingClientRect();
          const [x, y] = [c.left + c.width / 2, c.top + c.height / 2];
          // Well inside the card, so the pointer is surely on it there.
          if (x > card.left + 10 && x < card.right - 10 && y > card.top + 10 && y < card.bottom - 10) {
            return { b: n.dataset.slug!, bName: n.dataset.name!, bCore: [x, y] as [number, number], card: { x: card.left, y: card.top, width: card.width, height: card.height } };
          }
        }
        return null;
      },
      [a, CORE] as const,
    );
    if (found) {
      const aName = await page.locator(`${chart} .star-chart-star[data-slug="${a}"]`).getAttribute('data-name');
      return { a, aName: aName!, aCore: [core.x + core.width / 2, core.y + core.height / 2] as [number, number], ...found };
    }
  }
  return null;
}

/**
 * Measures every visible label on a star chart (names, magnitude lines, stars,
 * constellation names) with getBBox, in chart units, and reports any two that
 * overlap or any that leave the 1000 × 640 chart. Screenshots miss labels that
 * are clipped or slightly overlapping.
 */
export function chartLabels(page: Page, chart: string) {
  return page.locator(svgOf(chart)).evaluate((svg: SVGSVGElement) => {
    type Box = { who: string; group: string; x: number; y: number; w: number; h: number };
    const shown = (el: Element) => getComputedStyle(el).display !== 'none';
    const boxes: Box[] = [];
    const add = (el: SVGGraphicsElement, who: string, group: string) => {
      const b = el.getBBox();
      boxes.push({ who, group, x: b.x, y: b.y, w: b.width, h: b.height });
    };
    svg.querySelectorAll<SVGAElement>('.star-chart-star').forEach((n) => {
      const slug = n.dataset.slug!;
      n.querySelectorAll<SVGTextElement>('text').forEach((t) => shown(t) && add(t, `${slug}:${t.getAttribute('class')}`, slug));
      const c = n.querySelector<SVGCircleElement>('.star-chart-core');
      // The centre star is the mark, where the others have a core.
      if (c) {
        const r = c.r.baseVal.value;
        boxes.push({ who: `${slug}:star`, group: slug, x: c.cx.baseVal.value - r - 3, y: c.cy.baseVal.value - r - 3, w: 2 * r + 6, h: 2 * r + 6 });
      } else add(n.querySelector<SVGGraphicsElement>('.star-chart-mark')!, `${slug}:star`, slug);
    });
    svg.querySelectorAll<SVGTextElement>('.star-chart-family').forEach((t) => add(t, `family:${t.firstChild?.textContent}`, `family:${t.firstChild?.textContent}`));
    // The pole's own label, when no centre star carries it.
    svg.querySelectorAll<SVGTextElement>('.star-chart-centre-label').forEach((t) => !t.closest('.star-chart-star') && shown(t) && add(t, `grid:${t.textContent}`, `grid:${t.textContent}`));
    const hits: string[] = [];
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const [a, b] = [boxes[i], boxes[j]];
        if (a.group !== b.group && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) hits.push(`${a.who} x ${b.who}`);
      }
    }
    const out = boxes.filter((b) => b.x < 0 || b.y < 0 || b.x + b.w > 1000 || b.y + b.h > 640).map((b) => b.who);
    return { labels: boxes.length, hits, out };
  });
}

/** Each label a chart draws, and each copy in its knockout mask, as comparable signatures. */
export const knockouts = (page: Page, chart: string) =>
  page.locator(svgOf(chart)).evaluate((svg: SVGSVGElement) => {
    const sig = (t: SVGTextContentElement) => {
      const cs = getComputedStyle(t);
      const own = [...t.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join('').trim();
      const shown = cs.display !== 'none';
      return [own, t.getAttribute('x'), t.getAttribute('y'), t.getAttribute('dy'), t.getAttribute('text-anchor') ?? '', cs.fontSize, cs.fontFamily, cs.fontWeight, cs.letterSpacing, cs.textTransform, shown ? 'shown' : 'hidden'].join('|');
    };
    const mask = svg.querySelector('mask');
    const masked = ['.star-chart-grid', '.star-chart-figures'].map((g) => svg.querySelector(g)?.getAttribute('mask') ?? null);
    const drawn = [...svg.querySelectorAll<SVGTextContentElement>('.star-chart-star text, .star-chart-family, .star-chart-family tspan, .star-chart-centre-label')].map(sig).sort();
    const copies = mask ? [...mask.querySelectorAll<SVGTextContentElement>('text, tspan')].map(sig).sort() : [];
    return { id: mask?.id ?? null, masked, drawn, copies };
  });

export async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, 'page is wider than the viewport').toBeLessThanOrEqual(0);
}

export type Paint = { selector: string; prop: 'fill' | 'stroke'; need: number };

/**
 * The contrast of each SVG paint (its computed fill or stroke, with every
 * opacity on the way down from the SVG) against the ground really beneath it:
 * the window screenshotted with the charts and their tooltips hidden, at every
 * pixel of the element's box, keeping the worst. Measured rather than read
 * from background-color, because the page's background is a gradient
 * (parchment by day, the night sky by night) and no element's colour says
 * what shows through. The elements must be on screen.
 */
export async function paintContrast(page: Page, items: readonly Paint[]) {
  const paints = await page.evaluate(
    (items) =>
      items.map(({ selector, prop }) => {
        const el = document.querySelector(selector);
        if (!el) return null;
        const cs = getComputedStyle(el);
        const n = (cs.getPropertyValue(prop).match(/[\d.]+/g) ?? []).map(Number);
        let a = (n.length > 3 ? n[3]! : 1) * Number(cs.opacity) * Number(cs.getPropertyValue(`${prop}-opacity`) || 1);
        for (let p = el.parentElement; p && !(p instanceof SVGSVGElement); p = p.parentElement) a *= Number(getComputedStyle(p).opacity);
        const r = el.getBoundingClientRect();
        return { paint: cs.getPropertyValue(prop), rgb: n.slice(0, 3), a, box: [r.left, r.top, r.width, r.height] };
      }),
    items,
  );
  const hide = (hidden: boolean) =>
    page.evaluate((hidden) => {
      for (const el of document.querySelectorAll<HTMLElement | SVGElement>('.star-chart-svg, .star-chart-tip')) {
        if (hidden) el.style.setProperty('visibility', 'hidden');
        else el.style.removeProperty('visibility');
      }
    }, hidden);
  await hide(true);
  // Playwright's animations: 'disabled' and caret: 'hide' inject a <style>, which the fixtures' CSP
  // refuses: open the page in capture mode (?shot) for one still frame instead.
  const png = await page.screenshot({ caret: 'initial' });
  await hide(false);
  const measured = await page.evaluate(
    async ({ b64, paints }) => {
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
      const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!;
      ctx.drawImage(bitmap, 0, 0);
      const px = ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
      const scale = bitmap.width / innerWidth;
      const lin = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      const lum = ([r, g, b]: number[]) => 0.2126 * lin(r!) + 0.7152 * lin(g!) + 0.0722 * lin(b!);
      return paints.map((p) => {
        if (!p) return null;
        const [x0, y0, x1, y1] = [p.box[0]!, p.box[1]!, p.box[0]! + p.box[2]!, p.box[1]! + p.box[3]!].map((v, i) => Math.max(0, Math.min(Math.round(v * scale), i % 2 ? bitmap.height : bitmap.width)));
        let ratio = Infinity;
        let ground = '';
        for (let y = y0!; y < y1!; y++) {
          for (let x = x0!; x < x1!; x++) {
            const i = (y * bitmap.width + x) * 4;
            const g = [px[i]!, px[i + 1]!, px[i + 2]!];
            const [a, b] = [lum(p.rgb.map((v, k) => p.a * v + (1 - p.a) * g[k]!)), lum(g)];
            const r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
            if (r < ratio) [ratio, ground] = [r, `rgb(${g.join(', ')})`];
          }
        }
        return { paint: p.paint, alpha: Number(p.a.toFixed(3)), ground, ratio };
      });
    },
    { b64: png.toString('base64'), paints },
  );
  return items.map((item, i) => ({ ...item, ...(measured[i] ?? { paint: 'missing', alpha: 0, ground: '', ratio: 0 }) }));
}
