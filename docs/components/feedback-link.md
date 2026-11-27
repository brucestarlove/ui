# Feedback Link

One "send feedback" button for every Starscape app: a speech bubble with an exclamation mark that links to the feedback form at starscape.app and opens it in a new tab. It carries identity, so every app takes it as it is. It is the [help link](help-link.md)'s sibling: the same 24 px target, the same size, the same tooltip and the same new-tab rule.

## When to use it

- Once in every app, where a person looks for a way out of trouble: the top bar beside the help link and the theme control, or in a menu or the footer.
- Not for a problem the app can explain itself: use a message beside the thing, and a [help link](help-link.md) for how it works.
- Not as a form of your own. The form lives at starscape.app (`#feedback`).

## What it says

| Where | Words |
| --- | --- |
| Accessible name | Send feedback |
| Tooltip | Report a problem or share an idea |
| Beside the bubble (`label`) | Feedback |

Never "issue" or "ticket" on screen: people outside software don't say them.

## Imports

```ts
import '@starlove/ui/components/feedback-link';
import '@starlove/ui/components/tooltip';          // the bubble is [data-tooltip]
import { feedbackUrl } from '@starlove/ui/feedback-link';
```

## HTML

```html
<!-- Icon only: a top bar -->
<a class="feedback-link"
   href="https://starscape.app/?app=orbit&v=2.0.0#feedback"
   target="_blank" rel="noopener noreferrer"
   data-tooltip="Report a problem or share an idea"
   aria-label="Send feedback"></a>

<!-- With the word: a menu or a footer -->
<a class="feedback-link" data-variant="label"
   href="https://starscape.app/?app=orbit&v=2.0.0#feedback"
   target="_blank" rel="noopener noreferrer"
   data-tooltip="Report a problem or share an idea"
   aria-label="Send feedback">Feedback</a>
```

Build the `href` with `feedbackUrl` rather than typing it:

```js
import { feedbackUrl } from '@starlove/ui/feedback-link';

link.href = feedbackUrl({ app: 'orbit', version: '2.0.0' });
// "https://starscape.app/?app=orbit&v=2.0.0#feedback"
```

## Astro

```astro
---
import '@starlove/ui/components/feedback-link';
import '@starlove/ui/components/tooltip';
import { feedbackUrl } from '@starlove/ui/feedback-link';
const href = feedbackUrl({ app: 'suite', version: import.meta.env.PUBLIC_APP_VERSION });
---
<a class="feedback-link" {href} target="_blank" rel="noopener noreferrer"
   data-tooltip="Report a problem or share an idea" aria-label="Send feedback"></a>
```

## React

```tsx
import '@starlove/ui/components/feedback-link';
import '@starlove/ui/components/tooltip';
import { FeedbackLink } from '@starlove/ui-react';

<FeedbackLink app="orbit" version={__APP_VERSION__} />          {/* the bubble alone */}
<FeedbackLink app="orbit" version={__APP_VERSION__} label />    {/* with the word */}
```

| Prop | What it does |
| --- | --- |
| `app` | One of the fixed list below. Anything else throws. Typed as `FeedbackApp`, so a typo fails to compile. |
| `version` | The app's release name. Optional: leave it out in development. |
| `label` | Shows the word "Feedback" beside the bubble. |
| `placement` | `top` (default), `bottom`, `left` or `right`: the side the tooltip opens on. Mount `useTooltipPlacement()` near the root to flip it near an edge. |

`forwardRef`, `className` and other anchor props pass through; `href`, `target`, `rel`, the accessible name, the tooltip and the content are fixed.

## The address

`https://starscape.app/?app=<app id>&v=<version>#feedback`. It carries the app's id and its version, and nothing else: never the page's address, a board or document name, an account or anything the person typed. `feedbackUrl` takes no other input, and ignores any field it is not given a place for.

| App id | App |
| --- | --- |
| `orbit` | Starscape Orbit |
| `nebula` | Nebula |
| `account` | The account console |
| `suite` | The Suite |
| `pulse` | Pulse |
| `starscape-app` | starscape.app itself |

`feedbackUrl` throws a `TypeError` for an id that is not on the list, and leaves out a version that is not a plain release name (the link must never be what breaks an app): letters, digits, `.`, `+`, `_` and `-`, at most 32 characters, starting with a letter or digit (`2.0.0`, `3.4.1-rc.1`, `1.0.0+20261115`, a short commit hash). An unknown id fails where the mistake is made, in the first run; the id is a constant, so it never fails later. starscape.app checks the same list and the same shape when it reads the address, and drops anything else.

The module exports `FEEDBACK_APPS` (the list, frozen), `FEEDBACK_PAGE` (`https://starscape.app/`) and `feedbackUrl`. It imports nothing and does nothing at import time.

## Size and place

- The glyph is the help link's box (a little over 1em, the text's size) and sits on the text's cap height. Its stroke is 1 px, as the help link's ring is.
- The target is 24 by 24 px (WCAG 2.5.8) and hands its overhang back with negative margins, so it never pushes a line apart. Beside a label, put it straight after the text, inside the label.
- With `label` the link grows to fit the word: a pill with the bubble in front. Its height is the same 24 px.
- A matched pair: set beside the help link at one font size, the two boxes, their stroke and their optical size are the same, and so are their hover and focus.

## Accessibility

- A plain `<a>`: no JavaScript, Tab reaches it, Enter follows it. It opens in a new tab (`target="_blank"`, `rel="noopener noreferrer"`), so a local-first app keeps what is on screen.
- The accessible name is "Send feedback", from `aria-label`. With a word beside the bubble, "Feedback" is inside that name (WCAG 2.5.3).
- Hover and keyboard focus show the tooltip (`components/tooltip`); Escape dismisses it when `tooltip-placement` is mounted. On a touch screen (`hover: none`) hover shows nothing, so the first tap goes to the link; keyboard focus still shows the tooltip.
- Focus: the accent ink, a fill, and a 2 px accent outline round the bubble. Forced colours keep the bubble in the link colour and take the outline from the system.
- Contrast: the ink at rest is `--lede-color`, the accent on hover and focus, in both themes. Transitions stop under reduced motion (the OS or `data-motion="reduce"`) and in capture mode (`?shot`).
- A tooltip centres on its link and does not shift to stay inside the screen. A link near a phone's edge wants `placement="left"` or `"right"`.

## Theming

| Property | Default |
| --- | --- |
| `--feedback-link-ink` | `var(--lede-color)` |
| `--feedback-link-accent` | `var(--accent)` |
| `--feedback-link-target` | `1.5rem` |
| `--feedback-link-gap` | `0.25em` |

Set them on `.feedback-link`. The glyph is not an option: every app carries the same bubble.

## Pitfalls

- The bubble is a mask over `currentColor`, drawn from a `data:` image. Under a Content-Security-Policy it needs `img-src data:`, which every Starscape site already allows (the checkbox's tick is drawn the same way).
- Load `components/tooltip` with it, or the tooltip never shows.
- The tooltip is `::after` and the bubble is `::before`. Don't add either to a feedback link.
- Don't put the page's address, a board's name or a user's text in the link, in your own `href` or in a wrapper: that is the one thing this component refuses to do.
- Weight: the stylesheet is about 1.2 KB gzipped, the helper about 0.4 KB, the React wrapper a few lines.
