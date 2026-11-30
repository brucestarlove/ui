# @starlove/ui

Pure-CSS design system. No Tailwind, no shadcn, no build step required for consumers — just import the CSS files you need.

## Install

```bash
pnpm add @starlove/ui
```

## Use everything

```js
import '@starlove/ui';
```

That single import pulls tokens, base, backgrounds, all components, and utilities.

## Use à la carte

```js
import '@starlove/ui/tokens';            // light + dark + system glue
import '@starlove/ui/base';              // reset, typography, scrollbar, selection, motion
import '@starlove/ui/base/forced-colors';// Windows high-contrast adjustments (optional)
import '@starlove/ui/backgrounds';       // starscape (dark) + parchment (light)
import '@starlove/ui/components/button';
import '@starlove/ui/components/card';
import '@starlove/ui/components/tabs';
import '@starlove/ui/components/segmented';
import '@starlove/ui/components/check';
import '@starlove/ui/components/alert';
import '@starlove/ui/components/empty-state';
import '@starlove/ui/components/drawer';
import '@starlove/ui/components/sonner';
import '@starlove/ui/utilities/skip-link';
import '@starlove/ui/utilities/text-gradient';
```

## The wordmark's face: Hubot Sans Expanded

Hubot Sans Expanded ExtraBold, GitHub's Hubot Sans in its release's static Expanded ExtraBold instance (unmodified, 36 KB), is the face of the Starscape hero's wordmark: `--font-sky-wordmark` (`"Hubot Sans Expanded", var(--font-stack)`, in `base/typography.css`) names it, and the sky's hero cuts its letters in it ("Sky", below). It is a static expanded face, so every browser draws it at its own width on canvas, WebKit included. The kitchen-sink import declares it; à la carte, import its `@font-face` yourself, and preload it on the pages that show the wordmark:

```js
import '@starlove/ui/fonts/hubot-sans-expanded';                        // the @font-face
import face from '@starlove/ui/fonts/hubot-sans-expanded.woff2?url';    // its URL, for the preload (Vite, Astro)
```

```astro
<link rel="preload" href={face} as="font" type="font/woff2" crossorigin />
```

In plain HTML, preload the file at the URL you serve `src/fonts/hubot-sans-expanded-extrabold.woff2` from; `crossorigin` is required for fonts even on the same origin.

The font is under the SIL Open Font License 1.1 (`src/fonts/LICENSE-hubot-sans.txt`), not this package's MIT licence. For a wordmark in a face of your own, set `--sky-wordmark-font` (with `--sky-wordmark-weight` and `--sky-wordmark-stretch`) and measure the slot's ratios for it ("Sky", below).

## Theming

By default the library follows the OS via `prefers-color-scheme`. To force a theme, set `data-theme` on `<html>`:

```html
<html data-theme="dark">  <!-- always dark -->
<html data-theme="light"> <!-- always light -->
<html>                    <!-- follow OS -->
```

## Theme, motion and capture mode

`@starlove/ui/prefs` keeps the choices on `<html>`, where the CSS reads them, and `@starlove/ui/theme-init` applies the saved ones before first paint, so a page never flashes the wrong theme.

| On `<html>` | Means | Absent |
|---|---|---|
| `data-theme="light\|dark"` | the theme | follow the OS |
| `data-motion="reduce\|full"` | reduced motion | follow the OS |
| `data-shot` | capture mode: one still frame, for screenshots and social cards | normal |
| `data-js` | JavaScript runs, so controls that need it show | they stay hidden |

**1. Before first paint.** Serve `theme-init.js` as a file and load it as a blocking classic script in `<head>`, after any `theme-color` meta and before the CSS. A file, not an inline script, so a CSP of `script-src 'self'` allows it. Copy it from `node_modules/@starlove/ui/src/theme-init.js` to your public folder, or import its URL (`@starlove/ui/theme-init?url` in Vite or Astro).

```html
<html lang="en" data-theme="dark">   <!-- optional: the app's default until someone chooses -->
<head>
  <meta name="theme-color" content="#1a1a2e" data-light="#f5ecd6" data-dark="#1a1a2e">
  <script src="/theme-init.js"></script>
  <link rel="stylesheet" href="/app.css">
```

**2. After it.** Call `initPrefs()` once (React's `useTheme`, `useMotion`, `<ThemeToggle>` and `<ThemeSwitch>` call it for you). It wires every control on the page with one listener, keeps the `theme-color` meta in step, and follows the OS and other tabs.

```js
import { initPrefs, setTheme, resolvedTheme, reducedMotion, capture, onPrefs } from '@starlove/ui/prefs';

initPrefs();
onPrefs(({ resolvedTheme, reducedMotion }) => { /* redraw a canvas, pause a loop */ });
setTheme('light');   // 'light' | 'dark' | 'system', saved unless { save: false }
```

| Control | Markup |
|---|---|
| Set the theme | `<button data-set-theme="light\|dark\|system">`, with `aria-pressed` kept in step |
| Flip it | `<button data-theme-toggle>` (the sun/moon button below) |
| Set motion | `<button data-set-motion="reduce\|full\|system">`, with `aria-pressed` kept in step |
| Browser chrome | `<meta name="theme-color" data-light="…" data-dark="…">` |

- **Saved** in `localStorage` as `starscape-theme` and `starscape-motion` (the keys `useTheme` and `useMotion` have always used). An app's older key moves over once: `initPrefs({ legacy: { theme: 'mab_theme' } })` when it already holds `light`, `dark` or `system`, or with a map when its words differ: starscape.biz's `{ theme: { key: 'ss-theme', map: { night: 'dark', day: 'light' } } }`, Orbit's `{ motion: { key: 'mab_reduce_motion', map: { true: 'reduce', false: 'full' } } }`. A value the spec can't read stays where it was, for a corrected spec to move later, and the old key goes only once the new one holds the choice.
- **The first visit after an app moves over** shows the default (or the OS's) theme until `initPrefs` runs, because `theme-init` reads only the shared keys. To keep that one view right too, have the app's own pre-paint script (a file, under a strict CSP) map its old key onto `<html data-theme>`; `initPrefs` still moves the key.
- **Previews** apply without being saved: `?theme=light|dark|system`, `?motion=reduce|full|system`, and `?shot` for capture mode.
- **Capture mode** stops every animation and transition (`base/motion.css`), shows content that eases in at once, and holds the `starscape` background to one still frame.
- `initPrefs()` is safe to call from several places: each call returns its own undo, and the listeners go when the last one is undone. Without a DOM (server rendering) every reader returns the default and every writer does nothing.

### Two theme controls

Both drive the same preference; use the one that fits the product (Bruce, 2026-10-21). Each is right on first paint, because its look comes from `<html data-theme>`, and each shows only once JavaScript runs.

**The sun/moon button**, for the playful apps (Orbit, Nebula). One button that flips light and dark, in `topbar-btn`'s periwinkle-by-day, navy-by-night wash. It shows the theme in effect (the moon by night), and its label says what a press will do ("Switch to light theme"; translate it with `data-label-to-light` and `data-label-to-dark`).

```html
<button type="button" class="topbar-btn" data-variant="theme" data-theme-toggle aria-label="Switch theme">
  <svg class="topbar-icon" data-icon="sun" …>…</svg>
  <svg class="topbar-icon" data-icon="moon" …>…</svg>
</button>
```

`components/theme-toggle` has the two icons' markup in its header.

**The Night/Day switch**, for the professional surfaces (starscape.biz, sign-in and identity pages). Two words in a pill, mono and spaced. The values are always `light` and `dark`; the words are the product's. Add `data-set-theme="system"` for a third word that follows the OS.

```html
<div class="theme-switch" role="group" aria-label="Theme">
  <button type="button" data-set-theme="dark" aria-pressed="false">Night</button>
  <button type="button" data-set-theme="light" aria-pressed="false">Day</button>
</div>
```

Theme it through `--theme-switch-line`, `--theme-switch-fg`, `--theme-switch-on-bg`, `--theme-switch-on-fg`, `--theme-switch-focus` and `--theme-switch-font`, each with a fallback.

## Custom cursors

Components use cursor custom properties with native browser fallbacks by default. That means importing `@starlove/ui` never requires your app to serve `.cur` files, and missing cursor assets won't create noisy 404s.

Default contract:

```css
cursor: var(--sl-cursor-link, pointer);
```

To opt into the Starscape cursor files, either set the variables to public URLs you control:

```css
:root {
  --sl-cursor-arrow: url('/cursors/live_arrow.cur'), default;
  --sl-cursor-link: url('/cursors/live_link.cur'), pointer;
  --sl-cursor-select: url('/cursors/live_select.cur'), text;
  --sl-cursor-move: url('/cursors/live_move.cur'), move;
  --sl-cursor-unavailable: url('/cursors/live_unavail.cur'), not-allowed;
}
```

…or, if your bundler/static server resolves package-adjacent `.cur` assets correctly, import the optional preset:

```js
import '@starlove/ui/cursors';
```

You can also import individual cursor assets for bundler-managed URLs:

```js
import liveLink from '@starlove/ui/cursors/live_link.cur?url';
```

## What's included

- **tokens** — color, surface, button, accent, scrollbar, RGB-channel duals, motion durations, **spacing scale (`--space-0..8`)**
- **base** — reset, typography (Aptos Display / Bahnschrift / Segoe UI Variable, and `--font-sky-wordmark`), themed scrollbars, selection, shared keyframes, **forced-colors-mode adjustments**
- **fonts** — `fonts/hubot-sans-expanded`, the wordmark's face (`fonts/hubot-sans-expanded.woff2` to preload it; SIL OFL 1.1, see `src/fonts/LICENSE-hubot-sans.txt`)
- **backgrounds** — animated starfield + nebula + milky way (dark), parchment + warm corner washes (light), no SVG
- **components** — gallery + lightbox (`components/gallery` with `@starlove/ui/gallery`), the long-exposure sky (`components/sky` with `@starlove/ui/sky`), the star chart (`components/star-chart` with `@starlove/ui/star-chart`, drawn at build time by `@starlove/ui/star-chart-render` on `@starlove/ui/star-chart-data`), action card (`components/action-card`) with its panel and pills (`components/panel`), copy buttons (`components/copy` with `@starlove/ui/copy`), phone menu (`components/nav-dialog` with `@starlove/ui/nav-dialog`), scroll-aware (`@starlove/ui/scroll-aware`), tooltip placement (`@starlove/ui/tooltip-placement`), help link (`components/help-link`, a circled "?" with a tooltip that opens its docs page), feedback link (`components/feedback-link` with `@starlove/ui/feedback-link`, a speech bubble that opens the feedback form), button, input/select/textarea (+ search variant), checkbox/radio, switch, tabs, segmented control, card (with `[data-variant="epic|feature|task|bug"]` bezels), badge, alert/banner, empty-state, drawer, modal, flyout, toast, sonner overrides, divider
- **utilities** — `visually-hidden`, `skip-link`, `text-gradient`, `reveal`
- **brand marks** — the marks of 42 known sites for links to them, from Simple Icons (CC0-1.0; the marks belong to their owners: `src/NOTICE`): `@starlove/ui/brands-data` (a named export for each brand: slug, name, path, hosts), `@starlove/ui/brands` (`brandForUrl`, `brandForHost`, `brandSvg`), and `components/brand-icon` (CSS only, generated from the data, outside the root import)
- **url** — `@starlove/ui/url`'s `isSafeUrl(url, { image? })`: the one check every module makes before it puts a URL it didn't write into a link, an image or a navigation (relative, http, https or mailto; `data:image` for images), read the way browsers read schemes
- **templates** — page layouts: `templates/shell`, `templates/sidebar`, and `templates/auth` (the sign-in page, on `components/sky`)
- **preferences** — `prefs` (theme, motion and capture mode on `<html>`), `theme-init` (before first paint), and the two theme controls: `components/theme-toggle` (sun/moon) and `components/theme-switch` (Night/Day)
- **cursors** — `.cur` files (`live_arrow`, `live_link`, `live_move`, `live_select`, `live_unavail`)

## Gallery

Thumbnails that open in a lightbox: plain markup that works with no JavaScript, one small script that turns it into a native `<dialog>` lightbox, and one stylesheet. No dependencies. Ported from starscape.biz (2026-10-21); this package is its shared home.

```js
import '@starlove/ui/components/gallery';           // or the kitchen-sink import
import { initGalleries } from '@starlove/ui/gallery';
const undo = initGalleries();                       // every [data-gallery] on the page
```

### Markup

```html
<ul class="gallery" data-gallery aria-label="Screenshots">
  <li>
    <a class="gallery-link" href="/img/home-2400.webp"
       data-width="2400" data-height="1500"
       data-srcset="/img/home-960.webp 960w, /img/home-1600.webp 1600w, /img/home-2400.webp 2400w"
       data-caption="The home page, before the redesign.">
      <img src="/img/home-thumb.webp" srcset="/img/home-thumb@2x.webp 2x"
           width="240" height="180" alt="The home page, with a map of the city's monuments."
           loading="lazy" decoding="async">
    </a>
  </li>
</ul>
```

- `data-gallery` marks the gallery; its `aria-label` (or `aria-labelledby`) names the list and the lightbox.
- Each item is a link to the full image wrapping a thumbnail `<img>` with real alt text. Without JavaScript the link simply opens the image.
- `data-width` / `data-height`: the full size, so the lightbox sizes the image before it loads. `data-srcset`: width candidates; the script picks the smallest that covers the drawn size × device pixel ratio. `data-caption`: optional.
- Thumbnails draw at `--gallery-aspect` (4 / 3), `object-fit: cover` from the top, so a tall page shows its hero. Crop the files to the same ratio and nothing is wasted.

### Behaviour

- Click or Enter opens it with `showModal()`: top layer, the page behind inert, focus starts on Close and returns to the thumbnail. Close, Escape or a click beside the image closes it. Modifier-clicks are left to the browser (new tab).
- **Back closes it.** Opening adds one history entry with the URL unchanged (the page's own `history.state`, plus a `galleryLightbox` key), so the browser's Back button, a phone's back gesture or `history.back()` closes the lightbox and the page stays. Closing it any other way steps back over that entry, so the next Back leaves the page as it always did. The page's own hash links and history are untouched. A leftover entry (Forward after Back, or a reload while open) is stepped over or reused. A client-side router sees a `popstate` with the same URL as the lightbox closes, and its own keys are still in the state.
- Previous / Next, the arrow keys, Home / End and horizontal swipe step, wrapping at the ends. Neighbours are preloaded.
- Position is announced to screen readers ("Image 3 of 8", then the alt text); on screen, a quiet row of dots.
- A tall capture that fit-to-screen shrinks a lot gets **Fill width** (the button, `F`, or a click on the image): it fills the width, never enlarged, and scrolls. Filled, the scroll keys scroll it rather than step: the arrows up and down, Page Up and Page Down, and **Home and End to its top and foot**. The stage takes focus too.
- Reduced motion (the OS, or `data-motion="reduce"`): the new image only fades, and thumbnails don't zoom on hover.
- **Capture mode** (`<html data-shot>`, which `?shot` sets through `theme-init`): one still frame. Nothing fades, slides or zooms, a hovered thumbnail included. `components/gallery.css` does this on its own, so it holds in apps that import the component without `base`.
- CSP-safe: no inline script or style; it sizes the image through `element.style`, which `style-src 'self'` allows.
- `initGalleries(root?, { labels })` is idempotent; call it again on markup added later. It returns a teardown. `labels`: `{ close, previous, next, fill, fit, dialog, position(i, n) }` to translate the words.
- **Weight budget:** the script at most 4 KB gzipped (bundled and minified by esbuild; about 3.5 KB today) and the stylesheet at most 3 KB gzipped, both layers (about 2.5 KB). `test/gallery-weight.test.mjs` holds both.

### Bindings

- **React**: `<Gallery images={…} label="Screenshots" />` or `useGallery(ref)` from `@starlove/ui-react`.
- **Astro**: render the markup from `ImageMetadata` with `astro:assets` and use `fullWidths()` / `thumbPlan()` from `@starlove/ui/gallery-plan` to choose the sizes (starscape.biz's `src/components/Gallery.astro` is the reference).

### Theming

Every colour, font and length is a custom property with a fallback; the Starscape layer maps them onto the tokens (parchment by day, the deep sky with a still star field by night) at zero specificity, so set any of them on `.gallery` or `.gallery-dialog` to override.

| Thumbnails | Lightbox |
|---|---|
| `--gallery-thumb` (min column, 10rem) `--gallery-gap` `--gallery-aspect` `--gallery-radius` `--gallery-bg` `--gallery-line` `--gallery-line-hover` `--gallery-focus` `--gallery-hover-zoom` | `--lightbox-bg` `--lightbox-fg` `--lightbox-muted` `--lightbox-line` `--lightbox-accent` `--lightbox-control-bg` `--lightbox-focus` `--lightbox-radius` `--lightbox-shadow` `--lightbox-font` `--lightbox-label-font` `--lightbox-label-tracking` `--lightbox-label-case` `--lightbox-side` `--lightbox-ease` `--lightbox-shift` `--lightbox-zoom` `--lightbox-stars` |

Its classes are all `gallery-*`, so it sits beside the simpler `.lightbox` overlay (`components/lightbox`) without a clash.

## Reveal

Sections ease in as they arrive. The page is complete without JavaScript: an element hides only while the script runs, and never under reduced motion, in capture mode or in print. Choosing reduced motion later shows everything at once.

```html
<section data-reveal>…</section>
```

```js
import '@starlove/ui/utilities/reveal';            // in the kitchen-sink import too
import { initReveal } from '@starlove/ui/reveal';
const undo = initReveal();                          // again for markup added later; undo shows everything
```

`--reveal-shift` (24px), `--reveal-duration` (0.9s) and `--reveal-ease` tune it. Arrived elements carry `data-revealed`. React: `useReveal()`.

## Nav dialog

The phone menu: a Menu button that opens a full-screen native `<dialog>` with your brand, big links and a foot, and a plain link to your site map when JavaScript doesn't run. Rebuilt from starscape.biz's menu (2026-10-21) and kept generic: your app brings the brand and the links.

```js
import '@starlove/ui/components/nav-dialog';         // or the kitchen-sink import
import { initNavDialogs } from '@starlove/ui/nav-dialog';
const undo = initNavDialogs();                        // every dialog[data-nav-dialog] on the page
```

### Markup

```html
<header class="site-header">
  <a class="brand" href="/">…</a>
  <nav aria-label="Primary">…</nav>
  <button class="nav-dialog-open" type="button" data-nav-dialog-open="menu">Menu</button>
  <a class="nav-dialog-fallback" href="#sitemap">Menu</a>
</header>

<dialog class="nav-dialog" id="menu" aria-label="Menu" data-nav-dialog data-close-media="(min-width: 901px)">
  <div class="nav-dialog-top">
    <a class="brand" href="/" aria-label="Starscape, home">…</a>
    <button class="nav-dialog-close" type="button" data-nav-dialog-close>Close</button>
  </div>
  <nav class="nav-dialog-links" aria-label="Menu">
    <a href="/projects/" aria-current="page">Projects</a>
    <a href="#contact">Contact</a>
  </nav>
  <div class="nav-dialog-foot">…</div>
</dialog>
```

- The pair in the header: the button needs JavaScript; the link goes to the page's site map or footer nav. `<html data-js>` shows one or the other (theme-init.js sets it before first paint, and `initNavDialogs` sets it too), so nothing shifts.
- Show the pair only where your inline nav doesn't fit, in your CSS: `@media (min-width: 901px) { .nav-dialog-open, .nav-dialog-fallback { display: none; } }`.
- `data-close-media`: your wide layout as a media query (or `initNavDialogs(root, { closeMedia })`). The dialog closes when it starts to match, since the button goes with the phone layout.

### Behaviour

- `showModal()`: the top layer, the page behind inert and held still (its scrollbar goes too), Escape closes. Focus starts on Close; an `[autofocus]` inside wins.
- It closes on Close, Escape, any link inside it, and past `data-close-media`. A same-page anchor still scrolls, and focus follows it as the browser sends it; a modified click (a new tab) leaves the menu open.
- Focus returns to the button that opened it, in Safari too, where a click doesn't focus the button. An app that closes the dialog itself and moves focus keeps its choice.
- Every button that opens it says so: `aria-expanded` (`"true"` while it's open), `aria-controls` and `aria-haspopup="dialog"`, added where missing and taken off again by the teardown.
- Reduced motion and capture mode: no fade. CSP-safe: no inline script or style.
- `initNavDialogs(root?, options?)` is idempotent (call it again for markup added later) and returns a teardown. SSR-safe.

### Bindings

- **React**: `<NavDialog id="menu" brand={…} foot={…} closeMedia="(min-width: 901px)">{links}</NavDialog>` and `<NavDialogTrigger controls="menu" fallbackHref="#sitemap">Menu</NavDialogTrigger>` from `@starlove/ui-react`, or `useNavDialog(ref, options)` for your own markup.
- **Astro and plain HTML**: the markup above, and `initNavDialogs()` in a module script.

### Theming

Every colour, font and length is a custom property with a fallback; the Starscape layer maps them onto the tokens at zero specificity, so set any of them on `.nav-dialog` or the trigger to override. The pills keep the element-first button's sweep ring and drop its gradient, bevel, lift and press-invert.

| Surface | Links | Pills | Motion |
|---|---|---|---|
| `--nav-dialog-bg` `--nav-dialog-fg` `--nav-dialog-line` `--nav-dialog-accent` `--nav-dialog-focus` `--nav-dialog-font` `--nav-dialog-gutter` `--nav-dialog-top-height` | `--nav-dialog-link-font` `--nav-dialog-link-size` `--nav-dialog-link-weight` `--nav-dialog-link-tracking` | `--nav-dialog-label-font` `--nav-dialog-label-size` `--nav-dialog-label-tracking` `--nav-dialog-label-case` | `--nav-dialog-duration` `--nav-dialog-ease` |

## Scroll-aware

Marks that the page has scrolled, for a header that lifts onto a backdrop.

```js
import { setupScrollAware } from '@starlove/ui/scroll-aware';
const undo = setupScrollAware();   // body.is-scrolled past 4 px: the .topbar's glass
setupScrollAware({ target: header, attribute: 'data-elevated', threshold: 24 });   // starscape.biz's header
```

- The mark goes on once `window.scrollY` is greater than `threshold` (default 4): a class on the target (`className`, default `is-scrolled`, on `<body>` by default), or with `attribute`, `"true"` past the threshold and `"false"` before it.
- It marks at once, so a page that opens scrolled starts marked, then follows one passive scroll listener per target and mark, writing only when the mark changes.
- Calls for the same target and mark share the listener, and the smallest threshold decides. Each returns its own undo; the last one removes the listener and puts the target back as it was. `threshold: Infinity` binds nothing. SSR-safe.
- **React**: `useScrollAware(options)`, the same options, with `target` as an element or a ref. `<Topbar>` uses it.

## Tooltip placement

`[data-tooltip]` is a CSS tooltip (`components/tooltip`) that works with no JavaScript, on the side `data-tooltip-placement` asks for. The engine places it where it can be read, and lets Escape dismiss it.

```js
import '@starlove/ui/components/tooltip';
import { setupTooltipPlacement } from '@starlove/ui/tooltip-placement';
const undo = setupTooltipPlacement();   // once, for every [data-tooltip] on the page
```

- **The flip**: on hover and focus it sets `data-tooltip-resolved` to the preferred side when that has room (`verticalGap` above or below, default 80 px; `horizontalGap` beside, default 240 px), else the opposite one.
- **Clear of a sticky header**: room above is measured from the bottom of any fixed or sticky header over the trigger, so a tooltip never opens underneath it, even when the room below is short too. The headers are those matching `header` (default `"header, .topbar"`) that are fixed or sticky, start above the trigger, overlap it from side to side and don't contain it. Or give the clearance yourself: `insetTop: 64`, or `insetTop: (trigger) => bar.getBoundingClientRect().bottom`, which replaces the lookup.
- **Escape** hides the tooltip on show without moving the pointer or focus (WCAG 1.4.13), with `data-tooltip-dismissed`. The next hover or focus shows it again; moving about on the trigger, or the window getting focus back, doesn't. That Escape goes no further (`preventDefault`), so a dialog around the trigger closes on the next one; an Escape the page has already handled is left alone.
- Placement is checked again on scroll and resize while a tooltip shows. Capture mode drops the fade.
- Idempotent and reference counted: each call returns its own undo, the first call's options hold, and the last undo removes the listeners and the attributes. SSR-safe.
- **React**: `useTooltipPlacement(options)` near your root, and `tooltip(label, placement?)` to spread onto a trigger.

## Copy

Buttons that put text on the clipboard, with no framework: they say "Copied" for two seconds, tell screen readers, and select the text for Ctrl+C when the clipboard says no. Ported from starscape.biz's support panel (2026-10-21).

```js
import '@starlove/ui/components/copy';        // hides copy buttons until JavaScript runs
import { initCopy } from '@starlove/ui/copy';
const undo = initCopy();                      // every copy button on the page, now and later
```

```html
<code id="install">pnpm add @starlove/ui</code>
<button type="button" data-copy-target="#install">Copy<span class="visually-hidden"> the install command</span></button>
<button type="button" data-copy="team@starscape.app">Copy<span class="visually-hidden"> the address</span></button>
```

- `data-copy="…"` copies that text. `data-copy-target="#id"` copies the target's text as shown (a code block's `.line` spans become lines), or a field's value.
- The button's first text, its word, reads "Copied" for two seconds, with `data-copied` set meanwhile. What follows the word, a visually hidden phrase naming what it copies, stays, and is spoken: "Copied the install command."
- One polite `role="status"` region on `<body>` (inside an open modal `<dialog>`, one there) speaks every result. It's emptied first and written a moment later, so the same words twice are heard twice.
- When the clipboard refuses (or there is none), the text is selected instead, the target or the element beside a `data-copy` button showing the same text, and the region says "Press Ctrl+C or Cmd+C to copy it."
- Without JavaScript a copy button is never drawn: `components/copy` hides it until `<html data-js>`. `theme-init` sets that before first paint, so the buttons arrive with the page and move nothing; `initCopy` sets it too.
- `initCopy(root?, { labels })` returns a teardown; a click is handled once however many roots cover it. `labels`: `{ copied, done(what), selected(what), failed(what) }` to translate the words. CSP-safe and SSR-safe.
- **Code blocks** copy the same way: `<button type="button" class="code-block-copy" data-copy-target="#code-id">` in `.code-block-head` (see `components/code-block`). A `.code-block-copy` with your own click handler always shows.
- **React**: `useCopy(ref, options?)` from `@starlove/ui-react`; `<CodeBlock code="…">` uses it for its Copy button.

## Panel and pills

A surface with a spaced mono header that opens and closes, small rounded pills, and two lists: pill links each with a detail, and rows of a name, a value and a Copy pill. From starscape.biz's support panel (2026-10-21).

```js
import '@starlove/ui/components/panel';
```

```html
<div class="panel">
  <p>A line of text.</p>
  <ul class="panel-links" role="list">
    <li>
      <a class="pill" data-variant="filled" href="https://www.npmjs.com/package/@starlove/ui">@starlove/ui</a>
      <span class="panel-detail"><code>pnpm add @starlove/ui</code> <span class="panel-note">A quiet note.</span></span>
    </li>
  </ul>
  <details class="panel-section">
    <summary class="panel-head">Import paths</summary>
    <ul class="panel-rows" role="list">
      <li>
        <span class="panel-who"><span class="panel-name">Everything</span><span class="panel-handle">@handle</span><span class="panel-note">A note.</span></span>
        <code class="panel-value" id="path-all">import '@starlove/ui';</code>
        <button type="button" class="pill" data-copy-target="#path-all">Copy<span class="visually-hidden"> the import for everything</span></button>
      </li>
    </ul>
  </details>
</div>
```

- `.panel` is the surface: a padded grid. `.panel-section` is a part under a rule, edge to edge; as a `<details>` with a `<summary class="panel-head">`, its `+` turns into `−` (drawn, not read out).
- `.pill` is a `<button>`, `<a>`, `<summary>` or, for `off`, a `<span>`. The outline is the default; `data-variant="filled"`, `"primary"` (filled, with the binary-star rim on hover and focus) and `"off"` (dashed, not interactive); `data-size="lg"` for a call to action; `aria-pressed="true"` fills a toggle pill. ss-ui's element-first button, link and code looks are kept off pills and values.
- `.panel-links`: the value sits beside its pill, or under it when there's no room, whole. `.panel-rows`: an 11rem name column, the value (selects whole on a click, so it copies by hand without JavaScript; wraps anywhere), the Copy pill (hidden without JavaScript). Both lists answer to their own width (container queries), so they fit a phone or a narrow column.
- Theme it through `--panel-bg --panel-fg --panel-muted --panel-faint --panel-line --panel-rule --panel-accent --panel-focus --panel-radius --panel-pad --panel-gap --panel-mono` and `--pill-fg --pill-line --pill-line-hover --pill-filled-bg --pill-filled-fg --pill-primary-bg --pill-primary-fg --pill-off-fg --pill-focus --pill-ring-a --pill-ring-b --pill-ease`; the Starscape mapping is zero-specificity. Reduced motion and capture mode (`data-shot`) stop the rim and every transition.

## Action card

A card whose main pill opens a panel across it: a label with its + mark, a display heading, a paragraph, then a primary pill that opens the panel (its chevron turns) and a ghost pill link beside it. Inside, the panel can hold a second disclosure. starscape.biz's support card, every part of it, for any use.

```js
import '@starlove/ui/components/panel';
import '@starlove/ui/components/action-card';
import { initCopy } from '@starlove/ui/copy';   // only for Copy pills
```

```html
<div class="action-card">
  <div class="action-card-copy">
    <p class="action-card-label">Starscape UI</p>
    <h2 class="action-card-title">Use it in your app.</h2>
    <p class="action-card-text">Two packages … <a href="…">a link</a>.</p>
  </div>
  <details class="action-card-more">
    <summary class="pill" data-variant="primary" data-size="lg" aria-controls="start">
      Get started
      <svg class="action-card-chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6.5 8 10.5l4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </summary>
  </details>
  <div class="action-card-panel panel" id="start">…</div>
  <a class="action-card-link pill" data-size="lg" href="/docs">Read the docs</a>
</div>
```

- Keep that order. The `<details>` holds only its summary, so the panel takes a row of its own across the card, below the buttons: opening it moves nothing. The panel comes straight after its toggle in the page, so the next Tab (and a screen reader reading on) goes into what just opened; the link follows it in the page but keeps its place beside the toggle.
- No JavaScript needed: `<details>` and `:has()` show the panel; without `:has()` it simply stays open.
- The card is a container: side by side when it's wide, stacked when it's narrow, whatever the window, with a slimmer padding under about 340 px so the buttons keep inside. Give it a width if you place it in a flex row.
- A warm glow in the corner at the row's end: amber by day, ember by night (`--ember-rgb` when the tokens have one). Theme it through `--action-card-bg --action-card-glow --action-card-line --action-card-radius --action-card-fg --action-card-muted --action-card-accent --action-card-focus --action-card-mono --action-card-display --action-card-display-weight`. The heading takes `--font-stack` until the blend brings starscape.biz's display face.
- **React**: `<ActionCard>` with `ActionCardCopy`, `ActionCardLabel`, `ActionCardTitle`, `ActionCardText`, `ActionCardToggle`, `ActionCardPanel` and `ActionCardLink`, and the panel pieces `Panel`, `PanelSection`, `PanelLinks`/`PanelLink`, `PanelRows`/`PanelRow`, `Pill` (`@starlove/ui-react`).

## Sky

starscape.biz's long-exposure sky: a polar star chart centred on a star, its trails lengthening like a long exposure (15° of trail is an hour; 360° is a sidereal day). Two uses: the **hero**, the page's first screen, with its name cut out of the scrim so the letters are windows onto the trails, and the **full turn**, one sidereal day that completes as its section arrives, always night. It's a second sky beside the `starscape` background, which stays as it is. Ported from starscape.biz (2026-10-22): its engine, its maths and speed presets, and their tests.

```js
import '@starlove/ui/components/sky';               // or the kitchen-sink import
import { initSkies } from '@starlove/ui/sky';
const undo = initSkies();                           // every [data-sky-hero] and [data-sky-turn]
```

### Markup

```html
<section class="sky-hero" data-sky-hero aria-labelledby="hero-title">
  <div class="sky" aria-hidden="true"></div>
  <div class="sky-hero-inner">
    <div class="sky-hero-top">
      <img class="sky-pole" data-sky-pole src="/star.png" alt="" width="92" height="92">
    </div>
    <h1 id="hero-title" class="sky-wordmark"><span class="sky-wordmark-text">Star<wbr>scape</span></h1>
    <div class="sky-hero-foot">…a lede, the actions…</div>
  </div>
</section>

<footer class="sky-turn" data-sky-turn aria-labelledby="turn-title">
  <div class="sky" aria-hidden="true"></div>
  <div class="sky-turn-inner">
    <div class="sky-turn-copy" data-theme="dark">
      <h2 id="turn-title">…</h2>
      <p>…</p>
      <div class="sky-turn-actions"><a href="…">…</a></div>
    </div>
  </div>
  <div class="sky-turn-star" data-sky-pole aria-hidden="true"><img src="/star.png" alt="" width="76" height="76"></div>
</footer>
```

- `.sky` is the container, decorative: it fills its section (give your own section `position` and `isolation: isolate`, as `.sky-hero` and `.sky-turn` have). `[data-sky-pole]` is the star the sky turns around.
- The wordmark is real text, an `<h1>`, in a slot sized from the font's proportions, so nothing shifts when the letters are cut. Once they are, the slot gets `data-cut` and the text turns transparent; it stays for screen readers and search engines. `<wbr>` marks where it breaks on two lines, below 560px of slot; there the slot is inset to the text column under it (`--sky-wordmark-inset-stacked`, the foot's gutter by default), so the letters stay off a phone's edges.
- The full turn's copy is a night island (`data-theme="dark"`): every token inside it is the night's, buttons and links included. The star comes after the copy so it paints above the copy's scrim.
- `data-sky-turn="arrived"` is for a full turn that is the page itself (the sign-in page): it completes as the page opens rather than as you scroll.

### Loading: the text first, the sky after

Bruce's rule for starscape.biz: the text arrives first, even on 3G, and the heavy sky after. The sky keeps it.

- **Without JavaScript, and until the engine draws,** each `.sky` is a still night from CSS alone: a ground, the galactic band and a field of point stars (an inline SVG, no request). The wordmark is solid text in its slot.
- **Importing `@starlove/ui/sky` does nothing:** no canvas, observer, listener or frame exists until a function is called, so it loads as a deferred module or by dynamic import, and it's safe to import on a server.
- **biz's waits are kept:** the letters are cut only after `document.fonts.ready` and their own face; the full turn starts only when its section comes within 60% of a screen of the window (an IntersectionObserver); between slivers a developing sky sleeps on a timer instead of waking every frame. A sky that starts late (a lazy import) exposes for the scroll it finds.
- **Weight budget:** the script bundled with what it imports (`sky-math`, `sky-speed`, `prefs`) at most 7.75 KB gzipped (about 7.5 KB today, the wordmark's ink fit included; starscape.biz's own sky, hero and footer bundled the same way are 5.5 KB), and `components/sky.css` at most 2.5 KB gzipped (about 2.2 KB). `test/sky-weight.test.mjs` holds both, and that importing does nothing.

### Behaviour

- The trails are drawn once and grown in slivers; the compositor turns them (Web Animations), so turning costs no JavaScript. The sky turns only while it's on screen.
- **The hero** (`initSkyHero`) opens at 12° and exposes up to 152° as you scroll it away, and keeps developing while it's on screen, up to `max`. **The full turn** (`initFullTurn`) completes from 150° to 360° as its section arrives, centred on its star, always night.
- **Speed:** Bruce's approved speed is the default: one turn a minute, 0.75° of trail a second (3 minutes of exposure), developing up to 160° (10 h 40 min). `?speed=developing|timelapse`, `?drift=`, `?period=` and `?max=` preview others without saving anything (`previews: false` turns that off); `SPEEDS` and `parseSpeed` are in `@starlove/ui/sky-speed`.
- **The shutter:** `start: 0` opens on point stars, and the trails grow from them (starscape.app's opening).
- **Theme:** parchment scrim by day, the night scrim by night, followed live from `prefs`, `<html data-theme>` and the OS. The letters' outline is the star mark's cyan, lit by night and at its own depth by day (#208cc0). `alwaysNight` keeps a sky night in the light theme (the full turn does).
- **Reduced motion** (the OS unless `data-motion="full"`, or `data-motion="reduce"`): one still exposure, 24° in the hero and the whole turn in the full turn; nothing turns, breathes or fades. **Capture mode** (`<html data-shot>`, `?shot`): one still frame, the hero at 18° (`?exposure=` sets it) and the full turn at 360° at once. `components/sky.css` stills its own animations, so it holds without `base/motion.css`.
- CSP-safe: the canvases are placed through `element.style`, which `style-src 'self'` allows; no inline script or style.
- `initSkies(root?, { hero, turn })` is idempotent; call it again on markup added later. Every function returns its undo: canvases, observers, listeners, timers, the animation and the marks (`data-drawn`, `data-cut`, `data-exposure`) all go.

### Options

`new Sky(container, options)` is the engine on its own; the recipes pass their options through to it.

| Option | Default | |
|---|---|---|
| `pole` / `poleFallback` | the `[data-sky-pole]` / `[0.5, 0.3]` | the star at the pole, or where it is without one (fractions of the container) |
| `wordmark` | the hero's `.sky-wordmark` | `{ slot, lines?, font?, fauxStretch? }`: the letters to cut; `font` (`family`, `weight`, `stretch`) overrides the slot's CSS |
| `start` / `still` / `instantExposure` | 12 / 24 / 18 | degrees after the opening shutter, under reduced motion, in capture mode |
| `period` / `drift` / `max` | 60 / 0.75 / 160 | the approved speed |
| `density` / `seed` | 0.00075 / fixed | stars per square pixel; the same sky every visit |
| `grid` / `reticle` / `scrim` | true | the polar grid, the finder reticle, the scrim |
| `alwaysNight` / `instant` | false / capture mode | |
| `onExposure(deg)` | | after each draw |
| `previews`, `scrollTo` (hero) | true, 152 | read the `?speed` previews; where scrolling takes the exposure |
| `rootMargin`, `arrived` (full turn) | `"0px 0px 60% 0px"`, from `data-sky-turn` | how near the section must come; complete as the page opens |

The full turn passes its own defaults to the engine, which your options override: `start: 150`, `still: 360`, `instantExposure: 360`, `max: 360`, `drift: 0`, `scrim: false`, `alwaysNight: true`, `density: 0.0006` and a seed of its own.

The wordmark's face comes from CSS: `--sky-wordmark-font`, `--sky-wordmark-weight` and `--sky-wordmark-stretch` on the hero or the slot. The Starscape layer sets Hubot Sans Expanded (`--font-sky-wordmark`, weight 800, stretch 100%, since the face is expanded itself; import `@starlove/ui/fonts/hubot-sans-expanded` when you don't take the kitchen sink, and preload it: "The wordmark's face: Hubot Sans Expanded", above), with its ratios, 9.514 on one line and 2.567 as two, and its sizes without JavaScript (`12.1cqi`, and 0.21 of the slot's width as two lines). For another face, measure `--sky-wordmark-ratio` and `--sky-wordmark-ratio-stacked` (the ink's width over its height) so the slot fits it; the letters are fitted inside the slot whatever the font. The engine fits each line by its drawn ink, read from a scratch canvas at layout (resize, fonts, theme; never per frame), because canvas text metrics round glyph bounds out and left the letters a few pixels off centre; where no ink can be read, the metric fit stands. Two lines share one size, the widest line's, so STAR over SCAPE keeps one letter height as the slot's text does; each line is centred. WebKit can't stretch canvas type, so there a stretched face is drawn at its normal width and scaled (`fauxStretch`, 1.19 for 125%; the variable Hubot Sans at 800 and 125% measures 10.111 and 2.691). A static expanded instance, as the Starscape layer uses, needs none.

### Bindings

- **Astro** (the markup renders at build time; the script only enhances it):

  ```astro
  ---
  import '@starlove/ui/components/sky';
  ---
  <section class="sky-hero" data-sky-hero aria-labelledby="hero-title">…</section>
  <script>
    // A module script runs after the page has parsed. To wait for the page to settle first:
    // requestIdleCallback(() => import('@starlove/ui/sky').then((m) => m.initSkies()));
    import { initSkies } from '@starlove/ui/sky';
    initSkies();
  </script>
  ```
- **React**: `useSkyHero(ref, options?)` and `useFullTurn(ref, options?)` on your own sections, `useSky(ref, options?)` or `<Sky options pole />` for the engine alone (`@starlove/ui-react`). Each tears down on unmount, so StrictMode leaves one sky.

### Theming

Every colour and length is a `--sky-*` property with a fallback (biz's own); the Starscape layer maps them onto the tokens at zero specificity (`:where()`), so set any of them on the section or the container to override. The canvas colours accept any CSS colour.

| The container and the canvases | The hero and the full turn |
|---|---|
| `--sky-ground` `--sky-band` `--sky-stars` `--sky-band-blur` `--sky-star-cool` `--sky-star-white` `--sky-star-warm` `--sky-star-head` (the four star colours are read by `sky.js` off the container, so `components/sky.css` doesn't define them) `--sky-night-scrim` `--sky-night-ink` `--sky-night-outline` `--sky-day-scrim` `--sky-day-stain-1` `--sky-day-stain-2` `--sky-day-ink` `--sky-day-outline` | `--sky-hero-height` `--sky-hero-fg` `--sky-hero-fade` `--sky-hero-fade-height` `--sky-hero-pad-top` `--sky-hero-gutter` `--sky-hero-foot-gutter` `--sky-pole-size` `--sky-pole-glow` `--sky-wordmark-font` `--sky-wordmark-weight` `--sky-wordmark-stretch` `--sky-wordmark-ratio` `--sky-wordmark-ratio-stacked` `--sky-wordmark-size` `--sky-wordmark-size-stacked` `--sky-wordmark-inset-stacked` `--sky-turn-night` `--sky-turn-from` `--sky-turn-fg` `--sky-turn-height` `--sky-turn-gutter` `--sky-turn-pad-top` `--sky-turn-pad-bottom` `--sky-turn-star-size` `--sky-turn-star-x` `--sky-turn-star-y` `--sky-turn-star-glow` |

## Sign-in page

`templates/auth`: starscape.biz's footer composition made a page, for every Starscape sign-in. The full turn of the sky, always night and centred on the app's star, with a sign-in card where biz has its contact block. On phones (900px and narrower) the card comes first, on screen and in the reading and Tab order, and the star follows it in the sky below.

```js
import '@starlove/ui/components/sky';
import '@starlove/ui/templates/auth';
import { initSkies } from '@starlove/ui/sky';
initSkies();                                        // draws the full turn
```

```html
<main class="auth sky-turn" data-sky-turn="arrived">
  <div class="sky" aria-hidden="true"></div>
  <div class="auth-card">
    <p class="auth-brand"><img src="/logo.png" alt="" width="28" height="28"> Your app</p>
    <h1 id="auth-title">Sign in</h1>
    <p class="auth-lede">…</p>
    <form class="auth-form" method="post" action="/sign-in" aria-labelledby="auth-title">
      <p class="auth-error" id="auth-error" role="alert"></p>
      <div class="auth-field">
        <label for="auth-username">Username or email</label>
        <input id="auth-username" name="username" autocomplete="username"
               autocapitalize="none" spellcheck="false" required aria-describedby="auth-error">
      </div>
      <div class="auth-field">
        <label for="auth-password">Password</label>
        <input id="auth-password" name="password" type="password"
               autocomplete="current-password" required aria-describedby="auth-error">
      </div>
      <div class="auth-actions">
        <button type="submit">Sign in</button>
        <a class="auth-forgot" href="/forgot/">Forgot your password?</a>
      </div>
    </form>
    <div class="auth-alt" data-js-only>
      <p class="auth-or">or</p>
      <button type="button" data-variant="ghost">Sign in with a passkey</button>
    </div>
    <p class="auth-note">…</p>
    <div class="auth-tools">…the Night/Day switch…</div>
  </div>
  <div class="sky-turn-star" data-sky-pole aria-hidden="true"><img src="/star.png" alt="" width="76" height="76"></div>
</main>
```

The contract:

- **Complete without JavaScript:** a plain form that posts, over the still night. Scripts only draw the sky and run what needs them. Nothing needs a framework, so the page renders at build time or on a server.
- **A labelled form:** `aria-labelledby` the heading (which makes it a landmark in `<main>`), `autocomplete="username"` and `"current-password"` so password managers fill it, and no `autofocus` (it would skip the heading).
- **The error region:** one element with `role="alert"` that every field names in `aria-describedby`. The server writes its message there and `aria-invalid="true"` on the fields it concerns; a script that signs in without reloading writes the same. Empty (no characters, not even a space), it takes no room.
- **Slots:** the brand, a lede, the forgotten-password link, another way in (`.auth-alt`), a footnote (`.auth-note`) and tools (`.auth-tools`), each optional. Mark what needs JavaScript (a passkey button) `data-js-only`: it's hidden until scripts run (`theme-init` sets `data-js` before the first paint, so nothing moves). The theme switch hides itself. The copy is the app's.
- **The full turn** completes as the page opens (`data-sky-turn="arrived"`); reduced motion and capture mode show it complete and still. A capture (`?shot`) is the still that a sign-in page running no script of ours can use as its background.
- **Themes:** the card follows the theme (parchment by day, the night's paper by night); the sky around it is always night. Its fields and buttons are ss-ui's element-first ones, so the design blend restyles them here too. Everything in the card gets a 2px focus ring at 3:1 or more on the card, in both themes.
- Theme it through `--auth-card-width` (28rem) `--auth-card-pad` `--auth-card-radius` `--auth-card-bg` `--auth-card-fg` `--auth-card-muted` `--auth-card-line` `--auth-card-shadow` `--auth-focus` `--auth-error` `--auth-gutter` `--auth-pad-block` `--auth-star-space`, and the full turn's `--sky-turn-*`; the Starscape mapping is zero-specificity. Logical properties throughout, so `dir="rtl"` mirrors it.
- **Astro:** the markup above in the page, `import '@starlove/ui/components/sky'; import '@starlove/ui/templates/auth';` in its frontmatter, and the `initSkies()` script. **React:** `<AuthPage>` and `<AuthForm>` (`@starlove/ui-react`).

## Star chart

Every project a star around a centre star, grouped into constellations, and brighter the further along it is (its magnitude, on an astronomer's scale where lower is brighter). starscape.biz's chart, every part of it, brought home on 2026-10-22: one contract for every site. A function draws the SVG at build time, so the page is complete without JavaScript, and a small script only enhances it.

```js
import '@starlove/ui/components/star-chart';                          // the look
import { prepareChartData } from '@starlove/ui/star-chart-data';      // the contract (build time)
import { renderStarChart, renderMagnitudeLegend } from '@starlove/ui/star-chart-render'; // the markup (build time)
import { initStarCharts, setCurrent, SELECT_EVENT } from '@starlove/ui/star-chart';     // the browser
```

### The data contract

The records stay in each site (starscape.biz keeps them in YAML); `@starlove/ui/star-chart-data` says what they look like and checks them.

- **A star** (a project): `slug` (lowercase words joined by hyphens, also its URL fragment), `family` (its constellation), `magnitude` (`1` Shipped, `2` Live, early, `3` In development, `4` Prototype, `5` Idea, drawn hollow: `MAGNITUDES`), `position` (`[x, y]` on the 1000 × 640 chart, the pole at `[500, 320]`), `name`, `short` (the chart's label), `one_liner` and `body`; optionally `facts`, `links`, `image`, `public` (`false` keeps it off the chart) and `confirm`.
- **The centre**: one star with `centre: true` and no family or position, drawn at the pole as your mark. It is each site's other site: on starscape.biz it's starscape.app; on starscape.app it's Starscape the studio, linking to starscape.biz. Its name, link and mark image are the site's.
- **A family** (a constellation): `{ id, name, blurb, label: [x, y] }`. Its name sits at `label`, which also names the quadrant its stars keep to.
- **A figure**: `[slug, slug]`, a line between two stars of one constellation.

`validateChartData(records, options?)` returns every problem in words a person can act on (an empty list when all is well) and never throws: unknown keys (a `pubilc: false` typo), slugs, duplicates, magnitudes, a star outside its quadrant or crowding another or the pole, figures across constellations, https links, image alt text. `prepareChartData` checks the same and throws with the whole list, then returns the public stars ready to draw. What only a site can check comes in as options: `reserved` (its own page ids), `keys` (keys of its own, such as biz's `case_study`), `imageExists(file)` and `copy(text)` (its copy rules). `walkOrder(data)` is the order the stars are drawn and walked (the centre, then constellation by constellation, brightest first); `catalogueOrder(stars, families)` the same without the centre.

### Markup, at build time

`renderStarChart(data, options)` returns the chart as a string of HTML, the same in Node and in the browser: a frame (`<div class="star-chart" data-star-chart="teaser|full">`) holding the SVG and the tooltip. Every star is a link, the figures are drawn and the selected star is marked (`aria-current="true"`), so it reads and works before any script, or without one.

- `mode`: `teaser` (names only; a star follows its link) or `full` (magnitude lines and constellation blurbs; in the browser a star selects in place).
- `selected`: the selected star's slug. `href`: each star's link, a function of the star or a `"/projects/#{slug}"` pattern (default `#slug`).
- `mark`: `{ src, size }`, your mark image's URL and its size in chart units (44 by default). Without one, a four-pointed star.
- `id`: the id prefix for the chart's gradient and knockout mask (default `star-chart-teaser` or `star-chart-full`). Give each chart on a page its own.
- `words`: your translations (`label`, `pole`, `stages`, `magnitude(m, stage)`, and the legend's `legend` and `legendTitle`). `className` adds classes to the frame (and to the legend, in `renderMagnitudeLegend`). `frame: false` returns only the SVG and the tooltip, for a frame of your own.
- Every label knocks the rings, spokes and figures out beneath it, as a printed star chart does: a mask holds a thick copy of each label (`star-chart-ko-*`).
- **Safe with any records:** every text and attribute value is escaped, and a link or image URL with any scheme but http, https or mailto (`data:image` too, for the mark) never renders: a star falls back to `#slug`, the mark to the drawn star. No `style` attribute or `<style>`, so it passes a CSP of `style-src 'self'`.

`renderMagnitudeLegend(options?)` draws the magnitude scale to set beside a chart.

```astro
---
// An Astro page: complete without JavaScript.
import { prepareChartData } from '@starlove/ui/star-chart-data';
import { renderStarChart, renderMagnitudeLegend } from '@starlove/ui/star-chart-render';
import '@starlove/ui/components/star-chart';
import { stars, families, figures } from '../data/projects';   // your records
import mark from '../assets/starscape-star.png';
const data = prepareChartData({ stars, families, figures });
---
<Fragment set:html={renderStarChart(data, { mode: 'teaser', href: '/projects/#{slug}', mark: { src: mark.src } })} />
<Fragment set:html={renderMagnitudeLegend()} />
<script>
  import { initStarCharts } from '@starlove/ui/star-chart';
  initStarCharts();
</script>
```

In plain HTML, render the string in a build script (Node) and write it into the page, then load the browser module as above. The renderer runs in the browser too, for a page drawn on the client.

### Behaviour, in the browser

`initStarCharts(root?, { header, insetTop })` enhances every `[data-star-chart]` under `root` (the document by default) and returns a teardown that puts the markup back as it was. Idempotent; call it again on markup added later.

- **Keyboard:** Tab enters the chart once, at the selected star or the first; the arrow keys, Home and End walk the stars in `walkOrder`, wrapping; Enter follows a star's link (teaser) or selects it (full).
- **Tooltip:** on hover and on keyboard focus, beside its star and clear of a fixed or sticky header (`header`: a selector, `"header, .topbar"` by default; or `insetTop`, in px or a function). It never takes the pointer, so it never stands between the pointer and a star; the pointer can rest on it and it stays, and Escape dismisses it (WCAG 1.4.13). It says a star's stage in plain words; the magnitude stays on the chart. Touch never hovers: a tap selects or follows.
- **Selection** (full mode): a star selects in place instead of following its link. The frame fires `star-chart:select` (`SELECT_EVENT`; it bubbles, `detail` is `{ slug, pointer }`, and cancelling it refuses the choice), then marks the star. Drive your own detail card, status line and deep links from the event, and call `setCurrent(chart, slug)` when the page chooses (a `#slug` on load, a card's own step links); `null` clears it. Modified clicks (a new tab) are left to the browser.
- **The figures** draw themselves in only for a chart that starts below the screen, never under reduced motion or in capture mode. Without the script they are simply drawn.
- Reduced motion (the OS unless `data-motion="full"`, or `data-motion="reduce"`) and capture mode (`<html data-shot>`) move nothing, from `components/star-chart.css` alone. Listeners sit on the chart's HTML frame, never on the SVG.

### Weight, and the text first

starscape.biz loads its text first, even on 3G, with the teaser on a home page that caps its JavaScript at 25 KB gzipped in total. So the chart is complete from its markup; `@starlove/ui/star-chart` does nothing at import (no listener, observer or timer until `initStarCharts` runs) and imports neither the renderer nor the data contract, which stay in your build. Its budget: the browser script at most 2.9 KB gzipped (bundled and minified by esbuild with `prefs.js`; about 2.8 KB today, where biz's own `chart.ts` and `tip-place.ts` come to 2.1 KB) and the stylesheet at most 2.15 KB (about 2.1 KB, both layers). `test/star-chart-weight.test.mjs` holds all of it.

### Theming

Every colour, font and length is a `--star-chart-*` property with a fallback (the chart draws in the text's colour alone); the Starscape layer maps them onto the tokens at zero specificity, ink on parchment by day and starlight by night, so set any of them on `.star-chart` or `.star-chart-legend` to override. Under 700 px wide the frame (a container) shows an overview: names for the shipped stars, the rest a tap away.

| Grid and stars | Words, figures, tooltip |
|---|---|
| `--star-chart-line` `--star-chart-line-strong` `--star-chart-star` `--star-chart-idea` `--star-chart-glow-core` `--star-chart-glow-halo` `--star-chart-glow-opacity` `--star-chart-sel` `--star-chart-focus` `--star-chart-legend-glow` | `--star-chart-name` `--star-chart-name-lit` `--star-chart-faint` `--star-chart-font` `--star-chart-mono` `--star-chart-figure` `--star-chart-figure-opacity` `--star-chart-tip-bg` `--star-chart-tip-fg` `--star-chart-tip-muted` `--star-chart-tip-line` `--star-chart-tip-radius` `--star-chart-tip-shadow` `--star-chart-ease` |

Bindings: **React** `<StarChart>`, `<StarChartLegend>` and `useStarCharts(ref)` from `@starlove/ui-react`; **Astro** and **plain HTML** as above. A site's detail and catalogue cards stay its own: the chart only says which star was chosen.

## Help link

A small circled "?" beside a label that says what the thing is in a tooltip and opens the right docs page in a new tab. Quiet: the `--lede-color` ink, the accent on hover and focus, no glow, no underline.

```html
<link rel="stylesheet" href="@starlove/ui/components/help-link.css">
<link rel="stylesheet" href="@starlove/ui/components/tooltip.css">   <!-- the bubble is [data-tooltip] -->

<label>Remote agents<a class="help-link"
  href="https://docs.starscape.app/orbit/agents/#from-another-computer"
  target="_blank" rel="noopener noreferrer"
  data-tooltip="Connect an agent that runs on another computer"
  aria-label="Connect an agent that runs on another computer (opens the docs in a new tab)"></a></label>
```

```js
import '@starlove/ui/components/help-link';
import '@starlove/ui/components/tooltip';
```

- **A plain link, no JavaScript.** Hover and keyboard focus show the tooltip; a click or tap opens the page in a new tab (`target="_blank"`, `rel="noopener noreferrer"`), so a local-first app keeps what is on screen. The accessible name is the `aria-label`: the sentence, then where the link goes.
- **Placement**: `data-tooltip-placement="top|bottom|left|right"` (default top), and the placement engine (`@starlove/ui/tooltip-placement`) flips it near an edge. The bubble wraps at 16rem. A tooltip centres on its link and does not shift to stay inside the screen, so on a phone a link near the edge wants `right` or `left`; `left` opens over the label it follows.
- **Size**: the glyph is 1em, the text's size, centred on its cap height. The target is 24 by 24 px (WCAG 2.5.8) and hands its overhang back with negative margins, so it never pushes a line apart. Put it straight after the label's text, inside the label.
- **Touch**: a screen with no hover (`hover: none`) shows no tooltip on tap, so the tap goes to the link (iOS Safari can spend a first tap on a hover-revealed element); keyboard focus still shows it.
- **Focus**: the glyph takes the accent ink and a fill, with `--accent-ring` and a 2 px accent outline round it (the ring token alone is faint by night); forced colours get the system outline.
- It is an `<a>`, so the arc ring (`button::after`) never applies and `data-no-arc` is not needed.

### Theming

| Property | Default |
|---|---|
| `--help-link-ink` | `var(--lede-color)` |
| `--help-link-accent` | `var(--accent)` |
| `--help-link-target` | `1.5rem` |
| `--help-link-gap` | `0.25em` |

Set them on `.help-link`. Transitions stop under reduced motion (the OS or `data-motion="reduce"`) and in capture mode (`[data-shot]`).

Bindings: **React** `<HelpLink href tip placement? />` from `@starlove/ui-react`; **Astro** and **plain HTML** as above.

## Feedback link

One "send feedback" button for every Starscape app: a speech bubble with an exclamation mark, a plain link to the feedback form at starscape.app that opens in a new tab. The help link's sibling: the same 24 px target, size, tooltip and new-tab rule.

```html
<link rel="stylesheet" href="@starlove/ui/components/feedback-link.css">
<link rel="stylesheet" href="@starlove/ui/components/tooltip.css">   <!-- the bubble is [data-tooltip] -->

<a class="feedback-link"
   href="https://starscape.app/?app=orbit&v=2.0.0#feedback"
   target="_blank" rel="noopener noreferrer"
   data-tooltip="Report a problem or share an idea"
   aria-label="Send feedback"></a>

<!-- With the word, in a menu or a footer -->
<a class="feedback-link" data-variant="label" href="…" target="_blank" rel="noopener noreferrer"
   data-tooltip="Report a problem or share an idea" aria-label="Send feedback">Feedback</a>
```

```js
import '@starlove/ui/components/feedback-link';
import '@starlove/ui/components/tooltip';
import { feedbackUrl } from '@starlove/ui/feedback-link';

feedbackUrl({ app: 'orbit', version: '2.0.0' });   // "https://starscape.app/?app=orbit&v=2.0.0#feedback"
```

- **The address carries the app's id and version, and nothing else**: never the page's address, a board or document name, an account or anything the person typed. `app` is one of `orbit`, `nebula`, `account`, `suite`, `pulse`, `starscape-app` (`FEEDBACK_APPS`); anything else throws a `TypeError`. `version` is a plain release name (letters, digits, `.`, `+`, `_`, `-`; at most 32 characters) or left out in development; anything else is left out of the link, never thrown, so the link can't break an app. starscape.app drops what is not on the list when it reads the address.
- **Words**: the accessible name is "Send feedback", the tooltip "Report a problem or share an idea", the word beside the bubble "Feedback". Never "issue" or "ticket".
- **A plain link, no JavaScript.** Hover and keyboard focus show the tooltip; a click or tap opens the form in a new tab (`target="_blank"`, `rel="noopener noreferrer"`), so a local-first app keeps what is on screen.
- **The bubble** is the link's `::before`: one inline SVG (a `data:` image, so a CSP needs `img-src data:`, as the checkbox's tick does) used as a mask over `currentColor`. The tooltip keeps `::after`. Forced colours keep it in the link colour.
- **Size**: the glyph is the help link's box, a little over 1em, centred on the text's cap height, with a 1 px stroke like the help link's ring. The target is 24 by 24 px (WCAG 2.5.8) and hands its overhang back with negative margins, so it never pushes a line apart. Beside a label, put it straight after the text.
- **`data-variant="label"`** grows the link to fit the word: a pill, the bubble in front.
- **Placement**: `data-tooltip-placement="top|bottom|left|right"` (default top) and the placement engine (`@starlove/ui/tooltip-placement`) flips it near an edge. A tooltip centres on its link and does not shift to stay inside the screen, so near a phone's edge use `left` or `right`.
- **Touch**: a screen with no hover (`hover: none`) shows no tooltip on tap, so the tap goes to the link; keyboard focus still shows it.
- **Focus**: the accent ink, a fill and a 2 px accent outline round the bubble; forced colours get the system outline.

### Theming

| Property | Default |
|---|---|
| `--feedback-link-ink` | `var(--lede-color)` |
| `--feedback-link-accent` | `var(--accent)` |
| `--feedback-link-target` | `1.5rem` |
| `--feedback-link-gap` | `0.25em` |

Set them on `.feedback-link`. Transitions stop under reduced motion (the OS or `data-motion="reduce"`) and in capture mode (`[data-shot]`). Weight: about 1.2 KB gzipped for the stylesheet and 0.4 KB for the helper.

Bindings: **React** `<FeedbackLink app version? label? placement? />` from `@starlove/ui-react`; **Astro** and **plain HTML** as above. The reference page is `docs/components/feedback-link.md`.

## Brand marks

A link to a known site shows that site's own mark, in the text's colour, from one set every Starscape app shares (42 brands: GitHub, X, Bluesky, YouTube, Discord, npm and the rest; the reference page lists them). The marks are Simple Icons' (CC0-1.0, version 16.39.0) and belong to their owners: `src/NOTICE` says where they come from and what they are for. LinkedIn and Hacker News are not in the set (the release has no mark for them).

```ts
import { brandForUrl, brandSvg } from '@starlove/ui/brands';
brandForUrl('https://gist.github.com/starlove/1');  // 'github'  (subdomains match, lookalikes and other schemes don't: null)
brandSvg('github', { title: 'GitHub' });             // an SVG string, 24 by 24, currentColor; hidden unless given a title
```

```html
<link rel="stylesheet" href="@starlove/ui/components/brand-icon.css">
<a href="https://github.com/starlove/ui"><span class="brand-icon" data-brand="github"></span> starlove/ui</a>
```

`components/brand-icon` is pure CSS, generated from `@starlove/ui/brands-data` by `scripts/build-brand-icon-css.mjs`; it is not in the root import because its marks weigh about 16 KB gzipped, which only a page that shows them should carry. They are `data:` masks, so a page's Content-Security-Policy needs `img-src data:`; under a policy without it the boxes stay empty (`brandSvg()` and `<BrandIcon>` draw inline SVG and need no allowance). Properties: `--brand-icon-size` (`1em`), set on `.brand-icon` at zero specificity. Weights, gzipped: the lookup 0.7 KB, the data 16.7 KB, the stylesheet 16.2 KB. Mastodon's servers can't be known by host, so only `mastodon.social` has a mark. Bindings: **React** `<BrandIcon brand title? />` from `@starlove/ui-react`; **Astro** and **plain HTML** as above. The reference page is `docs/components/brand-marks.md`.

## Controls at their default

Nothing here takes an opt-in class. The reference page is `docs/components/controls.md`; the demo's "Controls at their default" lane shows each piece.

### Select

`<select>` itself (`components/input`; React `<Select>`) wears the input's chrome in both themes, so a select beside an input matches it (fill, edge, radius, size), with one chevron inset by `--select-chevron-pad-x`: two 1.5 px strokes made with CSS gradients, not an image, so it shows on pages whose CSP allows no `data:` images (Starscape's identity pages use `img-src 'self'`), follows the theme through a token and mirrors in RTL. A `multiple` select, or one with `size` above 1, is a list box: no chevron. Under forced colours the select keeps the system's own arrow.

Where the browser lets CSS style the open list (`appearance: base-select`: Chrome 135+, Safari 27+) it is a menu: `::picker(select)` on the menu surface (`--surface-list`, edge, radius, shadow, padding), `::picker-icon` as the same chevron (turning while open, still under reduced motion), options as the shared list items (at zero specificity, for a dropdown only: a list box keeps the system's rows, and an app's own `select option` rules win), `option::checkmark` in the check column, and the chosen option marked by its check and the row's tint. Options may hold markup (`<option><span class="priority-pill" data-variant="high">High</span></option>`); the closed field shows the chosen option's text. Firefox shows its own list and the closed look. `select-chevron-field` (the opt-in of 3.4.0 and before) is removed from the CSS: markup that still carries it looks the same.

| Property | Default | |
|---|---|---|
| `--select-chevron-color` | `var(--lede-color)` (`--ink` on hover) | the strokes' colour; set at zero specificity |
| `--select-chevron-stroke` | `1.5px` | the strokes' width |
| `--select-chevron-size` | `12px` (tokens) | the chevron's width; it is half as tall |
| `--select-chevron-pad-x` | `0.55rem` (tokens) | its distance from the edge |

### Menus and lists: one row look

`components/list-item` is the one look for `.flyout-item` (flyout, `.context-menu`), `.menu-flyout-item`, `.search-hit` and the select's `option`: hover, the keyboard-active row (`.is-active`, `[data-active]`, `:focus-visible`, `[aria-selected="true"]`), the check column (`[aria-checked]`), the current item (`[aria-current]` or `.is-current`), the disabled row (`:disabled`, `[aria-disabled="true"]`) and the danger row (`[data-danger]`). A component whose rows differ sets the `--item-*` tokens on its own item class. Menus and the select's list sit on `--surface-list`, an opaque menu surface.

The **current item** takes a faint fill, never a left border. With no check it also wears the arc sweep ring (`components/button-arc`'s variables, dark colours and keyframes), always on; a row that shows a check (`aria-checked`, a select's options) doesn't, since the check marks it. Under reduced motion (OS or `data-motion="reduce"`) and `data-shot` it shows without sweeping.

### Categorical pills

`.priority-pill`, `.type-pill` and the card accordion's `.card-type-id` read 4.5:1 or more as text in both themes, at rest and under the pointer, on a card and on a menu: each variant sets its hue (`--pill-hue`) and the one ink per theme, `--pill-ink-lightness` (`0.45` by day, `0.82` by night), makes its text. Put a pill inside a menu row and the menu shows what the card shows.

### Round icon button

`button[data-variant="icon"]` is the one round button (a 1.75rem circle for a glyph: close, remove, detach; size `--icon-btn-size`; needs an `aria-label`). Every other button, the bare one included, keeps `--radius-control`.

### Toasts and `data-disabled`

`components/sonner` wins over the sheet Sonner 2 injects after it: the message clears a small round close button inside the toast's right edge, and the button closes the toast. A button counts as disabled by attribute only when `data-disabled` isn't `"false"` (Sonner puts `data-disabled="false"` on every toast's close button).

To change a toast's colours, set Sonner's triplets (`--normal-bg`, `--normal-border`, `--normal-text`, and the same for `success`, `info`, `warning` and `error`) on the toast itself. The component sets them on each toast (`[data-sonner-toaster] [data-sonner-toast]`), so a value set on the toaster (`<Toaster style={{ '--normal-bg': … }}>`) never reaches a toast. Two places do: `toastOptions={{ style: { '--normal-bg': '…' } }}` (Sonner puts it on each toast element), or a rule of your own on `[data-sonner-toaster] [data-sonner-toast]` (add `[data-type="success"]` for one type) linked after the library.

## Accessibility

- Logical properties throughout — set `dir="rtl"` and the drawer slides from the leading edge, lists indent the right way, the search clear button anchors correctly.
- Forced-colors / Windows high-contrast support via `base/forced-colors.css`. Restored focus rings, system-color selections, and link colors.
- `:focus-visible`-only focus rings (no mouse-click rings) anchored to the `--accent-ring` token. See `docs/focus.md`.
- `.skip-link` utility for the bypass-to-main-content keyboard pattern.

## Reduced motion

The starscape twinkle and other ambient animations respect `prefers-reduced-motion: reduce`.
