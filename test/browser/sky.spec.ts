// The long-exposure sky (sky.js, components/sky.css), against a fixture that
// is starscape.biz's home in miniature: the hero with its wordmark, sections,
// then the full turn with biz's contact call. Ported from biz's
// tests/e2e/sky.spec.ts (its slice 2); then what ss-ui adds: the loading
// contract (nothing at import, biz's waits kept, a lazy start), the shutter
// at 0°, the theme followed live, and teardown.
//
// Left in biz, because they test what stays there: the corner's words (the
// hero's corner pick is biz's), and the time-and-moon line with the three
// tests that read it (Bruce set it aside). biz's pixel test on /projects (a
// navy band above the footer) is the night run here, where the band above is
// the dark theme's navy; the day run covers the parchment band, at every width.
import { cpus, loadavg } from 'node:os';
import type { Page } from '@playwright/test';
import { expect as baseExpect, open, test } from './helpers';
import { HEIGHT, WIDTHS, contrastOverPixels, exposure, litPixels, trailsState } from './sky-helpers';

// biz's limits for these tests (its playwright.config.ts): WebKit draws in
// software on this host, so a page at device scale 1, ten seconds for an
// expectation and a minute for a test. Chromium's desktop scale is 1 already.
const expect = baseExpect.configure({ timeout: 10_000 });
test.describe.configure({ timeout: 60_000 });
test.use({ deviceScaleFactor: 1 });

const HERO = '[data-sky-hero]';
const TURN = '[data-sky-turn]';

async function openSky(page: Page, query = '') {
  await open(page, 'sky', query);
  await expect(page.locator('html[data-ready]')).toBeAttached();
}

/** Where the letter-shaped holes in the hero's front canvas are, against the wordmark slot. */
function wordmarkInk(page: Page) {
  return page.evaluate(() => {
    const hero = document.querySelector('.sky-hero')!;
    const canvas = hero.querySelector<HTMLCanvasElement>('canvas.sky-front')!;
    const slot = hero.querySelector('.sky-wordmark')!.getBoundingClientRect();
    const box = canvas.getBoundingClientRect();
    const sx = canvas.width / box.width;
    const sy = canvas.height / box.height;
    const pad = 20;
    const X0 = Math.max(0, Math.floor((slot.left - box.left - pad) * sx));
    const X1 = Math.min(canvas.width, Math.ceil((slot.right - box.left + pad) * sx));
    const Y0 = Math.max(0, Math.floor((slot.top - box.top - pad) * sy));
    const Y1 = Math.min(canvas.height, Math.ceil((slot.bottom - box.top + pad) * sy));
    const W = X1 - X0;
    const data = canvas.getContext('2d')!.getImageData(X0, Y0, W, Y1 - Y0).data;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let y = 0; y < Y1 - Y0; y++) {
      for (let x = 0; x < W; x++) {
        // Inside a letter the scrim is cut away: only faint grid lines remain.
        if (data[(y * W + x) * 4 + 3]! < 40) {
          minX = Math.min(minX, x); maxX = Math.max(maxX, x);
          minY = Math.min(minY, y); maxY = Math.max(maxY, y);
        }
      }
    }
    return {
      ink: { left: (X0 + minX) / sx + box.left, right: (X0 + maxX + 1) / sx + box.left, top: (Y0 + minY) / sy + box.top, bottom: (Y0 + maxY + 1) / sy + box.top },
      slot: { left: slot.left, right: slot.right, top: slot.top, bottom: slot.bottom },
    };
  });
}

/** Round 5 of biz: the site carries no figure numbers or instrument readouts. */
const INSTRUMENTS = /Fig\.\s*\d|Exposure\s+\d|\bRA\s+\d|\bDec\s+[+−-]\d|of trail is one hour|full turn of the sky/i;

test.describe('hero', () => {
  test('draws the sky behind the wordmark, which stays text for everyone', async ({ page }) => {
    await openSky(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Starscape' })).toBeAttached();
    await expect(page.locator('.sky-hero .sky canvas')).toHaveCount(2);
    await expect(page.locator('.sky-wordmark-text')).toHaveCSS('color', 'rgba(0, 0, 0, 0)');
    await expect(page.getByText('The hero: a long exposure of the night sky')).toBeVisible();
    await expect(page.locator('.sky-hero').getByRole('link', { name: 'Start a project' })).toHaveAttribute('href', '#contact');
    await expect(page.locator('.sky-hero').getByRole('link', { name: 'See the sections' })).toHaveAttribute('href', '#band-1');
  });

  for (const [width, height, lines] of [[1440, 900, 'one line'], [390, 844, 'two lines']] as const) {
    test(`the letters fill the wordmark slot on ${lines} (${width}px)`, async ({ page, browserName }) => {
      await page.setViewportSize({ width, height });
      await openSky(page, '?shot&exposure=60');
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(300);
      const { ink, slot } = await wordmarkInk(page);
      // The outline and anti-aliasing take a pixel or two off each edge, and
      // WebKit's text metrics run about 0.8% wide, so ask for what matters:
      // centred, nearly the full width, and inside the slot vertically.
      // At device scale 1 WebKit's metrics put the letters up to 1.5px off
      // centre, 3px between the insets: biz's own page stayed just inside its
      // 3, this fixture lands on it, so WebKit gets half a pixel more.
      const insetLeft = ink.left - slot.left;
      const insetRight = slot.right - ink.right;
      expect(Math.abs(insetLeft - insetRight)).toBeLessThan(browserName === 'webkit' ? 3.5 : 3);
      expect((ink.right - ink.left) / (slot.right - slot.left)).toBeGreaterThan(0.97);
      expect(ink.top).toBeGreaterThan(slot.top - 2);
      expect(ink.bottom).toBeLessThan(slot.bottom + 2);
      // The letters fill the slot's height too, so the slot was sized right before they arrived.
      expect(ink.bottom - ink.top).toBeGreaterThan((slot.bottom - slot.top) * 0.93);
    });
  }

  test('the slot is sized before the sky runs, so nothing shifts', async ({ page, browserName }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { cls: number; atDCL: number[] };
      w.cls = 0;
      try {
        new PerformanceObserver((list) => {
          for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) w.cls += e.value;
        }).observe({ type: 'layout-shift', buffered: true });
      } catch { /* WebKit has no layout-shift entries */ }
      document.addEventListener('DOMContentLoaded', () => {
        const r = document.querySelector('.sky-wordmark')!.getBoundingClientRect();
        w.atDCL = [r.top, r.height];
      });
    });
    await openSky(page);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1500);
    const [top, height] = await page.evaluate(() => (window as unknown as { atDCL: number[] }).atDCL);
    const now = await page.locator('.sky-wordmark').boundingBox();
    expect(Math.abs(now!.y - top)).toBeLessThan(0.5);
    expect(Math.abs(now!.height - height)).toBeLessThan(0.5);
    if (browserName === 'chromium') expect(await page.evaluate(() => (window as unknown as { cls: number }).cls)).toBeLessThan(0.001);
  });

  test('scrolling collects light', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openSky(page);
    await expect.poll(() => exposure(page, HERO)).toBeGreaterThanOrEqual(48);
    await page.mouse.wheel(0, 450);
    await expect.poll(() => exposure(page, HERO), { timeout: 15_000 }).toBeGreaterThanOrEqual(300);
  });

  test('carries no instrument readouts, and nothing in it follows the pointer', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openSky(page);
    const hero = page.locator('.sky-hero');
    await expect.poll(() => exposure(page, HERO)).toBeGreaterThanOrEqual(48);
    const before = await hero.innerText();
    expect(before).not.toMatch(INSTRUMENTS);
    await page.mouse.move(300, 420);
    await page.mouse.move(310, 430);
    expect(await hero.innerText()).toBe(before);
  });

  test('the sky turns only while it is on screen', async ({ page }) => {
    await openSky(page);
    await expect.poll(() => trailsState(page, '.sky-hero')).toBe('running');
    await page.locator('#contact').scrollIntoViewIfNeeded();
    await expect.poll(() => trailsState(page, '.sky-hero')).toBe('paused');
  });

  test('by day the scrim is the parchment chart', async ({ page }) => {
    await openSky(page, '?shot&theme=light');
    await expect(page.locator('.sky-hero canvas.sky-front')).toHaveCount(1);
    const corner = await page.locator('.sky-hero canvas.sky-front').evaluate((c: HTMLCanvasElement) => [...c.getContext('2d')!.getImageData(4, c.height - 8, 1, 1).data]);
    expect(corner[3]).toBe(255);
    expect(corner[0]).toBeGreaterThan(225);
    expect(corner[2]).toBeGreaterThan(180);
  });
});

test.describe('capture mode and reduced motion', () => {
  test('?shot freezes one exposure, and the footer completes the full turn', async ({ page }) => {
    await openSky(page, '?shot&exposure=60');
    await expect.poll(() => exposure(page, HERO)).toBe(240);
    expect(await trailsState(page, '.sky-hero')).toBe('paused');
    await expect.poll(() => exposure(page, TURN)).toBe(1440);
  });

  test('reduced motion renders one still exposure that scrolling does not change', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openSky(page);
    await expect.poll(() => exposure(page, HERO)).toBe(96);
    expect(await trailsState(page, '.sky-hero')).toBe('paused');
    await page.mouse.wheel(0, 450);
    await page.waitForTimeout(500);
    expect(await exposure(page, HERO)).toBe(96);
    await page.locator('#contact').scrollIntoViewIfNeeded();
    await expect.poll(() => exposure(page, TURN)).toBe(1440);
    expect(await trailsState(page, '.sky-turn')).toBe('paused');
  });
});

test.describe('footer sky', () => {
  test('starts when the footer comes near, and completes the exposure as it arrives', async ({ page, browserName }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openSky(page);
    // Far below the fold there is no footer sky yet; a short page starts it at once.
    const far = await page.evaluate(() => document.querySelector('#contact')!.getBoundingClientRect().top > innerHeight * 1.6);
    expect(far, 'the fixture puts the footer far below the fold').toBe(true);
    await expect(page.locator('.sky-turn .sky canvas')).toHaveCount(0);
    await page.locator('#contact').scrollIntoViewIfNeeded();
    await expect(page.locator('.sky-turn .sky canvas')).toHaveCount(2);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    // WebKit draws in software on the test host, about 1 fps: the full turn takes it
    // some 10 s when the host is quiet and longer when it's busy.
    await expect.poll(() => exposure(page, TURN), {
      timeout: browserName === 'webkit' ? 40_000 : 15_000,
    }).toBe(1440);
  });

  test('on a narrow screen the first action fills the column, and a link after it keeps its own width', async ({ page }) => {
    // starscape.biz's rule, where the footer came from: the button stretches on a
    // phone and the e-mail link doesn't. A stretched text link turns the whole row
    // into its tap target and draws its focus ring across the column.
    await page.setViewportSize({ width: 600, height: 900 });
    await openSky(page);
    const widths = await page.locator('.sky-turn-actions').evaluate((row) => ({
      column: Math.round(row.getBoundingClientRect().width),
      actions: [...row.children].map((a) => Math.round(a.getBoundingClientRect().width)),
    }));
    expect(widths.actions).toHaveLength(2);
    expect(widths.actions[0], 'the first action fills the column').toBe(widths.column);
    expect(widths.actions[1], 'the link after it keeps its own width').toBeLessThan(widths.column * 0.8);
  });
});

test.describe('footer sky, pixel by pixel', () => {
  // The capture puts a style element in the page (to still animations and hide
  // the caret), which WebKit reports under the fixture's CSP. These tests read
  // pixels; every other test holds the CSP.
  test.use({ bypassCSP: true });

  // Every pixel, not most: the footer's faint label once passed on a 0.5% allowance
  // while its corners fell to 4.3:1 over bright trails.
  const runs = [
    ...WIDTHS.map((width) => ['?shot&theme=dark', width] as const),
    ...WIDTHS.map((width) => ['?shot&theme=light', width] as const),
  ];
  for (const [query, width] of runs) {
    const height = HEIGHT[width];
    test(`at ${width}px ${query.includes('dark') ? 'by night' : 'by day'} every line of the contact call holds AA contrast over the full turn, pixel by pixel`, async ({ page }) => {
      test.setTimeout(90_000);
      await page.setViewportSize({ width, height });
      await openSky(page, query);
      await page.locator('#contact').scrollIntoViewIfNeeded();
      // Measure over the completed full turn, not a sky still being drawn.
      await expect.poll(() => exposure(page, TURN)).toBe(1440);
      await page.evaluate(() => document.fonts.ready);
      const failing: string[] = [];
      for (const sel of ['.sky-turn-copy .eyebrow', '#contact-title', '.sky-turn-copy .lede', '.turn-start', '.turn-link']) {
        const r = await contrastOverPixels(page.locator(sel));
        if (r.worst < r.need) failing.push(`${sel}: ${(r.share * 100).toFixed(2)}% of pixels reach ${r.need}:1, worst ${r.worst}:1`);
      }
      expect(failing).toEqual([]);
    });
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the wordmark is solid text in a slot of the same size', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, 'sky');
    await expect(page.locator('.sky-hero canvas')).toHaveCount(0);
    const fallback = page.locator('.sky-wordmark-text');
    await expect(fallback).toBeVisible();
    await expect(fallback).not.toHaveCSS('color', 'rgba(0, 0, 0, 0)');
    const box = await page.locator('.sky-wordmark').boundingBox();
    // The same aspect ratio the sky uses with JavaScript on (sky-page.css).
    expect(box!.height).toBeCloseTo(box!.width / 10.111, 0);
  });

  test('each sky is a still night from CSS alone: a ground, the galactic band and point stars', async ({ page }) => {
    await open(page, 'sky', '?theme=light');
    for (const sky of ['.sky-hero > .sky', '.sky-turn > .sky']) {
      const look = await page.locator(sky).evaluate((el) => ({
        ground: getComputedStyle(el).backgroundImage,
        band: getComputedStyle(el, '::before').backgroundImage,
        stars: getComputedStyle(el, '::after').backgroundImage,
        starsShown: getComputedStyle(el, '::after').opacity,
      }));
      expect(look.ground, sky).toContain('linear-gradient');
      expect(look.band, sky).toContain('linear-gradient');
      expect(look.stars, sky).toContain('data:image/svg+xml');
      expect(look.starsShown, sky).toBe('1');
    }
  });
});

test.describe('performance (headless Chromium)', () => {
  // This host has no GPU, so the compositor turns the trail canvas in software at
  // about 30 fps, exactly as it does for the approved concept. What the code
  // controls is the main thread: these tests hold it idle. 60 fps with the sky
  // turning needs a trace on real hardware.
  test.skip(({ browserName }) => browserName !== 'chromium', 'frame timing is measured in Chromium');
  // The aeva host is shared with other sessions' test suites. With every core
  // busy, frame timings measure the queue rather than this page, so these
  // tests stand down and say why instead of failing.
  test.beforeEach(() => {
    const [load] = loadavg();
    test.skip(load > cpus().length, `the host is too busy to time frames (load ${load.toFixed(1)} on ${cpus().length} cores)`);
  });

  test('once settled, the sky leaves the main thread idle', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openSky(page);
    await page.waitForTimeout(2500);
    // Redrawing every trail each frame (the first concept) blocked continuously at
    // about 80 ms a frame. Allow for a busy test host, but not for that.
    const frames = await page.evaluate(
      () =>
        new Promise<{ duration: number; blocking: number }[]>((resolve) => {
          const found: { duration: number; blocking: number }[] = [];
          const obs = new PerformanceObserver((list) => {
            for (const e of list.getEntries() as unknown as { duration: number; blockingDuration: number }[]) {
              found.push({ duration: Math.round(e.duration), blocking: Math.round(e.blockingDuration) });
            }
          });
          obs.observe({ type: 'long-animation-frame' });
          setTimeout(() => {
            obs.disconnect();
            resolve(found);
          }, 3000);
        }),
    );
    const blocking = frames.reduce((a, f) => a + f.blocking, 0);
    console.log(`settled hero: ${frames.length} long frames, ${blocking} ms blocking in 3 s`);
    expect(blocking).toBeLessThan(50);
    // One long frame on a shared host is a hiccup: it came with 0 ms of blocking
    // (2026-10-22). Redrawing every trail would make them all long, and blocking
    // above catches that first.
    expect(frames.filter((f) => f.duration > 100).length).toBeLessThanOrEqual(1);
  });

  test('with the turning paused, frames hold 60 fps', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const [label, query] of [['paused', '?motion=reduce'], ['turning', '']] as const) {
      await openSky(page, query);
      await page.waitForTimeout(2500);
      const fps = await page.evaluate(
        () =>
          new Promise<number>((resolve) => {
            let n = 0;
            const t0 = performance.now();
            const frame = (t: number) => {
              n++;
              if (t - t0 < 2000) requestAnimationFrame(frame);
              else resolve(n / ((t - t0) / 1000));
            };
            requestAnimationFrame(frame);
          }),
      );
      console.log(`hero ${label}: ${fps.toFixed(1)} fps`);
      if (label === 'paused') expect(fps).toBeGreaterThan(55);
    }
  });
});

// ---------------------------------------------------------------------------
// What ss-ui adds: the loading contract, the shutter, the theme, teardown.
// ---------------------------------------------------------------------------

/** Counts what the sky's modules create, by the caller's stack: canvases, observers, listeners and frames. */
async function countSkyWork(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __work: string[] };
    w.__work = [];
    const fromSky = () => /\/src\/sky(-math|-speed)?\.js/.test(new Error().stack ?? '');
    const note = (what: string) => { if (fromSky()) w.__work.push(what); };
    const make = document.createElement.bind(document);
    document.createElement = ((tag: string, o?: ElementCreationOptions) => { note(`createElement ${tag}`); return make(tag, o); }) as typeof document.createElement;
    const listen = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (this: EventTarget, type: string, ...rest: [EventListenerOrEventListenerObject | null, (boolean | AddEventListenerOptions)?]) {
      note(`listen ${type}`);
      return listen.call(this, type, ...rest);
    };
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => { note('frame'); return raf(cb); };
    const later = window.setTimeout.bind(window);
    window.setTimeout = ((cb: TimerHandler, ms?: number, ...rest: unknown[]) => { note('sleep'); return later(cb, ms, ...rest); }) as typeof window.setTimeout;
    for (const name of ['IntersectionObserver', 'ResizeObserver', 'MutationObserver'] as const) {
      const Real = window[name] as unknown as new (...a: unknown[]) => object;
      (window as unknown as Record<string, unknown>)[name] = class extends Real {
        constructor(...a: unknown[]) { note(name); super(...a); }
      };
    }
  });
}
const skyWork = (page: Page) => page.evaluate(() => (window as unknown as { __work: string[] }).__work);

test.describe('loading: the text first, the sky after', () => {
  test('importing the sky does nothing: no canvas, observer, listener or frame until a function is called', async ({ page }) => {
    await countSkyWork(page);
    await openSky(page, '?noinit');
    await page.waitForTimeout(500);
    expect(await skyWork(page)).toEqual([]);
    await expect(page.locator('canvas')).toHaveCount(0);
    await expect(page.locator('.sky[data-drawn]')).toHaveCount(0);
    // The same instruments see the work once a function is called, so the silence above means something.
    await page.evaluate(() => (window as unknown as { __sky: { initSkies(): () => void } }).__sky.initSkies());
    await expect(page.locator('.sky-hero canvas')).toHaveCount(2);
    const work = await skyWork(page);
    expect(work).toContain('createElement canvas');
    expect(work).toContain('IntersectionObserver');
  });

  test('loaded late by dynamic import, it starts from where the page is, and the still sky shows until then', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, 'sky', '?lazy=1500');
    await page.evaluate(() => document.fonts.ready);
    // The text is there and the sky is CSS's still night; no canvas yet.
    await expect(page.getByRole('heading', { level: 1, name: 'Starscape' })).toBeVisible();
    await expect(page.locator('.sky-wordmark-text')).not.toHaveCSS('color', 'rgba(0, 0, 0, 0)');
    await expect(page.locator('canvas')).toHaveCount(0);
    expect(await page.locator('.sky-hero > .sky').evaluate((el) => getComputedStyle(el, '::after').opacity)).toBe('1');
    // Someone scrolls halfway through the hero before the sky arrives.
    await page.mouse.wheel(0, 430);
    await expect(page.locator('html[data-ready]')).toBeAttached({ timeout: 10_000 });
    await expect(page.locator('.sky-hero canvas')).toHaveCount(2);
    // It exposes for the scroll it finds (heroTarget at 430 of 900 px: about 74°), not from the top.
    await expect.poll(() => exposure(page, HERO), { timeout: 15_000 }).toBeGreaterThan(260);
    await expect(page.locator('.sky-wordmark-text')).toHaveCSS('color', 'rgba(0, 0, 0, 0)');
  });

  test('the letters wait for the fonts: nothing is cut, and the text stays, until the face has loaded', async ({ page }) => {
    let release!: () => void;
    const held = new Promise<void>((r) => (release = r));
    await page.route('**/fixtures/fonts/hubot-sans.woff2', async (route) => {
      await held;
      await route.continue();
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    // The held face holds the load event too, so wait for the document only.
    await page.goto('/test/browser/fixtures/sky.html', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html[data-ready]')).toBeAttached();
    await expect(page.locator('.sky-hero canvas')).toHaveCount(2);
    await page.waitForTimeout(800);
    // The sky runs, but no letter is cut and the scrim hasn't faded in: the
    // front canvas holds only the grid and the reticle, and the name is text.
    await expect(page.locator('.sky-wordmark[data-cut]')).toHaveCount(0);
    await expect(page.locator('.sky-wordmark-text')).not.toHaveCSS('color', 'rgba(0, 0, 0, 0)');
    const veiled = await page.locator('.sky-hero canvas.sky-front').evaluate((c: HTMLCanvasElement) => c.getContext('2d')!.getImageData(4, c.height - 8, 1, 1).data[3]);
    expect(veiled, 'no scrim before the fonts').toBe(0);
    release();
    await expect(page.locator('.sky-wordmark[data-cut]')).toHaveCount(1, { timeout: 10_000 });
    await expect(page.locator('.sky-wordmark-text')).toHaveCSS('color', 'rgba(0, 0, 0, 0)');
    await expect.poll(() => page.locator('.sky-hero canvas.sky-front').evaluate((c: HTMLCanvasElement) => c.getContext('2d')!.getImageData(4, c.height - 8, 1, 1).data[3])).toBeGreaterThan(150);
  });

  test('between slivers a developing sky sleeps, waking a few times a second rather than every frame', async ({ page, browserName }) => {
    await countSkyWork(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openSky(page);
    // Past the opening shutter, the exposure develops at 0.75° a second: a pixel at the rim every ~80 ms.
    await expect.poll(() => exposure(page, HERO)).toBeGreaterThanOrEqual(48);
    // This host turns the trails in software at about 12 frames a second, which
    // would hide a loop that wakes every frame: hold the turning still, so frames
    // come as fast as the page can make them, as they do on a GPU.
    await page.locator('.sky-hero canvas.sky-trails').evaluate((c) => c.getAnimations()[0]!.pause());
    await page.waitForTimeout(500);
    const count = async (what: string) => (await skyWork(page)).filter((w) => w === what).length;
    const [frames0, sleeps0] = [await count('frame'), await count('sleep')];
    const m0 = await exposure(page, HERO);
    await page.waitForTimeout(2000);
    const frames = (await count('frame')) - frames0;
    const sleeps = (await count('sleep')) - sleeps0;
    // Still developing (a frame here and there), but far from 120 frames in two
    // seconds, because it sleeps between slivers.
    expect(await exposure(page, HERO)).toBeGreaterThan(m0);
    expect(frames, `${browserName}: ${frames} frames in 2 s`).toBeGreaterThan(2);
    expect(frames, `${browserName}: ${frames} frames in 2 s`).toBeLessThan(45);
    // It sleeps only when the page makes frames faster than slivers are due
    // (every ~83 ms here). WebKit draws these canvases in software on this host
    // at a few frames a second, so each frame has a sliver to draw, and there's
    // nothing to sleep through.
    const fps = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let n = 0;
          const t0 = performance.now();
          const frame = (t: number) => (++n, t - t0 < 1000 ? requestAnimationFrame(frame) : resolve(n / ((t - t0) / 1000)));
          requestAnimationFrame(frame);
        }),
    );
    if (fps >= 24) expect(sleeps, `${browserName}: ${sleeps} sleeps in 2 s at ${fps.toFixed(0)} fps`).toBeGreaterThanOrEqual(4);
    else test.info().annotations.push({ type: 'note', description: `${fps.toFixed(1)} fps: slower than the slivers, so no sleeps to count` });
  });
});

test.describe('the shutter (start: 0)', () => {
  test('opens on point stars, and the trails grow from them', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    // ?drift=0 holds the exposure where the shutter left it.
    await openSky(page, '?start=0&drift=0');
    await expect(page.locator('.sky-hero .sky[data-drawn]')).toHaveCount(1);
    await page.waitForTimeout(500);
    // Nothing has been exposed, yet the sky has its stars: points.
    expect(await page.locator(HERO).getAttribute('data-exposure')).toBeNull();
    const points = await litPixels(page, '.sky-hero canvas.sky-trails');
    expect(points).toBeGreaterThan(200);
    // A scroll exposes them into trails, which light many more pixels.
    await page.mouse.wheel(0, 450);
    await expect.poll(() => exposure(page, HERO), { timeout: 15_000 }).toBeGreaterThan(200);
    expect(await litPixels(page, '.sky-hero canvas.sky-trails')).toBeGreaterThan(points * 4);
  });

  test('a sky that opens at 12° has no point stars to begin with', async ({ page }) => {
    // The control for the test above: biz's opening draws its arcs from nothing.
    await page.setViewportSize({ width: 1440, height: 900 });
    await openSky(page, '?drift=0&noinit');
    const lit = await page.evaluate(async () => {
      const { Sky } = (window as unknown as { __sky: typeof import('../../packages/css/src/sky.js') }).__sky;
      const sky = new Sky(document.querySelector<HTMLElement>('.sky-hero .sky')!, { drift: 0, start: 12, scrim: false, grid: false, reticle: false });
      const c = document.querySelector<HTMLCanvasElement>('.sky-hero canvas.sky-trails')!;
      const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i]! > 8) n++;
      sky.destroy();
      return n;
    });
    expect(lit).toBe(0);
  });
});

test.describe('theme', () => {
  test('follows the theme live: parchment by day, the night scrim by night, without reloading', async ({ page }) => {
    await openSky(page, '?shot&theme=dark');
    const corner = () => page.locator('.sky-hero canvas.sky-front').evaluate((c: HTMLCanvasElement) => [...c.getContext('2d')!.getImageData(4, c.height - 8, 1, 1).data]);
    await expect.poll(async () => (await corner())[0]).toBeLessThan(40);
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await expect.poll(async () => (await corner())[0]).toBeGreaterThan(225);
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await expect.poll(async () => (await corner())[0]).toBeLessThan(40);
  });

  for (const [label, query] of [['', '?shot'], [', in an app that never calls initPrefs', '?shot&noprefs']] as const) {
    test(`follows the OS when no theme is chosen${label}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: 'dark' });
      await openSky(page, query);
      const corner = () => page.locator('.sky-hero canvas.sky-front').evaluate((c: HTMLCanvasElement) => c.getContext('2d')!.getImageData(4, c.height - 8, 1, 1).data[0]!);
      await expect.poll(corner).toBeLessThan(40);
      await page.emulateMedia({ colorScheme: 'light' });
      await expect.poll(corner).toBeGreaterThan(225);
    });
  }

  test('the full turn stays night by day: night ink on its grid, no parchment', async ({ page }) => {
    await openSky(page, '?shot&theme=light');
    await expect.poll(() => exposure(page, TURN)).toBe(1440);
    // The reticle's ring, 64 px from the star, is drawn in the night's starlight ink, not the day's.
    const ring = await page.evaluate(() => {
      const turn = document.querySelector('.sky-turn')!;
      const c = turn.querySelector<HTMLCanvasElement>('canvas.sky-front')!;
      const star = turn.querySelector('[data-sky-pole]')!.getBoundingClientRect();
      const box = c.getBoundingClientRect();
      const k = c.width / box.width;
      const [cx, cy] = [(star.left + star.width / 2 - box.left) * k, (star.top + star.height / 2 - box.top) * k];
      const ctx = c.getContext('2d')!;
      let best = [0, 0, 0, 0];
      for (let a = 0; a < 360; a += 3) {
        const x = Math.round(cx + Math.cos((a * Math.PI) / 180) * 64 * k);
        const y = Math.round(cy + Math.sin((a * Math.PI) / 180) * 64 * k);
        const p = [...ctx.getImageData(x, y, 1, 1).data];
        if (p[3]! > best[3]!) best = p;
      }
      return best;
    });
    expect(ring[3]).toBeGreaterThan(0);
    // Starlight (168, 192, 255) is blue; the day's ink (29, 37, 40) is not.
    expect(ring[2]).toBeGreaterThan(200);
  });
});

test.describe('teardown', () => {
  test('the undo takes away every canvas, mark and listener, and draws no more', async ({ page }) => {
    await countSkyWork(page);
    await openSky(page);
    await page.locator('#contact').scrollIntoViewIfNeeded();
    await expect(page.locator('canvas')).toHaveCount(4);
    await expect.poll(() => exposure(page, TURN)).toBeGreaterThan(0);
    await page.evaluate(() => (window as unknown as { __undo: () => void }).__undo());
    await expect(page.locator('canvas')).toHaveCount(0);
    await expect(page.locator('[data-drawn], [data-cut], [data-exposure]')).toHaveCount(0);
    // Nothing wakes again: no frame from the sky after the undo, whatever happens to the page.
    const before = (await skyWork(page)).length;
    await page.mouse.wheel(0, -2000);
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await page.setViewportSize({ width: 900, height: 700 });
    await page.waitForTimeout(600);
    expect((await skyWork(page)).slice(before)).toEqual([]);
    // And it can start again, as React's StrictMode does.
    await page.evaluate(() => { (window as unknown as { __sky: { initSkies(): void } }).__sky.initSkies(); });
    await expect(page.locator('.sky-hero canvas')).toHaveCount(2);
  });

  test('a second call enhances nothing twice', async ({ page }) => {
    await openSky(page);
    await expect(page.locator('.sky-hero canvas')).toHaveCount(2);
    await page.evaluate(() => { (window as unknown as { __sky: { initSkies(): void } }).__sky.initSkies(); });
    await page.waitForTimeout(300);
    await expect(page.locator('.sky-hero canvas')).toHaveCount(2);
  });
});

test.describe('with nothing but its own CSS (an app without base/motion.css)', () => {
  const openAlone = async (page: Page, query = '') => {
    await open(page, 'sky-alone', query);
    await expect(page.locator('html[data-ready]')).toBeAttached();
  };
  const still = (page: Page) =>
    page.evaluate(() => ({
      pole: getComputedStyle(document.querySelector('.sky-pole')!).animationName,
      star: getComputedStyle(document.querySelector('.sky-turn-star img')!).animationName,
      fade: getComputedStyle(document.querySelector('.sky-hero > .sky')!, '::after').transitionDuration,
    }));

  test('the star breathes and the still stars fade, in motion', async ({ page }) => {
    // The control: what the tests below turn off is on to begin with.
    await openAlone(page);
    expect(await still(page)).toEqual({ pole: 'sky-breathe', star: 'sky-breathe', fade: '0.8s' });
  });

  test('capture mode stills them', async ({ page }) => {
    await openAlone(page, '?shot');
    expect(await still(page)).toEqual({ pole: 'none', star: 'none', fade: '0s' });
    await expect.poll(() => exposure(page, HERO)).toBe(72);
    expect(await trailsState(page, '.sky-hero')).toBe('paused');
  });

  test('reduced motion stills them: the OS\'s, or data-motion="reduce"; data-motion="full" wins over the OS', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openAlone(page);
    expect(await still(page)).toEqual({ pole: 'none', star: 'none', fade: '0s' });
    await openAlone(page, '?motion=full');
    expect(await still(page)).toEqual({ pole: 'sky-breathe', star: 'sky-breathe', fade: '0.8s' });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await openAlone(page, '?motion=reduce');
    expect(await still(page)).toEqual({ pole: 'none', star: 'none', fade: '0s' });
  });

  // The slot's proportions are a heavy system sans's; ?ratio=12 makes the slot far wider than
  // the letters, so they must shrink to its height (the engine's own fit, not the slot's luck).
  for (const [width, height, ratio] of [[1440, 900, ''], [390, 844, ''], [1440, 900, '12']] as const) {
    test(`a font the slot wasn't measured for still fits inside it, centred, filling its width or its height (${width}px${ratio ? `, a slot of ${ratio}:1` : ''})`, async ({ page, browserName }) => {
      await page.setViewportSize({ width, height });
      await openAlone(page, `?shot${ratio ? `&ratio=${ratio}` : ''}`);
      await expect(page.locator('.sky-wordmark[data-cut]')).toHaveCount(1);
      const { ink, slot } = await wordmarkInk(page);
      const w = slot.right - slot.left;
      const h = slot.bottom - slot.top;
      expect(ink.left).toBeGreaterThan(slot.left - 2);
      expect(ink.right).toBeLessThan(slot.right + 2);
      expect(ink.top).toBeGreaterThan(slot.top - 2);
      expect(ink.bottom).toBeLessThan(slot.bottom + 2);
      // WebKit's text metrics: up to 1.5px off centre (see 'the letters fill the wordmark slot').
      const off = browserName === 'webkit' ? 3.5 : 3;
      expect(Math.abs((ink.left - slot.left) - (slot.right - ink.right))).toBeLessThan(off);
      expect(Math.abs((ink.top - slot.top) - (slot.bottom - ink.bottom))).toBeLessThan(off);
      const fill = Math.max((ink.right - ink.left) / w, (ink.bottom - ink.top) / h);
      expect(fill).toBeGreaterThan(0.93);
    });
  }
});
