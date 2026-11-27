# Theme

Starscape is system-first. With no theme attribute, the browser and operating system decide the color scheme. A person's choice is stored once and applied to `<html data-theme>` before the first paint, so no page flashes the wrong theme. Since 3.4 one plain-JS module, `@starlove/ui/prefs`, keeps the choice, and a small blocking script, `@starlove/ui/theme-init`, applies it early. Two controls set it: the sun/moon button for the playful apps, and the Night/Day switch for the professional surfaces. Both store `light` or `dark`.

## Modes

| Mode | Attribute | Behavior |
| --- | --- | --- |
| `system` | no attribute | Follow `prefers-color-scheme`. |
| `light` | `data-theme="light"` | Force the parchment palette. |
| `dark` | `data-theme="dark"` | Force the starscape palette. |

`data-theme="dark"` in the page's own markup makes dark the app's default until someone chooses.

## What lives on `<html>`

| Attribute | Means | Absent |
| --- | --- | --- |
| `data-theme="light\|dark"` | The theme. | Follow the OS. |
| `data-motion="reduce\|full"` | Reduced or full motion (see [Motion](motion.md)). | Follow the OS. |
| `data-shot` | Capture mode: one still frame, for screenshots and social cards. | Normal. |
| `data-js` | JavaScript runs, so controls that need it show. | They stay hidden. |

## Imports

```ts
import { initPrefs, setTheme, resolvedTheme, onPrefs } from '@starlove/ui/prefs';
import '@starlove/ui/components/theme-switch';   // the Night/Day switch
import '@starlove/ui/components/topbar-btn';     // the sun/moon button's look
import '@starlove/ui/components/theme-toggle';   // the sun/moon button's icons
```

`@starlove/ui/theme-init` is not a module. It is a classic script, served as a file.

## 1. Before first paint: `theme-init`

Load `theme-init.js` as a **blocking classic script in `<head>`**, after any `theme-color` meta and before the CSS. It must be **a file, not an inline script**, so a strict CSP of `script-src 'self'` allows it.

```html
<html lang="en" data-theme="dark">   <!-- optional: the app's default until someone chooses -->
<head>
  <meta name="theme-color" content="#1a1a2e" data-light="#f5ecd6" data-dark="#1a1a2e">
  <script src="/theme-init.js"></script>
  <link rel="stylesheet" href="/app.css">
</head>
```

Get the file one of two ways:

- Copy it from `node_modules/@starlove/ui/src/theme-init.js` into your public folder.
- Or import its URL in Vite or Astro: `@starlove/ui/theme-init?url`.

It does four things, in plain ES5 so it runs everywhere:

1. Sets `<html data-js>`.
2. Applies the saved theme and motion from `localStorage`, unless a preview parameter asks otherwise.
3. Sets `data-shot` when the address has `?shot`.
4. Points the `theme-color` meta at its `data-light` or `data-dark` value.

With nothing saved, the page keeps what its markup says, or follows the OS.

## 2. After it: `initPrefs()`

Call `initPrefs()` once, from a module. It wires every theme and motion control on the page with one click listener, keeps the `theme-color` meta and `aria-pressed` in step, and follows the OS and other tabs. React's `useTheme`, `useMotion`, `<ThemeToggle>` and `<ThemeSwitch>` call it for you.

```js
import { initPrefs, setTheme, onPrefs } from '@starlove/ui/prefs';

const undo = initPrefs();
onPrefs(({ theme, resolvedTheme, motion, reducedMotion }) => {
  // redraw a canvas, pause a loop
});
setTheme('light');                    // 'light' | 'dark' | 'system'; saved
setTheme('dark', { save: false });    // this page only
```

`initPrefs()` is safe to call from several places: each call returns its own undo, and the listeners go when the last one is undone. On the page's first call it also applies the saved choices, for apps without `theme-init`; that happens after the first paint, so such a page can flash. Without a DOM (server rendering) every reader returns the default and every writer does nothing.

### The module's exports

| Export | What it does |
| --- | --- |
| `initPrefs(options?)` | Wires the controls, the meta, the OS and other tabs. Returns an undo. |
| `setTheme(mode, { save? })` / `setMotion(mode, { save? })` | Sets, saves (unless `save: false`) and tells everyone. |
| `themeMode()` / `resolvedTheme()` | The mode on `<html>` (`system` when absent), and the theme in effect. |
| `motionMode()` / `reducedMotion()` | The same for motion. |
| `capture()` | Whether capture mode is on. |
| `onPrefs(fn)` | Calls `fn({ theme, resolvedTheme, motion, reducedMotion })` on every change. Returns an unsubscribe. |
| `initialPrefs(search, stored)` | The rule `theme-init` applies, as a pure function. |
| `PREFS_EVENT` | `'starscape:prefs'`, fired on `document` on every change. |
| `THEME_KEY` / `MOTION_KEY` | `'starscape-theme'` / `'starscape-motion'`. |
| `LABELS` | The sun/moon button's words: `toLight`, `toDark`. |

## Storage keys and legacy migration

Choices are saved in `localStorage` as `starscape-theme` and `starscape-motion`, the keys `useTheme` and `useMotion` have always used. If storage is blocked, the choice lasts for the page.

An app with an older key moves it over once:

```js
// When the old key already holds light, dark or system:
initPrefs({ legacy: { theme: 'mab_theme' } });

// When its words differ (starscape.biz stored night/day; Orbit stored true/false for reduced motion):
initPrefs({ legacy: { theme: { key: 'ss-theme', map: { night: 'dark', day: 'light' } } } });
initPrefs({ legacy: { motion: { key: 'mab_reduce_motion', map: { true: 'reduce', false: 'full' } } } });
```

A choice already saved under the shared key wins, and the old key is removed. Otherwise the old value is mapped and written to the shared key, and the old key is removed only once the shared key holds the choice. A value the spec can't read stays where it was, so a corrected spec can still move it later: nothing is lost. `legacy.motion` works the same. In React, pass the same options to `useTheme(options)`; they count on the page's first mount.

`theme-init` reads only the shared keys, so on the first visit after an app moves over, the page shows the default (or the OS's) theme until `initPrefs` runs. To keep that one view right too, have the app's own pre-paint script (a file, under a strict CSP) map its old key onto `<html data-theme>`; `initPrefs` still moves the key.

## Previews

These apply without being saved, for checking a page or making a capture:

- `?theme=light|dark|system`
- `?motion=reduce|full|system`
- `?shot` for capture mode

## The two controls

Both drive the same preference and both store `light` or `dark`. Use the one that fits the product's register. Keep both looks as they are; don't merge them into one. Each is right on first paint, because its look comes from `<html data-theme>`, and each shows only once JavaScript runs (`data-js`).

| Control | Register | Apps |
| --- | --- | --- |
| The sun/moon button | Playful | Orbit, Nebula |
| The Night/Day switch | Professional | starscape.biz, sign-in and identity pages |

### The sun/moon button

One button that flips light and dark, in `topbar-btn`'s periwinkle-by-day, navy-by-night wash. It shows the theme in effect (the moon by night). Its label says what a press will do ("Switch to light theme").

```html
<button type="button" class="topbar-btn" data-variant="theme" data-theme-toggle aria-label="Switch theme">
  <svg class="topbar-icon" data-icon="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor"
       stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="4.5"/>
    <path d="M12 2v2.2M12 19.8V22M3.5 12H5.7M18.3 12h2.2M5.6 5.6l1.5 1.5M16.9 16.9l1.5 1.5M5.6 18.4l1.5-1.5M16.9 7.1l1.5-1.5"/>
  </svg>
  <svg class="topbar-icon" data-icon="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
       stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
  </svg>
</button>
```

Translate its label per button with `data-label-to-light` and `data-label-to-dark`, or for the whole page with `initPrefs({ labels: { toLight, toDark } })`.

### The Night/Day switch

Two words in a pill, mono and spaced. The values are always `light` and `dark`; the words are the product's. Add a third button with `data-set-theme="system"` for a word that follows the OS.

```html
<div class="theme-switch" role="group" aria-label="Theme">
  <button type="button" data-set-theme="dark" aria-pressed="false">Night</button>
  <button type="button" data-set-theme="light" aria-pressed="false">Day</button>
</div>
```

Without a System button, the theme in effect shows as pressed, even in system mode.

### Other controls

| Markup | What it does |
| --- | --- |
| `<button data-set-theme="light\|dark\|system">` | Sets the theme; `aria-pressed` kept in step. |
| `<button data-theme-toggle>` | Flips light and dark. |
| `<button data-set-motion="reduce\|full\|system">` | Sets motion; `aria-pressed` kept in step. |
| `<meta name="theme-color" data-light="…" data-dark="…">` | The browser chrome follows the theme. |

## Astro

```astro
---
import '@starlove/ui/components/theme-switch';
---
<html lang="en">
  <head>
    <meta name="theme-color" content="#f5ecd6" data-light="#f5ecd6" data-dark="#1a1a2e">
    <script is:inline src="/theme-init.js"></script>   <!-- copied into public/ -->
  </head>
  <body>
    <div class="theme-switch" role="group" aria-label="Theme">
      <button type="button" data-set-theme="dark" aria-pressed="false">Night</button>
      <button type="button" data-set-theme="light" aria-pressed="false">Day</button>
    </div>
    <script>
      import { initPrefs } from '@starlove/ui/prefs';
      initPrefs();
    </script>
  </body>
</html>
```

`is:inline` keeps the tag as written: a blocking classic script with a `src`, which Astro doesn't bundle.

## React

```tsx
import '@starlove/ui/components/topbar-btn';
import '@starlove/ui/components/theme-toggle';
import '@starlove/ui/components/theme-switch';
import { ThemeToggle, ThemeSwitch, useTheme } from '@starlove/ui-react';

<ThemeToggle />                       {/* Orbit, Nebula */}
<ThemeSwitch />                       {/* starscape.biz, sign-in, identity */}
<ThemeSwitch darkLabel="Dark" lightLabel="Light" systemLabel="Auto" />

function ThemeMenu() {
  const { mode, resolved, setMode } = useTheme();
  return (
    <button type="button" onClick={() => setMode(resolved === 'dark' ? 'light' : 'dark')}>
      Theme: {mode}
    </button>
  );
}
```

`useTheme()` returns `{ mode, resolved, setMode }`: `mode` is the stored preference (`system | light | dark`), `resolved` the theme in effect (`light | dark`), and `setMode` saves and applies it. It reads the state from `<html>`, so an app's markup default holds until someone chooses, and it stays in step with every other control on the page.

| Component | Prop | Default |
| --- | --- | --- |
| `ThemeToggle` | `labelToLight` | `"Switch to light theme"` |
| `ThemeToggle` | `labelToDark` | `"Switch to dark theme"` |
| `ThemeSwitch` | `darkLabel` / `lightLabel` | `"Night"` / `"Day"` |
| `ThemeSwitch` | `systemLabel` | none (no third button) |
| `ThemeSwitch` | `label` | `"Theme"` (the group's name) |

Call `event.preventDefault()` in your own `onClick` on `<ThemeToggle>` to handle the press yourself.

## Plain JavaScript

```js
document.documentElement.setAttribute('data-theme', 'dark');
document.documentElement.removeAttribute('data-theme');
```

Removing the attribute returns the page to system mode. Prefer `setTheme()`: it also saves the choice and tells every control.

## Accessibility

- The Night/Day buttons carry `aria-pressed`, kept in step by `prefs`. The group has an accessible name (`aria-label="Theme"`).
- The sun/moon button's `aria-label` says what a press will do, not what the theme is.
- Both controls hide until `data-js`, so a page without JavaScript never shows a control that does nothing.
- The Night/Day switch has a 2px focus outline and a forced-colors style.

## Theming

| Control | Properties |
| --- | --- |
| Night/Day switch | `--theme-switch-line`, `--theme-switch-fg`, `--theme-switch-on-bg`, `--theme-switch-on-fg`, `--theme-switch-focus`, `--theme-switch-font` (mapped onto the tokens at zero specificity) |
| Sun/moon button | Its look is `topbar-btn`'s `data-variant="theme"`; `components/theme-toggle` only swaps the icons. |

## Pitfalls

- Don't inline `theme-init`. An inline script breaks under `script-src 'self'`, and a deferred or module script runs too late to stop the flash.
- Don't style a pressed state from `aria-pressed` alone. A long page paints before its script runs, and the switch visibly fades from one word to the other on every load. Style from `<html data-theme>`, as the switch does.
- Don't load both an app's old theme system and `prefs`. Migrate, values and storage key included (`initPrefs({ legacy })`).
- ss-pulse's own Night/Day `.theme-switch` stores `night`/`day`, and starscape-app has its own `[data-theme-toggle]`. Moving either to ss-ui's version is a migration, not a mix.
- The sun/moon button needs `components/topbar-btn` for its look; `components/theme-toggle` alone only handles the icons.
