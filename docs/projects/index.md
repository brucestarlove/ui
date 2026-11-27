# Adopting Starscape UI in an app

How a Starscape app takes `@starlove/ui` (and `@starlove/ui-react`): what to import, what to leave local, and what changes when the app already has a design of its own. For a brand-new app, start from the [new app checklist](new-project-template.md).

## Adoption checklist

1. Add `@starlove/ui` to the app (`pnpm add @starlove/ui`).
2. Import only what each page uses: the tokens and base, then the components. Don't import the root `@starlove/ui`; see [the loading rule](../agents/implementation-rules.md#the-loading-rule).
3. Add `@starlove/ui-react` only if the app needs React wrappers or hooks.
4. Use `data-theme` and `data-motion` on `<html>` for user preferences, through `@starlove/ui/prefs` and a blocking `theme-init` script ([Theme](../foundations/theme.md), [Motion](../foundations/motion.md)).
5. Use existing component classes before adding local variants.
6. Keep what is the app's own in the app: its layout, density, routes and product flows.

## What goes where

**Share what must stay the same, copy what's merely similar, keep local what's unique** ([the rule](../agents/implementation-rules.md#what-belongs-in-starscape-ui)).

- **Shared**, imported from the package: tokens and type, the theme preference and both theme controls, the skies and the star chart, buttons and form controls, the sign-in page.
- **Copied**, then owned by the app: cards, page layouts, a product's detail card. A copy's fixes don't travel, so when a bug is fixed in one copy, search the apps for the same rule.
- **Local**: what is unique. Everything new starts here. Promote a piece to the library when a second app wants it as it is, or when it carries identity, accessibility or security.

Shared component shape, state, colour, focus and motion rules belong in the package. Product-specific layout and workflow code belongs in the app.

## An app with a design of its own

An app that already has its own design (starscape.biz is one) takes modules one at a time, each replacing the app's own copy and never sitting beside it. It never takes the root, `tokens` or `base`: ss-ui styles bare elements, so those imports would restyle every element on the site. Each module's own custom properties (`--panel-*`, `--pill-*`, `--star-chart-*`) carry the app's look: map them onto the app's tokens, on the element the Starscape layer sets them on (`:where(.pill)`, not an ancestor).

Adopting a module should change nothing a visitor sees or uses. Hold each one to before-and-after renders of every page, in both themes and at phone and desktop widths, and to the app's own tests; report the module's weight beside the app's cap.

## Moving a preference onto `prefs`

An app with its own theme or motion storage moves it over once, rather than running both systems: `initPrefs({ legacy })` maps the old key and its words onto the shared `light`/`dark` and `system | reduce | full` ([Theme](../foundations/theme.md#storage-keys-and-legacy-migration)). `theme-init` reads only the shared keys, so on the first visit after the move, an app's own small pre-paint script (a file, under a strict CSP) can map its old key onto `<html data-theme>` to keep that one view right.

## Boundary

Shared reusable UI belongs in `@starlove/ui` or `@starlove/ui-react`. Product-specific layout and workflow code belongs in the consuming app.
