// The phone menu on a native <dialog> (nav-dialog.js, components/nav-dialog.css).
// The first block and the reduced-motion and no-JavaScript tests are ported
// from starscape.biz's tests/e2e/chrome.spec.ts ("menu on phones"); the rest
// cover what the native dialog adds and the module's own contract.
import type { Page } from '@playwright/test';
import { expect, expectNoAxeViolations, open, test } from './helpers';

const PHONE = { width: 390, height: 844 };
const primaryNav = (page: Page) => page.getByRole('navigation', { name: 'Primary' });
const trigger = (page: Page) => page.getByRole('button', { name: 'Menu' });
const menu = (page: Page) => page.getByRole('dialog', { name: 'Menu' });
/** Where focus is: in the dialog, on the page behind it, or nowhere in the page (the browser's own chrome). */
const focusIn = (page: Page) =>
  page.evaluate(() => {
    const a = document.activeElement;
    return !a || a === document.body ? 'chrome' : a.closest('dialog') ? 'dialog' : 'page';
  });

async function phone(page: Page, query = '') {
  await page.setViewportSize(PHONE);
  await open(page, 'nav-dialog', query);
  await expect(page.locator('html[data-ready]')).toBeAttached();
}

test.describe('menu on phones (starscape.biz)', () => {
  test.beforeEach(async ({ page }) => phone(page));

  test('replaces the inline links, opens as a dialog and takes focus', async ({ page }) => {
    await expect(primaryNav(page)).toBeHidden();
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
    await trigger(page).click();
    const dialog = menu(page);
    await expect(dialog).toBeVisible();
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'true');
    await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused();
    for (const name of ['Projects', 'Services', 'Learning', 'About', 'Contact']) {
      await expect(dialog.getByRole('link', { name, exact: true })).toBeVisible();
    }
    const order = await dialog.getByRole('navigation', { name: 'Menu' }).getByRole('link').evaluateAll((as) => as.map((a) => a.textContent?.trim()));
    expect(order).toEqual(['Projects', 'Services', 'Learning', 'About', 'Contact']);
  });

  test('keeps Tab inside, closes on Escape and returns focus to the trigger', async ({ page }) => {
    // starscape.biz wrapped Tab by hand. showModal() keeps it in the dialog
    // natively, and a lap also passes the browser's own chrome (focus leaves
    // the page for a step), which a hand-made trap kept people from reaching.
    await trigger(page).click();
    const dialog = menu(page);
    const count = await dialog.locator('a[href], button').count();
    for (const key of ['Tab', 'Shift+Tab']) {
      for (let i = 0; i < 2 * (count + 2); i++) {
        await page.keyboard.press(key);
        expect(await focusIn(page), `${key} ×${i + 1}`).not.toBe('page');
      }
    }
    const close = dialog.getByRole('button', { name: 'Close' });
    await close.focus();
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('link', { name: 'Projects' })).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(close).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(dialog.getByRole('link', { name: 'Starscape, home' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger(page)).toBeFocused();
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
  });

  test('closes when a link is chosen, and the anchor still scrolls', async ({ page }) => {
    await trigger(page).click();
    const dialog = menu(page);
    await dialog.getByRole('link', { name: 'Contact' }).click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/#contact$/);
    await expect(page.locator('#contact')).toBeInViewport();
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
    // Focus follows the link, as the browser sends it for any same-page
    // anchor: the next Tab goes on from #contact, not from the top of the page.
    expect(await focusIn(page)).not.toBe('dialog');
    await page.keyboard.press('Tab');
    await expect(page.locator('#sitemap a').first()).toBeFocused();
  });
});

test.describe('nav-dialog', () => {
  test('the page behind is inert and stays where it is while the menu is open', async ({ page }) => {
    await phone(page);
    await page.evaluate(() => scrollTo(0, 600));
    const y = await page.evaluate(() => scrollY);
    expect(y).toBe(600);
    // A real click where the sticky button is (locator.click() would first
    // scroll the page to the button's place in the flow).
    const box = (await trigger(page).boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(menu(page)).toBeVisible();
    // The page's own scrollbar goes too, so it can't be dragged behind the menu.
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).toBe('hidden');
    await page.mouse.move(200, 500);
    await page.mouse.wheel(0, 900);
    // Keys that scroll, from a link (Space on Close would press it).
    await menu(page).getByRole('link', { name: 'Projects' }).focus();
    for (const key of ['PageDown', 'End', 'Space', 'ArrowDown']) await page.keyboard.press(key);
    await expect(menu(page)).toBeVisible();
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => scrollY)).toBe(y);
    await page.locator('#behind-link').evaluate((a: HTMLElement) => a.focus({ preventScroll: true }));
    expect(await focusIn(page)).toBe('dialog');
    await page.keyboard.press('Escape');
    await expect(menu(page)).toBeHidden();
    await page.mouse.wheel(0, 900);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(y);
  });

  test('Close closes it, and focus returns to whichever button opened it', async ({ page }) => {
    await phone(page);
    const other = page.getByRole('button', { name: 'Another way in' });
    await other.click();
    await expect(menu(page)).toBeVisible();
    // Every button that opens this dialog says it's open.
    await expect(other).toHaveAttribute('aria-expanded', 'true');
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'true');
    await menu(page).getByRole('button', { name: 'Close' }).click();
    await expect(menu(page)).toBeHidden();
    await expect(other).toBeFocused();
    await expect(other).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
  });

  test('focus returns to the button even when the click that opened it left focus elsewhere (Safari)', async ({ page }) => {
    // Safari doesn't focus a button on click, so the dialog's own focus
    // restore goes back to whatever had focus before: here, a link on the page.
    // (A same-page link in the menu sends focus on to its target instead.)
    await phone(page);
    for (const close of ['Escape', 'Close']) {
      await page.locator('#behind-link').evaluate((a: HTMLElement) => a.focus({ preventScroll: true }));
      await trigger(page).dispatchEvent('click');
      await expect(menu(page), close).toBeVisible();
      if (close === 'Escape') await page.keyboard.press('Escape');
      else await menu(page).getByRole('button', { name: 'Close' }).click();
      await expect(menu(page), close).toBeHidden();
      await expect(trigger(page), close).toBeFocused();
    }
  });

  test('when the app closes it and moves focus itself, focus stays where the app put it', async ({ page }) => {
    await phone(page);
    await trigger(page).click();
    await expect(menu(page)).toBeVisible();
    await page.evaluate(() => {
      document.querySelector<HTMLDialogElement>('#menu')!.close();
      document.querySelector<HTMLElement>('#top')!.setAttribute('tabindex', '-1');
      document.querySelector<HTMLElement>('#top')!.focus();
    });
    await expect(menu(page)).toBeHidden();
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#top')).toBeFocused();
  });

  test('closes when the window widens past the breakpoint, and opens again on a phone', async ({ page }) => {
    await phone(page);
    await trigger(page).click();
    await expect(menu(page)).toBeVisible();
    await page.setViewportSize({ width: 1024, height: 844 });
    await expect(menu(page)).toBeHidden();
    await expect(primaryNav(page)).toBeVisible();
    await expect(page.locator('.nav-dialog-open')).toHaveAttribute('aria-expanded', 'false');
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).toBe('visible');
    await page.setViewportSize(PHONE);
    await trigger(page).click();
    await expect(menu(page)).toBeVisible();
  });

  test('a modified click on a link (a new tab or window) leaves the menu open', async ({ page }) => {
    await phone(page);
    await trigger(page).click();
    const contact = menu(page).getByRole('link', { name: 'Contact' });
    for (const mod of ['ctrlKey', 'metaKey', 'shiftKey', 'altKey']) {
      // Cancelled before it can navigate, so only the menu's reaction is on test.
      await contact.evaluate((a, mod) => {
        a.addEventListener('click', (e) => e.preventDefault(), { once: true });
        a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, [mod]: true }));
      }, mod);
      await expect(menu(page), mod).toBeVisible();
    }
  });

  test('init sets <html data-js>, which swaps the no-JavaScript link for the button', async ({ page }) => {
    // An app without theme-init.js, which would otherwise set it before first paint.
    await page.route('**/theme-init.js', (route) => route.fulfill({ contentType: 'text/javascript', body: '' }));
    await phone(page, '?init=0');
    const link = page.getByRole('link', { name: 'Menu', exact: true });
    await expect(page.locator('html')).not.toHaveAttribute('data-js');
    await expect(link).toBeVisible();
    await expect(trigger(page)).toBeHidden();
    await page.evaluate(() => (window as unknown as { navDialog: { initNavDialogs: () => void } }).navDialog.initNavDialogs());
    await expect(page.locator('html')).toHaveAttribute('data-js', '');
    await expect(trigger(page)).toBeVisible();
    await expect(link).toBeHidden();
  });

  test('init is idempotent, and its teardown takes everything off again', async ({ page }) => {
    await phone(page, '?init=0');
    type W = { navDialog: { initNavDialogs: () => () => void }; first: () => void; second: () => void };
    await page.evaluate(() => {
      const w = window as unknown as W;
      w.first = w.navDialog.initNavDialogs();
      w.second = w.navDialog.initNavDialogs(); // finds nothing new to enhance
    });
    await trigger(page).click();
    await expect(menu(page)).toBeVisible();
    // The first teardown, with the menu open: it closes, and nothing is left bound.
    await page.evaluate(() => (window as unknown as W).first());
    await expect(menu(page)).toBeHidden();
    for (const name of ['aria-expanded', 'aria-controls', 'aria-haspopup']) await expect(trigger(page)).not.toHaveAttribute(name);
    await trigger(page).click();
    await page.waitForTimeout(200);
    await expect(menu(page)).toBeHidden();
    await page.evaluate(() => (window as unknown as W).second());
  });

  test('right to left, the brand and Close swap sides and the links start at the right', async ({ page }) => {
    await phone(page, '?dir=rtl');
    await trigger(page).click();
    const dialog = menu(page);
    const brand = (await dialog.getByRole('link', { name: 'Starscape, home' }).boundingBox())!;
    const close = (await dialog.getByRole('button', { name: 'Close' }).boundingBox())!;
    expect(brand.x).toBeGreaterThan(close.x);
    const link = (await dialog.getByRole('link', { name: 'About' }).boundingBox())!;
    expect(link.x + link.width).toBeGreaterThan(PHONE.width - 60);
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`takes its colours from the tokens, ${theme}`, async ({ page }) => {
      await phone(page, `?theme=${theme}`);
      await trigger(page).click();
      await expect(menu(page)).toBeVisible();
      /** A token as a computed colour: what a probe element makes of it. */
      const token = (name: string) =>
        page.evaluate((name) => {
          const probe = document.createElement('i');
          probe.style.color = `var(${name})`;
          document.body.append(probe);
          const c = getComputedStyle(probe).color;
          probe.remove();
          return c;
        }, name);
      const style = (selector: string, prop: string) =>
        page.locator(selector).first().evaluate((el, prop) => getComputedStyle(el).getPropertyValue(prop), prop);
      const [paper, ink] = [await token('--paper'), await token('--ink')];
      expect(await style('.nav-dialog', 'background-color')).toBe(paper);
      expect(await style('.nav-dialog-links a:not([aria-current])', 'color')).toBe(ink);
      expect(await style('.nav-dialog-close', 'color')).toBe(ink);
      // The element-first <button>'s gradient and bevel stay off the pills.
      expect(await style('.nav-dialog-close', 'background-image')).toBe('none');
      expect(await style('.nav-dialog-close', 'box-shadow')).toBe('none');
      expect(await style('.nav-dialog-open', 'background-image')).toBe('none');
    });
  }

  test('under reduced motion, opening starts no transition or animation (starscape.biz)', async ({ page }) => {
    // Without base/motion.css, whose capture-mode rule would stop everything
    // anyway: an app that imports only components/nav-dialog gets this too.
    await page.route('**/base/motion.css', (route) => route.fulfill({ contentType: 'text/css', body: '' }));
    // Counted in the same task as the click: getAnimations() flushes style,
    // so anything the opening starts is listed before it can finish.
    const startedByOpening = () =>
      page.evaluate(() => {
        document.querySelector<HTMLElement>('.nav-dialog-open')!.click();
        return document
          .getAnimations()
          .filter((a) => a instanceof CSSTransition || (a instanceof CSSAnimation && a.playState === 'running'))
          .map((a) => `${(a.effect as KeyframeEffect).target?.className} ${(a as CSSTransition).transitionProperty ?? (a as CSSAnimation).animationName}`);
      });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await phone(page);
    expect(await startedByOpening()).toEqual([]);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    for (const query of ['?motion=reduce', '?shot']) {
      await phone(page, query);
      expect(await startedByOpening(), query).toEqual([]);
    }
  });

  test('at 320 px nothing in the open menu scrolls sideways (starscape.biz)', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, 'nav-dialog');
    await expect(page.locator('html[data-ready]')).toBeAttached();
    await trigger(page).click();
    await expect(menu(page)).toBeVisible();
    const sizes = await menu(page).evaluate((d) => ({ scroll: d.scrollWidth, client: d.clientWidth, page: document.documentElement.scrollWidth }));
    expect(sizes.scroll).toBeLessThanOrEqual(sizes.client);
    expect(sizes.page).toBeLessThanOrEqual(320);
  });

  test('with motion, the menu fades in', async ({ page }) => {
    await phone(page);
    const names = await page.evaluate(() => {
      document.querySelector<HTMLElement>('.nav-dialog-open')!.click();
      return document.getAnimations().filter((a) => a instanceof CSSAnimation).map((a) => (a as CSSAnimation).animationName);
    });
    expect(names).toContain('nav-dialog-in');
  });
});

test.describe('nav-dialog passes axe', () => {
  // axe measures colour contrast with inline styles, which the fixtures' CSP
  // blocks, and its own re-fetches of nested @imports 404 (a11y.spec.ts).
  test.use({ bypassCSP: true, allowProblems: [/404 \(Not Found\) \(.*\.css\)$/] });
  for (const theme of ['light', 'dark'] as const) {
    test(`closed and open, by ${theme === 'dark' ? 'night' : 'day'}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await phone(page, `?theme=${theme}`);
      await expectNoAxeViolations(page);
      await trigger(page).click();
      await expect(menu(page)).toBeVisible();
      await expectNoAxeViolations(page);
    });
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('on phones, Menu is a link to the site map in the footer (starscape.biz)', async ({ page }) => {
    await page.setViewportSize(PHONE);
    await open(page, 'nav-dialog');
    const link = page.getByRole('link', { name: 'Menu', exact: true });
    await expect(link).toHaveAttribute('href', '#sitemap');
    await link.click();
    await expect(page.locator('#sitemap')).toBeInViewport();
  });

  test('the button that needs JavaScript is hidden, and the dialog stays shut', async ({ page }) => {
    await page.setViewportSize(PHONE);
    await open(page, 'nav-dialog');
    await expect(page.locator('.nav-dialog-open')).toBeHidden();
    await expect(page.locator('.nav-dialog')).toBeHidden();
    await expect(page.locator('html')).not.toHaveAttribute('data-js');
  });
});
