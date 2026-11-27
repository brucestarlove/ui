# The Long-Exposure Sky

The long-exposure sky is a polar star chart centred on a star, its trails lengthening like a long exposure: 15° of trail is an hour, 360° a sidereal day. It has two uses. **The hero** is the page's first screen, with its name cut out of the scrim so the letters are windows onto the trails; its exposure grows as you scroll it away and while it stays on screen. **The full turn** completes one sidereal day as its section arrives, and is always night. It is a second sky beside the `starscape` background, which is unchanged. Ported from starscape.biz in 3.4, with its engine, its maths, its speed presets and their tests.

## When to use it

- **The hero**: the first screen of a site that carries the Starscape identity (starscape.biz, starscape.app).
- **The full turn**: a closing section or footer, and the [sign-in page](../foundations/sign-in.md), which is built on it.
- Both registers: it carries the identity, so it belongs on the brand's own pages more than inside a working app.
- Not as an app's working background (Orbit, Nebula keep `starscape`), and not behind dense text.

## Imports

```ts
import '@starlove/ui/components/sky';
import { initSkies } from '@starlove/ui/sky';
```

The rest of the module, for finer control:

```ts
import { initSkyHero, initFullTurn, Sky, DEFAULTS, slotLines } from '@starlove/ui/sky';
import { SPEEDS, parseSpeed } from '@starlove/ui/sky-speed';
```

## HTML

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

```js
// In a module your build bundles.
import '@starlove/ui/components/sky';
import { initSkies } from '@starlove/ui/sky';
const undo = initSkies();   // every [data-sky-hero] and [data-sky-turn]
```

- `.sky` is the container. It is decorative (`aria-hidden`) and fills its section. Give your own section `position` and `isolation: isolate`, as `.sky-hero` and `.sky-turn` have.
- `[data-sky-pole]` is the star the sky turns around. In the full turn it is centred on its point by its own box (`translate(-50%, -50%)`), so an image that isn't square sits true and the trails circle its centre.
- The wordmark is real text, an `<h1>`, in a slot sized from the font's proportions, so nothing shifts when the letters are cut. Once they are, the slot gets `data-cut` and the text turns transparent; it stays for screen readers and search engines. `<wbr>` marks where it breaks onto two lines, below 560px of slot. As two lines the slot keeps to the text column under it (it is inset by the foot's gutter, `--sky-wordmark-inset-stacked`), and both lines share one size, the widest line's, as the slot's own text does: STAR over SCAPE keeps one letter height, each line centred.
- The full turn's copy is a night island (`data-theme="dark"`): every token inside it is the night's, buttons and links included. The star comes after the copy, so it paints above the copy's scrim.
- `data-sky-turn="arrived"` is for a full turn that is the page itself (the sign-in page): it completes as the page opens rather than as you scroll.

## Loading: the text first, the sky after

Bruce's rule for starscape.biz is that the text arrives first, even on 3G, and the heavy sky after. The sky keeps it.

- **Nothing happens at import.** Importing `@starlove/ui/sky` creates no canvas, observer, listener or frame until a function is called. It can load as a deferred module or by dynamic import, and it is safe to import on a server.
- **A still night before any script.** Without JavaScript, and until the engine draws, each `.sky` is a still night from CSS alone: a ground, the galactic band and a field of point stars (an inline SVG, no request). The wordmark is solid text in its slot.
- **It waits for the fonts.** The letters are cut only after `document.fonts.ready` and the wordmark's own face have loaded.
- **It starts near the screen.** The full turn starts only when its section comes within 60% of a screen of the window (an IntersectionObserver, `rootMargin: "0px 0px 60% 0px"`). In capture mode it starts at once.
- **It sleeps.** Between slivers a developing sky waits on a timer instead of waking every frame. It turns only while it's on screen and the tab is visible.
- **A late start is fine.** A sky that starts late (a lazy import) exposes for the scroll it finds.

To let the page settle before the sky loads at all:

```js
requestIdleCallback(() => import('@starlove/ui/sky').then((m) => m.initSkies()));
```

The script with what it imports (`sky-math`, `sky-speed`, `prefs`) is held at 7.75 KB gzipped or less, and `components/sky.css` at 2.5 KB, by `test/sky-weight.test.mjs` in ss-ui, which also checks that importing does nothing. The hero's wordmark face is a 36 KB font file that the page fetches when it shows the wordmark: see [the wordmark's face](#the-wordmarks-face).

## Astro

The markup renders at build time; the script only enhances it.

```astro
---
import '@starlove/ui/components/sky';
---
<section class="sky-hero" data-sky-hero aria-labelledby="hero-title">…</section>
<script>
  import { initSkies } from '@starlove/ui/sky';
  initSkies();
</script>
```

An Astro module script runs after the page has parsed. Swap in the `requestIdleCallback` line above to wait longer.

## React

```tsx
import '@starlove/ui/components/sky';
import { useSkyHero, useFullTurn } from '@starlove/ui-react';

function Hero() {
  const ref = useRef<HTMLElement>(null);
  useSkyHero(ref, { start: 0 });   // 0: open on point stars
  return <section ref={ref} className="sky-hero" data-sky-hero aria-labelledby="hero-title">…</section>;
}

function Closing() {
  const ref = useRef<HTMLElement>(null);
  useFullTurn(ref);
  return <footer ref={ref} className="sky-turn" data-sky-turn aria-labelledby="turn-title">…</footer>;
}
```

- `useSkyHero(ref, options?)` and `useFullTurn(ref, options?)` run the recipes on your own sections.
- `useSky(ref, options?)` and `<Sky options={…} pole={starRef} />` run the engine alone on a `.sky` container.
- Each starts in an effect and tears down on unmount, so StrictMode's double mount leaves one sky. Options are read once, on mount.

## Options

`initSkies(root?, { hero, turn })` enhances every `[data-sky-hero]` and `[data-sky-turn]` under `root` that isn't enhanced yet, passing `hero` options to `initSkyHero` and `turn` options to `initFullTurn`. Call it again for markup added later. Every function returns its undo: canvases, observers, listeners, timers, the animation and the marks (`data-drawn`, `data-cut`, `data-exposure`) all go.

The engine's options (`new Sky(container, options)`; the recipes pass them through):

| Option | Default | What it does |
| --- | --- | --- |
| `pole` | the recipes: the section's `[data-sky-pole]` | The element at the celestial pole (its centre). |
| `poleFallback` | `[0.5, 0.3]` | Where the pole is without one, as fractions of the container. |
| `wordmark` | the hero recipe: its `.sky-wordmark` | `{ slot, lines?, font?, fauxStretch? }`: the letters to cut. |
| `start` | `12` | Degrees of exposure after the opening shutter. `0` opens on point stars. |
| `still` | `24` | Degrees shown under reduced motion. |
| `instantExposure` | `18` | Degrees shown in capture mode. |
| `instant` | capture mode | No intro, no spin: one still frame. |
| `period` | `60` | Seconds for one turn. |
| `drift` | `0.75` | Degrees of trail gained per second while on screen. |
| `max` | `160` | Where the development stops, in degrees. |
| `density` | `0.00075` | Stars per square CSS pixel. |
| `seed` | fixed | The same sky every visit. |
| `grid` / `reticle` / `scrim` | `true` | The polar grid, the finder reticle, the scrim. |
| `alwaysNight` | `false` | Stay night in the light theme. |
| `onExposure(deg)` | | Called after each draw. |

The hero adds:

| Option | Default | What it does |
| --- | --- | --- |
| `previews` | `true` | Read `?speed=`, `?drift=`, `?period=`, `?max=` and `?exposure=` from the address. |
| `scrollTo` | `152` | The exposure the hero reaches as it leaves the screen, in degrees. |

The full turn adds, and sets its own engine defaults (`start: 150`, `still: 360`, `instantExposure: 360`, `max: 360`, `drift: 0`, `scrim: false`, `alwaysNight: true`, `density: 0.0006`):

| Option | Default | What it does |
| --- | --- | --- |
| `rootMargin` | `"0px 0px 60% 0px"` | How near the section must come before the sky starts. |
| `arrived` | `true` when `data-sky-turn="arrived"` | Complete as the page opens rather than as the section scrolls in. |

### Speed

Bruce's approved speed is the default: one turn a minute, 0.75° of trail a second, developing up to 160° (10 h 40 min of exposure). `SPEEDS` in `@starlove/ui/sky-speed` holds it as `approved`, beside `developing` and `timelapse`. `parseSpeed(params, base?)` reads the preview parameters.

On a hero, `?speed=developing|timelapse`, `?drift=`, `?period=` and `?max=` preview other speeds without saving anything. `previews: false` turns that off.

### The shutter: `start: 0`

`start: 0` opens the hero on point stars, and the trails grow from them. This is starscape.app's opening.

```js
initSkies(document, { hero: { start: 0 } });
```

### Always night: `alwaysNight`

By day the hero shows the parchment scrim; by night, the night scrim. It follows `prefs`, `<html data-theme>` and the OS live. `alwaysNight: true` keeps a sky night in the light theme. The full turn sets it already. The letters' outline is the star mark's cyan, lit for the night and at its own depth by day (`--sky-day-outline`, #208cc0).

## Reduced motion and capture mode

- **Reduced motion** (the OS unless `data-motion="full"`, or `data-motion="reduce"`): one still exposure, 24° in the hero (`still`) and the whole turn in the full turn. Nothing turns, breathes or fades.
- **Capture mode** (`<html data-shot>`, set by `?shot`): one still frame, for screenshots and social cards. The hero shows 18° (`instantExposure`; `?shot&exposure=60` sets it) and the full turn shows 360° at once.
- `components/sky.css` stills its own animations, so both hold without `base/motion.css`.

See [Motion](../foundations/motion.md) for the `data-motion` contract and capture mode.

## Accessibility

- The sky is decorative: keep `aria-hidden="true"` on `.sky` and on the full turn's star, and `alt=""` on star images.
- The wordmark stays a real heading. Its text turns transparent once cut, but is still read and indexed.
- Name each section with `aria-labelledby` pointing at its heading.
- The full turn's copy is a night island, so its contrast is the night's in either theme.
- CSP-safe: the canvases are placed through `element.style`, which `style-src 'self'` allows. No inline script or style.

## Theming

Every colour and length is a `--sky-*` property with a fallback. The Starscape layer maps them onto the tokens at zero specificity, so set any of them on the section or the container to override. The canvas colours accept any CSS colour.

| The container and the canvases | The hero and the full turn |
| --- | --- |
| `--sky-ground`, `--sky-band`, `--sky-stars`, `--sky-band-blur`, `--sky-star-cool`, `--sky-star-white`, `--sky-star-warm`, `--sky-star-head`, `--sky-night-scrim`, `--sky-night-ink`, `--sky-night-outline`, `--sky-day-scrim`, `--sky-day-stain-1`, `--sky-day-stain-2`, `--sky-day-ink`, `--sky-day-outline` | `--sky-hero-height`, `--sky-hero-fg`, `--sky-hero-fade`, `--sky-hero-fade-height`, `--sky-hero-pad-top`, `--sky-hero-gutter`, `--sky-hero-foot-gutter`, `--sky-wordmark-inset-stacked`, `--sky-pole-size`, `--sky-pole-glow`, `--sky-turn-night`, `--sky-turn-from`, `--sky-turn-fg`, `--sky-turn-height`, `--sky-turn-gutter`, `--sky-turn-pad-top`, `--sky-turn-pad-bottom`, `--sky-turn-star-size`, `--sky-turn-star-x`, `--sky-turn-star-y`, `--sky-turn-star-glow` |

### The wordmark's face

The wordmark's face comes from CSS: `--sky-wordmark-font`, `--sky-wordmark-weight` and `--sky-wordmark-stretch`, on the hero or the slot. The Starscape layer sets Hubot Sans Expanded ExtraBold (`--font-sky-wordmark`, weight 800, stretch 100%, since the face is expanded itself), with its measured ratios, 9.514 on one line and 2.567 as two, and the text's sizes without JavaScript: `--sky-wordmark-size` (`12.1cqi`) and `--sky-wordmark-size-stacked` (0.21 of the slot's width as two lines).

The face is GitHub's Hubot Sans, the release's static Expanded ExtraBold instance, unmodified (SIL Open Font License 1.1, `fonts/LICENSE-hubot-sans.txt`). It is a static face, so every browser draws it at its own width on canvas. The kitchen-sink import declares its `@font-face`; à la carte, `import '@starlove/ui/fonts/hubot-sans-expanded'`, and preload the file on pages that show the wordmark (`crossorigin` is required for fonts, even on the same origin). See [`@starlove/ui`](../packages/ui.md#the-wordmarks-font).

**A site with a face of its own** (starscape.biz sets Slant, its own file) sets `--sky-wordmark-font`, its weight and stretch, and measures `--sky-wordmark-ratio` and `--sky-wordmark-ratio-stacked` (the ink's width over its height, on one line and as two) and the two no-JavaScript sizes, so the slot fits the face and nothing shifts when the letters are cut. The letters are fitted inside the slot whatever the font. Slant doesn't ship in the package.

## Pitfalls

- One engine per container. Calling `initSkies` again is safe; creating a second `new Sky` on the same `.sky` is not.
- Forget `position` and `isolation: isolate` on your own section and the sky spills out of it.
- The `--sky-star-*` colours are read by the script, not by `components/sky.css`. Set them on the container or the section, where the engine reads them.
- WebKit can't stretch canvas type. A stretched variable face (a face of your own at `font-stretch: 125%`) is drawn at its normal width and scaled by `wordmark.fauxStretch` (1.19 by default, tuned for 125%); set it to match your stretch. The library's own face is a static expanded one and needs none.
- Load `theme-init` in `<head>` (see [Theme](../foundations/theme.md)): it applies the saved theme and capture mode before the sky reads them, and sets `data-js`.
- Don't put the full turn's copy outside its `data-theme="dark"` island: by day it would be dark text on the night sky.
