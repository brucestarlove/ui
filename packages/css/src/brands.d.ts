import type { Brand, BrandSlug } from './brands-data.js';

export type { Brand, BrandSlug };

/** Every brand by its slug (the named exports of `@starlove/ui/brands-data`). */
export const BRANDS: Readonly<Record<BrandSlug, Brand>>;

/**
 * The slug of the brand a host belongs to, or null. Lower-cased, a leading
 * `www.` is a subdomain like any, a subdomain of a listed host matches (`gist.github.com`), a
 * lookalike does not (`github.com.evil.example`). Never throws.
 */
export function brandForHost(host: unknown): BrandSlug | null;

/**
 * The slug of the brand a web address points at, or null. Only `http` and
 * `https` addresses are read; anything unparseable answers null. Never throws,
 * never makes a request.
 */
export function brandForUrl(url: unknown): BrandSlug | null;

/**
 * A brand's mark as an SVG string: 24 by 24, `fill="currentColor"`, hidden from
 * screen readers unless `title` is given (an escaped `<title>`, `role="img"`).
 * An unknown slug answers an empty string.
 */
export function brandSvg(slug: unknown, options?: { title?: string }): string;
