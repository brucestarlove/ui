// The action card (components/action-card), its panel and pills
// (components/panel) and their Copy pills (copy.js). Ported in part from
// starscape.biz's tests/e2e/support.spec.ts; the money routes and the crypto
// checks stay there.
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, expectNoAxeViolations, open, test } from './helpers';

const card = (page: Page) => page.locator('#card');
const toggle = (page: Page) => card(page).locator('.action-card-more > summary');
const panel = (page: Page) => page.locator('#start-panel');
const inner = (page: Page) => panel(page).locator('details.panel-section');
const link = (page: Page) => card(page).locator('a.action-card-link');
const status = (page: Page) => page.locator('body > [data-copy-status]');
const ready = (page: Page) => expect(page.locator('html[data-ready]')).toBeAttached();

async function openCard(page: Page, query = '') {
  await open(page, 'action-card', query);
  await ready(page);
}

/**
 * What sticks out of an element: a descendant's box past its sides, or a line
 * of text past its padding (hidden words aside). The card and its lists are
 * containers, whose overflow never scrolls the page, so a scroll width can't
 * tell.
 */
const spills = (page: Page, selector: string) =>
  page.evaluate((sel) => {
    const root = document.querySelector(sel)!;
    const box = root.getBoundingClientRect();
    const cs = getComputedStyle(root);
    const inner = { left: box.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft), right: box.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight) };
    const out: string[] = [];
    const check = (r: DOMRect, edges: { left: number; right: number }, what: string) => {
      if (r.width && (r.left < edges.left - 0.5 || r.right > edges.right + 0.5)) out.push(`${what} ${Math.round(r.left)}..${Math.round(r.right)} of ${Math.round(edges.left)}..${Math.round(edges.right)}`);
    };
    for (const el of root.querySelectorAll('*')) {
      if (el.closest('.visually-hidden') || !(el as HTMLElement).offsetParent) continue;
      check(el.getBoundingClientRect(), box, el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).split(' ')[0] : ''));
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent?.trim() || n.parentElement?.closest('.visually-hidden')) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      for (const r of range.getClientRects()) check(r, inner, JSON.stringify(n.textContent.trim().slice(0, 30)));
    }
    return out;
  }, selector);

/** Opens the panel and its inner disclosure. */
async function openAll(page: Page) {
  await toggle(page).click();
  await inner(page).locator('summary').click();
  await expect(inner(page).locator('.panel-value').first()).toBeVisible();
}

/** Boxes relative to the card, measured in one frame, so a scroll between two measurements can't skew them. */
const boxes = (page: Page) =>
  page.evaluate(() => {
    const c = document.querySelector('#card')!.getBoundingClientRect();
    const at = (el: Element | null) => {
      const r = el!.getBoundingClientRect();
      return { x: r.x - c.x, y: r.y - c.y, width: r.width, height: r.height };
    };
    return {
      toggle: at(document.querySelector('#card .action-card-more > summary')),
      link: at(document.querySelector('#card a.action-card-link')),
      panel: at(document.querySelector('#start-panel')),
      copy: at(document.querySelector('#card .action-card-copy')),
    };
  });

test.describe('the action card, closed', () => {
  test('shows a label, the heading, one paragraph with its links, and two pills; the panel waits', async ({ page }) => {
    await openCard(page);
    await expect(card(page).locator('.action-card-label')).toHaveText('Starscape UI');
    await expect(card(page).getByRole('heading', { level: 2 })).toHaveText('Use it in your app.');
    const text = card(page).locator('.action-card-text');
    await expect(text).toHaveCount(1);
    await expect(text.getByRole('link', { name: '@starlove/ui-react' })).toHaveAttribute('href', 'https://www.npmjs.com/package/@starlove/ui-react');
    await expect(toggle(page)).toHaveText('Get started');
    await expect(toggle(page)).toHaveAttribute('aria-controls', 'start-panel');
    await expect(card(page).getByRole('link', { name: 'Read the docs' })).toBeVisible();
    await expect(panel(page)).toBeHidden();
  });

  test('keeps its links in the words underlined and in its own colour, not the accent, in both themes, hovered too', async ({ page }) => {
    for (const theme of ['light', 'dark', 'the OS dark']) {
      if (theme === 'the OS dark') await page.emulateMedia({ colorScheme: 'dark' });
      await openCard(page, theme === 'the OS dark' ? '' : `?theme=${theme}`);
      await card(page).locator('.action-card-text a').first().hover();
      const a = card(page).locator('.action-card-text a').first();
      const look = await a.evaluate((el) => {
        const cs = getComputedStyle(el);
        return { color: cs.color, line: cs.textDecorationLine, ink: getComputedStyle(document.querySelector('#card')!).color };
      });
      expect(look.line, theme).toBe('underline');
      expect(look.color, theme).toBe(look.ink);
    }
  });
});

test.describe('the action card panel', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  test('opens and closes from the keyboard, below the buttons and across the card', async ({ page }) => {
    await openCard(page);
    await toggle(page).focus();
    await page.keyboard.press('Enter');
    await expect(panel(page)).toBeVisible();
    const [c, t, p] = await Promise.all([card(page).boundingBox(), toggle(page).boundingBox(), panel(page).boundingBox()]);
    expect(p!.y).toBeGreaterThan(t!.y + t!.height);
    expect(p!.width).toBeGreaterThan(c!.width * 0.8);
    await page.keyboard.press('Space');
    await expect(panel(page)).toBeHidden();
  });

  test('takes the next Tab into the panel it opened, before the link beside the toggle', async ({ page }) => {
    await openCard(page);
    await toggle(page).focus();
    await page.keyboard.press('Enter');
    await expect(panel(page)).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(panel(page).getByRole('link', { name: '@starlove/ui', exact: true })).toBeFocused();
    // Closed, the next Tab goes to the link.
    await toggle(page).focus();
    await page.keyboard.press('Enter');
    await expect(panel(page)).toBeHidden();
    await page.keyboard.press('Tab');
    await expect(link(page)).toBeFocused();
  });

  test('keeps both buttons where they were when it opens, on a laptop and a phone, with the panel below them', async ({ page }) => {
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await openCard(page);
      // Open from the keyboard: a click leaves the mouse on the toggle, which lifts it a pixel on hover, by design.
      await toggle(page).focus();
      const before = await boxes(page);
      const { toggle: t, link: l } = before;
      expect(l.x > t.x + t.width || l.y >= t.y + t.height, `${width}: the link sits beside or below the toggle`).toBe(true);
      await page.keyboard.press('Enter');
      await expect(panel(page)).toBeVisible();
      const after = await boxes(page);
      for (const button of ['toggle', 'link'] as const) {
        expect(Math.abs(after[button].x - before[button].x), `${width} ${button} x`).toBeLessThan(1);
        expect(Math.abs(after[button].y - before[button].y), `${width} ${button} y`).toBeLessThan(1);
      }
      expect(after.panel.y, `${width}: the panel opens below both buttons`).toBeGreaterThan(Math.max(after.toggle.y + after.toggle.height, after.link.y + after.link.height));
    }
  });

  test('turns its chevron over while open', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openCard(page);
    const chevron = toggle(page).locator('svg');
    expect(await chevron.evaluate((el) => getComputedStyle(el).transform)).toBe('none');
    await toggle(page).click();
    await expect.poll(() => chevron.evaluate((el) => getComputedStyle(el).transform)).toBe('matrix(-1, 0, 0, -1, 0, 0)');
  });

  test('says what it holds: a line, pill links with their commands, where to write, then the import paths behind their own disclosure', async ({ page }) => {
    await openCard(page);
    await toggle(page).click();
    await expect(panel(page).locator('> p').first()).toHaveText('Both packages are on npm, under the MIT licence.');
    const links = panel(page).locator('.panel-links > li');
    await expect(links).toHaveCount(2);
    await expect(links.first().getByRole('link')).toHaveAttribute('href', 'https://www.npmjs.com/package/@starlove/ui');
    await expect(links.locator('.panel-detail code')).toHaveText(['pnpm add @starlove/ui', 'pnpm add @starlove/ui-react']);
    const ask = panel(page).locator('> p').nth(1);
    await expect(ask).toHaveText('Questions? Write to us at team@starscape.app.');
    await expect(ask.getByRole('link', { name: 'team@starscape.app' })).toHaveAttribute('href', 'mailto:team@starscape.app');
    await expect(inner(page)).not.toHaveAttribute('open', /.*/);
    await expect(inner(page).locator('summary')).toHaveText('Import paths');
    await expect(inner(page).locator('.panel-value').first()).toBeHidden();
  });

  test('its second disclosure opens under a mono header whose + turns to −, and the signs are not read out', async ({ page }) => {
    await openCard(page);
    await toggle(page).click();
    const head = inner(page).locator('summary');
    const sign = () => head.evaluate((el) => getComputedStyle(el, '::after').content);
    expect(await sign()).toMatch(/^"\+"/);
    await expect(head).toHaveAccessibleName('Import paths');
    await head.click();
    expect(await sign()).toMatch(/^"−"/);
    await expect(head).toHaveAccessibleName('Import paths');
    await expect(inner(page).locator('.panel-name')).toHaveText(['Everything', 'The action card', 'Its panel and pills', 'Copy buttons']);
    const look = await head.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { transform: cs.textTransform, spacing: cs.letterSpacing, mono: cs.fontFamily.includes('monospace') };
    });
    expect(look).toEqual({ transform: 'uppercase', spacing: '1.792px', mono: true });
  });

  test('copies exactly the value, and says so', async ({ page }) => {
    await openCard(page, '?stub');
    await openAll(page);
    await inner(page).getByRole('button', { name: 'Copy the import for the action card' }).click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { __written: string[] }).__written)).toEqual(["import '@starlove/ui/components/action-card';"]);
    await expect(inner(page).locator('li').nth(1).locator('button')).toHaveAccessibleName('Copied the import for the action card');
    await expect(status(page)).toHaveText('Copied the import for the action card.');
  });

  test('puts the value on the real clipboard', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'Playwright grants clipboard access only in Chromium');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await openCard(page);
    await openAll(page);
    await inner(page).getByRole('button', { name: 'Copy the import for copy buttons' }).click();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe("import { initCopy } from '@starlove/ui/copy';");
  });

  test('selects a whole value on a click, so it copies by hand', async ({ page }) => {
    await openCard(page);
    await openAll(page);
    await inner(page).locator('#path-card').click({ position: { x: 20, y: 5 } });
    expect(await page.evaluate(() => getSelection()?.toString())).toBe("import '@starlove/ui/components/action-card';");
  });

  test('stays open where :has() is missing, rather than lock its panel away', async ({ page }) => {
    await openCard(page);
    // A browser without :has() drops the one rule that hides the closed panel.
    const dropped = await page.evaluate(() => {
      let n = 0;
      const walk = (sheet: CSSStyleSheet) => {
        for (let i = sheet.cssRules.length - 1; i >= 0; i--) {
          const rule = sheet.cssRules[i];
          if (rule instanceof CSSImportRule && rule.styleSheet) walk(rule.styleSheet);
          else if (rule instanceof CSSStyleRule && rule.selectorText.includes(':has(')) {
            sheet.deleteRule(i);
            n++;
          }
        }
      };
      for (const sheet of document.styleSheets) walk(sheet);
      return n;
    });
    expect(dropped).toBeGreaterThan(0);
    await expect(card(page).locator('details.action-card-more')).not.toHaveAttribute('open', /.*/);
    await expect(panel(page)).toBeVisible();
  });

  test('asks nothing of npm or anyone else until someone follows a link', async ({ page, baseURL }) => {
    const elsewhere: string[] = [];
    page.on('request', (r) => {
      if (!r.url().startsWith(baseURL!)) elsewhere.push(r.url());
    });
    await openCard(page);
    await openAll(page);
    await page.waitForTimeout(500);
    expect(elsewhere).toEqual([]);
  });
});

test.describe('the action card at any width', () => {
  test('stacks in a narrow column on a wide screen: it answers to its own width', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openCard(page);
    const wide = await boxes(page);
    expect(wide.toggle.y, 'side by side when wide').toBeLessThan(wide.copy.y + wide.copy.height);
    await page.evaluate(() => {
      (document.querySelector('#card')!.parentElement as HTMLElement).style.width = '360px';
    });
    const narrow = await boxes(page);
    expect(narrow.toggle.y, 'below the words when narrow').toBeGreaterThan(narrow.copy.y + narrow.copy.height);
    expect(narrow.link.y, 'the link under the toggle').toBeGreaterThanOrEqual(narrow.toggle.y + narrow.toggle.height);
  });

  test("keeps its toggle inside the card's padding on a 320-pixel phone", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await openCard(page);
    const { right, inner: edge, padding } = await card(page).evaluate((el) => {
      const c = el.getBoundingClientRect();
      const t = el.querySelector('.action-card-more > summary')!.getBoundingClientRect();
      const pad = parseFloat(getComputedStyle(el).paddingRight);
      return { right: t.right, inner: c.right - pad, padding: pad };
    });
    expect(right).toBeLessThanOrEqual(edge + 0.5);
    // The narrowest phones get the slimmer padding (biz: 2rem 1.25rem).
    expect(padding).toBe(20);
  });

  test('fits a 320-pixel phone with everything open, long values wrapping inside', async ({ page }) => {
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 640 });
      await openCard(page);
      await openAll(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${width}px`).toBeLessThanOrEqual(0);
      // The card and the lists are containers, whose overflow never scrolls the page: so look at every box and line of text.
      for (const sel of ['#card', '#start-panel', '#pieces']) expect(await spills(page, sel), `${width}px ${sel}`).toEqual([]);
    }
  });

  test('keeps a short value whole on one line beside or under its pill, down to a 320-pixel phone', async ({ page }) => {
    for (const width of [1440, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await openCard(page);
      await toggle(page).click();
      // A Range has one box per rendered line.
      const lines = await page.locator('#pieces .panel-detail code, #start-panel .panel-detail code').evaluateAll((els) =>
        els.map((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
        }),
      );
      // @starscape and both install commands fit a line of their own at every width but 320,
      // where the longer command may break between its words rather than spill.
      expect(lines[2], `${width}px: @starscape`).toBe(1);
      if (width > 320) expect(lines, `${width}px`).toEqual(lines.map(() => 1));
    }
  });

  test('on a phone, the name and Copy share a line and the value goes under them', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await openCard(page);
    await openAll(page);
    const row = inner(page).locator('li').first();
    const [name, value, copy] = await Promise.all([row.locator('.panel-name').boundingBox(), row.locator('.panel-value').boundingBox(), row.locator('.pill').boundingBox()]);
    expect(Math.abs(name!.y + name!.height / 2 - (copy!.y + copy!.height / 2))).toBeLessThan(8);
    expect(value!.y).toBeGreaterThanOrEqual(copy!.y + copy!.height - 1);
  });

  test('mirrors in a right-to-left page: the link before the toggle, the glow in the other corner', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openCard(page);
    await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
    const b = await boxes(page);
    expect(b.link.x + b.link.width).toBeLessThanOrEqual(b.toggle.x + 0.5);
    expect(b.copy.x).toBeGreaterThan(b.toggle.x);
    expect(await card(page).evaluate((el) => getComputedStyle(el).backgroundImage)).toContain('at 0% 0%');
  });
});

test.describe('the action card in both themes', () => {
  for (const theme of ['light', 'dark'] as const) {
    test(`takes the ${theme === 'dark' ? 'night' : 'day'}'s colours: the warm corner, the filled pills, the lines`, async ({ page }) => {
      await openCard(page, `?theme=${theme}`);
      const look = await page.evaluate(() => {
        const c = getComputedStyle(document.querySelector('#card')!);
        const pill = getComputedStyle(document.querySelector('#pill-filled')!);
        const root = getComputedStyle(document.documentElement);
        const value = getComputedStyle(document.querySelector('#value-long')!);
        return {
          glow: c.backgroundImage, border: c.borderTopColor, pillBg: pill.backgroundColor, pillFg: pill.color, ink: root.getPropertyValue('--ink').trim(),
          // ss-ui draws every <code> as a tinted chip, starlight by night; a panel's values stay plain.
          value: { bg: value.backgroundColor, padding: value.paddingLeft, color: value.color },
        };
      });
      expect(look.value.bg).toBe('rgba(0, 0, 0, 0)');
      expect(look.value.padding).toBe('0px');
      if (theme === 'light') {
        expect(look.glow).toContain('rgba(191, 107, 33, 0.12)'); // amber
        expect(look.border).toBe('rgba(29, 37, 40, 0.3)');
        expect(look.pillBg).toBe('rgb(29, 37, 40)');
        expect(look.pillFg).toBe('rgb(245, 236, 214)');
        expect(look.value.color).toBe('rgb(29, 37, 40)');
      } else {
        expect(look.glow).toContain('rgba(240, 178, 110, 0.1)'); // ember
        expect(look.border).toBe('rgba(168, 192, 255, 0.3)'); // starlight
        expect(look.pillBg).toBe('rgba(255, 255, 255, 0.92)');
        expect(look.pillFg).toBe('rgb(26, 26, 46)');
        expect(look.value.color).toBe('rgba(255, 255, 255, 0.92)');
      }
    });
  }

  test('a link pill keeps its colours by night when the OS chooses the theme, hovered too', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await openCard(page);
    const pill = page.locator('#pill-filled');
    const look = () => pill.evaluate((el) => ({ color: getComputedStyle(el).color, line: getComputedStyle(el).textDecorationLine }));
    expect(await look()).toEqual({ color: 'rgb(26, 26, 46)', line: 'none' });
    await pill.hover();
    expect(await look()).toEqual({ color: 'rgb(26, 26, 46)', line: 'none' });
  });
});

test.describe('pills', () => {
  test("keep clear of ss-ui's element-first button: no lift, glow, bevel, sweep ring or press-invert", async ({ page }) => {
    await openCard(page, '?theme=dark');
    for (const id of ['#pill-button', '#pill-primary-button']) {
      const pill = page.locator(id);
      await pill.hover();
      await page.mouse.down();
      const look = await pill.evaluate((el) => {
        const cs = getComputedStyle(el);
        return { filter: cs.filter, shadow: cs.boxShadow, image: cs.backgroundImage, radius: cs.borderRadius, ring: getComputedStyle(el, '::after').content };
      });
      await page.mouse.up();
      expect(look, id).toEqual({ filter: 'none', shadow: 'none', image: 'none', radius: '999px', ring: 'none' });
    }
    // The outline pill doesn't lift; the primary one does, a pixel, as biz's.
    await page.locator('#pill-button').hover();
    expect(await page.locator('#pill-button').evaluate((el) => getComputedStyle(el).transform)).toBe('none');
    await page.locator('#pill-primary-button').hover();
    await expect.poll(() => page.locator('#pill-primary-button').evaluate((el) => getComputedStyle(el).transform)).toBe('matrix(1, 0, 0, 1, 0, -1)');
  });

  test('the primary pill lights its binary-star rim on hover and on keyboard focus, and only then', async ({ page }) => {
    await openCard(page);
    const rim = () => toggle(page).evaluate((el) => getComputedStyle(el, '::before').opacity);
    await expect.poll(rim).toBe('0');
    await toggle(page).hover();
    await expect.poll(rim).toBe('1');
    await page.mouse.move(0, 0);
    await expect.poll(rim).toBe('0');
    await page.keyboard.press('Shift');
    await toggle(page).focus();
    await expect.poll(rim).toBe('1');
  });

  test('the off pill is an outline, dashed, and nothing to press', async ({ page }) => {
    await openCard(page);
    const off = page.locator('#pill-off');
    const look = await off.evaluate((el) => ({ style: getComputedStyle(el).borderTopStyle, bg: getComputedStyle(el).backgroundColor, cursor: getComputedStyle(el).cursor, tag: el.tagName }));
    expect(look).toEqual({ style: 'dashed', bg: 'rgba(0, 0, 0, 0)', cursor: 'default', tag: 'SPAN' });
  });

  test('motion: the rim stands still and nothing eases under reduced motion and in capture mode; full motion overrides the OS', async ({ page }) => {
    // The components' own CSS, without base/motion.css: an app may take them alone.
    const motion = () =>
      toggle(page).evaluate((el) => ({
        rim: getComputedStyle(el, '::before').animationName,
        chevron: getComputedStyle(el.querySelector('svg')!).transitionDuration,
        pill: getComputedStyle(el).transitionDuration,
      }));
    const still = { rim: 'none', chevron: '0s', pill: '0s' };
    await open(page, 'action-card-alone');
    await ready(page);
    expect(await motion()).toEqual({ rim: 'pill-spin', chevron: '0.3s', pill: '0.3s, 0.3s, 0.3s, 0.3s' });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, 'action-card-alone');
    expect(await motion()).toEqual(still);
    await open(page, 'action-card-alone', '?motion=full');
    expect((await motion()).rim).toBe('pill-spin');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await open(page, 'action-card-alone', '?motion=reduce');
    expect(await motion()).toEqual(still);
    await open(page, 'action-card-alone', '?shot');
    expect(await motion()).toEqual(still);
  });
});

test.describe('the action card without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('opens all the same, with the values as plain text to select and no Copy pills', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, 'action-card');
    await expect(panel(page)).toBeHidden();
    await openAll(page);
    await expect(inner(page).locator('#path-all')).toHaveText("import '@starlove/ui';");
    await expect(card(page).locator('button:visible')).toHaveCount(0);
    // Its value still selects whole: select-all is CSS.
    expect(await inner(page).locator('#path-all').evaluate((el) => getComputedStyle(el).userSelect)).toBe('all');
  });

  test('hides its Copy pills by its own CSS, without copy.css', async ({ page }) => {
    await open(page, 'action-card-alone');
    await openAll(page);
    await expect(inner(page).locator('#path-all')).toBeVisible();
    await expect(card(page).locator('button')).toBeHidden();
  });
});

test.describe('the action card, accessibility', () => {
  // axe writes inline styles while it measures contrast, which the fixtures' CSP blocks.
  test.use({ bypassCSP: true, allowProblems: [/404 \(Not Found\) \(.*\.css\)$/] });

  for (const theme of ['light', 'dark'] as const) {
    test(`passes axe closed and open, by ${theme === 'dark' ? 'night' : 'day'}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await openCard(page, `?theme=${theme}`);
      await expectNoAxeViolations(page);
      await openAll(page);
      await expectNoAxeViolations(page);
    });
  }
});

test.describe('the action card, contact sheet', () => {
  // Shots for review, not assertions: closed, open and all open, by day and
  // night, at a laptop's width and a phone's, in test-results/screens/.
  test('closed, open and all open, both themes, 1280 and 390 wide', async ({ page, browserName }, testInfo) => {
    test.skip(browserName !== 'chromium', 'one browser is enough for the shots');
    const dir = join(testInfo.project.outputDir, 'screens');
    for (const width of [1280, 390]) {
      for (const theme of ['light', 'dark'] as const) {
        // Tall enough to hold the card open in one frame: a stitched shot seams the fixed page background.
        await page.setViewportSize({ width, height: 1600 });
        await openCard(page, `?theme=${theme}&motion=reduce`);
        const shot = (state: string) => card(page).screenshot({ path: join(dir, `action-card-${width}-${theme}-${state}.png`), animations: 'disabled' });
        await shot('closed');
        await toggle(page).click();
        await page.mouse.move(0, 0);
        await shot('open');
        await inner(page).locator('summary').click();
        await page.mouse.move(0, 0);
        await shot('all-open');
      }
    }
  });
});
