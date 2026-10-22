// Copy buttons (packages/css/src/copy.js and components/copy.css), and code
// blocks that copy without a framework. Ported in part from starscape.biz's
// tests/e2e/support.spec.ts (the support panel's Copy buttons).
import type { Page } from '@playwright/test';
import { expect, expectNoAxeViolations, open, test } from './helpers';

const ready = (page: Page) => expect(page.locator('html[data-ready]')).toBeAttached();
const status = (page: Page) => page.locator('body > [data-copy-status]');
const written = (page: Page) => page.evaluate(() => (window as unknown as { __written: string[] }).__written);
const selection = (page: Page) => page.evaluate(() => getSelection()?.toString() ?? '');

/** Replaces the clipboard: 'ok' records what's written; 'refuse' says no to every write, as a browser can. */
async function stubClipboard(page: Page, mode: 'ok' | 'refuse') {
  await page.addInitScript((m) => {
    const w = window as unknown as { __written: string[] };
    w.__written = [];
    const writeText =
      m === 'ok'
        ? async (text: string) => void w.__written.push(text)
        : async () => {
            throw new DOMException('Write permission denied.', 'NotAllowedError');
          };
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  }, mode);
}

async function openCopy(page: Page, query = '') {
  await open(page, 'copy', query);
  await ready(page);
}

test.describe('copy', () => {
  test("puts the target's text on the real clipboard and says so", async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'Playwright grants clipboard access only in Chromium');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await openCopy(page);
    // Found by its name before the click, and by id after it: its name changes.
    await page.getByRole('button', { name: 'Copy the install command' }).click();
    const button = page.locator('#copy-install');
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('pnpm add @starlove/ui');
    await expect(button).toHaveAccessibleName('Copied the install command');
    await expect(status(page)).toHaveText('Copied the install command.');
  });

  test("in WebKit's own clipboard, ends either copied or selected, and says which", async ({ page, browserName }) => {
    test.skip(browserName !== 'webkit', 'the real WebKit clipboard, no stub');
    await openCopy(page);
    const button = page.locator('#copy-install');
    await button.click();
    await expect(status(page)).toHaveText(/^(Copied the install command\.|Selected the install command\. Press Ctrl\+C or Cmd\+C to copy it\.)$/);
    const copied = (await status(page).textContent())!.startsWith('Copied');
    test.info().annotations.push({ type: 'webkit clipboard', description: copied ? 'copied' : 'refused, so selected' });
    if (copied) await expect(button).toHaveAttribute('data-copied', '');
    else expect(await selection(page)).toBe('pnpm add @starlove/ui');
  });

  test('copies a data-copy value exactly, and a field by its value, without submitting the form', async ({ page }) => {
    await stubClipboard(page, 'ok');
    await openCopy(page);
    await page.locator('#copy-email').click();
    await page.locator('#copy-field').click();
    await expect.poll(() => written(page)).toEqual(['team@starscape.app', 'ss-ui field value']);
    expect(new URL(page.url()).pathname).toBe('/test/browser/fixtures/copy.html');
    await expect(status(page)).toHaveText("Copied the field's value.");
  });

  test('a code block copies its lines, one per line, without any framework', async ({ page }) => {
    await stubClipboard(page, 'ok');
    await openCopy(page);
    await page.getByRole('button', { name: 'Copy install.sh' }).click();
    const button = page.locator('#copy-block');
    await expect.poll(() => written(page)).toEqual(['pnpm add @starlove/ui\npnpm add @starlove/ui-react']);
    await expect(button).toHaveAccessibleName('Copied install.sh');
    await expect(status(page)).toHaveText('Copied install.sh.');
  });

  test('reads Copied for two seconds, then its own word again, the hidden words kept throughout', async ({ page }) => {
    await stubClipboard(page, 'ok');
    await page.clock.install();
    await openCopy(page);
    // Time stands still from here, and moves only as the test says.
    await page.clock.pauseAt(Date.now() + 10_000);
    const button = page.locator('#copy-install');
    await button.click();
    await expect(button).toHaveAccessibleName('Copied the install command');
    await expect(button).toHaveAttribute('data-copied', '');
    await expect(button.locator('.visually-hidden')).toHaveText(' the install command');
    await page.clock.runFor(1900);
    await expect(button).toHaveAccessibleName('Copied the install command');
    // A second copy meanwhile starts the two seconds again.
    await button.click();
    await page.clock.runFor(1900);
    await expect(button).toHaveAccessibleName('Copied the install command');
    await page.clock.runFor(200);
    await expect(button).toHaveAccessibleName('Copy the install command');
    await expect(button).not.toHaveAttribute('data-copied');
    expect(await button.evaluate((b) => b.innerHTML)).toBe('Copy<span class="visually-hidden"> the install command</span>');
  });

  test('a button with no word of its own still takes the Copied state and says so', async ({ page }) => {
    await stubClipboard(page, 'ok');
    await openCopy(page);
    const button = page.locator('#copy-icon');
    await button.click();
    await expect(button).toHaveAttribute('data-copied', '');
    await expect(status(page)).toHaveText('Copied.');
    await expect(button).not.toHaveAttribute('data-copied', { timeout: 4000 });
    await expect.poll(() => written(page)).toEqual(["An icon's value"]);
  });

  test('says so again on a second copy, so a screen reader announces it again', async ({ page }) => {
    await stubClipboard(page, 'ok');
    await openCopy(page);
    await page.evaluate(() => {
      const w = window as unknown as { said: string[] };
      const region = document.querySelector('body > [data-copy-status]')!;
      w.said = [];
      new MutationObserver(() => w.said.push(region.textContent ?? '')).observe(region, { childList: true, characterData: true, subtree: true });
    });
    const button = page.locator('#copy-email');
    await button.click();
    await expect(status(page)).toHaveText('Copied the email address.');
    await button.click();
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { said: string[] }).said))
      .toEqual(['Copied the email address.', '', 'Copied the email address.']);
  });

  test('speaks through one polite status region on <body>, and from inside an open modal dialog', async ({ page }) => {
    await stubClipboard(page, 'ok');
    await openCopy(page, '?twice');
    await expect(page.locator('[data-copy-status]')).toHaveCount(1);
    await expect(status(page)).toHaveAttribute('role', 'status');
    await expect(status(page)).toHaveAttribute('aria-live', 'polite');
    // Two inits on one root: still one copy per click.
    await page.locator('#copy-email').click();
    await expect.poll(() => written(page)).toEqual(['team@starscape.app']);
    // The rest of the page is inert behind a modal dialog, so the dialog gets its own region.
    await page.locator('#open-dialog').click();
    await page.getByRole('button', { name: "Copy the dialog's text" }).click();
    await expect(page.locator('#dialog > [data-copy-status]')).toHaveText("Copied the dialog's text.");
    await expect(status(page)).toHaveText('');
    expect(await page.locator('[data-copy-status]').evaluateAll((els) => els.map((el) => getComputedStyle(el).width))).toEqual(['1px', '1px']);
  });

  test('when the clipboard says no, selects the text and says how to copy it by hand', async ({ page }) => {
    await stubClipboard(page, 'refuse');
    await openCopy(page);
    const button = page.locator('#copy-install');
    await button.click();
    await expect(status(page)).toHaveText('Selected the install command. Press Ctrl+C or Cmd+C to copy it.');
    expect(await selection(page)).toBe('pnpm add @starlove/ui');
    await expect(button).toHaveAccessibleName('Copy the install command');
    await expect(button).not.toHaveAttribute('data-copied');
    // A data-copy button selects the element beside it that shows the same text.
    await page.locator('#copy-email').click();
    await expect(status(page)).toHaveText('Selected the email address. Press Ctrl+C or Cmd+C to copy it.');
    expect(await selection(page)).toBe('team@starscape.app');
    // A field is focused and selected.
    await page.locator('#copy-field').click();
    await expect(page.locator('#field')).toBeFocused();
    expect(await page.locator('#field').evaluate((f: HTMLInputElement) => f.value.slice(f.selectionStart!, f.selectionEnd!))).toBe('ss-ui field value');
    // Text shown nowhere else can't be selected: it says so.
    await page.locator('#copy-plain').click();
    await expect(status(page)).toHaveText("Couldn't copy the text.");
  });

  test('after a refusal, Ctrl+C or Cmd+C copies the selected text', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'Playwright reads the clipboard only in Chromium');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.addInitScript(() => {
      Object.defineProperty(navigator.clipboard, 'writeText', {
        configurable: true,
        value: async () => {
          throw new DOMException('Write permission denied.', 'NotAllowedError');
        },
      });
    });
    await openCopy(page);
    await page.locator('#copy-install').click();
    await expect(status(page)).toHaveText(/^Selected the install command\./);
    await page.keyboard.press('ControlOrMeta+c');
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('pnpm add @starlove/ui');
  });

  test('works from the keyboard', async ({ page }) => {
    await stubClipboard(page, 'ok');
    await openCopy(page);
    await page.locator('#copy-install').focus();
    await page.keyboard.press('Enter');
    await page.locator('#copy-email').focus();
    await page.keyboard.press('Space');
    await expect.poll(() => written(page)).toEqual(['pnpm add @starlove/ui', 'team@starscape.app']);
  });

  test('speaks your own words', async ({ page }) => {
    await stubClipboard(page, 'ok');
    await openCopy(page, '?labels=fr');
    const button = page.locator('#copy-install');
    await button.click();
    await expect(button).toHaveAccessibleName('Copié the install command');
    await expect(status(page)).toHaveText('Copié : the install command.');
  });

  test('its teardown puts every word back, stops copying and removes the region', async ({ page }) => {
    await stubClipboard(page, 'ok');
    await openCopy(page);
    const button = page.locator('#copy-install');
    await button.click();
    await expect(button).toHaveAccessibleName('Copied the install command');
    await page.evaluate(() => (window as unknown as { __undo: (() => void)[] }).__undo.forEach((undo) => undo()));
    await expect(button).toHaveAccessibleName('Copy the install command');
    await expect(button).not.toHaveAttribute('data-copied');
    await expect(page.locator('[data-copy-status]')).toHaveCount(0);
    await button.click();
    await page.waitForTimeout(200);
    expect(await written(page)).toEqual(['pnpm add @starlove/ui']);
  });

  test("gives back the selectability it lent, even after two refusals", async ({ page }) => {
    await stubClipboard(page, 'refuse');
    await openCopy(page);
    const value = page.locator('#install');
    // ss-ui's body is user-select: none, so the module lends the value user-select: text to select it.
    await page.locator('#copy-install').click();
    await expect(status(page)).toHaveText(/^Selected/);
    await page.locator('#copy-install').click();
    await expect(status(page)).toHaveText(/^Selected/);
    expect(await value.evaluate((el) => el.style.getPropertyValue('user-select'))).toBe('text');
    await page.evaluate(() => (window as unknown as { __undo: (() => void)[] }).__undo.forEach((undo) => undo()));
    expect(await value.evaluate((el) => [el.style.getPropertyValue('user-select'), el.style.getPropertyValue('-webkit-user-select')])).toEqual(['', '']);
  });

  test('shows the buttons from first paint when theme-init has run, before the module does', async ({ page }) => {
    await openCopy(page, '?noinit');
    for (const id of ['#copy-install', '#copy-email', '#copy-block']) await expect(page.locator(id)).toBeVisible();
    // It's <html data-js> that shows them.
    await page.evaluate(() => document.documentElement.removeAttribute('data-js'));
    for (const id of ['#copy-install', '#copy-email', '#copy-block']) await expect(page.locator(id)).toBeHidden();
    await expect(page.locator('#hand-wired')).toBeVisible();
  });

  test('moves nothing as the page loads', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'the Layout Instability API is Chromium-only');
    await openCopy(page);
    await page.waitForTimeout(300);
    const shift = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let sum = 0;
          new PerformanceObserver((list) => {
            for (const e of list.getEntries() as unknown as { value: number }[]) sum += e.value;
          }).observe({ type: 'layout-shift', buffered: true });
          setTimeout(() => resolve(sum), 100);
        }),
    );
    expect(shift).toBe(0);
  });

  test("leaves a hand-wired code block button alone", async ({ page }) => {
    await openCopy(page);
    await page.locator('#hand-wired').click();
    expect(await page.evaluate(() => (window as unknown as { __handWired: number }).__handWired)).toBe(1);
    await expect(page.locator('#hand-wired')).toHaveText('Copy');
  });
});

test.describe('copy without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('shows no copy button, only the text, which a hand-wired button keeps', async ({ page }) => {
    await open(page, 'copy');
    await expect(page.locator('#install')).toBeVisible();
    await expect(page.locator('#block-code')).toBeVisible();
    for (const id of ['#copy-install', '#copy-email', '#copy-plain', '#copy-icon', '#copy-block', '#copy-field']) await expect(page.locator(id)).toBeHidden();
    await expect(page.locator('#hand-wired')).toBeVisible();
  });
});

test.describe('copy, accessibility', () => {
  // axe writes inline styles while it measures contrast, which the fixtures' CSP blocks.
  test.use({ bypassCSP: true, allowProblems: [/404 \(Not Found\) \(.*\.css\)$/] });

  for (const theme of ['light', 'dark'] as const) {
    test(`passes axe by ${theme === 'dark' ? 'night' : 'day'}, before and after a copy`, async ({ page }) => {
      await stubClipboard(page, 'ok');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await openCopy(page, `?theme=${theme}`);
      await expectNoAxeViolations(page);
      await page.locator('#copy-install').click();
      await expect(status(page)).toHaveText('Copied the install command.');
      await expectNoAxeViolations(page);
    });
  }
});
