// The gallery and its lightbox (packages/css/src/gallery.js and
// components/gallery.css), ported from starscape.biz's tests/e2e/gallery.spec.ts
// to the fixture page gallery.html: the whole library (so the element-first
// <button> and <kbd> styles meet the lightbox), a gallery of six screenshots
// whose index 2 is a tall capture, 3 a phone and 4 a very wide screen, then a
// gallery of one. The images and their sizes come from fixtures/gallery/make.py.
//
// Left behind, because they test the Astro site rather than the gallery:
//   - the robots meta, the page-JS total (25 KB) and "the script and styles ship
//     only on pages with a gallery": Astro's per-page bundling. Here the app
//     imports what it uses; gallery-weight.test.mjs holds the kit's own budget.
//   - "a production build has no lab pages": an Astro build of the site.
// Changed: the tall-page test pressed End in fill mode to step away; filled, End
// now scrolls (ss-ui 3.4), so it steps with the arrows and keeps both checks.
// starscape.biz runs both projects at one device pixel a CSS pixel; this spec
// does too (Desktop Safari is 2x), and one test checks the choice at 2x.
import type { Page } from '@playwright/test';
import { expect, expectNoAxeViolations, open, test } from './helpers';

test.use({ deviceScaleFactor: 1 });

const TALL = 2; // 1440 × 6000, a full-page capture
const PHONE = 3; // 390 × 844
const WIDE = 4; // 3200 × 900, cut at 2400

const gallery = (page: Page) => page.getByRole('list', { name: 'Screenshots' });
const thumbs = (page: Page) => gallery(page).getByRole('link');
const dialog = (page: Page) => page.locator('dialog.gallery-dialog[open]');
const lightboxImg = (page: Page) => dialog(page).locator('.gallery-img');
const stage = (page: Page) => dialog(page).locator('.gallery-stage');
const status = (page: Page) => dialog(page).locator('.gallery-status');

/**
 * What starscape.biz's watchPage adds to the harness's own checks (console
 * errors, page errors, CSP): no request leaves the origin, and no asset fails.
 */
function watch(page: Page) {
  const problems: string[] = [];
  const origin = new URL(test.info().project.use.baseURL!).origin;
  page.on('request', (req) => {
    const url = req.url();
    if (!url.startsWith(origin) && !url.startsWith('data:')) problems.push(`third-party request: ${url}`);
  });
  page.on('response', (res) => {
    if (res.status() >= 400 && res.request().resourceType() !== 'document') problems.push(`broken asset ${res.status()}: ${res.url()}`);
  });
  return () => expect(problems, problems.join('\n')).toEqual([]);
}

async function openLab(page: Page, query = '', name = 'gallery') {
  const check = watch(page);
  await open(page, name, query);
  await expect(page.locator('html[data-ready]')).toBeAttached();
  await page.evaluate(() => document.fonts.ready);
  return check;
}

/** Opens image i by clicking its thumbnail and waits for the full image to show. */
async function openAt(page: Page, i: number) {
  await thumbs(page).nth(i).click();
  await expect(dialog(page)).toBeVisible();
  await settled(page);
}

/**
 * Waits for the lightbox image to be the current item's and fully loaded, and
 * for the lightbox's fade and the image's entrance to finish: axe measures
 * contrast mid-fade otherwise (WebKit, by day, where the muted text has least room).
 * Its place alone doesn't say the file is current (a gallery may change between
 * viewings), so it also waits for the loading state to clear. Endless
 * animations never finish: the library's sweep ring on button::after
 * (button-arc.css) is one, paused while the button is at rest.
 */
async function settled(page: Page) {
  await expect
    .poll(() =>
      lightboxImg(page).evaluate(
        (img: HTMLImageElement) => img.complete && img.naturalWidth > 0 && img.dataset.index === img.closest('dialog')!.dataset.index && !img.classList.contains('is-loading'),
      ),
    )
    .toBe(true);
  await dialog(page).evaluate((d) =>
    Promise.all(d.getAnimations({ subtree: true }).filter((a) => Number.isFinite(a.effect?.getComputedTiming().endTime)).map((a) => a.finished)),
  );
}

/**
 * Following a thumbnail's link opens the browser's own image page, whose inline
 * styles break the fixture's CSP: the browser's doing, not the gallery's.
 * starscape.biz's spec checked its page before following the link for the same
 * reason. The console names the image as the source; the page's own record of
 * violations (helpers.ts) is the image page's by the end, so these tests check
 * the gallery's page themselves before they leave it (cspSoFar).
 */
const IMAGE_PAGE = /Content Security Policy.*\(http:\/\/127\.0\.0\.1:\d+\/test\/browser\/fixtures\/gallery\/[\w-]+\.webp\)$|^CSP style-src(-attr|-elem)?: inline$/;
const cspSoFar = (page: Page) => page.evaluate(() => (window as unknown as { __csp: string[] }).__csp);

/** The candidate URLs and widths of thumbnail i's full size. */
function candidates(page: Page, i: number) {
  return thumbs(page).nth(i).evaluate((a: HTMLAnchorElement) =>
    a.dataset.srcset!.split(',').map((s) => {
      const [url, w] = s.trim().split(/\s+/);
      return { url: new URL(url!, location.href).href, w: parseInt(w!, 10) };
    }),
  );
}

/**
 * The focused element's focus ring against the surface behind it (WCAG 1.4.11
 * asks 3:1): the outline colour, and the first opaque background up the tree.
 * Only meaningful while the element matches :focus-visible.
 */
function focusRingContrast(page: Page) {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement;
    const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
    const lum = ([r, g, b]: number[]) => {
      const f = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      return 0.2126 * f(r!) + 0.7152 * f(g!) + 0.0722 * f(b!);
    };
    let surface: Element | null = el;
    let bg = 'rgb(0, 0, 0)';
    while (surface) {
      const c = rgb(getComputedStyle(surface).backgroundColor);
      if (c.length === 3 || (c.length === 4 && c[3] === 1)) { bg = getComputedStyle(surface).backgroundColor; break; }
      surface = surface.parentElement;
    }
    const ring = getComputedStyle(el).outlineColor;
    const [a, b] = [lum(rgb(ring)), lum(rgb(bg))];
    return { visible: el.matches(':focus-visible'), ring, bg, ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) };
  });
}

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, 'page is wider than the viewport').toBeLessThanOrEqual(0);
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false, allowProblems: [IMAGE_PAGE] });

  test('each thumbnail is a link that opens the full image', async ({ page, request }) => {
    await open(page, 'gallery');
    const links = thumbs(page);
    await expect(links).toHaveCount(6);
    for (const href of await links.evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href))) {
      const res = await request.get(href);
      expect(res.status(), href).toBe(200);
      expect(res.headers()['content-type'], href).toBe('image/webp');
    }
    await links.first().click();
    await page.waitForURL(/\/gallery\/.+\.webp$/);
  });
});

test('the markup: a list of thumbnail links with alt text, sizes, and no style attributes', async ({ page, request }) => {
  const check = await openLab(page);
  const html = await (await request.get('/test/browser/fixtures/gallery.html')).text();
  expect(html).not.toMatch(/\sstyle=/);
  const meta = await thumbs(page).evaluateAll((as) =>
    as.map((a) => {
      const img = a.querySelector('img')!;
      return { alt: img.alt, w: img.getAttribute('width'), h: img.getAttribute('height'), dw: (a as HTMLElement).dataset.width, dh: (a as HTMLElement).dataset.height, set: (a as HTMLElement).dataset.srcset };
    }),
  );
  for (const m of meta) {
    expect(m.alt.length, JSON.stringify(m)).toBeGreaterThan(10);
    expect([m.w, m.h]).toEqual(['240', '180']);
    expect(Number(m.dw)).toBeGreaterThan(0);
    expect(Number(m.dh)).toBeGreaterThan(0);
    expect(m.set).toMatch(/ \d+w/);
  }
  // The full sizes: 960, 1600 and 2400 below the source's width, never wider.
  const widths = meta.map((m) => m.set!.split(',').map((s) => parseInt(s.trim().split(/\s+/)[1]!, 10)));
  expect(widths[TALL]).toEqual([960, 1440]);
  expect(widths[PHONE]).toEqual([390]);
  expect(widths[WIDE]).toEqual([960, 1600, 2400]);
  check();
});

test('thumbnails are cropped from the top, and each matches its width and height', async ({ page }) => {
  const check = await openLab(page);
  await gallery(page).scrollIntoViewIfNeeded();
  await expect.poll(() => thumbs(page).locator('img').evaluateAll((imgs) => imgs.every((i) => (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth > 0))).toBe(true);
  const sizes = await thumbs(page).locator('img').evaluateAll((imgs) => imgs.map((i) => { const img = i as HTMLImageElement; return [img.naturalWidth, img.naturalHeight, img.width, img.height]; }));
  // At one device pixel a CSS pixel the 1x file is chosen, so natural size equals the attributes.
  for (const [nw, nh] of sizes) expect([nw, nh]).toEqual([240, 180]);
  // The tall page's thumbnail shows its hero band (#16213e), not a band from its middle.
  const px = await thumbs(page).nth(TALL).locator('img').evaluate((img: HTMLImageElement) => {
    const c = document.createElement('canvas');
    [c.width, c.height] = [img.naturalWidth, img.naturalHeight];
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    return [...ctx.getImageData(c.width * 0.25, c.height * 0.5, 1, 1).data].slice(0, 3);
  });
  for (const [got, want] of px.map((v, k) => [v, [0x16, 0x21, 0x3e][k]!])) expect(Math.abs(got! - want)).toBeLessThan(10);
  check();
});

test('opens by click and by keyboard, names the image, and announces its position', async ({ page }) => {
  const check = await openLab(page);
  await openAt(page, 1);
  const link = thumbs(page).nth(1);
  const alt = await link.locator('img').getAttribute('alt');
  await expect(lightboxImg(page)).toHaveAttribute('alt', alt!);
  await expect(status(page)).toContainText('Image 2 of 6');
  await expect(dialog(page).locator('.gallery-caption')).toHaveText((await link.getAttribute('data-caption'))!);
  await expect(dialog(page)).toHaveAccessibleName('Screenshots');
  expect(await dialog(page).evaluate((d) => d.matches(':modal'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);

  await thumbs(page).first().focus();
  await page.keyboard.press('Enter');
  await expect(dialog(page)).toBeVisible();
  await expect(status(page)).toContainText('Image 1 of 6');
  expect(await page.evaluate(() => !!document.activeElement?.closest('dialog[open]'))).toBe(true);
  // A thumbnail without a caption leaves no empty caption line.
  await page.keyboard.press('End');
  await expect(status(page)).toContainText('Image 6 of 6');
  await expect(dialog(page).locator('.gallery-caption')).toBeHidden();
  check();
});

test('steps with the buttons, the arrow keys, Home and End, wrapping at the ends', async ({ page }) => {
  const check = await openLab(page);
  await openAt(page, 0);
  const next = dialog(page).getByRole('button', { name: 'Next image' });
  const prev = dialog(page).getByRole('button', { name: 'Previous image' });
  await next.click();
  await expect(status(page)).toContainText('Image 2 of 6');
  await prev.click();
  await prev.click();
  await expect(status(page)).toContainText('Image 6 of 6');
  await next.click();
  await expect(status(page)).toContainText('Image 1 of 6');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(status(page)).toContainText('Image 3 of 6');
  await page.keyboard.press('ArrowLeft');
  await expect(status(page)).toContainText('Image 2 of 6');
  await page.keyboard.press('End');
  await expect(status(page)).toContainText('Image 6 of 6');
  await page.keyboard.press('Home');
  await expect(status(page)).toContainText('Image 1 of 6');
  // The dots show the position, quietly, with no numbers.
  await expect(dialog(page).locator('.gallery-dots i')).toHaveCount(6);
  await expect(dialog(page).locator('.gallery-dots .is-current')).toHaveCount(1);
  expect(await dialog(page).locator('.gallery-dots i').evaluateAll((d) => d.findIndex((x) => x.classList.contains('is-current')))).toBe(0);
  expect(await dialog(page).locator('.gallery-dots').getAttribute('aria-hidden')).toBe('true');
  check();
});

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true });

  /** A horizontal drag across the stage: a real touch in Chromium, pointer events in WebKit. */
  async function drag(page: Page, browserName: string, dx: number, dy = 0) {
    const box = (await stage(page).boundingBox())!;
    const [x, y] = [box.x + box.width / 2 - dx / 2, box.y + box.height / 2];
    if (browserName === 'chromium') {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (let k = 1; k <= 6; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * k) / 6, y: y + (dy * k) / 6 }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await cdp.detach();
    } else {
      await stage(page).evaluate((el, { x, y, dx, dy }) => {
        const at = (type: string, k: number) => el.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, clientX: x + dx * k, clientY: y + dy * k }));
        at('pointerdown', 0);
        at('pointermove', 0.5);
        at('pointerup', 1);
      }, { x, y, dx, dy });
    }
  }

  test('a swipe left shows the next image, right the previous; a vertical drag does neither', async ({ page, browserName }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const check = await openLab(page);
    await openAt(page, 0);
    await drag(page, browserName, -160);
    await expect(status(page)).toContainText('Image 2 of 6');
    await drag(page, browserName, 160);
    await expect(status(page)).toContainText('Image 1 of 6');
    await drag(page, browserName, 160);
    await expect(status(page)).toContainText('Image 6 of 6');
    await drag(page, browserName, -40, 200);
    await page.waitForTimeout(200);
    await expect(status(page)).toContainText('Image 6 of 6');
    await expect(dialog(page)).toBeVisible();
    check();
  });
});

test('Escape and the close button return focus to the thumbnail that opened the lightbox', async ({ page }) => {
  const check = await openLab(page);
  await openAt(page, 1);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await expect(thumbs(page).nth(1)).toBeFocused();

  await thumbs(page).nth(3).focus();
  await page.keyboard.press('Enter');
  await expect(dialog(page)).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await dialog(page).getByRole('button', { name: 'Close' }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(thumbs(page).nth(3)).toBeFocused();
  check();
});

test('the page behind the lightbox is inert and does not scroll', async ({ page }) => {
  const check = await openLab(page);
  await openAt(page, 0);
  for (let k = 0; k < 14; k++) {
    await page.keyboard.press('Tab');
    const where = await page.evaluate(() => (document.activeElement === document.body ? 'body' : document.activeElement?.closest('dialog[open]') ? 'dialog' : document.activeElement?.outerHTML.slice(0, 80)));
    expect(['dialog', 'body'], `Tab ${k + 1}`).toContain(where);
  }
  // What lies under the header's links is the lightbox, not the page.
  const hit = await page.evaluate(() => {
    const a = document.querySelector('.site-header a')!.getBoundingClientRect();
    return !!document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2)?.closest('dialog[open]');
  });
  expect(hit).toBe(true);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden');
  check();
});

test('a tall page fits the screen, then fills the width to scroll, by key, button or click', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const check = await openLab(page);
  await openAt(page, TALL);
  const fill = dialog(page).getByRole('button', { name: 'Fill width' });
  await expect(fill).toBeVisible();
  const sizes = await candidates(page, TALL);
  const measure = () => stage(page).evaluate((s) => {
    const img = s.querySelector('img')!.getBoundingClientRect();
    const box = s.getBoundingClientRect();
    return { w: img.width, h: img.height, top: img.top - box.top, sw: s.clientWidth, sh: s.clientHeight, scroll: s.scrollHeight, src: s.querySelector('img')!.currentSrc };
  });
  const fit = await measure();
  expect(fit.h).toBeLessThanOrEqual(fit.sh);
  expect(fit.w).toBeLessThan(fit.sw / 3);
  expect(fit.src, 'fit to screen draws it small, so the smallest size will do').toBe(sizes[0]!.url);

  await page.keyboard.press('f');
  await expect(dialog(page).getByRole('button', { name: 'Fit to screen' })).toBeVisible();
  await settled(page);
  await expect.poll(async () => (await measure()).src, 'filling the width needs the larger size').toBe(sizes[1]!.url);
  const filled = await measure();
  expect(Math.abs(filled.w - Math.min(filled.sw, 1440))).toBeLessThanOrEqual(1);
  expect(filled.scroll).toBeGreaterThan(filled.sh * 3);
  await stage(page).evaluate((s) => s.scrollTo({ top: s.scrollHeight }));
  expect(await stage(page).evaluate((s) => s.scrollTop)).toBeGreaterThan(0);
  // The scrolling stage can take focus, so the keyboard can scroll it too.
  expect(await stage(page).getAttribute('tabindex')).toBe('0');

  await lightboxImg(page).click();
  await expect(fill).toBeVisible();
  const back = await measure();
  expect(back.h).toBeLessThanOrEqual(back.sh);
  expect(back.scroll).toBeLessThanOrEqual(back.sh + 1);

  await fill.click();
  await expect(dialog(page).getByRole('button', { name: 'Fit to screen' })).toBeVisible();
  // Filled, End scrolls rather than steps (its own test, below), so the arrows step here.
  // Image 4 can't fill: the focused toggle goes, and focus stays in the lightbox.
  await page.keyboard.press('ArrowRight');
  await expect(status(page)).toContainText('Image 4 of 6');
  await expect(dialog(page).locator('.gallery-fill')).toBeHidden();
  expect(await page.evaluate(() => !!document.activeElement?.closest('dialog[open]'))).toBe(true);
  // A wide image already fills the width: no toggle, and the key does nothing.
  await page.keyboard.press('ArrowRight');
  await expect(status(page)).toContainText('Image 5 of 6');
  await expect(dialog(page).locator('.gallery-fill')).toBeHidden();
  await page.keyboard.press('f');
  const wide = await measure();
  expect(wide.scroll).toBeLessThanOrEqual(wide.sh + 1);
  expect(wide.w).toBeLessThanOrEqual(wide.sw);
  check();
});

test('filled, Home and End scroll the image to its top and foot; fitted, they step to the first and last', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const check = await openLab(page);
  await openAt(page, TALL);
  const scrollTop = () => stage(page).evaluate((s) => s.scrollTop);
  const foot = () => stage(page).evaluate((s) => s.scrollHeight - s.clientHeight);
  await page.keyboard.press('f');
  await expect(dialog(page).getByRole('button', { name: 'Fit to screen' })).toBeVisible();
  await settled(page);
  const bottom = await foot();
  expect(bottom, 'a long way to scroll').toBeGreaterThan(2000);
  // Focus is on a button, so the lightbox scrolls the stage itself.
  expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('BUTTON');
  await page.keyboard.press('End');
  await expect.poll(scrollTop).toBe(bottom);
  await expect(status(page)).toContainText('Image 3 of 6');
  await page.keyboard.press('Home');
  await expect.poll(scrollTop).toBe(0);
  await expect(status(page)).toContainText('Image 3 of 6');
  // Focused, the stage scrolls by the browser's own keys, and still never steps.
  await stage(page).focus();
  await page.keyboard.press('End');
  await expect.poll(scrollTop).toBe(bottom);
  await expect(status(page)).toContainText('Image 3 of 6');
  await page.keyboard.press('Home');
  await expect.poll(scrollTop).toBe(0);
  await expect(status(page)).toContainText('Image 3 of 6');
  // Fitted again, they step.
  await page.keyboard.press('f');
  await expect(dialog(page).getByRole('button', { name: 'Fill width' })).toBeVisible();
  await page.keyboard.press('End');
  await expect(status(page)).toContainText('Image 6 of 6');
  await page.keyboard.press('Home');
  await expect(status(page)).toContainText('Image 1 of 6');
  check();
});

test('picks each full size from its srcset for the drawn size, and preloads the neighbours', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const requested: string[] = [];
  page.on('request', (r) => requested.push(r.url()));
  const check = await openLab(page);
  await openAt(page, 1);
  const wide = await candidates(page, WIDE);
  const [before, after] = [await candidates(page, 0), await candidates(page, TALL)];
  await expect.poll(() => requested.some((u) => before.some((c) => c.url === u)), 'image 1 preloaded').toBe(true);
  await expect.poll(() => requested.some((u) => after.some((c) => c.url === u)), 'image 3 preloaded').toBe(true);
  expect(requested.some((u) => wide.some((c) => c.url === u)), 'image 5 is not a neighbour').toBe(false);

  await page.keyboard.press('End');
  await page.keyboard.press('ArrowLeft');
  await settled(page);
  const drawn = await lightboxImg(page).evaluate((img: HTMLImageElement) => ({ w: img.getBoundingClientRect().width, src: img.currentSrc }));
  const want = wide.find((c) => c.w >= drawn.w) ?? wide[wide.length - 1]!;
  expect(drawn.src).toBe(want.url);
  check();
});

test.describe('at two device pixels a CSS pixel', () => {
  test.use({ deviceScaleFactor: 2 });

  test('the thumbnails take their 2x files, and the lightbox a full size twice as wide as it draws', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const check = await openLab(page);
    await gallery(page).scrollIntoViewIfNeeded();
    // A density candidate's natural size is its file's divided by the density, so ask which file it took.
    await expect.poll(() => thumbs(page).nth(0).locator('img').evaluate((img: HTMLImageElement) => img.complete && img.currentSrc.split('/').pop())).toBe('studio-thumb-480.webp');
    await openAt(page, WIDE);
    const wide = await candidates(page, WIDE);
    const drawn = await lightboxImg(page).evaluate((img: HTMLImageElement) => ({ w: img.getBoundingClientRect().width, src: img.currentSrc }));
    const want = wide.find((c) => c.w >= drawn.w * 2) ?? wide[wide.length - 1]!;
    expect(drawn.src).toBe(want.url);
    expect(want.w, 'the 2x choice is larger than the 1x one would be').toBeGreaterThan((wide.find((c) => c.w >= drawn.w) ?? want).w);
    check();
  });
});

test('every lightbox image matches its width and height, so nothing shifts as it loads', async ({ page }) => {
  const check = await openLab(page);
  await openAt(page, 0);
  for (let i = 0; i < 6; i++) {
    if (i) {
      await page.keyboard.press('ArrowRight');
      await settled(page);
    }
    const m = await lightboxImg(page).evaluate((img: HTMLImageElement) => ({ nw: img.naturalWidth, nh: img.naturalHeight, w: Number(img.getAttribute('width')), h: Number(img.getAttribute('height')), bw: img.getBoundingClientRect().width, bh: img.getBoundingClientRect().height }));
    const link = thumbs(page).nth(i);
    expect([m.w, m.h], `image ${i + 1}`).toEqual([Number(await link.getAttribute('data-width')), Number(await link.getAttribute('data-height'))]);
    expect(Math.abs(m.nw / m.nh - m.w / m.h) / (m.w / m.h), `image ${i + 1} natural ratio`).toBeLessThan(0.005);
    expect(Math.abs(m.bw / m.bh - m.w / m.h) / (m.w / m.h), `image ${i + 1} drawn ratio`).toBeLessThan(0.01);
  }
  check();
});

test.describe('motion', () => {
  /** Steps once and samples the image's transform for 700 ms of frames, and at least 8 (WebKit draws few under load). */
  const sample = (page: Page) =>
    page.evaluate(async () => {
      const d = document.querySelector('dialog.gallery-dialog[open]')!;
      const img = d.querySelector('.gallery-img')!;
      (d.querySelector('.gallery-next') as HTMLButtonElement).click();
      const out: { x: number; s: number }[] = [];
      const t0 = performance.now();
      while (performance.now() - t0 < 700 || out.length < 8) {
        await new Promise((r) => requestAnimationFrame(r));
        const t = getComputedStyle(img).transform;
        const m = t === 'none' ? new DOMMatrix() : new DOMMatrix(t);
        out.push({ x: m.m41, s: m.a });
      }
      return out;
    });

  test('slides and settles each new image with full motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const check = await openLab(page);
    await openAt(page, 0);
    const frames = await sample(page);
    expect(frames.some((f) => Math.abs(f.x) > 1 || Math.abs(f.s - 1) > 0.005), 'the test needs motion to see').toBe(true);
    check();
  });

  test('never slides or zooms with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const check = await openLab(page);
    await openAt(page, 0);
    const frames = await sample(page);
    expect(frames.length).toBeGreaterThan(5);
    expect(frames.filter((f) => f.x !== 0 || f.s !== 1)).toEqual([]);
    check();
  });

  test('never slides or zooms when the app asks for reduced motion, whatever the OS says', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const check = await openLab(page, '?motion=reduce');
    await openAt(page, 0);
    const frames = await sample(page);
    expect(frames.length).toBeGreaterThan(5);
    expect(frames.filter((f) => f.x !== 0 || f.s !== 1)).toEqual([]);
    check();
  });

  test('slides again when the app asks for full motion over the OS setting', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const check = await openLab(page, '?motion=full');
    await openAt(page, 0);
    const frames = await sample(page);
    expect(frames.some((f) => Math.abs(f.x) > 1 || Math.abs(f.s - 1) > 0.005), 'the test needs motion to see').toBe(true);
    check();
  });
});

test.describe('capture mode', () => {
  type Frame = { animations: number; dialog: number; x: number; s: number; opacity: number };

  /**
   * Opens the lightbox on the first thumbnail, steps once at 700 ms, and records
   * every frame for 1.4 s from the click, and at least 16: the animations running
   * in the lightbox, the dialog's opacity, and the image's transform and opacity.
   */
  const film = (page: Page) =>
    page.evaluate(async () => {
      const frames: Frame[] = [];
      document.querySelector<HTMLElement>('[data-gallery] a')!.click();
      const d = document.querySelector('dialog.gallery-dialog[open]') as HTMLDialogElement;
      const img = d.querySelector('.gallery-img')!;
      const t0 = performance.now();
      let stepped = false;
      while (performance.now() - t0 < 1400 || frames.length < 16) {
        const t = getComputedStyle(img).transform;
        const m = t === 'none' ? new DOMMatrix() : new DOMMatrix(t);
        frames.push({ animations: d.getAnimations({ subtree: true }).length, dialog: Number(getComputedStyle(d).opacity), x: m.m41, s: m.a, opacity: Number(getComputedStyle(img).opacity) });
        if (!stepped && performance.now() - t0 > 700) {
          d.querySelector<HTMLButtonElement>('.gallery-next')!.click();
          stepped = true;
        }
        await new Promise((r) => requestAnimationFrame(r));
      }
      return frames;
    });

  /** Hovers the first thumbnail: the animations it starts, and its image's scale then and once a zoom would be done. */
  async function hover(page: Page) {
    const img = thumbs(page).first().locator('img');
    await thumbs(page).first().hover();
    const animations = await img.evaluate((i) => i.getAnimations().length);
    await page.waitForTimeout(700);
    const scale = await img.evaluate((i) => {
      const t = getComputedStyle(i).transform;
      return t === 'none' ? 1 : new DOMMatrix(t).a;
    });
    await page.mouse.move(0, 0);
    return { animations, scale };
  }

  for (const [name, what] of [['gallery-alone', 'components/gallery.css alone'], ['gallery', 'the whole library']] as const) {
    test(`?shot: no fade, slide or zoom as the lightbox opens and steps, nor on a hovered thumbnail, with ${what}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      const check = await openLab(page, '?shot', name);
      expect(await page.evaluate(() => document.documentElement.hasAttribute('data-shot'))).toBe(true);
      expect(await hover(page)).toEqual({ animations: 0, scale: 1 });
      const frames = await film(page);
      expect(frames.length).toBeGreaterThan(10);
      expect(frames.filter((f) => f.animations || f.dialog !== 1 || f.x || f.s !== 1 || (f.opacity !== 0 && f.opacity !== 1))).toEqual([]);
      // It did show the images: hidden only while a file decodes.
      expect(frames.at(-1)!.opacity).toBe(1);
      await expect(status(page)).toContainText('Image 2 of');
      check();
    });
  }

  test('without ?shot the same page moves, so the test above has motion to miss (components/gallery.css alone)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const check = await openLab(page, '', 'gallery-alone');
    const zoom = await hover(page);
    expect(zoom.animations, 'the hover zoom eases').toBeGreaterThan(0);
    expect(zoom.scale).toBeCloseTo(1.03, 3);
    const frames = await film(page);
    expect(frames.some((f) => f.animations > 0), 'animations run').toBe(true);
    expect(frames.some((f) => f.dialog > 0 && f.dialog < 1), 'the lightbox fades in').toBe(true);
    expect(frames.some((f) => Math.abs(f.x) > 1 || Math.abs(f.s - 1) > 0.005), 'the image slides or settles').toBe(true);
    check();
  });

  test('reduced motion keeps the thumbnails still on hover too', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const check = await openLab(page, '', 'gallery-alone');
    expect((await hover(page)).scale).toBe(1);
    check();
  });
});

test('a still star field lies behind the lightbox by night, from the theme or the OS, and none by day', async ({ page }) => {
  const check = watch(page);
  const stars = async (query: string, colorScheme: 'light' | 'dark') => {
    await page.emulateMedia({ colorScheme });
    await open(page, 'gallery', query);
    await expect(page.locator('html[data-ready]')).toBeAttached();
    await openAt(page, 0);
    const bg = await dialog(page).evaluate((d) => getComputedStyle(d).backgroundImage);
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toHaveCount(0);
    return bg.startsWith('url("data:image/svg+xml');
  };
  expect(await stars('?theme=dark', 'light'), 'dark theme, light OS').toBe(true);
  expect(await stars('', 'dark'), 'no theme, dark OS').toBe(true);
  expect(await stars('?theme=light', 'dark'), 'light theme, dark OS').toBe(false);
  expect(await stars('', 'light'), 'no theme, light OS').toBe(false);
  check();
});

test.describe('accessibility', () => {
  // axe writes inline styles while it measures colour contrast, which the
  // fixture's CSP blocks (a11y.spec.ts does the same); every other test here
  // holds the gallery to the CSP.
  test.use({ bypassCSP: true });

  for (const theme of ['dark', 'light'] as const) {
    const by = theme === 'dark' ? 'night' : 'day';

    test(`passes axe with the lightbox closed, by ${by}`, async ({ page }) => {
      const check = await openLab(page, `?theme=${theme}`);
      await expectNoAxeViolations(page);
      check();
    });

    test(`passes axe with the lightbox open, in both modes, by ${by}`, async ({ page }) => {
      const check = await openLab(page, `?theme=${theme}`);
      await thumbs(page).nth(TALL).focus();
      await page.keyboard.press('Enter');
      await expect(dialog(page)).toBeVisible();
      await settled(page);
      const ring = await focusRingContrast(page);
      expect(ring.visible).toBe(true);
      expect(ring.ratio, `focus ring ${ring.ring} on ${ring.bg}`).toBeGreaterThanOrEqual(3);
      await expectNoAxeViolations(page);
      await page.keyboard.press('f');
      await expect(dialog(page).getByRole('button', { name: 'Fit to screen' })).toBeVisible();
      await settled(page);
      await expectNoAxeViolations(page);
      check();
    });
  }
});

for (const [width, height] of [[320, 640], [390, 844], [1440, 900], [2560, 1440]] as const) {
  test(`lays out the thumbnails and the lightbox at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const check = await openLab(page);
    await expectNoHorizontalScroll(page);
    const boxes = await thumbs(page).evaluateAll((as) => as.map((a) => a.getBoundingClientRect().toJSON() as DOMRect));
    const perRow = boxes.filter((b) => Math.abs(b.top - boxes[0]!.top) < 1).length;
    expect(perRow, 'thumbnails a row').toBeGreaterThanOrEqual(width < 400 ? 2 : 5);
    for (const b of boxes) expect(b.width, 'a thumbnail stays small').toBeLessThanOrEqual(220);

    for (const i of [0, TALL, PHONE, WIDE]) {
      await openAt(page, i);
      const parts = await dialog(page).evaluate((d) => {
        const r = (el: Element) => el.getBoundingClientRect().toJSON() as DOMRect;
        const buttons = [...d.querySelectorAll('button')].filter((b) => getComputedStyle(b).display !== 'none' && !b.hidden).map((b) => ({ name: b.textContent!.trim() || b.getAttribute('aria-label'), ...r(b) }));
        return { img: r(d.querySelector('.gallery-img')!), buttons, w: innerWidth, h: innerHeight, nw: (d.querySelector('.gallery-img') as HTMLImageElement).width };
      });
      for (const b of parts.buttons) {
        expect(Math.min(b.width, b.height), `${b.name} is a 44 px target`).toBeGreaterThanOrEqual(44);
        expect(b.left >= 0 && b.top >= 0 && b.right <= parts.w && b.bottom <= parts.h, `${b.name} on screen`).toBe(true);
        const overlap = b.left < parts.img.right && parts.img.left < b.right && b.top < parts.img.bottom && parts.img.top < b.bottom;
        expect(overlap, `${b.name} clear of the image`).toBe(false);
      }
      expect(parts.img.left >= 0 && parts.img.top >= 0 && parts.img.right <= parts.w && parts.img.bottom <= parts.h, `image ${i + 1} on screen`).toBe(true);
      expect(parts.img.width, 'never enlarged').toBeLessThanOrEqual(parts.nw + 0.5);
      await page.keyboard.press('Escape');
      await expect(dialog(page)).toHaveCount(0);
    }
    check();
  });
}

/** Holds every request for these URLs until the returned release() lets them through. */
async function holdRequests(page: Page, urls: Set<string>) {
  const held: (() => Promise<void>)[] = [];
  await page.route((url) => urls.has(url.href), (route) => void held.push(() => route.continue()));
  return async () => {
    await expect.poll(() => held.length).toBeGreaterThan(0);
    await Promise.all(held.splice(0).map((go) => go()));
  };
}

/** Which item's file the lightbox image holds, which item the lightbox is on, and whether the image shows. */
const lightboxState = (page: Page) =>
  lightboxImg(page).evaluate((img: HTMLImageElement) => ({ file: img.dataset.index, item: img.closest('dialog')!.dataset.index, opacity: getComputedStyle(img).opacity }));

/** Whether the lightbox image is drawn in its own proportions. */
const unstretchedImg = (page: Page) =>
  lightboxImg(page).evaluate((img: HTMLImageElement) => {
    const r = img.getBoundingClientRect();
    return Math.abs(r.width / r.height - img.naturalWidth / img.naturalHeight) < 0.02;
  });

test('hides the previous image until the next has decoded, so nothing is drawn stretched (review, round 9)', async ({ page }) => {
  await openLab(page);
  // Hold every full size of PHONE (TALL's neighbour, so its preload is held too) and of the first image.
  const hold = new Set<string>();
  for (const i of [PHONE, 0]) {
    for (const c of await candidates(page, i)) hold.add(c.url);
    hold.add(await thumbs(page).nth(i).evaluate((a: HTMLAnchorElement) => a.href));
  }
  const release = await holdRequests(page, hold);
  const shown = () => lightboxState(page);
  const unstretched = () => unstretchedImg(page);

  await openAt(page, TALL);
  await page.keyboard.press('ArrowRight');
  await expect.poll(shown).toEqual({ file: String(TALL), item: String(PHONE), opacity: '0' });
  await page.waitForTimeout(300); // still held: the tall capture never shows at the phone's size
  expect(await shown()).toEqual({ file: String(TALL), item: String(PHONE), opacity: '0' });
  await release();
  await settled(page);
  expect(await shown()).toEqual({ file: String(PHONE), item: String(PHONE), opacity: '1' });
  expect(await unstretched()).toBe(true);

  // Reopened on another thumbnail, the last image of the previous viewing stays hidden too.
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await thumbs(page).nth(0).click();
  await expect.poll(shown).toEqual({ file: String(PHONE), item: '0', opacity: '0' });
  await release();
  await settled(page);
  expect(await shown()).toEqual({ file: '0', item: '0', opacity: '1' });
  expect(await unstretched()).toBe(true);
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

test('knows an image by its file, not its place, when a gallery changes between viewings (second review, round 9)', async ({ page }) => {
  await openLab(page);
  // Hold the second image from the start, so its preload is held too.
  const hold = new Set([await thumbs(page).nth(1).evaluate((a: HTMLAnchorElement) => a.href), ...(await candidates(page, 1)).map((c) => c.url)]);
  const release = await holdRequests(page, hold);
  await openAt(page, 0);
  const firstAlt = await lightboxImg(page).getAttribute('alt');
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  // The first two thumbnails trade places, as a React gallery may re-render them.
  await gallery(page).evaluate((list) => list.prepend(list.children[1]!));
  const secondAlt = await thumbs(page).nth(0).locator('img').getAttribute('alt');
  const secondHref = await thumbs(page).nth(0).evaluate((a: HTMLAnchorElement) => a.href);
  expect(secondAlt).not.toBe(firstAlt);
  await thumbs(page).nth(0).click();
  // Same place, another image: the first file stays hidden, and the alt is already the new one's.
  await expect.poll(() => lightboxState(page)).toEqual({ file: '0', item: '0', opacity: '0' });
  await expect(lightboxImg(page)).toHaveAttribute('alt', secondAlt!);
  await release();
  await settled(page);
  expect(await lightboxState(page)).toEqual({ file: '0', item: '0', opacity: '1' });
  // And the file shown is the second image's, which now comes first.
  expect(await lightboxImg(page).evaluate((img: HTMLImageElement) => img.dataset.href)).toBe(secondHref);
  expect(await unstretchedImg(page)).toBe(true);
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

test.describe('following a link to an image', () => {
  test.use({ allowProblems: [IMAGE_PAGE] });

  test('without a modal dialog, the thumbnails stay links to the full images (review, round 9)', async ({ page }) => {
    await page.addInitScript(() => {
      delete (HTMLDialogElement.prototype as Partial<HTMLDialogElement>).showModal;
    });
    await open(page, 'gallery');
    await expect(page.locator('html[data-ready]')).toBeAttached();
    await expect(thumbs(page).first()).not.toHaveAttribute('aria-haspopup', 'dialog');
    expect(await cspSoFar(page)).toEqual([]);
    await thumbs(page).first().click();
    await page.waitForURL(/\/gallery\/.+\.webp$/);
  });

  test('initGalleries is idempotent, enhances markup added later, and cleans up after itself', async ({ page }) => {
    const check = await openLab(page);
    type Kit = { initGalleries: (root?: ParentNode) => () => void };
    // Twice more over the whole page: still one lightbox a gallery.
    await page.evaluate(() => { const kit = (window as unknown as { __gallery: Kit }).__gallery; kit.initGalleries(); kit.initGalleries(document); });
    await openAt(page, 0);
    await page.keyboard.press('Escape');
    await page.getByRole('list', { name: 'A single screenshot' }).getByRole('link').click();
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog.gallery-dialog')).toHaveCount(2);

    // A gallery added later, enhanced on its own and then cleaned up.
    const href = await thumbs(page).first().getAttribute('href');
    await page.evaluate((href) => {
      const kit = (window as unknown as { __gallery: Kit }).__gallery;
      const box = document.createElement('div');
      box.innerHTML = `<ul data-gallery aria-label="Added later"><li><a href="${href}" data-width="10" data-height="10"><img src="${document.querySelector('[data-gallery] img')!.getAttribute('src')}" width="240" height="180" alt="A thumbnail added after load"></a></li></ul>`;
      document.querySelector('main')!.append(box);
      (window as unknown as { __undo: () => void }).__undo = kit.initGalleries(box);
    }, href);
    const added = page.getByRole('list', { name: 'Added later' }).getByRole('link');
    await added.click();
    await expect(dialog(page)).toHaveAccessibleName('Added later');
    await page.keyboard.press('Escape');
    await page.evaluate(() => (window as unknown as { __undo: () => void }).__undo());
    await expect(page.locator('dialog.gallery-dialog')).toHaveCount(2);
    await expect(added).not.toHaveAttribute('aria-haspopup');
    // Checked before following the link: the browser's own image page breaks the CSP, not ours.
    check();
    expect(await cspSoFar(page)).toEqual([]);
    await added.click();
    await page.waitForURL(/\.webp$/);
  });
});

test('a gallery of one has no previous, next or dots', async ({ page }) => {
  const check = await openLab(page);
  await page.getByRole('list', { name: 'A single screenshot' }).getByRole('link').click();
  await expect(dialog(page)).toBeVisible();
  await expect(dialog(page).getByRole('button', { name: 'Next image' })).toBeHidden();
  await expect(dialog(page).getByRole('button', { name: 'Previous image' })).toBeHidden();
  await expect(dialog(page).locator('.gallery-dots')).toBeHidden();
  await page.keyboard.press('ArrowRight');
  await expect(status(page)).toContainText('Image 1 of 1');
  check();
});

test.describe('Back', () => {
  /** The fixture with another page behind it in the history, and a mark that says the document stayed. */
  async function arrive(page: Page, query = '') {
    await open(page, 'smoke');
    await expect(page.locator('html[data-ready]')).toBeAttached();
    const check = await openLab(page, query);
    await page.evaluate(() => { (window as unknown as { __stayed: boolean }).__stayed = true; });
    return check;
  }
  const stayed = (page: Page) => page.evaluate(() => (window as unknown as { __stayed?: boolean }).__stayed === true);
  /** The page's own entry: a fresh page's state is null, a lightbox's entry is not. */
  const ownEntry = (page: Page) => expect.poll(() => page.evaluate(() => history.state)).toBeNull();

  /** A click on the stage beside the image, where the backdrop shows. */
  async function clickBeside(page: Page) {
    const [s, i] = [(await stage(page).boundingBox())!, (await lightboxImg(page).boundingBox())!];
    expect(i.x - s.x, 'room beside the image').toBeGreaterThan(20);
    await page.mouse.click((s.x + i.x) / 2, i.y + i.height / 2);
  }

  test('closes the lightbox, returns focus to its thumbnail, and never leaves the page', async ({ page }) => {
    const check = await arrive(page);
    const url = page.url();
    await openAt(page, 1);
    await page.keyboard.press('ArrowRight');
    expect(page.url(), 'the URL never changes').toBe(url);
    await page.evaluate(() => history.back());
    await expect(dialog(page)).toHaveCount(0);
    await expect(thumbs(page).nth(1)).toBeFocused();
    expect(await stayed(page)).toBe(true);
    expect(page.url()).toBe(url);

    // The browser's own button, on a lightbox opened from the keyboard.
    await thumbs(page).nth(3).focus();
    await page.keyboard.press('Enter');
    await expect(dialog(page)).toBeVisible();
    await page.goBack();
    await expect(dialog(page)).toHaveCount(0);
    await expect(thumbs(page).nth(3)).toBeFocused();
    expect(await stayed(page)).toBe(true);
    expect(page.url()).toBe(url);
    check();

    // Neither left an entry behind: the next Back leaves the page.
    await page.goBack();
    await expect(page).toHaveURL(/\/smoke\.html$/);
  });

  for (const how of ['the Close button', 'Escape', 'a click beside the image'] as const) {
    test(`closing with ${how} leaves no entry behind, however often`, async ({ page }) => {
      const check = await arrive(page);
      const url = page.url();
      const length = await page.evaluate(() => history.length);
      for (let k = 0; k < 3; k++) {
        await openAt(page, PHONE);
        if (how === 'the Close button') await dialog(page).getByRole('button', { name: 'Close' }).click();
        else if (how === 'Escape') await page.keyboard.press('Escape');
        else await clickBeside(page);
        await expect(dialog(page)).toHaveCount(0);
        await expect(thumbs(page).nth(PHONE)).toBeFocused();
        await ownEntry(page);
        expect(page.url()).toBe(url);
      }
      // The browser may keep the one it stepped back from for Forward, never one a viewing.
      expect(await page.evaluate(() => history.length)).toBeLessThanOrEqual(length + 1);
      check();
      await page.goBack();
      await expect(page).toHaveURL(/\/smoke\.html$/);
    });
  }

  test('Forward after Back reopens nothing and strands nothing: the spent entry is stepped over', async ({ page }) => {
    const check = await arrive(page);
    await openAt(page, 0);
    await page.goBack();
    await expect(dialog(page)).toHaveCount(0);
    await page.goForward();
    await ownEntry(page);
    await expect(dialog(page)).toHaveCount(0);
    expect(await stayed(page)).toBe(true);
    check();
    await page.goBack();
    await expect(page).toHaveURL(/\/smoke\.html$/);
  });

  test('a reload with the lightbox open strands nothing: its entry serves the next lightbox', async ({ page }) => {
    await arrive(page);
    await openAt(page, 0);
    await page.reload();
    await expect(page.locator('html[data-ready]')).toBeAttached();
    // Closed some other way, the next lightbox takes its leftover entry with it.
    await openAt(page, 2);
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toHaveCount(0);
    await ownEntry(page);
    await openAt(page, 1);
    await page.goBack();
    await expect(dialog(page)).toHaveCount(0);
    await expect(thumbs(page).nth(1)).toBeFocused();
    await ownEntry(page);
    await page.goBack();
    await expect(page).toHaveURL(/\/smoke\.html$/);
  });

  test('a lightbox reopened before the last one has stepped back still closes on Back', async ({ page }) => {
    const check = await arrive(page);
    await openAt(page, 0);
    await page.evaluate(async () => {
      const d = document.querySelector('dialog.gallery-dialog[open]') as HTMLDialogElement;
      const closed = new Promise((r) => d.addEventListener('close', r, { once: true }));
      d.close();
      // The gallery has stepped back by now, and the step lands in a later task.
      await closed;
      document.querySelectorAll<HTMLElement>('[data-gallery] a')[1]!.click();
    });
    await expect(dialog(page)).toBeVisible();
    await settled(page);
    await expect.poll(() => page.evaluate(() => history.state)).not.toBeNull();
    await page.goBack();
    await expect(dialog(page)).toHaveCount(0);
    await expect(thumbs(page).nth(1)).toBeFocused();
    expect(await stayed(page)).toBe(true);
    await ownEntry(page);
    check();
    await page.goBack();
    await expect(page).toHaveURL(/\/smoke\.html$/);
  });

  test("the page's own hash links and history keep working around it", async ({ page }) => {
    const check = await arrive(page);
    await page.locator('.site-header').getByRole('link', { name: 'More' }).click();
    await expect(page).toHaveURL(/gallery\.html#more$/);
    const y = await page.evaluate(() => scrollY);
    expect(y).toBeGreaterThan(0);
    const one = page.getByRole('list', { name: 'A single screenshot' }).getByRole('link');
    await one.click();
    await expect(dialog(page)).toBeVisible();
    await expect(page).toHaveURL(/gallery\.html#more$/);
    await page.goBack();
    await expect(dialog(page)).toHaveCount(0);
    await expect(one).toBeFocused();
    await expect(page).toHaveURL(/gallery\.html#more$/);
    expect(await page.evaluate(() => scrollY)).toBe(y);
    // Then the page's own entries, as if the lightbox had never been there.
    await page.goBack();
    await expect(page).toHaveURL(/gallery\.html$/);
    await page.goForward();
    await expect(page).toHaveURL(/gallery\.html#more$/);
    expect(await stayed(page)).toBe(true);
    check();
  });
});

test.describe('links that are not safe to follow', () => {
  // Secu's review of 3.4.0. A window listener sees the click after the gallery's
  // own, records whether the gallery claimed it, then cancels it, so the browser
  // never tries the javascript: URL (which the CSP would refuse).
  const claimed = (page: Page, selector: string) =>
    page.evaluate(
      (sel) =>
        new Promise<boolean>((resolve) => {
          addEventListener('click', (e) => { resolve(e.defaultPrevented); e.preventDefault(); }, { once: true });
          (document.querySelector(sel) as HTMLAnchorElement).click();
        }),
      selector,
    );

  test('are left to the browser: never marked as opening the lightbox, never opened in it', async ({ page }) => {
    await open(page, 'gallery-unsafe');
    const unsafe = page.locator('a[href^="javascript:"]');
    await expect(unsafe).not.toHaveAttribute('aria-haspopup', 'dialog');
    await expect(page.locator('a[href="gallery/studio-1882.webp"]')).toHaveAttribute('aria-haspopup', 'dialog');
    expect(await claimed(page, 'a[href^="javascript:"]'), 'the gallery leaves an unsafe link alone').toBe(false);
    await expect(dialog(page)).toHaveCount(0);
    expect(await claimed(page, 'a[href="gallery/studio-1882.webp"]'), 'and still claims a safe one').toBe(true);
    await expect(dialog(page)).toHaveCount(1);
  });

  test('never puts an unsafe srcset candidate in the lightbox', async ({ page }) => {
    await open(page, 'gallery-unsafe');
    await page.locator('a[href="gallery/studio-1882.webp"]').click();
    await expect(lightboxImg(page)).toHaveAttribute('src', /gallery\/studio-(1600|1882)\.webp$/);
  });
});

