# Changelog

Versions of `@starlove/ui` and `@starlove/ui-react` move together. Earlier releases are in the git history (`v3.3.3` and before).

## 3.4.2 (2026-11-29)

- **Drawers, dialogs and modals are opaque.** Nothing of the page shows through them, by day, by night or in the system's dark (Bruce, 2026-11-25).
  - `--drawer-bg` and `--drawer-head-bg` lose their transparency, and the drawer header's blur goes with it, since there's nothing left to blur.
  - The dialog and the modal paint a new token, `--dialog-bg`: paper by day, `rgb(16, 24, 48)` by night. Before, a dialog showed one navy when dark was chosen and another when dark came from the system.
  - `--surface-raised` is unchanged, since popovers, menus and 19 other components use it.
  - Each surface carries a fallback, so an app that imports `components/drawer`, `dialog` or `modal` without `tokens` gets opaque surfaces too, with a navy drawer header and footer by night.
- **Brand marks**, so a link to a known site can show that site's own mark, from one set every Starscape app and site shares.
  - `@starlove/ui/brands-data`: 42 brands (GitHub, GitLab, X, Bluesky, Mastodon, YouTube, Discord, npm and the rest), a named export each, with its path and the hosts that mean it. The paths are Simple Icons 16.39.0's, CC0-1.0; the marks belong to their owners (`src/NOTICE`).
  - `@starlove/ui/brands`: `brandForUrl()` and `brandForHost()` answer a brand's slug or `null` from the address alone (subdomains match, lookalikes don't, no request is made), and `brandSvg()` gives the mark as an SVG string.
  - `components/brand-icon` (CSS only): `<span class="brand-icon" data-brand="github">` draws the mark as a mask in the text's colour. It is not part of the root import, and a strict Content-Security-Policy needs `img-src data:` for it.
  - `<BrandIcon brand title?>` in ui-react: an inline SVG, which needs no CSS and no `data:` allowance.
  - Marks are drawn in the text's colour, never the brand's own. LinkedIn, Hacker News and Forgejo aren't in the set: Simple Icons carries no mark for the first two, and records Forgejo's under CC-BY-SA-4.0.

## 3.4.1 (2026-11-25)

What starscape.biz settled after 3.4.0 so the site can run on the package with nothing about it changing, two small links every app can carry, a select that shows its arrow under a strict Content-Security-Policy, and the developer reference, which now sits in the repository. It also styles the controls at their default: the select and its open list without a class to remember, one row look for every menu and list (a list's current row wears the arc ring; a menu's chosen choice shows its check), and pills that read in both themes.

### Added

- **The help link** (`components/help-link`, `@starlove/ui/components/help-link`; `<HelpLink href tip placement?>` in ui-react): a small circled "?" beside a label that explains one thing in a tooltip and opens the right docs page in a new tab, so an app keeps what is on screen. A plain link on the tooltip's own `data-tooltip` (load `components/tooltip` with it): no JavaScript, and the accessible name is the sentence plus "(opens the docs in a new tab)". The glyph is the text's size, centred on its cap height, in a 24 by 24 px target that never pushes a line apart (WCAG 2.5.8). Quiet `--lede-color` ink, the accent and the focus ring on hover and focus, both themes, reduced motion and capture mode honoured, and no tooltip on a touch screen so a tap goes straight to the link. About 0.8 KB gzipped, minified.
- **The feedback link** (`components/feedback-link`, `@starlove/ui/components/feedback-link`; `feedbackUrl`, `FEEDBACK_APPS` and `FEEDBACK_PAGE` in `@starlove/ui/feedback-link`; `<FeedbackLink app version? label? placement? />` and the `FeedbackApp` type in ui-react): one "send feedback" button for every Starscape app, a speech bubble with an exclamation mark that opens the form at starscape.app in a new tab. The help link's sibling: the same 24 px target, size, tooltip and new-tab rule, a plain link with no JavaScript, the bubble one inline SVG over `currentColor` (a strict CSP needs only `img-src data:`). The address, `https://starscape.app/?app=<app id>&v=<version>#feedback`, carries the app's id (one of `orbit`, `nebula`, `account`, `suite`, `pulse`, `starscape-app`) and its version, and nothing else. `feedbackUrl` throws a `TypeError` for an id not on the list and leaves out a version that is not a plain release name, so the link can never be what breaks an app. Accessible name "Send feedback", tooltip "Report a problem or share an idea", and `label` / `data-variant="label"` for the word "Feedback" beside the bubble. About 1.2 KB gzipped for the stylesheet and 0.4 KB for the helper.
- **The Hubot Sans Expanded face** (`@starlove/ui/fonts/hubot-sans-expanded` and `@starlove/ui/fonts/hubot-sans-expanded.woff2`; `--font-sky-wordmark`): the Starscape wordmark's face. GitHub's release file, unmodified, under the SIL Open Font License 1.1 (`src/fonts/LICENSE-hubot-sans.txt`). The kitchen-sink import declares it.
- **The developer reference in `docs/`**: Markdown pages (the packages, the foundations, the larger components, the rules for adopting the library), with an index in `docs/README.md`. It sits with the code it describes and is shown beside the live demos at ui.starscape.app. Pages for the help link and the feedback link are part of it, and the select's chevron is documented in the component index.
- **One row look for menus and lists** (`components/list-item`): `.flyout-item`, the `.context-menu` rows, `.menu-flyout-item`, `.search-hit` and the select's open list share one set of rules for hover, the keyboard's active row, the check column, the current row, disabled and danger rows. Each component keeps its differences as `--item-*` tokens. The current row (`[aria-current]`, `.is-current`, a chosen option) takes a faint fill. With no check it also wears the arc ring, always on and sweeping (still under reduced motion, the OS or `data-motion="reduce"`, and in capture mode); a row that shows a check (`aria-checked`, a select's options) doesn't, since the check marks it.
- **The select's open list in the library's look** where the browser lets CSS draw it (`appearance: base-select`: Chrome 135 and later, Safari 27): on the opaque `--surface-list`, the chevron as `::picker-icon`, the options in the shared rows with their check column, and options that may hold a pill. Its measures fall back to the library's defaults, so an app that imports `components/input` without the tokens keeps the chevron, its room and an opaque list (on the app's `--paper`). These rules sit at zero specificity, so an app's own `select option` rules win, and they reach only a dropdown: a list box (`multiple`, or `size` above 1) keeps the system's rows and selection. The chevron is placed against the select, so an app's `display: block` keeps it at the end of one line, and the select keeps an input's weight inside a bold label. Firefox and older browsers keep their own list and the closed field's look.
- **The round icon button** (`button[data-variant="icon"]`, `<Button variant="icon">`, `--icon-btn-size`): the one named exception to buttons following `--radius-control`.
- **Tokens:** `--surface-list` (the menus' and lists' opaque surface) and `--pill-ink-lightness` (one pill ink per theme).
- **`docs/components/controls.md`**: the select, the rows and the ring, the pills, the icon button and the toast.

### Changed

- **The Starscape wordmark is Hubot Sans Expanded ExtraBold.** The sky's Starscape layer cuts the hero's letters in it, with its measured ratios (9.514 on one line, 2.567 as two) and its sizes without JavaScript (12.1cqi, and 0.21 of the stacked slot). A static expanded face, so every browser draws it at its true width on canvas. A site with a wordmark face of its own sets `--sky-wordmark-font` and the slot's ratios (`docs/components/sky.md`).
- **The sky fits the wordmark by its drawn ink**, read once per layout from a scratch canvas (starscape.biz's reviewed fit), so the letters fill the slot in every browser; the day outline is the star mark's cyan.
- **STAR over SCAPE share one size**, the widest line's, as the slot's own text does; each line is centred.
- **As two lines the wordmark keeps to the text column** under it (`--sky-wordmark-inset-stacked`, the foot's gutter by default).
- **The full turn's star is centred on its point by its own size** (its inline start less half the star, and `translateY(-50%)`), so a star image that isn't square no longer sits half a pixel off, the trails circle it, and it mirrors right to left. The sign-in page's phone layout, where the star joins the flow, drops the shift.
- **The select is styled by the element.** Every `<select>` wears the input's chrome and one chevron, drawn in CSS on a token (`--select-chevron-color`), so it shows on a page whose CSP is `img-src 'self'`, inset by `--select-chevron-pad-x` and mirrored right to left. A list box (`multiple`, or `size` above 1) has none. There's no class to remember: `select-chevron-field` no longer has rules of its own, and markup that still carries it looks the same.
- **Priority, type and card type pills read 4.5:1 or more in both themes**, at rest and under the pointer, on cards and in menus. Each pill sets `--pill-hue` and takes its ink from one `--pill-ink-lightness` per theme, so a card and a menu show the same pill (only the library's own types, epic, feature, task, bug and done, take that ink: an app's own variant keeps its own colour; feature by night `#d2deff` to `#aac2ff`, by day `#0a4d47` to `#00645d`). The card accordion's type pills no longer paint their night colours by day.
- **Menus sit on the opaque `--surface-list`**, and `.menu-flyout-head` reads in `--lede-color`.
- **The sky's ink fit trusts a drawn edge up to 6% of the em from the metrics** (it was 1/64 em plus 1.5 px), so the wordmark is centred where glyphs land on whole pixels (WebKit's software canvas always, Chromium on Linux in places). Blank, opaque and partial reads are still refused.
- **`<Select>` has no `chevron` prop**: the chevron is the element's own. Passing it is a TypeScript error; no Starscape app passed it.
- **The skip link leaves at once** when focus moves on, so it never covers the next stop's focus ring (WCAG 2.4.11).

### Fixed

- **A star in the chart takes no outline from the app's own `:focus-visible`**; its dashed ring is its focus (starscape.biz's global focus rule drew a box round the star and its name).
- **The select showed no arrow under `img-src 'self'`**, and its light chevron was too faint (see Changed).
- **`data-disabled="false"` no longer reads as disabled.** A button or slider carrying it (sonner's close button does) looked disabled and took no click; any other value, the empty attribute included, still disables.
- **`components/sonner` wins over sonner 2's injected styles**: the message stays clear of a small round close button inside the toast's edge, and the button closes it.
- **The wordmark sat 1.5 to 3 px off centre** in a few layouts, because the ink read was refused whenever whole-pixel glyphs strayed from the metrics (see Changed).

### Upgrade notes

- Both links are opt-in: no consumer imports the whole library today, so the new class names (`.help-link`, `.feedback-link`) reach an app only when it imports that component. The kitchen-sink import would take them, and a look-alike class of the same name.
- **Every bare `<select>` changes look** in an app that imports `components/input` or the root: the input's chrome, one chevron and, in Chrome 135+ and Safari 27, the library's open list. An app's own select and option rules still win, because the library's sit at zero specificity. A select an app gave `appearance: none` and its own chevron keeps both.
- An app that restyled `select.select-chevron-field`'s `background-image` or its dark fill: that class has no rules now, so the app's own rules on it are all that apply.
- **Pill inks moved** (see Changed): an app that set its own colours on the library's pill classes should check them against `--pill-hue` and `--pill-ink-lightness`.
- **Breaking for TypeScript: `<Select chevron>` is gone.** It was published in 3.4.0 and no Starscape app passes it. Drop the prop: `<Select chevron={false}>` no longer compiles, and in plain JS React passes it to the element and warns. To keep the system's own look for a select, give it a class with `appearance: auto`.
- **Sonner's colours are set on each toast** now, so values an app put on `<Toaster style>` (`--normal-bg` and the rest) no longer reach it. Set them with `toastOptions.style`, or a later rule on `[data-sonner-toaster] [data-sonner-toast]`.
- By night every bare `<select>` now wears the input's chrome (`--surface-input`, the input's edge), not only `.select-chevron-field`: the navy gradient and starlight border are gone.
- The library's wordmark token is `--font-sky-wordmark` (it was briefly `--font-wordmark` before this release), so the name apps already use for their header brand stays theirs.
- The help and feedback links open with `rel="noopener noreferrer"`: the page they leave sends no Referer.
- An app that wants Slant, or any other face, for its hero sets `--sky-wordmark-font` itself; the package no longer ships Slant.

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
