# @starlove/ui-react

`@starlove/ui-react` is a thin, typed React layer over `@starlove/ui`.

It should stay optional. Non-React apps use the CSS package directly; the wrappers render the
same canonical markup and `data-*` attributes the CSS package styles — they add types,
state, and a few behaviors, not new styling.

## App import shape

```tsx
import '@starlove/ui/tokens';
import '@starlove/ui/base';
import '@starlove/ui/components/button';
import '@starlove/ui/components/card';
import { Button, Card, useTheme } from '@starlove/ui-react';
```

The CSS import is still required. React wrappers render canonical Starscape markup but do not
bundle the stylesheet for the app. Import each wrapper's CSS file (its doc comment names it)
rather than the root `@starlove/ui`; see [the loading rule](../agents/implementation-rules.md#the-loading-rule).

ui-react has no `'use client'` directive yet. In Next's App Router, render its interactive parts
(`AuthPage`, `StarChart`, `Gallery`, `NavDialog`, the theme controls and the hooks) from a client
component of your own.

## Hooks

```tsx
import {
  useTheme,
  useMotion,
  useDisclosure,
  useClickOutside,
  useEscapeKey,
  useContextMenu,
  useScrollAware,
  useStepper,
  useTooltipPlacement,
} from '@starlove/ui-react';
```

- `useTheme()` manages `system | light | dark`, resolves the active theme, and writes explicit
  choices to `<html data-theme>`. Returns `{ mode, resolved, setMode }`.
- `useMotion()` manages `system | reduce | full` and writes to `<html data-motion>`. Returns
  `{ mode, resolved, setMode }`.
- `useDisclosure()`, `useClickOutside()`, `useEscapeKey()`, `useContextMenu()`,
  `useScrollAware()`, `useStepper()`, `useTooltipPlacement()` package common interaction
  behavior without forcing app-specific state models.
- `useCopy()`, `useReveal()`, `useGallery()`, `useNavDialog()`, `useSky()`, `useSkyHero()`,
  `useFullTurn()` and `useStarCharts()` wrap the plain-JS helpers of `@starlove/ui`
  (`copy`, `reveal`, `gallery`, `nav-dialog`, `sky`, `star-chart`). Each mounts on an
  element's ref and tears down on unmount, so React's StrictMode double mount leaves one
  instance.

## Components

The package exports typed wrappers for most of the CSS component surface. Variants and tones
map to the `data-variant` / `data-tone` attributes documented per component.

| Group | Exports |
| --- | --- |
| Actions | `Button` (`ButtonVariant`: `primary` · `secondary` · `ghost` · `translucent` · `cta` · `command` · `plus` · `icon`, the one round button), `Pagination` |
| Forms | `Input`, `Textarea`, `Select`, `Label`, `FormRow`, `FormHelp`, `FormError`, `SearchInput`, `Switch`, `Checkbox`, `Radio`, `Slider`, `NumberField`, `Rating`, `TagInput` |
| Surfaces | `Card` (`CardVariant`: `epic` · `feature` · `task` · `bug`), `Lane`, `LaneGrid`, `Section`, `MediaCard`, `Gallery` (+ `useGallery`), `ActionCard` (+ `ActionCardCopy`, `ActionCardLabel`, `ActionCardTitle`, `ActionCardText`, `ActionCardToggle`, `ActionCardPanel`, `ActionCardLink`), `Panel` (+ `PanelHead`, `PanelSection`, `PanelLinks`, `PanelLink`, `PanelRows`, `PanelRow`), `Pill`, `Sky` (+ `useSky`, `useSkyHero`, `useFullTurn`), `StarChart` (+ `StarChartLegend`, `useStarCharts`) |
| Preferences | `ThemeToggle` (sun/moon, for the playful apps), `ThemeSwitch` (Night/Day, for the professional surfaces); `useTheme` and `useMotion` wrap `@starlove/ui/prefs`; `useReveal`, `useCopy`, `useScrollAware`, `useTooltipPlacement` |
| Overlays | `NavDialog` (+ `NavDialogTrigger`, `useNavDialog`), `Modal`, `Drawer`, `Flyout` (+ `FlyoutItem`, `FlyoutSeparator`, `FlyoutSectionLabel`), `Popover`, `ContextMenu` (+ `ContextMenuItem`, `ContextMenuSeparator`), `Dialog`, `WelcomeDialog` |
| Templates | `AuthPage`, `AuthForm` (the sign-in page, on the sky) |
| Navigation | `Topbar` (+ `TopbarBrand`, `TopbarNav`, `TopbarSpacer`), `Tabs`/`Tab`, `Segmented`, `Breadcrumb` |
| Disclosure | `Accordion`/`AccordionGroup`, `EpicAccordion`, `Stepper` |
| Links | `HelpLink` (the circled "?"), `FeedbackLink` (the speech bubble; `FeedbackApp` types its `app`), `BrandIcon` (a known site's mark, as an inline SVG) |
| Feedback | `Alert`, `EmptyState`, `Progress`, `Spinner`, `Skeleton`, `Toaster` (a Sonner wrapper, from the `@starlove/ui-react/toaster` subpath: see below) |
| Data & content | `Table`, `DescriptionList`, `List`, `CodeBlock`, `Terminal`/`CodeSnippet`, `Prose` |
| Indicators | `Badge`, `Chip`, `Dot`, `Avatar`/`AvatarStack`, `Kbd`, `Separator`, `ControlRow` |
| Background | `Starscape` (mounts the dark-mode starfield), `LoadingScreen` |
| Utilities | `tooltip()` helper |

## Page templates

Ready-made full-page layouts, mirroring the `@starlove/ui/templates/*` CSS:

- `PageShell` — single-column app shell (background, fixed topbar, scrollable content).
- `PageSidebar` (+ `PageSidebarHeader`, `PageSidebarBrand`, `PageSidebarSearch`,
  `PageSidebarNav`, `PageSidebarSection`, `PageSidebarNavItem`, `PageSidebarNavGroup`,
  `PageSidebarNavSeparator`, `PageSidebarFooter`) — the collapsible two-column rail layout.

See [Page Templates](../foundations/templates.md) for the markup contract and the CSS/React split.

## The toaster

`Toaster` wraps [Sonner](https://sonner.emilkowal.ski/) and follows the theme. It lives on its own subpath, so the main entry never imports Sonner, which is an optional peer dependency:

```tsx
import '@starlove/ui/components/sonner';
import { Toaster } from '@starlove/ui-react/toaster';
```

Install `sonner` (version 1.7 or later) only in apps that use it.

## Dependency rule

Apps using this package depend on both packages. `@starlove/ui-react` lists `@starlove/ui` as a dependency of its own, so the two versions move together; `react` (18 or later) is a peer dependency.

```json
{
  "dependencies": {
    "@starlove/ui": "^3.4.1",
    "@starlove/ui-react": "^3.4.1"
  }
}
```

Inside the ss-ui repository the web demo uses `workspace:*` for both.
