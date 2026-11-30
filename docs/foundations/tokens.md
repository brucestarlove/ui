# Tokens

Starscape tokens live in `packages/css/src/tokens` (colour, surface, shadow and interaction values) and `packages/css/src/base/typography.css` (the font stacks).

Concrete RGB channel tokens stay stable across themes. Semantic tokens point at the right color, surface, shadow, and interaction values for the active theme.

## Entry points

```ts
import '@starlove/ui/tokens';
import '@starlove/ui/tokens/light';
import '@starlove/ui/tokens/dark';
import '@starlove/ui/tokens/system';
```

Most apps should use `@starlove/ui/tokens`. It imports the light values, then the `system` glue that follows `prefers-color-scheme`, then the dark values, in that order, and the shape tokens (radius and padding); the three parts are also exported on their own, for an app that needs one. Avoid the full `@starlove/ui` import: see [the loading rule](../agents/implementation-rules.md#the-loading-rule).

## Common semantic tokens

| Token | Purpose |
| --- | --- |
| `--paper` | Page background. |
| `--paper-deep` | Deeper page or inset background. |
| `--ink` | Primary text. |
| `--muted` | Secondary text, for large or non-essential text only: on `--paper` by day it is 3.0:1, under AA for body text. |
| `--lede-color` | Secondary text that must be readable: ink at 78%, defined in both themes. |
| `--line` | Borders and hairlines. |
| `--surface` | Panels and low-elevation surfaces. |
| `--surface-raised` | Popovers, menus, and raised panels. |
| `--drawer-bg`, `--drawer-head-bg` | The drawer and its header and footer: opaque, so nothing of the page shows through. |
| `--dialog-bg` | The dialog and the modal: opaque, paper by day and navy (`rgb(16, 24, 48)`) by night, the same whether dark is chosen or comes from the system. |
| `--accent` | Primary accent. |
| `--accent-ring` | Shared focus ring. |
| `--shadow` | Default elevation shadow. |
| `--font-stack` | The interface's font stack. |
| `--font-mono` | The monospace stack, for code and the mono labels of the 3.4 components. |
| `--font-sky-wordmark` | The Starscape wordmark's face, Hubot Sans Expanded over `--font-stack`, for the sky's hero. Not for headers, menus or footers. |

## Authoring rule

Prefer semantic tokens in components and app surfaces. Use concrete RGB tokens only when the design needs an opacity-adjustable tint:

```css
.notice {
  background: rgba(var(--accent-rgb), 0.12);
  color: var(--ink);
  border-color: var(--line);
}
```

Do not hard-code theme colors in consuming apps unless the value is genuinely app-specific.
