// The hero's speed settings: the long exposure keeps developing while someone
// watches. ?speed=<preset>, ?drift=, ?period= and ?max= preview them without
// saving anything; Bruce's approved speed is the default. Ported from
// starscape.biz's tests/e2e/speed.spec.ts against the sky fixture, its hero
// enhanced by initSkies() as an app's would be.
import type { Page } from '@playwright/test';
import { expect as baseExpect, open, test } from './helpers';

// biz's limits for these tests (its playwright.config.ts): WebKit draws in
// software on this host, so a page at device scale 1, ten seconds for an
// expectation and a minute for a test.
const expect = baseExpect.configure({ timeout: 10_000 });
test.describe.configure({ timeout: 60_000 });
test.use({ deviceScaleFactor: 1 });

const hero = (page: Page) => page.locator('[data-sky-hero]');
/** Minutes of exposure so far (15° of trail is one hour), as the hero reports it. */
const minutes = (page: Page) => hero(page).evaluate((el) => Number((el as HTMLElement).dataset.exposure ?? NaN));

async function goto(page: Page, query = '') {
  await open(page, 'sky', query);
  await expect(page.locator('html[data-ready]')).toBeAttached();
}

/** Seconds per turn of the hero's sky, as the compositor is running it. */
const turnSeconds = (page: Page) =>
  page.locator('.sky-hero canvas.sky-trails').evaluate((c) => {
    const a = c.getAnimations()[0]!;
    return Number(a.effect!.getComputedTiming().duration) / a.playbackRate / 1000;
  });

/** Minutes of exposure gained per second of watching, without scrolling. */
async function pace(page: Page, ms = 3000) {
  // Let the opening shutter reach its 12° (0h 48m) first.
  await expect.poll(() => minutes(page)).toBeGreaterThanOrEqual(48);
  const m0 = await minutes(page);
  const t0 = Date.now();
  await page.waitForTimeout(ms);
  return ((await minutes(page)) - m0) / ((Date.now() - t0) / 1000);
}

test.describe('speed settings', () => {
  test.beforeEach(async ({ page }) => page.setViewportSize({ width: 1440, height: 900 }));

  test('by default the sky turns once a minute and gains about 3 minutes of exposure a second', async ({ page }) => {
    await goto(page);
    expect(await turnSeconds(page)).toBeCloseTo(60, 0);
    // 0.75° a second is 3 minutes of exposure a second. Software engines lag a little.
    const p = await pace(page);
    expect(p).toBeGreaterThan(1);
    expect(p).toBeLessThan(5);
  });

  test('?drift keeps the exposure developing faster while you watch', async ({ page }) => {
    await goto(page, '?drift=6');
    // 6° a second is 24 minutes of exposure a second. Software engines lag, but never to the default 2.
    expect(await pace(page)).toBeGreaterThan(6);
  });

  test('?period sets how long one turn of the sky takes', async ({ page }) => {
    await goto(page, '?period=90');
    expect(await turnSeconds(page)).toBeCloseTo(90, 0);
  });

  test('?speed names a preset', async ({ page }) => {
    await goto(page, '?speed=timelapse');
    expect(await turnSeconds(page)).toBeCloseTo(90, 0);
    // 4° a second is 16 minutes of exposure a second.
    expect(await pace(page)).toBeGreaterThan(4);
  });

  test('?max is where the development stops', async ({ page }) => {
    await goto(page, '?drift=12&max=30');
    await expect(hero(page)).toHaveAttribute('data-exposure', '120');
    await page.waitForTimeout(1500);
    await expect(hero(page)).toHaveAttribute('data-exposure', '120');
  });

  test('reduced motion keeps one still exposure whatever the speed', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await goto(page, '?speed=timelapse');
    await expect(hero(page)).toHaveAttribute('data-exposure', '96');
    await page.waitForTimeout(1500);
    await expect(hero(page)).toHaveAttribute('data-exposure', '96');
    expect(await page.locator('.sky-hero canvas.sky-trails').evaluate((c) => c.getAnimations()[0]?.playState)).toBe('paused');
  });
});

test.describe('?tweaks, gone from biz in its round 9 ahead of launch', () => {
  test('opens nothing and loads nothing: the speed panel was a preview tool, and the speed is settled', async ({ page }) => {
    const requested: string[] = [];
    page.on('request', (r) => requested.push(r.url()));
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, 'sky', '?tweaks');
    // The hero asked for the panel as its module ran, before the load event, so
    // load and a moment more is enough; "network idle" can hang in a busy WebKit.
    await page.waitForLoadState('load');
    await page.waitForTimeout(1000);
    await expect(page.locator('.tweaks')).toHaveCount(0);
    await expect(page.getByRole('complementary', { name: 'Hero speed' })).toHaveCount(0);
    expect(requested.filter((u) => /\.js(\?|$)/.test(u)).length).toBeGreaterThan(0);
    // The page's own address says ?tweaks; no file it asks for may.
    expect(requested.filter((u) => /tweaks/i.test(new URL(u).pathname))).toEqual([]);
  });
});

test.describe('an app sets its own speed, and the previews still win', () => {
  test('?speed and the rest start from the app\'s speed, not the approved one', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await goto(page, '?noinit&period=120');
    // An app that turns its hero once every three minutes; the address asks for two.
    const turn = await page.evaluate(() => {
      const { initSkyHero } = (window as unknown as { __sky: { initSkyHero(el: Element, o: object): () => void } }).__sky;
      initSkyHero(document.querySelector('[data-sky-hero]')!, { period: 180, max: 90 });
      const a = document.querySelector('.sky-hero canvas.sky-trails')!.getAnimations()[0]!;
      return Number(a.effect!.getComputedTiming().duration) / 1000;
    });
    expect(turn).toBeCloseTo(120, 0);
  });

  test('previews: false reads nothing from the address', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await goto(page, '?noinit&period=120');
    const turn = await page.evaluate(() => {
      const { initSkyHero } = (window as unknown as { __sky: { initSkyHero(el: Element, o: object): () => void } }).__sky;
      initSkyHero(document.querySelector('[data-sky-hero]')!, { period: 180, previews: false });
      const a = document.querySelector('.sky-hero canvas.sky-trails')!.getAnimations()[0]!;
      return Number(a.effect!.getComputedTiming().duration) / 1000;
    });
    expect(turn).toBeCloseTo(180, 0);
  });
});
