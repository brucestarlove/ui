# Starscape UI reference

The developer reference for Starscape UI, the design system behind Starscape's apps: `@starlove/ui` (framework-neutral CSS, tokens, templates and small browser helpers) and `@starlove/ui-react` (optional React wrappers and hooks over the same CSS classes and `data-*` attributes). These pages describe version 3.4.1, and sit with the code they describe. The same pages are shown beside the live demos at ui.starscape.app.

The pages explain contracts: what to import, the markup, the options, accessibility and theming. The code is the source of truth: `packages/css/package.json` lists what `@starlove/ui` exports, `packages/react/src/index.ts` what `@starlove/ui-react` exports, and `apps/web-demo` shows them running. [CHANGELOG.md](../CHANGELOG.md) says what changed in each version; [PHILOSOPHY.md](../PHILOSOPHY.md) says why the library is shaped as it is.

## Packages

| Page | What it covers |
| --- | --- |
| [`@starlove/ui`](packages/ui.md) | The CSS package: the root import and why not to use it, layer, component and template imports, the wordmark's font, helper modules. |
| [`@starlove/ui-react`](packages/ui-react.md) | The React layer: hooks, components by group, templates, the toaster subpath, the dependency rule. |

## Foundations

Cross-app rules, not implementation notes for one product.

| Page | What it covers |
| --- | --- |
| [Theme](foundations/theme.md) | Light, dark and system; the preference module (`prefs`), `theme-init`, the two theme controls, migrating an old storage key. |
| [Motion](foundations/motion.md) | `data-motion`, reduced motion, reveal on scroll, capture mode (`?shot`). |
| [Focus and Accessibility](foundations/focus.md) | Focus rings, the skip link, forced colors, logical properties. |
| [Tokens](foundations/tokens.md) | The semantic tokens and how to author against them. |
| [Page Templates](foundations/templates.md) | The shell, sidebar and sign-in layouts. |
| [Sign-in Page](foundations/sign-in.md) | The auth template: its contract, markup, slots and options. |
| [Horizontal Scroll](foundations/horizontal-scroll.md) | A design note for a drag-to-pan lane; not built yet. |

## Components

The [Component Index](components/index.md) maps every component group. These have pages of their own:

| Page | What it covers |
| --- | --- |
| [Gallery and Lightbox](components/gallery.md) | Thumbnails that are plain links, opened in a native dialog lightbox. |
| [Action Card, Panel and Pills](components/action-card.md) | A card whose main pill opens a panel across it, with pill links and copyable rows. |
| [Copy Buttons](components/copy.md) | Buttons that put text on the clipboard and say so to everyone. |
| [Phone Menu (nav-dialog)](components/nav-dialog.md) | A Menu button that opens a full-screen dialog, with a plain link without JavaScript. |
| [The Long-Exposure Sky](components/sky.md) | The page hero with its name cut out of the stars, and the full turn. |
| [The Star Chart](components/star-chart.md) | Every project a star around a centre star, drawn at build time. |
| [Controls at their default](components/controls.md) | The select with its styled open list, the shared list-item rows and the chosen row's ring, priority and type pills that read 4.5:1, the round icon button, and toasts with a close button. |
| [Help Link](components/help-link.md) | A circled "?" that explains one thing in a tooltip and opens its docs page in a new tab. |
| [Feedback Link](components/feedback-link.md) | A speech bubble that opens the feedback form at starscape.app in a new tab, carrying the app's id and version only. |
| [Brand Marks](components/brand-marks.md) | The mark of a known site for a link to it, in the text's colour: the data, `brandForUrl`, the CSS piece and `<BrandIcon>`. |

## Rules and adoption

| Page | What it covers |
| --- | --- |
| [Implementation Rules](agents/implementation-rules.md) | What belongs in the library, the loading rule, preferences, keeping local CSS scoped. For agents and humans changing a Starscape project. |
| [Adopting Starscape UI in an app](projects/index.md) | The checklist, what goes where, an app with a design of its own, moving a preference onto `prefs`. |
| [New App Checklist](projects/new-project-template.md) | Setup, imports, theme and motion, and what to record in the app's own repository. |

## Working notes

`lanes/` holds the notes of individual work lanes (the Slant wordmark's); they are history, not part of the reference.
