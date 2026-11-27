# Copy Buttons

Copy buttons put text on the clipboard. A button copies its own `data-copy` text, or the text of the element its `data-copy-target` names. Its word reads "Copied" for two seconds, a polite live region tells screen readers, and when the clipboard refuses, the text is selected for Ctrl+C instead. No framework. Ported from starscape.biz's support panel in 3.4. Code blocks now copy this way too, without React.

## When to use it

- An install command, an import path, an email address, a handle, a code block.
- Both registers. The button's look comes from wherever it sits: a `.pill`, a `.code-block-copy`, or any button.
- Not for copying something the reader can't see. Keep the text on the page so it can be selected by hand.

## Imports

```ts
import '@starlove/ui/components/copy';        // hides copy buttons until JavaScript runs
import { initCopy } from '@starlove/ui/copy';
```

## HTML

```html
<code id="install">pnpm add @starlove/ui</code>
<button type="button" data-copy-target="#install">Copy<span class="visually-hidden"> the install command</span></button>

<span>team@starscape.app</span>
<button type="button" data-copy="team@starscape.app">Copy<span class="visually-hidden"> the address</span></button>
```

```js
// In a module your build bundles.
import '@starlove/ui/components/copy';
import { initCopy } from '@starlove/ui/copy';
const undo = initCopy();   // every copy button on the page, now and later
```

- `data-copy="…"` copies that text.
- `data-copy-target="#id"` copies the target's text as shown (a code block's `.line` spans become lines), or a field's value.
- The button's first text, its word, reads "Copied" for two seconds. `data-copied` is set meanwhile, for a look of your own.
- What follows the word, a visually hidden phrase naming what it copies, stays and is spoken: "Copied the install command."

Code blocks use the same contract:

```html
<figure class="code-block">
  <figcaption class="code-block-head">
    <span class="code-block-name">install.sh</span>
    <button type="button" class="code-block-copy" data-copy-target="#code-install">Copy<span class="visually-hidden"> install.sh</span></button>
  </figcaption>
  <pre><code id="code-install"><span class="line">pnpm add @starlove/ui</span><span class="line">pnpm add @starlove/ui-react</span></code></pre>
</figure>
```

Write the `.line` spans with nothing between them: each becomes one line of the copied text.

## Astro

```astro
---
import '@starlove/ui/components/copy';
---
<code id="install">pnpm add @starlove/ui</code>
<button type="button" data-copy-target="#install">Copy<span class="visually-hidden"> the install command</span></button>
<script>
  import { initCopy } from '@starlove/ui/copy';
  initCopy();
</script>
```

## React

```tsx
import '@starlove/ui/components/copy';
import { useCopy } from '@starlove/ui-react';

function Install() {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  useCopy(ref);
  return (
    <div ref={ref}>
      <code id={id}>pnpm add @starlove/ui</code>
      <button type="button" data-copy-target={`#${id}`}>
        Copy<span className="visually-hidden"> the install command</span>
      </button>
    </div>
  );
}
```

`useCopy(ref, options?)` mounts on the element and tears down on unmount. Buttons rendered later work too. Options are read once, on mount.

Two wrappers use it already:

- `<CodeBlock code="…">` copies through `@starlove/ui/copy` when it has no `onCopy`. `copyLabel` (default `"Copy"`) and `copiedLabel` set its words.
- `<PanelRows>` runs its rows' Copy pills (see [Action Card](action-card.md)).

## Options

`initCopy(root?, options?)` makes every copy button under `root` (the document by default) work, now and as they're added. It sets `<html data-js>` and returns a teardown. A click is handled once, however many roots cover it.

| Option | Default | What it says |
| --- | --- | --- |
| `labels.copied` | `"Copied"` | The word a button shows for two seconds. |
| `labels.done(what)` | `"Copied {what}."` | Spoken after a copy. `what` is the button's hidden phrase, trimmed, or empty. |
| `labels.selected(what)` | `"Selected {what}. Press Ctrl+C or Cmd+C to copy it."` | Spoken when the clipboard refuses and the text was selected. |
| `labels.failed(what)` | `"Couldn't copy {what}."` | Spoken when the clipboard refuses and nothing on the page shows the text. |

The module also exports `LABELS`, `COPIED_MS` (2000) and `SPEAK_MS` (100).

## Accessibility

- One polite `role="status"` region on `<body>` speaks every result. Inside an open modal `<dialog>`, there's one in the dialog, so it's heard there.
- The region is emptied first and written a moment later, so the same words twice are heard twice.
- When the clipboard refuses, the text is selected instead: the target, or for a `data-copy` button, the element beside it that shows the same text.
- Without JavaScript a copy button is never drawn. `theme-init` sets `<html data-js>` before first paint, so the buttons arrive with the page and move nothing.
- CSP-safe and SSR-safe.

## Theming

`components/copy` has no custom properties. It only hides copy buttons until `<html data-js>` and keeps the hidden phrase hidden, even in an app that hasn't imported `utilities/visually-hidden`. Style the button where it sits, and use `[data-copied]` for a "copied" look.

## Pitfalls

- Always write the hidden phrase. "Copied" alone tells a screen reader user nothing about what landed on the clipboard.
- Keep the copied text visible on the page. The fallback selects it, so it must be there to select.
- A `data-copy-target` must be a selector for one element (`#id`). In React, build it from `useId()`.
- A `.code-block-copy` with your own click handler always shows. Only `button[data-copy]` and `button[data-copy-target]` hide without JavaScript.
- Without `theme-init` in `<head>`, the buttons appear when `initCopy` runs, which can shift the layout.
