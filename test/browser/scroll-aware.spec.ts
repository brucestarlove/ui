// scroll-aware (packages/css/src/scroll-aware.js): the page marks that it has
// scrolled, as body.is-scrolled (the .topbar's contract) or as an attribute on
// an element (starscape.biz's header). "lifts onto a backdrop once the page
// scrolls" is ported from starscape.biz's tests/e2e/chrome.spec.ts.
import type { Page } from '@playwright/test';
import { expect, open, test } from './helpers';

type W = {
  scrollAware: { setupScrollAware: (o?: object) => () => void; undo: (() => void)[] };
  __scroll: { added: number; removed: number; passive: boolean[] };
  __undo: (() => void)[];
};

/** Counts the scroll listeners added to and removed from window, and whether each is passive. */
async function countListeners(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as W;
    w.__scroll = { added: 0, removed: 0, passive: [] };
    const add = window.addEventListener.bind(window);
    const remove = window.removeEventListener.bind(window);
    window.addEventListener = ((type: string, fn: EventListener, opts?: boolean | AddEventListenerOptions) => {
      if (type === 'scroll') {
        w.__scroll.added++;
        w.__scroll.passive.push(typeof opts === 'object' && opts.passive === true);
      }
      return add(type, fn, opts);
    }) as typeof window.addEventListener;
    window.removeEventListener = ((type: string, fn: EventListener, opts?: boolean | EventListenerOptions) => {
      if (type === 'scroll') w.__scroll.removed++;
      return remove(type, fn, opts);
    }) as typeof window.removeEventListener;
  });
}

const ready = async (page: Page, query = '') => {
  await open(page, 'scroll-aware', query);
  await expect(page.locator('html[data-ready]')).toBeAttached();
};

/** Scrolls to y and reports the marks once the scroll event has run (dispatched here, so it's this task's). */
const at = (page: Page, y: number) =>
  page.evaluate((y) => {
    scrollTo(0, y);
    dispatchEvent(new Event('scroll'));
    return {
      y: Math.round(scrollY),
      scrolled: document.body.classList.contains('is-scrolled'),
      elevated: document.getElementById('site-header')!.getAttribute('data-elevated'),
    };
  }, y);

/** Calls setupScrollAware in the page; the undo is kept in window.__undo[i]. */
const setup = (page: Page, options: { threshold?: number; className?: string; attribute?: string; target?: string } = {}) =>
  page.evaluate((o) => {
    const w = window as unknown as W;
    w.__undo ??= [];
    const { target, ...rest } = o;
    const opts = target ? { ...rest, target: document.querySelector(target) } : rest;
    return w.__undo.push(w.scrollAware.setupScrollAware(opts)) - 1;
  }, options);
const undo = (page: Page, i: number) => page.evaluate((i) => (window as unknown as W).__undo[i](), i);
const listeners = (page: Page) => page.evaluate(() => (window as unknown as W).__scroll);

test.describe('scroll-aware', () => {
  test('lifts the header onto a backdrop once the page scrolls (starscape.biz)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await ready(page);
    const header = page.locator('#site-header');
    await expect(header).toHaveAttribute('data-elevated', 'false');
    await page.mouse.move(700, 450);
    await page.mouse.wheel(0, 600);
    await expect(header).toHaveAttribute('data-elevated', 'true');
    await page.mouse.wheel(0, -2000);
    await expect(header).toHaveAttribute('data-elevated', 'false');
  });

  test('marks <body> past 4 px and an attribute past 24 px, each strictly past its threshold', async ({ page }) => {
    await ready(page);
    expect(await at(page, 0)).toEqual({ y: 0, scrolled: false, elevated: 'false' });
    expect(await at(page, 4)).toEqual({ y: 4, scrolled: false, elevated: 'false' });
    expect(await at(page, 5)).toEqual({ y: 5, scrolled: true, elevated: 'false' });
    expect(await at(page, 24)).toEqual({ y: 24, scrolled: true, elevated: 'false' });
    expect(await at(page, 25)).toEqual({ y: 25, scrolled: true, elevated: 'true' });
    expect(await at(page, 0)).toEqual({ y: 0, scrolled: false, elevated: 'false' });
  });

  test('the .topbar lights its glass from body.is-scrolled, by day and by night', async ({ page }) => {
    for (const theme of ['light', 'dark']) {
      await ready(page, `?theme=${theme}`);
      const glass = () => page.locator('.topbar').evaluate((el) => getComputedStyle(el).backgroundImage);
      expect(await glass(), theme).toBe('none');
      await at(page, 200);
      expect(await glass(), theme).toContain('linear-gradient');
    }
  });

  test('marks at once when the page is already scrolled, before any scroll event', async ({ page }) => {
    await ready(page, '?init=0');
    const marked = await page.evaluate(() => {
      scrollTo(0, 400);
      const w = window as unknown as W;
      w.__undo = [w.scrollAware.setupScrollAware(), w.scrollAware.setupScrollAware({ target: document.getElementById('site-header'), attribute: 'data-elevated', threshold: 24 })];
      // Same task: no scroll event has been delivered yet.
      return [document.body.classList.contains('is-scrolled'), document.getElementById('site-header')!.getAttribute('data-elevated')];
    });
    expect(marked).toEqual([true, 'true']);
  });

  test('listens passively, once per target and mark, however often it is called', async ({ page }) => {
    await countListeners(page);
    await ready(page, '?init=0');
    const a = await setup(page);
    const b = await setup(page); // the same target and mark: shares a's listener
    const c = await setup(page, { target: '#site-header', attribute: 'data-elevated', threshold: 24 });
    const d = await setup(page, { className: 'has-scrolled' }); // the same target, another mark
    expect(await listeners(page)).toEqual({ added: 3, removed: 0, passive: [true, true, true] });
    expect((await at(page, 100)).scrolled).toBe(true);
    // The first undo leaves the shared mark working for the other caller.
    await undo(page, a);
    expect(await at(page, 0)).toMatchObject({ scrolled: false });
    expect(await at(page, 100)).toMatchObject({ scrolled: true });
    expect((await listeners(page)).removed).toBe(0);
    await undo(page, b);
    expect((await listeners(page)).removed).toBe(1);
    expect(await page.evaluate(() => document.body.className)).toBe('has-scrolled');
    await undo(page, b); // a second call of the same undo does nothing
    expect((await listeners(page)).removed).toBe(1);
    await undo(page, c);
    await undo(page, d);
    expect(await listeners(page)).toMatchObject({ added: 3, removed: 3 });
  });

  test('the last undo puts the target back as it was', async ({ page }) => {
    await ready(page, '?init=0');
    await at(page, 300);
    const header = await setup(page, { target: '#site-header', attribute: 'data-elevated', threshold: 24 });
    const plain = await setup(page, { target: '#plain', attribute: 'data-elevated', threshold: 24 });
    const body = await setup(page);
    await expect(page.locator('#site-header')).toHaveAttribute('data-elevated', 'true');
    await expect(page.locator('#plain')).toHaveAttribute('data-elevated', 'true');
    await expect(page.locator('body')).toHaveClass('is-scrolled');
    for (const i of [header, plain, body]) await undo(page, i);
    await expect(page.locator('#site-header')).toHaveAttribute('data-elevated', 'false'); // as the markup had it
    await expect(page.locator('#plain')).not.toHaveAttribute('data-elevated');
    expect(await page.evaluate(() => document.body.classList.length)).toBe(0);
    // Unbound: scrolling marks nothing now.
    expect(await at(page, 0)).toMatchObject({ elevated: 'false' });
    expect(await at(page, 400)).toMatchObject({ scrolled: false, elevated: 'false' });
  });

  test('callers sharing a mark get the smallest threshold, and it moves back when one leaves', async ({ page }) => {
    await ready(page, '?init=0');
    const late = await setup(page, { threshold: 100 });
    expect(await at(page, 50)).toMatchObject({ scrolled: false });
    const early = await setup(page, { threshold: 10 });
    expect(await at(page, 50)).toMatchObject({ scrolled: true });
    await undo(page, early);
    expect(await at(page, 50)).toMatchObject({ scrolled: false });
    expect(await at(page, 101)).toMatchObject({ scrolled: true });
    await undo(page, late);
    // The other way round: the later, larger threshold doesn't take over.
    const first = await setup(page, { threshold: 10 });
    const second = await setup(page, { threshold: 100 });
    expect(await at(page, 50)).toMatchObject({ scrolled: true });
    await undo(page, second);
    await undo(page, first);
  });

  test('writes the mark only when it changes, not on every scroll event', async ({ page }) => {
    await ready(page);
    await at(page, 30);
    const writes = await page.evaluate(async () => {
      const header = document.getElementById('site-header')!;
      let n = 0;
      const mo = new MutationObserver((records) => (n += records.length));
      mo.observe(header, { attributes: true, attributeFilter: ['data-elevated'] });
      mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
      for (const y of [40, 50, 60, 70]) {
        scrollTo(0, y);
        dispatchEvent(new Event('scroll'));
      }
      await new Promise((r) => setTimeout(r));
      mo.disconnect();
      return n;
    });
    expect(writes).toBe(0);
  });

  test('a threshold of Infinity binds nothing and leaves the mark alone', async ({ page }) => {
    await countListeners(page);
    await ready(page, '?init=0');
    await page.evaluate(() => document.body.classList.add('is-scrolled'));
    const i = await setup(page, { threshold: Infinity });
    expect(await at(page, 0)).toMatchObject({ scrolled: true });
    expect(await listeners(page)).toMatchObject({ added: 0 });
    await undo(page, i);
    expect(await page.evaluate(() => document.body.classList.contains('is-scrolled'))).toBe(true);
  });
});
