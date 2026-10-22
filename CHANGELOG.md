# Changelog

Versions of `@starlove/ui` and `@starlove/ui-react` move together. Earlier releases are in the git history (`v3.3.3` and before).

## 3.4.0 (2026-10-22)

What starscape.biz proved, brought home: its design is v3 polished, so it lands here as 3.4 (PLAN.md). The design blend of its newer directions is part of this release and still to come.

### Added

- **Gallery and lightbox** (`components/gallery`, `@starlove/ui/gallery`, `@starlove/ui/gallery-plan`; `<Gallery>` and `useGallery` in ui-react). Thumbnails that are plain links without JavaScript, enhanced into a native `<dialog>` lightbox: keys, swipe, wraparound, position dots, fill width for tall captures, srcset choice, reduced motion. Ported from starscape.biz.
- **Preferences** (`@starlove/ui/prefs`, `@starlove/ui/theme-init`): theme, motion and capture mode on `<html>`, applied before first paint by a blocking script that a strict CSP allows; `[data-set-theme]`, `[data-theme-toggle]` and `[data-set-motion]` controls; the `theme-color` meta; the OS and other tabs followed; old storage keys migrated once; `?theme`, `?motion` and `?shot` previews.
- **Two theme controls**, one per register: the sun/moon button (`components/theme-toggle`, `<ThemeToggle>`) for the playful apps, and the Night/Day switch (`components/theme-switch`, `<ThemeSwitch>`) for the professional surfaces.
- **The action card** (`components/action-card`, with `components/panel`; `ActionCard*`, `Panel*` and `Pill` in ui-react): starscape.biz's support card, every part of it. A card whose main pill opens a panel across it with nothing moving, pill links with mono details, and a second disclosure under a mono header with copyable rows. It works without JavaScript (`<details>` and `:has()`), and its layout follows the card's width (container queries).
- **Copy buttons** (`@starlove/ui/copy`, `components/copy`, `useCopy`): `[data-copy]` and `[data-copy-target]` buttons that say "Copied", announce it politely, select the text when the clipboard refuses, and stay hidden without JavaScript. Code blocks now copy without React.
- **The phone menu** (`components/nav-dialog`, `@starlove/ui/nav-dialog`; `NavDialog`, `NavDialogTrigger`, `useNavDialog`): starscape.biz's full-screen menu on a native `<dialog>`. It closes on any link, Escape or the app's breakpoint, and returns focus to its button; without JavaScript its trigger is a link to the site map.
- **Scroll-aware** (`@starlove/ui/scroll-aware`): the plain-JS mark that `useScrollAware` now wraps: `body.is-scrolled` as before, or an attribute on any element (starscape.biz's `data-elevated`).
- **Reveal** (`@starlove/ui/reveal`, `utilities/reveal`, `useReveal`): sections ease in as they arrive; nothing hides without JavaScript, under reduced motion or in capture mode.
- **Capture mode** (`<html data-shot>`, `?shot`): one still frame for screenshots and social cards. `base/motion.css` stops every animation and transition; the `starscape` background holds a single frame.
- **Browser tests**: Playwright in Chromium and WebKit against fixture pages served under a production CSP, failing on any console error, page error or CSP violation, with axe's WCAG 2.2 A/AA scan in both themes (`pnpm test:browser`).

- **The long-exposure sky** (`components/sky`, `@starlove/ui/sky` with `/sky-math` and `/sky-speed`; `Sky`, `useSky`, `useSkyHero` and `useFullTurn` in ui-react): starscape.biz's sky, a second look beside `starscape` (which is unchanged). The hero has the name cut out of the scrim, its exposure growing as you scroll and while it's on screen; the full turn completes one sidereal day as it arrives, and stays night in the light theme. Bruce's approved speed is the default, with `?speed` previews and a 0° start (starscape.app's shutter); colours come from the tokens, and theme, motion and capture mode from `prefs`. Importing it does nothing, it keeps biz's waits (the fonts, the section coming near), and a test holds the script under 7 KB gzipped. Ported with biz's tests: its 25 unit tests, and its sky, speed and pixel specs in Chromium and WebKit.
- **The sign-in page** (`templates/auth`; `AuthPage` and `AuthForm` in ui-react): starscape.biz's footer made a page for every Starscape sign-in. The full turn of the sky, centred on the app's star, with the sign-in card where biz has its contact block, and the form first on phones. A labelled form with `username` and `current-password` autocomplete and one error region, and slots for another way in (a passkey), a footnote and tools. Complete without JavaScript; its stylesheet is held under 1.25 KB gzipped.
- **The star chart** (`components/star-chart`; `@starlove/ui/star-chart-data`, the records' contract and its build-time checks; `@starlove/ui/star-chart-render`, the markup at build time; `@starlove/ui/star-chart`, the keyboard walk, the tooltip and selection in the browser; `StarChart`, `StarChartLegend` and `useStarCharts` in ui-react): starscape.biz's map of every project, each a star around the centre star in its constellation, brighter the further along it is. Each site keeps its own records. The renderer escapes every value and drops unsafe links, the chart is complete without JavaScript, and the browser script does nothing at import and is held under 2.9 KB gzipped. Selection is a cancelable `star-chart:select` event plus `setCurrent`, so a site drives its own detail card. Ported with biz's chart tests, passing against biz's records.

- **URL safety** (`@starlove/ui/url`, `isSafeUrl`): the one check for a URL a module didn't write: relative, http, https or mailto, and `data:image` for images, read the way browsers read schemes. The star chart's renderer and the gallery use it; `@starlove/ui/star-chart-render` still exports it.

### Changed

- **The gallery** closes on Back without leaving the page or changing the URL; in fill mode Home and End scroll the image; capture mode holds it still from `components/gallery.css` alone; a weight budget holds the script under 4 KB and the stylesheet under 3 KB, gzipped. Its caption now uses `--lede-color`, since `--muted` on `--paper` is 3.0:1 by day.
- **Tooltip placement** keeps tooltips clear of sticky and fixed headers (`header`, `insetTop`), dismisses the visible one on Escape (WCAG 1.4.13), and is reference counted (it used to hand every caller the same teardown).
- `useScrollAware` gains `target` and `attribute`. `threshold: Infinity` now binds nothing, which fixes `<Topbar scrollAware={false}>`: it stripped `is-scrolled` on every scroll.
- `CodeBlock` copies through `@starlove/ui/copy` when it has no `onCopy`, and gains `copyLabel` and `copiedLabel`.

- `useTheme` and `useMotion` now wrap `@starlove/ui/prefs`. Same API and storage keys; they read the state from `<html>`, so an app's markup default holds until someone chooses, and they stay in step with every other control on the page.
- The web demo's sun/moon toggles come from the package and show the theme in effect (the moon by night), as Orbit's always has. The shell and sidebar demos had it the other way round.

### Fixed before release (Secu's review, 2026-10-22: approved, these fixed)

- **Preferences' one-time move lost a choice it couldn't read.** It forgot the old key before mapping its value, so a value without a mapping (Orbit's `true`/`false` with a key-only spec) was deleted, never moved; `map: null` threw. Now a value the spec can't read stays where it was, and the old key goes only once the new one holds the choice.
- **`theme-init` and `initPrefs` survive a `matchMedia` that is missing, returns nothing or throws** (they read the OS as light with full motion), and `initPrefs` listens to old Safari's `addListener` too.
- **The gallery leaves a link it can't follow safely to the browser** and drops unsafe `srcset` candidates.
- **`initReveal`'s undo lets go of its own elements** even while another caller keeps the observer, so a single-page app's detached nodes don't stay alive.
- **The star chart's radii** read only their own table, so records that skipped validation can't put anything but a number in an attribute.
- **`theme-init` is marked as a side effect**, so a bundler keeps a bare `import '@starlove/ui/theme-init'`.

### Upgrade notes

- Every new component is opt-in: no consumer imports the whole library today (checked 2026-10-21), so new class names reach an app only when it imports that component.
- Some apps have look-alikes of their own: ss-pulse's `.panel`, its Night/Day `.theme-switch` (with `night`/`day` values) and its own `.sky` (the doorway and unlock pages, which `templates/auth` could replace; Pulse imports only `base/reset` and `base/forced-colors`, so nothing clashes today), and starscape-app's `[data-theme-toggle]` and `[data-reveal]`. Moving one to ss-ui's version means migrating it, values and storage key included (`initPrefs({ legacy })` moves an old key once), not loading both.
- `.panel` and `.pill` are short, generic names, as PHILOSOPHY.md asks; an app with its own classes of those names should check before importing `components/panel`.
- ui-react has no `'use client'` directive. In Next's App Router (id and my), render its interactive parts (`AuthPage`, `StarChart`, `Gallery`, `NavDialog`, the theme controls and the hooks) from a client component.
