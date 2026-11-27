# Gallery and Lightbox

A grid of thumbnails, each a link to its full image. Without JavaScript a click simply opens the image. With the script, a click opens a lightbox on a native `<dialog>`: arrow keys, swipe, wraparound, position dots, Back to close, and Fill width for tall captures. One stylesheet, one small script, no dependencies. Ported from starscape.biz in 3.4.

## When to use it

- Screenshots, case-study images, product shots: any set of images a reader may want to see large.
- Both registers. The look follows the tokens: parchment by day, the deep sky by night.
- Not for one decorative image, and not for a carousel that moves on its own.

Its classes are all `gallery-*`, so it sits beside the older, simpler `.lightbox` overlay (`components/lightbox`) without a clash.

## Imports

```ts
import '@starlove/ui/components/gallery';
import { initGalleries } from '@starlove/ui/gallery';
```

At build time, to choose image sizes (optional, no DOM):

```ts
import { fullWidths, thumbPlan } from '@starlove/ui/gallery-plan';
```

## HTML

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

```js
// In a module your build bundles (bare imports need a bundler or an import map).
import '@starlove/ui/components/gallery';
import { initGalleries } from '@starlove/ui/gallery';
const undo = initGalleries();   // every [data-gallery] on the page
```

- `data-gallery` marks the gallery. Its `aria-label` (or `aria-labelledby`) names both the list and the lightbox.
- Each item is a `.gallery-link` to the full image, wrapping a thumbnail `<img>` with real alt text.
- `data-width` and `data-height` give the full size, so the lightbox sizes the image before it loads.
- `data-srcset` lists width candidates (`960w`). The script picks the smallest that covers the drawn size times the device pixel ratio.
- `data-caption` is optional text under the image.

## Astro

The markup renders at build time; the script only enhances it.

```astro
---
import '@starlove/ui/components/gallery';
import { fullWidths, thumbPlan } from '@starlove/ui/gallery-plan';
---
<ul class="gallery" data-gallery aria-label="Screenshots">
  <!-- one <li><a class="gallery-link" …><img …></a></li> per image -->
</ul>
<script>
  import { initGalleries } from '@starlove/ui/gallery';
  initGalleries();
</script>
```

Render the items from `ImageMetadata` with `astro:assets`, and use the plan helpers to decide which files to make:

- `fullWidths(sourceWidth, ladder?)` returns the full-size widths: the ladder below the source's width, then the source width, never wider. The default ladder is `[960, 1600, 2400]`.
- `thumbPlan(sourceWidth, sourceHeight, width, height)` returns `{ width, height, sizes }` for a cover-cropped thumbnail: a 1x and a 2x file, each capped at what the source holds. A 2x that adds less than a quarter is dropped.

starscape.biz's `src/components/Gallery.astro` is the reference binding.

## React

```tsx
import '@starlove/ui/components/gallery';
import { Gallery } from '@starlove/ui-react';

<Gallery
  label="Screenshots"
  images={[
    {
      href: '/img/home-2400.webp',
      thumb: '/img/home-thumb.webp',
      thumbSrcSet: '/img/home-thumb@2x.webp 2x',
      alt: "The home page, with a map of the city's monuments.",
      width: 2400,
      height: 1500,
      srcSet: '/img/home-960.webp 960w, /img/home-2400.webp 2400w',
      caption: 'The home page, before the redesign.',
    },
  ]}
/>
```

For markup of your own, use the hook. It mounts on the element and tears down on unmount.

```tsx
import { useGallery } from '@starlove/ui-react';

const ref = useRef<HTMLUListElement>(null);
useGallery(ref);
<ul ref={ref} className="gallery" data-gallery aria-label="Screenshots">…</ul>
```

The lightbox is a `<dialog>` appended to `<body>`, outside the tree React manages.

## Options

`initGalleries(root?, options?)` enhances every `[data-gallery]` under `root` (the document by default) that isn't enhanced yet. Call it again for markup added later. It returns a teardown that closes an open lightbox and removes its history entry.

| Option | Default | What it does |
| --- | --- | --- |
| `labels.close` | `"Close"` | The Close button. |
| `labels.previous` / `labels.next` | `"Previous image"` / `"Next image"` | The step buttons. |
| `labels.fill` / `labels.fit` | `"Fill width"` / `"Fit to screen"` | The fill toggle, both states. |
| `labels.dialog` | `"Images"` | The lightbox's name when the gallery has no `aria-label` or `aria-labelledby`. |
| `labels.position(i, n)` | `` `Image ${i + 1} of ${n}` `` | What screen readers hear on each step. |

`<Gallery>` props:

| Prop | Default | What it does |
| --- | --- | --- |
| `images` | required | `{ href, thumb, thumbSrcSet?, alt, width?, height?, srcSet?, caption? }[]` |
| `label` | required | The list's accessible name, which the lightbox takes too. |
| `thumbWidth` / `thumbHeight` | `240` / `180` | The thumbnails' `width` and `height` attributes. |
| `labels` | | The lightbox's words, as above. Read once, on mount. |

## Behaviour

- Click or Enter opens it with `showModal()`: top layer, the page behind inert, focus on Close. Focus returns to the thumbnail on close.
- Close, Escape, or a click beside the image closes it. Modifier-clicks (a new tab) are left to the browser.
- **Back closes it.** Opening adds one history entry with the URL unchanged, so the Back button or a phone's back gesture closes the lightbox and the page stays. Closing it any other way steps back over that entry.
- Previous and Next, the arrow keys, Home, End and horizontal swipe step through the images, wrapping at the ends. Neighbours are preloaded.
- **Fill width** appears for a tall image that fit-to-screen shrinks a lot. Use the button, the `F` key, or a click on the image. Filled, the scroll keys scroll the image instead of stepping: arrows up and down, Page Up and Page Down, and Home and End to its top and foot.

## Accessibility

- Write real alt text on every thumbnail. The lightbox reads it out after the position ("Image 3 of 8").
- Name the gallery with `aria-label` or `aria-labelledby`. The lightbox takes the same name.
- On screen, position is a quiet row of dots; screen readers hear it in words.
- Reduced motion (the OS, or `data-motion="reduce"`): the new image only fades, and thumbnails don't zoom on hover.
- Capture mode (`<html data-shot>`): nothing fades, slides or zooms. `components/gallery.css` does this itself, so it holds without `base/motion.css`.
- CSP-safe: no inline script or style. It sizes the image through `element.style`, which `style-src 'self'` allows.

## Theming

Every colour, font and length is a custom property with a fallback. The Starscape layer maps them onto the tokens at zero specificity, so set any of them on `.gallery` or `.gallery-dialog` to override.

| Thumbnails | Lightbox |
| --- | --- |
| `--gallery-thumb` (min column, `10rem`), `--gallery-gap`, `--gallery-aspect` (`4 / 3`), `--gallery-radius`, `--gallery-bg`, `--gallery-line`, `--gallery-line-hover`, `--gallery-focus`, `--gallery-hover-zoom` | `--lightbox-bg`, `--lightbox-fg`, `--lightbox-muted`, `--lightbox-line`, `--lightbox-accent`, `--lightbox-control-bg`, `--lightbox-focus`, `--lightbox-radius`, `--lightbox-shadow`, `--lightbox-font`, `--lightbox-label-font`, `--lightbox-label-tracking`, `--lightbox-label-case`, `--lightbox-side`, `--lightbox-ease`, `--lightbox-shift`, `--lightbox-zoom`, `--lightbox-stars` |

Thumbnails draw at `--gallery-aspect`, `object-fit: cover` from the top, so a tall page shows its hero. Crop the thumbnail files to the same ratio and nothing is wasted.

## Pitfalls

- `data-srcset` takes width candidates only (`960w`). Density candidates (`2x`) are skipped there; they belong on the thumbnail's own `srcset`.
- Leave out `data-width` and `data-height` and the lightbox can't size the image until it loads.
- A browser without a modal `<dialog>` keeps the plain links. That is the intended fallback, not a bug.
- Weight: the script is held under 4 KB gzipped and the stylesheet under 3 KB by `test/gallery-weight.test.mjs` in ss-ui.
