# Horizontal Scroll

Design notes for a horizontal, drag-to-pan lane. **Nothing here ships yet:** the package has no `.scroll-lane` classes and no `ScrollLane` component. This page records the shape it would take so an app that needs one builds it the same way.

## What the package has today

- `components/lane` (`.lane`, `.lane-head`, `.lane-body`, `.lane-grid`): a titled section for a column of cards. `.lane-body[data-scrollable]` scrolls vertically.
- `cursors`: an optional cursor preset (`@starlove/ui/cursors`) that defines `--sl-cursor-move` and its siblings. Components use these properties with native cursor fallbacks, so nothing serves a `.cur` file unless the app imports the preset or sets the properties itself.

## Proposed CSS shape

```html
<section class="lane scroll-lane">
  <div class="scroll-lane-track">
    <article class="card">...</article>
    <article class="card">...</article>
    <article class="card">...</article>
  </div>
</section>
```

```css
.scroll-lane {
  overflow-x: auto;
  overflow-y: hidden;
  overscroll-behavior-x: contain;
  cursor: grab;
  touch-action: pan-y;
  user-select: none;
}

.scroll-lane.is-grabbing {
  cursor: grabbing;
  scroll-behavior: auto;
}

.scroll-lane.is-grabbing > * {
  pointer-events: none;
}

.scroll-lane-track {
  display: flex;
  gap: 0.85rem;
  width: max-content;
}
```

An app that imports the cursor preset can use `var(--sl-cursor-move, grab)` for the resting cursor.

## Drag invariants

- Do not start a drag from links, buttons, inputs, textareas, or `[role="button"]`.
- Wait for a small drag threshold before adding `is-grabbing`.
- Use `setPointerCapture()` so the gesture continues when the pointer leaves the lane.
- Let vertical intent win so pages remain scrollable on touch and trackpads.
- Use `scroll-behavior: auto` while dragging so movement feels direct.
- Keep it usable without a pointer: the lane is a scroll container, so it needs `tabindex="0"` and an accessible name for keyboard users to scroll it.

## Proposed React API

```tsx
import { ScrollLane } from '@starlove/ui-react';   // not exported yet

<ScrollLane className="lane" snap="start" showEdgeFades>
  <Card />
  <Card />
  <Card />
</ScrollLane>
```

The implementation should expose `dragToPan`, `dragThreshold`, `snap`, `showEdgeFades`, `showArrows`, `wheelToHorizontal`, `as`, and `onScrollEnd` without forcing app-specific card markup.
