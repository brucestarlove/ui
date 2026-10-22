import { useEffect, useRef } from 'react';
import {
  setupTooltipPlacement,
  type TooltipPlacementOptions,
} from '@starlove/ui/tooltip-placement';

export type { TooltipPlacementOptions };

/**
 * Mount the tooltip placement engine (`@starlove/ui/tooltip-placement`) for
 * every element carrying `data-tooltip` and an optional
 * `data-tooltip-placement="top|bottom|left|right"` (default "top"):
 *
 * - When the preferred direction would clip the viewport, it flips to the
 *   opposite side via `data-tooltip-resolved`.
 * - A tooltip never opens underneath a sticky or fixed header: room above is
 *   measured from the header's bottom (found by `header`, default
 *   `"header, .topbar"`, or given as `insetTop`).
 * - Escape hides the tooltip on show without moving the pointer or focus
 *   (WCAG 1.4.13); the next hover or focus shows it again.
 *
 * Call once near the root of your app:
 *
 *   useTooltipPlacement();
 *
 * Tunable:
 *
 *   useTooltipPlacement({ verticalGap: 60, horizontalGap: 200 });
 *   useTooltipPlacement({ header: '.site-header' });             // your own header
 *   useTooltipPlacement({ insetTop: () => bar.current?.getBoundingClientRect().bottom ?? 0 });
 *
 * A function `insetTop` may change on every render: the latest one is
 * called. Hooks share one engine (reference counted), and the first one's
 * options hold until they have all unmounted.
 *
 * Pair with `import '@starlove/ui/components/tooltip';`.
 */
export function useTooltipPlacement(options?: TooltipPlacementOptions): void {
  const insetTop = options?.insetTop;
  const latest = useRef(insetTop);
  latest.current = insetTop;
  const isFn = typeof insetTop === 'function';
  useEffect(() => {
    const inset: TooltipPlacementOptions['insetTop'] = isFn
      ? (el: Element) => {
          const f = latest.current;
          return typeof f === 'function' ? f(el) : (f ?? 0);
        }
      : (latest.current as number | undefined);
    return setupTooltipPlacement({
      verticalGap: options?.verticalGap,
      horizontalGap: options?.horizontalGap,
      header: options?.header,
      ...(inset === undefined ? {} : { insetTop: inset }),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options?.verticalGap, options?.horizontalGap, options?.header, isFn ? 'function' : insetTop]);
}
