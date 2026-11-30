# Component Index

The component system has three references that go together:

- `apps/web-demo` shows rendered states of the component surface, live (the same demo is at ui.starscape.app).
- `packages/css/package.json` and `packages/react/src/index.ts` define the importable package surface.
- These pages explain the contract of the larger pieces: what to import, the markup, the options, accessibility and theming.

## Current component groups

| Group | Examples |
| --- | --- |
| Actions | Button (incl. `translucent` + ARC variants and the round `icon` button), pagination controls, alert close. |
| Forms | Input, select (styled at the element, with a styled open list: see [Controls at their default](controls.md#the-select)), checkbox, radio, switch, slider, number field, tag input, rating, search results. |
| Navigation | Topbar (+ topbar-btn / topbar-search / topbar-chip), tabs, segmented control, breadcrumb, phone menu (`nav-dialog`). |
| Preferences | Two theme controls on one preference (`@starlove/ui/prefs`, applied before first paint by `theme-init`): the sun/moon button (`theme-toggle`) for the playful apps, and the Night/Day switch (`theme-switch`) for the professional surfaces. |
| Surfaces | Card, lane, section, drawer, modal, dialog, popover, flyout, menu-flyout, create-flyout, action card with its panel and pills (`action-card`, `panel`). |
| Feedback | Alert, empty state, progress, skeleton, loader, toast, Sonner styling. |
| Links | The help link (`components/help-link`, a circled "?" that explains one thing and opens its docs page) and the feedback link (`components/feedback-link`, a speech bubble that opens the feedback form), both in a new tab. A link's brand mark is [Brand Marks](brand-marks.md): `components/brand-icon` (CSS, outside the root import) and `<BrandIcon>`. |
| Data | Table, description list, list, code block (copies without React), copy buttons (`copy`), terminal, prose, kbd. |
| Indicators | Badge, state-pill, priority-pill (priority and type pills read 4.5:1 in both themes: [Categorical pills](controls.md#categorical-pills)), dot, avatar, separator. |
| Disclosure | Accordion, card-accordion, epic accordion, stepper. |
| Product patterns | Media card, context menu (its rows are the shared list items: [List items](controls.md#list-items)), gallery + lightbox (`components/gallery`, `@starlove/ui/gallery`), the long-exposure sky (`components/sky`, `@starlove/ui/sky`: the hero with the name cut out, and the full turn), the star chart (`components/star-chart`, drawn at build time by `@starlove/ui/star-chart-render`), lightbox overlay, appearance theme selector. |
| Page templates | Shell and sidebar layouts, and the sign-in page on the sky (`templates/auth`) (`@starlove/ui/templates/*`). |
| Behaviour | Reveal on scroll (`reveal`), scroll-aware marks (`scroll-aware`), tooltip placement clear of sticky headers with Escape to dismiss (`tooltip-placement`), capture mode (`?shot`: one still frame for screenshots). |

Variants are carried on `data-variant` (and tones on `data-tone`) rather than modifier
classes — the v3.2 cleanup removed the older app-specific aliases from the CSS package, so
`.state-pill[data-variant="done"]` and `.card[data-variant="epic"]` are the canonical forms.

## Component pages

- [Gallery and Lightbox](gallery.md)
- [Action Card, Panel and Pills](action-card.md)
- [Copy Buttons](copy.md)
- [Phone Menu (nav-dialog)](nav-dialog.md)
- [The Long-Exposure Sky](sky.md)
- [The Star Chart](star-chart.md)
- [Controls at their default](controls.md): the select, list items and the ring, the pills, the icon button, toasts
- [Help Link](help-link.md)
- [Feedback Link](feedback-link.md)
- [Brand Marks](brand-marks.md): a known site's mark beside its link (`brands`, `brands-data`, `components/brand-icon`)
- [Sign-in Page](../foundations/sign-in.md) (`templates/auth`)
- The theme controls, reveal and capture mode: [Theme](../foundations/theme.md) and [Motion](../foundations/motion.md)

## Documentation rule

When adding a new component to Starscape UI, update these places together:

1. CSS file in `packages/css/src/components`, with its `exports` entry in `packages/css/package.json` (and an `@import` in `src/index.css` for the kitchen-sink import).
2. A plain-JS helper in `packages/css/src` with a `.d.ts`, when the component needs behaviour.
3. React wrapper or hook in `packages/react/src`, exported from `packages/react/src/index.ts`, when behavior is useful.
4. A lane in the web demo (`apps/web-demo/src/lanes/`, listed in `ComponentsGallery` in `apps/web-demo/src/App.tsx`).
5. The package READMEs, and the page for it in `docs/` or its entry in this index.

Before committing, check every name a page uses against the source (an `export` for each function, a rule in the CSS for each class and property), and check every relative link and `#anchor` between the pages.

## Consumer rule

Consuming apps should import existing component CSS before writing local component styles. Local CSS should describe layout, not reimplement Starscape components.
