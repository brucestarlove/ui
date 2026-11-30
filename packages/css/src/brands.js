/**
 * Starscape UI — brand marks: which brand a link belongs to, and its mark as an
 * SVG string. The paths live in brands-data.js (named exports, one for each
 * brand); this module reads them and holds no mark of its own. It never makes a
 * request and does nothing when imported.
 *
 *   import { brandForUrl, brandSvg } from '@starlove/ui/brands';
 *   brandForUrl('https://gist.github.com/x/1');   // 'github'
 *   brandForUrl('https://github.com.evil.example'); // null
 *   brandSvg('github', { title: 'GitHub' });      // '<svg … role="img"><title>GitHub</title>…'
 *
 * The mark is drawn in the text's colour (`fill="currentColor"`), never in the
 * brand's own: one ink keeps a row of them calm and readable in both themes.
 * Marks belong to their owners; see NOTICE.
 */

import * as data from './brands-data.js';

/** Every brand by its slug. */
export const BRANDS = data;

// Built on the first lookup, never at import: registrable host -> slug.
let byHost;

function index() {
  if (!byHost) {
    byHost = new Map();
    for (const slug of Object.keys(BRANDS)) {
      for (const host of BRANDS[slug].hosts) byHost.set(host, slug);
    }
  }
  return byHost;
}

// Letters, digits and hyphens in dot-separated labels: IDN input, brackets,
// paths, credentials and empty labels all fall out here.
const HOST = /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/;

/**
 * The slug of the brand a host belongs to, or null. Lower-cased, a trailing
 * dot dropped, a port ignored; a subdomain of a listed host matches
 * (`gist.github.com`, and `www.` is one like any), a lookalike does not (`notgithub.com`,
 * `github.com.evil.example`). Never throws.
 *
 * @param {unknown} host
 * @returns {string | null}
 */
export function brandForHost(host) {
  if (typeof host !== 'string') return null;
  let h = host.trim().toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
  if (!HOST.test(h)) return null;
  const hosts = index();
  // Walk up the labels, so `www.` and any other subdomain land on the host: a.b.github.com, b.github.com, github.com.
  for (let at = 0; ;) {
    const hit = hosts.get(h.slice(at));
    if (hit) return hit;
    const dot = h.indexOf('.', at);
    if (dot < 0) return null;
    at = dot + 1;
  }
}

/**
 * The slug of the brand a web address points at, or null. Only `http` and
 * `https` addresses are read; a relative or unparseable one, or any other
 * type, answers null. Never throws, never makes a request.
 *
 * @param {unknown} url a string, or a URL object
 * @returns {string | null}
 */
export function brandForUrl(url) {
  try {
    const text = typeof url === 'string' ? url : url instanceof URL ? url.href : '';
    const parsed = new URL(text);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return brandForHost(parsed.hostname);
  } catch {
    return null;
  }
}

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (text) => String(text).replace(/[&<>"']/g, (c) => ESCAPES[c]);

/**
 * A brand's mark as an SVG string: `viewBox="0 0 24 24"`, `fill="currentColor"`,
 * hidden from screen readers (`aria-hidden="true"`) unless `title` is given,
 * which becomes an escaped `<title>` and makes it `role="img"`. An unknown
 * slug answers an empty string, so the result is always safe to concatenate.
 *
 * @param {unknown} slug
 * @param {{ title?: string }} [options]
 * @returns {string}
 */
export function brandSvg(slug, options) {
  if (typeof slug !== 'string' || !Object.hasOwn(BRANDS, slug)) return '';
  const title = options?.title;
  const named = typeof title === 'string' && title !== '';
  const head = named ? 'role="img"' : 'aria-hidden="true"';
  const inner = named ? `<title>${esc(title)}</title>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" ${head} focusable="false">${inner}<path d="${esc(BRANDS[slug].path)}"/></svg>`;
}
