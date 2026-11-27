# Tests to write

Bruce's projects write no tests while building (2026-11-13), so the help link
landed with none. Each test below says what it holds, who relies on it, and
where it would live. The suites that exist stay green (`pnpm test`: 195).

The in-browser check run for this lane (Tab, tooltip on focus, Enter, the
accessible name, a click, a tap, theme and motion reads) was a scratch script,
not a spec; its steps are the first spec below.

## `packages/css/test/css-package.test.mjs` (a new `test(...)`, node:test)

1. **Registered everywhere the docs rule says.** `pkg.exports["./components/help-link"]`
   is `./src/components/help-link.css`; `src/index.css` imports it; the file exists.
   Relied on by: every app that imports `@starlove/ui/components/help-link` (Orbit, Nebula).
2. **The guards.** `help-link.css` draws the glyph on `::before` and never styles
   `::after` except to wrap the tooltip (the tooltip owns `::after`); every colour
   and size comes from a `--help-link-*` property defined inside `:where(.help-link)`;
   it names `[data-shot]`, `[data-motion="reduce"]` and the reduced-motion media
   query; no `filter`, `transform` or `animation` (the element-first button leaks).
   Relied on by: the next person to edit the file.
3. **Weight.** Minified (`esbuild --minify`) and gzipped, the file stays under
   1 KB (model: `gallery-weight.test.mjs`). Today 783 B. Relied on by: starscape.biz's
   size caps, if it adopts the module.
4. **React export.** `packages/react/src/index.ts` exports `HelpLink` and
   `HelpLinkProps`; `HelpLink.tsx` names `components/help-link` in its doc comment.

## `packages/react/test` (does not exist yet; a node:test file against `dist`, or one render in a browser spec)

5. **`<HelpLink>` output.** `renderToStaticMarkup(<HelpLink href="/x#y" tip="T" />)`
   gives `class="help-link"`, `target="_blank"`, `rel="noopener noreferrer"`, `data-tooltip="T"`,
   `aria-label="T (opens the docs in a new tab)"` and no children; `placement="left"`
   adds `data-tooltip-placement="left"`; an explicit `aria-label`, `target`, `rel`,
   children or `aria-labelledby` changes nothing (pinned since 3.4.1, Secu S2 and T6); `className` is joined; a ref reaches the `<a>`.
   Done in part by `test/react-links.test.mjs` (3.4.1). Relied on by: Orbit and Nebula's labels.

## `test/browser/help-link.spec.ts` (Chromium and WebKit, fixture `fixtures/help-link.html` + `help-link.css`, under the production CSP)

6. **Keyboard.** Tab reaches the link (`:focus-visible`), the tooltip's `::after`
   is opaque on focus and its content is the sentence, Enter opens a new tab at
   the `href` with `window.opener === null`, and the page keeps its place.
   Relied on by: keyboard users in every app.
7. **Accessible name.** The role is `link` and the name is `"<tip> (opens the docs in a new tab)"`.
   Axe passes in both themes, at rest and focused (`expectNoAxeViolations`,
   inside `test.use({ bypassCSP: true })`). Relied on by: screen-reader users.
8. **Target and line.** The link box is at least 24 by 24 px; a label's height is
   identical with the link `display: none` and without (at 0.74, 0.9, 1.15 and
   1.6rem); the glyph's ink is centred on the text's cap height within 1 px.
   Relied on by: Settings rows that must not change height when a help link is added.
9. **Touch.** In a `hasTouch` context (`hover: none`), `locator.tap()` opens the
   new tab in Chromium and in WebKit (WebKit sends a tap's click only to an element
   with its own click handling; a link has it), and `:hover` shows no tooltip while
   keyboard focus still does. Needs a real iOS Safari look before release: Playwright's
   WebKit is not Safari. Relied on by: phone users of Orbit and Nebula.
10. **Theme and motion contract.** `getComputedStyle` colour is `--lede-color` at rest and
    `--accent` on hover (forced with an emulated `hover: hover`) and focus, in
    `data-theme="light"`, `"dark"` and an OS-dark page with no `data-theme`
    (the `:root:not([data-theme="light"]) a` rule must not win); transition
    duration is `0s` under `reducedMotion: "reduce"`, `data-motion="reduce"` and `?shot`,
    with only `help-link.css` and `tooltip.css` loaded (an app without `base/motion.css`).
    Relied on by: apps that import single components.
11. **A smaller CSS set.** A twin fixture with only `tokens`, `help-link` and `tooltip`
    draws the same link as the full library (`auth-subset.spec.ts` is the model):
    the base `a` rules are absent there, so the hover underline and colour must still hold.
12. **Tooltip stays on screen (open question).** If the engine gains a horizontal
    clamp, a link near each edge of a 390 px page shows a tooltip whose box is inside
    `[0, innerWidth]`. Today it is not (see the report), so this test is for the fix.
13. **No sideways overflow.** At 390 px a label row with the link wrapped to a second
    line leaves `scrollWidth <= clientWidth`.

## Feedback link (`components/feedback-link`): what its node test and browser spec leave out

The node test (`packages/css/test/feedback-link.test.mjs`) holds the address, the
allowlist, the CSS guards, the exports and the weight; the browser spec
(`test/browser/feedback-link.spec.ts`, Chromium and WebKit, 35 passed and 1
skipped) holds the link's behaviour, both themes, axe, the ring, the 24 px
target and the tooltip. Still to write:

14. **`<FeedbackLink>` output** (needs `packages/react/test`, as 5 above).
    `renderToStaticMarkup(<FeedbackLink app="orbit" version="2.0.0" />)` gives
    `class="feedback-link"`, the `feedbackUrl` address, `target="_blank"`,
    `rel="noopener noreferrer"`, `aria-label="Send feedback"`, `data-tooltip="Report a problem or share an idea"`
    and no children; `label` adds `data-variant="label"` and the word "Feedback";
    `placement="left"` adds `data-tooltip-placement="left"`; an unknown `app` or a
    version that is not a release name is left out (only an unknown `app` throws); a passed `href`,
    `target`, `rel`, name or content changes nothing. Done in part by `test/react-links.test.mjs` (3.4.1).
    Relied on by: every app's top bar.
15. **A smaller CSS set.** A twin fixture with only `tokens`, `feedback-link` and
    `tooltip` draws the same bubble, with the hover fill and colour intact
    (`auth-subset.spec.ts` is the model). The base `a` rules are absent there.
16. **Forced colours in WebKit and on Windows.** Playwright emulates them in
    Chromium only, where the bubble reads `LinkText` as the spec proves. Look at it
    once in Edge with a high-contrast theme, and at real iOS Safari for a tap on
    the link inside a menu.
17. **The tooltip stays on screen at 390 px** for a link near each edge, with
    `placement="left"` or `"right"`. Today a centred tooltip clips there (see 12).
18. **Pixel parity with the help link** at hover and focus: the renders in the
    lane's report were compared by eye; a spec could compare the two glyphs' ink
    boxes (same width and centre within 0.5 px) at 0.74, 0.9, 1.15 and 1.6rem.
    The help link's ring is a constant 1 px; the bubble's stroke scales with the
    text size (1 px at 0.9rem), so the two drift apart at the large sizes.

## Release 3.4.1 (lane R1): checks done by hand that deserve a test

R1 ran these as scratch scripts; none became a test (no new test files in a release lane).

19. **The docs' links.** A node:test that walks `docs/**/*.md` (outside code fences and
    inline code), resolves every relative link against the file and every `#anchor`
    against the target's headings (GitHub's slug: lowercase, punctuation dropped, spaces
    to hyphens, `-1` for a repeat), and fails on a missing file or anchor. R1's script
    found 75 links and none broken. Relied on by: the docs rule in `docs/components/index.md`
    (a link check before every docs commit) and the demo's Docs view.
20. **The tarballs' contents.** A test that runs `pnpm pack --dry-run` (or reads
    `files` and the `exports` map) for both packages and asserts: `@starlove/ui` lists
    only `src/`, `README.md`, `LICENSE` and `package.json`; every `exports` target exists;
    `src/fonts/` holds exactly Hubot Sans Expanded and its licence; no path or CSS rule
    matches `/slant/i`; no `test`, `fixtures`, `renders` or `.png`. `@starlove/ui-react`
    lists only `dist/`, `README.md`, `LICENSE` and `package.json`. Relied on by: Bruce's
    publish step, which cannot be taken back. (`sky.js` still names Slant in one comment,
    line 698; the test would have to look at CSS and file names only, or that comment goes.)
21. **The kitchen sink's weight.** A budget test beside `gallery-weight.test.mjs`:
    `src/index.css` bundled and minified with esbuild (fonts and cursors external) stays
    under 44 KB gzipped (3.4.0: 42,115 bytes; 3.4.1: 43,429). Relied on by: any app that
    takes the root import, and `docs/packages/ui.md`'s "about 42 KB".
22. **A bare `select` without the chevron class.** The id-look spec covers
    `.select-chevron-field` only. A fixture with a plain `<select>` in both themes
    would prove the dark select now wears the input's chrome everywhere the input
    component loads (R1 found no bare `<select>` in the consuming apps' source, so
    no app shows the change today).

### sky-calib (3.4.1)

The lane changed `sky.js` (the ink read's strip and tolerance, 4% to 6% of the em) and
one bound in `sky.spec.ts`; every existing test it touched was broken by hand and went red
(the report has the mutants). Not written, because the lane's brief was to settle the five
known failures:

23. **The centring bound sits on the fault's own value.** `the letters fill the wordmark slot`
    asks `< 3` between the two insets; the metrics' fit alone gave exactly 3.0 at 390px in
    Chromium and 3.0 in WebKit's hubot case, so the bound separates the two fits by a tie.
    With the ink read working the insets differ by at most 1.0 in Chromium and 0.0 in WebKit
    (1440, 1024, 390, 320, both themes, 2026-11-22). Tighten the bound to `< 2` for the
    default face and keep `< 3` for the variable Hubot Sans at 125% (not measured at every
    width). Relied on by: the next change to the strip or the tolerance in `inkEdges`.
24. **The second pass ran.** Both fills in the stacked layout need 16 reads (STAR and SCAPE, two
    passes, four strips) and the one-line layout 8; the read count only sees a first pass
    that was refused (WebKit's cause), not a refused second pass (Chromium's: the reads are
    made before the check). Expose which passes were trusted (a `data-fit` on the slot, or
    a counter on the sky's instance) and assert both on a whole-pixel engine. Relied on by:
    the hero's centring in every engine that draws on whole pixels.
25. **A wide face on the probe at device scale 2.** `inkEdges` draws its scratch canvas in CSS
    pixels, while the front canvas draws at the device ratio, where whole-pixel advances land
    on half pixels: the two disagree differently than at scale 1. The ported specs run at
    scale 1 (software WebKit); one Chromium test at `deviceScaleFactor: 2` for the fills
    would show whether the read still agrees with what is drawn.
26. **The scrim's fade is counted in frames.** `the letters wait for the fonts` polls the scrim's
    alpha above 150 (`scrimIn` gains 0.05 a frame, so 16 frames at 74%): under a host that
    draws fewer than about 1.6 frames a second for the poll's ten seconds it reads 140. It
    passes alone in both engines. A sky-side signal that the scrim has finished (an attribute
    when `scrimIn` reaches 1) would let the test wait on it instead of on a value.
27. **biz's `sky.ts` has the same tolerance.** Slant measures within it, so biz's specs never saw
    it refuse, but any wider face a site sets for its hero will. A biz spec that sets a wide
    face (Hubot Sans Expanded) and asserts the read count and centring would carry the fix
    over once biz takes the new `inkEdges`.

### controls (3.4.1)

Written in the lane: `list-items.spec.ts` (data-disabled, sonner's close button, the shared rows,
the ring, pills at 4.5:1, the icon button) and the extended `select.spec.ts`. Still to write:

28. **A select inside a modal `<dialog>`.** The styled open list is in the top layer: open a
    `select` in a `showModal()` dialog in both engines and check the list sits over the dialog,
    isn't clipped by its overflow, and Escape closes the list before the dialog. Relied on by:
    Orbit's move dialog, which this work lets retire its custom dropdown.
29. **Keyboard through the open list.** Arrow keys move the highlighted option's keyboard-active
    row (the shared `--item-active-bg`), type-ahead jumps, Home/End; the ring stays on the chosen
    option and the highlight is a second, distinct mark. Relied on by: every select.
30. **Pills inside an open select, in both themes.** Options holding `.priority-pill` read 4.5:1 on
    `--surface-list`, at rest and highlighted (the menu's pills are measured; the picker's are
    only checked for their colours).
31. **Right to left list items.** The check column sits at the inline start and the ring and the
    mark mirror in `.context-menu`, `.menu-flyout` and the select's list.
32. **Pills where relative colour syntax is missing** (`oklch(from …)`, Safari before 18). The
    declaration drops and the pill inherits the row's ink: assert that fallback still reads 4.5:1
    on the pill's own tint (a `@supports not` stand-in via `page.route` on the CSS).
33. **The icon button's other states.** Forced colours (the border stays drawn), `disabled`,
    focus ring against a dark surface, and a `data-tooltip` icon button (the tooltip owns its
    `::after`, the ring stays off). Relied on by: Orbit's close and remove buttons.
34. **Sonner's collapsed stack and swipe.** The fixture shows an expanded stack; a collapsed one
    (`data-expanded="false"`, toasts layered) keeps the close button inside each toast, and a
    touch tap on the X closes in WebKit (a click listener is needed on the toast itself).
35. **`.menu-flyout-meta`, `.menu-flyout-copy` and the typeahead's empty row use `--muted`**,
    3.0:1 by day: not flagged by axe on the fixture, but under AA for text. Decide with the
    token (`--muted`) in the 3.5 look, then test each by contrast.
36. **An app's own select rules still win.** Orbit's `select.select-chevron-field { appearance: none;
    background-image: … }` (0,1,1) must keep its own chevron and the native list over the library's
    zero-specificity `base-select` rules, and show one chevron, not two. Fixture: a select with such
    a rule beside a bare one, in both engines. Relied on by: Orbit 2.0.3 on 3.4.1 until 2.0.4 deletes
    its four chevron styles.
37. **The chevron's vertical position by pixels.** The select spec asserts `align-items: center` and
    the input's height; a screenshot test that the painted chevron's centre sits at the field's
    middle (as the existing painted-chevron test measures its inset) would hold the picture, not the
    property. The after renders found the bug by sight (chevron at the top of a 4px-taller field).
38. **The closed field with a pill.** In `base-select` a select shows the chosen option's text, not
    its pill; a `<button><selectedcontent></selectedcontent></button>` child would show the pill but
    is outside this lane (the library would own a reset for `select > button`). If Bruce wants the
    closed field to wear the pill, write the fixture first: Chromium and WebKit draw it, Firefox
    drops the child.
39. **The demo lane's menus.** `ControlsLane.tsx` walks its rows with the arrow keys, Home and End
    (`walkRows`); a demo smoke test (arrow keys move focus over a menu's enabled rows, choosing a
    row moves the ring and the card's pill) would guard the sample apps copy from.
40. **The documented import block.** `docs/components/controls.md` lists the CSS an app needs for
    the select, rows, pills and toast without the root; prove the set with the empty-`index.css`
    stand-in (`references/browser-tests.md`, "Proving a smaller CSS set").
