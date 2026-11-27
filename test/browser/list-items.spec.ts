// The controls at their default (ss-ui 3.4.1): the shared list-item look for menus, lists and the
// select's open list, the current item's sweeping ring, priority and type pills in a menu, the
// disabled-attribute fault and sonner's close button. One fixture page (fixtures/list-items.html),
// served under the production CSP: every test fails on a console error, page error or CSP violation.
import type { Locator } from '@playwright/test';
import { expect, expectNoAxeViolations, open, test } from './helpers';
import { ringPositions, ringStyle, textContrast } from './controls-helpers';

const themes = ['light', 'dark'] as const;

// The fixture holds a native <select>; WebKit's own built-in shadow tree for it reports an inline
// style attribute to the page's CSP, with or without this library's CSS. helpers.ts allows that in
// WebKit alone and for a SELECT's own violation only (see select.spec.ts): anything else the CSP blocks
// still fails every test here.
test.use({ webkitSelectStyle: true });

// The problem check must still catch a real inline style attribute on a page element (the allowance
// above is for WebKit's own select alone). `test.fail()` passes only when the check below fails.
test('a real inline style attribute on a page element still fails the problem check', async ({ page }) => {
  test.fail();
  await open(page, 'list-items', '?theme=light');
  await page.evaluate(() => document.querySelector('main')!.setAttribute('style', 'margin: 0'));
  await page.waitForTimeout(200);
});

test.describe('data-disabled counts only when true', () => {
  for (const theme of themes) {
    test(`data-disabled="false" leaves a button enabled; empty and "true" disable it, ${theme}`, async ({ page }) => {
      await open(page, 'list-items', `?theme=${theme}`);
      const look = (id: string) => page.getByTestId(id).evaluate((e) => {
        const s = getComputedStyle(e);
        return { opacity: Number(s.opacity), pointer: s.pointerEvents, filter: s.filter };
      });
      expect(await look('data-disabled-false')).toEqual({ opacity: 1, pointer: 'auto', filter: 'none' });
      for (const id of ['data-disabled-empty', 'data-disabled-true']) {
        const off = await look(id);
        expect(off.opacity, id).toBeLessThan(1);
        expect(off.pointer, id).toBe('none');
      }
    });
  }

  test('with the OS in dark and no theme set, data-disabled="false" stays enabled', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await open(page, 'list-items');
    const s = await page.getByTestId('data-disabled-false').evaluate((e) => {
      const c = getComputedStyle(e);
      return { opacity: Number(c.opacity), filter: c.filter };
    });
    expect(s).toEqual({ opacity: 1, filter: 'none' });
  });
});

test.describe("sonner's close button", () => {
  const toasts = ['toast-success', 'toast-plain'];

  for (const theme of themes) {
    test(`is a small round X inside the toast's end edge, clear of the message, ${theme}`, async ({ page }) => {
      await open(page, 'list-items', `?theme=${theme}`);
      for (const id of toasts) {
        const toast = page.getByTestId(id);
        const g = await toast.evaluate((t) => {
          const b = t.querySelector('[data-close-button]') as HTMLElement;
          const content = t.querySelector('[data-content]') as HTMLElement;
          const tr = t.getBoundingClientRect();
          const br = b.getBoundingClientRect();
          // The message's own lines, not its box: a Range over the text.
          const range = document.createRange();
          range.selectNodeContents(content);
          const textRight = Math.max(...[...range.getClientRects()].map((r) => r.right));
          const s = getComputedStyle(b);
          return {
            w: br.width, h: br.height, radius: s.borderTopLeftRadius,
            endGap: tr.right - br.right, inside: br.left > tr.left && br.top >= tr.top && br.bottom <= tr.bottom,
            centre: Math.abs((br.top + br.bottom) / 2 - (tr.top + tr.bottom) / 2),
            clear: br.left - textRight, opacity: Number(s.opacity), pointer: s.pointerEvents,
            filter: s.filter, ring: getComputedStyle(b, '::after').content,
          };
        });
        expect(g.w, id).toBeCloseTo(24, 0);
        expect(g.h, `${id}: not the bare button's 39px`).toBeCloseTo(24, 0);
        expect(g.radius, id).toBe('50%');
        expect(g.inside, `${id}: inside the toast`).toBe(true);
        expect(g.endGap, `${id}: near the end edge`).toBeGreaterThan(4);
        expect(g.endGap, `${id}: near the end edge`).toBeLessThan(20);
        expect(g.centre, `${id}: centred on the toast's height`).toBeLessThan(1.5);
        expect(g.clear, `${id}: the message stops before the button`).toBeGreaterThanOrEqual(0);
        expect(g.opacity, `${id}: shown at rest`).toBeGreaterThan(0.5);
        expect(g.pointer, id).toBe('auto');
        expect(g.filter, id).toBe('none');
        expect(g.ring, `${id}: no sweep ring`).toBe('none');
      }
    });

    test(`takes the click and closes its toast, ${theme}`, async ({ page }) => {
      await open(page, 'list-items', `?theme=${theme}`);
      const toast = page.getByTestId('toast-plain');
      // A real click: Playwright refuses an element that takes no pointer events.
      await toast.locator('[data-close-button]').click({ timeout: 3_000 });
      await expect(toast).toHaveCount(0);
      await expect(page.getByTestId('toast-success')).toHaveCount(1);
    });
  }

  test('keeps its toast\'s padding against sonner\'s own sheet, linked after the library', async ({ page }) => {
    await open(page, 'list-items', '?theme=light');
    const pad = await page.getByTestId('toast-plain').evaluate((t) => {
      const s = getComputedStyle(t);
      return { end: parseFloat(s.paddingRight), start: parseFloat(s.paddingLeft), radius: s.borderTopLeftRadius };
    });
    expect(pad.end).toBeGreaterThan(40);
    expect(pad.start).toBeCloseTo(16, 0);
    expect(pad.radius).toBe('14px');
  });

  test('the toast follows the page into dark, whatever the toaster says', async ({ page }) => {
    await open(page, 'list-items', '?theme=dark');
    // The fixture's toaster follows the page (data-sonner-theme="dark"); force it back to sonner's
    // default light to prove the page's theme still wins.
    await page.locator('[data-sonner-toaster]').evaluate((t) => t.setAttribute('data-sonner-theme', 'light'));
    const fill = await page.getByTestId('toast-plain').evaluate((t) => getComputedStyle(t).backgroundColor);
    expect(fill).not.toMatch(/rgb\(255, 255, 255\)/);
    const [r, g, b] = fill.match(/[\d.]+/g)!.map(Number);
    expect(r + g + b, `dark fill, got ${fill}`).toBeLessThan(200);
  });
});

/** A row's look, as computed. */
const look = (el: Locator) => el.evaluate((e) => {
  const s = getComputedStyle(e);
  return {
    bg: s.backgroundColor, color: s.color, radius: s.borderTopLeftRadius, padBlock: s.paddingTop, padInline: s.paddingLeft,
    minH: s.minHeight, size: s.fontSize, weight: s.fontWeight, transform: s.transform, filter: s.filter,
    shadow: s.boxShadow, opacity: Number(s.opacity), borderStart: s.borderLeftWidth, borderEnd: s.borderRightWidth,
  };
});
/** A custom property as the page resolves it on an element, as a colour. */
const tokenColour = (el: Locator, name: string) => el.evaluate((e, n) => {
  const probe = document.createElement('i');
  probe.style.color = `var(${n})`;
  e.append(probe);
  const c = getComputedStyle(probe).color;
  probe.remove();
  return c;
}, name);

test.describe('buttons', () => {
  for (const theme of themes) {
    test(`the bare button keeps the control radius; the icon variant is the one round button, ${theme}`, async ({ page }) => {
      await open(page, 'list-items', `?theme=${theme}`);
      const look = (id: string) => page.getByTestId(id).evaluate((e) => {
        const s = getComputedStyle(e);
        const probe = document.createElement('div');
        probe.style.borderRadius = 'var(--radius-control)';
        document.body.append(probe);
        const control = getComputedStyle(probe).borderRadius;
        probe.remove();
        const r = e.getBoundingClientRect();
        return {
          radius: s.borderTopLeftRadius,
          control,
          w: Math.round(r.width * 10) / 10,
          h: Math.round(r.height * 10) / 10,
          ring: getComputedStyle(e, '::after').content,
        };
      });
      for (const id of ['btn-bare', 'btn-primary']) {
        const b = await look(id);
        expect(b.radius, `${id}: not a pill`).toBe(b.control);
      }
      const icon = await look('btn-icon');
      expect(parseFloat(icon.radius), 'round').toBeGreaterThanOrEqual(icon.w / 2);
      expect(icon.w, 'a circle').toBe(icon.h);
      expect(icon.w, 'a target of 24px or more (WCAG 2.5.8)').toBeGreaterThanOrEqual(24);
      expect(icon.ring, 'no sweep ring on an icon button').toBe('none');
      await page.getByTestId('btn-icon').hover();
      const hovered = await page.getByTestId('btn-icon').evaluate((e) => getComputedStyle(e).transform);
      expect(hovered, 'no lift under the pointer').toBe('none');
    });
  }
});

test.describe('one list-item look', () => {
  for (const theme of themes) {
    test(`menus, search hits and the select's options share the row: size, padding, radius, states, ${theme}`, async ({ page }) => {
      await open(page, 'list-items', `?theme=${theme}`);
      const menuRow = page.getByTestId('cm-rename');
      const row = await look(menuRow);
      // The select's options (where CSS draws the open list) are the same row.
      if (await page.evaluate(() => CSS.supports('appearance', 'base-select'))) {
        const option = await look(page.getByTestId('select').locator('option').first());
        for (const k of ['radius', 'padBlock', 'padInline', 'minH', 'size'] as const) expect(option[k], `option ${k}`).toBe(row[k]);
      }
      // Hover is the same tint on every kind of row; the search hit keeps its own padding and radius
      // through its tokens.
      const hover = await tokenColour(menuRow, '--accent-hover');
      const active = await tokenColour(menuRow, '--accent-active');
      for (const id of ['cm-rename', 'hit-plain']) {
        await page.getByTestId(id).hover();
        // The tint eases in over 140ms.
        await expect.poll(async () => (await look(page.getByTestId(id))).bg, `${id} hover`).toBe(hover);
      }
      expect((await look(page.getByTestId('cm-active'))).bg, 'keyboard-active row').toBe(active);
      expect((await look(page.getByTestId('hit-active'))).bg, 'keyboard-active hit').toBe(active);
      const hit = await look(page.getByTestId('hit-plain'));
      expect(hit.radius).toBe('0px');
    });

    test(`a row that is a <button> takes none of the element-first button's look, ${theme}`, async ({ page }) => {
      await open(page, 'list-items', `?theme=${theme}`);
      const row = page.getByTestId('cm-rename');
      for (const state of ['rest', 'hover', 'press'] as const) {
        if (state === 'hover') await row.hover();
        if (state === 'press') { await row.hover(); await page.mouse.down(); }
        const l = await look(row);
        expect(l.transform, state).toBe('none');
        expect(l.filter, state).toBe('none');
        expect(l.shadow, state).toBe('none');
        expect(l.weight, state).toBe('400');
        expect(parseFloat(l.minH), `${state}: not the button's 2.45rem`).toBeLessThan(39);
        const ring = await ringStyle(row);
        expect(ring.content === 'none' || ring.opacity === 0, `${state}: no hover ring on a row`).toBe(true);
        if (state === 'press') await page.mouse.up();
      }
    });

    test(`disabled and danger rows, ${theme}`, async ({ page }) => {
      await open(page, 'list-items', `?theme=${theme}`);
      expect((await look(page.getByTestId('cm-disabled'))).opacity).toBeLessThan(1);
      const danger = page.getByTestId('cm-danger');
      expect((await look(danger)).color).toBe(await tokenColour(danger, '--danger'));
      // The disabled current item keeps its colours: its pill reads as on the card.
      expect((await look(page.getByTestId('prio-med'))).opacity).toBe(1);
    });

    test(`checkable rows keep a check column, the mark only on the checked one, ${theme}`, async ({ page }) => {
      await open(page, 'list-items', `?theme=${theme}`);
      const col = (id: string) => page.getByTestId(id).evaluate((e) => {
        const b = getComputedStyle(e, '::before');
        const pill = e.querySelector('span')!.getBoundingClientRect();
        return { content: b.content, width: b.width, em: getComputedStyle(e).fontSize, labelX: Math.round(pill.left) };
      });
      const checked = await col('type-feature');
      const unchecked = await col('type-epic');
      expect(checked.content).toMatch(/✓|\\2713/);
      expect(unchecked.content).toBe('""');
      expect(checked.width).toBe(unchecked.width);
      expect(parseFloat(checked.width), 'the column is 1em wide: the mark has room and the label is clear of it')
        .toBeCloseTo(parseFloat(checked.em), 1);
      expect(checked.labelX, 'labels line up').toBe(unchecked.labelX);
    });
  }
});

// A current row with no check wears the ring; one that shows its check doesn't, since the check and
// the row's tint already say "this one" (Bruce, 2026-11-25: "just the check + background color is
// fine", of a context menu's Move to, Priority and Type).
test.describe('a current row with no check wears the ring', () => {
  const current = ['list-current', 'mf-current', 'hit-current'];
  const checkedCurrent = ['type-feature', 'prio-med'];

  for (const theme of themes) {
    test(`always on and sweeping on every kind of row, never a left border, ${theme}`, async ({ page }) => {
      await open(page, 'list-items', `?theme=${theme}`);
      for (const id of current) {
        const row = page.getByTestId(id);
        const ring = await ringStyle(row);
        expect(ring.opacity, `${id}: shown at rest`).toBe(1);
        expect(ring.animation, id).toBe('arc-sweep');
        expect(ring.image, id).toContain('linear-gradient');
        expect(ring.inset, `${id}: inside the row's edge`).toBe('0px');
        const l = await look(row);
        expect(l.borderStart, `${id}: no left-border accent`).toBe(l.borderEnd);
        const shadow = await row.evaluate((e) => getComputedStyle(e).boxShadow);
        // A bezel chip (the board menu's row) may keep an inset edge all round; a one-sided inset
        // shadow is the left-border accent drawn another way.
        const insets = shadow.replace(/(rgba?|color)\([^)]*\)/g, '').split(',')
          .filter((c) => /inset/.test(c)).map((c) => (c.match(/-?[\d.]+px/g) || []).map(parseFloat));
        for (const [x, y] of insets) expect([x, y], `${id}: no one-sided inset shadow (a left-border accent)`).toEqual([0, 0]);
        const seen = await ringPositions(row, '::after', 3, 600);
        expect(new Set(seen).size, `${id} sweeps: ${seen.join(' | ')}`).toBeGreaterThan(1);
      }
      // Rows that aren't current have none.
      for (const id of ['type-epic', 'list-other', 'mf-other', 'hit-plain']) {
        const ring = await ringStyle(page.getByTestId(id));
        expect(ring.content === 'none' || ring.opacity === 0, id).toBe(true);
      }
    });
  }

  for (const theme of themes) {
    test(`a current row that shows its check wears no ring: the check and the tint mark it, ${theme}`, async ({ page }) => {
      await open(page, 'list-items', `?theme=${theme}`);
      const resting = await look(page.getByTestId('type-epic'));
      for (const id of checkedCurrent) {
        const row = page.getByTestId(id);
        const ring = await ringStyle(row);
        expect(ring.content === 'none' || ring.opacity === 0, `${id}: no ring`).toBe(true);
        const check = await row.evaluate((e) => getComputedStyle(e, '::before').content);
        expect(check, `${id}: its check shows`).toContain('\u2713');
        const l = await look(row);
        expect(l.bg, `${id}: the current row's tint`).not.toBe(resting.bg);
        expect(l.borderStart, `${id}: no left-border accent`).toBe(l.borderEnd);
      }
    });
  }

  for (const theme of themes) {
    test(`the ring is the button's arc ring: its colours, width and keyframes, ${theme}`, async ({ page }) => {
      await open(page, 'list-items', `?theme=${theme}`);
      const arc = (el: Locator) => el.evaluate((e) => {
        const s = getComputedStyle(e);
        return ['--arc-c0', '--arc-c1', '--arc-c2', '--arc-angle', '--arc-duration'].map((n) => s.getPropertyValue(n).trim());
      });
      expect(await arc(page.getByTestId('list-current'))).toEqual(await arc(page.getByTestId('data-disabled-false')));
    });
  }

  for (const how of ['os', 'attribute', 'shot'] as const) {
    test(`shows and holds still under reduced motion (${how})`, async ({ page }) => {
      if (how === 'os') await page.emulateMedia({ reducedMotion: 'reduce' });
      // An app that imports the component without base/motion.css: the ring's own rules must stop it.
      await page.route('**/base/motion.css', (r) => r.fulfill({ contentType: 'text/css', body: '' }));
      await open(page, 'list-items', how === 'attribute' ? '?motion=reduce' : how === 'shot' ? '?shot' : '');
      for (const id of current) {
        const row = page.getByTestId(id);
        const ring = await ringStyle(row);
        expect(ring.opacity, id).toBe(1);
        expect(ring.animation, `${id}: animation none, not a short duration`).toBe('none');
        const seen = await ringPositions(row, '::after', 3, 600);
        expect(new Set(seen).size, `${id}: ${seen.join(' | ')}`).toBe(1);
      }
    });
  }

  test('data-motion="full" keeps it sweeping when the OS asks for less', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, 'list-items', '?motion=full');
    const row = page.getByTestId('list-current');
    expect((await ringStyle(row)).animation).toBe('arc-sweep');
  });

  test('forced colours mark it with an outline', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await open(page, 'list-items', '?theme=dark');
    for (const id of [...current, ...checkedCurrent]) {
      const o = await page.getByTestId(id).evaluate((e) => {
        const s = getComputedStyle(e);
        return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) };
      });
      expect(o.style, id).toBe('solid');
      expect(o.width, `${id}: drawn`).toBeGreaterThan(0);
    }
  });
});

test.describe('categorical pills read 4.5:1', () => {
  const menuPills = ['prio-maybe', 'prio-low', 'prio-med', 'prio-high', 'type-epic', 'type-feature', 'type-task', 'type-bug'];

  for (const theme of themes) {
    test(`in the menu at rest and under the pointer, and on the card, ${theme}`, async ({ page }) => {
      test.slow(); // twenty-odd pills, each hovered and measured: WebKit on a shared host needs the room
      await open(page, 'list-items', `?theme=${theme}`);
      const fails: string[] = [];
      for (const id of menuPills) {
        const pill = page.getByTestId(id).locator('span').first();
        const rest = await textContrast(pill);
        // A disabled row takes no pointer (pointer-events: none), so it has no hover to measure.
        const disabled = (await page.getByTestId(id).getAttribute('aria-disabled')) === 'true';
        let hover = rest;
        if (!disabled) {
          await page.getByTestId(id).hover();
          await page.waitForTimeout(200);
          hover = await textContrast(pill);
          await page.mouse.move(0, 0);
        }
        for (const [state, c] of [['rest', rest], ['hover', hover]] as const) {
          if (c.ratio < 4.5) fails.push(`${id} ${state}: ${c.ratio} (${c.fg} on ${c.bg})`);
        }
      }
      const card = page.getByTestId('card').locator('.priority-pill:not([data-variant="urgent"]), .type-pill, .card-type-id');
      for (let i = 0; i < await card.count(); i++) {
        const rest = await textContrast(card.nth(i));
        await card.nth(i).hover();
        await page.waitForTimeout(200);
        const hover = await textContrast(card.nth(i));
        await page.mouse.move(0, 0);
        for (const [state, c] of [['rest', rest], ['hover', hover]] as const) {
          if (c.ratio < 4.5) fails.push(`card pill ${i} ${state}: ${c.ratio} (${c.fg} on ${c.bg})`);
        }
      }
      expect(fails).toEqual([]);
    });

    test(`one pill ink: a pill's text is the same on the card and in the menu, ${theme}`, async ({ page }) => {
      await open(page, 'list-items', `?theme=${theme}`);
      const ink = (l: Locator) => l.evaluate((e) => getComputedStyle(e).color);
      for (const v of ['maybe', 'low', 'med', 'high']) {
        expect(await ink(page.getByTestId(`prio-${v}`).locator('.priority-pill')), v)
          .toBe(await ink(page.getByTestId('card').locator(`.priority-pill[data-variant="${v}"]`).first()));
      }
      for (const v of ['epic', 'feature', 'task', 'bug']) {
        expect(await ink(page.getByTestId(`type-${v}`).locator('.type-pill')), v)
          .toBe(await ink(page.getByTestId('card').locator(`.type-pill[data-variant="${v}"]`)));
      }
    });
  }

  for (const theme of themes) {
    test(`an app's own type-pill variant keeps the pill's own ink, never its parent's, ${theme}`, async ({ page }) => {
      await open(page, 'list-items', `?theme=${theme}`);
      const ink = (id: string) => page.getByTestId(id).evaluate((e) => getComputedStyle(e).color);
      const parent = await ink('app-pills');
      // The parent's ink is what an unscoped rule would hand on (a colour the variant cannot resolve).
      expect.soft(await ink('pill-plain'), 'a pill with no variant is not its parent\'s ink').not.toBe(parent);
      expect.soft(await ink('pill-spike'), 'an unknown variant reads as a pill with none').toBe(await ink('pill-plain'));
      // An app that colours its own variant with a plain class keeps that colour.
      expect.soft(await ink('pill-mine')).toBe('rgb(1, 90, 60)');
      // And the library's own variants still take their hue's ink.
      expect(await ink('pill-spike')).not.toBe(await page.getByTestId('card').locator('.type-pill[data-variant="epic"]').evaluate((e) => getComputedStyle(e).color));
    });
  }

  test("every pill's ink is its hue at the theme's one pill-ink lightness", async ({ page }) => {
    for (const theme of themes) {
      await open(page, 'list-items', `?theme=${theme}`);
      const lightness = await page.evaluate(() => {
        const token = Number(getComputedStyle(document.documentElement).getPropertyValue('--pill-ink-lightness'));
        const pills = [...document.querySelectorAll('[data-testid="card"] :is(.priority-pill:not([data-variant="urgent"]), .type-pill, .card-type-id)')];
        return { token, inks: pills.map((p) => getComputedStyle(p).color) };
      });
      expect(lightness.token, theme).toBeGreaterThan(0);
      for (const c of lightness.inks) {
        const l = Number(c.match(/oklch\(([\d.]+)/)?.[1]);
        expect(l, `${theme}: ${c}`).toBeCloseTo(lightness.token, 2);
      }
    }
  });
});

test.describe('axe', () => {
  test.use({ bypassCSP: true });
  for (const theme of themes) {
    test(`the page passes axe, ${theme}`, async ({ page }) => {
      await open(page, 'list-items', `?theme=${theme}`);
      await expectNoAxeViolations(page);
    });
  }
});
