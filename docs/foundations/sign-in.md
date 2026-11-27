# Sign-in Page

`templates/auth` is the sign-in page for every Starscape app and identity page. It is starscape.biz's footer composition made a page: the full turn of the [long-exposure sky](../components/sky.md), always night and centred on the app's star, with a sign-in card where biz has its contact block. The page is complete without JavaScript: a plain form that posts. On phones (900px and narrower) the card comes first, on screen and in the reading and Tab order, and the star follows it in the sky below. Added in 3.4.

## When to use it

- Every Starscape sign-in: Orbit, Nebula, starscape.app, the identity pages. Security wants one version, so it is shared, not copied.
- It belongs to the professional register: pair it with the Night/Day switch, not the sun/moon button (see [Theme](theme.md)).
- Not for sign-up or account settings forms; those are the app's. The same card can hold a "forgot password" form, but the template's contract is written for signing in.

## Imports

```ts
import '@starlove/ui/components/sky';          // the sky, the full turn, the star
import '@starlove/ui/templates/auth';
import '@starlove/ui/components/theme-switch'; // if the card's tools hold the Night/Day switch
import { initSkies } from '@starlove/ui/sky';
import { initPrefs } from '@starlove/ui/prefs'; // if it holds the switch
```

`@starlove/ui/templates` (all three templates) includes `auth` too. The card's fields and buttons are ss-ui's element-first ones, so the page also needs the tokens and the bare-element styles, unless your app loads them already:

```ts
import '@starlove/ui/tokens';
import '@starlove/ui/base';
import '@starlove/ui/components/button';
import '@starlove/ui/components/input';
```

ss-ui's own browser tests run this page on the whole library, so this smaller set is untested there. Check the page in both themes when you adopt it.

## The contract

- **Complete without JavaScript.** A plain form that posts, over the still night CSS draws. Scripts only draw the sky and run what needs them. Nothing needs a framework, so the page renders at build time or on a server.
- **Autocomplete tokens.** The username field has `autocomplete="username"` and the password field `autocomplete="current-password"`, so password managers fill them. Keep `autocapitalize="none"` and `spellcheck="false"` on the username.
- **A labelled form.** The form is `aria-labelledby` the page's heading, which makes it a landmark inside `<main>`.
- **One error region.** One element with `role="alert"` that every field names in `aria-describedby`. The server writes its message there, and `aria-invalid="true"` on the fields it concerns. A script that signs in without reloading writes the same. Empty (no characters, not even a space), the region takes no room.
- **No autofocus.** It would skip the heading and the page's name for screen readers.
- **Slots.** The brand (`.auth-brand`), a lede (`.auth-lede`), the forgotten-password link (`.auth-forgot`, a marker class that carries no styles of its own), another way in (`.auth-alt`), a footnote (`.auth-note`) and tools (`.auth-tools`). Each is optional. The copy is the app's.
- **`data-js-only`.** Mark anything that needs JavaScript (a passkey button) with it: it stays hidden until scripts run. `theme-init` sets `data-js` before the first paint, so nothing moves. The theme switch hides itself the same way.
- **The full turn completes as the page opens** (`data-sky-turn="arrived"`, from 150° to 360°). Reduced motion and capture mode show it complete and still. A capture (`?shot`) is a still that a sign-in page running none of our scripts can use as its background.

## HTML

```html
<!doctype html>
<html lang="en">
<head>
  <meta name="theme-color" content="#1a1a2e" data-light="#f5ecd6" data-dark="#1a1a2e">
  <script src="/theme-init.js"></script>
  <link rel="stylesheet" href="/app.css">
</head>
<body>
<main class="auth sky-turn" data-sky-turn="arrived">
  <div class="sky" aria-hidden="true"></div>
  <div class="auth-card">
    <p class="auth-brand"><img src="/logo.png" alt="" width="28" height="28"> Your app</p>
    <h1 id="auth-title">Sign in</h1>
    <p class="auth-lede">Welcome back.</p>
    <form class="auth-form" method="post" action="/sign-in" aria-labelledby="auth-title">
      <p class="auth-error" id="auth-error" role="alert"></p>
      <div class="auth-field">
        <label for="auth-username">Username or email</label>
        <input id="auth-username" name="username" autocomplete="username"
               autocapitalize="none" spellcheck="false" required aria-describedby="auth-error">
      </div>
      <div class="auth-field">
        <label for="auth-password">Password</label>
        <input id="auth-password" name="password" type="password"
               autocomplete="current-password" required aria-describedby="auth-error">
      </div>
      <div class="auth-actions">
        <button type="submit">Sign in</button>
        <a class="auth-forgot" href="/forgot/">Forgot your password?</a>
      </div>
    </form>
    <div class="auth-alt" data-js-only>
      <p class="auth-or">or</p>
      <button type="button" data-variant="ghost">Sign in with a passkey</button>
    </div>
    <p class="auth-note">No account yet? <a href="/join/">Create one</a>.</p>
    <div class="auth-tools">
      <div class="theme-switch" role="group" aria-label="Theme">
        <button type="button" data-set-theme="dark" aria-pressed="false">Night</button>
        <button type="button" data-set-theme="light" aria-pressed="false">Day</button>
      </div>
    </div>
  </div>
  <div class="sky-turn-star" data-sky-pole aria-hidden="true"><img src="/star.png" alt="" width="76" height="76"></div>
</main>
<script type="module" src="/sign-in.js"></script>
</body>
</html>
```

```js
// sign-in.js, bundled
import '@starlove/ui/components/sky';
import '@starlove/ui/templates/auth';
import '@starlove/ui/components/theme-switch';
import { initSkies } from '@starlove/ui/sky';
import { initPrefs } from '@starlove/ui/prefs';
initPrefs();    // the Night/Day switch
initSkies();    // draws the full turn
```

After a failed try, the server renders the same page with its message in the region and the fields marked:

```html
<p class="auth-error" id="auth-error" role="alert">That username and password don't match.</p>
…
<input id="auth-username" … aria-describedby="auth-error" aria-invalid="true" value="nova">
```

Keep the CSRF token, if your server uses one, as a hidden input inside the form.

## Astro

```astro
---
import '@starlove/ui/components/sky';
import '@starlove/ui/templates/auth';
import '@starlove/ui/components/theme-switch';
const { error = '' } = Astro.props;   // the server's message after a failed try, or nothing
---
<main class="auth sky-turn" data-sky-turn="arrived">
  <div class="sky" aria-hidden="true"></div>
  <div class="auth-card">
    <h1 id="auth-title">Sign in</h1>
    <form class="auth-form" method="post" action="/sign-in" aria-labelledby="auth-title">
      <p class="auth-error" id="auth-error" role="alert">{error}</p>
      <!-- the fields, as in the HTML above, with aria-invalid={error ? 'true' : undefined} -->
    </form>
  </div>
  <div class="sky-turn-star" data-sky-pole aria-hidden="true"><img src="/star.png" alt="" width="76" height="76"></div>
</main>
<script>
  import { initSkies } from '@starlove/ui/sky';
  import { initPrefs } from '@starlove/ui/prefs';
  initPrefs();
  initSkies();
</script>
```

Write `{error}` with no whitespace around it inside the `<p>`, so the region is truly empty when there's no message.

## React

```tsx
import '@starlove/ui/components/sky';
import '@starlove/ui/templates/auth';
import '@starlove/ui/components/theme-switch';
import { AuthForm, AuthPage, ThemeSwitch } from '@starlove/ui-react';

<AuthPage
  star="/star.png"
  brand={<><img src="/logo.png" alt="" width={28} height={28} /> Your app</>}
  lede="Welcome back."
  alt={<button type="button" data-variant="ghost" onClick={passkey}>Sign in with a passkey</button>}
  note={<>No account yet? <a href="/join/">Create one</a>.</>}
  tools={<ThemeSwitch />}
>
  <AuthForm
    action="/sign-in"
    error={error}
    forgot={<a className="auth-forgot" href="/forgot/">Forgot your password?</a>}
  >
    <input type="hidden" name="csrf" value={token} />
  </AuthForm>
</AuthPage>
```

- `<AuthPage>` renders `<main class="auth sky-turn" data-sky-turn="arrived">`, the card with its slots, and the star. It starts the full turn on mount and stops it on unmount.
- `<AuthForm>` is the labelled form. It names itself by the page's heading, writes `error` into the `role="alert"` region, and marks both fields `aria-invalid` while the error shows. Children go first inside the form. It posts unless you pass `onSubmit`.

### Next.js

`@starlove/ui-react` has no `'use client'` directive yet. In Next's App Router, render `AuthPage` and `AuthForm` from a client component of your own:

```tsx
// app/sign-in/SignIn.tsx
'use client';
import { AuthForm, AuthPage, ThemeSwitch } from '@starlove/ui-react';

export function SignIn({ error, token }: { error?: string; token: string }) {
  return (
    <AuthPage star="/star.png" tools={<ThemeSwitch />}>
      <AuthForm action="/api/sign-in" error={error}>
        <input type="hidden" name="csrf" value={token} />
      </AuthForm>
    </AuthPage>
  );
}
```

```tsx
// app/sign-in/page.tsx (a server component)
import '@starlove/ui/components/sky';
import '@starlove/ui/templates/auth';
import '@starlove/ui/components/theme-switch';
import { SignIn } from './SignIn';

export default async function Page() {
  return <SignIn token={await csrfToken()} />;
}
```

The client component still renders on the server first, so the form works before hydration. Serve `theme-init.js` from `public/` and load it as a blocking `<script src="/theme-init.js">` in the root layout's `<head>`.

## Options

`initSkies()` takes the full turn's options as `{ turn: {…} }`; see [the sky's options](../components/sky.md#options). The template has no options of its own.

`<AuthPage>` props:

| Prop | Default | What it does |
| --- | --- | --- |
| `star` | required | The image at the pole: the app's star, square, decorative. |
| `starSize` | `76` | The star image's width and height, in px. |
| `title` | `"Sign in"` | The page's heading. |
| `titleId` | from `useId` | The heading's id. |
| `brand` | | A line above the heading: the app's mark and name. |
| `lede` | | A sentence under the heading. |
| `alt` | | Another way to sign in, under a divider. |
| `altLabel` | `"or"` | The divider's word. |
| `altNeedsScript` | `true` | Whether `alt` is hidden without JavaScript (`data-js-only`). |
| `note` | | A footnote. |
| `tools` | | The card's foot: the Night/Day switch, say. |
| `sky` | | The full turn's options. Read once, on mount. |

`<AuthForm>` props (plus any `<form>` attribute):

| Prop | Default | What it does |
| --- | --- | --- |
| `error` | | The message after a failed try. Fields are `aria-invalid` while it shows. |
| `usernameLabel` | `"Username or email"` | |
| `passwordLabel` | `"Password"` | |
| `submitLabel` | `"Sign in"` | |
| `usernameName` / `passwordName` | `"username"` / `"password"` | The fields' names, as the server reads them. |
| `usernameType` | `"text"` | `"email"` when only an email address will do. |
| `defaultUsername` | | The username to fill in again after a failed try. |
| `forgot` | | The forgotten-password link. |
| `method` | `"post"` | |

## Accessibility

- Everything in the card gets a 2px focus ring at 3:1 or more on the card, in both themes.
- The heading names the form; the form is a landmark. Don't add `autofocus`.
- One `role="alert"` region, named by every field. Don't add a second live region for the same message.
- The fields and buttons are ss-ui's element-first ones, so the design blend restyles them here too.
- Logical properties throughout, so `dir="rtl"` mirrors it.
- The sky and the star are `aria-hidden`; the star image has `alt=""`.

## Theming

The card follows the theme (parchment by day, the night's paper by night); the sky around it is always night. The Starscape mapping is zero-specificity.

| Card | Page |
| --- | --- |
| `--auth-card-width` (`28rem`), `--auth-card-pad`, `--auth-card-radius`, `--auth-card-bg`, `--auth-card-fg`, `--auth-card-muted`, `--auth-card-line`, `--auth-card-shadow`, `--auth-focus`, `--auth-error` | `--auth-gutter`, `--auth-pad-block`, `--auth-star-space` (the sky around the star on phones), and the full turn's `--sky-turn-*` |

## Pitfalls

- A space or newline inside an "empty" error region makes it take room and may be announced. Render nothing at all when there's no message.
- Don't put a passkey or any script-only control outside `data-js-only`: without JavaScript it would show and do nothing.
- Don't import the root `@starlove/ui` for this page. Import the sky, the template and the switch on their own (see [Implementation Rules](../agents/implementation-rules.md)).
- In Next.js, rendering `AuthPage` from a server component fails: it uses context and effects. Wrap it in a client component as above.
- The template doesn't sign anyone in. Rate limiting, CSRF, the session and the error wording are the app's.
