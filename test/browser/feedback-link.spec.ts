// The feedback link (packages/css/src/components/feedback-link.css and
// feedback-link.js): a plain link, no script on the page, in both themes, with
// the help link's box, tooltip and new-tab rule. The address it carries is
// proved in node (packages/css/test/feedback-link.test.mjs); here the fixture's
// links are checked against what that module builds.
import type { Page } from '@playwright/test';
import { feedbackUrl } from '../../packages/css/src/feedback-link.js';
import { expect, expectNoAxeViolations, open, resolvedTheme, test } from './helpers';

const TIP = 'Report a problem or share an idea';
const ICON = '#icon';

async function ready(page: Page, query = '') {
  await page.setViewportSize({ width: 1024, height: 700 });
  await page.route('https://starscape.app/**', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Feedback</title>' }));
  await page.route('https://docs.starscape.app/**', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Docs</title>' }));
  await open(page, 'feedback-link', query);
  await expect(page.locator(ICON)).toBeVisible();
}

/** The tooltip as drawn: its words and its opacity. */
const tip = (page: Page, selector: string) =>
  page.locator(selector).evaluate((el) => {
    const cs = getComputedStyle(el, '::after');
    return { text: cs.content.replace(/^"|"$/g, ''), opacity: Number(cs.opacity) };
  });

/** Resolves a CSS colour (a token, a keyword) to the browser's own rgb() string. */
const colourOf = (page: Page, value: string) =>
  page.evaluate((v) => {
    const probe = document.body.appendChild(document.createElement('i'));
    probe.style.color = v; // CSSOM, which the CSP allows
    const rgb = getComputedStyle(probe).color;
    probe.remove();
    return rgb;
  }, value);

const box = (page: Page, selector: string) => page.locator(selector).evaluate((el) => {
  const r = el.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
});

/**
 * How many pixels the element draws: its screenshot against one of the same
 * place with the element hidden, compared through a canvas (the CSP allows
 * data: images). Whatever the page paints behind it cancels out.
 */
async function inkPixels(page: Page, selector: string) {
  const link = page.locator(selector);
  const clip = (await link.boundingBox())!;
  const shown = await page.screenshot({ clip });
  await link.evaluate((el) => (el.style.visibility = 'hidden')); // a hidden element can't be screenshot by itself
  const hidden = await page.screenshot({ clip });
  await link.evaluate((el) => (el.style.visibility = ''));
  return page.evaluate(async ([a, b]) => {
    const read = async (b64: string) => {
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
      const c = document.createElement('canvas');
      c.width = bmp.width;
      c.height = bmp.height;
      const g = c.getContext('2d')!;
      g.drawImage(bmp, 0, 0);
      return g.getImageData(0, 0, c.width, c.height).data;
    };
    const [x, y] = [await read(a), await read(b)];
    let n = 0;
    for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 90) n++;
    return n / (devicePixelRatio * devicePixelRatio); // in CSS pixels: Safari's desktop profile draws at 2x
  }, [shown.toString('base64'), hidden.toString('base64')]);
}

test.describe('feedback link: a plain link', () => {
  test('goes to the form with the app and version, in a new tab with no opener, and the page keeps its place', async ({ page, context }) => {
    await ready(page);
    const link = page.locator(ICON);
    expect(await link.getAttribute('href')).toBe(feedbackUrl({ app: 'orbit', version: '2.0.0' }));
    expect(await page.locator('#word').getAttribute('href')).toBe(feedbackUrl({ app: 'nebula', version: '1.4.2' }));
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    const before = page.url();
    const [popup] = await Promise.all([context.waitForEvent('page'), link.click()]);
    await popup.waitForLoadState();
    expect(popup.url()).toBe('https://starscape.app/?app=orbit&v=2.0.0#feedback');
    expect(await popup.evaluate(() => window.opener)).toBeNull();
    expect(page.url()).toBe(before);
    await popup.close();
  });

  test('has the name "Send feedback", as a link, and the tooltip says what it is for', async ({ page }) => {
    await ready(page);
    for (const sel of [ICON, '#word']) {
      const link = page.locator(sel);
      await expect(link).toHaveRole('link');
      await expect(link).toHaveAccessibleName('Send feedback');
      await expect(link).toHaveAttribute('data-tooltip', TIP);
    }
    // The glyph is a data: image under the page's CSP (img-src data:), and the page logs no violation.
    for (const sel of [ICON, '#word']) {
      const mask = await page.locator(sel).evaluate((el) => {
        const cs = getComputedStyle(el, '::before') as CSSStyleDeclaration & { webkitMaskImage?: string };
        return cs.maskImage || cs.webkitMaskImage || '';
      });
      expect(mask, sel).toContain('data:image/svg+xml');
    }
    await expect(page.locator('#word')).toHaveText('Feedback');
    await expect(page.locator(ICON)).toHaveText('');
    // Never "issue" or "ticket" on screen or in a name.
    expect(await page.locator('main').innerText()).not.toMatch(/\b(issue|ticket)s?\b/i);
  });

  test('works without any script on the page', async ({ page }) => {
    await ready(page);
    expect(await page.locator('script[src]:not([src$="theme-init.js"])').count()).toBe(0);
    expect(await page.locator('[style]').count()).toBe(0);
  });
});

test.describe('feedback link: what it draws', () => {
  // A screenshot makes WebKit add a style element of its own, which the CSP refuses: here only the pixels are read.
  test.use({ bypassCSP: true });

  test('draws the bubble: ink in the glyph box at rest, and none without ink', async ({ page }) => {
    await ready(page, '?theme=dark&shot');
    const drawn = await inkPixels(page, ICON);
    expect(drawn).toBeGreaterThan(40);
    expect(drawn).toBeLessThan(150); // a bubble, not the glyph box filled in (the mask is gone)
    expect(await inkPixels(page, "#word")).toBeGreaterThan(100);
    // The check can fail: with the ink taken away the same link draws nothing.
    await page.locator(ICON).evaluate((el) => el.style.setProperty('--feedback-link-ink', 'transparent'));
    expect(await inkPixels(page, ICON)).toBe(0);
  });
});

test.describe('feedback link: keyboard and tooltip', () => {
  test('Tab reaches it, :focus-visible draws the ring and the tooltip, Enter opens a new tab', async ({ page, context }) => {
    await ready(page, '?theme=dark');
    await page.locator('#before').focus();
    await page.keyboard.press('Tab'); // the help link
    await page.keyboard.press('Tab');
    const link = page.locator(ICON);
    await expect(link).toBeFocused();
    expect(await link.evaluate((el) => el.matches(':focus-visible'))).toBe(true);
    const ring = await link.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { style: cs.outlineStyle, width: cs.outlineWidth, colour: cs.outlineColor };
    });
    expect(ring.style).toBe('solid');
    expect(ring.width).toBe('2px');
    expect(ring.colour).toBe(await colourOf(page, 'var(--accent)'));
    // The fill fades in (140 ms): WebKit reads it mid-way.
    await expect.poll(() => link.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
    await expect.poll(() => tip(page, ICON).then((t) => t.opacity)).toBe(1);
    expect((await tip(page, ICON)).text).toBe(TIP);
    const [popup] = await Promise.all([context.waitForEvent('page'), page.keyboard.press('Enter')]);
    await popup.waitForLoadState();
    expect(popup.url()).toBe('https://starscape.app/?app=orbit&v=2.0.0#feedback');
    await popup.close();
  });

  test('the ring is not drawn for a click, and the tooltip shows on hover and goes when the pointer leaves', async ({ page }) => {
    await ready(page);
    const link = page.locator(ICON);
    await page.mouse.move(2, 2);
    await expect.poll(() => tip(page, ICON).then((t) => t.opacity)).toBe(0);
    await link.hover();
    await expect.poll(() => tip(page, ICON).then((t) => t.opacity)).toBe(1);
    expect(await link.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('none');
    await page.mouse.move(2, 2);
    await expect.poll(() => tip(page, ICON).then((t) => t.opacity)).toBe(0);
  });

});

test.describe('feedback link: a touch screen', () => {
  test.use({ hasTouch: true });

  test('hover shows no tooltip (a tap goes to the link), keyboard focus still does, and a tap opens the form', async ({ page, context }) => {
    await ready(page);
    expect(await page.evaluate(() => matchMedia('(hover: none)').matches)).toBe(true);
    await page.locator(ICON).hover();
    await page.waitForTimeout(300);
    expect((await tip(page, ICON)).opacity).toBe(0);
    await page.mouse.move(2, 2);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(page.locator(ICON)).toBeFocused();
    await expect.poll(() => tip(page, ICON).then((t) => t.opacity)).toBe(1);
    await page.locator('#after').focus();
    const [popup] = await Promise.all([context.waitForEvent('page'), page.locator(ICON).tap()]);
    await popup.waitForLoadState();
    expect(popup.url()).toBe('https://starscape.app/?app=orbit&v=2.0.0#feedback');
    await popup.close();
  });
});

test.describe('feedback link: the help link\'s sibling', () => {
  test('its box is the help link\'s box and sits on the same line, as the next sibling does', async ({ page }) => {
    await ready(page);
    const help = await box(page, '#help');
    const icon = await box(page, ICON);
    expect(icon.width).toBe(24);
    expect(icon.height).toBe(24);
    expect(help.width).toBe(24);
    expect(help.height).toBe(24);
    expect(Math.abs(icon.y - help.y)).toBeLessThan(0.5);
    // The glyph boxes are the same size too.
    const glyph = (sel: string) => page.locator(sel).evaluate((el) => {
      const cs = getComputedStyle(el, '::before');
      return { w: parseFloat(cs.width), h: parseFloat(cs.height) };
    });
    const [g1, g2] = [await glyph('#help'), await glyph(ICON)];
    expect(Math.abs(g1.w - g2.w)).toBeLessThan(0.1);
    expect(Math.abs(g1.h - g2.h)).toBeLessThan(0.1);
    // The glyph is smaller than its target, which it is centred in.
    expect(g2.w).toBeLessThan(24);
  });

  test('beside text it never changes the line: a label is as tall with the link as without, at four sizes', async ({ page }) => {
    await ready(page);
    for (const sel of ['#pair', '#s-heading', '#s-body', '#s-small']) {
      const h = (hidden: boolean) => page.locator(sel).evaluate((el, hide) => {
        el.querySelectorAll('a').forEach((a) => ((a as HTMLElement).hidden = hide)); // `hidden` is an attribute, not a style
        el.querySelectorAll('a').forEach((a) => a.style.setProperty('display', hide ? 'none' : ''));
        return el.getBoundingClientRect().height;
      }, hidden);
      const without = await h(true);
      const withLinks = await h(false);
      expect(withLinks, sel).toBeCloseTo(without, 0);
    }
  });

  test('with the word it is a 24 px pill that fits it, and the bubble is in front', async ({ page }) => {
    await ready(page);
    const word = await box(page, '#word');
    expect(word.height).toBe(24);
    expect(word.width).toBeGreaterThan(70);
    expect(word.width).toBeLessThan(140);
    const radius = await page.locator('#word').evaluate((el) => getComputedStyle(el).borderRadius);
    expect(parseFloat(radius)).toBeGreaterThanOrEqual(12);
    const order = await page.locator('#word').evaluate((el) => {
      const before = getComputedStyle(el, '::before');
      const r = el.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(el);
      const text = range.getBoundingClientRect();
      return { glyphEnd: r.left + parseFloat(getComputedStyle(el).paddingLeft) + parseFloat(before.width), textStart: text.left };
    });
    expect(order.glyphEnd).toBeLessThanOrEqual(order.textStart);
  });

  test('a link wrapped to a second line at 390 px leaves no sideways scroll', async ({ page }) => {
    await ready(page);
    await page.setViewportSize({ width: 390, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    const narrow = await box(page, '#narrow a');
    expect(narrow.width).toBe(24);
    expect(narrow.x + narrow.width).toBeLessThanOrEqual(390);
  });
});

test.describe('feedback link: both themes', () => {
  for (const theme of ['light', 'dark'] as const) {
    test(`${theme}: the ink at rest is --lede-color, the accent on hover and focus`, async ({ page }) => {
      await ready(page, `?theme=${theme}`);
      expect(await resolvedTheme(page)).toBe(theme);
      const link = page.locator(ICON);
      const colour = () => link.evaluate((el) => getComputedStyle(el).color);
      const rest = await colourOf(page, 'var(--lede-color)');
      const accent = await colourOf(page, 'var(--accent)');
      await page.mouse.move(2, 2);
      await expect.poll(colour).toBe(rest);
      expect(await link.evaluate((el) => getComputedStyle(el, '::before').backgroundColor)).toBe(rest);
      await link.hover();
      await expect.poll(colour).toBe(accent);
      expect(await link.evaluate((el) => getComputedStyle(el).textDecorationLine)).toBe('none');
      await page.mouse.move(2, 2);
      await page.locator('#before').focus();
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      await expect(link).toBeFocused();
      await expect.poll(colour).toBe(accent);
    });
  }

  test('an OS-dark page with no data-theme gets the same colours: the base `a` rule does not win', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await ready(page);
    await page.evaluate(() => document.documentElement.removeAttribute('data-theme'));
    expect(await resolvedTheme(page)).toBe('dark');
    const link = page.locator(ICON);
    await page.mouse.move(2, 2);
    await expect.poll(() => link.evaluate((el) => getComputedStyle(el).color)).toBe(await colourOf(page, 'var(--lede-color)'));
    await link.hover();
    await expect.poll(() => link.evaluate((el) => getComputedStyle(el).color)).toBe(await colourOf(page, 'var(--accent)'));
  });

  for (const theme of ['light', 'dark'] as const) {
    test.describe(`${theme}: axe`, () => {
      test.use({ bypassCSP: true });
      test('no violations at rest, on hover and on focus', async ({ page }) => {
        await ready(page, `?theme=${theme}`);
        await page.mouse.move(2, 2);
        await expectNoAxeViolations(page, 'main');
        await page.locator(ICON).hover();
        await expectNoAxeViolations(page, 'main');
        await page.mouse.move(2, 2);
        await page.locator('#before').focus();
        await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');
        await expect(page.locator(ICON)).toBeFocused();
        await expectNoAxeViolations(page, 'main');
      });
    });
  }
});

test.describe('feedback link: motion and forced colours', () => {
  const duration = (page: Page, selector: string) =>
    page.locator(selector).evaluate((el) => [...new Set(getComputedStyle(el).transitionDuration.split(', '))].join());

  test('transitions run by default and stop under reduced motion, data-motion="reduce" and ?shot, with no base/motion.css', async ({ page }) => {
    // An app that imports single components has no base/motion.css to stop them.
    await page.route('**/base/motion.css', (route) => route.fulfill({ contentType: 'text/css', body: '' }));
    await ready(page, '?motion=full');
    await expect.poll(() => duration(page, ICON)).toBe('0.14s');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.evaluate(() => document.documentElement.removeAttribute('data-motion'));
    await expect.poll(() => duration(page, ICON)).toBe('0s');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect.poll(() => duration(page, ICON)).toBe('0.14s');
    await page.evaluate(() => document.documentElement.setAttribute('data-motion', 'reduce'));
    await expect.poll(() => duration(page, ICON)).toBe('0s');
    await page.evaluate(() => { document.documentElement.removeAttribute('data-motion'); document.documentElement.setAttribute('data-shot', ''); });
    await expect.poll(() => duration(page, ICON)).toBe('0s');
    await expect.poll(() => duration(page, '#word')).toBe('0s');
  });

  test('in forced colours the bubble keeps the link colour and the ring the system\'s', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Playwright emulates forced colours in Chromium only');
    await page.emulateMedia({ forcedColors: 'active' });
    await ready(page);
    const link = page.locator(ICON);
    expect(await link.evaluate((el) => getComputedStyle(el, '::before').backgroundColor)).toBe(await colourOf(page, 'LinkText'));
    expect(await inkPixels(page, ICON)).toBeGreaterThan(40);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(link).toBeFocused();
    expect(await link.evaluate((el) => getComputedStyle(el).outlineColor)).toBe(await colourOf(page, 'Highlight'));
  });
});
