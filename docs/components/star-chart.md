# The Star Chart

The star chart draws every project as a star around a centre star, grouped into constellations, and brighter the further along it is. Brightness is the star's magnitude, on an astronomer's scale where lower is brighter. A function draws the SVG at build time, so the page is complete without JavaScript: every star is a link. A small browser script adds a keyboard walk, a tooltip and, in full mode, selection. The records stay in each site; ss-ui says what they look like and checks them. starscape.biz's chart, every part of it, brought into ss-ui in 3.4.

## When to use it

- A map of a studio's or a person's projects: starscape.biz and starscape.app, each with its own records.
- **Teaser** mode on a home page (names only, a star follows its link); **full** mode on a projects page (magnitude lines, constellation blurbs, a star selects in place and drives the site's own detail card).
- Both registers. It draws in the text's colour: ink on parchment by day, starlight by night.
- Not for data that isn't a set of projects at stages. The detail and catalogue cards stay the site's own.

## Imports

There are three modules. Two run at build time, one in the browser.

```ts
import '@starlove/ui/components/star-chart';                                  // the look
import { validateChartData, prepareChartData } from '@starlove/ui/star-chart-data'; // the contract (build time)
import { renderStarChart, renderMagnitudeLegend } from '@starlove/ui/star-chart-render'; // the markup (build time)
import { initStarCharts, setCurrent, SELECT_EVENT } from '@starlove/ui/star-chart';  // the browser
```

The browser module imports neither the renderer nor the data contract, so they stay out of the browser bundle.

## The data contract

The records are `{ stars, families, figures }`, as a site writes them (starscape.biz keeps them in YAML).

**A star** (a project):

| Key | Required | What it is |
| --- | --- | --- |
| `slug` | yes | Lowercase words joined by hyphens. Its stable id, never reused, and its URL fragment. |
| `family` | yes, except the centre | Its constellation: a family's `id`. |
| `magnitude` | yes | `1` Shipped, `2` Live, early, `3` In development, `4` Prototype, `5` Idea (drawn hollow). The words are `MAGNITUDES`. |
| `position` | yes, except the centre | `[x, y]` on the 1000 × 640 chart (`CHART`); the pole is at `[500, 320]`. It must sit in its constellation's quadrant. |
| `name` | yes | Its name. |
| `short` | yes | Its label on the chart. |
| `one_liner`, `body` | yes | Its words, for the site's cards. |
| `facts` | no | A list of strings. |
| `links` | no | `{ label, href }[]`, each `href` a full https address. |
| `image` | no | `{ night, day?, alt, alt_day? }`. |
| `public` | no | `false` keeps it off the chart. Default `true`. |
| `confirm` | no | A site's flag for words awaiting confirmation. Default `false`. |
| `centre` | no | `true` for the one star at the pole. |

**The centre** is one star with `centre: true` and no `family` or `position`, drawn at the pole as your mark. It is each site's other site: on starscape.biz it is starscape.app; on starscape.app it is Starscape the studio, linking to starscape.biz.

**A family** (a constellation) is `{ id, name, blurb, label: [x, y] }`. Its name sits at `label`, which also names the quadrant its stars keep to.

**A figure** is `[slug, slug]`: a line between two stars of one constellation.

### Checking the records

```ts
import { validateChartData, prepareChartData } from '@starlove/ui/star-chart-data';

const problems = validateChartData(records);       // string[]; empty when all is well; never throws
const data = prepareChartData(records);            // throws listing every problem; else ready to draw
```

- `validateChartData(records, options?)` returns every problem in words a person can act on: unknown keys (a `pubilc: false` typo), slugs, duplicates, magnitudes, a star outside its quadrant or crowding another or the pole, figures across constellations, https links, image alt text.
- `prepareChartData(records, options?)` checks the same and throws with the whole list. Otherwise it returns `{ stars, families, figures, centre }`: the public stars in catalogue order, the constellations that have stars, the lines between public stars, and the centre.
- `walkOrder(data)` is the order stars are drawn and walked: the centre, then constellation by constellation, brightest first. `catalogueOrder(stars, families)` is the same without the centre. Use them for your own card lists, so they match the chart.

What only a site can check comes in as options:

| Option | What it does |
| --- | --- |
| `reserved` | Ids your page already uses; a slug may not take one. The default charts' ids are always reserved. |
| `keys` | Keys of your own a record may carry, e.g. `{ star: ['case_study'] }`. Anything else unknown is an error. |
| `imageExists(file)` | Whether an image file exists. Without it, image files aren't checked. |
| `copy(text)` | Your copy rules: returns the problems in a record's words. |

## Rendering at build time

`renderStarChart(data, options)` returns the chart as a string of HTML, the same in Node and in the browser: a frame (`<div class="star-chart" data-star-chart="teaser|full">`) holding the SVG and the tooltip. Every star is a link, the figures are drawn, and the selected star is marked `aria-current="true"`, so it reads and works with no script at all.

`renderMagnitudeLegend(options?)` draws the magnitude scale to set beside a chart.

### HTML

Render the string in a build script (Node), write it into the page, then load the browser module from your bundle:

```js
// build.mjs
import { prepareChartData } from '@starlove/ui/star-chart-data';
import { renderStarChart, renderMagnitudeLegend } from '@starlove/ui/star-chart-render';

const data = prepareChartData(records);
const html = renderStarChart(data, { mode: 'teaser', href: '/projects/#{slug}', mark: { src: '/star-88.webp' } })
  + renderMagnitudeLegend();
// write html into the page
```

```js
// In a module your build bundles, for the browser.
import '@starlove/ui/components/star-chart';
import { initStarCharts } from '@starlove/ui/star-chart';
initStarCharts();
```

### Astro

```astro
---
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

`set:html` is safe here because the renderer escapes every value (see [Safety](#safety-rules-for-records)).

### `renderStarChart` options

| Option | Default | What it does |
| --- | --- | --- |
| `mode` | `'teaser'` | `teaser`: names only, a star follows its link. `full`: magnitude lines and constellation blurbs, a star selects in place. |
| `selected` | none | The selected star's slug, marked `aria-current="true"`. |
| `href` | `#slug` | Each star's link: a function of the star (the centre included), or a string where `{slug}` stands for the slug (`"/projects/#{slug}"`). |
| `mark` | a four-pointed star | `{ src, size? }`: your mark image's URL and its size in chart units (default `44`). |
| `id` | `star-chart-teaser` / `star-chart-full` | The id prefix for the chart's gradient and knockout mask. Give each chart on a page its own. |
| `words` | `WORDS` | Your translations: `label`, `pole`, `stages`, `magnitude(m, stage)`. |
| `frame` | `true` | `false` returns only the SVG and the tooltip, for a frame of your own. |
| `className` | | Classes to add to the frame. |

`renderMagnitudeLegend` takes `words` (`legend`, `legendTitle`, `stages`) and `className`.

The default `words.label` is "Starscape projects drawn as a star chart. Brighter stars are further along." Set your own if your chart isn't Starscape's.

## The browser enhancement

`initStarCharts(root?, { header, insetTop })` enhances every `[data-star-chart]` under `root` (the document by default). It is idempotent; call it again for markup added later. It returns a teardown that puts the markup back as it was. Nothing happens at import: no listener, observer or timer until it runs.

- **The walk.** Tab enters the chart once, at the selected star or the first. The arrow keys, Home and End walk the stars in `walkOrder`, wrapping. Enter follows a star's link (teaser) or selects it (full).
- **The tooltip.** On hover and on keyboard focus, beside its star, clear of a fixed or sticky header. It never takes the pointer, so it never stands between the pointer and a star; the pointer can rest on it and it stays. Escape dismisses it (WCAG 1.4.13). It says a star's stage in plain words. Touch never hovers: a tap selects or follows.
- **Selection** (full mode). A star selects in place instead of following its link. The frame fires `star-chart:select` (`SELECT_EVENT`), then marks the star. Modified clicks (a new tab) are left to the browser.
- **The figures** draw themselves in only for a chart that starts below the screen, and never under reduced motion or in capture mode.

| Option | Default | What it does |
| --- | --- | --- |
| `header` | `"header, .topbar"` (`HEADER_SELECTOR`) | Fixed or sticky headers the tooltip keeps clear of. `null` or `""` looks for none. |
| `insetTop` | | How far down the window a header covers it, in px or a function. Replaces the `header` lookup. |

### `star-chart:select` and `setCurrent`

```js
import { SELECT_EVENT, setCurrent } from '@starlove/ui/star-chart';

const chart = document.querySelector('[data-star-chart="full"]');
chart.addEventListener(SELECT_EVENT, (e) => {
  const { slug, pointer } = e.detail;
  if (!showCard(slug)) e.preventDefault();   // cancelling refuses the choice
  if (pointer) document.getElementById('card').scrollIntoView();
});

// The page chooses: a #slug on load, a card's own next/previous links.
setCurrent(chart, location.hash.slice(1) || null);
```

- The event bubbles. `detail` is `{ slug, pointer }`: `pointer` is `true` for a click or tap, `false` for Enter, so a site can scroll its card into view after a tap and leave the page still after Enter.
- Cancelling it (`preventDefault()`) keeps the selection as it was.
- `setCurrent(chart, slug)` marks a star and makes it the one Tab enters at. `null` clears the selection. It returns `false`, changing nothing, when the chart has no such star.

## React

```tsx
import '@starlove/ui/components/star-chart';
import { prepareChartData } from '@starlove/ui/star-chart-data';
import { StarChart, StarChartLegend } from '@starlove/ui-react';

const data = prepareChartData({ stars, families, figures });

<StarChart data={data} mode="teaser" href="/projects/#{slug}" mark={{ src: '/starscape-star-88.webp' }} />

<StarChart
  data={data}
  mode="full"
  selected={slug}
  onSelect={({ slug }) => setSlug(slug)}   // event.preventDefault() refuses the choice
/>
<StarChartLegend />
```

- `<StarChart>` renders the very string `renderStarChart` draws, so server-rendered it reads and links before hydration. An effect adds the walk, the tooltip and selection, and tears them down on unmount (StrictMode leaves one of each).
- `selected`: the first value is in the markup; later ones go through `setCurrent`, so the chart isn't redrawn for each.
- `onSelect(detail, event)`: a star was chosen in a full chart.
- `chartId` sets the id prefix (unique per chart by default, from `useId`). `href`, `mark` and `words` are `renderStarChart`'s. `header` and `insetTop` keep the tooltip clear of a sticky header.
- `useStarCharts(ref, options?)` enhances charts in markup your server or build already rendered.
- `<StarChartLegend words={…} />` is the magnitude scale.

## The legend

```html
<!-- renderMagnitudeLegend() writes this; <StarChartLegend> renders the same -->
<div class="star-chart-legend" role="group" aria-label="Magnitude scale">
  <span>Magnitude</span>
  <span class="star-chart-legend-item"><span class="star-chart-legend-dot" data-magnitude="1"></span>1 Shipped</span>
  …
</div>
```

Set it beside the chart. Translate it with `words: { legend, legendTitle, stages }`.

## Safety rules for records

Records are data, and a site may one day take them from somewhere less trusted than its own YAML. The chart is built so that bad records can't become script.

- **Every text and attribute value is escaped** by the renderer, the same in Node and in the browser.
- **Unsafe URLs never render.** A star's link must be relative, http, https or mailto; anything else (`javascript:`, `data:`) falls back to `#slug`. The mark image follows the same rule, with `data:image/…` also allowed; otherwise the drawn star is used. `isSafeUrl(url, { image? })` from `@starlove/ui/star-chart-render` is the same check.
- **No `style` attribute or `<style>`**, so the chart passes a CSP of `style-src 'self'`.
- **Validation is stricter than rendering**: `validateChartData` wants full https links and alt text on images. Keep validating at build time, but don't rely on it as the only defence; the renderer holds on its own.
- **`public: false` keeps a star off the chart**, and `prepareChartData` drops figures to stars that aren't public. Use it for anything not yet announced.
- Never build the chart's markup yourself from the records. Use `renderStarChart` (or `<StarChart>`) so the escaping applies.

## Accessibility

- The chart has an accessible name (`words.label`). Every star is a link named by its name, its stage and its one-liner ("Orbit. Mag 2 · Live, early. …" on the full chart).
- One Tab stop for the whole chart; the arrow keys walk it.
- The tooltip meets WCAG 1.4.13: it can be hovered, it stays, and Escape dismisses it.
- A star takes no outline from an app's own `:focus-visible` rule: its dashed ring is its focus. (An app whose global focus rule drew a box round the star and its name needed this guard, which the stylesheet carries from 3.4.1.)
- Reduced motion (the OS unless `data-motion="full"`, or `data-motion="reduce"`) and capture mode (`<html data-shot>`) move nothing, from `components/star-chart.css` alone.
- Under 700px wide the frame (a container) shows an overview: names for the shipped stars, the rest a tap away.

## Theming

Every colour, font and length is a `--star-chart-*` property with a fallback (the chart draws in the text's colour alone). The Starscape layer maps them onto the tokens at zero specificity, so set any of them on `.star-chart` or `.star-chart-legend` to override.

| Grid and stars | Words, figures, tooltip |
| --- | --- |
| `--star-chart-line`, `--star-chart-line-strong`, `--star-chart-star`, `--star-chart-idea`, `--star-chart-glow-core`, `--star-chart-glow-halo`, `--star-chart-glow-opacity`, `--star-chart-sel`, `--star-chart-focus`, `--star-chart-legend-glow` | `--star-chart-name`, `--star-chart-name-lit`, `--star-chart-faint`, `--star-chart-font`, `--star-chart-mono`, `--star-chart-figure`, `--star-chart-figure-opacity`, `--star-chart-tip-bg`, `--star-chart-tip-fg`, `--star-chart-tip-muted`, `--star-chart-tip-line`, `--star-chart-tip-radius`, `--star-chart-tip-shadow`, `--star-chart-ease` |

## Pitfalls

- Two charts on one page need different `id` prefixes, or their gradients and masks collide. `<StarChart>` handles this; `renderStarChart` needs `id`.
- `prepareChartData` throws. Call it at build time so a bad record fails the build, not the page.
- Keep the renderer and the data contract out of the browser bundle: import only `@starlove/ui/star-chart` there. The browser script is held at 2.9 KB gzipped by `test/star-chart-weight.test.mjs` in ss-ui.
- In full mode, the chart only says which star was chosen. Showing the card, updating the URL and the status line are the site's job, from the event.
- In React 19, a wrapper of your own that renders this markup must memoise its `{ __html }` object, or every parent render replaces the enhanced SVG. `<StarChart>` already does.
