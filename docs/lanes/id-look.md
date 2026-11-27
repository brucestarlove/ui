# Lane: the select under a strict CSP (branch `lane/id-look`)

Crea, for Aeva, from the account console's look run (ss-identity `design/id-look`, 2026-11-14). Bruce:
"if things need to be tweaked upstream to ss-ui we can do that". Branch from `origin/main` `e703ea3`
(3.4.1 work). No version bump, no push.

Baseline: `pnpm test` 195 pass.

## 2026-11-14

- **What was wrong.**
  - **No arrow under a strict CSP.** `.select-chevron-field` drew its chevron as an SVG `data:` URL.
    id.starscape.app and its admin serve `img-src 'self'`, which blocks it, so the select showed no
    arrow at all. `serve.mjs` allows `data:`, so no test here saw it.
  - **A faint chevron by day:** `#9ca3af`, about 2.3:1 on paper.
  - **By night the select didn't match the input beside it.** It had its own navy gradient fill and
    starlight edge, against the header's own rule that the input, select and textarea share one chrome.
- **The change** (`components/input.css`, `700f4cb`).
  - The chevron is two 1.5 px gradient strokes in `--select-chevron-color` (`var(--lede-color)` at
    zero specificity, `--ink` on hover), sized by the existing `--select-chevron-size` and
    `--select-chevron-pad-x`.
  - The dark select wears the input's chrome, which also lets the chevron be the only background
    image.
  - The options keep their navy list.
  - Forced colours (no gradient images) get the system's arrow back.
- **Tests.** `css-package.test.mjs` asserts no image in any select rule, the token, the two strokes,
  the forced-colours rule and no dark-only fill (196). `select.spec.ts` runs on
  `fixtures/select-strict.html`, which `serve.mjs` now serves under `img-src 'self'` (any
  `*-strict.html`). It checks that the page loads clean, that the select's fill, edge, radius and
  size equal the input's in both themes, the forced colours, that the chevron paints (pixels, CSP
  bypassed) and axe in both themes. Chromium and WebKit: 18 of 18.
  - **The bites:** a `data:` chevron fails on `CSP img-src: data`; the old dark fill fails the chrome
    test by night; the forced-colours rule removed fails its test.
  - WebKit's own `<select>` reports an inline style to any CSP, with the 3.4.1 CSS too; the spec
    allows that one message.
- **README:** a Select section with its four properties.
- **Before and after:** `select-before-after.png` (left 3.4.1 under `img-src 'self'`, right this lane;
  light above, dark below).

**Left for another lane:** `check.css` draws the checkbox tick and the indeterminate dash as `data:`
SVGs, and `input.css` draws the search magnifier as one: under `img-src 'self'` a ticked box is an
empty fill. The account app draws its tick with a `::before` (border-right and border-bottom, rotated);
the library port has the pop animation and both dark selectors to carry. ss-ui's dark `--line`
(10% white) is the inputs' edge, under the 3:1 a field's edge needs (WCAG 1.4.11; starscape.biz uses
42%). That is a token every app would show, so it's Bruce's call.

**Release:** nothing reaches an app until Bruce numbers a release and it is published. Then every app
with a dark select sees it match its inputs, so it waits for his yes.
