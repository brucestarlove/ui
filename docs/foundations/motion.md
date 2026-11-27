# Motion

Starscape animations can be reduced by the operating system through `prefers-reduced-motion` or by an explicit user choice stored on `<html data-motion>`. Since 3.4 the same module that keeps the theme, `@starlove/ui/prefs`, keeps the motion choice, and two more pieces sit on this contract: **reveal on scroll**, which eases sections in as they arrive, and **capture mode**, one still frame for screenshots and social cards.

## The `data-motion` contract

| Mode | Attribute | Behavior |
| --- | --- | --- |
| `system` | no attribute | Follow `prefers-reduced-motion`. |
| `reduce` | `data-motion="reduce"` | Always reduce motion. |
| `full` | `data-motion="full"` | Use full motion even when the OS asks for reduced motion. |

`full` should only be used after an explicit user choice, never as an app default.

Every component honours all three states:

- Under `prefers-reduced-motion: reduce`, unless `<html data-motion="full">`.
- Under `<html data-motion="reduce">`, whatever the OS says.

The choice is saved in `localStorage` as `starscape-motion` and applied before the first paint by `theme-init` (see [Theme](theme.md)). `?motion=reduce|full|system` previews a mode without saving it.

## Setting it

HTML, with `initPrefs()` from `@starlove/ui/prefs` running on the page:

```html
<div role="group" aria-label="Motion">
  <button type="button" data-set-motion="system" aria-pressed="false">Auto</button>
  <button type="button" data-set-motion="reduce" aria-pressed="false">Reduce</button>
  <button type="button" data-set-motion="full" aria-pressed="false">Full</button>
</div>
```

`prefs` keeps each button's `aria-pressed` in step. From script:

```js
import { setMotion, reducedMotion, onPrefs } from '@starlove/ui/prefs';

setMotion('reduce');                  // 'reduce' | 'full' | 'system'; saved unless { save: false }
reducedMotion();                      // true or false, the OS included
onPrefs(({ reducedMotion }) => {      // react to a change, from any control, tab or the OS
  if (reducedMotion) loop.pause();
});
```

Setting the attribute by hand works too, but isn't saved and doesn't tell the controls:

```js
document.documentElement.setAttribute('data-motion', 'reduce');
document.documentElement.removeAttribute('data-motion');
```

## React

```tsx
import { useMotion } from '@starlove/ui-react';

function MotionToggle() {
  const { mode, resolved, setMode } = useMotion();

  return (
    <fieldset aria-label="Motion preference">
      <button type="button" aria-pressed={mode === 'system'} onClick={() => setMode('system')}>
        Auto
      </button>
      <button type="button" aria-pressed={mode === 'reduce'} onClick={() => setMode('reduce')}>
        Reduce
      </button>
      <button type="button" aria-pressed={mode === 'full'} onClick={() => setMode('full')}>
        Full
      </button>
      <output>{resolved}</output>
    </fieldset>
  );
}
```

`useMotion()` returns `{ mode, resolved, setMode }`: `mode` is `system | reduce | full`, `resolved` is `reduce | full` after the OS setting. It wraps `@starlove/ui/prefs`, so it stays in step with every other control on the page.

## Authoring pattern

```css
.my-component {
  animation: my-keyframe 3s ease-in-out infinite;
}

@media (prefers-reduced-motion: reduce) {
  :root:not([data-motion="full"]) .my-component {
    animation: none;
  }
}

[data-motion="reduce"] .my-component,
[data-shot] .my-component {
  animation: none;
}
```

In JavaScript, import `reducedMotion()`, `capture()` and `onPrefs()` from `@starlove/ui/prefs` rather than reading `matchMedia` yourself: they include the user's stored choice and capture mode.

## Reveal on scroll

Sections ease in as they arrive. The page is complete without JavaScript: an element hides only while the script runs, and never under reduced motion, in capture mode or in print. Turning reduced motion on later shows everything at once. Ported from starscape.biz in 3.4.

```ts
import '@starlove/ui/utilities/reveal';            // in the kitchen-sink import too
import { initReveal } from '@starlove/ui/reveal';
```

### HTML and Astro

```html
<section data-reveal>…</section>
<section data-reveal>…</section>
```

```js
// In a module your build bundles, or an Astro <script>.
import '@starlove/ui/utilities/reveal';
import { initReveal } from '@starlove/ui/reveal';
const undo = initReveal();   // again for markup added later; undo shows everything
```

### React

```tsx
import '@starlove/ui/utilities/reveal';
import { useReveal } from '@starlove/ui-react';

function Page() {
  useReveal();                 // shows everything again on unmount
  return <section data-reveal>…</section>;
}
```

### Options and attributes

| Option | Default | What it does |
| --- | --- | --- |
| `root` | the document | Where to look for `[data-reveal]` elements. |
| `rootMargin` | `'0px 0px -10% 0px'` | When an element counts as arrived. |

| Attribute | Set by | Means |
| --- | --- | --- |
| `data-reveal` | you | This element eases in. |
| `data-reveal-on` (on `<html>`) | `initReveal` | The script runs, so unarrived elements are hidden. |
| `data-revealed` | `initReveal` | This element has arrived. |

| Property | Default |
| --- | --- |
| `--reveal-shift` | `24px` (how far below its place an element starts) |
| `--reveal-duration` | `0.9s` |
| `--reveal-ease` | `cubic-bezier(0.16, 1, 0.3, 1)` |

Don't put `data-reveal` on content a reader needs at once (a page's heading, a form). starscape-app has its own `[data-reveal]`; moving it to this one is a migration, not a mix.

## Capture mode (`?shot`)

Capture mode is one still frame, for screenshots, visual tests and social cards. Add `?shot` to any address and `theme-init` sets `<html data-shot>` before the first paint. It isn't saved.

- `base/motion.css` stops every animation and transition on the page.
- Reveal shows everything at once.
- The `starscape` background holds a single frame.
- Each 3.4 component (gallery, sky, star chart, nav-dialog, panel and pills, theme switch) stills itself from its own CSS, so capture mode holds in apps that import a component without `base`.
- The long-exposure sky draws its still exposure: 18° in the hero (`?shot&exposure=60` sets it), 360° in the full turn.

Combine it with the previews: `?shot&theme=light` captures the day theme, `?shot&motion=reduce` the reduced-motion layout.

From script, `capture()` from `@starlove/ui/prefs` says whether it is on. In CSS, use `[data-shot]` as in the authoring pattern above.

## Pitfalls

- Honour both paths. A component that checks only `prefers-reduced-motion` ignores the user's stored choice; one that checks only `data-motion` ignores the OS.
- Capture mode is each component's own job. `base/motion.css` stops transitions, but an app that imports a component without `base` still needs the component's own `[data-shot]` rules. A hover `transform` (a thumbnail zoom) can still land in a capture if the component doesn't still it.
- `data-motion="full"` exists for a person's explicit choice. Never ship it in an app's markup.
