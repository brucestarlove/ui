// Preferences: theme-init.js before first paint, prefs.js after it, both
// theme controls (the Night/Day switch and the sun/moon button), motion,
// other tabs, legacy keys, and reveal (packages/css/src/reveal.js).
import type { Locator, Page } from '@playwright/test';
import { expect, open, resolvedTheme, test } from './helpers';

const attr = (page: Page, name: string) => page.evaluate((n) => document.documentElement.getAttribute(n), name);
const stored = (page: Page, key: string) => page.evaluate((k) => localStorage.getItem(k), key);
const ready = (page: Page) => expect(page.locator('html[data-ready]')).toBeAttached();
const events = (page: Page) => page.evaluate(() => (window as unknown as { __events: unknown[] }).__events);
const bg = (l: Locator) => l.evaluate((el) => getComputedStyle(el).backgroundColor);
const TRANSPARENT = 'rgba(0, 0, 0, 0)';

/** Starts from a clean slate with these saved values, then opens the page. */
async function openWith(page: Page, name: string, query: string, values: Record<string, string>) {
  await open(page, name, '?static&noreveal');
  await page.evaluate((v) => {
    localStorage.clear();
    for (const [k, x] of Object.entries(v)) localStorage.setItem(k, x);
  }, values);
  await open(page, name, query);
  await ready(page);
}

test.describe('theme-init', () => {
  test('applies the saved theme while <head> is parsed, before there is a body to paint', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('starscape-theme', 'light');
      const w = window as unknown as { __early: { value: string | null; body: boolean }[] };
      w.__early = [];
      new MutationObserver((records) => {
        for (const r of records) {
          w.__early.push({ value: (r.target as Element).getAttribute('data-theme'), body: !!document.body });
        }
      }).observe(document, { attributes: true, subtree: true, attributeFilter: ['data-theme'] });
    });
    await open(page, 'prefs-dark');
    await ready(page);
    const early = await page.evaluate(() => (window as unknown as { __early: unknown[] }).__early);
    expect(early[0]).toEqual({ value: 'light', body: false });
    expect(await attr(page, 'data-theme')).toBe('light');
    expect(await attr(page, 'data-js')).toBe('');
  });

  test('a preview parameter applies without being saved', async ({ page }) => {
    await openWith(page, 'prefs', '?theme=dark&motion=reduce', {});
    expect(await attr(page, 'data-theme')).toBe('dark');
    expect(await attr(page, 'data-motion')).toBe('reduce');
    expect(await stored(page, 'starscape-theme')).toBeNull();
    expect(await stored(page, 'starscape-motion')).toBeNull();
  });

  test("the markup's default holds until someone chooses, and a saved System follows the OS over it", async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await openWith(page, 'prefs-dark', '', {});
    expect(await resolvedTheme(page)).toBe('dark');
    await openWith(page, 'prefs-dark', '', { 'starscape-theme': 'system' });
    expect(await attr(page, 'data-theme')).toBeNull();
    expect(await resolvedTheme(page)).toBe('light');
  });

  test('ignores words it does not know', async ({ page }) => {
    await openWith(page, 'prefs-dark', '?theme=night', { 'starscape-theme': 'day' });
    expect(await attr(page, 'data-theme')).toBe('dark');
  });

  test('?shot turns on capture mode', async ({ page }) => {
    await openWith(page, 'prefs', '?shot', {});
    expect(await attr(page, 'data-shot')).toBe('');
  });

  test('the theme-color meta follows the theme from the start', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await openWith(page, 'prefs', '?static', {});
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#1a1a2e');
  });
});

test.describe('the Night/Day switch', () => {
  test('shows the theme in effect as pressed from the first paint, before its script runs', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await openWith(page, 'prefs-dark', '?static', {});
    const night = page.locator('[data-set-theme="dark"]');
    const day = page.locator('[data-set-theme="light"]');
    expect(await bg(night)).not.toBe(TRANSPARENT);
    expect(await bg(day)).toBe(TRANSPARENT);
    // With no choice made, the OS's theme shows as pressed.
    await page.emulateMedia({ colorScheme: 'dark' });
    await openWith(page, 'prefs', '?static', {});
    expect(await bg(night)).not.toBe(TRANSPARENT);
    expect(await bg(day)).toBe(TRANSPARENT);
  });

  test('Day and Night set the theme, save it, and say so', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await openWith(page, 'prefs', '', {});
    const night = page.locator('[data-set-theme="dark"]');
    const day = page.locator('[data-set-theme="light"]');
    await expect(night).toHaveAttribute('aria-pressed', 'true');
    await expect(day).toHaveAttribute('aria-pressed', 'false');
    await day.click();
    expect(await attr(page, 'data-theme')).toBe('light');
    expect(await stored(page, 'starscape-theme')).toBe('light');
    await expect(day).toHaveAttribute('aria-pressed', 'true');
    await expect(night).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f5ecd6');
    expect((await events(page)).at(-1)).toEqual({ theme: 'light', resolvedTheme: 'light', motion: 'system', reducedMotion: false });
    await night.click();
    expect(await attr(page, 'data-theme')).toBe('dark');
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#1a1a2e');
    // It lasts.
    await page.reload();
    await ready(page);
    expect(await attr(page, 'data-theme')).toBe('dark');
  });

  test('works from the keyboard, with a focus ring', async ({ page, browserName }) => {
    await openWith(page, 'prefs', '', {});
    const day = page.locator('[data-set-theme="light"]');
    await page.keyboard.press('Shift');
    await day.focus();
    await page.keyboard.press('Enter');
    expect(await attr(page, 'data-theme')).toBe('light');
    await page.locator('[data-set-theme="dark"]').focus();
    await page.keyboard.press('Space');
    expect(await attr(page, 'data-theme')).toBe('dark');
    const ring = await page.locator('[data-set-theme="dark"]').evaluate((el) => ({
      visible: el.matches(':focus-visible'),
      outline: `${getComputedStyle(el).outlineStyle} ${getComputedStyle(el).outlineWidth}`,
    }));
    if (browserName === 'chromium') expect(ring.visible).toBe(true);
    if (ring.visible) expect(ring.outline).toBe('solid 2px');
  });

  test("keeps clear of ss-ui's element-first button: no lift, glow, bevel or sweep ring", async ({ page }) => {
    await openWith(page, 'prefs', '', { 'starscape-theme': 'dark' });
    const day = page.locator('[data-set-theme="light"]');
    await day.hover();
    const look = await day.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { transform: cs.transform, filter: cs.filter, shadow: cs.boxShadow, ring: getComputedStyle(el, '::after').content };
    });
    expect(look).toEqual({ transform: 'none', filter: 'none', shadow: 'none', ring: 'none' });
  });
});

test.describe('the sun/moon button', () => {
  test("shows the theme in effect, as Orbit's button does, and says what a press will do", async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await openWith(page, 'prefs', '', {});
    const toggle = page.locator('[data-theme-toggle]');
    await expect(toggle.locator('[data-icon="sun"]')).toBeVisible();
    await expect(toggle.locator('[data-icon="moon"]')).toBeHidden();
    await expect(toggle).toHaveAttribute('aria-label', 'Switch to dark theme');
    await toggle.click();
    expect(await attr(page, 'data-theme')).toBe('dark');
    expect(await stored(page, 'starscape-theme')).toBe('dark');
    await expect(toggle.locator('[data-icon="moon"]')).toBeVisible();
    await expect(toggle.locator('[data-icon="sun"]')).toBeHidden();
    await expect(toggle).toHaveAttribute('aria-label', 'Switch to light theme');
    await toggle.click();
    expect(await attr(page, 'data-theme')).toBe('light');
  });

  test('follows the OS in system mode, on first paint and as it changes', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await openWith(page, 'prefs', '?static', {});
    const toggle = page.locator('[data-theme-toggle]');
    await expect(toggle.locator('[data-icon="moon"]')).toBeVisible();
    await openWith(page, 'prefs', '', {});
    await expect(toggle).toHaveAttribute('aria-label', 'Switch to light theme');
    const before = (await events(page)).length;
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(toggle).toHaveAttribute('aria-label', 'Switch to dark theme');
    await expect(toggle.locator('[data-icon="sun"]')).toBeVisible();
    const after = await events(page);
    expect(after.length).toBeGreaterThan(before);
    expect(after.at(-1)).toMatchObject({ theme: 'system', resolvedTheme: 'light' });
  });

  test('takes its words from the page, to translate them', async ({ page }) => {
    await openWith(page, 'prefs', '', { 'starscape-theme': 'dark' });
    const toggle = page.locator('[data-theme-toggle]');
    await toggle.evaluate((el) => {
      el.setAttribute('data-label-to-light', 'Passer au thème clair');
      el.setAttribute('data-label-to-dark', 'Passer au thème sombre');
    });
    await page.evaluate(() => (window as unknown as { __prefs: { setTheme(m: string): void } }).__prefs.setTheme('dark'));
    await expect(toggle).toHaveAttribute('aria-label', 'Passer au thème clair');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-label', 'Passer au thème sombre');
  });

  test('callers share one wiring: one undo leaves the others working, and the last undo unwires it', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await openWith(page, 'prefs', '?noreveal', {});
    type W = { __undo: (() => void)[]; __prefs: { initPrefs(): () => void } };
    await page.evaluate(() => {
      const w = window as unknown as W;
      w.__undo.push(w.__prefs.initPrefs());
    });
    const toggle = page.locator('[data-theme-toggle]');
    await toggle.click();
    expect(await attr(page, 'data-theme')).toBe('dark');
    await page.evaluate(() => (window as unknown as W).__undo.pop()!());
    await toggle.click();
    expect(await attr(page, 'data-theme')).toBe('light');
    await page.evaluate(() => (window as unknown as W).__undo.pop()!());
    await toggle.click();
    expect(await attr(page, 'data-theme')).toBe('light');
  });
});

test('motion buttons set, save and clear data-motion', async ({ page }) => {
  await openWith(page, 'prefs', '?noreveal', {});
  await page.locator('[data-set-motion="reduce"]').click();
  expect(await attr(page, 'data-motion')).toBe('reduce');
  expect(await stored(page, 'starscape-motion')).toBe('reduce');
  await expect(page.locator('[data-set-motion="reduce"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-set-motion="system"]').click();
  expect(await attr(page, 'data-motion')).toBeNull();
  await expect(page.locator('[data-set-motion="system"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-set-motion="reduce"]')).toHaveAttribute('aria-pressed', 'false');
});

test("another tab's choice follows here", async ({ page, context }) => {
  await openWith(page, 'prefs', '?noreveal', {});
  const other = await context.newPage();
  await other.goto('/test/browser/fixtures/prefs.html?noreveal');
  await expect(other.locator('html[data-ready]')).toBeAttached();
  await other.locator('[data-set-theme="light"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('[data-set-theme="light"]')).toHaveAttribute('aria-pressed', 'true');
  await other.close();
});

test.describe('legacy keys', () => {
  test("move an app's old choice to the shared key once, mapping its words", async ({ page }) => {
    await openWith(page, 'prefs-dark', '?legacy=biz', { 'ss-theme': 'day' });
    expect(await attr(page, 'data-theme')).toBe('light');
    expect(await stored(page, 'starscape-theme')).toBe('light');
    expect(await stored(page, 'ss-theme')).toBeNull();
  });

  test('a choice already saved under the shared key wins, and the old key still goes', async ({ page }) => {
    await openWith(page, 'prefs-dark', '?legacy=biz', { 'ss-theme': 'day', 'starscape-theme': 'dark' });
    expect(await attr(page, 'data-theme')).toBe('dark');
    expect(await stored(page, 'ss-theme')).toBeNull();
  });

  test('keys whose words already match move as they are', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await openWith(page, 'prefs', '?legacy=orbit', { mab_theme: 'dark' });
    expect(await attr(page, 'data-theme')).toBe('dark');
    expect(await stored(page, 'starscape-theme')).toBe('dark');
  });
});

test.describe('reveal', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('hides what is below the fold until it arrives, then eases it in', async ({ page }) => {
    await openWith(page, 'prefs', '', {});
    await expect(page.locator('html')).toHaveAttribute('data-reveal-on', '');
    await expect(page.locator('#band-1')).toHaveAttribute('data-revealed', '');
    const last = page.locator('#band-6');
    expect(await last.getAttribute('data-revealed')).toBeNull();
    await expect(last).toHaveCSS('opacity', '0');
    await last.scrollIntoViewIfNeeded();
    await expect(last).toHaveAttribute('data-revealed', '');
    await expect(last).toHaveCSS('opacity', '1');
  });

  test('hides nothing under reduced motion or in capture mode', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openWith(page, 'prefs', '', {});
    expect(await attr(page, 'data-reveal-on')).toBeNull();
    await expect(page.locator('#band-6')).toHaveCSS('opacity', '1');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await openWith(page, 'prefs', '?shot', {});
    expect(await attr(page, 'data-reveal-on')).toBeNull();
    await expect(page.locator('#band-6')).toHaveCSS('opacity', '1');
  });

  test('choosing reduced motion later shows everything at once', async ({ page }) => {
    await openWith(page, 'prefs', '', {});
    await expect(page.locator('#band-6')).toHaveCSS('opacity', '0');
    await page.locator('[data-set-motion="reduce"]').click();
    await expect(page.locator('#band-6')).toHaveAttribute('data-revealed', '');
    await expect(page.locator('#band-6')).toHaveCSS('opacity', '1');
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the controls that need it are hidden, and nothing else is', async ({ page }) => {
    await open(page, 'prefs');
    await expect(page.locator('.theme-switch')).toBeHidden();
    await expect(page.locator('[data-theme-toggle]')).toBeHidden();
    await expect(page.locator('#band-6')).toHaveCSS('opacity', '1');
    await expect(page.locator('#band-6')).toBeVisible();
  });
});
