import * as React from 'react';
import { initGalleries, type GalleryOptions } from '@starlove/ui/gallery';
import { cx } from './cx';

export interface GalleryImage {
  /** The full-size image: the lightbox's file, and the link without JavaScript. */
  href: string;
  /** The thumbnail's file. */
  thumb: string;
  /** Thumbnail densities, e.g. `"/a-480.webp 2x"`. */
  thumbSrcSet?: string;
  /** Real alt text: the lightbox reads it out too. */
  alt: string;
  /** The full size's dimensions, so the lightbox sizes the image before it loads. */
  width?: number;
  height?: number;
  /** Full-size width candidates, e.g. `"/a-960.webp 960w, /a-2400.webp 2400w"`. */
  srcSet?: string;
  /** Optional text under the image in the lightbox. */
  caption?: string;
}

export interface GalleryProps
  extends Omit<React.HTMLAttributes<HTMLUListElement>, 'children'> {
  images: GalleryImage[];
  /** The list's accessible name, which the lightbox takes too ("Screenshots"). */
  label: string;
  /** The thumbnails' drawn size, for their width/height attributes (4:3 by default). */
  thumbWidth?: number;
  thumbHeight?: number;
  /** Translated words for the lightbox. Read once, on mount. */
  labels?: GalleryOptions['labels'];
}

/**
 * Enhance your own `[data-gallery]` markup with the lightbox: mounts on the
 * element, tears down on unmount. Items are read when the lightbox opens, so a
 * re-rendered list needs nothing more.
 *
 *   const ref = useRef<HTMLUListElement>(null);
 *   useGallery(ref);
 */
export function useGallery(
  ref: React.RefObject<HTMLElement | null>,
  options?: GalleryOptions,
): void {
  const opts = React.useRef(options);
  React.useEffect(() => {
    if (!ref.current) return;
    return initGalleries(ref.current, opts.current);
  }, [ref]);
}

/**
 * Thumbnails that open in a lightbox. Without JavaScript (or before hydration)
 * each thumbnail is a plain link to its full image. The lightbox is a native
 * `<dialog>` appended to `<body>`, outside the tree React manages.
 *
 * Pair with `import '@starlove/ui/components/gallery';`.
 */
export const Gallery = React.forwardRef<HTMLUListElement, GalleryProps>(
  function Gallery(
    { images, label, thumbWidth = 240, thumbHeight = 180, labels, className, ...rest },
    forwarded,
  ) {
    const local = React.useRef<HTMLUListElement | null>(null);
    const setRef = React.useCallback(
      (node: HTMLUListElement | null) => {
        local.current = node;
        if (typeof forwarded === 'function') forwarded(node);
        else if (forwarded) forwarded.current = node;
      },
      [forwarded],
    );
    useGallery(local, { labels });

    return (
      <ul
        ref={setRef}
        className={cx('gallery', className)}
        data-gallery=""
        aria-label={label}
        {...rest}
      >
        {images.map((img) => (
          <li key={img.href}>
            <a
              className="gallery-link"
              href={img.href}
              data-width={img.width}
              data-height={img.height}
              data-srcset={img.srcSet}
              data-caption={img.caption}
            >
              <img
                src={img.thumb}
                srcSet={img.thumbSrcSet}
                width={thumbWidth}
                height={thumbHeight}
                alt={img.alt}
                loading="lazy"
                decoding="async"
              />
            </a>
          </li>
        ))}
      </ul>
    );
  },
);
