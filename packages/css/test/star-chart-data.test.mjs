// The star chart's data contract (src/star-chart-data.js), ported from
// starscape.biz's tests/unit/projects.test.ts against biz's own records
// (test/browser/fixtures/star-chart/, converted once from its YAML; SOURCE.md
// names the commit). These tests keep the data honest before anything draws it.
//
// What a site checks for itself comes in as options, and these tests pass biz's:
// its own `case_study` key, its page ids, its image files and a stand-in for its
// copy guard (src/lib/guards.ts). Changed or left behind, and why:
//   - Messages name the contract's lists ("stars", not "projects.yaml"), and the
//     pole is "the pole" rather than "the Starscape star": each site has its own.
//   - "public: no" is a string in YAML 1.2: the yaml package's half of that test
//     stays in biz; here the string is written directly.
//   - "takes no case study yet" and "refuses a constellation with the centre's id"
//     are biz's own rules, about its case studies and its catalogue's heading ids;
//     the keys test below covers what the contract does with a site's own key.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  CHART,
  MAGNITUDES,
  catalogueOrder,
  chartIds,
  defaultChartId,
  prepareChartData,
  validateChartData,
  walkOrder,
} from "../src/star-chart-data.js";

const fixtures = new URL("../../../test/browser/fixtures/star-chart/", import.meta.url);
const read = (name) => JSON.parse(readFileSync(new URL(`${name}.json`, fixtures), "utf8"));
/** biz's records as written: its projects are the contract's stars. */
const real = () => ({ stars: read("projects"), families: read("families"), figures: read("figures") });
/** A deep copy of the real data to break one rule at a time. */
const copy = () => structuredClone(real());
/** One record in a copy, by slug: the centre comes first in the file, so indexes would mislead. */
const rec = (d, slug) => d.stars.find((s) => s.slug === slug);

/** What biz checks for itself, as options: its own key, its page ids and catalogue headings, its images, its copy rules. */
const BIZ_IDS = ["main", "menu", "contact", "contact-title", "sitemap", "footer-studio", "projects-title", "catalogue-title", "cases-title", "case-title", "fam-centre", "fam-suite", "fam-studios", "fam-social", "fam-structure"];
const IMAGES = new Set(["orbit-dark.webp", "orbit-light.webp", "ui-studio.webp"]);
const MOOD = /\b(journeys?|elevat(?:e|es|ed|ing)|unlock(?:s|ed|ing)?|seamless(?:ly)?|leverag(?:e|es|ed|ing)|cutting[- ]edge)\b/gi;
/** A stand-in for biz's copyViolations: no em or en dashes, no mood words. */
const copyRules = (text) => [
  ...(text.includes("—") ? ["em dash"] : []),
  ...(text.includes("–") ? ["en dash"] : []),
  ...[...text.matchAll(MOOD)].map((m) => `mood word "${m[0]}"`),
];
const BIZ = { keys: { star: ["case_study"] }, reserved: BIZ_IDS, imageExists: (f) => IMAGES.has(f), copy: copyRules };
const problems = (data) => validateChartData(data, BIZ);
const load = (data = real()) => prepareChartData(data, BIZ);

describe("the real data", () => {
  it("passes every rule", () => {
    assert.deepEqual(problems(real()), []);
  });

  it("has 13 projects in four constellations with 11 lines, around starscape.app at the centre (round 9)", () => {
    const { stars, families, figures, centre } = load();
    assert.equal(stars.length, 13);
    // Suite, Studios, Social, Structure (round 9).
    assert.deepEqual(families.map((f) => f.name), ["Suite", "Studios", "Social", "Structure"]);
    assert.equal(figures.length, 11);
    assert.equal(centre?.slug, "starscape-app");
    assert.equal(centre?.name, "starscape.app");
  });

  it("lists projects constellation by constellation, brightest first", () => {
    assert.deepEqual(load().stars.map((s) => s.slug), [
      "orbit", "nebula", "sync", "starlog",
      "studio", "ui-studio",
      "virtual-villages", "pulse", "connect",
      "ui", "themes", "identity", "docs",
    ]);
  });

  it("walks the centre first, then the constellations: the order of the arrow keys, the detail card and the catalogue", () => {
    assert.deepEqual(walkOrder(load()).map((s) => s.slug), [
      "starscape-app",
      "orbit", "nebula", "sync", "starlog",
      "studio", "ui-studio",
      "virtual-villages", "pulse", "connect",
      "ui", "themes", "identity", "docs",
    ]);
  });

  it("keeps the statuses Bruce confirmed", () => {
    const mag = Object.fromEntries(walkOrder(load()).map((s) => [s.slug, s.magnitude]));
    const confirmed = { orbit: 1, nebula: 1, ui: 1, themes: 2, starlog: 3, studio: 3, "virtual-villages": 3, "ui-studio": 4, pulse: 3, sync: 3 };
    for (const [slug, m] of Object.entries(confirmed)) assert.equal(mag[slug], m, slug);
  });

  it("renames and regroups the stars as Bruce asked in round 9", () => {
    const { stars, families, centre } = load();
    const by = Object.fromEntries(stars.map((s) => [s.slug, s]));
    const family = Object.fromEntries(families.map((f) => [f.id, f.name]));
    assert.deepEqual([by.studio.short, by.studio.name], ["Video Studio", "Starscape Video Studio"]);
    assert.equal(by["virtual-villages"].short, "Virtual Villages");
    assert.deepEqual([by.connect.short, by.connect.name], ["Starscape Connect", "Starscape Connect"]);
    assert.equal(family[by.pulse.family], "Social");
    assert.equal(family[by.identity.family], "Structure");
    assert.equal(family[by.orbit.family], "Suite");
    // The star at the pole is starscape.app, the home of every product.
    assert.deepEqual([centre.slug, centre.short, centre.position], ["starscape-app", "starscape.app", [...CHART.pole]]);
    assert.match(centre.one_liner, /every Starscape product/);
  });

  it("describes Pulse as encrypted chat on Matrix, and the home for your agents as part of Sync (round 5)", () => {
    const by = Object.fromEntries(load().stars.map((s) => [s.slug, s]));
    assert.match(`${by.pulse.one_liner} ${by.pulse.body}`, /end-to-end encrypted/i);
    assert.match(by.pulse.body, /Matrix/);
    assert.doesNotMatch(`${by.pulse.one_liner} ${by.pulse.body}`, /Hermes/);
    assert.match(by.sync.body, /Discord-style home for you and your Hermes agents/);
  });

  it("names the magnitudes on an astronomer's scale, lower is brighter", () => {
    assert.deepEqual(MAGNITUDES, { 1: "Shipped", 2: "Live, early", 3: "In development", 4: "Prototype", 5: "Idea" });
  });

  it("describes UI Studio's screenshot in full", () => {
    const ui = load().stars.find((s) => s.slug === "ui-studio");
    assert.equal(ui?.image?.alt, "Starscape UI Studio with its pipeline and tools panel open beside a board of generated Earth Village interface screens.");
  });
});

describe("validateChartData", () => {
  it("rejects a repeated slug", () => {
    const d = copy();
    rec(d, "nebula").slug = "orbit";
    assert.match(problems(d).join("\n"), /slug "orbit" is used twice/);
  });

  it("rejects a slug that is not a plain URL fragment, or one the page already uses as an id", () => {
    const d = copy();
    rec(d, "orbit").slug = "Orbit Suite";
    rec(d, "nebula").slug = "contact";
    const out = problems(d).join("\n");
    assert.match(out, /slug "Orbit Suite" must be lowercase words joined by hyphens/);
    assert.match(out, /slug "contact" is already an id on the page/);
  });

  it("rejects an unknown constellation, and a constellation with no stars", () => {
    const d = copy();
    for (const s of d.stars) if (s.family === "studios") s.family = "worlds";
    const out = problems(d).join("\n");
    assert.match(out, /studio: no constellation "worlds"/);
    assert.match(out, /constellation "studios" has no stars/);
  });

  it("rejects a magnitude outside 1 to 5", () => {
    const d = copy();
    rec(d, "orbit").magnitude = 6;
    assert.match(problems(d).join("\n"), /orbit: magnitude 6 is not 1 to 5/);
  });

  it("keeps every star on the chart, in its constellation's quadrant, clear of the pole and of other stars", () => {
    const d = copy();
    rec(d, "orbit").position = [1020, 196];
    rec(d, "studio").position = [300, 150];
    rec(d, "docs").position = [CHART.pole[0] - 30, CHART.pole[1] + 30];
    rec(d, "nebula").position = [rec(d, "starlog").position[0] - 20, 226];
    const out = problems(d).join("\n");
    assert.match(out, /orbit: position 1020,196 is off the chart/);
    assert.match(out, /studio: sits outside the Studios quadrant/);
    assert.match(out, /docs: too close to the pole/);
    assert.match(out, /nebula and starlog are too close/);
  });

  it("only draws lines between two stars of the same constellation, once each", () => {
    const d = copy();
    d.figures.push(["orbit", "studio"], ["orbit", "nowhere"], ["nebula", "orbit"]);
    const out = problems(d).join("\n");
    assert.match(out, /line orbit to studio crosses constellations/);
    assert.match(out, /line orbit to nowhere: no star "nowhere"/);
    assert.match(out, /line nebula to orbit is drawn twice/);
  });

  it("needs https links with labels, and images that exist with alt text", () => {
    const d = copy();
    const orbit = rec(d, "orbit");
    orbit.links.push({ label: "", href: "http://example.com" });
    orbit.image = { night: "missing.webp", alt: "" };
    const out = problems(d).join("\n");
    assert.match(out, /orbit: link "" needs a label/);
    assert.match(out, /orbit: link http:\/\/example.com must be a full https address/);
    assert.match(out, /orbit: image missing.webp is missing/);
    assert.match(out, /orbit: image needs alt text/);
  });

  it("holds a site's copy rules: no em or en dashes and no mood words (biz's PLAN.md §6)", () => {
    const d = copy();
    rec(d, "orbit").one_liner = "A seamless board — for agents.";
    d.families[0].blurb = "Tools that unlock teams";
    const out = problems(d).join("\n");
    assert.match(out, /orbit: em dash/);
    assert.match(out, /orbit: mood word "seamless"/);
    assert.match(out, /Suite: mood word "unlock"/);
    // Without the option, the words are the site's business.
    assert.deepEqual(validateChartData(d, { ...BIZ, copy: undefined }), []);
  });

  it('rejects a public or confirm flag that is not true or false, the way YAML 1.2 reads "no"', () => {
    const d = copy();
    rec(d, "pulse").public = "no";
    rec(d, "orbit").confirm = "false";
    const out = problems(d).join("\n");
    assert.match(out, /pulse: public must be true or false/);
    assert.match(out, /orbit: confirm must be true or false/);
    assert.throws(() => load(d), /pulse: public must be true or false/);
  });

  it("rejects keys outside the schema, so a misspelt flag fails the build instead of being ignored", () => {
    const d = copy();
    const orbit = rec(d, "orbit");
    rec(d, "pulse").pubilc = false;
    orbit.image.Alt = "A board";
    orbit.links[0].url = "https://orbit.starscape.app";
    d.families[0].colour = "blue";
    const out = problems(d).join("\n");
    assert.match(out, /pulse: unknown key "pubilc"/);
    assert.match(out, /orbit: unknown image key "Alt"/);
    assert.match(out, /orbit: unknown link key "url"/);
    assert.match(out, /Suite: unknown key "colour"/);
  });

  it("takes a site's own keys only when the site declares them", () => {
    // biz's records carry case_study, its own key.
    assert.match(validateChartData(real()).join("\n"), /orbit: unknown key "case_study"/);
    assert.deepEqual(validateChartData(real(), { keys: { star: ["case_study"] } }), []);
    const d = copy();
    d.families[0].colour = "blue";
    assert.deepEqual(validateChartData(d, { keys: { star: ["case_study"], family: ["colour"] } }), []);
  });

  it("rejects a slug the page already builds as an id: a site's own, or a chart's gradient or knockout", () => {
    const d = copy();
    rec(d, "docs").slug = "fam-structure";
    rec(d, "themes").slug = "star-chart-full-glow";
    rec(d, "ui").slug = "fam-centre";
    rec(d, "identity").slug = "star-chart-teaser-knockout";
    const out = problems(d).join("\n");
    assert.match(out, /slug "fam-structure" is already an id on the page/);
    assert.match(out, /slug "fam-centre" is already an id on the page/);
    assert.match(out, /slug "star-chart-full-glow" is already an id on the page/);
    assert.match(out, /slug "star-chart-teaser-knockout" is already an id on the page/);
    // The chart's own ids are reserved even when a site gives none of its own.
    assert.match(validateChartData(d, { keys: BIZ.keys }).join("\n"), /slug "star-chart-full-glow" is already an id on the page/);
  });

  it("reports malformed records instead of crashing the build", () => {
    const d = copy();
    const orbit = rec(d, "orbit");
    const nebula = rec(d, "nebula");
    orbit.image = { alt: "A board" };
    nebula.facts = "Open source";
    nebula.links = [{ label: "x", href: "https:///nowhere" }];
    d.families.push({ ...d.families[0] });
    d.families[1].label = undefined;
    let out = [];
    assert.doesNotThrow(() => (out = problems(d)));
    const text = out.join("\n");
    assert.match(text, /orbit: image needs a night file/);
    assert.match(text, /nebula: facts must be a list of sentences/);
    assert.match(text, /nebula: link https:\/\/\/nowhere must be a full https address/);
    assert.match(text, /constellation "suite" is listed twice/);
    assert.match(text, /Studios: label must be \[x, y\] on the chart/);
  });

  it("never throws, whatever it's given", () => {
    for (const bad of [undefined, null, 7, "stars", [], { stars: {} }, { stars: [null, 3, "x"], families: [null], figures: [7, ["a"]] }]) {
      assert.doesNotThrow(() => validateChartData(bad), JSON.stringify(bad));
      assert.ok(validateChartData(bad).length > 0, JSON.stringify(bad));
    }
    const out = validateChartData({ stars: [null], families: [], figures: [] }).join("\n");
    assert.match(out, /stars entry 1 is not a record/);
  });
});

describe("prepareChartData", () => {
  it("fails the build with every problem listed", () => {
    const d = copy();
    rec(d, "orbit").magnitude = 0;
    d.figures.push(["orbit", "ghost"]);
    assert.throws(() => load(d), /2 problems in the star chart's data[\s\S]*magnitude 0[\s\S]*no star "ghost"/);
  });

  it("keeps a project marked public: false off the site, with its lines", () => {
    const d = copy();
    rec(d, "pulse").public = false;
    const { stars, figures } = load(d);
    assert.ok(!stars.map((s) => s.slug).includes("pulse"));
    assert.ok(!figures.flat().includes("pulse"));
    // Pulse joins two lines: to Virtual Villages and to Starscape Connect.
    assert.equal(figures.length, 9);
  });

  it("fills the defaults: public, not awaiting confirmation, no facts or links", () => {
    const d = copy();
    const connect = rec(d, "connect");
    delete connect.facts;
    delete connect.links;
    const s = load(d).stars.find((x) => x.slug === "connect");
    assert.deepEqual([s.public, s.confirm, s.facts, s.links], [true, false, [], []]);
  });
});

describe("the centre (round 9)", () => {
  const hubOf = (d) => d.stars.find((s) => s.centre === true);

  it("draws the centre star at the pole, apart from the constellations", () => {
    const { stars, centre } = load();
    assert.deepEqual(centre?.position, [...CHART.pole]);
    assert.ok(!stars.map((s) => s.slug).includes(centre?.slug));
  });

  it("gives the centre no constellation and no position of its own: it sits at the pole", () => {
    const d = copy();
    Object.assign(hubOf(d), { family: "suite", position: [520, 300] });
    const out = problems(d).join("\n");
    assert.match(out, /starscape-app: the centre joins no constellation, so it takes no family/);
    assert.match(out, /starscape-app: the centre sits at the pole, so it takes no position/);
  });

  it("has one centre at most, and draws no line to it", () => {
    const d = copy();
    d.stars.push({ ...structuredClone(hubOf(d)), slug: "second-hub" });
    d.figures.push(["starscape-app", "orbit"]);
    const out = problems(d).join("\n");
    assert.match(out, /only one star can be the centre: starscape-app and second-hub/);
    assert.match(out, /line starscape-app to orbit: the centre joins no constellation/);
  });

  it("takes centre: true or nothing, as the other flags do", () => {
    const d = copy();
    rec(d, "orbit").centre = "yes";
    assert.match(problems(d).join("\n"), /orbit: centre must be true or false/);
  });

  it("still needs every other star in a constellation, on the chart", () => {
    const d = copy();
    const orbit = rec(d, "orbit");
    delete orbit.family;
    delete orbit.position;
    const out = problems(d).join("\n");
    assert.match(out, /orbit: no constellation "undefined"/);
    assert.match(out, /orbit: position null is off the chart/);
  });

  it("builds without a centre too, as the chart did before round 9", () => {
    const d = copy();
    d.stars = d.stars.filter((s) => s.centre !== true);
    const data = load(d);
    assert.equal(data.centre, undefined);
    assert.equal(walkOrder(data).map((s) => s.slug)[0], "orbit");
  });

  it("keeps the centre off the site with public: false", () => {
    const d = copy();
    hubOf(d).public = false;
    assert.equal(load(d).centre, undefined);
  });
});

describe("catalogueOrder", () => {
  it("orders by constellation, then brightness, keeping file order for equal magnitudes", () => {
    const fam = [{ id: "b", name: "B", blurb: "", label: [0, 0] }, { id: "a", name: "A", blurb: "", label: [0, 0] }];
    const p = (slug, family, magnitude) => ({ slug, family, magnitude });
    const order = catalogueOrder([p("a3", "a", 3), p("b2", "b", 2), p("a1", "a", 1), p("b2x", "b", 2), p("b1", "b", 1)], fam);
    assert.deepEqual(order.map((x) => x.slug), ["b1", "b2", "b2x", "a1", "a3"]);
  });
});

describe("chart ids", () => {
  it("names a chart's gradient and knockout from its prefix, one prefix per mode by default", () => {
    assert.deepEqual(chartIds("star-chart-full"), ["star-chart-full-glow", "star-chart-full-knockout"]);
    assert.equal(defaultChartId("full"), "star-chart-full");
    assert.equal(defaultChartId("teaser"), "star-chart-teaser");
    assert.equal(defaultChartId(), "star-chart-teaser");
  });
});
