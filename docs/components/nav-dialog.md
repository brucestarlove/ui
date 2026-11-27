# Phone Menu (nav-dialog)

The phone menu is a Menu button that opens a full-screen native `<dialog>`: your brand and Close along the top, big links, and a foot. When JavaScript doesn't run, the button is replaced by a plain link to your site map or footer nav. It closes on any link, on Escape, and when the window grows into your wide layout, and it returns focus to its button. Rebuilt from starscape.biz's menu in 3.4 and kept generic: your app brings the brand and the links.

## When to use it

- A site whose inline nav doesn't fit on a phone: starscape.biz, starscape.app, identity pages, docs.
- Both registers. The look follows the tokens.
- Not for an app's command menu or a settings flyout (use `flyout` or `menu-flyout`), and not as the desktop nav: show the trigger only where the inline nav doesn't fit.

## Imports

```ts
import '@starlove/ui/components/nav-dialog';
import { initNavDialogs } from '@starlove/ui/nav-dialog';
```

## HTML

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

```js
// In a module your build bundles.
import '@starlove/ui/components/nav-dialog';
import { initNavDialogs } from '@starlove/ui/nav-dialog';
const undo = initNavDialogs();   // every dialog[data-nav-dialog] on the page
```

- **The pair in the header.** The button (`data-nav-dialog-open="<the dialog's id>"`) needs JavaScript. The `.nav-dialog-fallback` link goes to the page's site map or footer nav. `<html data-js>` shows one or the other, so nothing shifts.
- **Show the pair only where your inline nav doesn't fit**, in your own CSS:

  ```css
  @media (min-width: 901px) {
    .nav-dialog-open, .nav-dialog-fallback { display: none; }
  }
  ```

- **`data-close-media`** is your wide layout as a media query. The dialog closes when it starts to match, since the button goes with the phone layout.
- Mark the current page's link with `aria-current="page"`.

## Astro

```astro
---
import '@starlove/ui/components/nav-dialog';
---
<header class="site-header">…the button and the fallback link…</header>
<dialog class="nav-dialog" id="menu" aria-label="Menu" data-nav-dialog data-close-media="(min-width: 901px)">…</dialog>
<script>
  import { initNavDialogs } from '@starlove/ui/nav-dialog';
  initNavDialogs();
</script>
```

## React

```tsx
import '@starlove/ui/components/nav-dialog';
import { NavDialog, NavDialogTrigger, ThemeSwitch } from '@starlove/ui-react';

<header className="site-header">
  <a className="brand" href="/">…</a>
  <NavDialogTrigger controls="menu" fallbackHref="#sitemap">Menu</NavDialogTrigger>
</header>

<NavDialog
  id="menu"
  brand={<a className="brand" href="/" aria-label="Starscape, home">…</a>}
  foot={<ThemeSwitch />}
  closeMedia="(min-width: 901px)"
>
  <a href="/projects/" aria-current="page">Projects</a>
  <a href="#contact">Contact</a>
</NavDialog>
```

`<NavDialogTrigger>` renders the button and the fallback link together. For your own `<dialog data-nav-dialog>` markup, use `useNavDialog(ref, options?)`; it mounts on the element and tears down on unmount, so StrictMode's double mount leaves one binding.

## Options

`initNavDialogs(root?, options?)` enhances every `dialog[data-nav-dialog]` under `root` (the document by default) that isn't enhanced yet. Call it again for markup added later. It sets `<html data-js>` and returns a teardown. SSR-safe.

| Option | Default | What it does |
| --- | --- | --- |
| `closeMedia` | none | A media query for the wide layout, e.g. `"(min-width: 901px)"`. A dialog's own `data-close-media` wins. |

| Markup | What it does |
| --- | --- |
| `data-nav-dialog` | Marks the dialog. |
| `data-nav-dialog-open="id"` | On a button: opens that dialog. |
| `data-nav-dialog-close` | On a button inside: closes it. |
| `data-close-media` | On the dialog: closes it when the query starts to match. |

React props:

| Component | Prop | Default | What it does |
| --- | --- | --- | --- |
| `NavDialog` | `id` | required | The id the trigger's `controls` names. |
| `NavDialog` | `label` | `"Menu"` | The dialog's accessible name, and its nav's. |
| `NavDialog` | `brand` | | The start of the top row. |
| `NavDialog` | `closeLabel` | `"Close"` | The Close button's text. |
| `NavDialog` | `foot` | | Under the links: a theme switch, a call to action. |
| `NavDialog` | `closeMedia` | | As above. Read once, on mount. |
| `NavDialogTrigger` | `controls` | required | The `<NavDialog>`'s id. |
| `NavDialogTrigger` | `fallbackHref` | required | Where the trigger goes without JavaScript, e.g. `"#sitemap"`. |
| `NavDialogTrigger` | `children` | `"Menu"` | The words of both the button and the link. |

## Accessibility

- `showModal()` does the heavy work: the top layer, the page behind inert and held still (its scrollbar goes too), Escape closes.
- Focus starts on Close. An `[autofocus]` inside wins.
- It closes on Close, Escape, any link inside it, and past `data-close-media`. A same-page anchor still scrolls, and focus follows it as the browser sends it. A modified click (a new tab) leaves the menu open.
- Focus returns to the button that opened it, in Safari too, where a click doesn't focus the button. An app that closes the dialog itself and moves focus keeps its choice.
- Every button that opens it gets `aria-expanded` (`"true"` while open), `aria-controls` and `aria-haspopup="dialog"`, added where missing and removed by the teardown.
- Reduced motion and capture mode: no fade. CSP-safe: no inline script or style.

## Theming

Every colour, font and length is a custom property with a fallback. The Starscape layer maps them onto the tokens at zero specificity, so set any of them on `.nav-dialog` or the trigger to override.

| Surface | Links | Pills (Menu, Close) | Motion |
| --- | --- | --- | --- |
| `--nav-dialog-bg`, `--nav-dialog-fg`, `--nav-dialog-line`, `--nav-dialog-accent`, `--nav-dialog-focus`, `--nav-dialog-font`, `--nav-dialog-gutter`, `--nav-dialog-top-height` | `--nav-dialog-link-font`, `--nav-dialog-link-size`, `--nav-dialog-link-weight`, `--nav-dialog-link-tracking` | `--nav-dialog-label-font`, `--nav-dialog-label-size`, `--nav-dialog-label-tracking`, `--nav-dialog-label-case` | `--nav-dialog-duration`, `--nav-dialog-ease` |

The pills keep the element-first button's sweep ring and drop its gradient, bevel, lift and press-invert.

## Pitfalls

- Always give the fallback link a real target: a site map or a footer nav with an `id`. Without JavaScript it is the only way to the other pages.
- Load `theme-init` in `<head>` (see [Theme](../foundations/theme.md)). Without it, the fallback link shows until the module runs, then swaps for the button.
- In a browser without a modal `<dialog>`, `initNavDialogs` does nothing. On its own it then leaves `data-js` unset, so the fallback link stays; but `theme-init` sets `data-js` for every browser, so there the button shows and opens nothing. Every current browser has a modal `<dialog>`, so this only touches very old ones.
- Use the same breakpoint in your CSS (hiding the pair) and in `data-close-media` (closing the dialog), so the dialog closes exactly when its button goes.
