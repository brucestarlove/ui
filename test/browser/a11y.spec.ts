// Every fixture page passes axe's WCAG 2.2 A and AA rules, colour contrast
// included, in both themes and in its open states. Each module's own spec
// checks its behaviour; this one checks that nothing it draws excludes anyone.
import type { Page } from '@playwright/test';
import { expect, expectNoAxeViolations, open, test } from './helpers';

interface Case {
  page: string;
  /** Opens what the page hides, so axe sees it too. */
  then?: (page: Page) => Promise<void>;
  name?: string;
}

// axe writes inline styles while it measures colour contrast, which the
// fixtures' CSP blocks (and could skew its results), so this spec bypasses the
// CSP. Every other spec holds each module to it.
test.use({ bypassCSP: true });
// axe also re-fetches stylesheets to read them, and resolves the nested
// @imports (index.css -> base/index.css -> reset.css) against the page, so its
// own requests 404. The page's requests are held to no 404s by the other specs.
test.use({ allowProblems: [/404 \(Not Found\) \(.*\.css\)$/] });

const CASES: Case[] = [
  { page: 'smoke' },
  { page: 'prefs', then: async (p) => { await p.locator('#band-6').scrollIntoViewIfNeeded(); } },
];

for (const c of CASES) {
  for (const theme of ['light', 'dark'] as const) {
    test(`${c.name ?? c.page} passes axe by ${theme === 'dark' ? 'night' : 'day'}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await open(page, c.page, `?theme=${theme}`);
      await expect(page.locator('html[data-ready]')).toBeAttached();
      if (c.then) await c.then(page);
      await expectNoAxeViolations(page);
    });
  }
}
