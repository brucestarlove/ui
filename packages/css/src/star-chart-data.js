/**
 * Starscape v3 — the star chart's data contract: the stars, their
 * constellations and the figures that join them, and every rule a site checks
 * at build time. Pure: no DOM, no framework, no file system. It runs in Node
 * at build time, or anywhere else.
 *
 *   import { prepareChartData, walkOrder } from '@starlove/ui/star-chart-data';
 *   const data = prepareChartData({ stars, families, figures });   // throws, listing every problem
 *   renderStarChart(data, { mode: 'full' });                       // @starlove/ui/star-chart-render
 *
 * The records stay in each site (starscape.biz keeps them in YAML); this is
 * what they must look like. A star is one project or product:
 *
 *   slug       its stable id: lowercase words joined by hyphens, a URL fragment too
 *   centre     true for the one star at the pole (each site's other site): no
 *              family and no position, the chart draws it at the pole
 *   family     its constellation, a families id
 *   magnitude  how far along it is, lower is brighter: 1 Shipped · 2 Live, early
 *              · 3 In development · 4 Prototype · 5 Idea (drawn hollow)
 *   position   [x, y] on the 1000 × 640 chart, with the pole at [500, 320]; it
 *              keeps to its constellation's quadrant, clear of the pole and of
 *              the other stars
 *   name, short, one_liner, body    words; short is the chart's label
 *   facts, links, image             optional, for a site's own cards
 *   public     false keeps it off the chart (default true)
 *   confirm    a site's flag for words awaiting confirmation (default false)
 *
 * A family is { id, name, blurb, label: [x, y] }: its name sits at label, which
 * also names the quadrant its stars keep to. A figure is [slug, slug], a line
 * between two stars of one constellation.
 *
 * Ported from starscape.biz's src/lib/projects.ts (2026-10-22): its rules,
 * minus what only a site can check, which comes in as options: files on disk
 * (imageExists), its copy rules (copy), its own page ids (reserved) and keys
 * of its own (keys).
 */

/** Maturity on an astronomer's scale, where lower is brighter. */
export const MAGNITUDES = { 1: 'Shipped', 2: 'Live, early', 3: 'In development', 4: 'Prototype', 5: 'Idea' };

/** The chart's coordinate space, with the centre star at the pole. */
export const CHART = { width: 1000, height: 640, pole: [500, 320] };

/** Stars keep this far inside the chart's edge, */
const MARGIN = 40;
/** this far from the pole and its label, */
const POLE_CLEARANCE = 70;
/** and this far from each other, so every name has room. */
const MIN_GAP = 80;

/** The ids a chart puts on the page, from its id prefix: its glow gradient and its label knockout. */
export const chartIds = (id) => [`${id}-glow`, `${id}-knockout`];
/** A chart's id prefix unless you give one: one per mode, so a teaser and a full chart can share a page. */
export const defaultChartId = (mode) => `star-chart-${mode === 'full' ? 'full' : 'teaser'}`;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Every key a record may have. Anything else is a typo, such as `pubilc: false`, that would otherwise be ignored. */
const KEYS = {
  star: ['slug', 'centre', 'family', 'name', 'short', 'magnitude', 'position', 'one_liner', 'body', 'facts', 'links', 'image', 'public', 'confirm'],
  family: ['id', 'name', 'blurb', 'label'],
  image: ['night', 'day', 'alt', 'alt_day'],
  link: ['label', 'href'],
};
const isRecord = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const unknownKeys = (record, known) => Object.keys(record).filter((k) => !known.includes(k));
const isText = (v) => typeof v === 'string' && v.trim() !== '';
const isPoint = (v) =>
  Array.isArray(v) && v.length === 2 && v.every(Number.isFinite) && v[0] >= 0 && v[0] <= CHART.width && v[1] >= 0 && v[1] <= CHART.height;

/** A full https address with a real host; `https:///x` and `https://x` don't pass. */
function isHttps(href) {
  if (typeof href !== 'string' || !/^https:\/\/[^/\s]+(?:[/?#]\S*)?$/.test(href)) return false;
  try {
    const url = new URL(href);
    return url.protocol === 'https:' && url.hostname.includes('.');
  } catch {
    return false;
  }
}

/**
 * Every rule the records break, in words a person can act on. Empty when all
 * is well. It never throws, whatever it's given.
 *
 * @param {unknown} data { stars, families, figures }, as written (the centre among the stars)
 * @param {import('./star-chart-data').ValidateOptions} [options]
 * @returns {string[]}
 */
export function validateChartData(data, options = {}) {
  const { reserved = [], keys = {}, imageExists, copy } = options;
  if (!isRecord(data)) return ['the chart data must be a record of stars, families and figures'];
  const out = [];
  for (const list of ['stars', 'families', 'figures']) {
    if (!Array.isArray(data[list])) out.push(`${list} must be a list`);
  }
  if (out.length) return out;
  const records = (list, name) => list.filter((r, i) => (isRecord(r) ? true : (out.push(`${name} entry ${i + 1} is not a record`), false)));
  const familyList = records(data.families, 'families');
  const starList = records(data.stars, 'stars');
  const known = {
    star: [...KEYS.star, ...(keys.star ?? [])],
    family: [...KEYS.family, ...(keys.family ?? [])],
  };
  /** A site's copy rules (its `copy` option) over a record's words. */
  const words = (who, texts) => {
    if (typeof copy !== 'function') return;
    for (const problem of copy(texts.filter(isText).join(' ')) ?? []) out.push(`${who}: ${problem}`);
  };

  // Constellations first: the stars are checked against them.
  const families = new Map();
  for (const f of familyList) {
    const who = isText(f.name) ? f.name : `constellation "${f.id}"`;
    for (const key of unknownKeys(f, known.family)) out.push(`${who}: unknown key "${key}"`);
    if (typeof f.id !== 'string' || !SLUG.test(f.id)) out.push(`constellation "${f.id}": id must be lowercase words joined by hyphens`);
    else if (families.has(f.id)) out.push(`constellation "${f.id}" is listed twice`);
    else families.set(f.id, f);
    for (const key of ['name', 'blurb']) if (!isText(f[key])) out.push(`${who}: ${key} is missing`);
    if (!isPoint(f.label)) out.push(`${who}: label must be [x, y] on the chart`);
    words(who, [f.name, f.blurb]);
  }

  // A slug is a URL fragment, and often an id on the page: never one the chart or the site already uses.
  const taken = new Set([...chartIds(defaultChartId('teaser')), ...chartIds(defaultChartId('full')), ...reserved]);
  const stars = new Map();
  const centres = [];
  const [poleX, poleY] = CHART.pole;
  for (const s of starList) {
    const who = s.slug;
    for (const key of unknownKeys(s, known.star)) out.push(`${who}: unknown key "${key}"`);
    if (typeof s.slug !== 'string' || !SLUG.test(s.slug)) out.push(`slug "${s.slug}" must be lowercase words joined by hyphens`);
    else if (taken.has(s.slug)) out.push(`slug "${s.slug}" is already an id on the page`);
    if (stars.has(s.slug)) out.push(`slug "${s.slug}" is used twice`);
    stars.set(s.slug, s);

    if (!Number.isInteger(s.magnitude) || s.magnitude < 1 || s.magnitude > 5) out.push(`${who}: magnitude ${s.magnitude} is not 1 to 5`);
    for (const key of ['name', 'short', 'one_liner', 'body']) {
      if (!isText(s[key])) out.push(`${who}: ${key} is missing`);
    }
    // YAML 1.2 reads `no`, `off` and "false" as strings, which are truthy: only true and false will do.
    for (const flag of ['public', 'confirm', 'centre']) {
      if (s[flag] !== undefined && typeof s[flag] !== 'boolean') out.push(`${who}: ${flag} must be true or false`);
    }

    if (s.centre === true) {
      // The centre is the star at the pole: the chart draws it there, in no constellation.
      centres.push(s.slug);
      if (s.family !== undefined) out.push(`${who}: the centre joins no constellation, so it takes no family`);
      if (s.position !== undefined) out.push(`${who}: the centre sits at the pole, so it takes no position`);
    } else {
      const family = families.get(s.family);
      if (!family) out.push(`${who}: no constellation "${s.family}"`);
      const position = Array.isArray(s.position) && s.position.length === 2 && s.position.every(Number.isFinite) ? s.position : null;
      const [x, y] = position ?? [NaN, NaN];
      const onChart = position !== null && x >= MARGIN && x <= CHART.width - MARGIN && y >= MARGIN && y <= CHART.height - MARGIN;
      if (!onChart) out.push(`${who}: position ${position ? `${x},${y}` : JSON.stringify(s.position ?? null)} is off the chart`);
      else {
        if (family && isPoint(family.label) && ((x < poleX) !== (family.label[0] < poleX) || (y < poleY) !== (family.label[1] < poleY))) {
          out.push(`${who}: sits outside the ${family.name} quadrant`);
        }
        if (Math.hypot(x - poleX, y - poleY) < POLE_CLEARANCE) out.push(`${who}: too close to the pole`);
      }
    }

    const facts = s.facts === undefined ? [] : s.facts;
    if (!Array.isArray(facts) || !facts.every(isText)) out.push(`${who}: facts must be a list of sentences`);
    const links = s.links === undefined ? [] : s.links;
    if (!Array.isArray(links)) out.push(`${who}: links must be a list`);
    const linkList = Array.isArray(links) ? links.filter((l) => (isRecord(l) ? true : (out.push(`${who}: a link is not a record`), false))) : [];
    for (const link of linkList) {
      for (const key of unknownKeys(link, KEYS.link)) out.push(`${who}: unknown link key "${key}"`);
      if (!isText(link.label)) out.push(`${who}: link "${link.label ?? ''}" needs a label`);
      if (!isHttps(link.href)) out.push(`${who}: link ${link.href} must be a full https address`);
    }
    if (s.image !== undefined) {
      if (!isRecord(s.image)) out.push(`${who}: image must have a night file and alt text`);
      else {
        for (const key of unknownKeys(s.image, KEYS.image)) out.push(`${who}: unknown image key "${key}"`);
        if (!isText(s.image.night)) out.push(`${who}: image needs a night file`);
        for (const key of ['day', 'alt_day']) if (s.image[key] !== undefined && !isText(s.image[key])) out.push(`${who}: image ${key} must be text`);
        for (const file of [s.image.night, s.image.day]) {
          if (isText(file) && typeof imageExists === 'function' && !imageExists(file)) out.push(`${who}: image ${file} is missing`);
        }
        if (!isText(s.image.alt)) out.push(`${who}: image needs alt text`);
      }
    }

    const image = isRecord(s.image) ? s.image : undefined;
    words(who, [s.name, s.short, s.one_liner, s.body, ...(Array.isArray(facts) ? facts : []), ...linkList.map((l) => l.label), image?.alt, image?.alt_day]);
  }

  if (centres.length > 1) out.push(`only one star can be the centre: ${centres.join(' and ')}`);

  const placed = starList.filter((s) => s.centre !== true && Array.isArray(s.position) && s.position.every(Number.isFinite));
  for (let i = 0; i < placed.length; i++) {
    for (let j = i + 1; j < placed.length; j++) {
      const [a, b] = [placed[i], placed[j]];
      if (Math.hypot(a.position[0] - b.position[0], a.position[1] - b.position[1]) < MIN_GAP) out.push(`${a.slug} and ${b.slug} are too close`);
    }
  }

  for (const f of families.values()) {
    if (!starList.some((s) => s.family === f.id)) out.push(`constellation "${f.id}" has no stars`);
  }

  const drawn = new Set();
  for (const line of data.figures) {
    if (!Array.isArray(line) || line.length !== 2 || !line.every((s) => typeof s === 'string')) {
      out.push(`line ${JSON.stringify(line)} must name two stars`);
      continue;
    }
    const [a, b] = line;
    const ends = [stars.get(a), stars.get(b)];
    [a, b].forEach((slug, i) => {
      if (!ends[i]) out.push(`line ${a} to ${b}: no star "${slug}"`);
    });
    if (a === b) out.push(`line ${a} to ${b} joins a star to itself`);
    else if (ends.some((e) => e?.centre === true)) out.push(`line ${a} to ${b}: the centre joins no constellation`);
    else if (ends[0] && ends[1] && ends[0].family !== ends[1].family) out.push(`line ${a} to ${b} crosses constellations`);
    const key = [a, b].sort().join(' ');
    if (drawn.has(key)) out.push(`line ${a} to ${b} is drawn twice`);
    drawn.add(key);
  }
  return out;
}

/**
 * Constellation by constellation, in the families' order, brightest first;
 * equal magnitudes keep their order in the list.
 */
export function catalogueOrder(stars, families) {
  const rank = new Map(families.map((f, i) => [f.id, i]));
  return stars
    .map((s, i) => ({ s, i }))
    .sort((a, b) => (rank.get(a.s.family) ?? 0) - (rank.get(b.s.family) ?? 0) || a.s.magnitude - b.s.magnitude || a.i - b.i)
    .map(({ s }) => s);
}

/**
 * The records ready to draw: the public stars in catalogue order, the
 * constellations that have stars, the lines between public stars, and the
 * centre star at the pole. Throws, listing every problem, when a record breaks
 * a rule. Defaults filled: public, not awaiting confirmation, no facts or links.
 *
 * @param {import('./star-chart-data').ChartRecords} data
 * @param {import('./star-chart-data').ValidateOptions} [options]
 */
export function prepareChartData(data, options = {}) {
  const problems = validateChartData(data, options);
  if (problems.length) {
    throw new Error(`${problems.length} problem${problems.length === 1 ? '' : 's'} in the star chart's data:\n  ${problems.join('\n  ')}`);
  }
  const shown = data.stars
    .map((s) => ({ ...s, facts: s.facts ?? [], links: s.links ?? [], public: s.public ?? true, confirm: s.confirm ?? false }))
    .filter((s) => s.public);
  const hub = shown.find((s) => s.centre === true);
  const stars = catalogueOrder(
    shown.filter((s) => s !== hub),
    data.families,
  );
  const slugs = new Set(stars.map((s) => s.slug));
  return {
    stars,
    families: data.families.filter((f) => stars.some((s) => s.family === f.id)),
    figures: data.figures.filter(([a, b]) => slugs.has(a) && slugs.has(b)),
    ...(hub ? { centre: { ...hub, position: [...CHART.pole] } } : {}),
  };
}

/** The order the arrow keys and a site's cards follow: the centre, then each constellation's stars. */
export function walkOrder({ stars, centre }) {
  return centre ? [centre, ...stars] : [...stars];
}
