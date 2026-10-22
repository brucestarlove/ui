// star-chart-client.html: renderStarChart in the browser, as a client-side
// framework calls it. The same records and options as the build-time pages
// give the same strings (window.__html.full and .teaser, which the spec finds
// in those pages' source); two teasers share the page with their own ids; and
// a chart of hostile records shows nothing in them runs or breaks out.
import { prepareChartData } from '/packages/css/src/star-chart-data.js';
import { renderStarChart } from '/packages/css/src/star-chart-render.js';
import { initStarCharts } from '/packages/css/src/star-chart.js';

const get = (name) => fetch(`star-chart/${name}.json`).then((r) => r.json());
const [stars, families, figures] = await Promise.all(['projects', 'families', 'figures'].map(get));
const records = () => structuredClone({ stars, families, figures });
const data = prepareChartData(records(), { keys: { star: ['case_study'] } });
const MARK = { src: '/apps/web-demo/public/star-mark-88.webp', size: 44 };

/** Names and links written to break out: markup, quotes, an inline handler, and a script's URL. */
export const EVIL = '"><img src=x onerror=alert(1)><script>alert(2)</script>';
const hostile = structuredClone(data);
for (const s of [...hostile.stars, hostile.centre]) Object.assign(s, { name: `${s.name}${EVIL}`, short: `${s.short}</text>${EVIL}`, one_liner: `'${EVIL}'` });
hostile.families[0].name = `</tspan></text>${EVIL}`;
// biz's records hold no idea (magnitude 5), so this copy makes one: an idea is drawn hollow.
hostile.stars.find((s) => s.slug === 'docs').magnitude = 5;

const html = {
  // As star-chart-projects.html and star-chart-home.html draw them at build time.
  full: renderStarChart(data, { mode: 'full', selected: data.stars[0].slug, mark: MARK }),
  teaser: renderStarChart(data, { mode: 'teaser', href: 'star-chart-projects.html#{slug}', mark: MARK }),
  first: renderStarChart(data, { mode: 'teaser', id: 'first-chart', mark: MARK }),
  second: renderStarChart(data, { mode: 'full', id: 'second-chart', selected: 'nebula' }),
  hostile: renderStarChart(hostile, { mode: 'full', id: 'hostile-chart', href: () => 'javascript:alert(3)', mark: { src: 'javascript:alert(4)' } }),
};
for (const id of ['first', 'second', 'hostile']) document.getElementById(id).innerHTML = html[id];

window.__html = html;
window.__evil = EVIL;
window.__chart = { undo: new URLSearchParams(location.search).get('init') === '0' ? null : initStarCharts() };
document.documentElement.setAttribute('data-ready', '');
