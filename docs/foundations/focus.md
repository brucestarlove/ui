# Focus and Accessibility

Starscape preserves semantic HTML first, then applies shared tokens to make focus and accessibility states consistent.

## Focus ring

The original controls (buttons, tabs, steppers, code blocks) end in the shared focus token:

```css
:focus-visible {
  outline: none;
  box-shadow: var(--accent-ring);
}
```

Use `box-shadow: var(--accent-ring)` instead of inventing local outlines when matching those controls. The 3.4 components (gallery, panel and pills, nav-dialog, theme switch, sign-in) draw a 2px `outline` instead, coloured by a property of their own (`--gallery-focus`, `--pill-focus`, `--theme-switch-focus`…) that the Starscape layer sets from the tokens (`--accent`, or the cyan on some surfaces by night); override that property to recolour a ring.

## Focus-visible

Components should target `:focus-visible`, not plain `:focus`.

- Mouse clicks should not add a persistent ring.
- Keyboard navigation should show a ring.
- Screen reader behavior should stay aligned with browser defaults.

## Skip link

```html
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="topbar">...</header>
  <main id="main" tabindex="-1">...</main>
</body>
```

The `tabindex="-1"` makes the main landmark programmatically focusable across browsers.

The link slides in when it takes focus and leaves at once when focus moves on: its `transition` is on `:focus` only (`utilities/skip-link.css`). Sliding out, it would cover the next Tab stop's focus ring (a header's brand link) for the length of the slide, which fails WCAG 2.4.11 (Focus Not Obscured). An app that copied an older skip link carries the same fault.

## Forced colors

The base layer includes forced-colors rules for Windows high contrast and similar environments. Components should use system color keywords where they matter and restore `outline` when shadow-based focus would be invisible. A component that removes its outline (`outline: none`) at a low specificity can lose to an app's own global `:focus-visible` rule that loads later: guard it at (0,2,0), as the star chart's star does (its dashed ring is its focus, so it takes no outline from the app).

## Directionality

New component CSS should prefer logical properties:

```css
.component {
  padding-inline: 1rem;
  border-inline-start: 1px solid var(--line);
  inset-inline-end: 0;
}
```

Consumers can set `dir="rtl"` on `<html>` or a subtree without loading a separate stylesheet.
