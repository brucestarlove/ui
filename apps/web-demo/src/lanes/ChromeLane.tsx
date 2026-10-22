// Site chrome: the phone menu (nav-dialog), the header lift (scroll-aware),
// and tooltips that clear the top bar and go on Escape (tooltip-placement).
// The app mounts useTooltipPlacement() and useScrollAware() for the top bar
// once, in ComponentsGallery; this lane adds a scroll-aware bar of its own.
import { useEffect, useRef, useState, type RefObject } from 'react';
import { NavDialog, NavDialogTrigger, tooltip, useScrollAware } from '@starlove/ui-react';
import './chrome-lane.css';

const LINKS = [
  { href: '#main', label: 'Components', current: true },
  { href: '#site-chrome', label: 'Site chrome' },
  { href: '#site-chrome-map', label: 'Site map' },
];

function Brand() {
  return (
    <a className="chrome-demo-brand" href="#main" aria-label="Starscape UI, top of the page">
      <img src="/Starscape-Star.png" alt="" width={28} height={28} />
      <span>Starscape</span>
    </a>
  );
}

const links = LINKS.map((l) => (
  <a key={l.href} href={l.href} aria-current={l.current ? 'page' : undefined}>
    {l.label}
  </a>
));

/** An attribute's value, kept in step as something else sets it. */
function useAttribute(ref: RefObject<Element | null>, name: string): string | null {
  const [value, setValue] = useState<string | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setValue(el.getAttribute(name));
    read();
    const watch = new MutationObserver(read);
    watch.observe(el, { attributes: true, attributeFilter: [name] });
    return () => watch.disconnect();
  }, [ref, name]);
  return value;
}

export function ChromeLane() {
  const bar = useRef<HTMLElement>(null);
  // starscape.biz's header lift: data-elevated="true" once the page passes 24 px.
  useScrollAware({ target: bar, attribute: 'data-elevated', threshold: 24 });
  const elevated = useAttribute(bar, 'data-elevated');

  return (
    <section className="lane lane-span-2" id="site-chrome">
      <header className="lane-head">
        <h3 className="lane-title">Site chrome</h3>
        <span className="lane-subtitle">nav-dialog · scroll-aware · tooltip-placement</span>
      </header>
      <div className="lane-body lane-stack">
        <header className="chrome-demo-bar" ref={bar}>
          <Brand />
          <nav className="chrome-demo-nav" aria-label="Demo site">
            {links}
          </nav>
          <NavDialogTrigger controls="site-chrome-menu" fallbackHref="#site-chrome-map">
            Menu
          </NavDialogTrigger>
        </header>
        <p className="chrome-demo-note">
          <strong>Menu</strong> opens a full-screen native dialog. Esc, Close, any link, or widening
          the window past 1200 px closes it, and focus goes back to the button. Without JavaScript,
          Menu is a link to the site map below. An app shows Menu only below its own breakpoint.
        </p>
        <p className="chrome-demo-note">
          <strong>The bar lifts</strong> once the page scrolls past 24 px: now{' '}
          <code>data-elevated="{elevated ?? 'false'}"</code>. That's <code>useScrollAware</code> with a
          target and an attribute, as starscape.biz's header has it; the top bar's glass is the same
          module on <code>body.is-scrolled</code>.
        </p>
        <div className="chrome-demo-tips" role="group" aria-label="Tooltips">
          <button type="button" {...tooltip('Saves a copy')}>
            Save
          </button>
          <button type="button" {...tooltip('Shares a link')}>
            Share
          </button>
          <button type="button" {...tooltip('Opens the help', 'bottom')}>
            Help
          </button>
        </div>
        <p className="chrome-demo-note">
          <strong>Tooltips:</strong> hover or focus a button, then press Esc. The tooltip goes, and the
          pointer and focus stay where they are; the next hover or focus brings it back. Scroll this
          row up to just under the top bar, and the tooltip opens below instead of underneath it.
        </p>
        <nav className="chrome-demo-map" id="site-chrome-map" aria-label="Site map">
          {links}
        </nav>
      </div>
      <NavDialog
        id="site-chrome-menu"
        brand={<Brand />}
        closeMedia="(min-width: 1200px)"
        foot={
          <a className="chrome-demo-cta" href="#site-chrome-map">
            Start a project
          </a>
        }
      >
        {links}
      </NavDialog>
    </section>
  );
}
