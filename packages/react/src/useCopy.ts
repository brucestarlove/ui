import { useEffect, useRef, type RefObject } from 'react';
import { initCopy, type CopyOptions } from '@starlove/ui/copy';

/**
 * Makes the copy buttons inside `ref` work (`@starlove/ui/copy`):
 * `button[data-copy="text"]` and `button[data-copy-target="#id"]`. Mounts on
 * the element and tears down on unmount; buttons rendered later work too.
 * Options are read once, on mount.
 *
 *   const ref = useRef<HTMLDivElement>(null);
 *   const id = useId();
 *   useCopy(ref);
 *   <div ref={ref}>
 *     <code id={id}>pnpm add @starlove/ui</code>
 *     <button type="button" data-copy-target={`#${id}`}>
 *       Copy<span className="visually-hidden"> the install command</span>
 *     </button>
 *   </div>
 *
 * The button's first text reads "Copied" for two seconds and a polite live
 * region says so. Pair with `import '@starlove/ui/components/copy';`, which
 * hides the buttons until JavaScript runs.
 */
export function useCopy(ref: RefObject<HTMLElement | null>, options?: CopyOptions): void {
  const opts = useRef(options);
  useEffect(() => {
    if (!ref.current) return;
    return initCopy(ref.current, opts.current);
  }, [ref]);
}
