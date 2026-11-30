# @starlove/ui

`@starlove/ui` is the primary package: framework-neutral CSS, plus a small set of browser helpers that do what CSS can't. This page describes version 3.4.1; `packages/css/package.json` is the source for what the package exports.

Use it in every Starscape app before reaching for local component CSS.

## Install

```bash
pnpm add @starlove/ui
```

## Full import

```ts
import '@starlove/ui';
```

This loads tokens, base styles, backgrounds, the wordmark's font face, components and utilities from `packages/css/src/index.css`.

Don't use it in an app. It is about 42 KB of render-blocking CSS, gzipped (`index.css` bundled and minified with esbuild, measured on 3.4.1), and it puts every component's class names into the app. Import component by component instead; see [the loading rule](../agents/implementation-rules.md#the-loading-rule).

## Layer imports

```ts
import '@starlove/ui/tokens';
import '@starlove/ui/base';
import '@starlove/ui/backgrounds';
import '@starlove/ui/utilities';
```

Use layer imports when an app needs a smaller or more explicit surface. Each layer also has its parts: `tokens/light`, `tokens/dark`, `tokens/system`; `base/reset`, `base/typography`, `base/scrollbar`, `base/selection`, `base/motion`, `base/forced-colors`; `backgrounds/starscape`, `backgrounds/parchment`; `utilities/visually-hidden`, `utilities/skip-link`, `utilities/text-gradient`, `utilities/reveal`.

## Component imports

```ts
import '@starlove/ui/components/button';
import '@starlove/ui/components/card';
import '@starlove/ui/components/lane';
import '@starlove/ui/components/topbar';
import '@starlove/ui/components/modal';
import '@starlove/ui/components/table';
```

The complete export list lives in `packages/css/package.json`: 72 component subpaths, plus tokens, base, backgrounds, fonts, utilities, templates, cursors and the helper modules below.

## Page templates

Full-page layouts are exported separately from components:

```ts
import '@starlove/ui/templates';          // shell, sidebar and auth
import '@starlove/ui/templates/shell';
import '@starlove/ui/templates/sidebar';
import '@starlove/ui/templates/auth';     // the sign-in page, with components/sky
```

See [Page Templates](../foundations/templates.md) for the markup. The kitchen-sink `@starlove/ui` import already includes all three templates.

## The wordmark's font

```ts
import '@starlove/ui/fonts/hubot-sans-expanded';                       // the @font-face
import face from '@starlove/ui/fonts/hubot-sans-expanded.woff2?url';   // its URL, to preload it
```

Hubot Sans Expanded ExtraBold is the face of the sky's hero wordmark (`--font-sky-wordmark`). It is GitHub's release file, unmodified, under the SIL Open Font License 1.1 (`src/fonts/LICENSE-hubot-sans.txt`), not the package's MIT licence. The kitchen-sink import declares it; à la carte, import the `@font-face` yourself and preload the file on pages that show the wordmark. A site with a face of its own sets `--sky-wordmark-font` instead: see [the sky's theming](../components/sky.md#theming).

## Helper exports

```ts
import { startStarscape } from '@starlove/ui/starscape';
import { setupTooltipPlacement } from '@starlove/ui/tooltip-placement';
import { initGalleries } from '@starlove/ui/gallery';      // thumbnails → <dialog> lightbox
import { fullWidths, thumbPlan } from '@starlove/ui/gallery-plan'; // build-time image sizes
import { initPrefs, setTheme } from '@starlove/ui/prefs';  // theme, motion, capture mode on <html>
import { initReveal } from '@starlove/ui/reveal';          // [data-reveal] eases in on arrival
import { initCopy } from '@starlove/ui/copy';              // [data-copy] buttons
import { initNavDialogs } from '@starlove/ui/nav-dialog';  // the phone menu on a native <dialog>
import { setupScrollAware } from '@starlove/ui/scroll-aware'; // body.is-scrolled, or an attribute
import { initSkies } from '@starlove/ui/sky';            // the long-exposure sky: the hero and the full turn
import { SPEEDS, parseSpeed } from '@starlove/ui/sky-speed';  // the sky's speed presets and previews
import { isSafeUrl } from '@starlove/ui/url';              // the one check for a URL a module didn't write
import { brandForUrl, brandSvg } from '@starlove/ui/brands'; // which brand a link belongs to, and its mark
import { github } from '@starlove/ui/brands-data';         // the marks' data, one named export for each brand
import { prepareChartData } from '@starlove/ui/star-chart-data';  // the star chart's records, checked at build time
import { renderStarChart } from '@starlove/ui/star-chart-render'; // its markup, at build time
import { initStarCharts } from '@starlove/ui/star-chart';          // its walk, tooltip and selection in the browser
```

Use helpers when CSS alone cannot supply the behavior. `@starlove/ui/sky-math` holds the sky's pure maths, for tests and tools.

`@starlove/ui/theme-init` is the one helper that isn't a module: a classic script to load blocking in `<head>`, as a file, so the saved theme applies before first paint under a strict CSP. [Theme](../foundations/theme.md) has the setup.

Every helper does nothing at import: no listener, observer, canvas or timer until you call it.

## Adoption rule

When a consuming app needs UI that already exists in `@starlove/ui`, use the package class or entry point. Add local CSS only for app-specific layout, page composition, or product behavior.
