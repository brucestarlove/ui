/**
 * Starscape v3 — the long-exposure sky.
 *
 * A polar star chart centred on a star, with star trails that lengthen like a
 * long exposure, and optionally a wordmark cut out of a scrim so the letters
 * become windows onto the sky. A second sky look beside the `starscape`
 * background (starscape.js), which stays as it is.
 *
 *   import { initSkies } from '@starlove/ui/sky';
 *   const undo = initSkies();   // every [data-sky-hero] and [data-sky-turn]
 *
 *   import { Sky } from '@starlove/ui/sky';
 *   const sky = new Sky(document.querySelector('.sky'), { pole: star });
 *   sky.destroy();
 *
 * Pairs with components/sky.css. Markup, options and bindings (plain HTML,
 * Astro, React): the package README, "Sky".
 *
 * Ported from starscape.biz (src/scripts/sky.ts, hero.ts and footer-sky.ts,
 * 2026-10-22; the pure parts are sky-math.js and sky-speed.js). Every trail is
 * an arc around the same pole, so the whole trail layer turns rigidly. That
 * gives a cheap architecture:
 *
 *   .sky (container: a static night sky and galactic band in CSS)
 *     canvas.sky-trails  2R x 2R square centred on the pole. Drawn once, then
 *                        only the new sliver of each arc is added as the
 *                        exposure grows. The compositor rotates it (Web
 *                        Animations), so turning costs no JavaScript. Never
 *                        redraw every trail per frame: the first concept did,
 *                        and fell to 12 fps.
 *     canvas.sky-front   static: scrim with letter-shaped holes, letter
 *                        outlines, the polar grid and the reticle.
 *                        Repainted only on resize, theme or font changes.
 *
 * Exposure only ever grows within a visit: the sky keeps the light it has
 * collected. 15 degrees of arc is one hour; 360 degrees is a sidereal day.
 * While the sky is on screen the exposure keeps developing at `drift` degrees
 * a second, up to `max` (sky-speed.js: Bruce's approved speed by default).
 *
 * Loading (Bruce, 2026-10-22: the text first, even on 3G, and the heavy sky
 * after). Importing this module does nothing: no canvas, observer or listener
 * exists until a function is called, so it can arrive as a deferred module or
 * by dynamic import. The sky keeps biz's waits: the letters are cut only after
 * document.fonts.ready (and their own face) settle, the full turn starts only
 * when its section comes within 60% of a screen of the window, and between
 * slivers a developing sky sleeps on a timer instead of waking every frame.
 * Until the engine draws, the container shows CSS's still night sky.
 *
 * What ss-ui adds to biz's engine:
 *   - theme, motion and capture mode from prefs.js: the theme in effect
 *     (resolvedTheme), followed live from prefs' event, <html>'s attributes and
 *     the OS; `instant` defaults to capture mode (<html data-shot>);
 *   - colours from --sky-* properties on the container, which
 *     components/sky.css maps onto the tokens (biz's colours are the fallbacks);
 *   - `start: 0` opens on point stars (starscape.app's shutter);
 *   - the wordmark's font from the slot's CSS or `wordmark.font` (the Starscape
 *     layer's is Hubot Sans Expanded), fitted by its drawn ink (biz's fitInk) and kept inside
 *     the slot whatever the font's proportions, with biz's WebKit faux stretch
 *     (`wordmark.fauxStretch`) where canvas can't stretch type;
 *   - state on attributes: the container gets data-drawn once it has drawn, the
 *     wordmark slot data-cut once its letters are cut;
 *   - destroy(): canvases, observers, listeners, timers and the animation go.
 */
import { capture, onPrefs, reducedMotion, resolvedTheme } from './prefs.js';
import { WORDMARK_STACK_BELOW, clamp, degreesPerPixel, develop, exposureMinutes, footerTarget, heroTarget, mulberry32, nextExposure, reach, stepFrames } from './sky-math.js';
import { SPEEDS, parseSpeed } from './sky-speed.js';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const BRIGHTNESS = [
  { alpha: 0.26, width: 0.8 },
  { alpha: 0.5, width: 1.05 },
  { alpha: 0.86, width: 1.5 },
];
const MAX_CANVAS = 4096; // stay well inside iOS canvas limits
// WebKit can't stretch canvas text, so it draws the 100% width scaled to match 125%.
const FAUX_STRETCH = 1.19;
// The canvas colours: each is read from this property on the container, where
// components/sky.css maps it onto the tokens; these are the fallbacks, biz's own.
const COLOURS = {
  // Stars by temperature: blue-white, white, warm; and the brightest stars' heads.
  '--sky-star-cool': [196, 214, 255, 1],
  '--sky-star-white': [240, 244, 255, 1],
  '--sky-star-warm': [255, 224, 186, 1],
  '--sky-star-head': [255, 255, 255, 0.9],
  // Night: the scrim, the grid and reticle's ink, the letters' outline (the star mark's cyan).
  '--sky-night-scrim': [8, 12, 26, 0.74],
  '--sky-night-ink': [168, 192, 255, 1],
  '--sky-night-outline': [92, 196, 236, 0.9],
  // Day: the parchment scrim with its two earth stains, ink for the grid and
  // reticle, and the letters' outline: the star mark's cyan at its own depth.
  '--sky-day-scrim': [245, 236, 214, 1],
  '--sky-day-stain-1': [79, 112, 72, 0.16],
  '--sky-day-stain-2': [184, 137, 61, 0.18],
  '--sky-day-ink': [29, 37, 40, 1],
  '--sky-day-outline': [32, 140, 192, 0.95],
};
const STRETCHES = [[50, 'ultra-condensed'], [62.5, 'extra-condensed'], [75, 'condensed'], [87.5, 'semi-condensed'], [100, 'normal'], [112.5, 'semi-expanded'], [125, 'expanded'], [150, 'extra-expanded'], [200, 'ultra-expanded']];

/** The engine's defaults. `instant` defaults to capture mode, read when a sky starts. */
export const DEFAULTS = {
  poleFallback: [0.5, 0.3],
  density: 0.00075,
  grid: true,
  reticle: true,
  scrim: true,
  ...SPEEDS.approved,
  seed: 0x5ca1ab1e,
  start: 12,
  still: 24,
  alwaysNight: false,
  instantExposure: 18,
};

const noop = () => {};
const markJS = () => document.documentElement.setAttribute('data-js', '');
const rgba = (c, alpha = 1) => `rgba(${c[0]},${c[1]},${c[2]},${Math.round(c[3] * alpha * 1e4) / 1e4})`;

/** A CSS colour as [r, g, b, a], read by the canvas's own parser; null when it isn't one. */
function parseColour(ctx, value) {
  if (!value)
    return null;
  ctx.fillStyle = '#010203';
  ctx.fillStyle = value;
  const v = String(ctx.fillStyle);
  if (v === '#010203')
    return value.replace(/\s/g, '').toLowerCase() === '#010203' ? [1, 2, 3, 1] : null;
  if (v[0] === '#')
    return [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16), 1];
  const n = (v.match(/[\d.]+/g) ?? []).map(Number);
  // color(srgb r g b / a) has channels from 0 to 1.
  const k = v.startsWith('color(') ? 255 : 1;
  return n.length >= 3 ? [n[0] * k, n[1] * k, n[2] * k, n[3] ?? 1] : null;
}

/** A computed font-stretch ("125%", or a keyword) as a percentage. */
function stretchPercent(value) {
  if (!value || value === 'normal')
    return 100;
  if (value.endsWith('%'))
    return parseFloat(value) || 100;
  return STRETCHES.find(([, k]) => k === value)?.[0] ?? 100;
}
const stretchKeyword = (pct) => STRETCHES.reduce((a, b) => (Math.abs(b[0] - pct) < Math.abs(a[0] - pct) ? b : a))[1];

const stretchWorks = new Map();
/** Whether canvas text can really be stretched here (Chromium and Firefox can, WebKit can't). */
function canvasStretchWorks(ctx, family, keyword) {
  const key = `${keyword} ${family}`;
  if (stretchWorks.has(key))
    return stretchWorks.get(key);
  let works = false;
  if ('fontStretch' in ctx) {
    ctx.save();
    ctx.font = `800 100px ${family}`;
    ctx.fontStretch = 'normal';
    const a = ctx.measureText('STARSCAPE').width;
    ctx.fontStretch = keyword;
    const b = ctx.measureText('STARSCAPE').width;
    ctx.restore();
    works = Math.abs(b - a) > a * 0.05;
  }
  stretchWorks.set(key, works);
  return works;
}

/**
 * A wordmark slot's own words, for the `wordmark.lines` option: its text on one
 * line, or split at its <wbr> where the slot is narrower than 560px (the same
 * place the text breaks without JavaScript). Uppercased when the slot's CSS
 * says text-transform: uppercase. "Star<wbr>scape" gives STARSCAPE, or STAR
 * over SCAPE: starscape.biz's wordmark (sky-math.js, wordmarkLines).
 */
export function slotLines(slot) {
  const parts = [''];
  const walk = (node) => {
    for (const n of node.childNodes) {
      if (n.nodeType === 3)
        parts[parts.length - 1] += n.data;
      else if (n.nodeName === 'WBR')
        parts.push('');
      else if (n.nodeType === 1)
        walk(n);
    }
  };
  walk(slot);
  const upper = getComputedStyle(slot).textTransform === 'uppercase';
  const tidy = (s) => {
    const t = s.replace(/\s+/g, ' ').trim();
    return upper ? t.toUpperCase() : t;
  };
  const whole = tidy(parts.join(''));
  const lines = parts.map(tidy).filter(Boolean);
  return (width) => (width < WORDMARK_STACK_BELOW && lines.length > 1 ? lines : [whole]);
}

/**
 * The engine: one sky on one container. It appends two canvases to `host` and
 * draws until destroy(). See the module header and the README for the options.
 */
export class Sky {
  constructor(host, options = {}) {
    markJS();
    this.host = host;
    const o = { ...DEFAULTS, instant: capture() };
    for (const [k, v] of Object.entries(options))
      if (v !== undefined)
        o[k] = v;
    if (o.wordmark && typeof o.wordmark.lines !== 'function') {
      const lines = o.wordmark.lines;
      o.wordmark = { ...o.wordmark, lines: lines ? () => lines : slotLines(o.wordmark.slot) };
    }
    this.o = o;
    this.trails = document.createElement('canvas');
    this.front = document.createElement('canvas');
    this.trails.className = 'sky-trails';
    this.front.className = 'sky-front';
    this.E = 0; // exposure already drawn, degrees
    this.target = 0; // exposure we're heading to
    this.visible = true;
    this.fontsReady = false;
    this.raf = 0;
    this.wake = 0; // while developing, a timer that brings the frame the next sliver is due in
    this.slept = false; // the last gap between frames was a sleep, not frame time
    this.lastTick = 0;
    this.groups = [];
    this.stars = [];
    this.w = 0;
    this.h = 0;
    this.dpr = 1;
    this.R = 0;
    this.tScale = 1;
    this.pxPerDeg = 1;
    this.minStep = 0.1; // degrees of new trail worth drawing: about a pixel at the rim
    this.pole = null;
    this.probe = null; // where fitInk reads a line's ink, made when first needed
    this.fitted = null; // the last layout's lines, kept while the slot and the face stay
    this.dead = false;
    this.queued = false;
    // A sky that opens (or rests) at 0° shows its stars as points.
    this.points = o.start <= 0 || o.still <= 0 || o.instantExposure <= 0;
    host.append(this.trails, this.front);
    const still = o.instant || reducedMotion();
    this.scrimIn = still ? 1 : 0;

    this.spin = this.trails.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-360deg)' }], {
      duration: o.period * 1000,
      iterations: Infinity,
    });
    if (still)
      this.spin.pause();

    this.tick = this.tick.bind(this);
    this.onVisibility = () => {
      // A tab coming back resumes from where it was, without counting the time away.
      this.lastTick = 0;
      this.kick();
    };
    const relayout = () => this.layout();
    const resize = new ResizeObserver(relayout);
    resize.observe(host);
    if (o.wordmark)
      resize.observe(o.wordmark.slot);
    const seen = new IntersectionObserver((entries) => {
      this.visible = entries[entries.length - 1].isIntersecting;
      this.syncMotion();
    });
    seen.observe(host);
    // The theme and motion, from prefs' event, from <html>'s attributes for apps
    // that set them directly, and from the OS for apps that never call initPrefs.
    const prefs = () => this.prefsChanged();
    const attrs = new MutationObserver(prefs);
    attrs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-motion'] });
    this.observers = [resize, seen, attrs];
    this.media = typeof matchMedia === 'function'
      ? ['(prefers-color-scheme: dark)', '(prefers-reduced-motion: reduce)'].map((q) => matchMedia(q))
      : [];
    for (const m of this.media)
      m.addEventListener('change', prefs);
    this.unprefs = onPrefs(prefs);
    this.unmedia = () => this.media.forEach((m) => m.removeEventListener('change', prefs));
    document.addEventListener('visibilitychange', this.onVisibility);

    // The wordmark face must be loaded before the letters can be cut.
    const fonts = document.fonts;
    const faces = !fonts ? [] : o.wordmark ? [fonts.load(this.wordmarkFont(100)), fonts.ready] : [fonts.ready];
    Promise.all(faces.map((p) => Promise.resolve(p).catch(noop))).then(() => {
      if (this.dead)
        return;
      this.fontsReady = true;
      this.layout();
      this.kick();
    });
    this.layout();

    // The opening shutter. After it, the exposure develops while the sky is on screen (tick).
    this.setTarget(o.instant ? o.instantExposure : reducedMotion() ? o.still : o.start);
  }

  /** Degrees of exposure drawn so far. */
  get exposure() {
    return this.E;
  }

  /** Whether the exposure is developing on its own: on screen, in motion, short of its limit. */
  developing() {
    return this.o.drift > 0 && this.visible && !document.hidden && !this.o.instant && !reducedMotion() && this.target < this.o.max;
  }

  /** Spin only while visible, and never under reduced motion or in capture mode. */
  syncMotion() {
    if (this.o.instant || this.dead)
      return;
    if (reducedMotion()) {
      this.spin.pause();
      this.scrimIn = 1;
      this.setTarget(this.o.still);
    }
    else if (this.visible) {
      this.spin.play();
      this.kick();
    }
    else
      this.spin.pause();
  }

  /** The theme or motion changed: once per change, however many signals carried it. */
  prefsChanged() {
    if (this.queued || this.dead)
      return;
    this.queued = true;
    queueMicrotask(() => {
      this.queued = false;
      if (this.dead)
        return;
      this.syncMotion();
      this.paintFront();
    });
  }

  /** The wordmark's face: `wordmark.font` where given, else the slot's own CSS. */
  wordmarkFace() {
    const wm = this.o.wordmark;
    const cs = getComputedStyle(wm.slot);
    const f = wm.font ?? {};
    return {
      family: f.family ?? cs.fontFamily ?? 'sans-serif',
      weight: String(f.weight ?? (cs.fontWeight || '800')),
      stretch: stretchPercent(f.stretch ?? cs.fontStretch),
    };
  }

  wordmarkFont(size) {
    const { family, weight } = this.wordmarkFace();
    return `${weight} ${size}px ${family}`;
  }

  polePosition() {
    const c = this.host.getBoundingClientRect();
    if (this.o.pole) {
      const p = this.o.pole.getBoundingClientRect();
      if (p.width)
        return [p.left + p.width / 2 - c.left, p.top + p.height / 2 - c.top];
    }
    return [c.width * this.o.poleFallback[0], c.height * this.o.poleFallback[1]];
  }

  /** Measure again, after the pole moved without the container resizing. */
  refresh() {
    if (!this.dead)
      this.layout();
  }

  layout() {
    if (this.dead)
      return;
    const rect = this.host.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const [px, py] = this.polePosition();
    const R = reach(w, h, px, py);
    const changed = w !== this.w || h !== this.h || dpr !== this.dpr || R !== this.R || !this.pole ||
      Math.abs(px - this.pole[0]) > 0.5 || Math.abs(py - this.pole[1]) > 0.5;
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.pole = [px, py];
    if (changed) {
      this.R = R;
      this.minStep = degreesPerPixel(R);
      this.pxPerDeg = Math.max(w, h) / 70;
      // Trails: soft lines tolerate a lower resolution, which keeps memory sane.
      this.tScale = Math.min(dpr, 1.5, MAX_CANVAS / (2 * R));
      this.trails.width = Math.round(2 * R * this.tScale);
      this.trails.height = Math.round(2 * R * this.tScale);
      Object.assign(this.trails.style, { width: `${2 * R}px`, height: `${2 * R}px`, left: `${px - R}px`, top: `${py - R}px` });
      this.front.width = Math.round(w * dpr);
      this.front.height = Math.round(h * dpr);
      Object.assign(this.front.style, { width: `${w}px`, height: `${h}px` });
      this.readStars();
      this.buildStars();
      if (this.points)
        this.drawPoints();
      const keep = this.E;
      this.E = 0;
      this.drawTrails(0, keep);
      this.E = keep;
    }
    this.paintFront();
  }

  /** The colour behind each --sky-* property on the container, or its fallback. */
  colours(names) {
    const cs = getComputedStyle(this.host);
    const ctx = this.front.getContext('2d');
    const out = {};
    for (const name of names)
      out[name] = parseColour(ctx, cs.getPropertyValue(name).trim()) ?? COLOURS[name];
    return out;
  }

  readStars() {
    const c = this.colours(['--sky-star-cool', '--sky-star-white', '--sky-star-warm', '--sky-star-head']);
    this.stars = [c['--sky-star-cool'], c['--sky-star-white'], c['--sky-star-warm']];
    this.head = c['--sky-star-head'];
  }

  buildStars() {
    const R = this.R;
    const rng = mulberry32(this.o.seed);
    const count = Math.min(3600, Math.round(Math.PI * R * R * this.o.density));
    const groups = [];
    for (let b = 0; b < 3; b++)
      for (let c = 0; c < 3; c++)
        groups.push({ b, c, list: [] });
    for (let i = 0; i < count; i++) {
      const r = Math.sqrt(rng()) * R;
      if (r < 12)
        continue;
      const u = rng();
      const b = u < 0.7 ? 0 : u < 0.93 ? 1 : 2;
      const cu = rng();
      const c = cu < 0.38 ? 0 : cu < 0.82 ? 1 : 2;
      groups[b * 3 + c].list.push({ r, phi: rng() * TAU });
    }
    this.groups = groups.filter((g) => g.list.length);
  }

  marked() {
    if (!this.host.hasAttribute('data-drawn'))
      this.host.setAttribute('data-drawn', '');
  }

  /** Every star as a point where it is now: the sky at 0°, as the shutter opens. */
  drawPoints() {
    const ctx = this.trails.getContext('2d');
    const R = this.R;
    ctx.setTransform(this.tScale, 0, 0, this.tScale, 0, 0);
    for (const g of this.groups) {
      const bright = BRIGHTNESS[g.b];
      const radius = bright.width * 0.75;
      ctx.fillStyle = rgba(this.stars[g.c], bright.alpha);
      ctx.beginPath();
      for (const s of g.list) {
        const x = R + Math.cos(s.phi) * s.r;
        const y = R + Math.sin(s.phi) * s.r;
        ctx.moveTo(x + radius, y);
        ctx.arc(x, y, radius, 0, TAU);
      }
      ctx.fill();
    }
    this.drawHeads(ctx);
    this.marked();
  }

  /** The brightest stars keep a point of light where they are now. */
  drawHeads(ctx) {
    const R = this.R;
    ctx.fillStyle = rgba(this.head);
    ctx.beginPath();
    for (const g of this.groups) {
      if (g.b !== 2)
        continue;
      for (const s of g.list) {
        const x = R + Math.cos(s.phi) * s.r;
        const y = R + Math.sin(s.phi) * s.r;
        ctx.moveTo(x + 1.2, y);
        ctx.arc(x, y, 1.2, 0, TAU);
      }
    }
    ctx.fill();
  }

  /** Add the arc slice [a, b] (degrees) to every trail. */
  drawTrails(a, b) {
    if (b <= a)
      return;
    const ctx = this.trails.getContext('2d');
    const R = this.R;
    ctx.setTransform(this.tScale, 0, 0, this.tScale, 0, 0);
    ctx.lineCap = 'butt';
    const full = b - a >= 359.99;
    const A = a * DEG;
    const B = Math.min(b, a + 360) * DEG;
    for (const g of this.groups) {
      const bright = BRIGHTNESS[g.b];
      ctx.lineWidth = bright.width;
      ctx.strokeStyle = rgba(this.stars[g.c], bright.alpha);
      ctx.beginPath();
      for (const s of g.list) {
        // The head leads (counter-clockwise on screen); the trail extends behind it.
        const s0 = s.phi + A;
        ctx.moveTo(R + Math.cos(s0) * s.r, R + Math.sin(s0) * s.r);
        if (full)
          ctx.arc(R, R, s.r, s0, s0 + TAU);
        else
          ctx.arc(R, R, s.r, s0, s.phi + B);
      }
      ctx.stroke();
    }
    if (a === 0)
      this.drawHeads(ctx);
    this.marked();
  }

  /** Expose at least this many degrees (never fewer than already drawn), up to max. */
  setTarget(deg) {
    if (this.dead)
      return;
    this.target = Math.min(this.o.max, Math.max(this.target, deg));
    this.kick();
  }

  kick() {
    if (this.raf || this.dead)
      return;
    if (this.wake) {
      // Asleep between slivers: carry on now, with the clock still running.
      clearTimeout(this.wake);
      this.wake = 0;
      this.raf = requestAnimationFrame(this.tick);
      return;
    }
    if (!(this.target > this.E + 0.01 || this.developing() || this.scrimIn < 1))
      return;
    this.lastTick = 0;
    this.raf = requestAnimationFrame(this.tick);
  }

  /**
   * One frame: develop the exposure by the time that has passed, then draw
   * whatever new trail is worth drawing (sky-math.js, nextExposure). A fast
   * scroll still exposes visibly, a slow device draws bigger slices rather
   * than taking longer, and a developing sky adds slivers of about a pixel, so
   * its trails lengthen smoothly. Between slivers the loop sleeps until the
   * next one is due instead of waking every frame, and it stops once nothing
   * is left to do, which leaves the main thread idle.
   */
  tick(now) {
    this.raf = 0;
    if (this.dead)
      return;
    const ms = this.lastTick ? now - this.lastTick : 1000 / 60;
    this.lastTick = now;
    const developing = this.developing();
    if (developing)
      this.target = develop(this.target, this.o.drift, ms, this.o.max);
    const next = nextExposure(this.E, this.target, {
      still: this.o.instant || reducedMotion(),
      developing,
      minStep: this.minStep,
      frames: stepFrames(ms, this.slept),
    });
    this.slept = false;
    if (next !== null) {
      this.drawTrails(this.E, next);
      this.E = next;
      this.o.onExposure?.(this.E);
    }
    if (this.scrimIn < 1 && this.fontsReady) {
      this.scrimIn = Math.min(1, this.scrimIn + 0.05);
      this.paintFront();
    }
    const gap = this.target - this.E;
    if (this.scrimIn < 1 || (gap > 0.01 && !(developing && gap < this.minStep))) {
      this.raf = requestAnimationFrame(this.tick);
    }
    else if (developing) {
      // At most half a second, so a frame never counts for more than develop() allows.
      const due = Math.min(500, ((this.minStep - gap) / this.o.drift) * 1000);
      if (due < 24)
        this.raf = requestAnimationFrame(this.tick);
      else {
        this.slept = true;
        this.wake = window.setTimeout(() => {
          this.wake = 0;
          this.raf = requestAnimationFrame(this.tick);
        }, due);
      }
    }
  }

  /**
   * The wordmark lines, each fitted to the slot's width by its drawn ink, then
   * all set at the widest line's size (one letter height, as the slot's text
   * has), then all shrunk together if that would make them
   * taller than the slot (a font wider or narrower than the slot's
   * proportions), each centred by its measured ink. CSS sizes the slot from
   * the same proportions (components/sky.css), so the page never shifts when
   * the letters arrive. The fit reads pixels, so it is kept while the slot and
   * the face stay as they are: the scrim's fade-in, which repaints every frame,
   * and a theme change reuse the same lines (starscape.biz's review, S1).
   */
  layoutWordmark(ctx) {
    const wm = this.o.wordmark;
    if (!wm || !this.fontsReady)
      return null;
    const slot = wm.slot.getBoundingClientRect();
    const c = this.host.getBoundingClientRect();
    if (!slot.width)
      return null;
    const { family, weight, stretch } = this.wordmarkFace();
    const key = [slot.left - c.left, slot.top - c.top, slot.width, slot.height, family, weight, stretch, wm.fauxStretch, this.dpr].join('|');
    if (this.fitted?.key === key)
      return this.fitted.lines;
    const wantStretch = stretch !== 100;
    const keyword = stretchKeyword(stretch);
    const native = wantStretch && canvasStretchWorks(ctx, family, keyword);
    const fauxScale = wantStretch && !native ? (wm.fauxStretch ?? FAUX_STRETCH) : 1;
    const out = [];
    // Measure large: Chromium rounds text metrics to whole pixels, which at 100px
    // would put the letters a few pixels off the slot's edges.
    const M = 1000;
    ctx.save();
    for (const text of wm.lines(slot.width)) {
      ctx.font = `${weight} ${M}px ${family}`;
      if ('fontStretch' in ctx)
        ctx.fontStretch = native ? keyword : 'normal';
      const m = ctx.measureText(text);
      const ink = (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) * fauxScale;
      const size = (M * slot.width) / ink;
      const line = {
        text, size, family, weight, keyword, native, fauxScale,
        left: m.actualBoundingBoxLeft * (size / M) * fauxScale,
        ascent: m.actualBoundingBoxAscent * (size / M),
        descent: m.actualBoundingBoxDescent * (size / M),
        width: slot.width,
        x: 0, y: 0,
      };
      this.fitInk(line, slot.width);
      out.push(line);
    }
    ctx.restore();
    // Every line at one size, the widest line's, so STAR over SCAPE keeps one
    // letter height, as the text does; each line is centred by its ink
    // (starscape.biz, round 16: Bruce compares the canvas with the slot's text).
    const one = Math.min(...out.map((l) => l.size));
    for (const l of out) {
      const r = one / l.size;
      l.size = one;
      l.left *= r;
      l.ascent *= r;
      l.descent *= r;
      l.width *= r;
    }
    let gap = out.length > 1 ? out[0].size * 0.075 : 0;
    let total = out.reduce((a, l) => a + l.ascent + l.descent, 0) + gap * (out.length - 1);
    // Never taller than the slot: shrink every line by the same factor.
    const k = total > slot.height ? slot.height / total : 1;
    if (k < 1) {
      for (const l of out) {
        l.size *= k;
        l.left *= k;
        l.ascent *= k;
        l.descent *= k;
        l.width *= k;
      }
      gap *= k;
      total *= k;
    }
    let y = slot.top - c.top + (slot.height - total) / 2;
    for (const l of out) {
      l.x = slot.left - c.left + (slot.width - l.width) / 2 + l.left;
      l.y = y + l.ascent;
      y += l.ascent + l.descent + gap;
    }
    this.fitted = { key, lines: out };
    return out;
  }

  /**
   * Fit a line to the width by its drawn ink (starscape.biz's fitInk). Text
   * metrics alone leave the letters a few pixels off the slot's edges: canvas
   * measureText in Chromium and WebKit's Skia ports rounds each glyph's bounds
   * out (to whole pixels up to 256px, to 1/64 of an em above it), and some
   * engines draw with rounded advances, so the metrics and the drawing
   * disagree; with a display face that put the letters 3 to 6px off centre, and biz's
   * test failed in WebKit without this. Twice: draw the line on a scratch
   * canvas, read its edges from the pixels, and scale it to fill the width.
   * Wherever the pixels can't be trusted, the metrics' fit stands.
   */
  fitInk(l, width) {
    try {
      for (let pass = 0; pass < 2; pass++) {
        const e = this.inkEdges(l);
        if (!e)
          return;
        const k = pass === 0 ? width / (e.left + e.right) : 1;
        l.size *= k;
        l.left = e.left * k;
        l.ascent = e.ascent * k;
        l.descent = e.descent * k;
        l.width = (e.left + e.right) * k;
      }
    }
    catch {
      // A read that throws (memory, a canvas size limit): keep the fit so far.
    }
    finally {
      // Give the scratch canvas's memory back until the next layout.
      if (this.probe)
        this.probe.width = this.probe.height = 0;
    }
  }

  /**
   * Where a line's ink falls, in CSS pixels from its pen, read from its pixels
   * to a fraction of one; or null, to keep the metrics' fit. Only four thin
   * strips across the edges the metrics predict are read, so a fit costs a few
   * milliseconds even on a 4K screen. Ink at a strip's outer side, a strip with
   * none, an edge far from the metrics' or a read that throws all mean the
   * pixels can't be trusted: some browsers add noise to every read, against
   * fingerprinting.
   */
  inkEdges(l) {
    // How far the ink may stray from the metrics: 6% of the em. A wide display
    // face drawn on whole pixels (Chromium here, WebKit's software canvas) lands
    // up to about 4.5% of an em from where measureText puts it (Hubot Sans
    // Expanded, measured 2026-11-22); at 4% the fit was refused in WebKit, and
    // in Chromium for the second pass of SCAPE, leaving the letters 1.5 to 3px
    // off centre.
    const m = Math.max(3, Math.ceil(l.size * 0.06));
    const pad = m + 2;
    const W = Math.ceil(l.width + 2 * pad);
    const H = Math.ceil(l.ascent + l.descent + 2 * pad);
    if (!(W > 0 && H > 0 && W * H <= 16e6))
      return null;
    // One scratch canvas per sky, made the first time and reused.
    const probe = (this.probe ??= document.createElement('canvas'));
    probe.width = W;
    probe.height = H;
    const ctx = probe.getContext('2d', { willReadFrequently: true });
    if (!ctx)
      return null;
    const px = pad + l.left;
    const py = pad + l.ascent;
    this.textAt(ctx, { ...l, x: px, y: py }, 'fill');
    // Where the metrics put the ink's edges on the probe.
    const L = Math.round(pad), R = Math.round(pad + l.width);
    const T = Math.round(pad), B = Math.round(pad + l.ascent + l.descent);
    const n = 2 * m + 1;
    // The most ink in each column of a vertical strip, or each row of a
    // horizontal one. Below 8 of 255 is the anti-aliasing's faintest fringe.
    const coverage = (x, y, w, h, byColumn) => {
      const d = ctx.getImageData(x, y, w, h).data;
      const out = new Array(byColumn ? w : h).fill(0);
      for (let j = 0; j < h; j++) {
        for (let i = 0; i < w; i++) {
          const a = d[(j * w + i) * 4 + 3];
          const k = byColumn ? i : j;
          if (a >= 8 && a > out[k])
            out[k] = a;
        }
      }
      return out;
    };
    // The first index holding ink, scanning from the strip's outer side; -1 if
    // the ink reaches that side (it runs on past the strip) or the strip has none.
    const edge = (c) => {
      const i = c.findIndex((a) => a > 0);
      return i > 0 ? i : -1;
    };
    const left = coverage(L - m, 0, n, H, true);
    const right = coverage(R - m, 0, n, H, true).reverse();
    const top = coverage(0, T - m, W, n, false);
    const bottom = coverage(0, B - m, W, n, false).reverse();
    const il = edge(left), ir = edge(right), it = edge(top), ib = edge(bottom);
    if (il < 0 || ir < 0 || it < 0 || ib < 0)
      return null;
    // A column a third covered puts the edge a third of a pixel in.
    const x0 = L - m + il + 1 - left[il] / 255;
    const x1 = R + m - ir + right[ir] / 255;
    const y0 = T - m + it + 1 - top[it] / 255;
    const y1 = B + m - ib + bottom[ib] / 255;
    const e = { left: px - x0, right: x1 - px, ascent: py - y0, descent: y1 - py };
    // Each edge within the strip's reach of the metrics', and the width and
    // height likewise (twice that), so a stray mark at a strip's inner side
    // can't carry the fit further than the metrics' own error. (This was the
    // metrics' rounding alone, 1/64 em and a pixel and a half: tighter than
    // whole-pixel advances and glyph bounds, so the pixels were refused.)
    const t = m;
    const tx = m;
    const near = (a, b, tol) => Math.abs(a - b) <= tol;
    if (!near(e.left, l.left, tx) || !near(e.right, l.width - l.left, tx) ||
        !near(e.ascent, l.ascent, t) || !near(e.descent, l.descent, t))
      return null;
    if (!near(e.left + e.right, l.width, Math.max(4, 0.02 * l.width, 2 * tx)) ||
        !near(e.ascent + e.descent, l.ascent + l.descent, Math.max(4, 0.02 * (l.ascent + l.descent), 2 * t)))
      return null;
    return e;
  }

  textAt(ctx, l, mode) {
    ctx.save();
    ctx.translate(l.x, l.y);
    if (l.fauxScale !== 1)
      ctx.scale(l.fauxScale, 1);
    ctx.font = `${l.weight} ${l.size}px ${l.family}`;
    if ('fontStretch' in ctx)
      ctx.fontStretch = l.native ? l.keyword : 'normal';
    if (mode === 'fill')
      ctx.fillText(l.text, 0, 0);
    else
      ctx.strokeText(l.text, 0, 0);
    ctx.restore();
  }

  paintFront() {
    if (!this.w || !this.pole || this.dead)
      return;
    const ctx = this.front.getContext('2d');
    const { w, h, dpr } = this;
    const day = resolvedTheme() === 'light' && !this.o.alwaysNight;
    const [px, py] = this.pole;
    const p = this.colours(day
      ? ['--sky-day-scrim', '--sky-day-stain-1', '--sky-day-stain-2', '--sky-day-ink', '--sky-day-outline']
      : ['--sky-night-scrim', '--sky-night-ink', '--sky-night-outline']);
    const ink = day ? p['--sky-day-ink'] : p['--sky-night-ink'];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // 1. Scrim with letter-shaped holes.
    const lines = this.layoutWordmark(ctx);
    if (this.o.scrim) {
      ctx.save();
      ctx.globalAlpha = this.scrimIn;
      ctx.fillStyle = rgba(day ? p['--sky-day-scrim'] : p['--sky-night-scrim']);
      ctx.fillRect(0, 0, w, h);
      if (day) {
        const stain = (c, x, y, r) => {
          const g = ctx.createRadialGradient(x, y, 0, x, y, r);
          g.addColorStop(0, rgba(c));
          g.addColorStop(1, rgba(c, 0));
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
        };
        stain(p['--sky-day-stain-1'], w * 0.08, h * 0.06, w * 0.6);
        stain(p['--sky-day-stain-2'], w * 0.95, h * 0.95, w * 0.55);
      }
      if (lines) {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#000';
        for (const l of lines)
          this.textAt(ctx, l, 'fill');
        ctx.globalCompositeOperation = 'source-over';
        if (!this.o.wordmark.slot.hasAttribute('data-cut'))
          this.o.wordmark.slot.setAttribute('data-cut', '');
      }
      ctx.restore();
    }

    // 2. Polar grid: declination every 10 degrees, hour lines every hour.
    if (this.o.grid) {
      const R = this.R;
      ctx.save();
      ctx.lineWidth = 1;
      for (let dec = 80; dec >= -60; dec -= 10) {
        const r = (90 - dec) * this.pxPerDeg;
        if (r > R)
          break;
        ctx.strokeStyle = rgba(ink, dec % 30 === 0 ? (day ? 0.2 : 0.11) : day ? 0.11 : 0.06);
        ctx.beginPath();
        ctx.arc(px, py, r, 0, TAU);
        ctx.stroke();
      }
      for (let hr = 0; hr < 24; hr++) {
        const a = (hr / 24) * TAU;
        ctx.strokeStyle = rgba(ink, hr % 6 === 0 ? (day ? 0.2 : 0.1) : day ? 0.08 : 0.045);
        const r0 = 10 * this.pxPerDeg;
        ctx.beginPath();
        ctx.moveTo(px + Math.cos(a) * r0, py + Math.sin(a) * r0);
        ctx.lineTo(px + Math.cos(a) * R, py + Math.sin(a) * R);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Letter outlines: the star mark's cyan, lit for the night and at its own depth by day.
    if (lines) {
      ctx.save();
      ctx.globalAlpha = this.scrimIn;
      ctx.lineJoin = 'round';
      ctx.lineWidth = day ? 1.6 : 1.4;
      ctx.strokeStyle = rgba(day ? p['--sky-day-outline'] : p['--sky-night-outline']);
      for (const l of lines)
        this.textAt(ctx, l, 'stroke');
      ctx.restore();
    }

    // 4. A finder reticle around the pole star.
    if (this.o.reticle) {
      ctx.save();
      ctx.strokeStyle = rgba(ink, day ? 0.45 : 0.32);
      ctx.lineWidth = 1;
      const r1 = 64;
      ctx.beginPath();
      ctx.arc(px, py, r1, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([2, 5]);
      ctx.beginPath();
      ctx.arc(px, py, r1 + 14, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let k = 0; k < 4; k++) {
        const a = k * (TAU / 4);
        ctx.beginPath();
        ctx.moveTo(px + Math.cos(a) * (r1 + 20), py + Math.sin(a) * (r1 + 20));
        ctx.lineTo(px + Math.cos(a) * (r1 + 32), py + Math.sin(a) * (r1 + 32));
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /** Stop and take everything away: canvases, observers, listeners, timers, the animation and the marks. */
  destroy() {
    if (this.dead)
      return;
    this.dead = true;
    cancelAnimationFrame(this.raf);
    clearTimeout(this.wake);
    this.raf = 0;
    this.wake = 0;
    for (const observer of this.observers)
      observer.disconnect();
    this.unprefs();
    this.unmedia();
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.spin.cancel();
    this.trails.remove();
    this.front.remove();
    this.probe = null;
    this.fitted = null;
    this.host.removeAttribute('data-drawn');
    this.o.wordmark?.slot.removeAttribute('data-cut');
  }
}

// ---------------------------------------------------------------------------
// The recipes: starscape.biz's hero and full turn, each a few lines to adopt.
// ---------------------------------------------------------------------------

const enhanced = new WeakSet();

/** A scroll listener that runs `fn` at most once a frame; returns its undo. */
function onScrollFrame(fn) {
  let frame = 0;
  const run = () => {
    if (frame)
      return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      fn();
    });
  };
  addEventListener('scroll', run, { passive: true });
  run();
  return () => {
    removeEventListener('scroll', run);
    cancelAnimationFrame(frame);
  };
}

/** Reports the exposure on the section in minutes (data-exposure), as biz's do; nothing shows it. */
function reporter(section, onExposure) {
  return (deg) => {
    const m = String(exposureMinutes(deg));
    if (section.getAttribute('data-exposure') !== m)
      section.setAttribute('data-exposure', m);
    onExposure?.(deg);
  };
}

/**
 * The hero (starscape.biz's SkyHero): the long exposure behind the page's
 * first screen, the exposure growing as you scroll away and while it stays on
 * screen, up to `max`. Its section holds a `.sky`, an element marked
 * `data-sky-pole` (the star at the pole) and optionally a `.sky-wordmark` slot,
 * whose words are cut out of the scrim. Engine options pass through; the
 * preview parameters ?speed=, ?drift=, ?period=, ?max= and, in capture mode,
 * ?exposure= win over them unless `previews: false`. Returns its undo.
 */
export function initSkyHero(section, options = {}) {
  if (typeof document === 'undefined' || !section || enhanced.has(section))
    return noop;
  const host = section.querySelector('.sky');
  if (!host)
    return noop;
  markJS();
  enhanced.add(section);
  const { previews = true, scrollTo = 152, onExposure, ...engine } = options;
  const params = new URLSearchParams(previews ? location.search : '');
  const slot = section.querySelector('.sky-wordmark');
  const o = {
    pole: section.querySelector('[data-sky-pole]'),
    wordmark: slot ? { slot, lines: slotLines(slot) } : null,
    ...engine,
  };
  // ?speed=, ?drift=, ?period= and ?max= preview the speed settings (sky-speed.js).
  Object.assign(o, parseSpeed(params, {
    drift: o.drift ?? DEFAULTS.drift,
    period: o.period ?? DEFAULTS.period,
    max: o.max ?? DEFAULTS.max,
  }));
  // ?shot&exposure=60 sets the trail length (degrees) for captures.
  const exposure = Number(params.get('exposure'));
  if (Number.isFinite(exposure) && exposure > 0)
    o.instantExposure = clamp(exposure, 1, 360);
  o.onExposure = reporter(section, onExposure);
  const sky = new Sky(host, o);
  // Scrolling collects light: the hero exposes as you leave it.
  const unscroll = onScrollFrame(() => {
    if (!capture() && !reducedMotion())
      sky.setTarget(heroTarget(Math.max(0, -section.getBoundingClientRect().top), section.offsetHeight, sky.o.start, scrollTo));
  });
  return () => {
    unscroll();
    sky.destroy();
    section.removeAttribute('data-exposure');
    enhanced.delete(section);
  };
}

/**
 * The full turn (starscape.biz's footer sky): one sidereal day completes as
 * the section arrives, centred on its `data-sky-pole` star, always night. It
 * starts only when the section comes within 60% of a screen of the window
 * (`rootMargin`), so a page doesn't spend its first frames on a sky nobody can
 * see yet; in capture mode it starts at once, at 360°. A full turn that is
 * the page itself (the sign-in page, templates/auth) has nowhere to arrive
 * from: `arrived: true`, or `data-sky-turn="arrived"` on the section,
 * completes it as the page opens, however tall the page. Engine options pass
 * through. Returns its undo.
 */
export function initFullTurn(section, options = {}) {
  if (typeof document === 'undefined' || !section || enhanced.has(section))
    return noop;
  const host = section.querySelector('.sky');
  if (!host)
    return noop;
  markJS();
  enhanced.add(section);
  const {
    rootMargin = '0px 0px 60% 0px',
    arrived = section.getAttribute('data-sky-turn') === 'arrived',
    onExposure,
    ...engine
  } = options;
  let sky = null;
  let io = null;
  let unscroll = noop;
  const start = () => {
    sky = new Sky(host, {
      pole: section.querySelector('[data-sky-pole]'),
      instantExposure: 360,
      scrim: false,
      alwaysNight: true,
      density: 0.0006,
      seed: 0x0b5e7,
      start: 150,
      still: 360,
      max: 360,
      drift: 0,
      ...engine,
      onExposure: reporter(section, onExposure),
    });
    // Capture mode and reduced motion draw the full turn at once (instantExposure, still).
    if (arrived) {
      if (!capture() && !reducedMotion())
        sky.setTarget(360);
      return;
    }
    unscroll = onScrollFrame(() => {
      if (capture() || reducedMotion())
        return;
      const r = section.getBoundingClientRect();
      sky.setTarget(footerTarget(r.top, r.height, window.innerHeight));
    });
  };
  if (capture())
    start();
  else {
    io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting))
        return;
      io.disconnect();
      io = null;
      start();
    }, { rootMargin });
    io.observe(section);
  }
  return () => {
    io?.disconnect();
    unscroll();
    sky?.destroy();
    section.removeAttribute('data-exposure');
    enhanced.delete(section);
  };
}

/**
 * Enhances every `[data-sky-hero]` and `[data-sky-turn]` under root (or root
 * itself) that isn't yet: safe to call again, and on markup added later.
 * `options.hero` and `options.turn` go to each recipe. Returns a function that
 * undoes what this call did.
 */
export function initSkies(root = typeof document === 'undefined' ? null : document, options = {}) {
  if (!root)
    return noop;
  const undos = [];
  const each = (selector, init, opts) => {
    const found = [...root.querySelectorAll(selector)];
    if (root.matches?.(selector))
      found.unshift(root);
    for (const el of found)
      undos.push(init(el, opts));
  };
  each('[data-sky-hero]', initSkyHero, options.hero);
  each('[data-sky-turn]', initFullTurn, options.turn);
  return () => undos.splice(0).forEach((undo) => undo());
}
