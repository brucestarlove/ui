# @starlove/ui-react

React layer for Starscape v3: typed component wrappers over the CSS design
system, plus the theme/motion/disclosure hooks. Every wrapper renders the
semantically correct element, maps `variant`/`tone`/`size` props to the
`data-*` form the CSS expects, merges your `className`, and forwards `ref` +
native props. Stateful overlays are controlled and compose the hooks below.

```tsx
import '@starlove/ui';          // styles (once, at your root)
import { Button, Card, Modal } from '@starlove/ui-react';

<Button variant="ghost" onClick={save}>Save</Button>
<Card variant="feature">…</Card>
<Modal open={open} onClose={close} title="Settings">…</Modal>
```

## Components

| Group | Components |
|---|---|
| Core | `Button` `Card` `Badge` `Tabs`/`Tab` `Modal` |
| Forms | `Input` `Textarea` `Select` `Label` `FormRow` `FormHelp` `FormError` `SearchInput` `Switch` `Checkbox` `Radio` `Slider` `NumberField` `Rating` `TagInput` |
| Presentational | `Avatar`/`AvatarStack` `Divider` `HelpLink` `BrandIcon` `Kbd` `Skeleton` `Progress` `Spinner` `List` `DescriptionList` `ControlRow` `Alert` `EmptyState` `CodeBlock` |
| Structural | `Breadcrumb` `Pagination` `Table` `Topbar`(+`Brand`/`Nav`/`Spacer`) `Lane`/`LaneGrid` `MediaCard` `Gallery` `Segmented` `Stepper` `ActionCard`(+`Copy`/`Label`/`Title`/`Text`/`Toggle`/`Panel`/`Link`) `Panel`(+`Head`/`Section`/`Links`/`Link`/`Rows`/`Row`) `Pill` `Sky` `StarChart` `StarChartLegend` |
| Preferences | `ThemeToggle` (the sun/moon button, for the playful apps) `ThemeSwitch` (Night/Day, for the professional surfaces) |
| Overlays | `NavDialog`/`NavDialogTrigger` (the phone menu) `Drawer` `Flyout`(+`Item`/`Separator`/`SectionLabel`) `Popover` `ContextMenu`(+`Item`/`Separator`) `Accordion`/`AccordionGroup` |
| Templates | `AuthPage`/`AuthForm` (the sign-in page, on the sky) |
| Helper | `tooltip(label, placement?)` — spread onto any trigger for the CSS `data-tooltip` |

Each component pairs with its CSS file — import the whole library
(`@starlove/ui`) or cherry-pick (`…/components/button`).

## Controls at their default

Nothing here needs a prop or class to look right (reference: `docs/components/controls.md` in the repo; demo lane "Controls at their default").

- `<Select>` renders a plain `<select>`: one chevron, no opt-in. Where the browser allows (Chrome 135+, Safari 27+) its open list is a menu; an `<option>` may hold a pill (`<option value="high"><span className="priority-pill" data-variant="high">High</span></option>`), and the closed field shows the chosen option's text.
- `<Button variant="icon" aria-label="Remove label">` is the one round button; the bare `<Button>` and every other variant keep the app's control radius.
- `ContextMenuItem` and `FlyoutItem` are the shared list items. Mark the current row with `aria-current` and it wears the always-on arc ring; put a `priority-pill` or `type-pill` inside a row and the menu shows the card's pills, 4.5:1 or more in both themes.
- `<Toaster />` (from `@starlove/ui-react/toaster`, with `@starlove/ui/components/sonner`) shows a small round close button inside each toast's right edge that closes it.

## Hooks & utilities

| Export | Purpose |
|---|---|
| `useTheme(options?)` | `system / light / dark` controller on `@starlove/ui/prefs`: reads `<html>` (set before first paint by `theme-init`), saves to localStorage, follows the OS, other tabs and every theme control on the page |
| `useMotion(options?)` | `system / reduce / full` reduced-motion controller (mirrors `useTheme`) |
| `useReveal(options?)` | eases `[data-reveal]` elements in as they arrive (`@starlove/ui/reveal`) |
| `useScrollAware(options?)` | marks that the page has scrolled: `body.is-scrolled` for the `.topbar` glass, or an attribute on your element (`{ target, attribute: 'data-elevated', threshold: 24 }`) |
| `useTooltipPlacement(options?)` | viewport-aware flip for `data-tooltip`, clear of sticky headers (`header`, `insetTop`); Escape dismisses (WCAG 1.4.13) |
| `useGallery(ref, options?)` | lightbox for your own `[data-gallery]` markup (what `<Gallery>` uses); tears down on unmount |
| `useNavDialog(ref, options?)` | the phone menu for your own `<dialog data-nav-dialog>` markup (what `<NavDialog>` uses); tears down on unmount |
| `useCopy(ref, options?)` | makes `[data-copy]` / `[data-copy-target]` buttons in your own markup copy, with "Copied" and a polite announcement (what `<CodeBlock code>` and `<PanelRows>` use); tears down on unmount |
| `useSkyHero(ref, options?)`, `useFullTurn(ref, options?)` | the long-exposure sky's hero and full turn on your own `[data-sky-hero]` / `[data-sky-turn]` markup; tear down on unmount |
| `useSky(ref, options?)` | the sky's engine alone on a `.sky` container (what `<Sky>` uses) |
| `useStarCharts(ref, options?)` | the walk, tooltip and selection for star-chart markup your server or build rendered (what `<StarChart>` uses); tears down on unmount |
| `useDisclosure()` | open/close primitive for modals, drawers, flyouts, popovers — returns `{ isOpen, open, close, toggle, triggerProps, surfaceProps }` |
| `useClickOutside(ref, handler, opts?)` | dismiss-on-outside-click, gated by `enabled` |
| `useEscapeKey(handler, opts?)` | dismiss-on-Escape, gated by `enabled` |
| `<Toaster />` | wraps `sonner`'s `<Toaster>` with theme tracking — imported from `@starlove/ui-react/toaster` (keeps `sonner` off the main barrel) |
| `<Starscape />` | mounts the dark-mode background system (canvas starfield, meteors, nebulas) |

## Install

```bash
pnpm add @starlove/ui-react @starlove/ui sonner
```

## Disclosure pattern

Three small hooks replace the boilerplate inside every modal / drawer / flyout:

```tsx
import { useClickOutside, useDisclosure, useEscapeKey } from '@starlove/ui-react';

function MenuButton() {
  const flyout = useDisclosure();
  const wrapRef = useRef<HTMLDivElement>(null);
  useClickOutside(wrapRef, flyout.close, { enabled: flyout.isOpen });
  useEscapeKey(flyout.close, { enabled: flyout.isOpen });

  return (
    <div ref={wrapRef} style={{ position: 'relative' }}>
      <button onClick={flyout.toggle} {...flyout.triggerProps}>Menu ▾</button>
      <div className={`flyout ${flyout.isOpen ? 'is-open' : ''}`} {...flyout.surfaceProps}>
        <button className="flyout-item">New space</button>
      </div>
    </div>
  );
}
```

`triggerProps` carries `id`, `aria-expanded`, `aria-controls`. `surfaceProps` carries the matching `id` and `aria-hidden`. Spread and forget.

## Theme + Toaster

`<Toaster />` ships on its own subpath so the main barrel never imports the
optional `sonner` peer — import it from `@starlove/ui-react/toaster` (and install
`sonner`). Everything else imports from `@starlove/ui-react` with no `sonner`
dependency.

```tsx
import '@starlove/ui';
import '@starlove/ui/components/sonner';
import { useTheme } from '@starlove/ui-react';
import { Toaster } from '@starlove/ui-react/toaster';
import { toast } from 'sonner';

function ThemeButton() {
  const { mode, setMode } = useTheme();
  return (
    <button onClick={() => setMode(mode === 'dark' ? 'light' : mode === 'light' ? 'system' : 'dark')}>
      Theme: {mode}
    </button>
  );
}

export function App() {
  return (
    <>
      <ThemeButton />
      <button onClick={() => toast.success('hello starscape')}>toast</button>
      <Toaster />
    </>
  );
}
```

## Action card, panel and copy

starscape.biz's support card as a reusable card: its main pill opens a panel
across it, and the panel can hold a second disclosure of rows to copy. A native
`<details>` does the opening, so it works before hydration and without
JavaScript; the toggle's `aria-controls` and the panel's `id` come from the card.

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
    <ActionCardText>Two packages …</ActionCardText>
  </ActionCardCopy>
  <ActionCardToggle>Get started</ActionCardToggle>
  <ActionCardPanel>
    <PanelLinks>
      <PanelLink href="https://www.npmjs.com/package/@starlove/ui" value="pnpm add @starlove/ui">@starlove/ui</PanelLink>
    </PanelLinks>
    <PanelSection label="Import paths">
      <PanelRows>
        <PanelRow name="Everything" value="import '@starlove/ui';" copyName="the import for everything" />
      </PanelRows>
    </PanelSection>
  </ActionCardPanel>
  <ActionCardLink href="/docs">Read the docs</ActionCardLink>
</ActionCard>
```

Keep the parts in that order: the panel comes straight after its toggle, so the
next Tab goes into it, while the link keeps its place beside the toggle.

- `Pill` renders an `<a>` with `href`, a `<span>` when `variant="off"`, else a
  `<button type="button">`; `variant` is `filled`, `primary` or `off`, `size="lg"`.
- `PanelRows` runs its rows' Copy pills (`useCopy`); `copyLabels` translates
  their words. `PanelRow`'s `copyName` is what screen readers hear after "Copy".
- `useCopy(ref, options?)` makes any `button[data-copy]` or
  `button[data-copy-target="#id"]` inside `ref` copy, with "Copied" for two
  seconds and a polite announcement; `<CodeBlock code="…">` uses it.

## Sky and the sign-in page

starscape.biz's long-exposure sky (`@starlove/ui/sky`, the package README's
"Sky") and the sign-in page built on it (`templates/auth`, "Sign-in page").
Each hook starts its sky in an effect and tears it down on unmount, so
StrictMode's double mount leaves one sky; options are read once, on mount.
Server-rendered, the markup is complete without JavaScript: a still night from
CSS, and a sign-in form that posts.

```tsx
import '@starlove/ui/components/sky';
import '@starlove/ui/templates/auth';
import { AuthForm, AuthPage, ThemeSwitch, useFullTurn, useSkyHero } from '@starlove/ui-react';

// The hero and the full turn on your own markup (the package README's "Sky"):
const hero = useRef<HTMLElement>(null);
useSkyHero(hero, { start: 0 });                 // 0: open on point stars
const turn = useRef<HTMLElement>(null);
useFullTurn(turn);

// The sign-in page:
<AuthPage
  star="/star.png"
  brand={<><img src="/logo.png" alt="" width={28} height={28} /> Your app</>}
  alt={<button type="button" data-variant="ghost" onClick={passkey}>Sign in with a passkey</button>}
  note={<>No account yet? <a href="/join/">Create one</a>.</>}
  tools={<ThemeSwitch />}
>
  <AuthForm action="/sign-in" error={error}
            forgot={<a className="auth-forgot" href="/forgot/">Forgot your password?</a>}>
    <input type="hidden" name="csrf" value={token} />
  </AuthForm>
</AuthPage>
```

- `useSkyHero(ref, options?)` and `useFullTurn(ref, options?)` run the recipes
  (`initSkyHero`, `initFullTurn`) on a `[data-sky-hero]` or `[data-sky-turn]`
  section; `useSky(ref, options?)` and `<Sky options pole />` run the engine
  alone on a `.sky` container.
- `<AuthPage>` renders the page (`<main class="auth sky-turn"
  data-sky-turn="arrived">`), the card with its slots (`brand`, `title`
  ("Sign in"), `lede`, `alt` under an "or", hidden without JavaScript unless
  `altNeedsScript={false}`, `note`, `tools`) and the star; `sky` passes options
  to the full turn.
- `<AuthForm>` is the labelled form: named by the page's heading, its fields
  with `autocomplete="username"` and `"current-password"`, and `error` written
  into a `role="alert"` region that both fields name in `aria-describedby`
  (they're marked `aria-invalid` while it shows). Children go first inside the
  form; it posts unless you pass `onSubmit`. `usernameLabel`, `passwordLabel`,
  `submitLabel`, `usernameName`, `passwordName`, `usernameType` and
  `defaultUsername` set the rest.

## Star chart

starscape.biz's star chart: every project a star around the centre star, in
its constellation, brighter the further along it is. `<StarChart>` renders the
very string `renderStarChart` draws at build time (`@starlove/ui/star-chart-render`,
which escapes every value), so server-rendered it reads and links before
hydration, and an effect adds the keyboard walk, the tooltip and, in full mode,
selection, tearing them down on unmount (StrictMode's double mount leaves one
of each).

```tsx
import '@starlove/ui/components/star-chart';
import { prepareChartData } from '@starlove/ui/star-chart-data';
import { StarChart, StarChartLegend } from '@starlove/ui-react';

const data = prepareChartData({ stars, families, figures });   // your records; throws listing every problem

<StarChart data={data} mode="teaser" href="/projects/#{slug}" mark={{ src: '/starscape-star-88.webp' }} />
<StarChart
  data={data}
  mode="full"
  selected={slug}
  onSelect={({ slug }) => setSlug(slug)}   // event.preventDefault() refuses the choice
/>
<StarChartLegend />
```

- `selected` is the selected star: the first is in the markup, later ones go
  through `setCurrent`, so the chart isn't redrawn for each. A star chosen in
  the chart is marked too, unless `onSelect` cancels the event.
- `chartId` sets the id prefix (unique per chart by default, from `useId`);
  `href`, `mark` and `words` are `renderStarChart`'s; `header` and `insetTop`
  keep the tooltip clear of a sticky header.
- `useStarCharts(ref, options?)` enhances charts in markup your server or build
  already rendered. Your detail card stays yours: drive it from `onSelect`.

## Help link

`<HelpLink href tip placement? />`: a small circled "?" beside a label. `tip` is
one short sentence: it is the tooltip and the accessible name (`"<tip> (opens
the docs in a new tab)"`), and `href` is the docs page, anchor included. It is
a plain link that opens in a new tab (`target="_blank"`, `rel="noopener noreferrer"`), so
an app keeps what is on screen; there is no JavaScript. `placement` is
`top|bottom|left|right`; mount `useTooltipPlacement()` near the root to flip it
near an edge. `forwardRef`, `className` and any anchor prop pass through, and
`href` is an https:// address or a root-relative path (anything else renders nothing and warns); `target`, `rel`, the accessible name, the tooltip and the content are fixed.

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

Put it straight after the label's text (JSX keeps a space typed before it).
A tooltip centres on its link and does not shift to stay inside the screen, so
near a phone's edge use `placement="right"` or `"left"`.

## Brand icon

`<BrandIcon brand title? />`: a known site's mark (`github`, `x`, `youtube`, …: the
slugs of `@starlove/ui/brands-data`) as an inline SVG, 1em square, in the text's
colour. It needs no CSS file and no `data:` allowance in a Content-Security-Policy.
Beside the brand's name it is hidden from screen readers; `title` names it when it
stands alone (a link that is only the mark). An unknown `brand` renders nothing.
`forwardRef`, `className` and SVG props pass through; it is sized by attributes,
never a `style`. `brandForUrl()` in `@starlove/ui/brands` finds the slug for an
address. The marks are Simple Icons' (CC0-1.0) and belong to their owners
(`@starlove/ui`'s `src/NOTICE`).

```tsx
import { BrandIcon } from '@starlove/ui-react';
import { brandForUrl } from '@starlove/ui/brands';

<a href={url}>{brandForUrl(url) && <BrandIcon brand={brandForUrl(url)!} />} {name}</a>
<a href="https://github.com/starlove" aria-label="Starlove on GitHub"><BrandIcon brand="github" /></a>
```

## Feedback link

`<FeedbackLink app version? label? placement? />`: the one "send feedback" button
every Starscape app carries, a speech bubble with an exclamation mark. It is a
plain link to the feedback form at starscape.app that opens in a new tab
(`target="_blank"`, `rel="noopener noreferrer"`), so an app keeps what is on screen; there
is no JavaScript. The accessible name is "Send feedback" and the tooltip
"Report a problem or share an idea". `app` is one of `orbit`, `nebula`,
`account`, `suite`, `pulse` or `starscape-app` (the `FeedbackApp` type), and
`version` the app's release name such as `2.0.0`, left out in development; the
address carries those two and nothing else; an app not on the list throws, a
version that is not plain is left out. `label` shows the word "Feedback" beside the bubble (a menu, a footer).
`placement` is `top|bottom|left|right`; mount `useTooltipPlacement()` near the
root to flip it near an edge. `forwardRef`, `className` and any anchor prop pass
through; `href` cannot be set.

```tsx
import '@starlove/ui/components/feedback-link';
import '@starlove/ui/components/tooltip';
import { FeedbackLink } from '@starlove/ui-react';

<FeedbackLink app="orbit" version={__APP_VERSION__} />        {/* the bubble alone */}
<FeedbackLink app="orbit" version={__APP_VERSION__} label />  {/* with the word */}
```

A tooltip centres on its link and does not shift to stay inside the screen, so
near a phone's edge use `placement="left"` or `"right"`.
