import { useEffect, useState } from 'react';
import { StarChart, StarChartLegend } from '@starlove/ui-react';
import { MAGNITUDES, prepareChartData, type ChartRecords, type Star } from '@starlove/ui/star-chart-data';
// starscape.biz's own public records (src/data/*.yaml), converted to JSON for
// the chart's tests by test/browser/fixtures/star-chart/convert.mjs (its
// SOURCE.md names the commit). The data stays the site's: the package never
// reads it, and this lane only borrows the tests' copy.
import stars from '../../../../test/browser/fixtures/star-chart/projects.json';
import families from '../../../../test/browser/fixtures/star-chart/families.json';
import figures from '../../../../test/browser/fixtures/star-chart/figures.json';
import './star-chart-lane.css';

/** biz's records, checked and ready to draw. `case_study` is a key of biz's own. */
const DATA = prepareChartData({ stars, families, figures } as unknown as ChartRecords, { keys: { star: ['case_study'] } });
const BY_SLUG = new Map<string, Star>([...(DATA.centre ? [DATA.centre] : []), ...DATA.stars].map((s) => [s.slug, s]));
const FIRST = DATA.stars[0]!.slug;
/** The teaser's stars link here, as biz's home links each star to its place on /projects. */
const LINK = '#star-chart-{slug}';
const fromHash = () => {
  const m = /^#star-chart-([a-z0-9-]+)$/.exec(location.hash);
  return m && BY_SLUG.has(m[1]!) ? m[1]! : null;
};

/**
 * The star chart (starscape.biz's, brought home): every Starscape project a
 * star around starscape.app, in its constellation, brighter the further along
 * it is. The teaser names the stars and links each one; here a link opens the
 * full chart at that star, as biz's home opens /projects. The full chart
 * selects in place, and the card beside it is this page's own: the chart only
 * says which star was chosen.
 */
export function StarChartLane() {
  const [mode, setMode] = useState<'teaser' | 'full'>('teaser');
  const [selected, setSelected] = useState<string>(FIRST);

  // A star's link in the teaser: the full chart, at that star.
  useEffect(() => {
    const follow = () => {
      const slug = fromHash();
      if (!slug) return;
      setSelected(slug);
      setMode('full');
    };
    follow();
    addEventListener('hashchange', follow);
    return () => removeEventListener('hashchange', follow);
  }, []);

  const star = BY_SLUG.get(selected);
  const family = DATA.families.find((f) => f.id === star?.family);
  return (
    <section className="lane lane-span-2" aria-labelledby="star-chart-lane-title">
      <header className="lane-head">
        <h3 className="lane-title" id="star-chart-lane-title">Star chart · magnitude legend</h3>
        <span className="lane-subtitle">drawn at build time · arrows walk the stars · works without JavaScript</span>
      </header>
      <div className="lane-body lane-stack">
        <div className="segmented" role="group" aria-label="Chart">
          {(['teaser', 'full'] as const).map((m) => (
            <button key={m} type="button" className="segmented-option" aria-pressed={mode === m} onClick={() => setMode(m)}>
              {m === 'teaser' ? 'Teaser' : 'Full'}
            </button>
          ))}
        </div>
        <div className="star-chart-demo" data-mode={mode}>
          <StarChart
            key={mode}
            data={DATA}
            mode={mode}
            selected={mode === 'full' ? selected : null}
            href={mode === 'teaser' ? LINK : undefined}
            mark={{ src: '/star-mark-88.webp', size: 44 }}
            onSelect={({ slug }) => {
              setSelected(slug);
              history.replaceState(null, '', `#star-chart-${slug}`);
            }}
          />
          {mode === 'full' && star && (
            <article className="star-chart-demo-card" aria-labelledby="star-chart-demo-name">
              <p className="star-chart-demo-meta">
                Mag {star.magnitude} · {MAGNITUDES[star.magnitude]} · {star === DATA.centre ? 'At the centre' : family?.name}
              </p>
              <h4 id="star-chart-demo-name">{star.name}</h4>
              <p>{star.one_liner}</p>
            </article>
          )}
        </div>
        <StarChartLegend />
        <p className="lane-subtitle">
          Tab enters the chart once; the arrow keys, Home and End walk the stars; Enter follows a star in the teaser and selects
          it in the full chart, where the card beside it is this page's own. Esc puts a tooltip away. The records are
          starscape.biz's.
        </p>
      </div>
    </section>
  );
}
