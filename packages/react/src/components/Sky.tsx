import * as React from 'react';
import {
  Sky as SkyEngine,
  initFullTurn,
  initSkyHero,
  type FullTurnOptions,
  type SkyHeroOptions,
  type SkyOptions,
} from '@starlove/ui/sky';
import { cx } from './cx';

export type { FullTurnOptions, SkyHeroOptions, SkyOptions };

/**
 * Draw a long-exposure sky in your own `.sky` container: mounts the engine on
 * the element and destroys it on unmount, so StrictMode's double mount leaves
 * one sky. Options are read once, on mount.
 *
 *   const ref = useRef<HTMLDivElement>(null);
 *   useSky(ref, { start: 0 });
 *   <div ref={ref} className="sky" aria-hidden="true" />
 *
 * Pair with `import '@starlove/ui/components/sky';`.
 */
export function useSky(ref: React.RefObject<HTMLElement | null>, options?: SkyOptions): void {
  const opts = React.useRef(options);
  React.useEffect(() => {
    if (!ref.current) return;
    const sky = new SkyEngine(ref.current, opts.current);
    return () => sky.destroy();
  }, [ref]);
}

/**
 * starscape.biz's hero on your own `[data-sky-hero]` section (a `.sky`, a
 * `[data-sky-pole]` star, an optional `.sky-wordmark`): the exposure grows as
 * the hero scrolls away and while it stays on screen. Options are read once.
 *
 * Pair with `import '@starlove/ui/components/sky';`.
 */
export function useSkyHero(ref: React.RefObject<HTMLElement | null>, options?: SkyHeroOptions): void {
  const opts = React.useRef(options);
  React.useEffect(() => {
    if (!ref.current) return;
    return initSkyHero(ref.current, opts.current);
  }, [ref]);
}

/**
 * starscape.biz's full turn on your own `[data-sky-turn]` section: it starts
 * when the section comes near and completes one sidereal day as it arrives,
 * centred on its `[data-sky-pole]` star, always night. Options are read once.
 *
 * Pair with `import '@starlove/ui/components/sky';`.
 */
export function useFullTurn(ref: React.RefObject<HTMLElement | null>, options?: FullTurnOptions): void {
  const opts = React.useRef(options);
  React.useEffect(() => {
    if (!ref.current) return;
    return initFullTurn(ref.current, opts.current);
  }, [ref]);
}

export interface SkyProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The engine's options (sky.d.ts), read once, on mount. */
  options?: Omit<SkyOptions, 'pole'>;
  /** The element at the celestial pole, usually a star image beside the sky. */
  pole?: React.RefObject<Element | null>;
}

/**
 * A long-exposure sky: the `.sky` container, decorative (`aria-hidden`), that
 * fills its nearest positioned ancestor. Without JavaScript, and until the
 * engine draws, it's CSS's still night sky. Give the ancestor `position` and
 * `isolation: isolate`, as `.sky-hero` and `.sky-turn` have.
 *
 *   <section className="sky-turn">
 *     <Sky pole={star} options={{ alwaysNight: true, start: 150, max: 360, drift: 0 }} />
 *     <div ref={star} className="sky-turn-star" aria-hidden="true"><img src="/star.png" alt="" /></div>
 *   </section>
 *
 * Pair with `import '@starlove/ui/components/sky';`.
 */
export const Sky = React.forwardRef<HTMLDivElement, SkyProps>(function Sky(
  { options, pole, className, ...rest },
  forwarded,
) {
  const local = React.useRef<HTMLDivElement | null>(null);
  const setRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      local.current = node;
      if (typeof forwarded === 'function') forwarded(node);
      else if (forwarded) forwarded.current = node;
    },
    [forwarded],
  );
  const opts = React.useRef(options);
  React.useEffect(() => {
    if (!local.current) return;
    // Refs are set before effects run, so the pole is in the page by now.
    const sky = new SkyEngine(local.current, { ...opts.current, pole: pole?.current ?? null });
    return () => sky.destroy();
  }, [pole]);

  return <div ref={setRef} className={cx('sky', className)} aria-hidden="true" {...rest} />;
});
