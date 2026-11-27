// The page's footer, as starscape.biz and starscape.app close theirs: the full
// turn (@starlove/ui's components/sky, useFullTurn), always night, with a block
// about the library where those sites have their contact and feedback, then
// the site map with who runs the page and Starscape's one privacy page. The
// full turn here is a page's own, at full width; the Sky lane shows the same
// recipe in a box.
import { useRef } from 'react';
import { useFullTurn } from '@starlove/ui-react';
import './site-footer.css';

const VERSION = __UI_VERSION__;

const COLUMNS: { id: string; title: string; links: { label: string; href: string }[] }[] = [
  {
    id: 'footer-apps',
    title: 'Built on it',
    links: [
      { label: 'Orbit', href: 'https://orbit.starscape.app' },
      { label: 'Nebula', href: 'https://nebula.starscape.app' },
      { label: 'starscape.app', href: 'https://starscape.app' },
      { label: 'starscape.biz', href: 'https://starscape.biz' },
    ],
  },
  {
    id: 'footer-library',
    title: 'The library',
    links: [
      { label: '@starlove/ui', href: 'https://www.npmjs.com/package/@starlove/ui' },
      { label: '@starlove/ui-react', href: 'https://www.npmjs.com/package/@starlove/ui-react' },
      { label: 'Source', href: 'https://github.com/brucestarlove/ui' },
    ],
  },
  {
    id: 'footer-starscape',
    title: 'Starscape',
    links: [
      { label: 'starscape.biz', href: 'https://starscape.biz' },
      { label: 'team@starscape.app', href: 'mailto:team@starscape.app' },
      { label: 'Privacy', href: 'https://starscape.biz/privacy/#apps' },
    ],
  },
];

export function SiteFooter() {
  const ref = useRef<HTMLElement>(null);
  useFullTurn(ref);
  const year = new Date().getFullYear();
  return (
    <footer ref={ref} className="site-footer sky-turn" data-sky-turn data-theme="dark" aria-labelledby="footer-title">
      <div className="sky" aria-hidden="true" />
      <div className="sky-turn-inner">
        <div className="sky-turn-copy footer-copy">
          <p className="eyebrow">Starscape UI · v{VERSION}</p>
          <h2 id="footer-title">Built for our apps.</h2>
          <p className="lede">
            The design system under Orbit, Nebula, Pulse, starscape.app and starscape.biz. Pure CSS with a thin React layer, MIT
            licensed and on npm.
          </p>
          <div className="sky-turn-actions">
            <code className="footer-install">pnpm add @starlove/ui</code>
            <a href="https://www.npmjs.com/package/@starlove/ui">@starlove/ui on npm</a>
          </div>
        </div>
      </div>
      {/* After the copy, so the star paints above the copy's scrim (components/sky). */}
      <div className="sky-turn-star" data-sky-pole aria-hidden="true">
        <img src="/Starscape-Star.png" alt="" width={76} height={76} />
      </div>
      <div className="footer-base" id="sitemap">
        <div className="footer-mark">
          <span className="footer-brand">Starscape UI</span>
          <span>Every component, live, by night and by day.</span>
          <span>© {year} Starscape LLC</span>
        </div>
        {COLUMNS.map((c) => (
          <nav key={c.id} aria-labelledby={c.id}>
            <h3 id={c.id}>{c.title}</h3>
            <ul>
              {c.links.map((l) => (
                <li key={l.href + l.label}>
                  <a href={l.href}>{l.label}</a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}
