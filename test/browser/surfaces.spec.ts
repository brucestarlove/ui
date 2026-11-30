// The drawer, the dialog and the modal are opaque (3.4.2; Bruce, 2026-11-25, on Aeva's
// recommendation): nothing of the page behind shows through them, by day, by night and in the
// system's dark with no theme chosen, with the tokens and without them (an app with its own design
// imports the components alone, and the kits' fallbacks draw the surfaces).
import type { Page } from '@playwright/test';
import { expect, open, test } from './helpers';

const SURFACES = ['drawer', 'drawer-header', 'drawer-footer', 'dialog', 'modal'] as const;

/** Each surface's background as [r, g, b, alpha] (alpha 1 when the browser writes rgb()). */
function backgrounds(page: Page) {
  return page.evaluate((ids) => {
    const out: Record<string, number[]> = {};
    for (const id of ids) {
      const el = document.querySelector(`[data-testid="${id}"]`);
      const bg = el ? getComputedStyle(el).backgroundColor : '';
      const n = (bg.match(/[\d.]+/g) ?? []).map(Number);
      out[id] = n.length === 3 ? [...n, 1] : n;
    }
    return out;
  }, SURFACES as unknown as string[]);
}

const cases: { name: string; fixture: string; query: string; dark: boolean }[] = [];
for (const fixture of ['surfaces', 'surfaces-alone']) {
  cases.push({ name: `${fixture}, light`, fixture, query: '?theme=light', dark: false });
  cases.push({ name: `${fixture}, dark`, fixture, query: '?theme=dark', dark: true });
  cases.push({ name: `${fixture}, the system's dark with no theme chosen`, fixture, query: '', dark: true });
}

for (const c of cases) {
  test(`drawer, dialog and modal are opaque: ${c.name}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: c.dark ? 'dark' : 'light' });
    await open(page, c.fixture, c.query);
    const bg = await backgrounds(page);
    for (const id of SURFACES) {
      expect(bg[id]?.length, `${id}: ${bg[id]}`).toBe(4);
      expect(bg[id][3], `${id} is opaque: rgba(${bg[id]})`).toBe(1);
    }
    // Night surfaces are navy and day ones are paper, whichever way the theme came.
    const lum = (v: number[]) => v[0] + v[1] + v[2];
    for (const id of SURFACES) {
      if (c.fixture === 'surfaces-alone' && c.dark && c.query === '') continue; // no tokens: no system dark
      if (c.dark) expect(lum(bg[id]), `${id} by night: rgb(${bg[id]})`).toBeLessThan(200);
      else expect(lum(bg[id]), `${id} by day: rgb(${bg[id]})`).toBeGreaterThan(600);
    }
  });
}

test('the drawer header no longer blurs what is behind it (nothing shows through)', async ({ page }) => {
  await open(page, 'surfaces', '?theme=light');
  const filter = await page.getByTestId('drawer-header').evaluate((el) => {
    const s = getComputedStyle(el);
    return s.backdropFilter || (s as unknown as { webkitBackdropFilter: string }).webkitBackdropFilter || 'none';
  });
  expect(filter).toBe('none');
});
