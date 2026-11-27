// The select (components/input): styled at the element, no class to opt into. Its chevron is CSS on
// a token, so it shows on a page whose CSP allows no data: images (the fixture is served under
// img-src 'self', and the helpers fail a test on any CSP violation); one chevron, inset from the
// edge (mirrored right to left); list boxes take none; the select wears the input's chrome in both
// themes; where the browser lets CSS draw the open list (appearance: base-select), it opens on the
// menus' surface with the shared list-item rows, the chosen option marked by its check and tint (no
// ring: a row that shows its check needs none); forced colours give
// it back the system's arrow; axe passes in both themes, open and closed.
import type { Locator, Page } from '@playwright/test';
import { expect, expectNoAxeViolations, open, test } from './helpers';

// WebKit's own <select> (its built-in shadow tree) reports an inline style attribute to the page's CSP on
// load, with or without this library's CSS (checked against the 3.4.1 input.css). helpers.ts allows that
// in WebKit alone, and only a `style-src-attr` violation whose target is a SELECT (with the console error
// WebKit logs for it): an inline style anywhere else, or an image the CSP blocks (a data: chevron), still
// fails every test here.
test.use({ webkitSelectStyle: true });

// The problem check must still catch a real inline style attribute on a page element (the allowance
// above is for WebKit's own select alone). `test.fail()` passes only when the check below fails.
test('a real inline style attribute on a page element still fails the problem check', async ({ page }) => {
  test.fail();
  await open(page, 'select-strict', '?theme=light');
  await page.evaluate(() => document.querySelector('main')!.setAttribute('style', 'margin: 0'));
  await page.waitForTimeout(200);
});

const themes = ['light', 'dark'] as const;
const dropdowns = ['#month', '#day', '#rtl', '#priority'];

const baseSelect = (page: Page) => page.evaluate(() => CSS.supports('appearance', 'base-select'));

/** The closed field's chevron as styled: its own layer (::picker-icon) or the select's background. */
const chevron = (sel: Locator) => sel.evaluate((e) => {
  const s = getComputedStyle(e);
  const icon = getComputedStyle(e, '::picker-icon');
  return {
    appearance: s.appearance,
    selectImage: s.backgroundImage,
    iconImage: icon.backgroundImage,
    padEnd: s.paddingInlineEnd,
  };
});

for (const theme of themes) {
  test(`every dropdown gets the chevron without a class, CSS only, so the page loads clean under img-src 'self', ${theme}`, async ({ page }) => {
    await open(page, 'select-strict', `?theme=${theme}`);
    const styled = await baseSelect(page);
    for (const id of dropdowns) {
      const c = await chevron(page.locator(id));
      expect(`${c.selectImage} ${c.iconImage}`, id).not.toContain('url(');
      if (styled) {
        expect(c.appearance, id).toBe('base-select');
        expect(c.iconImage, `${id}: the chevron is the picker icon's two strokes`).toMatch(/linear-gradient.*linear-gradient/);
        expect(c.selectImage, `${id}: and only there: one chevron`).toBe('none');
      } else {
        expect(c.appearance, id).toBe('none');
        expect(c.selectImage, id).toMatch(/linear-gradient.*linear-gradient/);
      }
    }
  });

  test(`a select wears the input's chrome beside it, ${theme}`, async ({ page }) => {
    await open(page, 'select-strict', `?theme=${theme}`);
    const chrome = (id: string) => page.locator(id).evaluate((e) => {
      const s = getComputedStyle(e);
      return { fill: s.backgroundColor, edge: s.borderTopColor, radius: s.borderTopLeftRadius, size: s.fontSize };
    });
    expect(await chrome('#month')).toEqual(await chrome('#year'));
  });

  test(`a select is as tall as the input beside it, its chevron at the middle of that height, ${theme}`, async ({ page }) => {
    await open(page, 'select-strict', `?theme=${theme}`);
    const box = (id: string) => page.locator(id).evaluate((e) => {
      const s = getComputedStyle(e);
      return { height: e.getBoundingClientRect().height, align: s.alignItems, appearance: s.appearance };
    });
    const select = await box('#month');
    const input = await box('#year');
    // A fraction of a pixel is rounding; the 3.4.1 base-select line-height made it four pixels.
    expect(Math.abs(select.height - input.height), 'one control height in a form').toBeLessThan(1);
    // Where the select is a flex box (base-select) the chevron is centred in it, not stretched to the top.
    if (select.appearance === 'base-select') expect(select.align).toBe('center');
  });

  test(`a select inside a bold label keeps the input's weight, ${theme}`, async ({ page }) => {
    await open(page, 'select-strict', `?theme=${theme}`);
    const weight = (sel: string) => page.locator(sel).evaluate((e) => getComputedStyle(e).fontWeight);
    // The precondition: the label is bold, so the select could inherit it.
    expect(Number(await page.locator('label.wrap').evaluate((e) => getComputedStyle(e).fontWeight))).toBeGreaterThan(500);
    expect(await weight('#inlabel'), 'the select beside the input, not the label').toBe(await weight('#year'));
    expect(await page.locator('#inlabel').evaluate((e) => getComputedStyle((e as HTMLSelectElement).options[0]).fontWeight), 'and its options').toBe('400');
  });

  test(`markup that still carries select-chevron-field looks the same as a bare select, ${theme}`, async ({ page }) => {
    await open(page, 'select-strict', `?theme=${theme}`);
    const look = (id: string) => page.locator(id).evaluate((e) => {
      const s = getComputedStyle(e);
      const i = getComputedStyle(e, '::picker-icon');
      return [s.appearance, s.backgroundImage, s.backgroundColor, s.padding, s.borderRadius, i.content, i.backgroundImage, i.width];
    });
    expect(await look('#day')).toEqual(await look('#month'));
  });

  test(`a list box (multiple, or size above 1) shows its rows and no chevron, ${theme}`, async ({ page }) => {
    await open(page, 'select-strict', `?theme=${theme}`);
    const inputPad = await page.locator('#year').evaluate((e) => getComputedStyle(e).paddingInlineEnd);
    for (const id of ['#boards', '#lanes']) {
      const c = await chevron(page.locator(id));
      expect(c.selectImage, id).toBe('none');
      expect(c.appearance, id).not.toBe('base-select');
      expect(c.padEnd, `${id}: no room kept for a chevron`).toBe(inputPad);
    }
  });
}

/** An app's own stylesheet, adopted after the library's (adopted sheets come last in the cascade;
 *  the fixture's CSP blocks a <style> element). */
const adoptAppSheet = (page: Page, css: string) => page.addInitScript((text) => {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(text);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
}, css);

test.describe("an app's option rules and the list boxes", () => {
  // An app's rule at the element's own weight: (0,0,2). The library's option rows sit at zero.
  const appRule = 'select option { font-size: 16px; padding: 2px 4px; font-weight: 700; }';

  for (const id of ['#month', '#boards', '#lanes']) {
    test(`an app's own select option rule wins over the library's, on ${id}`, async ({ page }) => {
      await adoptAppSheet(page, appRule);
      await open(page, 'select-strict', '?theme=light');
      const rows = await page.locator(id).evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => {
        const s = getComputedStyle(o);
        return { size: s.fontSize, pad: s.paddingTop, weight: s.fontWeight };
      }));
      expect(rows.length).toBeGreaterThan(1);
      for (const r of rows) expect(r).toEqual({ size: '16px', pad: '2px', weight: '700' });
    });
  }

  test('where the browser cannot draw the open list (no base-select), the options get no row look', async ({ page }) => {
    // Stand in for Firefox, Chrome before 135 and Safari before 27: the library's stylesheets with
    // the support query failing. Their dropdown opens the system's popup, which draws its own rows.
    await page.route('**/packages/css/src/**/*.css', async (route) => {
      const res = await route.fetch();
      const css = (await res.text()).replaceAll('@supports (appearance: base-select)', '@supports (appearance: base-select-unsupported)');
      await route.fulfill({ response: res, body: css });
    });
    await open(page, 'select-strict', '?theme=light');
    const month = page.locator('#month');
    expect(await month.evaluate((e) => getComputedStyle(e).appearance), 'the stand-in took: no base-select closed field').toBe('none');
    const row = await month.evaluate((e) => {
      const s = getComputedStyle((e as HTMLSelectElement).options[1]);
      return { display: s.display, radius: s.borderTopLeftRadius, padBlock: s.paddingTop };
    });
    expect(row.display, 'not the menu row\'s flex box').not.toBe('flex');
    expect(row.radius).toBe('0px');
    expect(row.padBlock, 'not the menu row\'s padding (0.5rem)').not.toBe('8px');
  });

  // An app with its own design takes components/input alone, never the tokens (starscape.biz,
  // starscape.app): its page names its own ink, line, input surface and paper, nothing of the select's
  // or the menus'. The select's own measures fall back to the library's defaults, so it keeps one
  // chevron at the end, the room for it, and an open list on the app's opaque paper; where the browser
  // can't draw the list, the two strokes keep their size and place.
  for (const engine of ['base-select', 'stand-in'] as const) {
    test(`a select with components/input alone keeps its chevron, its end padding and an opaque list (${engine})`, async ({ page }) => {
      if (engine === 'stand-in') {
        await page.route('**/packages/css/src/**/*.css', async (route) => {
          const res = await route.fetch();
          const css = (await res.text()).replaceAll('@supports (appearance: base-select)', '@supports (appearance: base-select-unsupported)');
          await route.fulfill({ response: res, body: css });
        });
      }
      await open(page, 'select-alone-strict');
      const topic = page.locator('#topic');
      const styled = engine === 'base-select' && (await baseSelect(page));
      test.skip(engine === 'base-select' && !styled, 'this engine has no base-select: the stand-in covers it');
      const c = await topic.evaluate((e) => {
        const s = getComputedStyle(e);
        const icon = getComputedStyle(e, '::picker-icon');
        return { appearance: s.appearance, padEnd: parseFloat(s.paddingInlineEnd), size: s.backgroundSize, position: s.backgroundPosition, iconW: parseFloat(icon.width), iconImage: icon.backgroundImage };
      });
      expect(c.padEnd, 'the room for the chevron (pad, chevron, pad)').toBeCloseTo(29.6, 1);
      if (styled) {
        expect(c.appearance).toBe('base-select');
        expect(c.iconW, 'the picker icon keeps its size').toBe(12);
        expect(c.iconImage).toMatch(/linear-gradient.*linear-gradient/);
        await topic.click({ force: true });
        const list = await topic.evaluate((e) => getComputedStyle(e, '::picker(select)').backgroundColor);
        expect(list, "the open list is the app's paper, opaque, over the page's text").toBe('rgb(250, 248, 240)');
        await page.keyboard.press('ArrowDown');
        const active = await page.evaluate(() => {
          const a = document.activeElement as HTMLElement;
          return { tag: a.tagName, bg: getComputedStyle(a).backgroundColor };
        });
        expect(active.tag, 'the keyboard moved into the list').toBe('OPTION');
        expect(active.bg, "the keyboard's row is tinted, so it shows where it is").not.toBe('rgba(0, 0, 0, 0)');
        await page.keyboard.press('Escape');
      } else {
        expect(c.appearance, 'the stand-in took: no base-select closed field').toBe('none');
        // WebKit writes two equal layers' sizes once.
        expect(c.size, 'each stroke half the chevron').toMatch(/^6px 6px(, 6px 6px)?$/);
        expect(c.position, 'the strokes at the end, inset').not.toMatch(/^0%/);
      }
    });
  }

  for (const theme of themes) {
    test(`a list box keeps the system's rows: no row look, no ring on the selected options, ${theme}`, async ({ page }) => {
      await open(page, 'select-strict', `?theme=${theme}`);
      for (const id of ['#boards', '#lanes']) {
        const rows = await page.locator(id).evaluate((e) => {
          const font = parseFloat(getComputedStyle(e).fontSize);
          return [...(e as HTMLSelectElement).options].map((o) => {
            const s = getComputedStyle(o);
            const ring = getComputedStyle(o, '::after');
            return {
              selected: o.selected, display: s.display, position: s.position, radius: s.borderTopLeftRadius,
              height: o.getBoundingClientRect().height / font,
              ring: ring.content !== 'none',
            };
          });
        });
        expect(rows.some((r) => r.selected), `${id}: a selected option to look at`).toBe(true);
        for (const r of rows) {
          expect.soft(r.display, `${id}: not the menu row's flex box`).not.toBe('flex');
          expect.soft(r.radius, `${id}: no rounded row`).toBe('0px');
          expect.soft(r.position, `${id}: not the ring's positioned box`).not.toBe('relative');
          // The system row is about 1.3em tall; the menus' row (min 2.25rem) made it twice that.
          expect.soft(r.height, `${id}: the system row's height`).toBeLessThan(2);
          expect.soft(r.ring, `${id}: no sweeping ring on a selected option (${r.selected})`).toBe(false);
        }
      }
    });
  }
});

test('forced colours give the select back its system arrow', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await open(page, 'select-strict', '?theme=dark');
  const style = await page.locator('#month').evaluate((e) => {
    const s = getComputedStyle(e);
    const probe = document.createElement('div');
    probe.style.width = 'var(--select-chevron-pad-x)';
    e.parentElement!.append(probe);
    const pad = probe.getBoundingClientRect().width;
    probe.remove();
    return { appearance: s.appearance, image: s.backgroundImage, padEnd: parseFloat(s.paddingInlineEnd), pad };
  });
  expect({ appearance: style.appearance, image: style.image }).toEqual({ appearance: 'auto', image: 'none' });
  // The painted chevron's room (its width and both insets) is given back: the system draws its own
  // arrow, so the field keeps only the token's inset, not a wide empty gap beside it.
  expect(style.padEnd, 'the end padding is the token, not the painted chevron\'s room').toBeCloseTo(style.pad, 1);
});

test.describe('the open list', () => {
  test.beforeEach(async ({ page }) => {
    await open(page, 'select-strict', '?theme=light');
    test.skip(!(await baseSelect(page)), 'this engine draws its own list (no appearance: base-select)');
  });

  for (const theme of themes) {
    test(`opens on the menus' opaque surface, its chevron turned, ${theme}`, async ({ page }) => {
      await open(page, 'select-strict', `?theme=${theme}`);
      const month = page.locator('#month');
      const shut = await month.evaluate((e) => getComputedStyle(e, '::picker-icon').rotate);
      await month.click();
      await expect.poll(() => month.evaluate((e) => e.matches(':open'))).toBe(true);
      const picker = await month.evaluate((e) => {
        const p = getComputedStyle(e, '::picker(select)');
        return { fill: p.backgroundColor, radius: p.borderTopLeftRadius, shadow: p.boxShadow, pad: p.paddingTop };
      });
      expect(picker.fill, 'opaque: the list covers text').toMatch(/^rgb\(/);
      expect(picker.radius).toBe('12px');
      expect(picker.shadow).not.toBe('none');
      expect(parseFloat(picker.pad)).toBeGreaterThan(4);
      expect(shut).not.toBe('180deg');
      // It turns over 160ms.
      await expect.poll(() => month.evaluate((e) => getComputedStyle(e, '::picker-icon').rotate)).toBe('180deg');
    });

    test(`options are list items: the chosen one shows its check and the tint, and none wears the ring, ${theme}`, async ({ page }) => {
      await open(page, 'select-strict', `?theme=${theme}`);
      const month = page.locator('#month');
      await month.selectOption('6');
      await month.click();
      const rows = await month.evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => {
        const s = getComputedStyle(o);
        const a = getComputedStyle(o, '::after');
        const c = getComputedStyle(o, '::checkmark');
        return { checked: o.selected, radius: s.borderTopLeftRadius, minH: parseFloat(s.minHeight),
          ring: a.content !== 'none' && Number(a.opacity) > 0, bg: s.backgroundColor,
          check: c.visibility, checkW: c.width };
      }));
      for (const r of rows) {
        expect(r.radius).toBe('10px');
        expect(r.minH).toBeGreaterThanOrEqual(32);
        expect(r.ring, `no ring on any option (${r.checked ? 'the chosen one' : 'another'})`).toBe(false);
      }
      const chosen = rows.find((r) => r.checked)!;
      expect(chosen.check).toBe('visible');
      expect(chosen.bg, 'the chosen option is tinted').not.toBe(rows.find((r) => !r.checked)!.bg);
      // Every row keeps the check column, so labels line up.
      expect(new Set(rows.map((r) => r.checkW)).size).toBe(1);
    });

  }

  test('under reduced motion the chevron turns without moving', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, 'select-strict', '?theme=dark');
    const month = page.locator('#month');
    await month.click();
    expect(await month.evaluate((e) => getComputedStyle(e, '::picker-icon').transitionDuration)).toBe('0s');
  });

  test('the keyboard opens the list and chooses', async ({ page }) => {
    const month = page.locator('#month');
    await month.focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => month.evaluate((e) => e.matches(':open'))).toBe(true);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect.poll(() => month.evaluate((e) => e.matches(':open'))).toBe(false);
    await expect(month).toHaveValue('6');
  });

  test("options hold their pills, in the pills' own colours", async ({ page }) => {
    const priority = page.locator('#priority');
    await priority.click();
    const pills = await priority.locator('option .priority-pill').evaluateAll((ps) => ps.map((p) => {
      const s = getComputedStyle(p);
      return { bg: s.backgroundColor, color: s.color, shown: p.getBoundingClientRect().width > 0 };
    }));
    expect(pills).toHaveLength(4);
    for (const p of pills) {
      expect(p.shown).toBe(true);
      expect(p.bg).not.toBe('rgba(0, 0, 0, 0)');
    }
    expect(new Set(pills.map((p) => p.color)).size, 'each priority its own ink').toBe(4);
  });
});

// A screenshot puts a style element in the page, which WebKit reports to the CSP: pixels and axe
// (which measures contrast with inline styles) run without it.
test.describe('pixels and axe', () => {
  test.use({ bypassCSP: true });

  /** The chevron's painted box in CSS px from each edge of the select: the select drawn with its text
   *  hidden, against the same with the chevron hidden too. */
  async function chevronBox(page: Page, id: string) {
    const sel = page.locator(id);
    await sel.evaluate((e) => e.classList.add('measure'));
    const drawn = await sel.screenshot({ animations: 'disabled' });
    await sel.evaluate((e) => e.classList.add('no-chevron'));
    const bare = await sel.screenshot({ animations: 'disabled' });
    await sel.evaluate((e) => e.classList.remove('measure', 'no-chevron'));
    const width = await sel.evaluate((e) => e.getBoundingClientRect().width);
    return page.evaluate(async ({ a, b, width }) => {
      const read = async (b64: string) => {
        const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
        const c = new OffscreenCanvas(bmp.width, bmp.height);
        const x = c.getContext('2d')!;
        x.drawImage(bmp, 0, 0);
        return { w: bmp.width, h: bmp.height, d: x.getImageData(0, 0, bmp.width, bmp.height).data };
      };
      const A = await read(a);
      const B = await read(b);
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, n = 0;
      for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) {
        const i = (y * A.w + x) * 4;
        const d = Math.abs(A.d[i] - B.d[i]) + Math.abs(A.d[i + 1] - B.d[i + 1]) + Math.abs(A.d[i + 2] - B.d[i + 2]);
        if (d > 24) { n++; minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
      }
      const scale = A.w / width;
      return {
        n, start: minX / scale, end: width - (maxX + 1) / scale, wide: (maxX + 1 - minX) / scale,
        // The chevron's vertical middle and the field's height, in CSS px from the select's top edge.
        midY: (minY + maxY + 1) / 2 / scale, height: A.h / scale,
      };
    }, { a: drawn.toString('base64'), b: bare.toString('base64'), width });
  }

  for (const theme of themes) {
    test(`one chevron, inset from the end edge and mirrored right to left, ${theme}`, async ({ page }) => {
      await open(page, 'select-strict', `?theme=${theme}&shot`);
      const pad = await page.locator('#month').evaluate((e) => {
        const probe = document.createElement('div');
        probe.style.width = 'var(--select-chevron-pad-x)';
        e.parentElement!.append(probe);
        const w = probe.getBoundingClientRect().width;
        probe.remove();
        return w;
      });
      const ltr = await chevronBox(page, '#month');
      expect(ltr.n, 'the chevron paints').toBeGreaterThan(10);
      expect(ltr.wide, 'one chevron, not two').toBeLessThan(16);
      expect(ltr.end, 'inset from the end edge, never flush').toBeGreaterThan(pad - 1);
      expect(ltr.end).toBeLessThan(pad + 4);
      const rtl = await chevronBox(page, '#rtl');
      expect(rtl.wide).toBeLessThan(16);
      expect(rtl.start, 'right to left, inset from the left edge').toBeGreaterThan(pad - 1);
      expect(rtl.start).toBeLessThan(pad + 4);
    });

    test(`a select the app sets to display: block stays one line, its chevron at the end, centred, the text clear of it, ${theme}`, async ({ page }) => {
      await open(page, 'select-strict', `?theme=${theme}&shot`);
      const inputHeight = await page.locator('#year').evaluate((e) => e.getBoundingClientRect().height);
      const pad = await page.locator('#month').evaluate((e) => {
        const probe = document.createElement('div');
        probe.style.width = 'var(--select-chevron-pad-x)';
        e.parentElement!.append(probe);
        const w = probe.getBoundingClientRect().width;
        probe.remove();
        return w;
      });
      for (const [id, rtl] of [['#blocky', false], ['#blocky-rtl', true]] as const) {
        const display = await page.locator(id).evaluate((e) => getComputedStyle(e).display);
        expect(display, `${id}: the app's display: block took`).toBe('block');
        const padEnd = await page.locator(id).evaluate((e) => parseFloat(getComputedStyle(e).paddingInlineEnd));
        const c = await chevronBox(page, id);
        expect.soft(c.n, `${id}: the chevron paints`).toBeGreaterThan(10);
        expect.soft(c.wide, `${id}: one chevron, not two`).toBeLessThan(16);
        expect.soft(Math.abs(c.height - inputHeight), `${id}: one control height in a form`).toBeLessThan(1);
        expect.soft(Math.abs(c.midY - c.height / 2), `${id}: the chevron at the middle of the field's height`).toBeLessThan(1.5);
        // Inset from the end edge (the left edge right to left), never flush, never under the text.
        const inset = rtl ? c.start : c.end;
        expect.soft(inset, `${id}: inset from the end edge`).toBeGreaterThan(pad - 1);
        expect.soft(inset, `${id}: inset from the end edge`).toBeLessThan(pad + 4);
        expect.soft(padEnd, `${id}: the text stops before the chevron`).toBeGreaterThanOrEqual(inset + c.wide - 0.5);
      }
    });

    test(`the select form passes axe, ${theme}`, async ({ page }) => {
      await open(page, 'select-strict', `?theme=${theme}`);
      await expectNoAxeViolations(page);
    });

    test(`the open list passes axe, ${theme}`, async ({ page }) => {
      await open(page, 'select-strict', `?theme=${theme}`);
      test.skip(!(await baseSelect(page)), 'this engine draws its own list');
      await page.locator('#priority').click();
      await expectNoAxeViolations(page);
    });
  }
});
