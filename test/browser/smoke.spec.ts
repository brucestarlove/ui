// The harness itself: the kitchen-sink CSS and the background engine load
// under the production CSP with no errors, in both themes.
import { expect, open, test } from './helpers';

for (const theme of ['light', 'dark'] as const) {
  test(`the whole library loads cleanly, ${theme}`, async ({ page }) => {
    await open(page, 'smoke', `?theme=${theme}`);
    await expect(page.locator('html[data-ready]')).toBeAttached();
    const paper = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--paper').trim());
    expect(paper).toBe(theme === 'dark' ? '#1a1a2e' : '#f5ecd6');
  });
}

test('the server refuses paths outside the fixtures and the package', async ({ request }) => {
  for (const path of ['/package.json', '/test/browser/serve.mjs', '/packages/css/test/gallery.test.mjs', '/../etc/passwd']) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
  const ok = await request.get('/packages/css/src/gallery.js');
  expect(ok.status()).toBe(200);
  expect(ok.headers()['content-security-policy']).toContain("style-src 'self'");
});

test('capture mode (?shot) holds one still frame: no CSS animation, no animation frames', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __frames: number };
    w.__frames = 0;
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => {
      w.__frames++;
      return raf(cb);
    };
  });
  const still = async (query: string) => {
    await open(page, 'smoke', query);
    await expect(page.locator('html[data-ready]')).toBeAttached();
    await page.waitForTimeout(600);
    return page.evaluate(() => ({
      frames: (window as unknown as { __frames: number }).__frames,
      animations: document.getAnimations().length,
    }));
  };
  const live = await still('?theme=dark');
  expect(live.frames).toBeGreaterThan(0);
  expect(live.animations).toBeGreaterThan(0);
  expect(await still('?theme=dark&shot')).toEqual({ frames: 0, animations: 0 });
});
