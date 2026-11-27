# New App Checklist

Use this page as the starting checklist when a new Starscape app adopts the shared UI package. How adoption works in general is on [Adopting Starscape UI in an app](index.md).

## Package setup

```bash
pnpm add @starlove/ui
```

React apps:

```bash
pnpm add @starlove/ui-react
```

## Imports

Import what the page uses, never the root `@starlove/ui`:

```ts
import '@starlove/ui/tokens';
import '@starlove/ui/base';
import '@starlove/ui/components/button';
```

Add each component's own file as you use it (`components/card`, `components/input`, `components/topbar`…). The full list of subpaths is in [`@starlove/ui`](../packages/ui.md).

## Theme and motion

1. Serve `theme-init.js` as a file and load it as a blocking script in `<head>`, before the CSS.
2. Call `initPrefs()` once, from a module.
3. Pick one theme control: the sun/moon button for a playful app, the Night/Day switch for a professional surface.
4. Let `prefers-reduced-motion` and `data-motion` decide motion; never ship `data-motion="full"` in the markup.

The steps and the markup are in [Theme](../foundations/theme.md).

## Record in the app's own repository

Write down, in the app's README or its handoff notes:

- the app's purpose,
- which Starscape packages it consumes and their versions,
- where its CSS imports are,
- which components are canonical for the app,
- which local styles are allowed and why,
- known gaps,
- accessibility, theme or motion constraints unique to the app,
- what an agent should avoid changing.

## Before adding local UI

Search `packages/css/src/components` and `packages/react/src/components` first. If the app needs a reusable primitive, add it to the UI package instead of hiding it in the app, unless it is merely similar to what the library has: then copy it and own the copy ([what belongs](../agents/implementation-rules.md#what-belongs-in-starscape-ui)).
