# Starscape — design philosophy

Starscape (`@starlove/ui`) is an **opinionated brand design layer**, not a
defensive, collision-safe component library. It is published publicly only
because the styles would be extracted anyway, and it is meant to be reused across
all of our projects (or forked into a new brand variant). These rules are the
*why* behind how the package is named and structured.

## What belongs here
Writing code is cheap: an agent can copy a component into an app, bend it, and
re-sync it later, in minutes. What stays expensive is what this package holds —
verified behaviour (browser tests, contrast, CSP, motion), lessons learned the
hard way, sameness across apps, and the brand's taste. Every shared piece also
couples its apps to a release, so sharing has to earn that.

The deciding question is **must these stay the same?** Alike is a reason to
copy; the same is a reason to share.

- **Shared** — import it from `@starlove/ui`: what must be identical
  everywhere. Tokens and type, the theme preference and both theme controls,
  the skies and the star chart, buttons and form controls, the sign-in page
  (security wants one version).
- **Copied** — copy it from wherever it lives and own the copy: what is merely
  similar, and what each app will bend. Cards, page layouts, a product's
  detail card.
- **Local** — keep it in its app: what is unique. Everything new starts here.

A piece **moves in** when a second app wants it as it is, or when it carries
the brand's identity, accessibility or security; until then it lives in its
app. When an app needs a shared piece to **differ**, reach for a token or an
existing option first; a difference only one app has lives in that app's own
copy, so every option here serves two apps or more. The rule settles the
everyday cases; a deliberate decision to share something overrides it.

## 1. Element-first
Style semantic HTML elements directly (`button`, `input`, `table`, `h1`…). The
common case is **classless** — clean markup, the brand always wins. There is
**no `ss-`/namespace prefix**; global override of plain elements is the point.

## 2. Classes only when no element fits
Reach for a class only for compositional concepts with no HTML equivalent
(`card`, `lane`, `chip`, `topbar`). Keep them short, unprefixed, kebab-case.

## 3. Variants via attributes, not class soup
One axis → one attribute:
- `data-variant` — structural/form variation (e.g. `secondary`, `ghost`, `cta`).
- `data-tone` — semantic color intent (`success`, `warning`, `danger`, `accent`).
- `data-size` — scale (`sm`, `md`, `lg`).
- State via boolean / ARIA attributes (`data-open`, `data-active`,
  `aria-expanded`, `aria-current`, `:checked`, `:disabled`).

Bare element = the default variant. Never encode a variant as a modifier class
(`.btn-secondary`, `.ghost`) — use `data-variant`.

## 4. React mirrors the CSS
React props map to data-attributes; component → CSS class is 1:1. Multi-part
("compound") components use **flat prefixed siblings**
(`PageSidebarHeader`, `FlyoutItem`, `ContextMenuItem`), not dot-namespacing.

## 5. Unify, never delete *flavors*
Every visual flavor is kept. Tidy-ups normalize *names and mechanisms* only —
they never remove a look someone might want.

## 6. Zero legacy burden
There is no backwards-compatibility obligation to anything (including the prior
kanban / ss-orbit codebase this was extracted from). Aliases, dual class+attr
selectors, `@deprecated` props, and compat shims are **cruft to prune** — not
assets. (Contrast with rule 5: prune legacy *mechanisms*, keep visual *flavors* —
e.g. drop the `.btn-sun` alias, keep the CTA look via `data-variant="cta"`.)

## 7. Specificity via `:where()`
Base element styles are wrapped in `:where()` so they carry **zero specificity**.
Any class or inline style added later then overrides them without `!important`.
This is what makes "override every element" safe to live with.
