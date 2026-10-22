/**
 * Whether a URL may go in a link or an image: a relative URL, or an http,
 * https or mailto one (`data:image/…` too, with `image: true`). Read the way
 * browsers read schemes, so `java\tscript:` and ` JavaScript:` are refused.
 */
export function isSafeUrl(url: unknown, options?: { image?: boolean }): boolean;
