// Brand marks as CSS (packages/css/src/components/brand-icon.css): every mark paints, in the
// text's colour in light, dark and the system's dark, at the size token's size; nothing in the page
// needs a script; forced colours keep them; a page's policy without `img-src data:` refuses them.
// The lookup, the data and the generated file are proved in node (packages/css/test/brands.test.mjs).
import type { Page } from '@playwright/test';
import * as data from '../../packages/css/src/brands-data.js';
import { expect, expectNoAxeViolations, open, test } from './helpers';

const SLUGS = Object.keys(data);

type Ink = { slug: string; coverage: number; ink: number[] | null; size: number[]; behind: number[] };

/**
 * What each `.brand-icon` under `selector` draws: the share of its box that differs between a
 * screenshot with the marks shown and one with them hidden (whatever the page paints behind
 * cancels out), and the commonest colour among the pixels that differ most.
 */
async function inkOf(page: Page, selector: string): Promise<Ink[]> {
  const root = page.locator(selector);
  const clip = (await root.boundingBox())!;
  const shown = await page.screenshot({ clip, animations: 'disabled' });
  await page.evaluate((s) => document.querySelectorAll(`${s} .brand-icon`).forEach((el) => ((el as HTMLElement).style.visibility = 'hidden')), selector);
  const hidden = await page.screenshot({ clip, animations: 'disabled' });
  await page.evaluate((s) => document.querySelectorAll(`${s} .brand-icon`).forEach((el) => ((el as HTMLElement).style.visibility = '')), selector);
  return page.evaluate(
    async ({ a, b, s, at }) => {
      const read = async (b64: string) => {
        const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
        const c = document.createElement('canvas');
        c.width = bmp.width;
        c.height = bmp.height;
        const g = c.getContext('2d')!;
        g.drawImage(bmp, 0, 0);
        return { w: bmp.width, d: g.getImageData(0, 0, c.width, c.height).data };
      };
      const [x, y] = [await read(a), await read(b)];
      const k = x.w / at.width; // device pixels per CSS pixel
      const out: Ink[] = [];
      for (const el of document.querySelectorAll(`${s} .brand-icon`)) {
        const r = el.getBoundingClientRect();
        const [x0, y0, x1, y1] = [Math.round((r.left - at.x) * k), Math.round((r.top - at.y) * k), Math.round((r.right - at.x) * k), Math.round((r.bottom - at.y) * k)];
        let changed = 0;
        const votes = new Map<string, number>();
        for (let j = y0; j < y1; j++) {
          for (let i = x0; i < x1; i++) {
            const p = (j * x.w + i) * 4;
            const dist = Math.abs(x.d[p] - y.d[p]) + Math.abs(x.d[p + 1] - y.d[p + 1]) + Math.abs(x.d[p + 2] - y.d[p + 2]);
            if (dist > 24) changed++;
            if (dist > 200) {
              const key = `${x.d[p]},${x.d[p + 1]},${x.d[p + 2]}`;
              votes.set(key, (votes.get(key) ?? 0) + 1);
            }
          }
        }
        const top = [...votes.entries()].sort((m, n) => n[1] - m[1])[0];
        out.push({
          slug: el.getAttribute('data-brand') ?? '',
          coverage: changed / Math.max(1, (x1 - x0) * (y1 - y0)),
          ink: top ? top[0].split(',').map(Number) : null,
          size: [r.width, r.height],
          // What the page paints behind the mark (the screenshot with the marks hidden), at its centre.
          behind: [...y.d.slice(((Math.round((y0 + y1) / 2)) * y.w + Math.round((x0 + x1) / 2)) * 4, ((Math.round((y0 + y1) / 2)) * y.w + Math.round((x0 + x1) / 2)) * 4 + 3)],
        });
      }
      return out;
    },
    { a: shown.toString('base64'), b: hidden.toString('base64'), s: selector, at: clip },
  );
}

/** A computed colour as it lands over `behind`: the text's `rgba(255, 255, 255, 0.92)` is not pure white. */
const over = (css: string, behind: number[]) => {
  const [r, g, b, a = 1] = (css.match(/[\d.]+/g) ?? []).map(Number);
  return [r, g, b].map((v, i) => v * a + behind[i] * (1 - a));
};
const near = (a: number[] | null, b: number[], tolerance = 8) => !!a && a.every((v, i) => Math.abs(v - b[i]) <= tolerance);

const themes = [
  { name: 'light', query: '?theme=light', scheme: 'light' as const },
  { name: 'dark', query: '?theme=dark', scheme: 'dark' as const },
  { name: "the system's dark, with no theme chosen", query: '', scheme: 'dark' as const },
];

// Pixel reads need page.screenshot(), which puts a style element in the page: not under the CSP.
test.describe('every mark paints in the text colour', () => {
  test.use({ bypassCSP: true });

  for (const fixture of ['brands', 'brands-alone']) {
    for (const t of themes) {
      test(`${fixture}, ${t.name}`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: t.scheme });
        await page.setViewportSize({ width: 1280, height: 900 });
        await open(page, fixture, `${t.query}${t.query ? '&' : '?'}shot`);
        const color = await page.getByTestId('grid').evaluate((el) => getComputedStyle(el).color);
        const marks = await inkOf(page, '[data-testid="grid"]');
        expect(marks.map((m) => m.slug).sort()).toEqual([...SLUGS].sort());
        for (const m of marks) {
          expect.soft(m.size, `${m.slug} is the size token's 3rem`).toEqual([48, 48]);
          expect.soft(m.coverage, `${m.slug} paints a box of its own pixels`).toBeGreaterThan(0.08);
          expect.soft(m.coverage, `${m.slug} is a mark, not a filled square`).toBeLessThan(0.9);
          expect.soft(near(m.ink, over(color, m.behind)), `${m.slug}: ink rgb(${m.ink}) is the text's ${color} over rgb(${m.behind})`).toBe(true);
        }
      });
    }
  }

  test('a mark in a link takes the link\'s colour, in light and in the system\'s dark', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1600 });
    for (const t of [themes[0], themes[2]]) {
      await page.emulateMedia({ colorScheme: t.scheme });
      await open(page, 'brands', `${t.query}${t.query ? '&' : '?'}shot`);
      const linkColor = await page.locator('[data-testid="links"] a').first().evaluate((el) => getComputedStyle(el).color);
      const textColor = await page.getByTestId('grid').evaluate((el) => getComputedStyle(el).color);
      expect(linkColor, 'the link differs from the text, so this proves currentColor').not.toEqual(textColor);
      for (const m of await inkOf(page, '[data-testid="links"]')) {
        expect.soft(near(m.ink, over(linkColor, m.behind)), `${m.slug} in a link, ${t.name}: rgb(${m.ink}) vs the link's ${linkColor}`).toBe(true);
        expect.soft(m.coverage, m.slug).toBeGreaterThan(0.08);
      }
    }
  });

  test('forced colours keep the mark, in the system text colour (Chromium)', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'WebKit has no forced-colors mode to emulate');
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.emulateMedia({ forcedColors: 'active' });
    await open(page, 'brands', '?shot');
    const color = await page.getByTestId('grid').evaluate((el) => getComputedStyle(el).color);
    const marks = await inkOf(page, '[data-testid="grid"]');
    expect(marks).toHaveLength(SLUGS.length);
    for (const m of marks) {
      expect.soft(m.coverage, `${m.slug} still paints in forced colours`).toBeGreaterThan(0.08);
      expect.soft(near(m.ink, over(color, m.behind)), `${m.slug}: rgb(${m.ink}) vs the system's ${color}`).toBe(true);
    }
    // In a link it is the link's system colour, not the text's.
    await page.setViewportSize({ width: 1280, height: 1600 });
    const linkColor = await page.locator('[data-testid="links"] a').first().evaluate((el) => getComputedStyle(el).color);
    expect(linkColor, 'forced colours colour a link apart from text').not.toBe(color);
    for (const m of await inkOf(page, '[data-testid="links"]')) {
      expect.soft(m.coverage, `${m.slug} in a link, forced`).toBeGreaterThan(0.08);
      expect.soft(near(m.ink, over(linkColor, m.behind)), `${m.slug} in a link, forced: rgb(${m.ink}) vs ${linkColor}`).toBe(true);
    }
  });
});

test.describe('the box', () => {
  test('is 1em square by default, and the size token sets it', async ({ page }) => {
    await open(page, 'brands-alone');
    const mark = page.getByTestId('mark');
    const [fontSize, box] = await mark.evaluate((el) => [parseFloat(getComputedStyle(el).fontSize), el.getBoundingClientRect().toJSON()] as const);
    expect(box.width).toBeCloseTo(fontSize, 1);
    expect(box.height).toBeCloseTo(fontSize, 1);
    const big = await page.getByTestId('big').evaluate((el) => el.getBoundingClientRect().width);
    expect(big).toBeCloseTo(fontSize * 3, 1);
  });

  test("is zero specificity: an app's plain class, loaded before it, still wins", async ({ page }) => {
    await open(page, 'brands-alone');
    const width = await page.getByTestId('wide').evaluate((el) => el.getBoundingClientRect().width);
    expect(width).toBe(80);
  });

  test('an unknown brand keeps its room and paints nothing', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await open(page, 'brands', '?theme=light&shot');
    const box = await page.getByTestId('unknown').boundingBox();
    expect(box!.width).toBeGreaterThan(8);
    const mask = await page.getByTestId('unknown').evaluate((el) => getComputedStyle(el).maskImage || getComputedStyle(el).webkitMaskImage);
    expect(mask, 'a transparent mask, so no solid square').toMatch(/linear-gradient/);
  });

  test('is hidden from the accessibility tree: no role, no name', async ({ page }) => {
    await open(page, 'brands', '?theme=light');
    const roles = await page.locator('.brand-icon').evaluateAll((els) => els.filter((el) => el.hasAttribute('role') || el.hasAttribute('aria-label')).length);
    expect(roles).toBe(0);
    await expect(page.getByRole('link', { name: 'Starlove on GitHub' })).toBeVisible();
  });
});

test.describe('no axe violations', () => {
  test.use({ bypassCSP: true }); // axe measures contrast with inline styles
  for (const fixture of ['brands', 'brands-alone']) {
    for (const t of themes) {
      test(`${fixture}, ${t.name}`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: t.scheme });
        await open(page, fixture, t.query);
        await expectNoAxeViolations(page);
      });
    }
  }
});

test.describe('under a policy without img-src data:', () => {
  // The identity pages' policy: the masks are data: images, so the browser refuses them and says so.
  test.use({ allowProblems: [/^CSP img-src: data|^console error: (Loading the image '|Refused to load )data:image\/svg/] });

  test('the masks are refused and the page is told so, once for each mark', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await open(page, 'brands-alone-strict', '?theme=light');
    await expect(page.getByTestId('mark')).toBeVisible();
    await expect.poll(() => page.evaluate(() => (window as unknown as { __csp: string[] }).__csp.filter((m) => m.startsWith('CSP img-src: data')).length)).toBeGreaterThan(40);
  });
});
