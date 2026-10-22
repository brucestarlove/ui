// The star chart: @starlove/ui/star-chart (the browser), star-chart-render
// (the markup, drawn in Node at build time) and components/star-chart, ported
// from starscape.biz's tests/e2e/chart.spec.ts and the chart's parts of
// projects.spec.ts (biz's home.spec.ts has no chart test of its own: the
// teaser's are in chart.spec.ts), against fixture pages drawn in Node from
// biz's records by fixtures/star-chart/build.mjs:
//   star-chart-home.html      biz's home: the teaser below the fold, linking to
//   star-chart-projects.html  biz's /projects: the full chart beside a detail
//                             card the page drives from the chart's selection
//   star-chart-alone.html     components/star-chart.css alone: motion, capture
//   star-chart-client.html    renderStarChart in the browser: the same strings,
//                             two charts with their own ids, hostile records
//
// Changed: biz's /projects/#slug links are star-chart-projects.html#slug; its
// SELECT event is star-chart:select on the chart's frame, which bubbles to
// document where biz's page listened; classes are the package's (star-chart-*,
// mapped in the README); the lit centre label is the tokens' ink, not biz's
// starlight; an idea is hollow by CSS from data-magnitude, so that check reads
// the computed fill rather than an .idea class.
// Left behind, because they test biz's own cards and pages rather than the
// chart: the detail card's step links, screenshots and focus rings, the
// catalogue's cards and their deep-link motion, case studies, landmarks, and
// the page's 25 KB JavaScript total (star-chart-weight.test.mjs holds the
// chart's own share).
import type { Page } from '@playwright/test';
import { expect, expectNoAxeViolations, open, test } from './helpers';
import { chartLabels, CORE, coveringPair, expectNoHorizontalScroll, HEIGHT, knockouts, paintContrast, tipOf, tooltipReach, WIDTHS } from './chart-helpers';

const TEASER = '[data-star-chart="teaser"]';
const FULL = '[data-star-chart="full"]';
/** The walk: the centre, starscape.app, then constellation by constellation, brightest first. */
const ORDER = ['starscape-app', 'orbit', 'nebula', 'sync', 'starlog', 'studio', 'ui-studio', 'virtual-villages', 'pulse', 'connect', 'ui', 'themes', 'identity', 'docs'];
const STAGES = ['Shipped', 'Live, early', 'In development', 'Prototype', 'Idea'];

const star = (page: Page, slug: string, chart = TEASER) => page.locator(`${chart} .star-chart-star[data-slug="${slug}"]`);
const shownDetail = (page: Page) => page.locator('.detail-card:not([hidden])');
const focusedSlug = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset?.slug ?? null);
/** How much of a chart's first constellation line is still undrawn: 1 hidden, 0 drawn. */
const undrawn = (page: Page, chart = TEASER) =>
  page.locator(`${chart} .star-chart-figure`).first().evaluate((l) => {
    const s = getComputedStyle(l);
    return s.strokeDasharray === 'none' ? 0 : parseFloat(s.strokeDashoffset || '0');
  });

/** What starscape.biz's watchPage adds to the harness's own checks: no request leaves the origin, and no asset fails. */
function watch(page: Page) {
  const problems: string[] = [];
  const origin = new URL(test.info().project.use.baseURL!).origin;
  page.on('request', (req) => {
    if (!req.url().startsWith(origin) && !req.url().startsWith('data:')) problems.push(`third-party request: ${req.url()}`);
  });
  page.on('response', (res) => {
    if (res.status() >= 400 && res.request().resourceType() !== 'document') problems.push(`broken asset ${res.status()}: ${res.url()}`);
  });
  return () => expect(problems, problems.join('\n')).toEqual([]);
}

async function openReady(page: Page, name: string, query = '') {
  await open(page, name, query);
  await expect(page.locator('html[data-ready]')).toBeAttached();
}
const home = (page: Page, query = '') => openReady(page, 'star-chart-home', query);
const projects = (page: Page, query = '') => openReady(page, 'star-chart-projects', query);

test.describe('the teaser on home', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  test('draws every project, names only, each a link to its place on /projects', async ({ page }) => {
    await home(page);
    const nodes = page.locator(`${TEASER} .star-chart-star`);
    // 13 projects and the centre, starscape.app.
    await expect(nodes).toHaveCount(14);
    for (const slug of await nodes.evaluateAll((ns) => ns.map((n) => (n as SVGElement).dataset.slug!))) {
      await expect(star(page, slug)).toHaveAttribute('href', `star-chart-projects.html#${slug}`);
    }
    await expect(page.locator(`${TEASER} .star-chart-mag`)).toHaveCount(0);
    await expect(page.locator(`${TEASER} .star-chart-family .star-chart-blurb`)).toHaveCount(0);
    await expect(page.locator(`${TEASER} .star-chart-family`)).toHaveText(['Suite', 'Studios', 'Social', 'Structure']);
    await expect(page.locator(`${TEASER} .star-chart-star[aria-current]`)).toHaveCount(0);
  });

  test('the star at the pole is starscape.app, the home of every product: a star of its own', async ({ page }) => {
    await home(page);
    const hub = star(page, 'starscape-app');
    await expect(hub).toHaveAttribute('href', 'star-chart-projects.html#starscape-app');
    // Its name says what its tooltip says: the stage alone, no magnitude.
    await expect(hub).toHaveAttribute('aria-label', /^starscape\.app\. (?:Shipped|Live, early|In development|Prototype|Idea)\. The home of every Starscape product/);
    // Drawn as the site's mark, centred on the pole, with the name under it.
    const at = await hub.evaluate((a) => {
      const svg = (a as unknown as SVGGraphicsElement).ownerSVGElement!;
      const box = (a.querySelector('.star-chart-mark') as SVGGraphicsElement).getBBox();
      return { x: box.x + box.width / 2, y: box.y + box.height / 2, view: svg.viewBox.baseVal.width, label: a.querySelector('.star-chart-centre-label')?.textContent };
    });
    expect(at).toEqual({ x: 500, y: 320, view: 1000, label: 'starscape.app' });
    await expect(hub.locator('image.star-chart-mark')).toHaveAttribute('href', '/apps/web-demo/public/star-mark-88.webp');
    await hub.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/star-chart-projects\.html#starscape-app$/);
    await expect(shownDetail(page)).toHaveAttribute('data-detail', 'starscape-app');
  });

  test('a star opens its project on /projects, selected', async ({ page }) => {
    await home(page);
    await star(page, 'nebula').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/star-chart-projects\.html#nebula$/);
    await expect(shownDetail(page)).toHaveAttribute('data-detail', 'nebula');
    await expect(star(page, 'nebula', FULL)).toHaveAttribute('aria-current', 'true');
  });

  test('the arrow keys walk the teaser too, with the tooltip following', async ({ page }) => {
    await home(page);
    await expect(page.locator(`${TEASER} .star-chart-star[tabindex="0"]`)).toHaveCount(1);
    await star(page, 'orbit').focus();
    await page.keyboard.press('ArrowRight');
    expect(await focusedSlug(page)).toBe('nebula');
    await expect(tipOf(page, TEASER)).toContainText('Starscape Nebula');
    // The stage in plain words, no magnitude.
    await expect(tipOf(page, TEASER)).not.toContainText(/\bMag \d/);
    await expect(tipOf(page, TEASER).locator('.star-chart-tip-stage')).toHaveText('Shipped');
  });

  test('Tab from the heading enters the teaser at its first star, the centre, with a focus ring; Escape puts the tooltip away', async ({ page }) => {
    await home(page);
    await page.locator('#build-title').evaluate((h) => {
      h.tabIndex = -1;
      h.focus();
    });
    await page.keyboard.press('Tab');
    expect(await focusedSlug(page)).toBe('starscape-app');
    await expect(star(page, 'starscape-app').locator('.star-chart-focus')).toHaveCSS('opacity', '1');
    const tip = tipOf(page, TEASER);
    await expect(tip).toHaveAttribute('data-show', 'true');
    await expect(tip).toContainText('starscape.app');
    await page.keyboard.press('Escape');
    await expect(tip).toHaveAttribute('data-show', 'false');
    await expect(star(page, 'starscape-app').locator('.star-chart-focus')).toHaveCSS('opacity', '1');
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement?.closest('.star-chart-svg'))).toBe(false);
  });

  test('a tooltip never stands between the pointer and another star, so a click reaches it', async ({ page }) => {
    // At 1440 no teaser tooltip covers a star; at 1024 some do, which gives this check its teeth.
    await page.setViewportSize({ width: 1024, height: 1000 });
    await home(page);
    const { blocked, overlapping } = await tooltipReach(page, TEASER);
    expect(overlapping.length, 'no tooltip covers a star at this size, so this proves nothing').toBeGreaterThan(0);
    expect(blocked).toEqual([]);
    // Rest on a tooltip over another star, then press there: the star beneath is followed.
    const pair = await coveringPair(page, TEASER);
    expect(pair).not.toBeNull();
    await page.mouse.move(4, 300);
    await page.mouse.move(...pair!.aCore);
    await page.mouse.move(...pair!.bCore, { steps: 8 });
    await page.waitForTimeout(500);
    await expect(tipOf(page, TEASER)).toHaveAttribute('data-show', 'true');
    await expect(tipOf(page, TEASER).locator('.star-chart-tip-name')).toHaveText(pair!.aName);
    await page.mouse.down();
    await page.mouse.up();
    await expect(page).toHaveURL(new RegExp(`star-chart-projects\\.html#${pair!.b}$`));
  });

  test('the tooltip stays inside the frame beside stars at the right edge', async ({ page }) => {
    await home(page);
    await page.locator(TEASER).scrollIntoViewIfNeeded();
    await star(page, 'connect').locator('.star-chart-core').hover({ force: true });
    const tip = tipOf(page, TEASER);
    await expect(tip).toHaveAttribute('data-show', 'true');
    const [t, f] = await Promise.all([tip.boundingBox(), page.locator(TEASER).boundingBox()]);
    expect(t!.x).toBeGreaterThanOrEqual(f!.x);
    expect(t!.x + t!.width).toBeLessThanOrEqual(f!.x + f!.width + 1);
  });

  test('the figures draw themselves as the chart arrives', async ({ page }) => {
    await home(page);
    expect(await undrawn(page)).toBeGreaterThan(0.9);
    await page.locator(TEASER).evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await expect.poll(() => undrawn(page), { timeout: 8000 }).toBe(0);
    // And then they are plain strokes again.
    await expect(page.locator(`${TEASER} .star-chart-svg`)).not.toHaveAttribute('data-figures', /.*/, { timeout: 4000 });
  });

  test('under reduced motion the figures are drawn from the start', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await home(page);
    expect(await undrawn(page)).toBe(0);
    await expect(page.locator(`${TEASER} .star-chart-svg`)).not.toHaveAttribute('data-figures', /.*/);
  });
});

test.describe('the teaser without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('without JavaScript the figures are drawn and every star is a link', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, 'star-chart-home');
    expect(await undrawn(page)).toBe(0);
    await expect(page.locator(`${TEASER} a.star-chart-star[href^="star-chart-projects.html#"]`)).toHaveCount(14);
  });
});

test.describe('the teaser at every width', () => {
  for (const width of WIDTHS) {
    test(`at ${width}px no label collides or leaves the chart`, async ({ page }) => {
      await page.setViewportSize({ width, height: HEIGHT[width] });
      await home(page);
      await page.evaluate(() => document.fonts.ready);
      const { labels, hits, out } = await chartLabels(page, TEASER);
      expect(labels).toBeGreaterThan(13);
      expect(hits, hits.join('\n')).toEqual([]);
      expect(out, out.join('\n')).toEqual([]);
      await expectNoHorizontalScroll(page);
    });
  }
});

// The rings, spokes and constellation lines would run straight through the
// star names, like strikethroughs. Every label knocks them out beneath it, as a
// printed star chart does: a mask over the grid and the figures holds a copy
// of each label, drawn thick in black.
test.describe('the labels on both charts', () => {
  test('every label knocks the lines and rings out beneath it, as a printed star chart does', async ({ page }) => {
    for (const [name, chart] of [['star-chart-home', TEASER], ['star-chart-projects', FULL]] as const) {
      for (const width of [1440, 390]) {
        await page.setViewportSize({ width, height: 900 });
        await openReady(page, name);
        const k = await knockouts(page, chart);
        const where = `${name} at ${width}px`;
        expect(k.id, `${where}: a knockout mask`).toBeTruthy();
        expect(k.masked, `${where}: the grid and the figures wear it`).toEqual([`url(#${k.id})`, `url(#${k.id})`]);
        expect(k.drawn.length, where).toBeGreaterThan(10);
        expect(k.copies, `${where}: one copy per label, matching it`).toEqual(k.drawn);
      }
    }
  });
});

// Measured in pixels: Playwright's screenshots inject a <style> in WebKit, which
// the fixtures' CSP refuses, so these run without it (the CSP holds everywhere else).
test.describe('the labels, measured in pixels', () => {
  test.use({ bypassCSP: true });

  test('a constellation line never paints under the letters it crosses, and does again without the mask', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await home(page, '?motion=reduce');
    // On home, the line from Virtual Villages to Starscape Connect runs through "Virtual".
    const CHART = TEASER;
    const label = page.locator(`${CHART} .star-chart-star[data-slug="virtual-villages"] text.star-chart-name`);
    // Scroll the chart's HTML frame into the middle of the screen: WebKit doesn't scroll to an SVG element.
    await page.locator(CHART).evaluate((frame) => frame.scrollIntoView({ block: 'center' }));
    await expect(page.locator(`${CHART} .star-chart-svg`)).not.toHaveAttribute('data-figures', /.*/);
    // Measured in the page: WebKit's boundingBox() for SVG text answers in the wrong place.
    const rect = () =>
      label.evaluate((t) => {
        const r = t.getBoundingClientRect();
        return { x: r.x, y: r.y, width: r.width, height: r.height };
      });
    await expect.poll(async () => {
      const r = await rect();
      return r.y > 0 && r.y + r.height < 900;
    }).toBe(true);
    const b = await rect();
    const clip = { x: Math.floor(b.x), y: Math.floor(b.y), width: Math.ceil(b.width) + 1, height: Math.ceil(b.height) + 1 };
    /** Luminance of every captured pixel. */
    const capture = async () => {
      // The page has motion reduced. Playwright's animations: 'disabled' and caret: 'hide' would inject a <style>, which the CSP refuses.
      const png = await page.screenshot({ clip, caret: 'initial' });
      return page.evaluate(async (b64) => {
        const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
        const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!;
        ctx.drawImage(bitmap, 0, 0);
        const px = ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
        const lum: number[] = [];
        for (let i = 0; i < px.length; i += 4) lum.push(0.2126 * px[i]! + 0.7152 * px[i + 1]! + 0.0722 * px[i + 2]!);
        return lum;
      }, png.toString('base64'));
    };
    const style = (sel: string, prop: string, value: string | null) =>
      page.locator(sel).evaluateAll((els, [p, v]) => els.forEach((el) => (v === null ? (el as SVGElement).style.removeProperty(p!) : (el as SVGElement).style.setProperty(p!, v))), [prop, value] as const);
    // Every reading is against the ground alone, with no letters and no lines.
    await style(`${CHART} text`, 'fill', 'transparent');
    await style(`${CHART} .star-chart-grid, ${CHART} .star-chart-figures`, 'visibility', 'hidden');
    const ground = await capture();
    // The letters alone, in a colour far from the ground: that's where the ink is.
    await style(`${CHART} .star-chart-star[data-slug="virtual-villages"] text.star-chart-name`, 'fill', '#000');
    const ink = (await capture()).map((l, i) => l < ground[i]! - 60);
    expect(ink.filter(Boolean).length, 'the letters were found').toBeGreaterThan(40);
    // Then the lines back and the letters gone: what paints where the ink was?
    await style(`${CHART} .star-chart-star[data-slug="virtual-villages"] text.star-chart-name`, 'fill', 'transparent');
    await style(`${CHART} .star-chart-grid, ${CHART} .star-chart-figures`, 'visibility', null);
    // The figure in black too, so it shows on parchment as starlight shows by night.
    await style(`${CHART} .star-chart-figure`, 'stroke', '#000');
    await style(`${CHART} .star-chart-figure`, 'stroke-opacity', '1');
    const under = async () => (await capture()).filter((l, i) => ink[i] && l < ground[i]! - 15).length;
    const knocked = await under();
    await page.locator(`${CHART} .star-chart-figures`).evaluate((g) => g.removeAttribute('mask'));
    const bare = await under();
    expect(bare, 'without the mask the line runs under the letters, so the test can see it').toBeGreaterThan(3);
    expect(knocked, 'with it, nothing paints under them').toBe(0);
  });
});

test.describe('the chart on /projects', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  test('draws every project as a star around the centre star, in four constellations', async ({ page }) => {
    const check = watch(page);
    await projects(page);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText("Everything we're building, on one chart.");
    const nodes = page.locator(`${FULL} .star-chart-star`);
    await expect(nodes).toHaveCount(14);
    expect(await nodes.evaluateAll((ns) => ns.map((n) => (n as SVGElement).dataset.slug))).toEqual(ORDER);
    for (const slug of ORDER) await expect(star(page, slug, FULL)).toHaveAttribute('href', `#${slug}`);
    await expect(page.locator(`${FULL} .star-chart-family`)).toHaveCount(4);
    await expect(page.locator(`${FULL} .star-chart-figure`)).toHaveCount(11);
    await expect(page.locator(`${FULL} .star-chart-centre-label`)).toHaveText('starscape.app');
    // Full mode names each star's magnitude and each constellation's purpose.
    await expect(star(page, 'pulse', FULL).locator('.star-chart-mag')).toHaveText('Mag 3 · In development');
    await expect(page.locator(`${FULL} .star-chart-family .star-chart-blurb`).first()).toHaveText('Tools for people and AI agents working together');
    // Ideas are hollow and nothing else is; shipped and live stars carry diffraction spikes.
    // The centre is drawn as the mark, not by magnitude.
    const hollowMismatch = await nodes.evaluateAll((ns) =>
      ns
        .filter((n) => !n.hasAttribute('data-centre'))
        .filter((n) => (getComputedStyle(n.querySelector('.star-chart-core')!).fill === 'none') !== /Idea$/i.test(n.querySelector('.star-chart-mag')!.textContent ?? ''))
        .map((n) => (n as SVGElement).dataset.slug),
    );
    expect(hollowMismatch).toEqual([]);
    await expect(star(page, 'pulse', FULL).locator('.star-chart-core')).not.toHaveCSS('fill', 'none');
    await expect(star(page, 'orbit', FULL).locator('.star-chart-spike')).toHaveCount(2);
    await expect(star(page, 'docs', FULL).locator('.star-chart-spike')).toHaveCount(0);
    await page.waitForLoadState('networkidle');
    check();
  });

  test('a chart that starts on screen has its figures drawn from the start: only one below the fold draws in', async ({ page }) => {
    await projects(page);
    expect(await undrawn(page, FULL)).toBe(0);
    await expect(page.locator(`${FULL} .star-chart-svg`)).not.toHaveAttribute('data-figures', /.*/);
  });

  test('names each star for screen readers with its status and what it is, starting from the words it shows', async ({ page }) => {
    await projects(page);
    // Label in Name (WCAG 2.5.3): the name holds the visible "Orbit" and "Mag 1 · Shipped" as written.
    await expect(star(page, 'orbit', FULL)).toHaveAttribute('aria-label', 'Starscape Orbit. Mag 1 · Shipped. A local-first kanban board for people and their AI agents.');
    await expect(page.locator(`${FULL} .star-chart-svg`)).toHaveAttribute('aria-label', /star chart/);
    await expect(page.locator(`${FULL} .star-chart-svg`)).toHaveAttribute('role', 'group');
  });

  test('Tab enters the chart once, at the selected star', async ({ page }) => {
    await projects(page);
    await expect(page.locator(`${FULL} .star-chart-star[tabindex="0"]`)).toHaveCount(1);
    await expect(page.locator(`${FULL} .star-chart-star[tabindex="-1"]`)).toHaveCount(13);
    await star(page, 'orbit', FULL).focus();
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement?.closest('.star-chart-svg'))).toBe(false);
    await page.keyboard.press('Shift+Tab');
    expect(await focusedSlug(page)).toBe('orbit');
  });

  test('the arrow keys walk the stars in catalogue order, and wrap', async ({ page }) => {
    await projects(page);
    await star(page, 'orbit', FULL).focus();
    const walk = async (key: string, slug: string) => {
      await page.keyboard.press(key);
      expect(await focusedSlug(page), `${key} should reach ${slug}`).toBe(slug);
    };
    await walk('ArrowRight', 'nebula');
    await walk('ArrowDown', 'sync');
    await walk('ArrowLeft', 'nebula');
    await walk('ArrowUp', 'orbit');
    await walk('ArrowLeft', 'starscape-app');
    await walk('ArrowLeft', 'docs');
    await walk('ArrowRight', 'starscape-app');
    await walk('ArrowRight', 'orbit');
    await walk('End', 'docs');
    await walk('Home', 'starscape-app');
    await walk('ArrowRight', 'orbit');
    // The one tabbable star follows focus, so Tab out and back returns here.
    await walk('ArrowRight', 'nebula');
    await expect(star(page, 'nebula', FULL)).toHaveAttribute('tabindex', '0');
    await expect(page.locator(`${FULL} .star-chart-star[tabindex="0"]`)).toHaveCount(1);
    // With a modifier the keys are the browser's.
    await page.keyboard.press('Alt+ArrowRight');
    expect(await focusedSlug(page)).toBe('nebula');
  });

  test('walking shows each star in the tooltip, and Enter selects it', async ({ page }) => {
    await projects(page);
    await star(page, 'orbit', FULL).focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    const tip = tipOf(page, FULL);
    await expect(tip).toHaveAttribute('data-show', 'true');
    await expect(tip).toContainText('Starscape Sync');
    // Walking alone doesn't change the selection.
    await expect(shownDetail(page)).toHaveAttribute('data-detail', 'orbit');
    await page.keyboard.press('Enter');
    await expect(shownDetail(page)).toHaveAttribute('data-detail', 'sync');
    await expect(shownDetail(page).locator('.detail-title')).toHaveText('Starscape Sync');
    await expect(star(page, 'sync', FULL)).toHaveAttribute('aria-current', 'true');
    await expect(star(page, 'orbit', FULL)).not.toHaveAttribute('aria-current', /.*/);
    await expect(page).toHaveURL(/star-chart-projects\.html#sync$/);
    expect(await focusedSlug(page)).toBe('sync');
    // Enter is no pointer: a site leaves the page still after it.
    expect(await page.evaluate(() => (window as unknown as { __chart: { selections: unknown[] } }).__chart.selections)).toEqual([{ slug: 'sync', pointer: false }]);
  });

  test("the tooltip says a star's stage in plain words; the magnitude stays on the chart", async ({ page }) => {
    await projects(page);
    await star(page, 'pulse', FULL).focus();
    const tip = tipOf(page, FULL);
    await expect(tip).toHaveAttribute('data-show', 'true');
    await expect(tip).not.toContainText(/\bMag \d/);
    // As it reads on screen, in the tooltip's capitals.
    await expect(tip.locator('.star-chart-tip-stage')).toHaveText('IN DEVELOPMENT', { useInnerText: true });
    // The chart's own line under the name keeps the magnitude, and the star's name holds it (WCAG 2.5.3).
    await expect(star(page, 'pulse', FULL).locator('.star-chart-mag')).toHaveText('Mag 3 · In development');
    await expect(star(page, 'pulse', FULL)).toHaveAttribute('aria-label', /^Starscape Pulse\. Mag 3 · In development\. /);
    // Every star's tooltip line is one of the five stages, on both charts.
    for (const [name, chart] of [['star-chart-projects', FULL], ['star-chart-home', TEASER]] as const) {
      await openReady(page, name);
      const said = await page.locator(`${chart} .star-chart-star`).evaluateAll((ns) => ns.map((n) => (n as SVGElement).dataset.stage));
      expect(said.length, name).toBeGreaterThan(10);
      for (const s of said) expect(STAGES, `${name}: ${s}`).toContain(s);
    }
    // The teaser draws no magnitude line, so its stars' names hold the stage alone.
    for (const label of await page.locator(`${TEASER} .star-chart-star`).evaluateAll((ns) => ns.map((n) => n.getAttribute('aria-label')))) {
      expect(label).not.toMatch(/\bMag\b/);
    }
  });

  test('clicking a star selects it without leaving the chart', async ({ page }) => {
    await projects(page);
    const before = await page.evaluate(() => scrollY);
    await star(page, 'studio', FULL).locator('.star-chart-core').click({ force: true });
    await expect(shownDetail(page)).toHaveAttribute('data-detail', 'studio');
    await expect(page).toHaveURL(/#studio$/);
    expect(await page.evaluate(() => scrollY)).toBe(before);
    await expect(page.locator('.detail-card[data-detail="studio"] .detail-meta')).toContainText('Mag 3 · In development');
    await expect(page.locator('.detail-card[data-detail="studio"] .detail-meta')).toContainText('Studios');
    // A click is a pointer: a site can bring its card into view after it.
    expect(await page.evaluate(() => (window as unknown as { __chart: { selections: unknown[] } }).__chart.selections)).toEqual([{ slug: 'studio', pointer: true }]);
  });

  test('the centre star selects starscape.app, at the centre of the chart', async ({ page }) => {
    await projects(page);
    await star(page, 'starscape-app', FULL).locator('.star-chart-mark').click({ force: true });
    await expect(shownDetail(page)).toHaveAttribute('data-detail', 'starscape-app');
    await expect(page).toHaveURL(/#starscape-app$/);
    await expect(star(page, 'starscape-app', FULL)).toHaveAttribute('aria-current', 'true');
    const meta = shownDetail(page).locator('.detail-meta');
    await expect(meta).toContainText('At the centre');
    await expect(meta).toContainText(/Mag \d · /);
    await expect(shownDetail(page).locator('.detail-title')).toHaveText('starscape.app');
    // Its label lights with the selection, as a selected star's name does: the ink, not the labels' 75%.
    // The pointer moves off first, so the selection alone lights it, not the hover.
    await page.mouse.move(2, 300);
    const label = star(page, 'starscape-app', FULL).locator('.star-chart-centre-label');
    await expect(label).toHaveCSS('fill', 'rgb(29, 37, 40)');
    await star(page, 'orbit', FULL).locator('.star-chart-core').click({ force: true });
    await page.mouse.move(2, 300);
    await expect(label).toHaveCSS('fill', 'rgba(29, 37, 40, 0.75)');
  });

  test('Tab from the page above lands on the selected star, which wears a focus ring of its own', async ({ page }) => {
    await projects(page);
    const orbit = star(page, 'orbit', FULL);
    // Selected but not focused: the selection ring only.
    await expect(orbit.locator('.star-chart-sel')).toHaveCSS('opacity', '1');
    await expect(orbit.locator('.star-chart-focus')).toHaveCSS('opacity', '0');
    await page.locator('#projects-title').evaluate((h) => {
      h.tabIndex = -1;
      h.focus();
    });
    await page.keyboard.press('Tab');
    expect(await focusedSlug(page)).toBe('orbit');
    await expect(orbit.locator('.star-chart-focus')).toHaveCSS('opacity', '1');
    // The ring stays when Escape puts the tooltip away, so focus never goes invisible.
    await page.keyboard.press('Escape');
    await expect(orbit.locator('.star-chart-focus')).toHaveCSS('opacity', '1');
    await page.keyboard.press('ArrowRight');
    await expect(orbit.locator('.star-chart-focus')).toHaveCSS('opacity', '0');
    await expect(star(page, 'nebula', FULL).locator('.star-chart-focus')).toHaveCSS('opacity', '1');
  });

  test('Escape puts the tooltip away and leaves focus on the star (WCAG 1.4.13)', async ({ page }) => {
    await projects(page);
    const tip = tipOf(page, FULL);
    await star(page, 'orbit', FULL).focus();
    await page.keyboard.press('ArrowRight');
    await expect(tip).toHaveAttribute('data-show', 'true');
    // That Escape is the tooltip's alone: a dialog around the chart closes on the next one.
    await page.evaluate(() => {
      const w = window as unknown as { __escape: boolean | null };
      w.__escape = null;
      // Added after the chart's own listener, so it runs after it.
      document.addEventListener('keydown', (e) => e.key === 'Escape' && (w.__escape = e.defaultPrevented), { once: true });
    });
    await page.keyboard.press('Escape');
    expect(await page.evaluate(() => (window as unknown as { __escape: boolean | null }).__escape)).toBe(true);
    await expect(tip).toHaveAttribute('data-show', 'false');
    expect(await focusedSlug(page)).toBe('nebula');
    // The next star brings it back.
    await page.keyboard.press('ArrowRight');
    await expect(tip).toHaveAttribute('data-show', 'true');
    await expect(tip).toContainText('Starscape Sync');
  });

  test('the tooltip stays while the pointer moves onto it, and Escape dismisses it under the pointer (WCAG 1.4.13)', async ({ page }) => {
    await projects(page);
    const tip = tipOf(page, FULL);
    const core = await star(page, 'sync', FULL).locator('.star-chart-core').boundingBox();
    const [x, y] = [core!.x + core!.width / 2, core!.y + core!.height / 2];
    await page.mouse.move(x, y);
    await expect(tip).toHaveAttribute('data-show', 'true');
    await expect(tip).toContainText('Starscape Sync');
    // Across the gap to the nearest edge of the tooltip, then into it and a while there: it stays.
    // Measured where it settles, after its opening ease.
    await tip.evaluate((t) => Promise.all(t.getAnimations().map((a) => a.finished)));
    const box = (await tip.boundingBox())!;
    const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
    await page.mouse.move(clamp(x, box.x + 6, box.x + box.width - 6), clamp(y, box.y + 6, box.y + box.height - 6), { steps: 6 });
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 });
    await page.waitForTimeout(700);
    await expect(tip).toHaveAttribute('data-show', 'true');
    await expect(tip).toContainText('Starscape Sync');
    // The grace, on its own: a point just beyond the star's reach, on no star and off the tooltip.
    const reach = ((await star(page, 'sync', FULL).locator('.star-chart-hit').boundingBox())!).width / 2;
    const gap = await page.evaluate(({ x, y, reach, box }) => {
      for (let d = reach + 3; d < reach + 16; d += 2) {
        for (let a = 0; a < 360; a += 15) {
          const [px, py] = [x + d * Math.cos((a * Math.PI) / 180), y + d * Math.sin((a * Math.PI) / 180)];
          // Well clear of the tooltip, so the pointer is surely off it there.
          const onTip = px >= box.x - 8 && px <= box.x + box.width + 8 && py >= box.y - 8 && py <= box.y + box.height + 8;
          if (!onTip && !document.elementFromPoint(px, py)?.closest('.star-chart-star')) return [px, py] as [number, number];
        }
      }
      return null;
    }, { x, y, reach, box });
    expect(gap, 'a point between the star and its tooltip').not.toBeNull();
    // A pause there well inside the grace (300 ms), then on to the tooltip: it stays. Timed in the
    // page: headless WebKit can take longer than the grace to deliver a single move from here.
    await page.mouse.move(x, y);
    await expect(tip).toHaveAttribute('data-show', 'true');
    const stayed = await page.evaluate(
      async ({ gap, to }) => {
        const move = ([cx, cy]: number[]) =>
          document.elementFromPoint(cx!, cy!)!.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', clientX: cx, clientY: cy, bubbles: true }));
        move(gap);
        await new Promise((r) => setTimeout(r, 60));
        move(to);
        await new Promise((r) => setTimeout(r, 500));
        return document.querySelector('[data-star-chart="full"] .star-chart-tip')!.getAttribute('data-show');
      },
      { gap: gap!, to: [box.x + box.width / 2, box.y + box.height / 2] },
    );
    expect(stayed).toBe('true');
    // A pause there past it: it goes.
    await page.mouse.move(x, y);
    await expect(tip).toHaveAttribute('data-show', 'true');
    await page.mouse.move(...gap!);
    await page.waitForTimeout(800);
    expect(await tip.getAttribute('data-show')).toBe('false');
    // Off the tooltip into empty page: it goes.
    await page.mouse.move(x, y);
    await expect(tip).toHaveAttribute('data-show', 'true');
    await page.mouse.move(8, 400, { steps: 4 });
    await expect(tip).toHaveAttribute('data-show', 'false');
    // Back on the star, Escape dismisses it, and small moves within the star don't bring it back.
    await page.mouse.move(x, y, { steps: 4 });
    await expect(tip).toHaveAttribute('data-show', 'true');
    await page.keyboard.press('Escape');
    await expect(tip).toHaveAttribute('data-show', 'false');
    await page.mouse.move(x + 7, y + 3, { steps: 3 });
    await page.waitForTimeout(400);
    await expect(tip).toHaveAttribute('data-show', 'false');
  });

  test('a tooltip never stands between the pointer and another star', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1200 });
    await projects(page);
    const { blocked, overlapping } = await tooltipReach(page, FULL);
    expect(overlapping.length, 'no tooltip covers a star at this size, so this proves nothing').toBeGreaterThan(0);
    expect(blocked).toEqual([]);
  });

  test('the pointer can rest on a tooltip over another star, and a press there picks that star', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1200 });
    await projects(page);
    const pair = await coveringPair(page, FULL);
    expect(pair, 'no tooltip covers a star at this size').not.toBeNull();
    const { a, aName, aCore, b, bName, bCore, card } = pair!;
    const tip = tipOf(page, FULL);
    await page.mouse.move(8, 300);
    await page.mouse.move(...aCore);
    await expect(tip.locator('.star-chart-tip-name')).toHaveText(aName);
    // Onto the card, across the star beneath it and on to the card's centre: it stays a's (WCAG 1.4.13).
    await page.mouse.move(...bCore, { steps: 8 });
    await page.mouse.move(card.x + card.width / 2, card.y + card.height / 2, { steps: 4 });
    await page.waitForTimeout(700);
    await expect(tip).toHaveAttribute('data-show', 'true');
    await expect(tip.locator('.star-chart-tip-name')).toHaveText(aName);
    // Resting right over the hidden star changes nothing either.
    await page.mouse.move(...bCore, { steps: 4 });
    await page.waitForTimeout(700);
    await expect(tip).toHaveAttribute('data-show', 'true');
    await expect(tip.locator('.star-chart-tip-name')).toHaveText(aName);
    // A press is a choice: it reaches the star beneath, which is selected and named.
    await page.mouse.down();
    await page.mouse.up();
    await expect(shownDetail(page)).toHaveAttribute('data-detail', b);
    await expect(tip.locator('.star-chart-tip-name')).toHaveText(bName);
    expect(a).not.toBe(b);
  });

  test('a tooltip dismissed with Escape stays away while the pointer wanders, until focus moves', async ({ page }) => {
    await projects(page);
    const tip = tipOf(page, FULL);
    await page.locator('#projects-title').evaluate((h) => {
      h.tabIndex = -1;
      h.focus();
    });
    await page.keyboard.press('Tab');
    await expect(tip).toContainText('Starscape Orbit');
    await page.keyboard.press('Escape');
    await expect(tip).toHaveAttribute('data-show', 'false');
    // A new hover shows its own star; leaving it mustn't bring back the tooltip Escape put away.
    const core = (await star(page, 'sync', FULL).locator('.star-chart-core').boundingBox())!;
    await page.mouse.move(core.x + core.width / 2, core.y + core.height / 2);
    await expect(tip).toContainText('Starscape Sync');
    await page.mouse.move(8, 400, { steps: 4 });
    await page.waitForTimeout(500);
    await expect(tip).toHaveAttribute('data-show', 'false');
    expect(await focusedSlug(page)).toBe('orbit');
    // Moving focus is a new trigger: the next star's tooltip shows.
    await page.keyboard.press('ArrowRight');
    await expect(tip).toHaveAttribute('data-show', 'true');
    await expect(tip).toContainText('Starscape Nebula');
  });

  test('a tooltip Escape put away stays away when focus comes back to its star from outside the page', async ({ page }) => {
    await projects(page);
    const tip = tipOf(page, FULL);
    await page.locator('#projects-title').evaluate((h) => {
      h.tabIndex = -1;
      h.focus();
    });
    await page.keyboard.press('Tab');
    await expect(tip).toContainText('Starscape Orbit');
    await page.keyboard.press('Escape');
    await expect(tip).toHaveAttribute('data-show', 'false');
    // As when the window loses focus and gets it back: out to nothing with the
    // document unfocused, then in from nothing.
    const visible = await star(page, 'orbit', FULL).evaluate((n) => {
      const real = document.hasFocus;
      document.hasFocus = () => false;
      (n as SVGElement).blur();
      document.hasFocus = real;
      (n as SVGElement).focus();
      return n.matches(':focus-visible');
    });
    expect(visible, 'the refocused star must be :focus-visible, or this skips the branch it tests').toBe(true);
    await page.waitForTimeout(400);
    await expect(tip).toHaveAttribute('data-show', 'false');
    await page.keyboard.press('ArrowRight');
    await expect(tip).toContainText('Starscape Nebula');
  });

  test('at 320px every tooltip opens on screen, clear of the header, wherever the chart sits', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await projects(page);
    const tip = tipOf(page, FULL);
    const misplaced: string[] = [];
    for (const edge of ['top', 'bottom'] as const) {
      // The chart's top just under the header, or its foot at the window's foot.
      await page.locator(`${FULL} .star-chart-svg`).evaluate((svg, edge) => {
        const r = svg.getBoundingClientRect();
        const header = document.querySelector('.site-header')!.getBoundingClientRect().bottom;
        scrollBy(0, edge === 'top' ? r.top - header : r.bottom - innerHeight);
      }, edge);
      await page.locator('#projects-title').evaluate((h) => {
        h.tabIndex = -1;
        h.focus({ preventScroll: true });
      });
      await page.keyboard.press('Tab');
      // Tab enters at the selected star, Orbit; the walk goes on round to the centre.
      const from = ORDER.indexOf('orbit');
      for (const slug of [...ORDER.slice(from), ...ORDER.slice(0, from)]) {
        expect(await focusedSlug(page)).toBe(slug);
        await expect(tip).toHaveAttribute('data-show', 'true');
        // Measure where the card settles, after its opening ease.
        await tip.evaluate((t) => Promise.all(t.getAnimations().map((a) => a.finished)));
        const r = await tip.evaluate((t) => {
          const b = t.getBoundingClientRect();
          const header = document.querySelector('.site-header')!.getBoundingClientRect().bottom;
          return { top: Math.round(b.top), bottom: Math.round(b.bottom), left: Math.round(b.left), right: Math.round(b.right), header: Math.round(header), height: innerHeight, width: innerWidth };
        });
        if (r.top < r.header - 1 || r.bottom > r.height + 1 || r.left < -1 || r.right > r.width + 1) misplaced.push(`${edge} ${slug}: ${JSON.stringify(r)}`);
        await page.keyboard.press('ArrowRight');
      }
    }
    expect(misplaced).toEqual([]);
  });

  test('a hover tooltip Escape put away comes back after the pointer leaves the window from its star', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1200 });
    await projects(page);
    const tip = tipOf(page, FULL);
    const centre = async (slug: string) => {
      const b = (await star(page, slug, FULL).locator(CORE).boundingBox())!;
      return [b.x + b.width / 2, b.y + b.height / 2] as const;
    };
    await page.mouse.move(...(await centre('orbit')));
    await expect(tip.locator('.star-chart-tip-name')).toHaveText('Starscape Orbit');
    await page.keyboard.press('Escape');
    await expect(tip).toHaveAttribute('data-show', 'false');
    // Out of the window from Orbit and straight back onto it: a new hover, which shows it.
    const [ox, oy] = await centre('orbit');
    await star(page, 'orbit', FULL).locator('.star-chart-core').dispatchEvent('pointerout', { pointerType: 'mouse', bubbles: true });
    await page.mouse.move(ox + 2, oy + 1);
    await expect(tip).toHaveAttribute('data-show', 'true');
    await page.keyboard.press('Escape');
    await expect(tip).toHaveAttribute('data-show', 'false');
    // Straight out of the window from Orbit, then back to another star and off it.
    await star(page, 'orbit', FULL).locator('.star-chart-core').dispatchEvent('pointerout', { pointerType: 'mouse', bubbles: true });
    await page.mouse.move(...(await centre('docs')));
    await expect(tip.locator('.star-chart-tip-name')).toHaveText('Starscape Docs');
    await page.mouse.move(2, 300);
    await expect(tip).not.toHaveAttribute('data-show', 'true');
    // Orbit is a new hover now.
    await page.mouse.move(...(await centre('orbit')));
    await expect(tip).toHaveAttribute('data-show', 'true');
    await expect(tip.locator('.star-chart-tip-name')).toHaveText('Starscape Orbit');
  });

  test('moving focus away while the pointer rests on the tooltip keeps it, over another star or not', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1200 });
    await projects(page);
    const pair = await coveringPair(page, FULL);
    expect(pair, 'no tooltip covers a star at this size').not.toBeNull();
    const { a, aName, b } = pair!;
    const tip = tipOf(page, FULL);
    const centre = async (slug: string) => {
      const r = (await star(page, slug, FULL).locator(CORE).boundingBox())!;
      return [r.x + r.width / 2, r.y + r.height / 2] as [number, number];
    };
    /** Keyboard focus on a, the chart centred, then the pointer on a: positions measured fresh each time. */
    const ready = async () => {
      await page.mouse.move(2, 300);
      await page.locator(FULL).evaluate((frame) => frame.scrollIntoView({ block: 'center' }));
      await page.locator('#projects-title').evaluate((h) => {
        h.tabIndex = -1;
        h.focus({ preventScroll: true });
      });
      await page.keyboard.press('Tab');
      for (let i = 0; i < ORDER.length && (await focusedSlug(page)) !== a; i++) await page.keyboard.press('ArrowRight');
      expect(await focusedSlug(page)).toBe(a);
      await expect(tip.locator('.star-chart-tip-name')).toHaveText(aName);
      await page.mouse.move(...(await centre(a)));
      return (await tip.boundingBox())!;
    };
    // Resting on the tooltip over b, then Tab leaves the chart.
    await ready();
    await page.mouse.move(...(await centre(b)), { steps: 8 });
    await page.keyboard.press('Tab');
    await page.waitForTimeout(500);
    await expect(tip).toHaveAttribute('data-show', 'true');
    await expect(tip.locator('.star-chart-tip-name')).toHaveText(aName);
    // Resting on empty card space: a point on the card with no star beneath.
    const card = await ready();
    const empty = await page.evaluate((c) => {
      for (let y = c.y + 12; y < c.y + c.height - 12; y += 8) {
        for (let x = c.x + 12; x < c.x + c.width - 12; x += 8) {
          if (!document.elementFromPoint(x, y)?.closest('.star-chart-star')) return [x, y] as [number, number];
        }
      }
      return null;
    }, card);
    expect(empty).not.toBeNull();
    await page.mouse.move(...empty!, { steps: 8 });
    await page.keyboard.press('Tab');
    await page.waitForTimeout(500);
    await expect(tip).toHaveAttribute('data-show', 'true');
    await expect(tip.locator('.star-chart-tip-name')).toHaveText(aName);
  });

  test('after Escape, a click elsewhere and Tab back to the star open its tooltip again', async ({ page }) => {
    await projects(page);
    const tip = tipOf(page, FULL);
    await page.locator('#projects-title').evaluate((h) => {
      h.tabIndex = -1;
      h.focus();
    });
    await page.keyboard.press('Tab');
    await expect(tip.locator('.star-chart-tip-name')).toHaveText('Starscape Orbit');
    await page.keyboard.press('Escape');
    await expect(tip).toHaveAttribute('data-show', 'false');
    // A click on the frame's empty edge sends focus nowhere; Tab resumes from there, into the chart.
    const frame = (await page.locator(FULL).boundingBox())!;
    await page.mouse.click(frame.x + 3, frame.y + 3);
    await page.keyboard.press('Tab');
    expect(await focusedSlug(page)).toBe('orbit');
    await expect(tip).toHaveAttribute('data-show', 'true');
    await expect(tip.locator('.star-chart-tip-name')).toHaveText('Starscape Orbit');
  });

  test('a polite status names the project a star selects, for screen readers', async ({ page }) => {
    await projects(page);
    const status = page.locator('[data-chart-status]');
    await expect(status).toHaveAttribute('role', 'status');
    await expect(status).toHaveText('');
    await star(page, 'orbit', FULL).focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(status).toHaveText('Showing Starscape Sync');
  });

  test('Ctrl, Cmd or Shift with a click leaves the browser to open a new tab or window', async ({ page }) => {
    await projects(page);
    const handled = (selector: string, init: { ctrlKey?: boolean; metaKey?: boolean; shiftKey?: boolean }) =>
      page.evaluate(
        ({ selector, init }) => {
          let prevented: boolean | null = null;
          // Runs after the page's own handlers, records what they did, then stops the navigation.
          document.addEventListener('click', (e) => { prevented = e.defaultPrevented; e.preventDefault(); }, { once: true });
          document.querySelector(selector)!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, detail: 1, ...init }));
          return prevented;
        },
        { selector, init },
      );
    for (const init of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }]) {
      expect(await handled(`${FULL} .star-chart-star[data-slug="sync"]`, init), JSON.stringify(init)).toBe(false);
    }
    await expect(shownDetail(page)).toHaveAttribute('data-detail', 'orbit');
    // A plain click is still handled in place.
    expect(await handled(`${FULL} .star-chart-star[data-slug="sync"]`, {})).toBe(true);
    await expect(shownDetail(page)).toHaveAttribute('data-detail', 'sync');
  });
});

test.describe('the chart by touch', () => {
  test.use({ hasTouch: true });

  test('a tap never opens the hover tooltip, so quick taps select star after star', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1200 });
    await projects(page);
    // A pair where a's tooltip, were it to open, would sit over b.
    const pair = await coveringPair(page, FULL);
    expect(pair, 'no tooltip covers a star at this size').not.toBeNull();
    await page.mouse.move(4, 300);
    const tip = tipOf(page, FULL);
    await expect(tip).toHaveAttribute('data-show', 'false');
    // Record every time the tooltip is seen open from here on.
    await tip.evaluate((t) => {
      const opened: string[] = [];
      (window as unknown as { __opened: string[] }).__opened = opened;
      new MutationObserver(() => {
        if (t.dataset.show === 'true') opened.push(t.querySelector('.star-chart-tip-name')!.textContent ?? '');
      }).observe(t, { attributes: true, attributeFilter: ['data-show'] });
    });
    await page.touchscreen.tap(...pair!.aCore);
    await expect(shownDetail(page)).toHaveAttribute('data-detail', pair!.a);
    // A stray touch move over where the card would be leaves nothing behind.
    await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'touch', clientX: x, clientY: y, bubbles: true })), pair!.bCore);
    await page.touchscreen.tap(...pair!.bCore);
    await expect(shownDetail(page)).toHaveAttribute('data-detail', pair!.b);
    await page.waitForTimeout(450);
    expect(await page.evaluate(() => (window as unknown as { __opened: string[] }).__opened)).toEqual([]);
  });
});

test.describe('deep links', () => {
  test('every project opens from #slug: selected on the chart and in the card, its place in view', async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const slug of ORDER) {
      // A fresh load each time: going from #a to #b on one page would only change the fragment.
      await page.goto('about:blank');
      await projects(page, `#${slug}`);
      await expect(shownDetail(page), slug).toHaveAttribute('data-detail', slug);
      await expect(shownDetail(page)).toHaveCount(1);
      await expect(star(page, slug, FULL)).toHaveAttribute('aria-current', 'true');
      await expect(page.locator(`${FULL} .star-chart-star[aria-current]`)).toHaveCount(1);
      // Tab enters the chart at it.
      await expect(star(page, slug, FULL)).toHaveAttribute('tabindex', '0');
      await expect(page.locator(`#${slug}`)).toBeInViewport();
    }
  });

  test('an unknown fragment falls back to the first project', async ({ page }) => {
    await projects(page, '#nothing-here');
    await expect(shownDetail(page)).toHaveAttribute('data-detail', 'orbit');
    await expect(star(page, 'orbit', FULL)).toHaveAttribute('aria-current', 'true');
  });

  test('a malformed fragment is ignored without breaking the page', async ({ page }) => {
    const check = watch(page);
    await projects(page, '#%E0%A4%A');
    await expect(shownDetail(page)).toHaveAttribute('data-detail', 'orbit');
    // The page still follows a good fragment afterwards.
    await page.evaluate(() => (location.hash = '#docs'));
    await expect(shownDetail(page)).toHaveAttribute('data-detail', 'docs');
    await expect(star(page, 'docs', FULL)).toHaveAttribute('aria-current', 'true');
    check();
  });
});

test.describe('selection, from the site', () => {
  test('setCurrent marks a star and makes it where Tab enters; an unknown slug changes nothing, null clears', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await projects(page);
    const set = (slug: string | null) =>
      page.evaluate((slug) => {
        const w = window as unknown as { __chart: { setCurrent: (el: Element, s: string | null) => boolean } };
        return w.__chart.setCurrent(document.querySelector('[data-star-chart="full"] svg')!, slug);
      }, slug);
    expect(await set('docs')).toBe(true);
    await expect(page.locator(`${FULL} .star-chart-star[aria-current="true"]`)).toHaveAttribute('data-slug', 'docs');
    await expect(page.locator(`${FULL} .star-chart-star[tabindex="0"]`)).toHaveAttribute('data-slug', 'docs');
    expect(await set('nowhere')).toBe(false);
    await expect(page.locator(`${FULL} .star-chart-star[aria-current="true"]`)).toHaveAttribute('data-slug', 'docs');
    expect(await set(null)).toBe(true);
    await expect(page.locator(`${FULL} .star-chart-star[aria-current]`)).toHaveCount(0);
    // Tab still enters once, where it last could.
    await expect(page.locator(`${FULL} .star-chart-star[tabindex="0"]`)).toHaveCount(1);
  });

  test('a site that cancels the selection event keeps the selection as it was', async ({ page }) => {
    await projects(page);
    await page.evaluate(() => document.querySelector('[data-star-chart="full"]')!.addEventListener('star-chart:select', (e) => e.preventDefault(), { capture: true }));
    await star(page, 'pulse', FULL).locator('.star-chart-core').click({ force: true });
    await expect(star(page, 'orbit', FULL)).toHaveAttribute('aria-current', 'true');
    await expect(star(page, 'pulse', FULL)).not.toHaveAttribute('aria-current', /.*/);
    // And the link isn't followed either: the chart chose to select in place.
    await expect(page).not.toHaveURL(/#pulse$/);
  });

  test('the teaser selects nothing in place: a click on a star is left to its link', async ({ page }) => {
    await home(page);
    const outcome = await page.evaluate(() => {
      const seen: string[] = [];
      document.addEventListener('star-chart:select', (e) => seen.push((e as CustomEvent).detail.slug));
      let prevented: boolean | null = null;
      // Runs after the chart's own handlers, records what they did, then stops the navigation.
      document.addEventListener('click', (e) => { prevented = e.defaultPrevented; e.preventDefault(); }, { once: true });
      document.querySelector('[data-star-chart="teaser"] .star-chart-star[data-slug="docs"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, detail: 1 }));
      return { prevented, seen };
    });
    expect(outcome).toEqual({ prevented: false, seen: [] });
  });
});

test.describe('the teardown', () => {
  test('puts the markup back as the build drew it, and takes every behaviour with it', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await projects(page);
    await star(page, 'orbit', FULL).focus();
    await page.keyboard.press('ArrowRight');
    await expect(tipOf(page, FULL)).toHaveAttribute('data-show', 'true');
    await page.evaluate(() => (window as unknown as { __chart: { undo: () => void } }).__chart.undo());
    // Every star in the Tab order again, the tooltip as drawn: hidden, empty and unplaced.
    await expect(page.locator(`${FULL} .star-chart-star[tabindex="-1"]`)).toHaveCount(0);
    await expect(tipOf(page, FULL)).not.toHaveAttribute('data-show', /.*/);
    await expect(tipOf(page, FULL)).not.toHaveAttribute('style', /.*/);
    await expect(tipOf(page, FULL)).toHaveText('');
    // No walk, no tooltip, and a click follows the link.
    expect(await focusedSlug(page)).toBe('nebula');
    await page.keyboard.press('ArrowRight');
    expect(await focusedSlug(page)).toBe('nebula');
    await page.keyboard.press('Tab');
    expect(await focusedSlug(page)).toBe('sync');
    await expect(tipOf(page, FULL)).not.toHaveAttribute('data-show', /.*/);
    await star(page, 'pulse', FULL).locator('.star-chart-core').click({ force: true });
    await expect(page).toHaveURL(/#pulse$/);
    expect(await page.evaluate(() => (window as unknown as { __chart: { selections: unknown[] } }).__chart.selections)).toEqual([]);
  });

  test('enhances a chart once however often it is called, and again after the teardown', async ({ page }) => {
    await projects(page, '?init=0');
    await expect(page.locator(`${FULL} .star-chart-star[tabindex="-1"]`)).toHaveCount(0);
    const count = await page.evaluate(() => {
      const w = window as unknown as { __chart: { initStarCharts: (root?: ParentNode) => () => void } };
      const undo = [w.__chart.initStarCharts(), w.__chart.initStarCharts(), w.__chart.initStarCharts(document.querySelector('[data-star-chart="full"]')!)];
      undo[0]();
      const off = document.querySelectorAll('[data-star-chart="full"] .star-chart-star[tabindex="-1"]').length;
      w.__chart.initStarCharts();
      return off;
    });
    expect(count).toBe(0);
    await star(page, 'pulse', FULL).locator('.star-chart-core').click({ force: true });
    // One listener, one choice.
    expect(await page.evaluate(() => (window as unknown as { __chart: { selections: unknown[] } }).__chart.selections)).toEqual([{ slug: 'pulse', pointer: true }]);
    await expect(page.locator(`${FULL} .star-chart-star[tabindex="-1"]`)).toHaveCount(13);
  });
});

test.describe('/projects without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test("shows the whole chart as links, the first project's card and the selection, all from the build", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, 'star-chart-projects');
    // No script ran: not even theme-init's mark.
    await expect(page.locator('html[data-js]')).toHaveCount(0);
    const nodes = page.locator(`${FULL} .star-chart-star`);
    await expect(nodes).toHaveCount(14);
    // Every star is reachable by Tab, because no script is there to rove.
    expect(await nodes.evaluateAll((ns) => ns.filter((n) => n.getAttribute('tabindex') === '-1').length)).toBe(0);
    for (const slug of ORDER) await expect(star(page, slug, FULL)).toHaveAttribute('href', `#${slug}`);
    await star(page, 'orbit', FULL).focus();
    await page.keyboard.press('Tab');
    expect(await focusedSlug(page)).toBe('nebula');
    // The selected star is marked in the markup, and wears its ring.
    await expect(page.locator(`${FULL} .star-chart-star[aria-current="true"]`)).toHaveAttribute('data-slug', 'orbit');
    await expect(star(page, 'orbit', FULL).locator('.star-chart-sel')).toHaveCSS('opacity', '1');
    await expect(shownDetail(page)).toHaveAttribute('data-detail', 'orbit');
    // The figures are drawn without waiting for a script, and the tooltip stays out of the way.
    const offset = await page.locator(`${FULL} .star-chart-figure`).first().evaluate((l) => parseFloat(getComputedStyle(l).strokeDashoffset || '0'));
    expect(offset).toBe(0);
    await expect(page.locator(`${FULL} .star-chart-svg[data-figures]`)).toHaveCount(0);
    await expect(tipOf(page, FULL)).toHaveCSS('opacity', '0');
    await expect(tipOf(page, FULL)).toHaveCSS('pointer-events', 'none');
  });

  test('a star still leads to its project', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, 'star-chart-projects');
    await star(page, 'identity', FULL).locator('.star-chart-core').click({ force: true });
    await expect(page).toHaveURL(/star-chart-projects\.html#identity$/);
    await expect(page.locator('#identity')).toBeInViewport();
  });

  test('the teaser and the legend need no script either', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, 'star-chart-home');
    await expect(page.locator(`${TEASER} .star-chart-star`)).toHaveCount(14);
    await expect(page.locator('.star-chart-legend-item')).toHaveText(['1 Shipped', '2 Live, early', '3 In development', '4 Prototype', '5 Idea']);
  });
});

test.describe('/projects at every width', () => {
  for (const width of WIDTHS) {
    test(`at ${width}px no chart label collides or leaves the chart, and nothing scrolls sideways`, async ({ page }) => {
      await page.setViewportSize({ width, height: HEIGHT[width] });
      await projects(page);
      await page.evaluate(() => document.fonts.ready);
      const { labels, hits, out } = await chartLabels(page, FULL);
      expect(labels).toBeGreaterThan(13);
      expect(hits, hits.join('\n')).toEqual([]);
      expect(out, out.join('\n')).toEqual([]);
      await expectNoHorizontalScroll(page);
    });
  }

  test('phones label the shipped stars and keep the rest a tap away', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await projects(page);
    await expect(star(page, 'orbit', FULL).locator('.star-chart-name')).toBeVisible();
    await expect(star(page, 'sync', FULL).locator('.star-chart-name')).toBeHidden();
    await expect(star(page, 'orbit', FULL).locator('.star-chart-mag')).toBeHidden();
  });

  test('the overview follows the chart, not the window: a narrow chart on a wide screen', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await projects(page);
    await expect(star(page, 'sync', FULL).locator('.star-chart-name')).toBeVisible();
    await page.locator(FULL).evaluate((frame) => (frame as HTMLElement).style.setProperty('width', '600px'));
    await expect(star(page, 'sync', FULL).locator('.star-chart-name')).toBeHidden();
    await expect(star(page, 'orbit', FULL).locator('.star-chart-name')).toBeVisible();
  });

  test('ids on the page are unique', async ({ page }) => {
    for (const name of ['star-chart-projects', 'star-chart-home', 'star-chart-client']) {
      await openReady(page, name);
      const ids = await page.evaluate(() => [...document.querySelectorAll('[id]')].map((el) => el.id));
      expect(ids.filter((id, i) => ids.indexOf(id) !== i), name).toEqual([]);
    }
  });

  test('a right-to-left page keeps every label beside its star', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await projects(page);
    await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
    const { hits, out } = await chartLabels(page, FULL);
    expect(hits, hits.join('\n')).toEqual([]);
    expect(out, out.join('\n')).toEqual([]);
    await expectNoHorizontalScroll(page);
  });
});

test.describe('drawn in the browser', () => {
  test('renderStarChart draws in the browser the very strings the build drew', async ({ page }) => {
    await openReady(page, 'star-chart-client');
    const found = await page.evaluate(async () => {
      const html = (window as unknown as { __html: Record<string, string> }).__html;
      const [projectsPage, homePage] = await Promise.all(['star-chart-projects.html', 'star-chart-home.html'].map((f) => fetch(f).then((r) => r.text())));
      return { full: projectsPage.includes(html.full), teaser: homePage.includes(html.teaser), sizes: [html.full.length, html.teaser.length] };
    });
    expect(found.full).toBe(true);
    expect(found.teaser).toBe(true);
    expect(found.sizes[0]).toBeGreaterThan(10_000);
  });

  test('two charts share a page: each with its own ids, its own walk and its own selection', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openReady(page, 'star-chart-client');
    const first = '#first [data-star-chart]';
    const second = '#second [data-star-chart]';
    const refs = await page.evaluate(() =>
      ['first', 'second', 'hostile'].map((id) => {
        const svg = document.querySelector(`#${id} svg`)!;
        return {
          ids: [...svg.querySelectorAll('[id]')].map((el) => el.id),
          masks: [...new Set([...svg.querySelectorAll('[mask]')].map((el) => el.getAttribute('mask')))],
          glows: [...new Set([...svg.querySelectorAll('.star-chart-glow')].map((el) => el.getAttribute('fill')))],
        };
      }),
    );
    expect(refs).toEqual([
      { ids: ['first-chart-glow', 'first-chart-knockout'], masks: ['url(#first-chart-knockout)'], glows: ['url(#first-chart-glow)'] },
      { ids: ['second-chart-glow', 'second-chart-knockout'], masks: ['url(#second-chart-knockout)'], glows: ['url(#second-chart-glow)'] },
      { ids: ['hostile-chart-glow', 'hostile-chart-knockout'], masks: ['url(#hostile-chart-knockout)'], glows: ['url(#hostile-chart-glow)'] },
    ]);
    // Each walks its own stars, and Tab enters each once.
    await expect(page.locator(`${first} .star-chart-star[tabindex="0"]`)).toHaveCount(1);
    await expect(page.locator(`${second} .star-chart-star[tabindex="0"]`)).toHaveAttribute('data-slug', 'nebula');
    await page.locator(`${first} .star-chart-star[data-slug="orbit"]`).focus();
    await page.keyboard.press('ArrowRight');
    expect(await page.evaluate(() => [(document.activeElement as HTMLElement).dataset.slug, document.activeElement!.closest('section')!.querySelector('div')!.id])).toEqual(['nebula', 'first']);
    await expect(page.locator(`${first} .star-chart-tip`)).toHaveAttribute('data-show', 'true');
    await expect(page.locator(`${second} .star-chart-tip`)).not.toHaveAttribute('data-show', 'true');
    await expect(page.locator(`${second} .star-chart-star[tabindex="0"]`)).toHaveAttribute('data-slug', 'nebula');
    // Selecting in the second (full) chart leaves the first alone.
    await page.locator(`${second} .star-chart-star[data-slug="docs"] .star-chart-core`).click({ force: true });
    await expect(page.locator(`${second} .star-chart-star[aria-current="true"]`)).toHaveAttribute('data-slug', 'docs');
    await expect(page.locator(`${first} .star-chart-star[aria-current]`)).toHaveCount(0);
    // Each draws its own knockout: the first's lines still stop at its own labels.
    const k = await knockouts(page, first);
    expect(k.copies).toEqual(k.drawn);
  });

  test('hostile records draw as text: nothing runs, nothing breaks out, no script link', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openReady(page, 'star-chart-client');
    const chart = '#hostile [data-star-chart]';
    const evil = await page.evaluate(() => (window as unknown as { __evil: string }).__evil);
    // No element the records named: their markup is text.
    await expect(page.locator(`${chart} img, ${chart} script, ${chart} [onerror]`)).toHaveCount(0);
    expect(await page.locator(`${chart} *`).evaluateAll((els) => [...new Set(els.map((e) => e.localName))].sort())).toEqual(['a', 'circle', 'defs', 'div', 'g', 'line', 'mask', 'p', 'path', 'radialGradient', 'rect', 'stop', 'svg', 'text', 'tspan']);
    await expect(page.locator(`${chart} .star-chart-star[data-slug="orbit"]`)).toHaveAttribute('data-name', `Starscape Orbit${evil}`);
    await expect(page.locator(`${chart} .star-chart-star[data-slug="orbit"] .star-chart-name`)).toHaveText(`Orbit</text>${evil}`);
    // A script's URL never renders: each star links to its own fragment, and the mark is the chart's own star.
    const hrefs = await page.locator(`${chart} .star-chart-star`).evaluateAll((ns) => ns.map((n) => n.getAttribute('href')));
    expect(hrefs).toEqual(ORDER.map((s) => `#${s}`));
    await expect(page.locator(`${chart} image`)).toHaveCount(0);
    await expect(page.locator(`${chart} path.star-chart-mark`)).toHaveCount(1);
    // This copy makes Docs an idea, which biz's records have none of: it is drawn hollow, and only it.
    await expect(page.locator(`${chart} .star-chart-star[data-slug="docs"]`)).toHaveAttribute('data-stage', 'Idea');
    const hollow = await page.locator(`${chart} .star-chart-core`).evaluateAll((cs) => cs.filter((c) => getComputedStyle(c).fill === 'none').map((c) => (c.closest('.star-chart-star') as SVGElement).dataset.slug));
    expect(hollow).toEqual(['docs']);
    await expect(page.locator(`${chart} .star-chart-star[data-slug="docs"] .star-chart-core`)).not.toHaveCSS('stroke', 'none');
    // The tooltip says the words as text too.
    await page.locator(`${chart} .star-chart-star[data-slug="orbit"]`).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator(`${chart} .star-chart-tip-name`)).toHaveText(`Starscape Nebula${evil}`);
    await expect(page.locator(`${chart} .star-chart-tip img`)).toHaveCount(0);
    // Any inline handler that ran would have been a CSP violation, which fails this test (helpers.ts).
  });
});

test.describe('motion, from components/star-chart.css alone', () => {
  /** Every transition and animation that starts inside the charts, from the first byte. */
  const recordMotion = (page: Page) =>
    page.addInitScript(() => {
      const seen: string[] = [];
      (window as unknown as { __motion: string[] }).__motion = seen;
      for (const type of ['transitionrun', 'animationstart']) {
        document.addEventListener(type, (e) => {
          if ((e.target as Element).closest?.('[data-star-chart]')) seen.push(`${type} ${(e as TransitionEvent).propertyName ?? (e as AnimationEvent).animationName}`);
        }, true);
      }
    });
  const motion = (page: Page) => page.evaluate(() => (window as unknown as { __motion: string[] }).__motion);
  const exercise = async (page: Page) => {
    // Hover a star, walk to another with the keys, select one: everything that eases.
    const core = (await page.locator(`${TEASER} .star-chart-star[data-slug="sync"] .star-chart-core`).boundingBox())!;
    await page.mouse.move(core.x + core.width / 2, core.y + core.height / 2);
    await expect(page.locator(`${TEASER} .star-chart-tip`)).toHaveAttribute('data-show', 'true');
    await page.locator(`${FULL} .star-chart-star[data-slug="orbit"]`).focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(page.locator(`${FULL} .star-chart-star[data-slug="nebula"]`)).toHaveAttribute('aria-current', 'true');
    await page.waitForTimeout(300);
  };

  test('with full motion, the figures of a chart below the fold draw in, and the chart eases (the control)', async ({ page }) => {
    await recordMotion(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openReady(page, 'star-chart-alone');
    expect(await undrawn(page)).toBeGreaterThan(0.9);
    await page.locator(TEASER).evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await expect.poll(() => undrawn(page), { timeout: 8000 }).toBe(0);
    await exercise(page);
    expect((await motion(page)).length).toBeGreaterThan(3);
  });

  for (const [how, query, media] of [
    ['the OS asks for reduced motion', '', 'reduce'],
    ['the page says data-motion="reduce"', '?motion=reduce', 'no-preference'],
    ['capture mode (?shot)', '?shot', 'no-preference'],
  ] as const) {
    test(`when ${how}, the figures are drawn from the start and nothing eases`, async ({ page }) => {
      await recordMotion(page);
      await page.emulateMedia({ reducedMotion: media });
      await page.setViewportSize({ width: 1440, height: 900 });
      await openReady(page, 'star-chart-alone', query);
      expect(await undrawn(page)).toBe(0);
      await expect(page.locator(`${TEASER} .star-chart-svg`)).not.toHaveAttribute('data-figures', /.*/);
      await page.locator(TEASER).evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await exercise(page);
      expect(await motion(page)).toEqual([]);
    });
  }

  test('a script that asked for the drawing in still shows the figures once motion is reduced', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openReady(page, 'star-chart-alone');
    await expect(page.locator(`${TEASER} .star-chart-svg`)).toHaveAttribute('data-figures', 'pending');
    expect(await undrawn(page)).toBeGreaterThan(0.9);
    await page.evaluate(() => document.documentElement.setAttribute('data-motion', 'reduce'));
    expect(await undrawn(page)).toBe(0);
  });

  test('a page with no theme-init and no tokens still gets a working chart, in the text colour', async ({ page }) => {
    await page.route('**/packages/css/src/theme-init.js', (route) => route.fulfill({ contentType: 'text/javascript', body: '' }));
    await page.setViewportSize({ width: 1440, height: 900 });
    await openReady(page, 'star-chart-alone');
    // initStarCharts marks that JavaScript runs, for an app without theme-init.
    await expect(page.locator('html[data-js]')).toHaveCount(1);
    await expect(page.locator(`${FULL} .star-chart-star[data-slug="orbit"] .star-chart-core`)).toHaveCSS('fill', 'rgb(29, 37, 40)');
    await page.locator(`${FULL} .star-chart-star[data-slug="orbit"]`).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator(`${FULL} .star-chart-tip`)).toHaveAttribute('data-show', 'true');
  });
});

test.describe('both themes', () => {
  test('night is the sky: starlit lines and a glow; day is the printed chart', async ({ page }) => {
    await projects(page, '?theme=dark');
    const night = await page.locator(`${FULL} .star-chart-figure`).first().evaluate((l) => [getComputedStyle(l).stroke, getComputedStyle(l).strokeOpacity, getComputedStyle(l.closest('svg')!.querySelector('.star-chart-glow')!).opacity]);
    expect(night).toEqual(['rgb(168, 192, 255)', '0.5', '0.9']);
    await projects(page, '?theme=light');
    const day = await page.locator(`${FULL} .star-chart-figure`).first().evaluate((l) => [getComputedStyle(l).stroke, getComputedStyle(l).strokeOpacity, getComputedStyle(l.closest('svg')!.querySelector('.star-chart-glow')!).opacity]);
    expect(day).toEqual(['rgb(29, 37, 40)', '0.45', '0.35']);
  });

  test("the OS's dark scheme draws the night chart when the page doesn't choose", async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await projects(page);
    await expect(page.locator(`${FULL} .star-chart-figure`).first()).toHaveCSS('stroke', 'rgb(168, 192, 255)');
    await expect(star(page, 'orbit', FULL).locator('.star-chart-core')).toHaveCSS('fill', 'rgba(255, 255, 255, 0.92)');
  });
});

test.describe('both themes, measured in pixels', () => {
  // Screenshots: see 'the labels, measured in pixels'.
  test.use({ bypassCSP: true });

  for (const theme of ['light', 'dark'] as const) {
    test(`by ${theme === 'light' ? 'day' : 'night'}, every word reads at 4.5:1 and every mark at 3:1 on the ground beneath it`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      // Capture mode: one still frame, the night sky's stars included, for the screenshots.
      await projects(page, `?theme=${theme}&shot`);
      await page.locator(FULL).evaluate((frame) => frame.scrollIntoView({ block: 'center' }));
      const report = (r: { selector: string; prop: string; paint: string; alpha: number; ground: string; ratio: number }) => `${r.selector} ${r.prop}: ${r.paint} at ${r.alpha} on ${r.ground} = ${r.ratio.toFixed(2)}`;
      const marks = await paintContrast(page, [
        { selector: `${FULL} .star-chart-star[data-slug="sync"] .star-chart-name`, prop: 'fill', need: 4.5 },
        { selector: `${FULL} .star-chart-star[data-slug="sync"] .star-chart-mag`, prop: 'fill', need: 4.5 },
        { selector: `${FULL} .star-chart-family`, prop: 'fill', need: 4.5 },
        { selector: `${FULL} .star-chart-family .star-chart-blurb`, prop: 'fill', need: 4.5 },
        { selector: `${FULL} .star-chart-centre-label`, prop: 'fill', need: 4.5 },
        { selector: `${FULL} .star-chart-star[data-slug="orbit"] .star-chart-name`, prop: 'fill', need: 4.5 },
        { selector: `${FULL} .star-chart-star[data-slug="docs"] .star-chart-core`, prop: 'fill', need: 3 },
        { selector: `${FULL} .star-chart-star[data-slug="orbit"] .star-chart-sel`, prop: 'stroke', need: 3 },
      ]);
      for (const m of marks) expect(m.ratio, report(m)).toBeGreaterThanOrEqual(m.need);
      // Keyboard focus: its dashed ring, in the focus colour.
      await star(page, 'sync', FULL).focus();
      await page.keyboard.press('ArrowRight');
      await expect(star(page, 'starlog', FULL).locator('.star-chart-focus')).toHaveCSS('opacity', '1');
      const [ring] = await paintContrast(page, [{ selector: `${FULL} .star-chart-star[data-slug="starlog"] .star-chart-focus`, prop: 'stroke', need: 3 }]);
      expect(ring!.ratio, report(ring!)).toBeGreaterThanOrEqual(3);
    });
  }
});

test.describe('accessibility', () => {
  test.use({ bypassCSP: true });

  test('passes axe by night and by day, with a tooltip open, and on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const theme of ['dark', 'light']) {
      await projects(page, `?theme=${theme}`);
      await expectNoAxeViolations(page);
      await star(page, 'orbit', FULL).focus();
      await page.keyboard.press('ArrowRight');
      await expect(tipOf(page, FULL)).toHaveAttribute('data-show', 'true');
      await tipOf(page, FULL).evaluate((t) => Promise.all(t.getAnimations().map((a) => a.finished)));
      await expectNoAxeViolations(page);
      await home(page, `?theme=${theme}`);
      await expectNoAxeViolations(page);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await projects(page, '#ui');
    await expectNoAxeViolations(page);
  });
});
