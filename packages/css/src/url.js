/**
 * Starscape UI — URL safety, shared by everything that puts a URL it didn't
 * write into a link, an image or a navigation: the star chart's renderer, the
 * gallery, and ui-react's links. Moved here from star-chart-render.js after
 * the 3.4.0 security review, so every module asks the same question the same way.
 *
 *   import { isSafeUrl } from '@starlove/ui/url';
 *   isSafeUrl('/projects/#orbit');                      // true
 *   isSafeUrl('java\tscript:alert(1)');                 // false
 *   isSafeUrl('data:image/png;base64,…', { image: true }); // true
 */

/**
 * Whether a URL may go in a link or an image: a relative URL, or an http,
 * https or mailto one (data:image too, for images). Browsers drop tabs and
 * newlines anywhere, and controls and spaces at the ends, before they read
 * the scheme, so `java\tscript:` is read as `javascript:` here too.
 *
 * @param {unknown} url
 * @param {{ image?: boolean }} [options] `image: true` also allows `data:image/…`
 * @returns {boolean}
 */
export function isSafeUrl(url, { image = false } = {}) {
  if (typeof url !== 'string') return false;
  const bare = url.replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, '').replace(/[\t\n\r]/g, '');
  const scheme = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(bare)?.[1].toLowerCase();
  if (!scheme) return true;
  if (scheme === 'http' || scheme === 'https') return true;
  if (image) return scheme === 'data' && /^data:image\//i.test(bare);
  return scheme === 'mailto';
}
