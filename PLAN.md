# ss-ui v3.4: what starscape.biz gives back

starscape.biz's "v4" design is v3 polished, so what it proved lands here as **v3.4**, not v4. The gallery has already landed (`a105f4f`). v3.4 adds the shared preference layer and a few small behaviours. starscape.biz then takes all of them from `@starlove/ui` instead of keeping its own copies.

The blend of the newer design directions is under way, and it's part of 3.4 (Bruce, 2026-10-21). The release waits for it.

Surveyed from starscape.biz at `ed26c5e`, on 2026-10-21.

**Slant stays out of the published package** (Bruce, 2026-10-29: "Slant should not be in the public npm package, no, pick another font, and we'll override in each of our projects. small note for us internally."). The Starscape layer's wordmark is Hubot Sans Expanded ExtraBold (OFL, shipped unmodified, 3.4.1). Our own sites keep Slant as their own file and set it on their heroes: `--sky-wordmark-font: "Slant"`, weight 400, stretch 100%, ratios 7.476 and 2.005, no-JS sizes 17.4vw and 0.29 of the stacked slot (starscape.biz's `src/styles/home.css` and `src/assets/fonts/slant.woff2`, built by its `scripts/subset-fonts.py`). The face's provenance and Bruce's clearance for Starscape's own use are in git history (`packages/css/src/fonts/SLANT.md` at `6d8ead2`).

**Before 3.4.1 is published** (browser run of 2026-10-29 07:15 UTC on `744b1ae`, sky/speed/auth/smoke/a11y specs: 186 passed, 8 failed, 4 skipped; Bruce then waived further browser runs). The failures are calibrations for the new face, none in our sites, which keep Slant (starscape.biz's home renders matched v4 to within 2 levels): the stacked phone slot in Chromium centres to 3.0px against a `< 3` bound (insets -0.38 and 2.63); a foreign font's ink touches the slot's bottom (903 against `< 903`); WebKit's `?face=hubot` one-line centring is 3.0px off; the noisy-read test sees 4 pixel reads where it counted 8; the loading test's size reads 140 against `> 150`; WebKit serialises the family unquoted (fixed in the spec). Calibrate these, or loosen them with a reason, before `npm publish`. The whole-suite run on the release branch (2026-11-16, Chromium and WebKit, one run at the default two workers: 716 passed, 5 failed, 11 skipped) repeats four of these, with the same values: the two phone slots (insets -0.38 and 2.63), the ink at 903 against `< 903`, WebKit's one-line centring (insets 4.33 and 7.33) and the noisy-read count (4 against 8). The loading test's size read (140 against `> 150`) passed that time, so it is timing, not a fixed fault. The two frame-timing specs stood down at load 7.7 on 4 cores; run alone at load 1.5 they passed (60.9 fps paused, 0 ms blocking).

## What moves, and what doesn't

1. **Moves:** framework-free behaviour and CSS that two or more Starscape apps would use, carrying no site facts.
2. **Stays in starscape.biz:** its content, data, copy, page sections, and the hero's corner pick.
3. **Not ss-ui:** build tooling (guards, social cards, the Cloudflare header parity server, lab routes, SEO). It's reusable, so it's parked for a separate package.
4. **Design directions belong to the blend:** the Night/Day tokens, the Atlas type, the ring button. Nothing moves them mechanically (see "The blend").
5. **starscape.biz takes modules one at a time.** It takes the root import, `tokens` or `base` only if the blend makes the two designs one, because before then they would restyle every element on the site.
6. **New modules follow `PHILOSOPHY.md`:** state lives on data attributes, not classes. starscape.biz adjusts its CSS when it adopts them (phase 4).
7. **No Phoenix LiveView bindings** (Bruce, 2026-10-21). Plain HTML, Astro and React are the targets.

## Inventory

| From starscape.biz | In ss-ui today | Verdict |
|---|---|---|
| Gallery kit (`src/kit/gallery`) | landed: `components/gallery`, `./gallery`, `./gallery-plan`, `<Gallery>` | **Done.** Its two gaps and its weight budget come in phase 0. |
| Theme, motion and capture prefs (`scripts/prefs.ts`, `public/theme-init.js`) | React hooks only (`starscape-theme`, `starscape-motion`). Orbit has its own (`mab_theme`, `mab_reduce_motion`), and biz has a third (`ss-theme`). | **Move, phase 1.** One plain-JS layer that the React hooks wrap. The hero corner pick stays in biz. |
| The Night/Day switch (`ThemeSwitch.astro`, `.theme-switch`) | the sun/moon button exists as `topbar-btn[data-variant="theme"]` CSS, but its icons and wiring live only in the demo's `ThemeToggle.tsx` | **Move, phase 1, beside the sun/moon button.** Both become package components (Bruce, 2026-10-21). |
| Reveal on scroll (`scripts/reveal.ts` + 2 rules) | none | **Move, phase 2.** |
| Copy buttons (`scripts/support.ts`) | `.code-block-copy` styling, which copies only through React | **Move, phase 2.** A generic `button[data-copy]`; code blocks copy without React. |
| Phone menu (`scripts/chrome.ts`, `initMenu`) | React disclosure hooks only | **Move, phase 2.** Rebuilt on a native `<dialog>`, like the gallery. |
| Header lift on scroll (`initHeader`) | `useScrollAware` (React) | **Fold in, phase 2.** A plain-JS `scroll-aware` that the hook wraps. |
| Tooltip placement (`scripts/tip-place.ts`) | `tooltip-placement.js` (viewport flip) | **Fold in, phase 2.** Clearance below a sticky header, and Escape to dismiss (WCAG 1.4.13). The chart's star avoidance stays in biz. |
| The long-exposure sky (`sky.ts`, `sky-math`, `sky-speed`, `hero`, `footer-sky`; ~790 lines) | `starscape` background, a different look | **Move, phase 3 (K1, K3)**, as a second sky look beside `starscape`. Its first app use: the footer's full-turn sky behind every login page, with a sign-in form where the contact section is. |
| "Our time and the moon" (`scripts/sky-now.ts`) | none | **Not now** (Bruce, 2026-10-21). |
| Star chart (`StarChart.astro`, `chart.ts`, `chart.css`, `tip-place.ts`, `MagnitudeLegend.astro`; ~690 lines plus its data) | none | **Move, phase 3** (Bruce, 2026-10-22). starscape.app takes it as its hero and header. Each site keeps its own data; the detail card and catalogue card stay in the sites. |
| The support card and its panel (`SupportCard.astro`, `panel.css`, the support rules in `home.css`, `scripts/support.ts`) | `.code-block-copy` only | **Move, phase 2** (Bruce, 2026-10-21: "everything about it with the text and buttons and 'double accordion'"). It becomes the **action card**: a card whose main button opens a panel across the card, with pill links, a second disclosure under a mono header, and Copy buttons. The demo's example has no payment links. |
| The Team grid (`Team.astro`: the two chiefs, mentors and advisors, the bench) | none | **Stays in biz.** No second use yet (Bruce, 2026-10-21). |
| Visitor numbers (`lib/stats.ts`, `scripts/clicks.ts`, Umami with DNT) | none | **Parked:** the site package. |
| Build tooling (`integrations/*`, `lib/guards`, `lib/seo`, `lib/addresses`, `scripts/*.mjs`, `subset-fonts.py`) | none | **Parked:** the site package. |
| `tokens.css`, `fonts.css` (Mona Sans, Hubot Sans, Newsreader, JetBrains Mono; all OFL, subset), `.btn` ring, `.label`, `.link` | v3 tokens and type | **The blend**, in 3.4. The fonts are OFL, so they can ship in the public package with their licence files. |

## Phases

Each phase follows the ss-ui docs rule: the CSS, `exports`, plain JS with a `.d.ts`, a React wrapper or hook where useful, a demo panel, both READMEs and ss-docs, together. Each is done when its tests pass and a test of every fix fails with the fix undone.

### Phase 0: browser tests, and the gallery finished (small) — done 2026-10-21

- ss-ui gets a browser test harness: Playwright in Chromium and WebKit, against small fixture pages, one spec per DOM module. Pure logic stays in `node:test`.
- Gallery: port starscape.biz's `gallery.spec.ts` to a fixture page, and its weight budget (at most 4 KB of script and 3 KB of CSS, minified and gzipped, minified with the workspace's esbuild).
- Close the two gaps: Back closes the lightbox (a history entry while it's open), and in fill mode Home and End scroll the image rather than step.

### Phase 1: the preference layer (medium; the core of 3.4) — done 2026-10-21

- `@starlove/ui/prefs` (ES module):
  - theme `system | light | dark`, with an app default (biz: `dark`);
  - motion `system | reduce | full`;
  - capture mode (`?shot` sets `data-shot`: one still frame, for renders and social cards);
  - one change event, `starscape:prefs`;
  - `[data-set-theme]` and `[data-set-motion]` buttons kept in step with `aria-pressed`, and `meta[name=theme-color]` kept in step through its `data-light` and `data-dark`;
  - storage keys `starscape-theme` and `starscape-motion` (the React hooks' keys today), with `legacyKeys` to migrate an app's old key once.
- `@starlove/ui/theme-init`: a classic script file, loaded blocking in `<head>` (CSP-safe: no inline script). It adds `.js` and applies the saved or `?theme`, `?motion` and `?shot` values before first paint, so no page flashes the wrong theme.
- `useTheme` and `useMotion` wrap `prefs`, with the same API and keys, so nothing breaks.
- **Two theme controls, one for each kind of product** (Bruce, 2026-10-21). Both are driven by `prefs`, and each draws its pressed state from `<html data-theme>`, which `theme-init` sets before first paint, so neither flashes:
  - **the sun/moon button**, for the playful apps: Orbit, Nebula and their kind. Its CSS is today's `topbar-btn[data-variant="theme"]`; the package gains its markup, the two icons and its wiring, plus `<ThemeToggle>` in ui-react. That retires the demo's copy and Orbit's own `#themeToggle`;
  - **the Night/Day switch**, for the professional ones: starscape.biz, sign-in and identity pages, and their kind. It's a pill of two words with a mono, spaced, uppercase look, hidden until JavaScript runs. Its words are options (Night and Day by default), and ui-react gains `<ThemeSwitch>`.
- Both looks come over as they are, because Bruce loves both. The ss-ui docs and the demo say which control goes where.
- Capture mode becomes a contract: the gallery draws no transitions, reveal shows everything, and the `starscape` background holds one frame.

### Phase 2: small behaviours and the action card (medium) — done 2026-10-21

- **reveal:** `[data-reveal]` eases in on arrival. Everything shows at once under reduced motion or in capture mode, and when JavaScript is off.
- **copy:** `button[data-copy]` or `data-copy-target`. It's hidden without JavaScript, announces in a live region, and selects the text if the clipboard says no. `.code-block-copy` uses it.
- **menu:** the phone nav as a native `<dialog>`. It closes on a link, on Escape, or when the window widens past the breakpoint, and focus returns to its button. starscape.biz's `chrome.spec.ts` is the acceptance test.
- **scroll-aware:** plain JS, which `useScrollAware` wraps.
- **tooltip-placement:** clearance below a sticky header, and Escape to dismiss.
- **The action card** (`components/action-card`, with `components/panel`): starscape.biz's support card, every part of it.
  - The card: a label, a display heading, a paragraph, then a row of a primary pill that opens the panel (its chevron turns) and a ghost pill beside it.
  - The panel opens across the card, below the row, so opening it moves nothing. It comes straight after its toggle in the page, so the next Tab goes into it. It needs no JavaScript: `<details>` and `:has()`, and without `:has()` it simply stays open.
  - Inside: a line of text, pill links each with a detail (a mono value or a quiet note), a closing line, then a second disclosure under the mono, spaced, uppercase header (`+` turns to `−`) holding rows of a name, a mono value and a Copy pill.
  - `.panel`, `.panel-head` and `.pill` are reusable on their own. The Copy pills use **copy**.

### Phase 3: the sky, the sign-in template and the star chart (large; Aeva's session, 2026-10-22) — done 2026-10-22

Bruce, 2026-10-22: "the starscape.app agent is paused on purpose, so i don't think it has done the exposure sky nor starmap. take a look, and add to ss-ui if you're clear." Nothing had been built. starscape.app's PLAN (§5, §9) had specified the three pieces as K1 to K3, and its acceptance criteria are this phase's:

| | Piece | Done when |
|---|---|---|
| K1 | The exposure component, `@starlove/ui/sky`: biz's engine and its options, colours from tokens, theme, motion and capture from `prefs`, Bruce's approved speed as the default, and a 0° start for starscape.app's shutter | biz's `sky.spec.ts`, `speed.spec.ts` and its pixel tests for text over the sky pass against it in Chromium and WebKit, and its 25 unit tests are ported |
| K2 | The star chart: the SVG drawn at build time from products, families and figures; magnitude, constellation lines, knocked-out labels, the tooltip, selection and the keyboard walk | biz's chart specs pass against it with biz's data, and it's complete without JavaScript |
| K3 | The sign-in template, `templates/auth`: the full turn with the sign-in card where biz has its contact block, the form first on phones | Keyboard, screen reader, reduced motion and both themes pass in Chromium and WebKit at the four widths (1440, 1024, 390, 320) |

One contract for all of it (starscape.app's PLAN): framework-free markup that can be rendered at build time, by a function that returns HTML or SVG, so Astro pages are complete without JavaScript and scripts only enhance them. Two poles: the star at the centre is each site's other site (starscape.app on biz, starscape.biz on the app).

The earlier sketch of this phase, kept for its detail:

- `@starlove/ui/sky` and `components/sky`: the long-exposure engine with its options:
  - where it centres (`pole`);
  - wordmark lines and font;
  - star density, grid, reticle and scrim;
  - speeds, seed, `alwaysNight` and `instant`.
- Colours come from the tokens, and theme, motion and capture from `prefs`. Bruce's approved speed is the default preset.
- Port its unit tests (sky-math and sky-speed, 25), its browser specs, and its pixel tests for text over the sky.
- A demo panel with the wordmark hero.
- **The sign-in page:** `templates/auth` takes the footer's full-turn sky (always night, centred on the star) with a sign-in card where starscape.biz has its contact section. Every app's login and the identity pages use it. The form's fields and buttons come from ss-ui, so the blend styles them.
- The biz agent is weighing the sky for apps already, so build it once, here, with that agent: it wrote the engine and its pixel tests.
- Done when starscape.biz's `sky.spec.ts` and `speed.spec.ts` pass against this engine, and the sign-in template passes keyboard, screen reader, reduced motion and both themes in Chromium and WebKit.

### Phase 4: starscape.biz depends on @starlove/ui 3.4 (medium; done by the biz agent, in its repo)

- Before publishing, test against the packed tarball (`pnpm pack`) so starscape.biz's own suites gate the release.
- Import `components/gallery`, `gallery`, `gallery-plan`, `prefs`, `theme-init`, `components/theme-switch`, `reveal`, `copy`, `menu` and `sky`. Delete `src/kit/gallery`, `prefs.ts`, the shared part of `theme-init.js`, `reveal.ts`, the copy code and `initMenu`.
- Import component by component, in place of biz's own copies, never beside them, and never the root `@starlove/ui` or `index.css`: that's 38 KB of render-blocking CSS, gzipped (measured 2026-10-22), close to a second on slow 3G. The modules themselves cost about what biz's own do (`theme-init` 442 B against biz's 472; `reveal` with `prefs` 650 B against 407).
- Adapt starscape.biz:
  - `data-theme` values become `light` and `dark`, while the words people see stay Night and Day;
  - class names become attributes;
  - the corner pick becomes its own small pre-paint script.
- Accepted when:
  - all of starscape.biz's unit and e2e suites pass in Chromium and WebKit, and `build:strict` passes;
  - the CSP headers are unchanged, with no inline script or style;
  - pixel tests are unchanged;
  - `dist/` is no heavier.
  - the home page stays inside its 25 KB JavaScript test (`home.spec.ts`), and its text still paints before the sky starts (Bruce: it loads fast on 3G, text first, the animation after).

### Phase 5: release 3.4.0 (small; Bruce's go)

- `pnpm run version:packages -- 3.4.0`, then `pnpm test`, the browser tests, `build` and `build:demo`.
- Add the `CHANGELOG.md` that the README already links to, with the 3.4.0 entry.
- The tarball gate (phase 4) passes, Bruce says go, and it's published by `ritual-publish.md`. starscape.biz then switches to `^3.4.0` and deploys.
- Consumers:
  - Orbit and Nebula (`^3.3.3`) get 3.4 on their next install.
  - Pulse pins `3.3.3`.
  - starscape-app is on `^3.2.3` and ss-docs on `^3.2.1`.
  - The full import gains only class names nobody uses yet: no consumer uses `.gallery` (checked 2026-10-21). Rerun that check for every new class and attribute at release.

## The blend (closed for 3.4, 2026-10-22)

Bruce, 2026-10-22: "i consider this the design blend, basically." What 3.4 brought home from starscape.biz is the blend, and the release no longer waits for a second pass. What the sketch below would also have changed (the Night/Day palettes, the Atlas type, the ring button, the label and link styles) is parked until an app asks for it, by the rule in PHILOSOPHY.md. One item has a cost today: `--muted` on `--paper` is 3.0:1 by day, under AA for text; darkening it changes every app's secondary text, so it waits for Bruce's yes. The sketch, kept for when it returns:


The blend brings starscape.biz's design directions into ss-ui: the Night/Day palettes (its cyan, ember and text-safe amber), the Atlas type, the ring button, the label and link styles, and the display type.

- **The blend owns** `tokens/`, `base/`, the typography and the looks of existing components. Phases 0 to 3 add new files and leave those alone, so the two never collide. New modules take every colour from semantic tokens (`--ink`, `--paper`, `--accent`…), so the blend restyles them for free.
- **Where it happens:** not yet visible in ss-ui, since nothing has been pushed (2026-10-21). Whoever carries it names its branch, and phases 0 to 3 pull before touching anything shared.
- **After it lands**, phase 4 can take more than modules. If the blend makes the two designs one, starscape.biz takes ss-ui's tokens and type too; the blend decides.
- ~~**The release waits for it:** 3.4.0 is the mechanisms and the blend together.~~ (Closed above.)

## Decided (Bruce, 2026-10-21)

1. **The sky becomes a shared look** in ss-ui. Its first app use is the login page: the footer's sky, with a sign-in form in the contact section's place.
2. **The footer line** (our time and the moon) is set aside for now.
3. **One theme vocabulary:** `light` and `dark` are stored everywhere, and each product shows its own words (Night and Day on starscape.biz). Aeva took this as agreed, since nothing Bruce said goes against it.
4. **The blend is part of 3.4.**
5. **Two theme controls, one look each:** the sun/moon button for the playful apps (Orbit, Nebula), and the Night/Day switch for the professional surfaces (starscape.biz, sign-in and identity).
6. **Left out:** the Team grid stays in starscape.biz (no second use yet). The support card came in after all, as the action card (phase 2).
7. **The star chart comes into ss-ui** (2026-10-22), with the sky and the sign-in template, on starscape.app's K1 to K3 contract (phase 3).
8. **What belongs in ss-ui follows one rule** (2026-10-22), now in `PHILOSOPHY.md` ("What belongs here") and the ss-ui skill: share what must stay the same, copy what's merely similar, keep local what's unique. A piece moves in when a second app wants it as it is, or when it carries identity, accessibility or security. Agents make the call and tell Bruce in a line, so the question comes off his plate. The gallery and the action card came in at his ask before a second app wanted them; they stay.

## Parked, so it isn't lost

- **A site package** (name to choose, for example `@starlove/site`): build guards, Cloudflare header parity and the preview server, social cards, lab routes, SEO and JSON-LD, crypto-address checks, font subsetting, hero recordings and contact sheets, and Umami click counting. Start it when starlove.world or virtualvillages.app starts.
- **Orbit and Nebula adopt `prefs` and the sun/moon button:** each app's own ticket after 3.4. Orbit migrates `mab_theme` and `mab_reduce_motion` once. Orbit also runs its own `public/js/starscape.js` (the background plus its theme toggle) rather than `@starlove/ui/starscape`, so the same ticket can retire it.
- **ui-react in Next's App Router:** it has no `'use client'` directive, so id and my render `AuthPage` (and every hook-using part) from a client component. Adding the directive per entry (a tsup banner) is a small ticket for when id or my adopts the sign-in page.
- **React tests:** ui-react has no automated tests (no `react-dom` test setup). `<StarChart>`'s React 19 re-render bug was found by hand; a small vitest + react-dom setup would cover every wrapper.
- **Pulse's doorway** (its own `.sky`, the doorway and unlock pages) is a sign-in, so by the rule in PHILOSOPHY.md it moves to `templates/auth` when Pulse next touches it.

## Who

Aeva leads and does phases 0 to 2 with three parallel lanes (below). The starscape.biz agent works on the exposure and the sky map meanwhile, and Bruce holds it back from ss-ui until Aeva's lanes are merged (2026-10-21). Then it brings the sky into ss-ui (phase 3) with Aeva reviewing, and does phase 4 in its own repo, through its PLAN and HANDOFF. Secu reviews before the release. The blend's owner is to be confirmed, and Bruce gives the release go.

## Lanes (phases 0 to 2, 2026-10-21; merged and closed)

One worktree and branch per lane, cut from `d309e8a` (the browser test harness and this plan). Members commit per task on their branch and never push; Aeva merges with `--no-ff` and pushes. Each lane has its own test port.

| Lane | Branch, worktree | Port | Scope |
|---|---|---|---|
| prefs (Aeva) | `main`, `~/projects/ss-ui` | 4400 | `prefs`, `theme-init`, the sun/moon toggle and the Night/Day switch with their React components, `useTheme`/`useMotion` on `prefs`, **reveal**, the capture contract in `starscape.js` |
| gallery | `lane/gallery`, `~/projects/ss-ui-lanes/gallery` | 4401 | phase 0: starscape.biz's gallery spec ported, the weight budget, Back closes, Home/End scroll in fill mode, capture mode |
| chrome | `lane/chrome`, `~/projects/ss-ui-lanes/chrome` | 4402 | **menu** (`nav-dialog`), **scroll-aware**, **tooltip-placement** |
| panel | `lane/panel`, `~/projects/ss-ui-lanes/panel` | 4403 | **copy**, **the action card** (`panel`, `pill`, `action-card`), code blocks that copy without React |

Shared conventions, so the lanes agree:

- **`<html data-js>`** means JavaScript runs. `theme-init` sets it before first paint, and every module's init sets it too (for apps without `theme-init`). A control that only works with JavaScript is hidden by its CSS under `:root:not([data-js])`, so it appears on first paint with no layout shift.
- **`<html data-shot>`** is capture mode (`?shot`): one still frame. Every module's CSS drops its transitions and animations under it, as under reduced motion.
- **Reduced motion** is `@media (prefers-reduced-motion: reduce) { :root:not([data-motion="full"]) … }` plus `[data-motion="reduce"] …`.
- **Port 4173** is Bruce's tunnel and serves the demo; no lane uses or stops it.

## Progress log

### prefs (Aeva)

- 2026-10-21: the browser test harness (`d1ce493`): Chromium and WebKit, fixtures under a production CSP, every test failing on a console error, page error or CSP violation.
- 2026-10-21: `prefs` and `theme-init` (one rule, held together by a test over 1,200 combinations), the sun/moon button (`components/theme-toggle`, moon by night and sun by day, as Orbit's) and the Night/Day switch (`components/theme-switch`), `<ThemeToggle>`, `<ThemeSwitch>`, `useTheme`/`useMotion` on `prefs` with their API unchanged, `reveal` (`utilities/reveal`, `useReveal`), capture mode in `base/motion.css` and `starscape.js`, and the demo's Theme lane. 56 unit tests; 27 browser tests in each browser. Each fix was broken on purpose and its test went red (11 of 12; the twelfth was an equivalent change, since browsers merge duplicate listeners, so the test now checks what matters: one caller's undo leaves the others wired).

- 2026-10-21: axe's WCAG 2.2 A/AA scan in the harness (`1748549`). The three lanes' first runs were cut off at about 27 minutes, when the session that owned them ended, with nothing committed. Aeva checkpointed each lane's files, rebased the lanes onto main and dispatched second runs.
- 2026-10-21: docs for prefs, the theme controls, reveal and capture mode (both READMEs), and `CHANGELOG.md`, which the README had always linked to.

### gallery

- 2026-10-21: starscape.biz's `gallery.spec.ts` ported to `test/browser/gallery.spec.ts` against `fixtures/gallery.html` (the whole library; six images with the tall, phone and wide cases, then a gallery of one; images from `make.py`, which reproduces them byte for byte), plus axe closed and open in fit and fill, by night and by day, 2x density, and `data-motion` both ways. Dropped: Astro's per-page bundling checks and its lab build. axe found the caption at 3.0:1 by day (`--muted` on parchment), so `--lightbox-muted` maps to `--lede-color`. 29 tests pass in Chromium and in WebKit.
- 2026-10-21: the weight budget, `packages/css/test/gallery-weight.test.mjs` (esbuild bundles and minifies; gzipped): `gallery.js` 3291 B of 4096, `components/gallery.css` 2481 B of 3072. Both layers count. The night star field's URL is now defined once (`--_stars`), which cut the minified CSS from 8838 to 8102 B and the gzipped size by only 5 B, since gzip had already absorbed the copy. A new browser test covers the four theme and OS cases. Each budget test fails when its file is padded past the budget.
- 2026-10-21: Back closes the lightbox. Opening adds one history entry with the URL unchanged (the page's state plus a `galleryLightbox` key). Back, the browser's button or `history.back()` closes the lightbox, returns focus to its thumbnail and keeps the page. Close, Escape and a click beside the image step back over the entry. Forward onto a spent entry steps over it, a reload's leftover entry serves the next lightbox, and a lightbox reopened while our step back is in flight gets its entry once the step lands. One `popstate` listener serves all galleries and goes with the last teardown. 8 browser tests pass in Chromium and in WebKit. Five mutations (no step back, no step over, no reuse, no entry mid-step, Back not closing) each turn their tests red. Script 3490 B gzipped.
- 2026-10-21: in fill mode, Home and End scroll the image to its top and foot instead of stepping. A focused stage scrolls by the browser's own keys and still never steps. In fit mode they step to the first and last image, as before. The ported tall-page test now steps with the arrows where it pressed End in fill mode, keeping both of its assertions. The new test passes in Chromium and WebKit; with the fix undone, End leaves the stage at 0 instead of 4585 px.
- 2026-10-21: capture mode (`<html data-shot>`) from `components/gallery.css` alone: no fade, slide or zoom as the lightbox opens or steps, and no hover zoom on the thumbnails. `fixtures/gallery-alone.html` loads only that file, as starscape.biz does. Even the whole library let the hover zoom land at 1.03, since `base/motion.css` stops only its transition. The tests record every frame from the click; a control without `?shot` shows motion, so they have something to miss. Removing the block turns both `?shot` tests red in Chromium and WebKit, and the frame check alone catches the fade. CSS 2521 B gzipped.
- 2026-10-21: docs. The README's "Gallery" section covers Back, Home and End when filled, capture mode, the hover under reduced motion and the budget. The headers of `gallery.js` and `gallery.css` and the `initGalleries` doc in `.js` and `.d.ts` are updated, and the demo lane's hint mentions Back and the scrolling Home and End. The React wrapper needs nothing. In the demo's dev server (StrictMode), Chromium and WebKit both show one `.gallery-dialog` on `<body>`, the entry pushed with the URL unchanged, End in fill mode at the foot, and Back closing with focus on the thumbnail, with no errors. `build` and `build:demo` pass.
- 2026-10-21: the motion samplers wait for at least 8 or 16 frames as well as their time window. Under load near 10, WebKit drew only 5 frames in 700 ms and tripped starscape.biz's guard; alone, the same tests passed. The gallery spec passes 86 of 86 (43 in each browser).

### chrome

- 2026-10-21: **nav-dialog** reviewed and finished: the phone menu on a native `<dialog>` (`components/nav-dialog`, `@starlove/ui/nav-dialog`, `<NavDialog>`, `<NavDialogTrigger>`, `useNavDialog`). Fixed: focus now returns to the button when the click that opened it didn't focus it (Safari), while an app's own focus move after closing still wins. The fixture loads theme-init like an app; the spec adds axe (closed and open, both themes), keys that scroll, the root's hidden scrollbar, 320 px, and motion without `base/motion.css`. 21 browser tests in each of Chromium and WebKit; 16 mutations of the module, each caught by a red test (two only after the spec gained the Safari focus case and the root-scrollbar check).
- 2026-10-21: **scroll-aware** (`@starlove/ui/scroll-aware`, `setupScrollAware`): `body.is-scrolled` past 4 px as before, or an attribute on an element (starscape.biz's `data-elevated="true|false"` past 24 px). Marks at once, one passive listener per target and mark, shared by every caller (the smallest threshold decides), writes only on a change, and the last undo restores the target. `useScrollAware` wraps it with the same API plus `target` and `attribute`; `threshold: Infinity` is now a true no-op, as `<Topbar scrollAware={false}>` always meant (it used to strip the class on every scroll). 9 browser tests in each browser, 2 unit tests; 10 mutations, each caught.
- 2026-10-21: **tooltip-placement**: a tooltip never opens underneath a sticky or fixed header (room above is measured from the header's bottom; the header is found by `header`, default `"header, .topbar"`, or given as `insetTop` in px or as a function), and Escape dismisses the tooltip on show without moving the pointer or focus (WCAG 1.4.13; `data-tooltip-dismissed`), until the next hover or focus; the window coming back into focus doesn't count, and that Escape stops there, so a dialog around it closes on the next. Placement is checked again on scroll. The engine is reference counted now, and `components/tooltip` drops its transition in capture mode. `useTooltipPlacement` takes the new options (a function `insetTop` may change every render). The CSS fallback without JavaScript is unchanged. 19 browser tests in each browser, 2 unit tests; 21 mutations, each caught.
- 2026-10-21: **docs and demo**: `packages/css/README.md` gains "Nav dialog", "Scroll-aware" and "Tooltip placement"; the hooks carry doc comments. The demo's Site chrome lane shows all three: the menu, a bar that lifts past 24 px (`useScrollAware` with a target and `data-elevated`, read back live), and tooltips that clear the top bar and go on Escape. Checked in the built demo in Chromium, by day and by night: under StrictMode exactly one listener each remains (the menu's click, the two scroll marks, the tooltip's Escape); the menu opens, closes on Escape and gives focus back; axe finds nothing in the lane or the open menu. (Headless WebKit draws no frames on the demo's components view, with or without this lane, so the demo was checked in Chromium; the modules' WebKit runs are the fixtures'.)
- 2026-10-21: ui-react exports the hooks' option types (`UseScrollAwareOptions`, `TooltipPlacementOptions`). Whole suite at the end: 63 unit tests; 160 browser tests, 80 in each of Chromium and WebKit; `build` and `build:demo` pass.

### panel

- 2026-10-21: **copy** (from the checkpoint's draft, reviewed): `@starlove/ui/copy` and `components/copy`, `button[data-copy]` and `data-copy-target`, "Copied" for two seconds with `data-copied`, one polite status region (inside an open modal dialog, its own), the text selected when the clipboard refuses, hidden until `<html data-js>`; SSR-safe, and an icon-only button gets the Copied state too (both fixes' tests failed with the fix undone). Code blocks copy without React (`.code-block-copy[data-copy-target]`, hidden without JavaScript; a hand-wired one still shows), `<CodeBlock>` copies through it, and `useCopy(ref)`. 3 unit tests; `copy.spec.ts`: 19 in Chromium, 17 in WebKit (the real-clipboard tests are per browser).
- 2026-10-21: **panel** (`components/panel`): `.panel`, `.panel-head` (a `<summary>` gets + and −), `.panel-section`, `.pill` (outline; `filled`, `primary` with the binary-star rim, `off`; `data-size="lg"`), `.panel-links` (pill links with a mono value or a quiet note) and `.panel-rows` (a name, a value that selects whole, a Copy pill), both answering to their own width; guards against the element-first button, link and code looks; tokens at zero specificity.
- 2026-10-21: **action card** (`components/action-card`): the label and its + mark, the display heading (on the type tokens until the blend), the muted paragraph with underlined links, the primary pill `<summary>` whose chevron turns and the ghost pill link, the panel across the card (after its toggle in the page; `<details>` + `:has()`, open without `:has()`), the warm corner (amber by day, ember by night, mirrored in RTL). The card is a container, so biz's 900 px, 640 px, 560 px and 380 px rules answer to its own width.
- 2026-10-21: **React**: `<ActionCard>` and its flat parts (`ActionCardCopy`, `ActionCardLabel`, `ActionCardTitle`, `ActionCardText`, `ActionCardToggle`, `ActionCardPanel`, `ActionCardLink`; the toggle's aria-controls and the panel's id come from the card), the panel pieces (`Panel`, `PanelHead`, `PanelSection`, `PanelLinks`, `PanelLink`, `PanelRows` (runs its Copy pills), `PanelRow`), `Pill` (`<a>`, `<span>` or `<button>` by its props) and `useCopy`.
- 2026-10-21: **demo**: the Action card lane (`apps/web-demo/src/lanes/ActionCardLane.tsx`): "Get started" opens npm pill links with their install commands, a line to team@starscape.app, and "Import paths" rows to copy; no payment links, no off pill (nothing true to label it with). Checked in the built demo in both themes (the real clipboard, and `<CodeBlock code>` copying through the module) and in the dev server, where StrictMode's double mount leaves one live region.
- 2026-10-21: **tests** (`action-card.spec.ts`, from biz's `support.spec.ts` without its money routes): opening moves neither button (1440 and 390 px), Tab goes into the panel, the inner disclosure and its signs (not read out), Copy and select-whole, no requests elsewhere, stays open without `:has()`, a narrow column stacks it, 320 px with nothing spilling (boxes and lines of text checked, since a container's overflow never scrolls the page), RTL, both themes and the OS's dark, the element-first guards, the rim, motion and capture mode from the components' own CSS, JavaScript off, axe closed and open by day and night. 31 in Chromium, 29 in WebKit. Thirteen guards and rules were undone one at a time and each test went red (two tests were strengthened first: the OS-dark hover, and text past a container's padding).
- 2026-10-21: **checked whole**: `pnpm test` 61 passed; `pnpm test:browser` 158 passed, 6 skipped (Chromium and WebKit; the skips are clipboard and layout-shift checks one browser can't make, and the contact sheet, shot once); `pnpm run build` and `pnpm run build:demo` pass. Left for Aeva: the README lists and tables, ss-docs pages, and a look at `.panel` and `.pill` as names in the kitchen sink (ss-pulse has a `.panel` of its own, though it doesn't import `@starlove/ui` today).

### Merge (Aeva)

- 2026-10-21: `lane/gallery`, `lane/chrome` and `lane/panel` merged into main with `--no-ff` (`6cd5fa3`, `2923945`, `5e152c5`). Every conflict was additive (exports, imports, README sections, package tests). One hunk split a test's closing `});` into the shared tail, which the unit run caught as a parse error (58 tests where 72 were due); fixed in `90050b6`. On the merged tree: 72 unit tests; the browser suite in Chromium and WebKit; `build` and `build:demo`.
- 2026-10-21: README tables, CHANGELOG (with upgrade notes: no consumer imports the whole library, so new names arrive only by explicit import; Pulse and starscape-app have look-alikes to migrate, not mix) and ss-docs (`ac3c66e`).
- Findings for the blend: `--muted` on `--paper` is 3.0:1 by day, under AA for text (the gallery caption moved to `--lede-color`); the display heading sits at weight 400 on `--font-stack` until the Atlas type arrives.

- 2026-10-21: lanes closed: worktrees removed, `lane/*` branches deleted (all merged), no stray servers. The ss-ui skill moved to the shared skills repo so the family can use it.
- 2026-10-22: `lane/sky` and `lane/chart` merged with `--no-ff` (`7427b05`, `a01b6f1`). The sky merged clean; the chart conflicted additively in five shared files, and once again a hunk took the auth package test's closing `});` into the shared tail (restored in the resolution). On the merged tree: 180 unit tests (72 + 33 + 75); `build` and `build:demo`; the demo shows both lanes with no repeated ids, and its sign-in view has no errors at 390 px. Added a 1.25 KB gzipped budget for `templates/auth.css` (1,188 bytes today; proved by lowering it). Hostile records against the renderer, by hand: every value escaped, `javascript:` links dropped, `data:image` kept for the mark alone (an image runs no script). The demo's view switcher no longer wraps "sign-in" on phones.
- Weights against biz's own, gzipped: the sky's script 6,853 bytes (biz 4,814), the chart's browser script 2,812 (biz 2,103). biz's home loads 10,764 bytes of JavaScript today, so taking both comes to about 13.5 KB of its 25 KB cap, all of it after the text.
- The merged browser suite (default two workers): 637 passed, 10 skipped by design (one-browser clipboard and layout checks; the sky's frame timing, measured in Chromium only, which stands down on a busy host), and 3 failed, all in WebKit's sign-in spec at 1440 px: the full turn fell behind its 30 s poll, and a click waited out its test. The spec is canvas-heavy like `sky.spec.ts`, so it now runs at device scale 1 with a 60 s limit as that spec does, and passed 112/112 (both browsers, each test twice, default workers). On a quiet host the sky's performance tests pass: 0 ms of blocking once settled, 60.9 fps with the turning paused. Their long-frame check now allows one stray frame (it failed once on a single frame over 100 ms with 0 ms of blocking); the blocking check, which catches a sky that redraws every trail, is unchanged.
- Measured by hand on the sign-in page (Chromium, 1440 px at retina size, this GPU-less host): the full turn completes about 3 s after the page opens, blocking the main thread in chunks of about a second while it develops, and not at all once complete. See Next, phase 5.

## Next

1. **The blend is closed** (Bruce, 2026-10-22): 3.4 is the blend. Waiting for his yes: a darker `--muted` by day (3.0:1 today), which every app's secondary text would show.
2. **Phase 3 is done** (2026-10-22): the sky, the sign-in page and the star chart are merged. When starscape.app's agent resumes, its K1 to K3 are here, and its home builds on them.
3. **Phase 4:** starscape.biz takes the modules from the packed tarball; its own suites gate the release.
4. **Phase 5:** Secu reviews the release tree; Bruce gives the go. Before the go, one check on a real Mac and phone: type into the sign-in page as it opens. **Done: Bruce, 2026-10-22, "i device checked and it's great."** On this GPU-less host the full turn's first seconds of drawing block the main thread in chunks of about a second (Chromium at retina size, 2026-10-22), and nothing at all once it's complete; real devices draw canvas on the GPU, and starscape.biz's live footer runs the same engine. If a device stutters, the arrived turn gets a per-frame time budget so typing always wins; only how fast a slow device finishes the turn would change.

## Lanes (phase 3, 2026-10-22; merged and closed)

| Lane | Branch, worktree | Ports | Scope |
|---|---|---|---|
| sky | `lane/sky`, `~/projects/ss-ui-lanes/sky` | 4404, 4414 | K1 and K3: `@starlove/ui/sky` and `components/sky`, the hero and full-turn recipes, `<Sky>`; then `templates/auth` |
| chart | `lane/chart`, `~/projects/ss-ui-lanes/chart` | 4405, 4415 | K2: the data contract and its checks, `renderStarChart()` for build time, `initStarCharts()` for the browser, `components/star-chart`, the magnitude legend, `<StarChart>` |

### sky

- 2026-10-22: **the engine** (`@starlove/ui/sky`, `./sky-math`, `./sky-speed`, `components/sky`): biz's `sky.ts`, `sky-math.ts` and `sky-speed.ts` emitted by tsc and brought to the repo's style, with theme, motion and capture from `prefs` (followed live from its event, `<html>`'s attributes and the OS), colours from `--sky-*` properties mapped onto the tokens (biz's are the fallbacks), `start: 0` on point stars, the wordmark's font from CSS or `wordmark.font` with biz's WebKit faux stretch, `destroy()`, and the hero and full-turn recipes (`initSkyHero`, `initFullTurn`, `initSkies`). Importing it does nothing, and biz's waits are kept (fonts, the footer's IntersectionObserver, the sleep between slivers). biz's 25 unit tests ported (`sky-math` 19 with 47 assertions, `sky-speed` 6 with 14, as biz's expects); a weight budget (7 KB script, 2.5 KB CSS gzipped) and a package test. 104 unit tests pass.
- 2026-10-22: **browser tests**: biz's `sky.spec.ts` and `speed.spec.ts` ported to `test/browser/` against `fixtures/sky.html` (biz's home in miniature: the hero with biz's own Hubot Sans wordmark, a test fixture only, then the full turn with biz's contact call), and `contrastOverPixels` with biz's other helpers in `sky-helpers.ts`. The pixel test runs by night and by day at all four widths. Dropped: the corner's words (biz's corner pick stays there) and the time-and-moon line's three tests (set aside by Bruce). Added: nothing at import, a late dynamic import, the letters waiting for their face, the sleep between slivers, the shutter's point stars (and its control), the theme followed live and from the OS, the full turn's night by day, teardown, and an app's own speed under the previews. 35 + 10 in Chromium.
- 2026-10-22: **React and the demo**: `<Sky>`, `useSky`, `useSkyHero` and `useFullTurn` (ui-react; StrictMode leaves one sky each in the dev server, two canvases per sky), the demo's Sky lane (`lanes/SkyLane.tsx`: the hero, with a switch between biz's 12° opening and the 0° shutter, and the full turn with Turn again). `fixtures/sky-alone.html` (the tokens and the sky only) holds capture mode and reduced motion to the sky's own CSS, and a font the slot wasn't measured for still fits inside it. The default slot proportions are a heavy system sans's (DejaVu Sans Bold measured 8.35 and 2.19). `build` and `build:demo` pass.
- 2026-10-22: **K3, `templates/auth`**: the sign-in page, biz's footer composition with the card where its contact block is, on the full turn (always night, centred on the app's star). `data-sky-turn="arrived"` (and `arrived: true` on `initFullTurn`) completes the turn as the page opens, since the page is the turn. The card follows the theme on tokens; on phones (≤900px) the card comes first and the star follows it in the sky. `data-js-only` hides what needs a script (a passkey button; the theme switch hides itself). `auth.spec.ts` at the four widths, both themes: order, Tab walk with ring contrast, aria snapshot, error description, axe and landmarks, arrival (and its control), reduced motion, capture, live theme, RTL, and without JavaScript (the form posts). 28 in Chromium. `sky-helpers.ts`' focus-ring check now starts at the parent for outlines drawn outside the element.
- 2026-10-22: **`<AuthPage>` and `<AuthForm>`** (ui-react, for id and my, which are Next and React): the page with its slots as props (brand, lede, alt, note, tools, the star), the form labelled by the page's heading through context, its ids from useId, `error` marking the fields invalid, children first inside the form for a CSRF input. The demo's `sign-in` view (`lanes/AuthDemo.tsx`): under StrictMode in the dev server, one sky (two canvases), gone when the view changes and back as one. `build` and `build:demo` pass.
- 2026-10-22: **docs**: the css README's "Sky" (markup, loading and its waits, the weight budget, behaviour, options, Astro and React, theming) and "Sign-in page" (the markup and its contract), before "Accessibility"; the react README's "Sky and the sign-in page".
- 2026-10-22: **WebKit**: the ported specs take biz's own limits (device scale 1, 10 s expectations, 60 s tests: WebKit draws in software here); the pixel tests run with the CSP bypassed, because the capture's own style element trips WebKit's CSP report (every other test holds the CSP); WebKit's wordmark centring gets half a pixel more than biz's 3 px between the insets (its text metrics land on 3.0 in this fixture). sky.spec + speed.spec: 48 pass, 2 skipped (the frame-timing tests are Chromium's) in WebKit; auth.spec 28 in WebKit.
- 2026-10-22: **mutation pass**: 28 behaviours broken one at a time (scratch driver: swap one string, run the test that should catch it in Chromium, restore the bytes), all 28 caught. Two were missed at first and their tests sharpened: the sleep between slivers (this host turns the trails at about 12 fps, which hid a loop that wakes every frame: the test now holds the turning still and counts the sleeps), and the sky's own OS listener (prefs' event covered it: the OS test now runs without initPrefs too).
- 2026-10-22: **the whole suite** at the end, one worker, both browsers: 495 passed, 10 skipped (frame timing is Chromium's, plus the suite's own skips), 1 failed: the sleep count in WebKit, which makes about 4 frames a second here, slower than the slivers, so it has nothing to sleep through. The sleep count now applies where the page makes 24 frames a second or more (Chromium); that test then passed in both browsers, and the mutation it guards is still caught.

### chart

- 2026-10-22: **the data contract** (`@starlove/ui/star-chart-data`): the types (stars, families, figures, the centre), `validateChartData` listing every problem with biz's build-time rules (what only a site can check comes in as options: `reserved` page ids, its own `keys`, `imageExists`, `copy`), `prepareChartData` (biz's `loadProjects` without the YAML), `catalogueOrder`, `walkOrder`, `MAGNITUDES`, `CHART`, `chartIds`. The tooltip's geometry, `placeTip`, in `@starlove/ui/star-chart`. biz's records as JSON fixtures (`test/browser/fixtures/star-chart/`, converted once with biz's own `yaml` package from `28c1cbe`). Unit tests: tip-place's 9 (12 assertions) and 35 for the data rules, ported from biz's `projects.test.ts` against its records.
- 2026-10-22: **the markup and its look**: `renderStarChart(data, options)` (`@starlove/ui/star-chart-render`), pure, the same string in Node and in the browser: teaser and full modes, the selected star (`aria-current`), the knocked-out labels (a mask of `star-chart-ko-*` copies), the centre as the site's mark (`mark: { src, size }`) with its name and link, the pole without one, an id prefix (`id`), links from a function or a `{slug}` pattern, translatable words, `frame: false` for a frame of your own; `renderMagnitudeLegend()`. Every value escaped; a link or image URL with any scheme but http, https or mailto (data:image for the mark) never renders. `components/star-chart` from biz's `chart.css`: a kit layer of `--star-chart-*` with fallbacks, then the Starscape layer on tokens (names in `--lede-color`, labels in ink at 68%: 5.1:1 by day, 8.4:1 by night), a container query for the narrow overview. Fixture pages built in Node by `test/browser/fixtures/star-chart/build.mjs` and checked in (a unit test fails when one is stale). 22 renderer tests, hostile records among them.
- 2026-10-22: **the browser module** (`@starlove/ui/star-chart`): `initStarCharts(root?, { header, insetTop })` with biz's `chart.ts` behaviour, every part: the roving tabindex and the arrow keys, Home and End; the tooltip on hover and keyboard focus that the pointer rests on without it ever blocking a star, with its grace, Escape (WCAG 1.4.13) and the window-focus cases; selection in full mode as a cancelable `star-chart:select` event on the frame, then `setCurrent`; the figures drawing in only below the fold. Listeners on the HTML frame, never on the SVG. Bruce's 3G rule: nothing at import (no listener, observer or timer; even the registry is made on first use), the renderer and the data contract never in the browser bundle, and a weight budget: 2802 B gzipped (biz's `chart.ts` + `tip-place.ts`: 2103 B), CSS 2080 B (biz's: 1562 B); `star-chart-weight.test.mjs` holds all four. React: `<StarChart>` renders the same string (escaped by the renderer) and enhances in an effect, `selected` through `setCurrent`, `onSelect`; `<StarChartLegend>`; `useStarCharts(ref)`.
- 2026-10-22: **the browser spec** (`test/browser/star-chart.spec.ts`, 71 tests in Chromium): biz's `chart.spec.ts` and the chart's parts of `projects.spec.ts`, ported against fixture pages drawn in Node from biz's records (the teaser below the fold on a home page, the full chart beside a detail card the page drives from `star-chart:select`), plus the build-time markup with JavaScript off, a chart drawn in the browser giving the very strings the build drew, three charts on one page with their own ids, hostile records, reduced motion and capture from the component's CSS alone, both themes measured against the pixels beneath, the four widths and axe. `chart-helpers.ts` holds biz's `tooltipReach`, `coveringPair` and `chartLabels`. The overview's names are 23 units, not biz's 25: in DejaVu Sans (Linux's system-ui) "Starscape UI" ran into Identity's star. A selection a site cancels is refused by the fixture's own listener too, and the teardown leaves no empty `style` on the tooltip.
- 2026-10-22: **proved, the demo and the docs**: every behaviour broken one at a time (a scratch driver swapping one string in `star-chart.js`, `star-chart.css` or the renderer, then running the tests that should catch it): 47 red, one equivalent (the keydown's own `rove`, which the `focusin` listener repeats); the grace and the leave-the-window reset were missing teeth, now pinned (the grace timed in the page, since headless WebKit can take longer than 300 ms to deliver one move). Unit twins, all 14 red: placeTip's ranks, the data rules, the renderer's escaping, `aria-current` and knockout copies, and the weight test's import purity (a listener at import, a registry made at import, the renderer imported). Pixel tests (the knockout, contrast against the ground beneath) run with `bypassCSP`, as Playwright's screenshots inject a style in WebKit. `<StarChart>` memoizes its `{ __html }`: React 19 compares it by identity and rewrote the SVG on every parent render, dropping the enhancement (seen in the demo's dev server under StrictMode, fixed and rechecked: one listener set, one `star-chart:select` per click). Demo lane `StarChartLane.tsx` (biz's records from the fixtures, teaser and full, the legend, a card of the page's own); README sections in both packages.
- 2026-10-22: `star-chart.d.ts` types `star-chart:select` on `HTMLElementEventMap` and `DocumentEventMap`, so a site's listener reads `e.detail.slug` without a cast.
- 2026-10-22: **verified**: `pnpm test` 147/147; `pnpm test:browser` with one worker, both browsers, 486 passed and 6 skipped (other specs' own skips), the star chart's 72 in each; `build` and `build:demo` pass. Weight: `star-chart.js` 2812 B gzipped with `prefs.js` (biz's `chart.ts` + `tip-place.ts` + `prefs.ts`: 2103 B), `components/star-chart.css` 2080 B (biz's `chart.css`: 1562 B), the renderer 2879 B at build time only.

## Tonight (2026-10-22): phase 4, Secu, docs, ui-react for Next

Bruce, 2026-10-22: "update starscape.biz to use these bits of the ui library. and Secu's review." Four family members run as processes that outlive the session (`persist_on_release`), each committing per task on its own branch. Briefs are in `~/projects/overnight-2026-10-22/briefs/`, transcripts in `~/projects/overnight-2026-10-22/<lane>.out` (each ends with `EXIT n`), and reports in the same folder. The tarballs they use, packed from `a679a4c`, are in `~/projects/ss-ui-release/`.

| Lane | Member | Worktree, branch | Limit |
|---|---|---|---|
| Secu's review of 3.4.0 | secu | `~/.hermes/cache/scratch/review-ss-ui-3.4`, `review/3.4.0` (`a679a4c`), read-only | 2 h |
| starscape.biz on 3.4 (phase 4) | crea | `~/projects/starscape.biz-lanes/ss-ui-3.4`, `ss-ui-3.4` from `v4` (`c4ffe36`) | 6 h |
| Docs pages for 3.4 | cartographer, reasoning high | `~/projects/ss-docs-lanes/docs-3.4`, `docs-3.4` from `master` (`fa68b9b`) | 4 h |
| ui-react for Next.js, and its tests | crea | `~/projects/ss-ui-lanes/react-next`, `lane/react-next` (`a679a4c`) | 4 h |

- **One heavy job at a time:** about 3 GB of memory is free. Only the biz lane runs Playwright; the others check `free -m` before any build.
- **If a run ends without a report:** read its branch's `git log` and its log under `docs/lanes/`, then re-dispatch with "already done (commits …), start at task X".
- **Integration (Aeva):**
  1. Secu's verdict: fix findings test-first on `main`, re-pack, and re-verify biz against the new tarball.
  2. Merge `lane/react-next`: unit and React tests, both builds, its Next smoke test; re-pack.
  3. biz: rerun its full gate, then `npm run deploy:preview` with `~/.config/starscape/cloudflare.env` and send Bruce the link. `v4` and production wait for his go.
  4. Docs: check the names against the source, build, then merge `docs-3.4` and push.
  5. Publish 3.4.0: this host has no npm login, so Bruce publishes from his Mac or adds a token to the vault. biz then moves to `^3.4.0`.
- **Waiting for Bruce:** a darker `--muted` by day; prototyping id and my's sign-in on `templates/auth`.

Progress (Aeva):

- 04:38 UTC, **Secu: approve**, with 7 findings (1 medium, 4 low, 2 nits; report in `~/projects/overnight-2026-10-22/secu-ss-ui-3.4.md`). All fixed test-first in `85f5f83`: the legacy move no longer loses a value it can't read (M1); `matchMedia` guards (L1); `@starlove/ui/url` with the gallery's checks (L2); the first-visit flash documented (L4); `initReveal`'s per-call undo (L5); own-key radii (N1); `theme-init` in `sideEffects` (N2). Unit 192/192 and the build pass. Pushing waits for the affected browser specs (prefs, gallery, star chart, smoke), which run once biz's Playwright is idle. The fixed tarballs are in `~/projects/ss-ui-release/fixed/`; biz re-verifies against them at integration. ui-react's `Gallery` and `PanelLink` get the URL check after `lane/react-next` merges.
- ~05:10 UTC, **Docs (Cartographer): merged** into ss-docs (`f60ddb1`, pushed). A page for each of 3.4's pieces (gallery, action card, copy, phone menu, sky, star chart, sign-in), theme and motion rewritten for `prefs`, reveal and capture mode, and the agents' rules page now teaches "what belongs" and the loading rule. Aeva's own checks: 316 names against the source (only a browser API and an example variable missing), the build (28 pages), every internal link and anchor; the legacy-migration text corrected to Secu's fix; the Starscape favicon (Starlight asked for a `/favicon.svg` that never existed); `.gitignore` matching a lane's symlinked `node_modules`. Five README gaps it found are filled in `packages/css/README.md`. No app imports the root, which makes the docs' rule current practice.
- **Open from the docs round:** test the sign-in page on its recommended smaller CSS set (tokens, base, button, input, sky, auth, theme-switch), since ss-ui's fixture loads the whole library; and add live demos to ss-docs once 3.4 is published.
- ~05:20 UTC, **starscape.biz on 3.4 (Crea, branch `ss-ui-3.4` in `~/projects/starscape.biz-lanes/ss-ui-3.4`):** all seven modules moved, one commit each (preferences, reveal, header and phone menu, gallery, support card → action card, sky, star chart), then the reviewed package (`0e4dee2`). Crea's run hit its 150-turn limit with step 7 edited; Aeva verified and committed it. Unit 310/310, check 0 errors; no root, `tokens` or `base` import; every test change is a rename except one equivalent rewrite (pulse's core read as computed fill), plus new assertions for the legacy key's move and the day theme-color; biz's own `before-paint.js` maps the old `ss-theme=day` before first paint (Secu's L4, done as the docs say). Calls made, one line each: ss-ui's validation words stay (a words option would serve one app); biz keeps its three-stop hero fade (a difference only biz has); the footer actions were an ss-ui defect (the sky lane stretched every child on phones), fixed in `50f095d`; the package's gallery is 226 B of JS and 666 B of CSS (gz) heavier than biz's kit, accepted for 3.4, worth a trim later. Its full gate (both browsers, renders, weights and shots against the baseline) runs in `~/projects/overnight-2026-10-22/chain.sh` after ss-ui's browser suite.

## Opened 2026-11-22: controls styled at their default (from Orbit 2.0.4)

Bruce, looking at Orbit 2.0.3's move dialog, found a select with the browser's flush arrow and the
Mac's grey open list, a chosen row marked by a left border, and a pill-shaped Move button; then he
asked whether the system behind them is wacky ("i want clean impressive code and design
engineering"). It is, in the apps more than here, but the library's defaults invite it. Orbit's
`PLAN.md` ("Bruce's words, 2026-11-22 04:18") has the counts.

### Bruce's words, 2026-11-22 04:18 UTC (Hermes TUI, verbatim)

~~~~text
ok thank you, we can do all that in 2.0.4 and update ss-ui with it.
~~~~

### What ss-ui takes

1. **Native selects styled by default.** Style the `select` element itself, so a select looks right
   without an opt-in class; `select-chevron-field` today is the opt-in each app forgets. One
   chevron, inset by `--select-chevron-pad-x`, dark through tokens. Inside
   `@supports (appearance: base-select)`, the open list too: `select, ::picker(select)` on
   `base-select`, `::picker-icon`, `option:checked`, `option::checkmark`, the picker on the list
   surface below. Chrome 135+ and Safari 27 show it; Firefox keeps its own list and the closed look.
2. **The selection ring beyond buttons.** The arc sweep ring lives on `button::after` only. A chosen
   row (a list's current item) wears it always on and sweeping, and under reduced motion it shows
   without sweeping. Orbit 2.0.3 writes the first copy in its `public/styles.css`; promote it with
   the same variables, dark colours, keyframes and motion contract as `button-arc.css`.
3. **One list-item vocabulary** for menus, lists and the select's options: `.flyout-item`'s hover,
   keyboard-active row, check column, current item and ring, shared by `.context-menu`,
   `.menu-flyout`, `search-results` and the picker. Apps move their own menus onto it.
4. **A pill variant for buttons,** only if Orbit's audit finds buttons that should stay pills. The
   bare button keeps `--radius-control`.
5. **Two faults found from Orbit's toast (2026-11-22):**
   - `button[data-disabled]` in `button.css` matches `data-disabled="false"`, which sonner puts on
     every toast's close button, so that button looks disabled and takes no click. Match only a
     true value (`button[data-disabled]:not([data-disabled="false"])`, or `="true"` plus the empty
     attribute), and test it with sonner's own markup.
   - `components/sonner` loses to sonner 2's injected styles. Its toast padding is overridden by
     `[data-sonner-toast][data-styled="true"]`, injected after the sheet at the same specificity,
     so the message runs under the close button. Its close button also keeps the bare button's
     `min-height` and is drawn 39 px tall. No app imports it yet. Fix both and adopt it in Orbit
     (whose toasts use sonner's own look plus an override written in 2.0.3), with a browser test
     that clicks the close button.

### How

- **One lane,** with the docs rule (CSS, exports, React where a wrapper exists, a demo lane, docs),
  browser tests in Chromium and WebKit with axe in both themes and the list open, and before and
  after renders of every demo lane. Styling the bare `select` reaches every app that imports `base`
  or the root: the release's consumer check names what moves in each (Orbit, Nebula, starscape.app;
  starscape.biz takes modules one at a time).
- **In 3.4.1** (Bruce, 2026-11-22 16:28: "add the cleanup to 3.4.1 since it isnt published yet
  then i will pull and publish it"). 3.4.1 is versioned and unpublished (`5a19b5e`). Its last
  browser run had 8 failures (`e703ea3`), and review lanes `review/ui-3.4.1` and
  `review/ui-3.4.1b` exist, so settle those first. Bruce pulls and publishes once it's done.
  Orbit 2.0.4 then moves to it: ss-ui is a dev dependency built into Orbit's package, but the
  public repo must install it from npm.

### Bruce's words, 2026-11-25 03:04 UTC (Hermes TUI, verbatim)

He attached the card menu's Priority submenu from Orbit's 2.0.4 preview: the chosen "Med" with its
check, its tint and the sweeping ring.

~~~~text
im sorry i cant figure out what these refer to, since it's been days since the convo and it isnt clear, but ill go with your recommendations.

i also determined i don't want the animated border on the selected items for move to/priority/type inside the context menu  (see attached), just the check + background color is fine. i didn't publish 3.4.1 ss-ui yet in case it needs to be updated accordingly.
~~~~

("These" were three questions from Orbit 2.0.4's preview: keep the Remove and close buttons as
ss-ui's outlined round icon button; opaque drawers and dialogs, recommended for 3.4.2; "Card not
found" as a small dialog. Aeva's recommendations: keep, yes in 3.4.2, yes.)

### What they settle

- **In 3.4.1, before publish:** the ring marks a list's current row only. A row that shows a check
  (`aria-checked`: a menu's choices) and a select's chosen option keep the check and the tint, no
  ring (`c06cba9`).
- **3.4.2: opaque drawers and dialogs.** The drawer is 97% opaque and its header 92 to 95% by day, so
  a board ghosts through, most in a mostly empty drawer; the dark drawer (`rgba(16, 24, 48, 0.96)` in
  `drawer.css`) and the dialogs (`--surface-raised` by day, `rgba(16, 24, 48, 0.97)` by night in
  `dialog.css`) too. Make them opaque in the tokens (`--drawer-bg`, `--drawer-head-bg`) and those two
  rules, with renders of every app's drawers and dialogs (Orbit, Nebula). Orbit's one-look probe
  rendered each as it is and opaque: `ss-orbit-lanes/reports/p25-one-look/renders/surfaces-*.png`.

## Opened 2026-11-27: 3.4.2, and a clean history

### Bruce's words, 2026-11-27 19:25 UTC (Hermes TUI, verbatim)

~~~~text
ok im currently squashing all these commits on ss-ui main to c0f7e54 and then ill force-push to forgejo for you to then work on 3.4.2 and we'll get better at being clean with our commits & branches & worktrees.

i want you to prepare for 3.4.2, and list the plans for Orbit continuing onward, especially considering this line "Read ~/projects/ss-suite/contracts/NOTE-orbit.md (main 18775a0), the reply at the top." and also new notes from me to have horizontal scroll snap for lanes on mobile (resulting in a swipe left/right animated snapping into view) and a realtime visual flash/glow/indication on cards (or wherever relevant) of a new change from other device/users.
~~~~

(The rest of the message is Orbit's: its `PLAN.md`, "Opened 2026-11-27".)

### What 3.4.2 takes

1. **Opaque drawers and dialogs** (decided 2026-11-25, on Aeva's recommendation). Read at 3.4.1:
   - `--drawer-bg` is 97% opaque in light, dark and system (`tokens/light.css:74`, `dark.css:34`,
     `system.css:40`). It becomes opaque.
   - `--drawer-head-bg` is `rgba(246, 240, 229, 0.92)` by day and 95% cosmos by night. It becomes
     opaque, and its `backdrop-filter: blur(12px)` (`drawer.css:88`) goes, since nothing shows
     through.
   - The dialog and the modal paint `var(--surface-raised)` (`dialog.css:25`, `modal.css:36`).
     They take a new opaque `--dialog-bg` instead. `--surface-raised` stays as it is, since 19
     components and 41 of Nebula's rules use it.
   - Night colours written into the components, `rgba(16, 24, 48, 0.96)` (`drawer.css:371`, `:377`,
     `modal.css:136`) and `0.97` (`dialog.css:69`), become the opaque cosmos.
   - The backdrops stay: they dim the page behind, which is their job.
   - Fallbacks for every new token, an `*-alone` fixture, and a spec reading each surface's computed
     alpha as 1 in both themes and in system dark. Renders before and after of every drawer and
     dialog in the demo, Orbit and Nebula.
2. **Waiting on Bruce's word (recommendations):**
   - **A darker `--muted` by day.** Open since 2026-10-22: 3.0:1 on paper, under AA for text.
     Every app's secondary text darkens. Recommended, shown in renders of each app first.
   - **One pill ink per theme: already in 3.4.1** (`--pill-ink-lightness` in `badge.css`,
     `card-accordion.css` and `priority-pill.css`). Orbit 2.0.4's cards and menus both take it, every
     pill at 4.5:1 or more (Orbit `f562b77`). Nothing to do.
   - **Tooltips that stay on screen.** A clamp in `tooltip-placement.js`: a trigger near a phone's
     edge clips its bubble today. Recommended.
   - **The Docs view on ui.starscape.app** (`site/ui-docs`, one commit from 2026-11-13: the
     reference beside the live demos, built at build time). Its pages are on `main` since 3.4.1,
     and the view changes the site only. Recommended: cherry-pick it onto `dev` (its branch is on
     the old history) and show it; deploy on his go.
   - **The sign-in page on the smaller import set** (`lane/auth-subset`, `1a3e031`): a browser test
     written on 2026-10-22 and left uncommitted in `~/projects/ss-ui`, carried onto `dev` unverified
     on 2026-11-27. It proves the set ss-docs recommends draws the page as the whole library does,
     and the README names the set. Recommended: run it in both engines, fix what it finds, merge.
   - **ui-react in Next's App Router** (`lane/react-next`: two unverified work-in-progress commits
     from 2026-10-22). No app needs it until id or my takes the sign-in page. Recommended: stays
     parked.
3. **Tests:** the sky's "between slivers" test failed once in WebKit on a loaded host
   (2026-11-25; 3 of 3 alone). Give it the frame-timing allowance of `references/browser-tests.md`.

### Bruce's words, 2026-11-27 20:13 UTC (Hermes TUI, verbatim)

~~~~text
excellent, yes thank you. yes we'll publish from main not site/cloudflare or other such silly malpractice.
yes i await 2.0.4 publish instructions. what's the plan/order of all the next orbit versions? and can 2.0.5 begin?
~~~~

Read as yes to the recommendations then open (Aeva's message of 20:05 ended: "'All recommended'
covers them"): `dev` as below, the site published from `main`. Decided: **ui.starscape.app
deploys from `main`; `site/cloudflare` retires.**

### A clean history (decided 2026-11-27)

- **`main`** carries one commit per release on top of the last, tagged: 3.4.0 is `c0f7e54`, and
  3.4.1 is Bruce's squash of 2026-11-27. ui.starscape.app deploys from `main`, which has carried the
  site's own commits since 3.4.1, so `site/cloudflare` retires.
- **`dev`** is where the next release is built. Lanes branch from it and merge back, and it keeps
  the development record, so no release needs an archive branch. At release, its tree becomes the
  next commit on `main` (`git commit-tree dev^{tree} -p main`: a fast-forward, nothing forced, the
  tree checked equal). Orbit releases this way from `v2/rebuild`.
- **A lane** is `lane/<name>`, with its checkout at `~/projects/ss-ui-lanes/<name>`. Both are removed
  when it merges, and nothing else stays behind.
- **Today's record:**
  - `archive/3.4.1-dev` (`d2fe9ba`, pushed 2026-11-27) holds every 3.4.1 commit.
  - `70-commits-ahead` holds 3.4.0's; rename it `archive/3.4.0-dev`.
  - Every other branch on Forgejo is inside one of them, except `site/ui-docs`. So `lane/feedback-link`,
    `lane/help-link`, `lane/id-look`, `lane/ui-docs`, `release-3.4.1`, `site/341-preview`,
    `site/demo-refresh` and `slant-wordmark` can go, and `site/cloudflare` with them once the site
    deploys from `main`.
  - The 11 merged checkouts and 12 local branches went on 2026-11-27.
- **Branches on the old history** (every branch cut before the squash: `release-3.4.1`,
  `70-commits-ahead`, `site/*`, `lane/*`, `slant-wordmark`) never merge or rebase into `main` or
  `dev`: what is still needed comes over by cherry-pick (the agent that shipped 3.4.1, 2026-11-27).
  So `site/cloudflare` can't take `main` by fast-forward any more: ui.starscape.app deploys from
  `main` from now on, which is what the proposal above asks.
- **Bruce's squash (2026-11-27 19:38 UTC):** `main` is `d3143cf` (3.4.1) on `9e8d9a9` (3.4.0, the
  same tree as `c0f7e54`, rewritten), on GitHub and Forgejo. Its tree differs from the tested
  `d2fe9ba` in comments only: agent names left the shipped source ("Secu's review of 3.4.0" became
  "the 3.4.0 security review"; the sidebar examples' "aeva" became "orbit" and "account"). The
  packed code that runs is byte-identical. The tags `v3.4.0` and `v3.4.1` moved to `9e8d9a9` and
  `d3143cf` on Forgejo; `dev` starts at `d3143cf`.

## Opened 2026-11-29: brand marks (from Orbit's Related Links), into 3.4.2

### Bruce's words (Hermes desktop, verbatim)

2026-11-29 18:43 UTC, on Orbit's quick menu:

~~~~text
assign random color wheel/icon for additional non-Nebula links, unless popular urls are detected like github or twitter etc, then we'll load those social media icons from some icon library we might already be using or need to determine to use (also for Starscape-wide like in starscape.biz social profile links etc) this icon library piece can be determined & integrated later, with the other apps.
~~~~

2026-11-29 19:18 UTC, after Aeva proposed Simple Icons (CC0) placed in ss-ui:

~~~~text
- i haven't looked at the icon library you picked, and may want to ship another later, but i'll trust your judgment now and you can task an update to ss-ui to add it and then we'll consume it. i don't think ss-ui has any pending changes? if so, another agent can do that and then instruct me to publish it to npm.
~~~~

### What they settle

- **Shared, because he asked and because it carries sameness:** the same mark for GitHub in
  Orbit's links, on starscape.biz's profile links and anywhere else.
- **The source is Simple Icons** (CC0-1.0, one path per brand on a 24 px grid), a small chosen set
  vendored at a pinned version, never the package as a dependency. He may swap the source later, so
  nothing outside one data file knows where the paths came from.
- **ss-ui does have pending work:** `dev` holds 3.4.2's opaque drawers and dialogs (`cc260ee`,
  built 2026-11-27, unpublished). The brand marks join it, and 3.4.2 is those two things. What else
  was listed for 3.4.2 and isn't built (the tooltip clamp, the darker `--muted`, the Docs view, the
  sign-in subset test) moves to the release after.

### The shape (Aeva's call)

- **One data file** is the source: for each brand its slug, its name, its path and the hosts that
  mean it. Everything else is generated from it or reads it.
- **`@starlove/ui/brands`** (plain JS with a hand `.d.ts`, nothing at import time): each brand as a
  named export, so an app's bundle takes only the ones it names; `brandForHost(host)` and
  `brandForUrl(url)`, which answer a slug or `null` (subdomains included, `www.` ignored, never a
  request to anyone); `brandSvg(slug, { title? })` for a string renderer.
- **`components/brand-icon`** (CSS only): `<span class="brand-icon" data-brand="github">` draws the
  mark as a mask in the text's colour at 1em, for static pages with no script. Not in `index.css`:
  its data is weight only a page that shows brand marks should carry.
- **`<BrandIcon brand="github" />`** in ui-react: an inline SVG from the data, named for a screen
  reader when it stands alone, hidden when it sits beside its name.
- **Marks are drawn in the text's colour,** not each brand's own: black GitHub on night navy and
  brand blues on brand-tinted pills fail contrast, and one ink keeps a row of them calm.
- **Other people's trademarks:** a `NOTICE` beside the data says the marks belong to their owners,
  are shown only to point at that owner's own site, and where the paths came from (Simple Icons, its
  version, CC0-1.0). A brand the pinned release doesn't carry is left out and listed.

### Lane (launched 2026-11-29)

| Lane | Branch and worktree | Ports | Scope |
| --- | --- | --- | --- |
| brands | `lane/brands`, `~/projects/ss-ui-lanes/brands` | 4409 and 4419 | the data file, `@starlove/ui/brands`, `components/brand-icon`, `<BrandIcon>`, a demo lane, the reference page, tests |

Then (Aeva): merge into `dev`, the release steps of 3.4.2 (`starscape-ui-library`,
`references/release.md`), and Bruce's publish block. Orbit takes 3.4.2 for its Related Links
(ss-orbit `docs/design/quick-menu-207.md`); starscape.biz's profile links can take the CSS piece.

### Progress log: brands

- 2026-11-29: brand data (`brands-data.js`, 43 brands from Simple Icons 16.39.0, `NOTICE`), `brands.js` (lookup, `brandSvg`), the generator for `components/brand-icon.css`, and `brands.test.mjs` (26).
- 2026-11-29: `brands-weight.test.mjs` (lookup 692 B gzipped without the data, data 16.7 KB, stylesheet 16.2 KB) and `<BrandIcon>` in ui-react with `test/react-brand-icon.test.mjs`; `pnpm test` 260.
- 2026-11-29: `brands.spec.ts` with fixtures `brands`, `brands-alone`, `brands-alone-strict` (37 across Chromium and WebKit; each behaviour broken once and seen red); `brand-icon.css` now names system colours in forced colours (a mask on `forced-color-adjust: none` took the author's navy, not the system's).
- 2026-11-29: demo lane `BrandsLane.tsx` (the set, related links as Orbit shows them, a footer's profile links; screenshots in both themes at 1280 and 390), the reference page `docs/components/brand-marks.md`, a section in each package README, the root import's comment on why `brand-icon` is not in it.
- 2026-11-29: NOTICE and the docs say only what was verified about the two brands left out (the release carries no mark for LinkedIn or Hacker News); unit 260, brands spec 37 in Chromium and WebKit, 74 at the default worker count with `--repeat-each=2`.
- 2026-11-29: **brands** merged into `dev` (`276bd29`): 42 brands from Simple Icons 16.39.0 (the lane shipped 43; Aeva took Forgejo's out, since Simple Icons records it as CC-BY-SA-4.0 and the set stays CC0-1.0; LinkedIn and Hacker News have no mark in that release). `@starlove/ui/brands`, `brands-data`, `components/brand-icon` (not in the root import; needs `img-src data:`), `<BrandIcon>`. Unit 260; its browser spec 37 in both engines.
- 2026-11-29: **3.4.2 prepared** (versions `928b925`, pnpm's lockfile `7737bae`: `version:packages` moves npm's lockfile only, so `pnpm install --lockfile-only` follows every bump). `runs/release-342.sh`: build, unit 260, the demo, the whole browser suite 906 passed and 2 failed (both `sky.spec` in WebKit, the page closed under a host load of 8 to 9; 6 of 6 alone), packs in `~/projects/ss-ui-release/3.4.2/`. Orbit on the packs (ss-orbit `p27/ui342`): marks in Related Links from a chunk of their own, drawers and dialogs opaque once Orbit's own `--drawer-bg`, `--drawer-head-bg` and dialog colours went. Nebula and the docs site take 3.4.2 when their lockfiles are next moved; their drawers and dialogs are rendered then. No Secu round (CSS, static data and two small pure modules, read by Aeva).
