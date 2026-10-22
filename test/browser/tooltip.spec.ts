// Tooltip placement (packages/css/src/tooltip-placement.js, with the CSS
// tooltip in components/tooltip.css): clearance below a sticky or fixed
// header, and Escape to dismiss (WCAG 1.4.13). starscape.biz's chart tooltip
// (src/scripts/chart.ts) gave the dismissal rules: Escape moves neither the
// pointer nor focus, and the next hover or focus shows it again.
import type { Page } from '@playwright/test';
import { expect, expectNoAxeViolations, open, test } from './helpers';

const VIEW = { width: 1024, height: 700 };

async function ready(page: Page, query = '') {
  await page.setViewportSize(VIEW);
  // The fade is then 0.01 ms, so a tooltip shows or hides at once.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'tooltip', query);
  await expect(page.locator('html[data-ready]')).toBeAttached();
}

/** A trigger's tooltip as drawn: its side, whether it's dismissed, its opacity and its box in the window. */
const tip = (page: Page, selector: string) =>
  page.locator(selector).evaluate((el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el, '::after');
    const shift = new DOMMatrix(cs.transform === 'none' ? undefined : cs.transform).m42;
    const top = r.top + el.clientTop + parseFloat(cs.top) + shift;
    return {
      resolved: el.getAttribute('data-tooltip-resolved'),
      dismissed: el.hasAttribute('data-tooltip-dismissed'),
      opacity: Number(cs.opacity),
      top,
      bottom: top + parseFloat(cs.height),
    };
  });
const opacity = async (page: Page, selector: string) => (await tip(page, selector)).opacity;
const shown = (page: Page, selector: string) => expect.poll(() => opacity(page, selector)).toBe(1);
const hidden = (page: Page, selector: string) => expect.poll(() => opacity(page, selector)).toBe(0);
const barBottom = (page: Page) => page.locator('.topbar').evaluate((el) => el.getBoundingClientRect().bottom);
const active = (page: Page) => page.evaluate(() => document.activeElement?.id ?? '');
/** Scrolls so the element's top is y px from the window's top. */
const placeAt = (page: Page, selector: string, y: number) =>
  page.locator(selector).evaluate((el, y) => scrollBy(0, el.getBoundingClientRect().top - y), y);

test.describe('tooltip placement: clear of a sticky header', () => {
  test('short of room below a fixed header, it opens below instead of underneath', async ({ page }) => {
    await ready(page);
    await page.locator('#near').hover();
    await shown(page, '#near');
    const t = await tip(page, '#near');
    expect(t.resolved).toBe('bottom');
    expect(t.top).toBeGreaterThanOrEqual(await barBottom(page));
  });

  test('without the header lookup the same tooltip opens above, over the header (what the clearance prevents)', async ({ page }) => {
    await ready(page, '?header=none');
    await page.locator('#near').hover();
    await shown(page, '#near');
    const t = await tip(page, '#near');
    expect(t.resolved).toBe('top');
    expect(t.top).toBeLessThan(await barBottom(page));
  });

  test('with room below the header it keeps its side', async ({ page }) => {
    await ready(page);
    await page.locator('#far').hover();
    await shown(page, '#far');
    expect((await tip(page, '#far')).resolved).toBe('top');
  });

  test('even with little room below, it never opens underneath the header', async ({ page }) => {
    // 60 px above the trigger (4 px below the bar) and 50 px below it. With no
    // header, short both ways, it keeps the side it asked for, as it always has.
    for (const [query, side] of [['', 'bottom'], ['?header=none', 'top']]) {
      await ready(page, query);
      await page.setViewportSize({ width: VIEW.width, height: 150 });
      await placeAt(page, '#near', 60);
      await page.locator('#near').hover();
      await expect(page.locator('#near'), query).toHaveAttribute('data-tooltip-resolved', side);
    }
  });

  test("a header that doesn't reach across to the trigger doesn't count", async ({ page }) => {
    await ready(page);
    // The bar shrinks to the window's other end (CSSOM, which the CSP allows).
    await page.locator('.topbar').evaluate((el: HTMLElement) => {
      el.style.insetInlineStart = 'auto';
      el.style.width = '300px';
    });
    await page.locator('#near').hover();
    await expect(page.locator('#near')).toHaveAttribute('data-tooltip-resolved', 'top');
  });

  test('insetTop, in px or as a function, replaces the header lookup', async ({ page }) => {
    await ready(page, '?inset=0');
    await page.locator('#near').hover();
    await expect(page.locator('#near')).toHaveAttribute('data-tooltip-resolved', 'top');
    await ready(page, '?insetfn=480');
    await page.locator('#far').hover();
    await expect(page.locator('#far')).toHaveAttribute('data-tooltip-resolved', 'bottom');
  });

  test('a sticky section header counts too', async ({ page }) => {
    // 150 px from the top: 94 px below the bar, room enough; 0 px below the section's header.
    await ready(page);
    await placeAt(page, '#under-sub', 150);
    await page.locator('#under-sub').hover();
    await expect(page.locator('#under-sub')).toHaveAttribute('data-tooltip-resolved', 'bottom');
    await ready(page, '?header=.topbar');
    await placeAt(page, '#under-sub', 150);
    await page.locator('#under-sub').hover();
    await expect(page.locator('#under-sub')).toHaveAttribute('data-tooltip-resolved', 'top');
  });

  test("a trigger inside a sticky header isn't pushed below by its own header", async ({ page }) => {
    await ready(page);
    // A tall sticky header, stuck under the bar, with its trigger at its foot (CSSOM, which the CSP allows).
    await page.locator('#sub').evaluate((el: HTMLElement) => {
      el.style.height = '240px';
    });
    await placeAt(page, '#sub', 56);
    await page.locator('#in-sub').hover();
    await expect(page.locator('#in-sub')).toHaveAttribute('data-tooltip-resolved', 'top');
  });

  test('while a tooltip shows, scrolling it up toward the header moves it below', async ({ page }) => {
    await ready(page);
    await page.locator('#near').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#far')).toBeFocused();
    await expect(page.locator('#far')).toHaveAttribute('data-tooltip-resolved', 'top');
    await placeAt(page, '#far', 90); // 34 px below the bar
    await expect(page.locator('#far')).toHaveAttribute('data-tooltip-resolved', 'bottom');
  });
});

test.describe('tooltip placement: Escape dismisses (WCAG 1.4.13)', () => {
  test('on hover: hidden without the pointer moving, and shown again on the next hover', async ({ page }) => {
    await ready(page);
    const far = page.locator('#far');
    await far.hover();
    await shown(page, '#far');
    const focused = await active(page);
    await page.keyboard.press('Escape');
    await hidden(page, '#far');
    expect((await tip(page, '#far')).dismissed).toBe(true);
    expect(await page.locator('#far:hover').count()).toBe(1);
    expect(await active(page)).toBe(focused);
    // Moving about on it is the same hover.
    const box = (await far.boundingBox())!;
    await page.mouse.move(box.x + 4, box.y + box.height / 2, { steps: 3 });
    await page.mouse.move(box.x + box.width - 4, box.y + box.height / 2, { steps: 3 });
    await hidden(page, '#far');
    // Off and back on is a new one.
    await page.mouse.move(box.x + box.width / 2, box.y + 200);
    await far.hover();
    await shown(page, '#far');
    expect((await tip(page, '#far')).dismissed).toBe(false);
  });

  test('on focus: hidden without focus moving, and shown again on the next focus', async ({ page }) => {
    await ready(page);
    const far = page.locator('#far');
    await page.locator('#near').focus();
    await page.keyboard.press('Tab');
    await expect(far).toBeFocused();
    await shown(page, '#far');
    await page.keyboard.press('Escape');
    await hidden(page, '#far');
    await expect(far).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(far).toBeFocused();
    await shown(page, '#far');
  });

  test("focus coming back from another window isn't a new focus", async ({ page }) => {
    await ready(page);
    const far = page.locator('#far');
    await page.locator('#near').focus();
    await page.keyboard.press('Tab');
    await shown(page, '#far');
    await page.keyboard.press('Escape');
    await hidden(page, '#far');
    // The window loses focus and gets it back: focusout and focusin with no
    // related target, while the document has no focus in between.
    await far.evaluate((el) => {
      const hasFocus = Document.prototype.hasFocus;
      document.hasFocus = () => false;
      el.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true, relatedTarget: null }));
      document.hasFocus = hasFocus;
      el.dispatchEvent(new FocusEvent('focusin', { bubbles: true, composed: true, relatedTarget: null }));
    });
    expect((await tip(page, '#far')).dismissed).toBe(true);
    await hidden(page, '#far');
  });

  test('an Escape the page has already handled leaves the tooltip alone', async ({ page }) => {
    await ready(page);
    const far = page.locator('#far');
    await far.evaluate((el) => el.addEventListener('keydown', (e) => (e as KeyboardEvent).key === 'Escape' && e.preventDefault()));
    await page.locator('#near').focus();
    await page.keyboard.press('Tab');
    await shown(page, '#far');
    await page.keyboard.press('Escape');
    expect((await tip(page, '#far')).dismissed).toBe(false);
    await shown(page, '#far');
  });

  test('with no tooltip showing, Escape goes on to the dialog; with one showing, the first stops at the tooltip', async ({ page }) => {
    await ready(page);
    const dialog = page.locator('#dialog');
    await page.locator('#open-dialog').click();
    await expect(dialog).toBeVisible();
    await page.mouse.move(5, 5);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await hidden(page, '#in-dialog');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    // From the keyboard, focus lands on the dialog's button and its tooltip shows.
    await page.locator('#open-dialog').focus();
    await page.keyboard.press('Enter');
    await expect(dialog).toBeVisible();
    await expect(page.locator('#in-dialog')).toBeFocused();
    await shown(page, '#in-dialog');
    await page.keyboard.press('Escape');
    await hidden(page, '#in-dialog');
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
});

test.describe('tooltip placement: setup and teardown', () => {
  test('each setup returns its own undo; the last takes the listeners and the attributes away', async ({ page }) => {
    await ready(page, '?init=0');
    type W = { tooltips: { setupTooltipPlacement: () => () => void }; a: () => void; b: () => void };
    await page.evaluate(() => {
      const w = window as unknown as W;
      w.a = w.tooltips.setupTooltipPlacement();
      w.b = w.tooltips.setupTooltipPlacement();
    });
    const near = page.locator('#near');
    await near.hover();
    await expect(near).toHaveAttribute('data-tooltip-resolved', 'bottom');
    await page.evaluate(() => (window as unknown as W).a());
    await page.keyboard.press('Escape');
    await expect(near).toHaveAttribute('data-tooltip-dismissed', '');
    await page.evaluate(() => (window as unknown as W).b());
    await expect(near).not.toHaveAttribute('data-tooltip-resolved');
    await expect(near).not.toHaveAttribute('data-tooltip-dismissed');
    // The CSS alone again: it shows on its preferred side, and Escape is the page's.
    await shown(page, '#near');
    await page.keyboard.press('Escape');
    await expect(near).not.toHaveAttribute('data-tooltip-dismissed');
    await page.locator('#far').hover();
    await expect(page.locator('#far')).not.toHaveAttribute('data-tooltip-resolved');
  });

  test('in capture mode the tooltip draws no transition, even without base/motion.css', async ({ page }) => {
    await page.route('**/base/motion.css', (route) => route.fulfill({ contentType: 'text/css', body: '' }));
    await page.setViewportSize(VIEW);
    await open(page, 'tooltip', '?shot');
    await expect(page.locator('html[data-shot]')).toBeAttached();
    expect(await page.locator('#far').evaluate((el) => getComputedStyle(el, '::after').transitionDuration)).toBe('0s');
  });
});

test.describe('tooltip placement passes axe', () => {
  // axe measures colour contrast with inline styles, which the fixtures' CSP
  // blocks, and its own re-fetches of nested @imports 404 (a11y.spec.ts).
  test.use({ bypassCSP: true, allowProblems: [/404 \(Not Found\) \(.*\.css\)$/] });
  for (const theme of ['light', 'dark'] as const) {
    test(`by ${theme === 'dark' ? 'night' : 'day'}, with a tooltip showing`, async ({ page }) => {
      await ready(page, `?theme=${theme}`);
      await page.locator('#far').hover();
      await shown(page, '#far');
      await expectNoAxeViolations(page);
    });
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the CSS tooltip still shows on hover, on the side its markup asks for', async ({ page }) => {
    await page.setViewportSize(VIEW);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, 'tooltip');
    await page.locator('#far').hover();
    await shown(page, '#far');
    const t = await tip(page, '#far');
    expect(t.resolved).toBeNull();
    expect(t.bottom).toBeLessThanOrEqual((await page.locator('#far').boundingBox())!.y);
  });
});
