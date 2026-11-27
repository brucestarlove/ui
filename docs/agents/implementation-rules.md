# Implementation Rules

These rules are for AI agents and humans making code changes in Starscape projects, in ss-ui itself or in an app that uses it.

## Use package source first

Before adding local UI, inspect:

- `packages/css/package.json` for CSS export paths,
- `packages/css/src/components` for component classes,
- `packages/react/src/index.ts` for React exports,
- `apps/web-demo/src/App.tsx` for live usage examples (the demo is at ui.starscape.app),
- the pages in this folder for adoption rules.

## What belongs in Starscape UI

**Share what must stay the same, copy what's merely similar, keep local what's unique.**

Writing code is cheap: an agent can copy a component into an app, bend it, and re-sync it later, in minutes. What stays expensive is what the library holds: verified behaviour (browser tests, contrast, CSP, motion), lessons learned the hard way, sameness across apps, and the brand's taste. Every shared piece also couples its apps to a release, so sharing has to earn that.

The deciding question is **must these stay the same?** Alike is a reason to copy; the same is a reason to share.

| Kind | Where it lives | Examples |
| --- | --- | --- |
| **Shared** | Imported from `@starlove/ui` | Tokens and type, the theme preference and both theme controls, the skies and the star chart, buttons and form controls, the sign-in page (security wants one version). |
| **Copied** | Copied from where it lives, then owned by the app | Cards, page layouts, a product's detail card: what each app will bend. starscape.app copies starscape.biz's detail and catalogue cards this way. |
| **Local** | In its app | What is unique. Everything new starts here. |

- **A piece moves in** when a second app wants it as it is, or when it carries the brand's identity, accessibility or security. Until then it lives in its app.
- **When an app needs a shared piece to differ**, reach for a token or an existing option first. A difference only one app has lives in that app's own copy, so every library option serves two apps or more.
- **A deliberate decision to share overrides the rule.** What Bruce asks to share is shared: the gallery and the action card came in that way, before a second app wanted them.
- Make the call yourself and say it in one line with its reason ("local: only Orbit needs it"). Bruce overrides when he disagrees.
- Build tooling (guards, social cards, SEO, lab routes) and site data stay out of ss-ui.

The canonical text is "What belongs here" in ss-ui's `PHILOSOPHY.md`.

### Don't fork what is shared

Don't recreate a shared piece in an app: the buttons and form controls, the theme controls, the skies, the star chart, the sign-in page. If shared behaviour is missing and two apps need it, add it to `packages/css` or `packages/react`. A piece that is merely similar (a card, a layout) is the opposite case: copy it and own the copy.

## The loading rule

Bruce's sites load their text first, even on 3G. The library keeps that.

**Import component by component. Never import the root `@starlove/ui`.**

```ts
// Yes: only what the page uses.
import '@starlove/ui/tokens';
import '@starlove/ui/base';
import '@starlove/ui/components/button';
import '@starlove/ui/components/gallery';

// No: the whole library.
import '@starlove/ui';
```

The root import is the kitchen sink, about 42 KB of render-blocking CSS gzipped (`index.css` bundled and minified with esbuild, measured on 3.4.1), close to a second on slow 3G. It also puts every new component's class names into an app that never asked for them.

- **Modules do nothing at import.** `@starlove/ui/sky`, `/star-chart`, `/gallery`, `/copy`, `/nav-dialog`, `/reveal`, `/prefs` and the other helpers create no listener, observer, canvas or timer until you call them (`initSkies()`, `initStarCharts()`, `initPrefs()`…). They are safe to import on a server, as a deferred module, or by dynamic import.
- **Text first.** Markup renders at build time or on a server and is complete without JavaScript. Scripts only enhance it. The heavy parts wait: the sky waits for the fonts and for its section to come near the screen.
- **Keep build-time code out of the browser.** `@starlove/ui/star-chart-data`, `/star-chart-render` and `/gallery-plan` run at build time; the browser bundle imports only the enhancers.
- **Each module has a weight budget** held by a test in ss-ui (the gallery's script at most 4 KB gzipped, the sky's 7.75 KB, the star chart's 2.9 KB). Report a module's weight beside the app code it replaces.
- An app with its own design (starscape.biz) adopts modules one at a time. It never takes the root, `tokens` or `base` unless the two designs become one: element-first globals would restyle every element on the site.

## Preserve user preference attributes

Theme and motion must flow through:

- `data-theme`, `data-motion` and `data-shot` on `<html>`,
- `@starlove/ui/prefs` (`initPrefs`, `setTheme`, `setMotion`, `reducedMotion`, `capture`, `onPrefs`),
- `theme-init`, loaded blocking in `<head>` as a file,
- `useTheme()` and `useMotion()` in React.

Use the sun/moon button in the playful apps (Orbit, Nebula) and the Night/Day switch on professional surfaces (starscape.biz, sign-in and identity pages). Both store `light`/`dark`. See [Theme](../foundations/theme.md) and [Motion](../foundations/motion.md).

Do not create app-specific theme or reduced-motion systems unless the project has an explicit migration reason. To migrate an old one, use `initPrefs({ legacy })` and remove the old system; never run both.

## Keep local CSS scoped

Local app CSS should cover layout, density, routing shells, data-specific grids, and project-only flows.

Shared component shape, state, color, focus, and motion rules belong in the package.

## Update docs with package changes

When adding a reusable component or behavior, update the web demo and the relevant page in `docs/` in the same change (the [documentation rule](../components/index.md#documentation-rule) lists the places). Check every name a page uses against the package source before committing, and every relative link and anchor between the pages.
