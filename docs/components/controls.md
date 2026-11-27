# Controls at their default

The select, the rows of every menu and list, the ring on the chosen row, the categorical pills, the round icon button and the toast's close button. None of them takes an opt-in class: a bare `<select>` and a bare `<button>` are right as they are, in both themes and in every state, open as well as closed. (Added in 3.4.1; see the demo's "Controls at their default" lane.)

```css
@import "@starlove/ui/tokens";
@import "@starlove/ui/base";
@import "@starlove/ui/components/button";
@import "@starlove/ui/components/button-arc";   /* draws the ring */
@import "@starlove/ui/components/input";        /* the select */
@import "@starlove/ui/components/list-item";    /* the shared row look */
@import "@starlove/ui/components/flyout";       /* separators and section labels */
@import "@starlove/ui/components/context-menu";
@import "@starlove/ui/components/priority-pill";
@import "@starlove/ui/components/badge";        /* .type-pill */
@import "@starlove/ui/components/sonner";
```

`@starlove/ui` (the root) imports all of them.

## The select

`<select>` wears the input's chrome (fill, edge, radius, size), so a select beside an input matches it. React: `<Select>` renders a plain `<select>`.

```html
<label for="lane">Lane</label>
<select id="lane">
  <option>To do</option>
  <option selected>Doing</option>
  <option>Done</option>
</select>
```

- **One chevron**, inset by `--select-chevron-pad-x` so it never sits against the edge, and the text's room kept beside it. It is two strokes drawn with CSS gradients, not an image, so it shows under `img-src 'self'` (Starscape's identity pages), and it takes the theme through `--select-chevron-color`. In a right-to-left page it sits on the left.
- **A list box has no chevron.** A `multiple` select, or one with `size` above 1, is a list, not a dropdown. It keeps the system's rows and selection: the library styles the options of a dropdown only.
- **The open list** is drawn by the library wherever the browser lets CSS style it (`appearance: base-select`: Chrome 135+ and Safari 27+). It is a menu: the menu surface (`--surface-list`, the menus' edge, radius, shadow and padding), the shared list-item rows (below), and the chosen option marked by its check and the row's tint. The chevron is `::picker-icon` and turns when the list is open; it holds still under reduced motion. Firefox shows its own open list and the closed look above.
- **An app's own `select option` rules win.** The options' rows sit at zero specificity (`:where()`), so a rule of the app's own (`select option { font-size: 1rem }`) beats them, with no `!important`.
- **Options may hold markup** where the list is drawn with CSS: a pill, an icon.

  ```html
  <select id="priority">
    <option value="med" selected><span class="priority-pill" data-variant="med">Med</span></option>
    <option value="high"><span class="priority-pill" data-variant="high">High</span></option>
  </select>
  ```

  The closed field shows the chosen option's text. Browsers without `base-select` drop the markup and show the text.
- **Forced colours** give the control the system's own arrow and the list its system look.
- `select-chevron-field`, the opt-in class of 3.4.0 and earlier, is gone from the CSS. Markup that still carries it looks the same as a bare select; delete the class when convenient.

| Property | Default | What it sets |
| --- | --- | --- |
| `--select-chevron-color` | `var(--lede-color)` (`--ink` on hover) | The strokes' colour. Zero specificity: an app overrides it on the select. |
| `--select-chevron-stroke` | `1.5px` | The strokes' width. |
| `--select-chevron-size` | `12px` (tokens) | The chevron's width; it is half as tall. |
| `--select-chevron-pad-x` | `0.55rem` (tokens) | Its distance from the edge. |

An app with its own design imports `components/input` without the tokens (starscape.biz does). The select then falls back to the same defaults: the chevron's size and inset as above, the open list on the app's `--paper` (or the system's `Canvas`) with the menus' shadow, and the rows' tints from the text colour. Set any of these properties on `:root` to change them.

## List items

One look for every row a person picks from, in `components/list-item`: `.flyout-item` (the flyout and `.context-menu`), `.menu-flyout-item` (the board and nav menu), `.search-hit` (search results, the typeahead) and `option` in the select's open list.

```html
<div class="context-menu" role="menu" aria-label="Card">
  <button type="button" class="flyout-item" role="menuitem">Rename</button>
  <button type="button" class="flyout-item" role="menuitemradio" aria-checked="true" aria-current="true">Duplicate</button>
  <button type="button" class="flyout-item" role="menuitem" aria-disabled="true">Archive</button>
  <div class="flyout-separator" role="separator"></div>
  <button type="button" class="flyout-item" role="menuitem" data-danger>Delete</button>
</div>
```

| State | Markup | Look |
| --- | --- | --- |
| Hover | `:hover` | A tint (`--item-hover-bg`). |
| Keyboard-active row | `.is-active`, `[data-active]`, `:focus-visible`, `[aria-selected="true"]` | A stronger tint (`--item-active-bg`). |
| Check column | `[aria-checked]` | A 1em column at the start, a check mark when `"true"`, so checked and unchecked labels line up. In the select it is `option::checkmark`. |
| Current item | `[aria-current]` (any value but `"false"`), `.is-current`, and the select's `option:checked` | A faint fill, and the ring unless the row shows a check (below). |
| Disabled | `:disabled`, `[aria-disabled="true"]` | Dimmed, no hover. A current item that is also disabled keeps its colours, so a pill inside it stays readable. |
| Danger | `[data-danger]` | `--danger` ink, a coral tint under the pointer. |

The rows set `--item-gap --item-pad-block --item-pad-inline --item-min-block --item-radius --item-font-size --item-font-weight --item-direction --item-align --item-color --item-bg --item-border --item-shadow --item-hover-bg --item-hover-border-color --item-hover-shadow --item-active-bg --item-current-bg --item-current-border-color --item-current-shadow --item-check-color --item-danger-color --item-danger-bg --item-disabled-opacity` at zero specificity. A component whose rows must differ sets them on its own item class, with the reason beside them (`menu-flyout` keeps its bezel chips, `search-results` its full-bleed rows). The surfaces take `--surface-list`, an opaque menu surface by day and night.

React: `ContextMenu`, `ContextMenuItem`, `ContextMenuSeparator`, `FlyoutItem` (`active` adds `.is-active`). Pass `aria-current` to mark the current row.

## The ring on the chosen row

A chosen row in a list wears the same sweeping arc ring a button shows on hover, **always on**, never a left border. A row that shows a check (`aria-checked`: a menu's choices, such as a card's priority) and the select's options don't: the check and the row's tint already mark them. `components/button-arc` draws it (its variables `--arc-c0 --arc-c1 --arc-c2 --arc-angle --arc-width --arc-inset --arc-duration`, its dark colours and its `arc-sweep` keyframes), on the row's `::after`. A row takes it by being current (`aria-current` or `.is-current`) and having no `aria-checked`. Under reduced motion (the OS, or `data-motion="reduce"`) and in capture mode (`data-shot`) the ring still shows, but it holds still (`animation: none`).

## Categorical pills

Priority (`.priority-pill`), type (`.type-pill`) and the card accordion's type pills (`.card-type-id`) take their text from one ink per theme: the pill's hue (`--pill-hue`, an `r, g, b` triplet each variant sets) at `--pill-ink-lightness` (`0.45` by day, `0.82` by night), through relative colour syntax. Every pill reads 4.5:1 or more as text, at rest and under the pointer, on a card and on the menu surface; the 20 pills are tested in both engines. Put the pill inside the menu row and the menu shows what the card shows:

```html
<button type="button" class="flyout-item" role="menuitemradio" aria-checked="false">
  <span class="priority-pill" data-variant="high">High</span>
</button>
```

Priority variants: `maybe low med high urgent` (urgent is white on red). Type variants: `epic feature task bug done`. Where a browser lacks relative colour syntax (Safari before 18) a pill keeps its fill and takes the row's ink: readable, uncoloured.

## The round icon button

`button[data-variant="icon"]` (React: `<Button variant="icon" aria-label="…">`): a 1.75rem circle holding a glyph (close, remove, detach), quiet, with no ring or lift. It is the one button that is a circle; every other button, the bare one included, keeps `--radius-control`. Size it with `--icon-btn-size`. It needs an accessible name.

```html
<button type="button" data-variant="icon" aria-label="Remove label"><svg viewBox="0 0 24 24" aria-hidden="true">…</svg></button>
```

## Toasts

`components/sonner` styles Sonner's toasts, and wins over the sheet Sonner injects after it: the message keeps its room beside a small round close button inside the toast's right edge, and the button closes the toast. Import the component and use the toaster as before (`<Toaster />` from `@starlove/ui-react/toaster` sets `closeButton` on).

To change a toast's colours, set Sonner's colour triplets (`--normal-bg`, `--normal-border`, `--normal-text`, and the same for `success`, `info`, `warning` and `error`) on the toast itself. The component sets them on each toast, `[data-sonner-toaster] [data-sonner-toast]`, so a value set on the toaster (`<Toaster style={{ '--normal-bg': '…' }} />`) is inherited by the toast and loses to them. The override points:

```tsx
<Toaster toastOptions={{ style: { '--normal-bg': '#101827', '--normal-text': '#e8efff' } as React.CSSProperties }} />
```

```css
/* after the library's stylesheet; add [data-type="success"] for one type */
[data-sonner-toaster] [data-sonner-toast] { --normal-bg: #101827; --normal-text: #e8efff; }
```

A button counts as disabled by attribute only when the attribute is not `"false"`: `button[data-disabled]` and `button[data-disabled="true"]` dim and stop clicks; `button[data-disabled="false"]`, which Sonner puts on every toast's close button, is an enabled button.
