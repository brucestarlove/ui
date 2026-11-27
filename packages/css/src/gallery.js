/**
 * Starscape v3 — gallery: thumbnails that open in a lightbox.
 *
 * Framework-free and dependency-free. Pairs with components/gallery.css; the
 * markup contract and bindings (plain HTML, Astro, React) are in the
 * package README, "Gallery". Ported from starscape.biz's src/kit/gallery
 * (2026-10-21); this package is now the shared home.
 *
 *   import { initGalleries } from '@starlove/ui/gallery';
 *   const undo = initGalleries();   // every [data-gallery] on the page
 *   // …
 *   undo();
 *
 * Idempotent. SSR-safe: the pure helpers run anywhere, and only
 * initGalleries touches the DOM. Returns a teardown function.
 *
 * The lightbox is a native <dialog> on <body>. Back closes it (a history
 * entry of its own, the URL unchanged: see onPop). Arrows, Home and End
 * step; once a tall image fills the width, the scroll keys scroll it, Home
 * and End to its top and foot (onKey). Motion, reduced motion and capture
 * mode (<html data-shot>) are all the stylesheet's: this file only toggles
 * classes. Budget: 4 KB gzipped, minified (test/gallery-weight.test.mjs).
 */
import { isSafeUrl } from './url.js';

/** The image after (+1) or before (-1) i, wrapping at the ends. */
export const step = (i, delta, n) => (n ? (((i + delta) % n) + n) % n : 0);
export const position = (i, n) => `Image ${i + 1} of ${n}`;
const SPACE = /[\t\n\f\r ]/;
/**
 * A srcset's width candidates, smallest first, read as the HTML standard reads
 * them: a URL runs to whitespace, so commas inside one (CDN paths, data: URLs)
 * stay. A candidate counts only with exactly one width above zero ("960w");
 * density candidates and anything malformed are skipped.
 */
export function parseSrcset(srcset) {
  const s = srcset ?? '';
  const out = [];
  let i = 0;
  while (i < s.length) {
    while (i < s.length && (SPACE.test(s[i]) || s[i] === ','))
      i++;
    if (i >= s.length)
      break;
    const start = i;
    while (i < s.length && !SPACE.test(s[i]))
      i++;
    let url = s.slice(start, i);
    const descriptors = [];
    if (url.endsWith(','))
      url = url.replace(/,+$/, '');
    else {
      // Descriptors run to the next comma outside parentheses.
      let d = '';
      let parens = false;
      for (; i < s.length; i++) {
        const c = s[i];
        if (parens) {
          d += c;
          if (c === ')')
            parens = false;
        }
        else if (c === ',') {
          i++;
          break;
        }
        else if (SPACE.test(c)) {
          if (d)
            descriptors.push(d);
          d = '';
        }
        else {
          d += c;
          if (c === '(')
            parens = true;
        }
      }
      if (d)
        descriptors.push(d);
    }
    const w = descriptors.length === 1 ? /^(\d+)w$/.exec(descriptors[0]) : null;
    if (url && w && Number(w[1]) > 0)
      out.push({ url, w: Number(w[1]) });
  }
  return out.sort((a, b) => a.w - b.w);
}
/** The smallest candidate at least `need` pixels wide, or the largest there is. */
export const pickSource = (set, need) => set.find((s) => s.w >= need) ?? set[set.length - 1] ?? null;
/**
 * The image's drawn size on a stage of sw × sh. Fit shows all of it, filling
 * the width shows it as wide as the stage for scrolling; neither enlarges it.
 */
export function fitBox(w, h, sw, sh, fill) {
  const k = fill ? Math.min(1, sw / w) : Math.min(1, sw / w, sh / h);
  return { width: Math.round(w * k), height: Math.round(h * k) };
}
/** Whether filling the width is worth offering: the image overflows the stage and fit shrinks it to under three quarters. */
export function canFill(w, h, sw, sh) {
  const fit = fitBox(w, h, sw, sh, false);
  const fill = fitBox(w, h, sw, sh, true);
  return fill.height > sh && fit.width < fill.width * 0.75;
}
/**
 * A touch gesture's verdict: 1 for the next image (finger moved left), -1 for
 * the previous one, 0 for neither. It must be mostly horizontal, and either
 * long (48 px) or a quick flick (24 px at 0.4 px a millisecond).
 */
export function swipe(dx, dy, ms) {
  if (![dx, dy, ms].every(Number.isFinite))
    return 0;
  const ax = Math.abs(dx);
  if (ax < 24 || ax < 2 * Math.abs(dy))
    return 0;
  if (ax < 48 && ax / Math.max(ms, 1) < 0.4)
    return 0;
  return dx < 0 ? 1 : -1;
}
/** A size from data-width or data-height: a finite number above zero, or else the fallback (at least 1). */
export function dimension(value, fallback) {
  const n = Number(value);
  if (value && Number.isFinite(n) && n > 0)
    return n;
  return Number.isFinite(fallback) && fallback > 0 ? fallback : 1;
}
/** Whether the browser has a modal dialog. Without one, the thumbnails stay plain links to the images. */
export function supportsDialog(scope = globalThis) {
  const D = scope.HTMLDialogElement;
  return typeof D === 'function' && typeof D.prototype?.showModal === 'function';
}
/** Words the lightbox says. Pass your own to initGalleries to translate them. */
export const LABELS = {
  close: 'Close',
  previous: 'Previous image',
  next: 'Next image',
  fill: 'Fill width',
  fit: 'Fit to screen',
  /** The lightbox's name when the gallery has no aria-label or aria-labelledby. */
  dialog: 'Images',
  position,
};
/*
 * Back closes the lightbox. Opening one adds a history entry with the URL
 * unchanged (the page's own state plus this key), so Back, a phone's back
 * gesture or history.back() takes that entry away and the lightbox closes
 * instead of the page going. Closing it any other way steps back over the
 * entry, so the next Back leaves the page as it always did. An entry left
 * over (Forward after Back, or a reload while open) is stepped over too, or
 * serves the next lightbox. One listener for every gallery on the page.
 */
const KEY = 'galleryLightbox';
const ours = () => !!history.state?.[KEY];
let current = null; // the open lightbox's <dialog>
let stepping = false; // our own step back, not yet landed
let users = 0;
function addEntry() {
  const s = history.state;
  try {
    history.pushState(s && typeof s === 'object' ? { ...s, [KEY]: 1 } : { [KEY]: 1 }, '');
  }
  catch {
    // A sandboxed document may refuse; Back then leaves the page, as before.
  }
}
function onPop() {
  if (stepping) {
    stepping = false;
    // A lightbox opened while the step was on its way: its entry, now.
    if (current?.open)
      addEntry();
  }
  else if (current?.open)
    current.close();
  else
    leave();
}
/** Steps back over a lightbox's entry once it has closed some other way than Back, or is left over. */
function leave() {
  if (ours() && !stepping) {
    stepping = true;
    history.back();
  }
}
const enhanced = new WeakMap();
/**
 * Enhances every [data-gallery] under root (or root itself) that isn't yet:
 * safe to call again, and on markup added later. Returns a function that
 * undoes what this call did.
 *
 * An open lightbox holds one history entry, its URL unchanged, so Back
 * closes it; closed any other way, it steps back over the entry. The undo
 * closes an open lightbox and takes its entry with it.
 */
export function initGalleries(root = document, options = {}) {
  // Without a modal dialog, a cancelled click would lose the link; leave the links be.
  if (!supportsDialog())
    return () => { };
  const labels = { ...LABELS, ...options.labels };
  const found = [...root.querySelectorAll('[data-gallery]')];
  if (root instanceof HTMLElement && root.matches('[data-gallery]'))
    found.unshift(root);
  const undo = [];
  for (const list of found) {
    if (enhanced.has(list))
      continue;
    const off = enhance(list, labels);
    enhanced.set(list, off);
    undo.push(() => {
      off();
      enhanced.delete(list);
    });
  }
  return () => undo.splice(0).forEach((f) => f());
}
function el(tag, cls, text = '') {
  const e = document.createElement(tag);
  e.className = cls;
  if (text)
    e.textContent = text;
  return e;
}
function button(cls, label) {
  const b = el('button', `gallery-btn ${cls}`);
  b.type = 'button';
  b.append(el('span', 'gallery-sr', label));
  return b;
}
function enhance(list, L) {
  let ui = null;
  let items = [];
  let index = 0;
  let filled = false;
  let shown = 0; // the width of the file the lightbox shows now
  let token = 0;
  let opener = null;
  let touch = null;
  let swiped = 0;
  // Only links that are safe to follow join the lightbox (the 3.4.0
  // security review); any other link keeps its native behaviour, as without JavaScript.
  const links = () => [...list.querySelectorAll('a[href]')].filter((a) => isSafeUrl(a.href));
  const mark = (on) => links().forEach((a) => (on ? a.setAttribute('aria-haspopup', 'dialog') : a.removeAttribute('aria-haspopup')));
  function item(a) {
    const img = a.querySelector('img');
    const w = dimension(a.dataset.width, img?.naturalWidth ?? 0);
    const h = dimension(a.dataset.height, img?.naturalHeight ?? 0);
    const set = parseSrcset(a.dataset.srcset).filter((c) => isSafeUrl(c.url, { image: true }));
    return { a, w, h, set: set.length ? set : [{ url: a.href, w }], alt: img?.alt ?? '', caption: a.dataset.caption ?? '' };
  }
  function name() {
    const ids = list.getAttribute('aria-labelledby');
    const by = ids && ids.split(/\s+/).map((id) => document.getElementById(id)?.textContent?.trim()).filter(Boolean).join(' ');
    return list.getAttribute('aria-label') || by || L.dialog;
  }
  function build() {
    const dialog = el('dialog', 'gallery-dialog');
    const bar = el('div', 'gallery-bar');
    const fill = button('gallery-fill', '');
    fill.setAttribute('aria-keyshortcuts', 'F');
    const fillText = el('span', '');
    fill.replaceChildren(fillText, el('kbd', '', 'F'));
    fill.lastElementChild.setAttribute('aria-hidden', 'true');
    const close = button('gallery-close', L.close);
    close.autofocus = true;
    bar.append(fill, close);
    const prev = button('gallery-prev', L.previous);
    const next = button('gallery-next', L.next);
    const stage = el('div', 'gallery-stage');
    const img = el('img', 'gallery-img');
    img.decoding = 'async';
    img.draggable = false;
    stage.append(img);
    const foot = el('div', 'gallery-foot');
    const caption = el('p', 'gallery-caption');
    const dots = el('div', 'gallery-dots');
    dots.setAttribute('aria-hidden', 'true');
    foot.append(caption, dots);
    const status = el('p', 'gallery-sr gallery-status');
    status.setAttribute('aria-live', 'polite');
    status.setAttribute('aria-atomic', 'true');
    dialog.append(bar, prev, stage, next, foot, status);
    // On the body, not beside the list: a framework (React) owns the list's
    // surroundings and may patch a stranger away. The top layer ignores where it sits.
    document.body.append(dialog);
    close.addEventListener('click', () => dialog.close());
    prev.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => go(1));
    fill.addEventListener('click', toggle);
    dialog.addEventListener('close', onClose);
    stage.addEventListener('click', (e) => {
      if (Date.now() - swiped < 400)
        return;
      if (e.target === img)
        toggle();
      else if (e.target === stage)
        dialog.close();
    });
    stage.addEventListener('pointerdown', (e) => {
      touch = e.pointerType !== 'mouse' && e.isPrimary ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null;
    });
    stage.addEventListener('pointercancel', () => (touch = null));
    stage.addEventListener('pointerup', (e) => {
      if (!touch || !e.isPrimary)
        return;
      const d = swipe(e.clientX - touch.x, e.clientY - touch.y, e.timeStamp - touch.t);
      touch = null;
      if (d) {
        swiped = Date.now();
        go(d);
      }
    });
    return { dialog, fill, fillText, close, prev, next, stage, img, caption, dots, status };
  }
  function open(a) {
    items = links().map(item);
    mark(true);
    ui ??= build();
    const { dialog, prev, next, dots } = ui;
    dialog.setAttribute('aria-label', name());
    const many = items.length > 1;
    prev.hidden = next.hidden = dots.hidden = !many;
    dots.replaceChildren(...items.map(() => document.createElement('i')));
    opener = a;
    filled = false;
    dialog.showModal();
    current = dialog;
    // Its own history entry, so Back closes it: unless a step back is on its
    // way (onPop adds it then), or one is left over to serve it.
    if (!stepping && !ours())
      addEntry();
    addEventListener('resize', onResize);
    // On the document, not the dialog: a click on the image leaves focus on the body.
    document.addEventListener('keydown', onKey);
    show(Math.max(0, items.findIndex((x) => x.a === a)), 0);
  }
  function onClose() {
    if (!current?.open)
      current = null;
    removeEventListener('resize', onResize);
    document.removeEventListener('keydown', onKey);
    token++;
    // Closed by Close, Escape, a click beside the image or a teardown: its entry goes too.
    // Closed by Back, the entry is gone already.
    leave();
    opener?.focus();
    opener = null;
  }
  function go(delta, to = step(index, delta, items.length)) {
    if (items.length > 1 && to !== index)
      show(to, Math.sign(delta));
  }
  /** The stage's inner size. */
  function room() {
    const { stage } = ui;
    const cs = getComputedStyle(stage);
    return [stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)];
  }
  /** Sizes the image for the stage and mode, and returns the file to show. */
  function layout(it) {
    const { dialog, fill, fillText, close, stage, img } = ui;
    let [sw, sh] = room();
    const can = canFill(it.w, it.h, sw, sh);
    filled &&= can;
    // A control about to go mustn't take focus with it.
    const active = document.activeElement;
    if ((!can && active === fill) || (!filled && active === stage))
      close.focus();
    dialog.classList.toggle('can-fill', can);
    dialog.classList.toggle('is-filled', filled);
    fill.hidden = !can;
    fillText.textContent = filled ? L.fit : L.fill;
    if (filled) {
      stage.tabIndex = 0;
      [sw, sh] = room();
    }
    else
      stage.removeAttribute('tabindex');
    const box = fitBox(it.w, it.h, sw, sh, filled);
    img.style.width = `${box.width}px`;
    img.style.height = `${box.height}px`;
    return pickSource(it.set, box.width * (devicePixelRatio || 1));
  }
  function show(i, dir) {
    const { caption, dots, status, dialog, img } = ui;
    index = i;
    const it = items[i];
    dialog.dataset.index = String(i);
    // The new size applies now and the new file once it has decoded; until then
    // another image's file is hidden, or it would be drawn stretched to the new
    // size. Known by its link, not its place: a gallery may change between viewings.
    if (img.dataset.href !== it.a.href)
      img.classList.add('is-loading');
    img.alt = it.alt;
    const src = layout(it);
    ui.stage.scrollTop = 0;
    caption.textContent = it.caption;
    caption.hidden = !it.caption;
    [...dots.children].forEach((d, k) => d.classList.toggle('is-current', k === i));
    status.textContent = `${L.position(i, items.length)}. ${it.alt}`;
    load(src, it, i, dir);
    for (const d of [-1, 1]) {
      const n = items[step(i, d, items.length)];
      if (n && n !== it) {
        // The same choice the neighbour will make, so stepping finds it cached.
        const pre = new Image();
        pre.decoding = 'async';
        pre.src = pickSource(n.set, fitBox(n.w, n.h, ...room(), false).width * (devicePixelRatio || 1)).url;
      }
    }
  }
  /** Shows a file once it has decoded, so the old image stays until the new one is ready. */
  function load(src, it, i, dir) {
    const { img } = ui;
    const t = ++token;
    const pre = new Image();
    pre.src = src.url;
    pre.decode().catch(() => { }).then(() => {
      if (t !== token)
        return;
      img.src = src.url;
      img.alt = it.alt;
      img.width = it.w;
      img.height = it.h;
      img.dataset.index = String(i);
      img.dataset.href = it.a.href;
      img.classList.remove('is-loading');
      shown = src.w;
      if (dir === null)
        return;
      img.style.setProperty('--gallery-dir', String(dir));
      img.classList.add('is-in');
      void img.offsetWidth;
      img.classList.remove('is-in');
    });
  }
  /** After a resize or a change of mode: a larger file if the image is now drawn larger. */
  function refit() {
    const it = items[index];
    const src = layout(it);
    if (src.w > shown)
      load(src, it, index, null);
  }
  function toggle() {
    const { dialog, stage } = ui;
    if (!dialog.classList.contains('can-fill'))
      return;
    filled = !filled;
    refit();
    stage.scrollTop = 0;
  }
  function onResize() {
    refit();
  }
  function onKey(e) {
    if (e.altKey || e.ctrlKey || e.metaKey)
      return;
    const { stage } = ui;
    const k = e.key;
    // Filled, the scroll keys scroll the image, Home and End to its top and foot,
    // rather than step; a focused stage is scrolled by the browser's own keys.
    const scroll = filled && /^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End)$/.test(k);
    if (scroll && e.target === stage)
      return;
    if (scroll) {
      const by = k === 'Home' || k === 'End' ? stage.scrollHeight : k.startsWith('Page') ? stage.clientHeight * 0.9 : 48;
      stage.scrollBy({ top: /Up$|Home/.test(k) ? -by : by });
    }
    else if (k === 'ArrowRight')
      go(1);
    else if (k === 'ArrowLeft')
      go(-1);
    else if (k === 'Home')
      go(-1, 0);
    else if (k === 'End')
      go(1, items.length - 1);
    else if (k === 'f' || k === 'F')
      toggle();
    else
      return;
    e.preventDefault();
  }
  const onClick = (e) => {
    const a = e.target.closest?.('a[href]');
    if (!a || !list.contains(a) || !isSafeUrl(a.href) || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
      return;
    e.preventDefault();
    try {
      open(a);
    }
    catch {
      location.assign(a.href);
    }
  };
  list.addEventListener('click', onClick);
  if (!users++)
    addEventListener('popstate', onPop);
  mark(true);
  return () => {
    list.removeEventListener('click', onClick);
    removeEventListener('resize', onResize);
    document.removeEventListener('keydown', onKey);
    mark(false);
    if (ui) {
      const { dialog } = ui;
      // Closed here and now, not by the close event later, so its history entry
      // goes before the popstate listener might.
      dialog.removeEventListener('close', onClose);
      if (dialog.open) {
        dialog.close();
        onClose();
      }
      dialog.remove();
      ui = null;
    }
    if (!--users) {
      removeEventListener('popstate', onPop);
      stepping = false;
    }
  };
}
