# Brand Marks

A link to a known site shows that site's own mark, from one set every Starscape app and site shares: GitHub's for github.com, X's for x.com and twitter.com, and so on, 42 brands. The marks are drawn in the text's colour, never in each brand's own: black GitHub on night navy and brand blues on tinted pills fail contrast, and one ink keeps a row of them calm.

Three pieces read one data file:

| Piece | For | Needs |
| --- | --- | --- |
| `@starlove/ui/brands-data` | the data: each brand's slug, name, path and hosts | nothing |
| `@starlove/ui/brands` | which brand an address belongs to, and the mark as an SVG string | nothing |
| `components/brand-icon` | the mark as a mask, for static pages with no script | `img-src data:` in a strict policy |
| `<BrandIcon>` in `@starlove/ui-react` | the mark as an inline SVG | nothing |

## When to use it

- Beside the name of a link to a site: Orbit's Related Links, starscape.biz's profile links, a footer.
- Not for a brand that is not in the set. Draw nothing, or use the app's own placeholder. Never draw a brand's mark by hand or take one from another source.
- Not to say "we work with" or "endorsed by". The marks belong to their owners and are here only to point at their sites (`packages/css/src/NOTICE`).

## The set

github, gitlab, codeberg, x, bluesky, mastodon, threads, youtube, twitch, discord, reddit, instagram, facebook, tiktok, telegram, whatsapp, signal, matrix, substack, medium, patreon, kofi, opencollective, steam, itchdotio, spotify, bandcamp, soundcloud, figma, notion, obsidian, npm, cloudflare, vercel, googledrive, googledocs, dropbox, trello, linear, stackoverflow, wikipedia, cardano.

Not in the set: LinkedIn and Hacker News, because Simple Icons 16.39.0 carries no mark for either (its Y Combinator mark is another brand's). A brand the release doesn't carry is left out, never drawn by hand or taken from elsewhere. Forgejo is left out as well: Simple Icons records its mark as CC-BY-SA-4.0, and the set stays CC0-1.0.

The slugs are Simple Icons' own, so `itchdotio` and `kofi` read oddly but match their source.

## The data

```ts
import { github, x } from '@starlove/ui/brands-data';

github; // { slug: 'github', title: 'GitHub', path: 'M12 .297c…', hosts: ['github.com'] }
x.hosts; // ['x.com', 'twitter.com']
```

One named export per brand, so a bundle takes only the ones it names. `path` is the `d` of one path on a 24 by 24 grid. `hosts` are registrable hosts. Nothing outside this file knows where the paths came from: the header and `src/NOTICE` say (Simple Icons 16.39.0, CC0-1.0), and a different source can replace the file.

## The lookup and the renderer

```ts
import { BRANDS, brandForHost, brandForUrl, brandSvg } from '@starlove/ui/brands';

brandForUrl('https://gist.github.com/starlove/1');  // 'github'
brandForUrl('https://www.x.com/starscape');         // 'x'
brandForHost('Old.Reddit.com');                     // 'reddit'
brandForUrl('https://github.com.evil.example/');    // null
brandSvg('github', { title: 'GitHub' });            // '<svg … role="img"><title>GitHub</title><path d="…"/></svg>'
BRANDS.github.title;                                // 'GitHub'
```

| Function | Answers |
| --- | --- |
| `brandForHost(host)` | a slug or `null`. Lower-cased; a trailing dot and a port dropped; a subdomain of a listed host matches (`gist.github.com`, `www.` included); a lookalike does not (`notgithub.com`, `github.com.evil.example`). |
| `brandForUrl(url)` | a slug or `null`. Only `http` and `https` addresses are read (a string or a `URL`); a relative, unparseable or other-scheme address answers `null`. Credentials in the address don't count: `https://github.com@evil.example/` is evil.example. |
| `brandSvg(slug, { title? })` | an SVG string: `viewBox="0 0 24 24"`, `fill="currentColor"`, `aria-hidden="true"`. With a `title` it is `role="img"` with an escaped `<title>`. An unknown slug answers an empty string. |

They never throw, make no request, and do nothing when imported (the lookup's table is built on its first call). Mastodon lists only `mastodon.social`: other servers can't be known by host, so a link to `fosstodon.org` shows no mark unless the app says so.

## The CSS piece

```html
<link rel="stylesheet" href="@starlove/ui/components/brand-icon.css">

<a href="https://github.com/starlove/ui"><span class="brand-icon" data-brand="github"></span> starlove/ui</a>
```

```ts
import '@starlove/ui/components/brand-icon';
```

`.brand-icon` is an inline block of 1em, drawn as a mask in `currentColor`: the mark takes the link's colour, the hover colour and any theme's. It is empty markup, so it is decoration: the text beside it is the name. Alone in a link, name the link (`aria-label`), not the mark. No script is needed, and nothing moves, so there is nothing to stop under reduced motion.

The file is generated from the data by `scripts/build-brand-icon-css.mjs` (`node scripts/build-brand-icon-css.mjs`; `--check` exits 1 when it is stale), and a test reruns the script. It is not in `index.css`: its paths weigh about 16 KB gzipped, which only a page that shows brand marks should carry.

| Property | Default |
| --- | --- |
| `--brand-icon-size` | `1em` |
| `--brand-icon-mask` | each `[data-brand]` sets it; a slug the file doesn't know paints nothing |

Everything sits at zero specificity (`:where()`), so an app's plain class overrides it. In forced colours the mark keeps its place in the system's colour for what it sits in: text, a link or a button.

### What a strict Content-Security-Policy needs

A mask is an image fetch, and the marks are `data:` URIs, so a page that sets `img-src` needs `data:` in it: `img-src 'self' data:`. Under `img-src 'self'` alone (Starscape's identity pages) the browser refuses every mark, reports each to the page, and the box stays empty (checked in Chromium and WebKit: no pixel is drawn, not a solid square). A page under that policy uses `<BrandIcon>` or `brandSvg()` instead: inline SVG needs no allowance, and `brandSvg()`'s string goes in with the page's own templating, never with an inline `style`.

## React

```tsx
import { BrandIcon } from '@starlove/ui-react';

<a href="https://github.com/starlove/ui"><BrandIcon brand="github" /> starlove/ui</a>
<a href="https://github.com/starlove"><BrandIcon brand="github" title="GitHub" /></a>
```

| Prop | What it does |
| --- | --- |
| `brand` | A slug. An unknown one renders nothing and never throws. |
| `title` | The mark's name for a screen reader, when it stands alone (the second link above). Leave it off beside the brand's name: the mark is then `aria-hidden`. |

`forwardRef`, `className`, `style`, `width`, `height` and other SVG props pass through; `viewBox`, `fill` and `role` are fixed. The mark is an inline SVG sized 1em by `width` and `height` attributes, not a `style`, so a server-rendered page under a strict policy has nothing to refuse. It needs no CSS file. In a line of text it sits on the baseline; in a flex row (`align-items: center`) it centres. The React package's bundle takes all of the data (about 17 KB gzipped) through `@starlove/ui/brands`.

## Accessibility

- Beside a name the mark is decoration: `aria-hidden` (`<BrandIcon>`) or empty markup (CSS). Alone, the link or the mark carries the name, and the name is the brand's owner, not the word "icon".
- The mark is the text's colour, so it has the text's contrast, and a visited, hovered or focused link recolours it with the text. A mark that carries meaning alone (a link that is only the mark) needs 3:1 against its background (WCAG 1.4.11); the text colours already give that.
- A target of 24 by 24 px (WCAG 2.5.8) is the link's job, not the mark's: size the link, not the mark.

## Weight

| Piece | Gzipped |
| --- | --- |
| `brands.js` without the data | about 0.7 KB |
| `brands-data.js`, all 42 brands | about 16.7 KB |
| `brands.js` with the data | about 17.7 KB |
| `components/brand-icon.css` | about 16.2 KB |

`packages/css/test/brands-weight.test.mjs` holds each to a budget a few percent above this, so adding a brand shows there first.
