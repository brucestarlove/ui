import * as React from 'react';
import { BRANDS } from '@starlove/ui/brands';
import type { BrandSlug } from '@starlove/ui/brands';

export interface BrandIconProps
  extends Omit<React.SVGAttributes<SVGSVGElement>, 'children' | 'viewBox' | 'fill' | 'role'> {
  /** Which brand's mark to draw (`github`, `x`, `youtube`, …). The slugs are
   *  the named exports of `@starlove/ui/brands-data`; `brandForUrl()` in
   *  `@starlove/ui/brands` finds one for an address. An unknown slug renders
   *  nothing. */
  brand: BrandSlug | (string & {});
  /** The mark's name for a screen reader, for when it stands alone (a link
   *  that is only the mark). Leave it off beside the brand's name: the mark is
   *  then hidden from assistive technology. */
  title?: string;
}

/**
 * A brand's mark as an inline SVG, 1em square, drawn in the text's colour.
 * Needs no CSS file and no `data:` allowance in a Content-Security-Policy; the
 * CSS-only twin for pages with no React is `components/brand-icon`. Beside the
 * brand's name it is decoration (hidden from screen readers); give it `title`
 * when it stands alone. An unknown `brand` renders nothing and never throws.
 * The marks belong to their owners (the package's `src/NOTICE`).
 *
 *   <a href="https://github.com/starlove/ui"><BrandIcon brand="github" /> starlove/ui</a>
 *   <a href="https://github.com/starlove"><BrandIcon brand="github" title="GitHub" /></a>
 *
 * Size comes from `width` and `height` attributes (1em), not a `style`, so a
 * strict Content-Security-Policy has nothing to refuse when the page is
 * rendered on a server. In a line of text it sits on the baseline; in a flex
 * row (`align-items: center`) it centres. `className`, `style`, `width`,
 * `height` and the ref pass through.
 */
export const BrandIcon = React.forwardRef<SVGSVGElement, BrandIconProps>(
  function BrandIcon({ brand, title, ...rest }, ref) {
    const mark = typeof brand === 'string' && Object.prototype.hasOwnProperty.call(BRANDS, brand) ? BRANDS[brand as BrandSlug] : null;
    if (!mark) return null;
    const named = typeof title === 'string' && title !== '';
    return (
      <svg
        width="1em"
        height="1em"
        {...rest}
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="currentColor"
        focusable="false"
        role={named ? 'img' : undefined}
        aria-hidden={named ? undefined : true}
        data-brand={mark.slug}
      >
        {named ? <title>{title}</title> : null}
        <path d={mark.path} />
      </svg>
    );
  },
);
