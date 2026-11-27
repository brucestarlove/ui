/**
 * Starscape v3 — the star chart's markup, drawn at build time.
 *
 *   import { prepareChartData } from '@starlove/ui/star-chart-data';
 *   import { renderStarChart, renderMagnitudeLegend } from '@starlove/ui/star-chart-render';
 *   const data = prepareChartData(records);
 *   const html = renderStarChart(data, { mode: 'full', selected: 'orbit', href: '/projects/#{slug}' });
 *
 * Pure: data in, a string of HTML out, the same in Node at build time and in
 * the browser. The chart it draws is complete without JavaScript: every star
 * is a link, the constellation figures are drawn, the selected star is marked
 * (aria-current), and every star is in the Tab order. @starlove/ui/star-chart
 * enhances it in the browser; components/star-chart styles it. This module is
 * for the build (or a framework's render): keep it out of the browser bundle.
 *
 * Every text and attribute value is escaped, and a link or image whose URL has
 * a scheme other than http, https or mailto (data:image for the mark) never
 * renders: a star falls back to its own fragment, #slug. It writes no style
 * attribute or <style>, so a CSP of style-src 'self' holds; the SVG's
 * presentation attributes are its only inline styling.
 *
 * Ported from starscape.biz's src/components/StarChart.astro and
 * MagnitudeLegend.astro (2026-10-22). The modes:
 *   teaser   star names only; every star follows its link
 *   full     magnitude lines and constellation blurbs; in the browser a star
 *            selects its project in place (star-chart.js)
 * Every label knocks the rings, spokes and figures out beneath it, as a
 * printed star chart does: a mask over the grid and the figures holds a copy
 * of each label (star-chart-ko-*), drawn thick in black.
 */
import { CHART, MAGNITUDES, chartIds, defaultChartId } from './star-chart-data.js';
import { isSafeUrl } from './url.js';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Text or an attribute value, escaped for HTML (and the SVG inside it). */
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
const round = (n) => Math.round(n * 10) / 10;
/** A coordinate for an attribute: rounded to a tenth, 0 when it isn't a number. */
const num = (n) => (Number.isFinite(n) ? String(round(n) + 0) : '0');
const isPoint = (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);

// isSafeUrl moved to url.js (the 3.4.0 security review) so the gallery and
// ui-react ask the same question; it stays exported here, as before.
export { isSafeUrl };

/** Core radius and glow radius by magnitude: brighter stars are bigger. Ideas are hollow. */
const CORE = { 1: 4.4, 2: 3.6, 3: 2.8, 4: 2.1, 5: 2.4 };
const GLOW = { 1: 22, 2: 16, 3: 11, 4: 7, 5: 0 };
const RINGS = [70, 150, 230, 310, 390];
const SPOKES = Array.from({ length: 12 }, (_, k) => (k / 12) * Math.PI * 2);
/** A circle as a path, so pathLength can space the focus ring's dashes evenly at any size. */
const ring = (x, y, r) => `M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 0 ${num(2 * r)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-2 * r)} 0`;
/** Where a star's name and magnitude line sit: stars near the right edge put them on their left. */
const labelAt = (x) => (x > 820 ? { tx: x - 14, anchor: 'end' } : { tx: x + 14, anchor: 'start' });
/** A four-pointed star, the pole's mark when the site gives no image: r across, with a waist of r / 5. */
const glyph = (x, y, r) => {
  const w = r / 5;
  return `M${num(x)} ${num(y - r)}L${num(x + w)} ${num(y - w)}L${num(x + r)} ${num(y)}L${num(x + w)} ${num(y + w)}L${num(x)} ${num(y + r)}L${num(x - w)} ${num(y + w)}L${num(x - r)} ${num(y)}L${num(x - w)} ${num(y - w)}Z`;
};

/** The words the chart says. Pass your own to translate them. */
export const WORDS = {
  /** The chart's accessible name. */
  label: 'Starscape projects drawn as a star chart. Brighter stars are further along.',
  /** The pole's name when no centre star stands there. */
  pole: 'Starscape',
  /** The stages, by magnitude (MAGNITUDES). */
  stages: MAGNITUDES,
  /** The line under a star's name on the full chart: "Mag 3 · In development". */
  magnitude: (m, stage) => `Mag ${m} · ${stage}`,
  /** The legend's name, and the word that heads it. */
  legend: 'Magnitude scale',
  legendTitle: 'Magnitude',
};

/** An id prefix the page can use: letters, digits, hyphens and underscores. */
const cleanId = (id, mode) => {
  const clean = String(id ?? '').replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
  return clean || defaultChartId(mode);
};

/**
 * The star chart as a string of HTML: the frame (`<div class="star-chart"
 * data-star-chart="teaser|full">`) holding the SVG and the tooltip, or with
 * `frame: false` only what goes inside it, for a frame of your own (React's).
 *
 * @param {import('./star-chart-data').ChartData} data prepareChartData's result
 * @param {import('./star-chart-render').StarChartOptions} [options]
 * @returns {string}
 */
export function renderStarChart(data, options = {}) {
  const mode = options.mode === 'full' ? 'full' : 'teaser';
  const full = mode === 'full';
  const words = { ...WORDS, ...options.words, stages: { ...MAGNITUDES, ...options.words?.stages } };
  const stageOf = (m) => words.stages[m] ?? '';
  const magLine = (m) => words.magnitude(m, stageOf(m));
  const id = cleanId(options.id, mode);
  const [glowId, knockoutId] = chartIds(id);
  const [cx, cy] = CHART.pole;
  const selected = options.selected ?? null;

  const stars = (Array.isArray(data?.stars) ? data.stars : []).filter((s) => s && s.centre !== true && isPoint(s.position));
  const families = (Array.isArray(data?.families) ? data.families : []).filter((f) => f && isPoint(f.label));
  const centre = data?.centre && typeof data.centre === 'object' ? data.centre : null;
  const bySlug = new Map(stars.map((s) => [s.slug, s]));
  const figures = (Array.isArray(data?.figures) ? data.figures : [])
    .map((line) => (Array.isArray(line) ? [bySlug.get(line[0]), bySlug.get(line[1])] : []))
    .filter(([a, b]) => a && b && a !== b);

  /** A star's link: the href option (a function, or a string with {slug}), else its fragment. Never a script. */
  const hrefOf = (star) => {
    const fallback = `#${star.slug ?? ''}`;
    const given = typeof options.href === 'function' ? options.href(star) : typeof options.href === 'string' ? options.href.replaceAll('{slug}', String(star.slug ?? '')) : fallback;
    return isSafeUrl(given) ? given : fallback;
  };

  // The centre's mark: the site's image, drawn `size` units across, or a four-pointed star.
  const size = Number.isFinite(options.mark?.size) && options.mark.size > 0 ? options.mark.size : 44;
  const MARK = size / 2;
  const src = isSafeUrl(options.mark?.src, { image: true }) && String(options.mark.src).trim() ? options.mark.src : null;
  const mark = (cls) =>
    src
      ? `<image class="${cls}" href="${esc(src)}" x="${num(cx - MARK)}" y="${num(cy - MARK)}" width="${num(2 * MARK)}" height="${num(2 * MARK)}"></image>`
      : `<path class="${cls}" d="${glyph(cx, cy, MARK)}"></path>`;
  const poleLabel = centre ? centre.short : words.pole;
  const poleY = cy + MARK + 18;

  const out = [];
  out.push(`<svg class="star-chart-svg" viewBox="0 0 ${CHART.width} ${CHART.height}" role="group" aria-label="${esc(words.label)}">`);

  // The glow every bright star wears, and the knockout: white, with each label's copy in black.
  out.push(
    `<defs><radialGradient id="${glowId}">`,
    '<stop class="star-chart-glow-core" offset="0" stop-color="#ffffff" stop-opacity="0.85"></stop>',
    '<stop class="star-chart-glow-halo" offset="0.25" stop-color="#a8c0ff" stop-opacity="0.35"></stop>',
    '<stop class="star-chart-glow-halo" offset="1" stop-color="#a8c0ff" stop-opacity="0"></stop>',
    '</radialGradient>',
    `<mask id="${knockoutId}" maskUnits="userSpaceOnUse" x="0" y="0" width="${CHART.width}" height="${CHART.height}">`,
    `<rect width="${CHART.width}" height="${CHART.height}" fill="#fff"></rect><g class="star-chart-ko">`,
    `<text class="star-chart-ko-centre" x="${num(cx)}" y="${num(poleY)}" text-anchor="middle">${esc(poleLabel)}</text>`,
  );
  for (const f of families) {
    const blurb = full ? `<tspan class="star-chart-blurb" x="${num(f.label[0])}" dy="15">${esc(f.blurb)}</tspan>` : '';
    out.push(`<text class="star-chart-ko-family" x="${num(f.label[0])}" y="${num(f.label[1])}" text-anchor="middle">${esc(f.name)}${blurb}</text>`);
  }
  for (const s of stars) {
    const [x, y] = s.position;
    const { tx, anchor } = labelAt(x);
    out.push(`<text class="star-chart-ko-name" data-magnitude="${esc(s.magnitude)}" x="${num(tx)}" y="${num(y + 4)}" text-anchor="${anchor}">${esc(s.short)}</text>`);
    if (full) out.push(`<text class="star-chart-ko-mag" x="${num(tx)}" y="${num(y + 18)}" text-anchor="${anchor}">${esc(magLine(s.magnitude))}</text>`);
  }
  out.push('</g></mask></defs>');

  // The grid: rings and spokes around the pole, knocked out under the labels.
  out.push(`<g class="star-chart-grid" aria-hidden="true" mask="url(#${knockoutId})">`);
  RINGS.forEach((r, i) => out.push(`<circle class="star-chart-ring"${i % 2 === 1 ? ' data-major=""' : ''} cx="${num(cx)}" cy="${num(cy)}" r="${r}"></circle>`));
  for (const a of SPOKES) {
    out.push(`<line class="star-chart-spoke" x1="${num(cx + Math.cos(a) * 46)}" y1="${num(cy + Math.sin(a) * 46)}" x2="${num(cx + Math.cos(a) * 420)}" y2="${num(cy + Math.sin(a) * 420)}"></line>`);
  }
  out.push('</g>');

  // With no centre star, the pole is the mark and its name, and links nowhere.
  if (!centre) out.push(`<g class="star-chart-pole" aria-hidden="true">${mark('star-chart-mark')}<text class="star-chart-centre-label" x="${num(cx)}" y="${num(poleY)}" text-anchor="middle">${esc(poleLabel)}</text></g>`);

  // The figures. pathLength 1 lets CSS draw any line in with the same dash values,
  // because the CSP allows no per-line style attribute.
  out.push(`<g class="star-chart-figures" aria-hidden="true" mask="url(#${knockoutId})">`);
  for (const [a, b] of figures) {
    out.push(`<path class="star-chart-figure" d="M${num(a.position[0])} ${num(a.position[1])}L${num(b.position[0])} ${num(b.position[1])}" pathLength="1"></path>`);
  }
  out.push('</g>');

  out.push('<g class="star-chart-families" aria-hidden="true">');
  for (const f of families) {
    const blurb = full ? `<tspan class="star-chart-blurb" x="${num(f.label[0])}" dy="15">${esc(f.blurb)}</tspan>` : '';
    out.push(`<text class="star-chart-family" x="${num(f.label[0])}" y="${num(f.label[1])}" text-anchor="middle">${esc(f.name)}${blurb}</text>`);
  }
  out.push('</g>');

  // The stars, in the order the arrow keys walk them: the centre, then the rest as given.
  out.push('<g class="star-chart-stars">');
  /** What every star's link carries: its place, its words for the tooltip, and its name. */
  const linkOf = (s, name, extra = '') =>
    `<a class="star-chart-star"${extra} href="${esc(hrefOf(s))}" tabindex="0" data-slug="${esc(s.slug)}" data-magnitude="${esc(s.magnitude)}" data-name="${esc(s.name)}" data-stage="${esc(stageOf(s.magnitude))}" data-one="${esc(s.one_liner)}" aria-label="${esc(name)}"${selected !== null && s.slug === selected ? ' aria-current="true"' : ''}>`;
  if (centre) {
    // Its name says what its tooltip says: the stage alone, as on the teaser.
    out.push(
      linkOf(centre, `${centre.name}. ${stageOf(centre.magnitude)}. ${centre.one_liner}`, ' data-centre=""'),
      `<circle class="star-chart-hit" cx="${num(cx)}" cy="${num(cy)}" r="${num(MARK + 8)}"></circle>`,
      mark('star-chart-mark'),
      `<circle class="star-chart-sel" cx="${num(cx)}" cy="${num(cy)}" r="${num(MARK + 8)}"></circle>`,
      `<path class="star-chart-focus" d="${ring(cx, cy, MARK + 8)}" pathLength="12"></path>`,
      `<text class="star-chart-centre-label" x="${num(cx)}" y="${num(poleY)}" text-anchor="middle">${esc(centre.short)}</text>`,
      '</a>',
    );
  }
  for (const s of stars) {
    const [x, y] = s.position;
    const m = s.magnitude;
    const { tx, anchor } = labelAt(x);
    // Own keys only: records that skipped validation can't reach the prototype
    // (a magnitude of "constructor" drew a function's source as a radius).
    const core = Object.hasOwn(CORE, m) ? CORE[m] : CORE[3];
    const glow = Object.hasOwn(GLOW, m) ? GLOW[m] : 0;
    // Its name holds every label it shows (WCAG 2.5.3): on the full chart its
    // magnitude line, elsewhere the stage its tooltip says.
    const said = full ? magLine(m) : stageOf(m);
    const spike = m === 1 ? 16 : 11;
    out.push(linkOf(s, `${s.name}. ${said}. ${s.one_liner}`), `<circle class="star-chart-hit" cx="${num(x)}" cy="${num(y)}" r="24"></circle>`);
    if (glow > 0) out.push(`<circle class="star-chart-glow" cx="${num(x)}" cy="${num(y)}" r="${num(glow)}" fill="url(#${glowId})"></circle>`);
    if (m <= 2) {
      out.push(
        `<line class="star-chart-spike" x1="${num(x - spike)}" y1="${num(y)}" x2="${num(x + spike)}" y2="${num(y)}"></line>`,
        `<line class="star-chart-spike" x1="${num(x)}" y1="${num(y - spike)}" x2="${num(x)}" y2="${num(y + spike)}"></line>`,
      );
    }
    out.push(
      `<circle class="star-chart-core" cx="${num(x)}" cy="${num(y)}" r="${num(core)}"></circle>`,
      `<circle class="star-chart-sel" cx="${num(x)}" cy="${num(y)}" r="${num(core + 8)}"></circle>`,
      `<path class="star-chart-focus" d="${ring(x, y, round(core + 8))}" pathLength="12"></path>`,
      `<text class="star-chart-name" x="${num(tx)}" y="${num(y + 4)}" text-anchor="${anchor}">${esc(s.short)}</text>`,
    );
    // The space keeps "Orbit" and "Mag 1" two words for assistive tech; SVG doesn't draw it.
    if (full) out.push(` <text class="star-chart-mag" x="${num(tx)}" y="${num(y + 18)}" text-anchor="${anchor}">${esc(magLine(m))}</text>`);
    out.push('</a>');
  }
  out.push('</g></svg>');

  // The tooltip: empty and hidden until star-chart.js fills it.
  out.push('<div class="star-chart-tip" aria-hidden="true"><p class="star-chart-tip-stage"></p><p class="star-chart-tip-name"></p><p class="star-chart-tip-one"></p></div>');

  const inner = out.join('');
  if (options.frame === false) return inner;
  const cls = ['star-chart', ...String(options.className ?? '').split(/\s+/).filter(Boolean)].join(' ');
  return `<div class="${esc(cls)}" data-star-chart="${mode}">${inner}</div>`;
}

/**
 * The magnitude scale to set beside a chart: how far along each star is.
 *
 * @param {import('./star-chart-render').LegendOptions} [options]
 * @returns {string}
 */
export function renderMagnitudeLegend(options = {}) {
  const words = { ...WORDS, ...options.words, stages: { ...MAGNITUDES, ...options.words?.stages } };
  const items = Object.keys(MAGNITUDES).map(
    (m) => `<span class="star-chart-legend-item"><span class="star-chart-legend-dot" data-magnitude="${m}"></span>${m} ${esc(words.stages[m])}</span>`,
  );
  const cls = ['star-chart-legend', ...String(options.className ?? '').split(/\s+/).filter(Boolean)].join(' ');
  return `<div class="${esc(cls)}" role="group" aria-label="${esc(words.legend)}"><span>${esc(words.legendTitle)}</span>${items.join('')}</div>`;
}
