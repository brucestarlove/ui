// The sign-in page (templates/auth): starscape.biz's footer composition with
// a sign-in card where biz has its contact block, on the full turn of the sky
// (components/sky, sky.js). starscape.app's K3: keyboard, screen reader,
// reduced motion and both themes, in Chromium and WebKit, at the four widths
// (1440, 1024, 390, 320); the form first on phones; complete without
// JavaScript; under the production CSP (every test fails on a violation).
import type { Page } from '@playwright/test';
import { expect, expectNoAxeViolations, open, test } from './helpers';
import { HEIGHT, WIDTHS, channels, expectNoHorizontalScroll, expectSoundLandmarks, exposure, focusRingContrast, trailsState } from './sky-helpers';

// Canvas-heavy, as sky.spec.ts is: the full turn draws behind every test here.
// WebKit's Desktop Safari runs at device scale 2 on this GPU-less host, four
// times the pixels drawn in software, and under the default two workers the
// turn fell behind its 30 s poll and a click waited out the test (2026-10-22).
test.use({ deviceScaleFactor: 1 });
test.describe.configure({ timeout: 60_000 });

const PAGE = '[data-sky-turn]';
const THEMES = ['dark', 'light'] as const;
const night = (theme: string) => (theme === 'dark' ? 'by night' : 'by day');
const phone = (width: number) => width <= 900;

async function openAuth(page: Page, width: number, query = '') {
  await page.setViewportSize({ width, height: HEIGHT[width as keyof typeof HEIGHT] });
  await open(page, 'auth', query);
  await expect(page.locator('html[data-ready]')).toBeAttached();
}

/** The name a person hears for the focused control: its label, or its text. */
const focusedName = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement;
    const input = el as HTMLInputElement;
    return (input.labels?.[0]?.textContent ?? el.textContent ?? '').trim();
  });

/** Every box in the card, and every line of its text, inside the viewport's width. */
const sideways = (page: Page) =>
  page.evaluate(() => {
    const out: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>('.auth-card, .auth-card *')) {
      const r = el.getBoundingClientRect();
      if (r.width && (r.left < -0.5 || r.right > innerWidth + 0.5)) out.push(`${el.tagName}.${el.className}: ${Math.round(r.left)}–${Math.round(r.right)}`);
    }
    return out;
  });

const ORDER = ['Username or email', 'Password', 'Sign in', 'Forgot your password?', 'Sign in with a passkey', 'Create one', 'Night', 'Day'];

for (const width of WIDTHS) {
  test.describe(`at ${width}px`, () => {
    for (const theme of THEMES) {
      test(`${night(theme)}: the card comes first, ${phone(width) ? 'with the star in the sky below it' : 'with the star in the sky beside it'}, and nothing goes sideways`, async ({ page }) => {
        await openAuth(page, width, `?theme=${theme}`);
        const card = (await page.locator('.auth-card').boundingBox())!;
        const star = (await page.locator('.sky-turn-star').boundingBox())!;
        if (phone(width)) {
          // One column: the form, then the star, with sky around it.
          expect(card.y + card.height).toBeLessThan(star.y - 40);
          expect(Math.abs(star.x + star.width / 2 - width / 2)).toBeLessThan(2);
          // The form starts on the first screen, so it's what a phone opens on.
          const form = (await page.locator('.auth-form').boundingBox())!;
          expect(form.y).toBeLessThan(HEIGHT[width] / 2);
        } else {
          // Two columns: the card at the inline start, the star in the open sky.
          expect(card.x + card.width).toBeLessThan(star.x - 100);
          expect(card.y).toBeGreaterThanOrEqual(0);
          expect(card.y + card.height).toBeLessThanOrEqual(HEIGHT[width] + 40);
        }
        await expectNoHorizontalScroll(page);
        expect(await sideways(page)).toEqual([]);
        // The full turn has arrived with the page, centred on the star, and stays night.
        await expect.poll(() => exposure(page, PAGE), { timeout: 30_000 }).toBe(1440);
        const bg = await page.locator(PAGE).evaluate((el) => getComputedStyle(el).backgroundColor);
        const [r, g, b] = channels(bg);
        expect(r! + g! + b!, `the page's night, ${bg}`).toBeLessThan(120);
      });
    }

    test('Tab walks the form first, then the other ways in and the footnote, each with a ring that shows by night and by day', async ({ page }) => {
      for (const theme of THEMES) {
        await openAuth(page, width, `?theme=${theme}`);
        const walked: string[] = [];
        for (let i = 0; i < ORDER.length; i++) {
          await page.keyboard.press('Tab');
          walked.push(await focusedName(page));
          const ring = await focusRingContrast(page);
          expect(ring.visible, `${theme}: ${walked.at(-1)} matches :focus-visible`).toBe(true);
          expect(ring.ratio, `${theme}: ${walked.at(-1)}'s ring ${ring.ring} on ${ring.bg}`).toBeGreaterThanOrEqual(3);
        }
        expect(walked, theme).toEqual(ORDER);
      }
    });
  });
}

test.describe('what a screen reader meets', () => {
  test('one main, a heading, a named form whose fields say what they are and what a password manager fills', async ({ page }) => {
    await openAuth(page, 390);
    await expect(page.locator('main')).toMatchAriaSnapshot(`
      - main:
        - paragraph: Starscape
        - heading "Sign in" [level=1]
        - paragraph: Pick up where you left off.
        - form "Sign in":
          - textbox "Username or email"
          - textbox "Password"
          - button "Sign in"
          - link "Forgot your password?"
        - paragraph: or
        - button "Sign in with a passkey"
        - paragraph:
          - text: No account yet?
          - link "Create one"
        - group "Theme":
          - button "Night"
          - button "Day"
    `);
    await expect(page.getByLabel('Username or email')).toHaveAttribute('autocomplete', 'username');
    await expect(page.getByLabel('Password')).toHaveAttribute('autocomplete', 'current-password');
    await expect(page.getByLabel('Password')).toHaveAttribute('type', 'password');
    for (const field of ['Username or email', 'Password']) {
      await expect(page.getByLabel(field)).toHaveAttribute('required', '');
      await expect(page.getByLabel(field)).not.toHaveAttribute('autofocus');
    }
    // Nothing of the sky reaches the accessibility tree.
    await expect(page.locator('.sky')).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('.sky-turn-star')).toHaveAttribute('aria-hidden', 'true');
  });

  test('the error region is announced, and each field carries it as its description', async ({ page }) => {
    const message = 'That username and password don’t match.';
    await openAuth(page, 1440);
    // No message: the region takes no room and describes nothing.
    await expect(page.locator('#auth-error')).toBeHidden();
    await expect(page.getByLabel('Password')).toHaveAccessibleDescription('');
    await openAuth(page, 1440, `?error=${encodeURIComponent(message)}`);
    await expect(page.getByRole('alert')).toHaveText(message);
    for (const field of ['Username or email', 'Password']) {
      await expect(page.getByLabel(field)).toHaveAccessibleDescription(message);
      await expect(page.getByLabel(field)).toHaveAttribute('aria-invalid', 'true');
    }
  });

  test.describe('axe', () => {
    test.use({ bypassCSP: true });
    for (const theme of THEMES) {
      for (const width of [1440, 390] as const) {
        test(`no WCAG A or AA violations, and sound landmarks, ${night(theme)} at ${width}px, with an error showing`, async ({ page }) => {
          await openAuth(page, width, `?theme=${theme}&error=${encodeURIComponent('That username and password don’t match.')}`);
          await expectNoAxeViolations(page);
          await expectSoundLandmarks(page);
        });
      }
    }
  });
});

test.describe('motion', () => {
  test('the full turn completes as the page opens, however tall the page', async ({ page }) => {
    // 320 x 640: the card and the star make the page half as tall again as the window.
    await openAuth(page, 320);
    expect(await page.evaluate(() => document.documentElement.scrollHeight / innerHeight)).toBeGreaterThan(1.3);
    expect(await trailsState(page, PAGE)).toBe('running');
    await expect.poll(() => exposure(page, PAGE), { timeout: 30_000 }).toBe(1440);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });

  test('the control: a full turn that arrives by scrolling stops short until it is scrolled to', async ({ page }) => {
    await openAuth(page, 320, '?turn=scroll');
    await expect.poll(() => exposure(page, PAGE), { timeout: 15_000 }).toBeGreaterThan(600);
    await page.waitForTimeout(1500);
    expect(await exposure(page, PAGE)).toBeLessThan(1440);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(() => exposure(page, PAGE), { timeout: 30_000 }).toBe(1440);
  });

  test('reduced motion shows the full turn complete and still, and the star does not breathe', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openAuth(page, 1440);
    // WebKit draws in software on the test host: the whole turn at once takes it several seconds.
    await expect.poll(() => exposure(page, PAGE), { timeout: 30_000 }).toBe(1440);
    expect(await trailsState(page, PAGE)).toBe('paused');
    await expect(page.locator('.sky-turn-star img')).toHaveCSS('animation-name', 'none');
  });

  test('capture mode shows the full turn at once, still: the frame for a social card or a sign-in page that runs no script', async ({ page }) => {
    await openAuth(page, 1440, '?shot');
    await expect.poll(() => exposure(page, PAGE), { timeout: 30_000 }).toBe(1440);
    expect(await trailsState(page, PAGE)).toBe('paused');
    await expect(page.locator('.sky-turn-star img')).toHaveCSS('animation-name', 'none');
  });
});

test.describe('themes', () => {
  test('the card follows the theme, live, from the Night/Day switch; the sky around it stays night', async ({ page }) => {
    await openAuth(page, 1440, '?theme=dark');
    const sum = (c: string) => channels(c).reduce((a, b) => a + b, 0);
    const look = async () => {
      const [card, night] = await page.evaluate(() => [
        getComputedStyle(document.querySelector('.auth-card')!).backgroundColor,
        getComputedStyle(document.querySelector('.auth')!).backgroundColor,
      ]);
      return { card: sum(card!), page: sum(night!) };
    };
    await expect.poll(async () => (await look()).card).toBeLessThan(200);
    await page.getByRole('button', { name: 'Day' }).click();
    await expect(page.getByRole('button', { name: 'Day' })).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(async () => (await look()).card).toBeGreaterThan(600);
    expect((await look()).page).toBeLessThan(120);
    await page.getByRole('button', { name: 'Night' }).click();
    await expect.poll(async () => (await look()).card).toBeLessThan(200);
  });

  test('right to left, the card sits at the inline start (the right), and the star mirrors to the left', async ({ page }) => {
    await openAuth(page, 1440, '?dir=rtl');
    const card = (await page.locator('.auth-card').boundingBox())!;
    const star = (await page.locator('.sky-turn-star').boundingBox())!;
    expect(card.x).toBeGreaterThan(1440 / 2);
    expect(star.x + star.width).toBeLessThan(card.x - 100);
    await expectNoHorizontalScroll(page);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const width of WIDTHS) {
    test(`at ${width}px the form is whole and posts, over CSS's still night, offering only what works`, async ({ page }) => {
      let posted = '';
      await page.route('**/fixtures/auth-done.html', async (route) => {
        posted = route.request().method() + ' ' + (route.request().postData() ?? '');
        await route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Sent</title><h1>Sent</h1>' });
      });
      await page.setViewportSize({ width, height: HEIGHT[width] });
      await open(page, 'auth');
      await expect(page.locator('canvas')).toHaveCount(0);
      const still = await page.locator('.auth > .sky').evaluate((el) => ({
        ground: getComputedStyle(el).backgroundImage,
        stars: getComputedStyle(el, '::after').backgroundImage,
      }));
      expect(still.ground).toContain('linear-gradient');
      expect(still.stars).toContain('data:image/svg+xml');
      // What needs a script isn't offered: the passkey and the theme switch.
      await expect(page.getByRole('button', { name: 'Sign in with a passkey' })).toBeHidden();
      await expect(page.locator('.auth-tools')).toBeHidden();
      await expect(page.getByRole('link', { name: 'Forgot your password?' })).toBeVisible();
      await expectNoHorizontalScroll(page);
      expect(await page.evaluate(() => {
        const out: string[] = [];
        for (const el of document.querySelectorAll<HTMLElement>('.auth-card, .auth-card *')) {
          const r = el.getBoundingClientRect();
          if (r.width && (r.left < -0.5 || r.right > innerWidth + 0.5)) out.push(el.tagName);
        }
        return out;
      })).toEqual([]);
      await page.getByLabel('Username or email').fill('ada@example.com');
      await page.getByLabel('Password').fill('correct horse');
      await page.getByRole('button', { name: 'Sign in', exact: true }).click();
      await expect(page.getByRole('heading', { name: 'Sent' })).toBeVisible();
      expect(posted).toBe('POST username=ada%40example.com&password=correct+horse');
    });
  }
});
