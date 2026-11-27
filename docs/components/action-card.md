# Action Card, Panel and Pills

The action card is a card whose main pill opens a panel across it. It has a label with a `+` mark, a display heading, a paragraph, a primary pill that opens the panel (its chevron turns), and a ghost pill link beside it. The panel can hold pill links with details and a second disclosure of rows to copy. A native `<details>` does the opening, so it works without JavaScript. It is starscape.biz's support card, every part of it, made generic in 3.4.

The panel and pills (`components/panel`) also stand on their own.

## When to use it

- One clear next step with more behind it: "Get started" that opens install commands and import paths, "Contact" that opens addresses to copy.
- Mainly the professional register (starscape.biz, identity pages); it suits any app that wants a call to action with detail.
- Use the panel alone for a surface with a mono header that opens and closes, or for lists of links and copyable values.
- Not for navigation menus, and not for a form.

## Imports

```ts
import '@starlove/ui/components/panel';        // the panel and pills (the card needs it)
import '@starlove/ui/components/action-card';
import '@starlove/ui/components/copy';         // only for Copy pills
import { initCopy } from '@starlove/ui/copy';  // only for Copy pills
```

## HTML

```html
<div class="action-card">
  <div class="action-card-copy">
    <p class="action-card-label">Starscape UI</p>
    <h2 class="action-card-title">Use it in your app.</h2>
    <p class="action-card-text">Two packages: CSS for every app, React wrappers for some. <a href="/packages/ui/">What's in them</a>.</p>
  </div>
  <details class="action-card-more">
    <summary class="pill" data-variant="primary" data-size="lg" aria-controls="start">
      Get started
      <svg class="action-card-chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6.5 8 10.5l4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </summary>
  </details>
  <div class="action-card-panel panel" id="start">
    <ul class="panel-links" role="list">
      <li>
        <a class="pill" data-variant="filled" href="https://www.npmjs.com/package/@starlove/ui">@starlove/ui</a>
        <span class="panel-detail"><code>pnpm add @starlove/ui</code> <span class="panel-note">The CSS and the browser helpers.</span></span>
      </li>
    </ul>
    <details class="panel-section">
      <summary class="panel-head">Import paths</summary>
      <ul class="panel-rows" role="list">
        <li>
          <span class="panel-who"><span class="panel-name">The button</span><span class="panel-note">One component.</span></span>
          <code class="panel-value" id="path-button">import '@starlove/ui/components/button';</code>
          <button type="button" class="pill" data-copy-target="#path-button">Copy<span class="visually-hidden"> the import for the button</span></button>
        </li>
      </ul>
    </details>
  </div>
  <a class="action-card-link pill" data-size="lg" href="/getting-started/">Read the docs</a>
</div>
```

Keep that order. The `<details>` holds only its summary, so the panel takes a row of its own across the card, below the buttons: opening it moves nothing. The panel comes straight after its toggle in the page, so the next Tab goes into what just opened. The link follows the panel in the page but keeps its place beside the toggle.

### The panel parts

| Class | What it is |
| --- | --- |
| `.panel` | The surface: a padded grid. |
| `.panel-section` | A part under a rule, edge to edge. As a `<details>` with a `<summary class="panel-head">`, its `+` turns into `−` (drawn, not read out). |
| `.panel-head` | The mono, spaced, uppercase header. |
| `.panel-links` | Pill links, each with a `.panel-detail` (a `<code>` value and an optional `.panel-note`). The detail sits beside its pill, or under it when there's no room. |
| `.panel-rows` | Rows of `.panel-who` (`.panel-name`, optional `.panel-handle` and `.panel-note`), a `.panel-value` and a Copy pill. An 11rem name column. |
| `.pill` | A small rounded `<button>`, `<a>`, `<summary>`, or for `off` a `<span>`. |

Pill variants:

| Attribute | Look |
| --- | --- |
| none | Outline (the default). |
| `data-variant="filled"` | Filled. |
| `data-variant="primary"` | Filled, with the binary-star rim on hover and focus. |
| `data-variant="off"` | Dashed, not interactive. |
| `data-size="lg"` | The call-to-action size. |
| `aria-pressed="true"` | Fills a toggle pill. |

## Astro

```astro
---
import '@starlove/ui/components/panel';
import '@starlove/ui/components/action-card';
import '@starlove/ui/components/copy';
---
<div class="action-card">…the markup above…</div>
<script>
  import { initCopy } from '@starlove/ui/copy';
  initCopy();
</script>
```

Without Copy pills, the card needs no script at all.

## React

```tsx
import '@starlove/ui/components/panel';
import '@starlove/ui/components/action-card';
import '@starlove/ui/components/copy';
import {
  ActionCard, ActionCardCopy, ActionCardLabel, ActionCardTitle, ActionCardText,
  ActionCardToggle, ActionCardPanel, ActionCardLink,
  PanelLinks, PanelLink, PanelSection, PanelRows, PanelRow,
} from '@starlove/ui-react';

<ActionCard>
  <ActionCardCopy>
    <ActionCardLabel>Starscape UI</ActionCardLabel>
    <ActionCardTitle>Use it in your app.</ActionCardTitle>
    <ActionCardText>Two packages: CSS for every app, React wrappers for some.</ActionCardText>
  </ActionCardCopy>
  <ActionCardToggle>Get started</ActionCardToggle>
  <ActionCardPanel>
    <PanelLinks>
      <PanelLink href="https://www.npmjs.com/package/@starlove/ui" value="pnpm add @starlove/ui">@starlove/ui</PanelLink>
    </PanelLinks>
    <PanelSection label="Import paths">
      <PanelRows>
        <PanelRow name="The button" value="import '@starlove/ui/components/button';" copyName="the import for the button" />
      </PanelRows>
    </PanelSection>
  </ActionCardPanel>
  <ActionCardLink href="/getting-started/">Read the docs</ActionCardLink>
</ActionCard>
```

The card has no state of its own. The toggle's `aria-controls` and the panel's `id` come from the card. `<PanelRows>` runs its rows' Copy pills through `useCopy`, so no `initCopy` call is needed in React.

## Options

There is no JavaScript option for the card. The React props:

| Component | Prop | Default | What it does |
| --- | --- | --- | --- |
| `ActionCard` | `panelId` | generated (`useId`) | The panel's id, which the toggle's `aria-controls` names. |
| `ActionCardTitle` | `as` | `'h2'` | The heading level, `h1` to `h6`. |
| `ActionCardToggle` | `defaultOpen` | | Open at first. Its children are the pill's words. |
| `PanelSection` | `label` | required | The words in its mono header. |
| `PanelSection` | `defaultOpen` | | Open at first. |
| `PanelHead` | `as` | `'summary'` | Or a heading, for a header that doesn't open. |
| `PanelLink` | `href` | | Where the pill goes. Without it the pill is `off`. |
| `PanelLink` | `value`, `note` | | A mono value and a quiet note beside the pill. |
| `PanelLink` | `variant` | `filled` (`off` without `href`) | The pill's look. |
| `PanelLink` | `external` | when `href` starts with `http` | Shows the out arrow. |
| `PanelRows` | `copyLabels` | | Translated words for the Copy pills (see [Copy Buttons](copy.md)). Read once. |
| `PanelRow` | `name`, `value` | required | The row's name and its mono value. |
| `PanelRow` | `handle`, `note` | | Under the name. |
| `PanelRow` | `copyName` | the name, when it's text | What screen readers hear after "Copy". |
| `PanelRow` | `copyLabel` | `"Copy"` | The Copy pill's word. |
| `PanelRow` | `noCopy` | | Leave out the Copy pill. |
| `Pill` | `variant` | outline | `filled`, `primary` or `off`. |
| `Pill` | `size` | | `lg`. |
| `Pill` | `as` | `<a>` with `href`, `<span>` for `off`, else `<button type="button">` | The element. |

## Accessibility

- The toggle is a real `<summary>`: keyboard and screen readers get a disclosure for free. The chevron is `aria-hidden`.
- Reading order follows the page: the panel straight after its toggle. Don't move the link before the panel to "fix" the look; the CSS already places it beside the toggle.
- A `.panel-value` selects whole on a click, so it copies by hand without JavaScript. Copy pills stay hidden until JavaScript runs.
- Give each Copy pill a visually hidden phrase naming what it copies. It's spoken after "Copied".
- Reduced motion and capture mode (`data-shot`) stop the pill rim and every transition.

## Theming

The Starscape mapping is zero-specificity, so set any of these on the element to override.

| Part | Properties |
| --- | --- |
| Card | `--action-card-bg`, `--action-card-glow`, `--action-card-line`, `--action-card-radius`, `--action-card-fg`, `--action-card-muted`, `--action-card-accent`, `--action-card-focus`, `--action-card-mono`, `--action-card-display`, `--action-card-display-weight` |
| Panel | `--panel-bg`, `--panel-fg`, `--panel-muted`, `--panel-faint`, `--panel-line`, `--panel-rule`, `--panel-accent`, `--panel-focus`, `--panel-radius`, `--panel-pad`, `--panel-gap`, `--panel-mono` |
| Pills | `--pill-fg`, `--pill-line`, `--pill-line-hover`, `--pill-filled-bg`, `--pill-filled-fg`, `--pill-primary-bg`, `--pill-primary-fg`, `--pill-off-fg`, `--pill-focus`, `--pill-ring-a`, `--pill-ring-b`, `--pill-ease` |

The glow in the corner is amber by day and ember by night (it uses `--ember-rgb` when the tokens have one). The heading takes `--font-stack` until the design blend brings starscape.biz's display face.

## Pitfalls

- The card is a container: side by side when it is wide, stacked when narrow, whatever the window. In a flex row, give it a width or it may stay narrow.
- Without `:has()` support, the panel simply stays open. That is the fallback.
- `.panel` and `.pill` are short, generic names. An app with its own classes of those names (ss-pulse has a `.panel`) should check before importing `components/panel`.
- ss-ui's element-first button, link and code looks are kept off pills and values. A pill's `data-variant` takes only its own values (`filled`, `primary`, `off`); button variants such as `ghost` don't apply.
- Copy pills need `components/copy` and `initCopy()` (or `<PanelRows>` in React). Without them, they stay hidden.
