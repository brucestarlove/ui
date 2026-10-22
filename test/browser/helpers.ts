// Shared test setup. Every test fails on a console error, an uncaught page
// error or a CSP violation (the server's policy forbids inline script and
// style), unless the test names the messages it expects with `allowProblems`.
import { test as base, expect, type Page } from '@playwright/test';

export const test = base.extend<{ allowProblems: RegExp[]; problems: string[] }>({
  allowProblems: [[], { option: true }],
  problems: [
    async ({ page, allowProblems }, use) => {
      const problems: string[] = [];
      page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
      page.on('console', (m) => {
        if (m.type() !== 'error') return;
        const at = m.location()?.url;
        problems.push(`console error: ${m.text()}${at ? ` (${at})` : ''}`);
      });
      await page.addInitScript(() => {
        const w = window as unknown as { __csp: string[] };
        w.__csp = [];
        document.addEventListener('securitypolicyviolation', (e) => {
          w.__csp.push(`CSP ${e.violatedDirective}: ${e.blockedURI || 'inline'}`);
        });
      });
      await use(problems);
      const csp = await page
        .evaluate(() => (window as unknown as { __csp?: string[] }).__csp ?? [])
        .catch(() => [] as string[]);
      const left = [...problems, ...csp].filter((p) => !allowProblems.some((re) => re.test(p)));
      expect(left, 'console errors, page errors and CSP violations').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** Opens a fixture page: `open(page, 'gallery', '?theme=dark')`. */
export async function open(page: Page, name: string, query = '') {
  await page.goto(`/test/browser/fixtures/${name}.html${query}`);
}

/** The theme as the page resolves it right now. */
export const resolvedTheme = (page: Page) =>
  page.evaluate(() => {
    const t = document.documentElement.getAttribute('data-theme');
    if (t === 'light' || t === 'dark') return t;
    return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

/** axe's WCAG 2.0 to 2.2 A and AA rules over the page as it is now (color contrast included). */
export async function expectNoAxeViolations(page: Page, include?: string) {
  const { default: AxeBuilder } = await import('@axe-core/playwright');
  // No CSSOM preload: axe re-fetches stylesheets and resolves nested @imports
  // against the page instead of the stylesheet, which 404s on the package's
  // index files. It costs one rule, css-orientation-lock (nothing here locks it).
  let builder = new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .options({ preload: false });
  if (include) builder = builder.include(include);
  const results = await builder.analyze();
  const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
  expect(summary, summary.join('\n')).toEqual([]);
}
