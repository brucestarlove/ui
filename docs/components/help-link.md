# Help Link

A small circled "?" beside a label. It says in a tooltip what the thing is and opens the right docs page in a new tab. It is quiet: the `--lede-color` ink, the accent on hover and focus, no glow and no underline. It is the [feedback link](feedback-link.md)'s sibling: the same 24 px target, the same size, the same tooltip and the same new-tab rule.

## When to use it

- Beside a setting or a heading whose meaning a sentence can give and a docs page can finish: "Remote agents", "Retention".
- Not for a how-to or a caveat written into the screen. Keep the app's copy short and let the docs page carry the rest.
- Not for a problem the person wants to report: use the [feedback link](feedback-link.md).
- Link only to an address the docs site lists for that app (ss-docs `src/data/help-links/<app>.json`; its anchors are heading slugs, and the docs build fails when one breaks). Add the entry with the link.

## What it says

| Where | Words |
| --- | --- |
| Tooltip (`data-tooltip`) | One short sentence saying what the page explains: "Connect an agent that runs on another computer" |
| Accessible name (`aria-label`) | The sentence, then where the link goes: "Connect an agent that runs on another computer (opens the docs in a new tab)" |

## Imports

```ts
import '@starlove/ui/components/help-link';
import '@starlove/ui/components/tooltip';          // the bubble is [data-tooltip]
```

The help link has no helper module: it is a link and a stylesheet.

## HTML

```html
<label>Remote agents<a class="help-link"
  href="https://docs.starscape.app/orbit/agents/#from-another-computer"
  target="_blank" rel="noopener noreferrer"
  data-tooltip="Connect an agent that runs on another computer"
  aria-label="Connect an agent that runs on another computer (opens the docs in a new tab)"></a></label>
```

Put it straight after the label's text, inside the label, with no space typed before it: the link brings its own gap (`--help-link-gap`).

`data-tooltip-placement="top|bottom|left|right"` picks the side the tooltip opens on (default `top`).

## Astro

```astro
---
import '@starlove/ui/components/help-link';
import '@starlove/ui/components/tooltip';
const tip = 'Connect an agent that runs on another computer';
---
<label>Remote agents<a class="help-link"
  href="https://docs.starscape.app/orbit/agents/#from-another-computer"
  target="_blank" rel="noopener noreferrer"
  data-tooltip={tip} aria-label={`${tip} (opens the docs in a new tab)`}></a></label>
```

## React

```tsx
import '@starlove/ui/components/help-link';
import '@starlove/ui/components/tooltip';
import { HelpLink } from '@starlove/ui-react';

<label>
  Remote agents<HelpLink
    href="https://docs.starscape.app/orbit/agents/#from-another-computer"
    tip="Connect an agent that runs on another computer"
  />
</label>
```

| Prop | What it does |
| --- | --- |
| `href` | The docs page to open, anchor included. |
| `tip` | One short sentence. It is the tooltip and the accessible name (`"<tip> (opens the docs in a new tab)"`). |
| `placement` | `top` (default), `bottom`, `left` or `right`: the side the tooltip opens on. Mount `useTooltipPlacement()` near the root to flip it near an edge. |

`forwardRef`, `className` and other anchor props pass through. `href` is an https:// address or a root-relative path (anything else renders nothing and warns); `target`, `rel`, the accessible name, the tooltip and the content are fixed.

JSX keeps a space typed before the component, so write it straight after the label's text on the same line, as above.

## Size and place

- The glyph is 1em, the text's size, and sits on the text's cap height. Its ring is 1 px.
- The target is 24 by 24 px (WCAG 2.5.8) and hands its overhang back with negative margins, so it never pushes a line apart.
- The tooltip wraps at 16rem and stays inside a phone's width. It centres on its link and does not shift to stay on screen, so near a phone's edge use `right` or `left` (`left` opens over the label the link follows).

## Accessibility

- A plain `<a>`: no JavaScript, Tab reaches it, Enter follows it. It opens in a new tab (`target="_blank"`, `rel="noopener noreferrer"`), so a local-first app keeps what is on screen.
- Hover and keyboard focus show the tooltip (`components/tooltip`); Escape dismisses it when `tooltip-placement` is mounted.
- On a touch screen (`hover: none`) hover shows nothing, so the first tap goes to the link (iOS Safari can spend a first tap on a hover-revealed element). Keyboard focus still shows the tooltip.
- Focus: the glyph takes the accent ink and a fill, with `--accent-ring` and a 2 px accent outline round it (the ring token alone is faint by night). Forced colours take the outline from the system.
- Contrast: the ink at rest is `--lede-color`, the accent on hover and focus, in both themes. Transitions stop under reduced motion (the OS or `data-motion="reduce"`) and in capture mode (`?shot`).
- It is an `<a>`, so the arc ring (`button::after`) never applies and `data-no-arc` is not needed.

## Theming

| Property | Default |
| --- | --- |
| `--help-link-ink` | `var(--lede-color)` |
| `--help-link-accent` | `var(--accent)` |
| `--help-link-target` | `1.5rem` |
| `--help-link-gap` | `0.25em` |

Set them on `.help-link`. They are defined at zero specificity; the link's own rules sit on `:root a.help-link`, because the base `a` rules (colour, hover underline, the dark and system-dark colours) would out-rank a bare class.

## Pitfalls

- Load `components/tooltip` with it, or the tooltip never shows.
- The tooltip is `::after` and the circled "?" is `::before`. Don't add either to a help link.
- Put the link inside the label, straight after its text, so the pair wraps together and the label's click target is unchanged.
- Don't use it as a button. If the action is not "read this page", it is a different control.
- Weight: the stylesheet is about 0.8 KB gzipped (minified), and there is no script. The React wrapper is a few lines.
