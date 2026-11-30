import { BrandIcon } from '@starlove/ui-react';
import * as data from '@starlove/ui/brands-data';
import { brandForUrl } from '@starlove/ui/brands';
import '@starlove/ui/components/brand-icon';
import './brands-lane.css';

// Every brand, by name, as the CSS piece draws it (the module's namespace holds only brands).
const ALL = Object.values(data).sort((a, b) => a.title.localeCompare(b.title));

// What Orbit's Related Links will hold: a name and an address. The lookup picks the mark
// from the address; one that no brand claims gets the app's own placeholder (here a plain disc).
const RELATED = [
  { name: 'Repository', url: 'https://github.com/starlove/ui' },
  { name: 'Design thread', url: 'https://gist.github.com/starlove/7' },
  { name: 'Walkthrough', url: 'https://www.youtube.com/watch?v=starscape' },
  { name: 'Spec', url: 'https://docs.google.com/document/d/starscape' },
  { name: 'Sprint board', url: 'https://linear.app/starscape/team/ORB' },
  { name: 'Package', url: 'https://www.npmjs.com/package/@starlove/ui' },
  { name: 'Planning notes', url: 'https://notes.example.org/starscape' },
];

// A site footer's profile links: icon only, so each link carries its owner's name.
const PROFILES = ['github', 'x', 'bluesky', 'mastodon', 'youtube', 'discord', 'instagram', 'reddit'] as const;

/**
 * Brand marks for links to known sites: one mark for each of 42 brands, drawn in the text's
 * colour. The grid is the CSS piece (components/brand-icon: no script, a data: mask); the
 * related links are a React app's rows, the mark chosen from the address by brandForUrl() and
 * drawn as an inline SVG by <BrandIcon>; the footer is a static site's profile links, the CSS
 * piece again with the links named for their owners. The addresses are examples: the demo
 * never loads them.
 */
export function BrandsLane() {
  return (
    <section className="lane lane-span-2">
      <header className="lane-head">
        <h3 className="lane-title">Brand marks</h3>
        <span className="lane-subtitle">{ALL.length} sites · drawn in the text's colour · from the address</span>
      </header>
      <div className="lane-body brands-demo">
        <div data-demo="set">
          <h4 className="brands-demo-heading">The set</h4>
          <ul className="brands-demo-grid">
            {ALL.map((brand) => (
              <li key={brand.slug}>
                <span className="brand-icon" data-brand={brand.slug} />
                <span>{brand.title}</span>
              </li>
            ))}
          </ul>
        </div>

        <div data-demo="related">
          <h4 className="brands-demo-heading">Related links, as Orbit will show them</h4>
          <ul className="brands-demo-related">
            {RELATED.map((link) => {
              const brand = brandForUrl(link.url);
              return (
                <li key={link.url}>
                  <a href={link.url} onClick={(e) => e.preventDefault()}>
                    <span className="brands-demo-mark">
                      {brand ? <BrandIcon brand={brand} /> : <span className="brands-demo-disc" aria-hidden="true" />}
                    </span>
                    <span className="brands-demo-name">{link.name}</span>
                    <span className="brands-demo-address">{link.url.replace(/^https?:\/\/(www\.)?/, '')}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>

        <div data-demo="footer">
          <h4 className="brands-demo-heading">Profile links, as a site footer would</h4>
          <ul className="brands-demo-profiles">
            {PROFILES.map((slug) => (
              <li key={slug}>
                <a href={`https://${data[slug].hosts[0]}/starscape`} aria-label={`Starscape on ${data[slug].title}`} onClick={(e) => e.preventDefault()}>
                  <span className="brand-icon" data-brand={slug} />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
