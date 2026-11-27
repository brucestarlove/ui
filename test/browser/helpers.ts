// Shared test setup. Every test fails on a console error, an uncaught page
// error or a CSP violation (the server's policy forbids inline script and
// style), unless the test names the messages it expects with `allowProblems` (or, for a page with a
// native <select>, sets `webkitSelectStyle`).
import { test as base, expect, type Page } from '@playwright/test';

/** WebKit's own <select> (its built-in shadow tree) reports an inline style attribute to the page's CSP,
 *  with or without any library CSS, and logs this console error with it. */
const WEBKIT_SELECT_CONSOLE = /^console error: Refused to apply a stylesheet because its hash, its nonce, or 'unsafe-inline' does not appear in the style-src directive/;

export const test = base.extend<{ allowProblems: RegExp[]; webkitSelectStyle: boolean; problems: string[] }>({
  allowProblems: [[], { option: true }],
  // A page with a native <select> sets this: in WebKit only, a `style-src-attr` violation whose target is
  // a SELECT is allowed, with the console error WebKit logs for it. A style attribute on any other element
  // still fails (and so does the console error, unless a SELECT's own violation came with it).
  webkitSelectStyle: [false, { option: true }],
  problems: [
    async ({ page, allowProblems, webkitSelectStyle, browserName }, use) => {
      const problems: string[] = [];
      page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
      page.on('console', (m) => {
        if (m.type() !== 'error') return;
        const at = m.location()?.url;
        problems.push(`console error: ${m.text()}${at ? ` (${at})` : ''}`);
      });
      await page.addInitScript(() => {
        const w = window as unknown as { __csp: string[]; __cspTarget: string[] };
        w.__csp = [];
        w.__cspTarget = [];
        document.addEventListener('securitypolicyviolation', (e) => {
          w.__csp.push(`CSP ${e.violatedDirective}: ${e.blockedURI || 'inline'}`);
          w.__cspTarget.push((e.target as Element | null)?.nodeName ?? '');
        });
      });
      await use(problems);
      const seen = await page
        .evaluate(() => {
          const w = window as unknown as { __csp?: string[]; __cspTarget?: string[] };
          return { csp: w.__csp ?? [], target: w.__cspTarget ?? [] };
        })
        .catch(() => ({ csp: [] as string[], target: [] as string[] }));
      const webkitSelect = webkitSelectStyle && browserName === 'webkit';
      const selectOwn = (i: number) => webkitSelect && seen.csp[i].startsWith('CSP style-src-attr: ') && seen.target[i] === 'SELECT';
      const csp = seen.csp.filter((_, i) => !selectOwn(i));
      const withSelectViolation = seen.csp.some((_, i) => selectOwn(i));
      const left = [...problems, ...csp].filter(
        (p) => !allowProblems.some((re) => re.test(p)) && !(withSelectViolation && WEBKIT_SELECT_CONSOLE.test(p)),
      );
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
