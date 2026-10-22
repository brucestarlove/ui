/**
 * Starscape v3 — the star chart in the browser: the keyboard walk, the
 * tooltip and selection, on the markup renderStarChart drew at build time.
 *
 *   import { initStarCharts, setCurrent, SELECT_EVENT } from '@starlove/ui/star-chart';
 *   const undo = initStarCharts();               // every [data-star-chart] on the page
 *   document.addEventListener(SELECT_EVENT, (e) => showCard(e.detail.slug));
 *   setCurrent(chart, 'orbit');                  // a deep link, a card the site opened
 *
 * The chart is complete without it: every star is a link, the figures are
 * drawn, the selected star is marked. This adds, from starscape.biz's
 * src/scripts/chart.ts (2026-10-22):
 *   - a roving tabindex: Tab enters the chart once, at the selected star or
 *     the first; the arrow keys (and Home, End) walk the stars in the order
 *     they're drawn, wrapping; Enter follows the star's link;
 *   - the tooltip, on hover and keyboard focus, which the pointer can rest on
 *     without it ever blocking a star, and Escape dismisses (WCAG 1.4.13). It
 *     opens beside its star, clear of a fixed or sticky header (placeTip);
 *   - in full mode, selection: a star selects its project in place instead of
 *     following its link. The chart fires SELECT_EVENT on its frame (it
 *     bubbles; cancel it to refuse), then marks the star (setCurrent), so a
 *     site drives its own card, status line and deep links;
 *   - the figures drawing themselves in, only for a chart that starts below
 *     the screen, and never under reduced motion or in capture mode.
 *
 * Nothing happens at import: no listener, no observer, no timer until
 * initStarCharts runs. It imports no renderer, so a site's browser bundle
 * carries only this (test/star-chart-weight.test.mjs holds its weight).
 * Focus listeners sit on the chart's HTML frame, never on the SVG: in
 * Chromium an SVG element with a focusin listener becomes a Tab stop of its
 * own. Idempotent; the teardown puts the markup back as it was. SSR-safe.
 */
import { capture, reducedMotion } from './prefs.js';

/** Fired on a full chart's frame when a star is chosen; it bubbles, and cancelling it keeps the selection. detail: { slug, pointer }. */
export const SELECT_EVENT = 'star-chart:select';
/** Where the tooltip looks for headers to keep clear of, unless told otherwise. */
export const HEADER_SELECTOR = 'header, .topbar';

const STAR = '.star-chart-star';
const starsOf = (svg) => [...svg.querySelectorAll(STAR)];
/** What marks a star's place: its core, or the centre's mark. */
const coreOf = (star) => star.querySelector('.star-chart-core, .star-chart-mark') ?? star;
const starAt = (target) => (target instanceof Element ? target.closest(STAR) : null);
const frameOf = (el) => (el instanceof Element ? el.closest('[data-star-chart]') : null);
/** A click the browser should keep: a new tab or window, or not the main button. */
export const modified = (e) => e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey;

/** The charts enhanced now, each with its undo. Made on first use, so importing this module does nothing. */
let enhanced = null;
const registry = () => (enhanced ??= new WeakMap());

/** Makes one star the chart's only tabbable star. */
function rove(stars, star) {
  for (const s of stars) s.setAttribute('tabindex', s === star ? '0' : '-1');
}

/**
 * Marks a chart's selected star (`aria-current="true"`) and, on an enhanced
 * chart, makes it the star Tab enters at. `null` clears the selection. Returns
 * false, changing nothing, when the chart has no such star.
 *
 * @param {Element} chart the chart's frame, its SVG, or anything inside it
 * @param {string | null} slug
 */
export function setCurrent(chart, slug) {
  const frame = frameOf(chart);
  const svg = frame?.querySelector('svg.star-chart-svg');
  if (!svg) return false;
  const stars = starsOf(svg);
  const star = slug == null ? null : stars.find((s) => s.dataset.slug === slug);
  if (slug != null && !star) return false;
  for (const s of stars) {
    if (s === star) s.setAttribute('aria-current', 'true');
    else s.removeAttribute('aria-current');
  }
  if (star && registry().has(frame)) rove(stars, star);
  return true;
}

/**
 * Enhances every chart under root (or root itself) that isn't yet: safe to
 * call again, and on markup added later. Returns a function that undoes what
 * this call did.
 *
 * @param {ParentNode} [root]
 * @param {import('./star-chart').StarChartInitOptions} [options]
 * @returns {() => void}
 */
export function initStarCharts(root = typeof document === 'undefined' ? null : document, options = {}) {
  if (!root || typeof window === 'undefined') return () => {};
  document.documentElement.setAttribute('data-js', '');
  const found = [...root.querySelectorAll('[data-star-chart]')];
  if (root instanceof Element && root.matches('[data-star-chart]')) found.unshift(root);
  const undo = [];
  for (const frame of found) {
    if (registry().has(frame)) continue;
    const off = enhance(frame, options);
    if (!off) continue;
    registry().set(frame, off);
    undo.push(() => {
      registry().delete(frame);
      off();
    });
  }
  return () => undo.splice(0).forEach((f) => f());
}

function enhance(frame, options) {
  const svg = frame.querySelector('svg.star-chart-svg');
  if (!svg || !svg.querySelector(STAR)) return null;
  const offs = [];
  /** Adds a listener and remembers how to take it off. */
  const on = (target, type, fn, opts) => {
    target.addEventListener(type, fn, opts);
    offs.push(() => target.removeEventListener(type, fn, opts));
  };
  offs.push(initKeys(svg, frame, on), initTip(svg, frame, on, options), initFigures(svg));
  if (frame.dataset.starChart === 'full') {
    on(frame, 'click', (e) => {
      const star = starAt(e.target);
      if (!star || !svg.contains(star) || !star.dataset.slug || modified(e)) return;
      e.preventDefault();
      // detail is 0 when Enter activated the link, and a count for a real click or tap.
      const chosen = new CustomEvent(SELECT_EVENT, { bubbles: true, cancelable: true, detail: { slug: star.dataset.slug, pointer: e.detail > 0 } });
      if (frame.dispatchEvent(chosen)) setCurrent(frame, star.dataset.slug);
    });
  }
  return () => offs.splice(0).reverse().forEach((f) => f?.());
}

const STEPS = {
  ArrowRight: (i) => i + 1,
  ArrowDown: (i) => i + 1,
  ArrowLeft: (i) => i - 1,
  ArrowUp: (i) => i - 1,
  Home: () => 0,
  End: (_, last) => last,
};

function initKeys(svg, frame, on) {
  const stars = starsOf(svg);
  rove(stars, stars.find((s) => s.getAttribute('aria-current') === 'true') ?? stars[0]);
  on(frame, 'keydown', (e) => {
    const star = starAt(e.target);
    const step = STEPS[e.key];
    if (!star || !svg.contains(star) || !step || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const next = stars[(step(stars.indexOf(star), stars.length - 1) + stars.length) % stars.length];
    rove(stars, next);
    next.focus();
  });
  // A star focused any other way (a click, a screen reader) becomes the tabbable one.
  on(frame, 'focusin', (e) => {
    const star = starAt(e.target);
    if (star && svg.contains(star)) rove(stars, star);
  });
  // Without the script every star is in the Tab order again, as the markup has it.
  return () => stars.forEach((s) => s.setAttribute('tabindex', '0'));
}

/** How long the tooltip waits before going, so the pointer can cross onto it. */
const GRACE_MS = 300;
/** Space between a star and its tooltip. */
const GAP = 18;

/**
 * The tooltip names the star under the pointer or the keyboard focus. It sits
 * in the frame's own coordinates, so it moves with the chart when the page
 * scrolls, on the side placeTip chooses.
 *
 * It meets WCAG 1.4.13 without ever standing between the pointer and a star:
 *   - It never takes the pointer (pointer-events: none). Whether the pointer
 *     rests on it is read from the pointer's position, and while it does, the
 *     tooltip keeps its star, even over another star beneath it. A press there
 *     still reaches that star, and the tooltip follows the press.
 *   - Leaving a star starts a short grace, so the pointer can cross to the
 *     tooltip; after it, the tooltip shows what the pointer or focus is on.
 *   - Escape dismisses it without moving either. A dismissed tooltip stays away
 *     until the pointer leaves that star, or focus moves to another one.
 * Touch never hovers: a tap selects or follows the star, with no tooltip, and
 * focus from a tap or click (not :focus-visible) doesn't open one either.
 */
function initTip(svg, frame, on, options) {
  // renderStarChart draws it; markup without one simply has no tooltip.
  const tip = frame.querySelector('.star-chart-tip');
  if (!tip || tip.children.length < 3) return null;
  const stars = starsOf(svg);
  const [stage, name, one] = tip.children;
  /** The star the tooltip names, shown or not. */
  let shown = null;
  let timer = 0;
  let pending = false;
  /** Where a mouse or pen pointer last was on the page, and the star under it. */
  let pointer = null;
  let hovered = null;
  /** Stars whose tooltip Escape dismissed: under the pointer, and with keyboard focus. */
  let quietHover = null;
  let quietFocus = null;

  /** How far down the window a fixed or sticky header covers it, in px. */
  const insetTop = () => {
    const given = options.insetTop;
    if (typeof given === 'function') return Number(given()) || 0;
    if (typeof given === 'number') return given;
    const selector = options.header === undefined ? HEADER_SELECTOR : options.header;
    if (!selector) return 0;
    const box = frame.getBoundingClientRect();
    let bottom = 0;
    for (const el of document.querySelectorAll(selector)) {
      if (el.contains(frame) || !/^(fixed|sticky)$/.test(getComputedStyle(el).position)) continue;
      const r = el.getBoundingClientRect();
      // A header: in the window's top half, across the chart, and drawn.
      if (r.height > 0 && r.top < innerHeight / 2 && r.left < box.right && r.right > box.left) bottom = Math.max(bottom, r.bottom);
    }
    return bottom;
  };

  const visible = () => tip.dataset.show === 'true';
  const cancel = () => {
    clearTimeout(timer);
    pending = false;
  };
  const centre = (el, box) => {
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top];
  };
  const place = (star) => {
    const box = frame.getBoundingClientRect();
    const [left, top] = placeTip({
      star: centre(coreOf(star), box),
      others: stars.filter((s) => s !== star).map((s) => centre(coreOf(s), box)),
      reach: (star.querySelector('.star-chart-hit')?.getBoundingClientRect().width ?? 0) / 2,
      size: [tip.offsetWidth, tip.offsetHeight],
      frame: [box.width, box.height],
      view: { top: Math.max(0, insetTop()) - box.top, bottom: innerHeight - box.top },
      gap: GAP,
    });
    // CSSOM, not a style attribute: a CSP of style-src 'self' allows it.
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
  };
  const show = (star) => {
    cancel();
    if (star === shown && visible()) return;
    stage.textContent = star.dataset.stage ?? '';
    name.textContent = star.dataset.name ?? '';
    one.textContent = star.dataset.one ?? '';
    place(star);
    tip.dataset.show = 'true';
    shown = star;
  };
  const hide = () => {
    cancel();
    tip.dataset.show = 'false';
  };
  const onTip = () => {
    if (!pointer || !visible()) return false;
    const r = tip.getBoundingClientRect();
    return pointer[0] >= r.left && pointer[0] <= r.right && pointer[1] >= r.top && pointer[1] <= r.bottom;
  };
  /** The star with keyboard focus, whose tooltip outlasts a passing pointer. */
  const focused = () => {
    const star = starAt(document.activeElement);
    return star && svg.contains(star) && star.matches(':focus-visible') ? star : null;
  };
  /** Shows what the pointer is on, else what keyboard focus is on, else nothing. */
  const settle = () => {
    if (hovered && hovered !== quietHover) return show(hovered);
    const star = focused();
    if (star && star !== quietFocus) show(star);
    else hide();
  };
  const leave = () => {
    if (pending) return;
    pending = true;
    timer = window.setTimeout(() => {
      pending = false;
      if (!onTip()) settle();
    }, GRACE_MS);
  };

  /** The star under the pointer changes. Leaving a star Escape dismissed lets it open again. */
  const hover = (star) => {
    if (star === hovered) return;
    if (hovered && hovered === quietHover) quietHover = null;
    hovered = star;
  };
  /** Mouse and pen: every move and every element the pointer enters. */
  const track = (e) => {
    if (e.pointerType === 'touch') return;
    pointer = [e.clientX, e.clientY];
    const star = starAt(e.target);
    hover(star && svg.contains(star) ? star : null);
    // Resting on the tooltip keeps its star, even over another star beneath it.
    if (onTip()) return cancel();
    if (hovered) {
      if (hovered !== quietHover) show(hovered);
    } else if (visible()) leave();
  };
  on(document, 'pointermove', track, { passive: true });
  on(document, 'pointerover', track, { passive: true });
  // The pointer left the window: nothing is under it now.
  on(document, 'pointerout', (e) => {
    if (e.relatedTarget || e.pointerType === 'touch') return;
    pointer = null;
    hover(null);
    if (visible()) leave();
  });
  // A press is a choice: the tooltip follows the star pressed, even one beneath it.
  on(frame, 'pointerdown', (e) => {
    const star = starAt(e.target);
    if (!star || !svg.contains(star) || e.pointerType === 'touch') return;
    quietHover = null;
    show(star);
  });

  on(frame, 'focusin', (e) => {
    const star = starAt(e.target);
    if (!star || !svg.contains(star) || !star.matches(':focus-visible')) return;
    // Focus coming back from outside the page (another window, the browser's own bar) isn't a new trigger.
    if (star === quietFocus && !e.relatedTarget) return;
    quietFocus = null;
    show(star);
  });
  on(frame, 'focusout', (e) => {
    const to = starAt(e.relatedTarget);
    if (to && svg.contains(to)) return;
    // Focus moved within the page, even to nothing (a click on blank space): coming
    // back is a new trigger. Only the window losing focus keeps a dismissal.
    if (e.relatedTarget || document.hasFocus()) quietFocus = null;
    // A pointer resting on the tooltip, or a grace still running, decides instead.
    if (onTip() || pending) return;
    if (hovered && hovered !== quietHover) show(hovered);
    else hide();
  });
  on(document, 'keydown', (e) => {
    if (e.key !== 'Escape' || !visible() || e.defaultPrevented) return;
    quietHover = hovered;
    quietFocus = focused();
    hide();
    // This Escape goes no further, so a dialog around the chart closes on the next one.
    e.preventDefault();
  });

  return () => {
    cancel();
    delete tip.dataset.show;
    tip.style.removeProperty('left');
    tip.style.removeProperty('top');
    // As drawn: no style attribute, not even an empty one.
    if (!tip.style.length) tip.removeAttribute('style');
    for (const p of [stage, name, one]) p.textContent = '';
  };
}

/**
 * The figures are drawn in the markup. Only a chart that starts below the
 * screen hides them (data-figures="pending") and draws them in once a quarter
 * of it is in view.
 */
function initFigures(svg) {
  if (capture() || reducedMotion() || !('IntersectionObserver' in window)) return null;
  if (svg.getBoundingClientRect().top < innerHeight) return null;
  svg.setAttribute('data-figures', 'pending');
  let timer = 0;
  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      svg.setAttribute('data-figures', 'drawing');
      // The transition takes 1.6 s; after it, the lines go back to plain strokes.
      timer = window.setTimeout(() => svg.removeAttribute('data-figures'), 2000);
    },
    { threshold: 0.25 },
  );
  io.observe(svg);
  return () => {
    io.disconnect();
    clearTimeout(timer);
    svg.removeAttribute('data-figures');
  };
}

/** Overflow is weighed in 8px steps after a 1px allowance, so rounding at a fractional header edge never decides a side. */
const STEP = 8;
const steps = (px) => Math.ceil(Math.max(0, px - 1) / STEP);

/** Whether rank a comes before rank b, comparing term by term. */
function isLower(a, b) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i];
  return false;
}

/**
 * Where the tooltip opens: its top-left corner, in the frame's coordinates.
 * Pure geometry (starscape.biz's src/scripts/tip-place.ts).
 *
 * It opens beside its star, on one of four sides. Below and to the right comes
 * first. Another side wins when it keeps the tooltip on screen and clear of the
 * header, then when it covers fewer other stars, then when it stays inside the
 * frame, then when it needn't be pushed in from the frame's edge (so near the
 * right edge it flips to the star's left). The tooltip never takes the
 * pointer, so a star it covers can still be pressed, but a covered star can't
 * be seen, and a tooltip off screen can't be read.
 *
 * @param {import('./star-chart').TipLayout} layout
 * @returns {[number, number]}
 */
export function placeTip({ star: [x, y], others, reach, size: [w, h], frame: [fw, fh], view, gap }) {
  const sides = [
    [gap, gap], // below right
    [-gap - w, gap], // below left
    [gap, -gap - h], // above right
    [-gap - w, -gap - h], // above left
  ];
  let best = [0, 0];
  let bestRank = null;
  sides.forEach(([dx, dy], i) => {
    const left = Math.max(0, Math.min(x + dx, fw - w));
    const top = y + dy;
    const offscreen = Math.max(0, view.top - top) + Math.max(0, top + h - view.bottom);
    const covered = others.filter(([sx, sy]) => {
      const nx = Math.max(left, Math.min(sx, left + w)) - sx;
      const ny = Math.max(top, Math.min(sy, top + h)) - sy;
      return nx * nx + ny * ny < reach * reach;
    }).length;
    const overflow = Math.max(0, -top) + Math.max(0, top + h - fh);
    const pushed = left !== x + dx ? 1 : 0;
    const rank = [steps(offscreen), covered, steps(overflow), pushed, i];
    if (!bestRank || isLower(rank, bestRank)) [bestRank, best] = [rank, [left, top]];
  });
  return best;
}
