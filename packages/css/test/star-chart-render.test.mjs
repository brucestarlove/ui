// The star chart's markup (src/star-chart-render.js): drawn in Node, as a
// site's build draws it. Every count and name below is starscape.biz's chart
// (StarChart.astro) with biz's records; the browser specs check the same
// markup again once it's in a page (test/browser/star-chart.spec.ts).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { WORDS, isSafeUrl, renderMagnitudeLegend, renderStarChart } from "../src/star-chart-render.js";
import { prepareChartData } from "../src/star-chart-data.js";
import { MARK, data as bizData, pages } from "../../../test/browser/fixtures/star-chart/build.mjs";

const fixtures = new URL("../../../test/browser/fixtures/", import.meta.url);

/**
 * Every tag in a string of HTML, read strictly: each "<" must open a tag whose
 * attribute values are double-quoted, and nothing else. Text that broke out of
 * an escape would show up as a tag or attribute that isn't the chart's.
 */
function tags(html) {
  const out = [];
  const tag = /^<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:\s+[a-zA-Z_:][-a-zA-Z0-9_:.]*(?:="[^"<>]*")?)*)\s*>/;
  for (let i = html.indexOf("<"); i !== -1; i = html.indexOf("<", i + 1)) {
    const m = tag.exec(html.slice(i));
    assert.ok(m, `a stray "<" at ${i}: ${html.slice(i, i + 60)}`);
    const attrs = [...m[3].matchAll(/([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:="([^"]*)")?/g)].map(([, name, value]) => ({ name, value: value ?? "" }));
    out.push({ close: m[1] === "/", name: m[2], attrs });
  }
  return out;
}
const TAGS = new Set(["div", "svg", "defs", "radialGradient", "stop", "mask", "rect", "g", "text", "tspan", "circle", "line", "path", "image", "a", "p", "span"]);
const ATTRS = /^(class|role|tabindex|href|id|viewBox|x|y|x1|y1|x2|y2|cx|cy|r|d|dy|width|height|mask|fill|offset|stop-color|stop-opacity|maskUnits|text-anchor|pathLength|aria-(label|hidden|current)|data-[a-z-]+)$/;
const attr = (t, name) => t.attrs.find((a) => a.name === name)?.value;
const opening = (html, cls) => tags(html).filter((t) => !t.close && (attr(t, "class") ?? "").split(" ").includes(cls));
const unescape = (s) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, e) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[e]);

const ORDER = ["starscape-app", "orbit", "nebula", "sync", "starlog", "studio", "ui-studio", "virtual-villages", "pulse", "connect", "ui", "themes", "identity", "docs"];

describe("renderStarChart with starscape.biz's records", () => {
  const d = bizData();
  const teaser = renderStarChart(d, { mode: "teaser", href: "/projects/#{slug}", mark: MARK });
  const full = renderStarChart(d, { mode: "full", selected: "orbit", href: "/projects/#{slug}", mark: MARK });

  it("draws every project as a link to its place, the centre first, in the walk's order", () => {
    for (const html of [teaser, full]) {
      const stars = opening(html, "star-chart-star");
      assert.deepEqual(stars.map((a) => attr(a, "data-slug")), ORDER);
      assert.deepEqual(stars.map((a) => attr(a, "href")), ORDER.map((s) => `/projects/#${s}`));
      // Every star is in the Tab order until a script roves it.
      assert.deepEqual(new Set(stars.map((a) => attr(a, "tabindex"))), new Set(["0"]));
      assert.equal(opening(html, "star-chart-figure").length, 11);
      assert.equal(opening(html, "star-chart-family").length, 4);
      assert.equal(opening(html, "star-chart-pole").length, 0);
    }
  });

  it("names each star as biz does: its stage on the teaser, its magnitude line on the full chart (WCAG 2.5.3)", () => {
    const label = (html, slug) => unescape(attr(opening(html, "star-chart-star").find((a) => attr(a, "data-slug") === slug), "aria-label"));
    assert.equal(label(full, "orbit"), "Starscape Orbit. Mag 1 · Shipped. A local-first kanban board for people and their AI agents.");
    assert.equal(label(teaser, "orbit"), "Starscape Orbit. Shipped. A local-first kanban board for people and their AI agents.");
    // The centre says its stage alone, on both.
    assert.match(label(full, "starscape-app"), /^starscape\.app\. In development\. The home of every Starscape product/);
    assert.equal(opening(teaser, "star-chart-mag").length, 0);
    assert.equal(opening(teaser, "star-chart-blurb").length, 0);
    assert.equal(opening(full, "star-chart-mag").length, 13);
    assert.equal(opening(full, "star-chart-blurb").length, 8, "a blurb under each family label, and under each copy in the knockout");
    assert.match(full, /<text class="star-chart-mag" x="804" y="554" text-anchor="start">Mag 3 · In development<\/text>/);
  });

  it("draws ideas hollow, spikes on the shipped and live stars, and glows by magnitude", () => {
    const star = (slug) => {
      const at = full.indexOf(`data-slug="${slug}"`);
      return full.slice(at, full.indexOf("</a>", at));
    };
    assert.equal((star("orbit").match(/star-chart-spike/g) ?? []).length, 2);
    assert.equal((star("themes").match(/star-chart-spike/g) ?? []).length, 2);
    assert.equal((star("docs").match(/star-chart-spike/g) ?? []).length, 0);
    assert.match(star("orbit"), /class="star-chart-glow" cx="214" cy="196" r="22" fill="url\(#star-chart-full-glow\)"/);
    assert.match(star("ui-studio"), /class="star-chart-core" cx="850" cy="232" r="2.1"/);
  });

  it("draws the centre as the site's mark at the pole, with its name under it", () => {
    const centre = full.slice(full.indexOf('data-centre=""'), full.indexOf("</a>", full.indexOf('data-centre=""')));
    assert.match(centre, /<image class="star-chart-mark" href="\/apps\/web-demo\/public\/star-mark-88\.webp" x="478" y="298" width="44" height="44">/);
    assert.match(centre, /<text class="star-chart-centre-label" x="500" y="360" text-anchor="middle">starscape\.app<\/text>/);
    assert.match(centre, /<circle class="star-chart-hit" cx="500" cy="320" r="30">/);
  });

  it("marks the selected star in the markup, and nothing on a chart with none", () => {
    assert.deepEqual(tags(full).filter((t) => attr(t, "aria-current")).map((t) => [attr(t, "data-slug"), attr(t, "aria-current")]), [["orbit", "true"]]);
    assert.equal(tags(teaser).filter((t) => attr(t, "aria-current") !== undefined).length, 0);
  });

  it("copies every label into the knockout mask, once, at the same place", () => {
    for (const html of [teaser, full]) {
      const shown = tags(html).filter((t) => !t.close && /^star-chart-(name|mag|family|centre-label)$/.test(attr(t, "class") ?? ""));
      const copies = tags(html).filter((t) => !t.close && /^star-chart-ko-/.test(attr(t, "class") ?? ""));
      const place = (t) => `${attr(t, "x")},${attr(t, "y")},${attr(t, "text-anchor")}`;
      assert.deepEqual(copies.map(place).sort(), shown.map(place).sort());
      assert.match(html, /<g class="star-chart-grid" aria-hidden="true" mask="url\(#star-chart-(teaser|full)-knockout\)">/);
      assert.match(html, /<g class="star-chart-figures" aria-hidden="true" mask="url\(#star-chart-(teaser|full)-knockout\)">/);
    }
  });

  it("writes only the chart's own tags and attributes: no script, no style", () => {
    for (const html of [teaser, full, renderMagnitudeLegend()]) {
      for (const t of tags(html)) {
        assert.ok(TAGS.has(t.name), `tag ${t.name}`);
        for (const a of t.attrs) assert.match(a.name, ATTRS, `${t.name} ${a.name}`);
      }
      assert.doesNotMatch(html, /<style|style=|<script/i);
    }
  });

  it("is pure: the same string from the same records, which it leaves as they were", () => {
    const records = bizData();
    const before = JSON.stringify(records);
    assert.equal(renderStarChart(records, { mode: "full", selected: "orbit", href: "/projects/#{slug}", mark: MARK }), full);
    assert.equal(JSON.stringify(records), before);
  });

  it("gives each mode its own ids by default, and any chart the prefix it's given", () => {
    const ids = (html) => tags(html).map((t) => attr(t, "id")).filter(Boolean);
    assert.deepEqual(ids(teaser), ["star-chart-teaser-glow", "star-chart-teaser-knockout"]);
    assert.deepEqual(ids(full), ["star-chart-full-glow", "star-chart-full-knockout"]);
    const a = renderStarChart(d, { id: "hero" });
    assert.deepEqual(ids(a), ["hero-glow", "hero-knockout"]);
    assert.match(a, /mask="url\(#hero-knockout\)"/);
    assert.match(a, /fill="url\(#hero-glow\)"/);
    assert.doesNotMatch(a, /star-chart-teaser-/);
    // Only what an id may hold, so a reference can't break.
    assert.deepEqual(ids(renderStarChart(d, { id: 'a b")<x>' })), ["a-b-x-glow", "a-b-x-knockout"]);
    assert.deepEqual(ids(renderStarChart(d, { id: "  " })), ["star-chart-teaser-glow", "star-chart-teaser-knockout"]);
  });

  it("puts the chart in its frame, or with frame: false leaves the frame to you", () => {
    assert.match(teaser, /^<div class="star-chart" data-star-chart="teaser"><svg class="star-chart-svg" viewBox="0 0 1000 640" role="group" aria-label="Starscape projects drawn as a star chart\. Brighter stars are further along\.">/);
    assert.match(full, /^<div class="star-chart" data-star-chart="full">/);
    const inner = renderStarChart(d, { mode: "full", selected: "orbit", href: "/projects/#{slug}", mark: MARK, frame: false });
    assert.equal(`<div class="star-chart" data-star-chart="full">${inner}</div>`, full);
    assert.match(inner, /<div class="star-chart-tip" aria-hidden="true"><p class="star-chart-tip-stage"><\/p><p class="star-chart-tip-name"><\/p><p class="star-chart-tip-one"><\/p><\/div>$/);
    assert.match(renderStarChart(d, { className: 'observatory-chart "x"' }), /^<div class="star-chart observatory-chart &quot;x&quot;" data-star-chart="teaser">/);
  });

  it("takes each star's link from a function or a {slug} pattern, else its fragment", () => {
    const hrefs = (html) => opening(html, "star-chart-star").map((a) => attr(a, "href"));
    assert.deepEqual(hrefs(renderStarChart(d)), ORDER.map((s) => `#${s}`));
    assert.deepEqual(
      hrefs(renderStarChart(d, { href: (s) => (s.centre ? "https://starscape.biz/" : `/${s.slug}/`) })),
      ORDER.map((s) => (s === "starscape-app" ? "https://starscape.biz/" : `/${s}/`)),
    );
  });

  it("draws the pole without a centre star: the mark and the studio's name, linking nowhere", () => {
    const none = structuredClone(d);
    delete none.centre;
    const html = renderStarChart(none, { mark: MARK });
    assert.equal(opening(html, "star-chart-star").length, 13);
    assert.match(html, /<g class="star-chart-pole" aria-hidden="true"><image class="star-chart-mark" [^>]*><\/image><text class="star-chart-centre-label" x="500" y="360" text-anchor="middle">Starscape<\/text><\/g>/);
    assert.match(html, /<text class="star-chart-ko-centre" x="500" y="360" text-anchor="middle">Starscape<\/text>/);
    // Without an image, a four-pointed star of the chart's own; a site's name for the pole.
    const plain = renderStarChart(none, { words: { pole: "Starscape the studio" } });
    assert.match(plain, /<path class="star-chart-mark" d="M500 298L504\.4 315\.6L522 320/);
    assert.match(plain, />Starscape the studio<\/text><\/g>/);
  });

  it("draws the mark at the size it's given", () => {
    const html = renderStarChart(d, { mark: { src: "/mark.png", size: 60 } });
    assert.match(html, /<image class="star-chart-mark" href="\/mark\.png" x="470" y="290" width="60" height="60">/);
    assert.match(html, /<circle class="star-chart-hit" cx="500" cy="320" r="38">/);
    assert.match(html, /<text class="star-chart-centre-label" x="500" y="368"/);
  });

  it("says its words in the site's language when given them", () => {
    const html = renderStarChart(d, { mode: "full", words: { label: "Nos projets", stages: { 1: "Publié" }, magnitude: (m, s) => `Mag. ${m} : ${s}` } });
    assert.match(html, /aria-label="Nos projets"/);
    assert.match(html, /aria-label="Starscape Orbit\. Mag\. 1 : Publié\./);
    assert.match(html, /data-stage="Publié"/);
    assert.match(html, /data-stage="In development"/);
    assert.equal(WORDS.stages[1], "Shipped");
  });
});

describe("renderStarChart with hostile records", () => {
  /** Names and links written to break out: markup, quotes, scripts, and javascript: in every disguise. */
  const EVIL = '"><script>alert(1)</script><img src=x onerror=alert(2)>';
  const LINKS = ["javascript:alert(1)", "JaVaScRiPt:alert(1)", " javascript:alert(1)", "java\tscript:alert(1)", "java\nscript:alert(1)", "\u0001javascript:alert(1)", "vbscript:msgbox(1)", "data:text/html,<script>alert(1)</script>", "javascript&colon;alert(1)"];
  const hostile = () => {
    const d = bizData();
    for (const s of [...d.stars, d.centre]) Object.assign(s, { name: `${s.name}${EVIL}`, short: `${s.short}</text>${EVIL}`, one_liner: `'${EVIL}'` });
    d.stars[0].slug = 'orbit" onfocus="alert(3)';
    d.families[0].name = `</tspan></text>${EVIL}`;
    d.families[0].blurb = `]]><![CDATA[${EVIL}`;
    return d;
  };

  it("escapes every name, line and slug: nothing breaks out of its text or attribute", () => {
    for (const mode of ["teaser", "full"]) {
      const html = renderStarChart(hostile(), { mode, selected: 'orbit" onfocus="alert(3)', href: "/p/#{slug}" });
      for (const t of tags(html)) {
        assert.ok(TAGS.has(t.name), `tag ${t.name}`);
        for (const a of t.attrs) assert.match(a.name, ATTRS, `${t.name} ${a.name}`);
      }
      // No tag but the chart's (above), so "onerror=" and "onfocus=" are only ever words inside a value.
      assert.ok(!/<script|<img|<!\[CDATA\[/i.test(html), "a tag broke out");
      // The words arrive whole, as text.
      const orbit = opening(html, "star-chart-star").find((a) => unescape(attr(a, "data-slug")) === 'orbit" onfocus="alert(3)');
      assert.equal(unescape(attr(orbit, "data-name")), `Starscape Orbit${EVIL}`);
      assert.equal(attr(orbit, "aria-current"), "true");
      assert.match(html, /&lt;\/text&gt;&quot;&gt;&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
    }
  });

  it("never renders a link with a script's scheme: the star falls back to its own fragment", () => {
    const d = bizData();
    for (const href of LINKS) {
      const html = renderStarChart(d, { href: () => href });
      const hrefs = opening(html, "star-chart-star").map((a) => unescape(attr(a, "href")));
      assert.deepEqual(hrefs, ORDER.map((s) => (href === "javascript&colon;alert(1)" ? href : `#${s}`)), JSON.stringify(href));
      assert.doesNotMatch(html, /href="[^"]*script:/i);
    }
    // A pattern can't smuggle one in either.
    const html = renderStarChart(d, { href: "javascript:go('{slug}')" });
    assert.deepEqual(opening(html, "star-chart-star").map((a) => attr(a, "href")), ORDER.map((s) => `#${s}`));
  });

  it("never draws a mark from a script's URL, and draws its own star instead", () => {
    for (const src of [...LINKS.slice(0, 8), "data:image/svg+xml,<svg onload=alert(1)>"]) {
      const html = renderStarChart(bizData(), { mark: { src } });
      const image = opening(html, "star-chart-mark").find((t) => t.name === "image");
      if (src.startsWith("data:image/")) assert.equal(unescape(attr(image, "href")), src, "an image's data: URL may draw (an <image> runs no script)");
      else {
        assert.equal(image, undefined, JSON.stringify(src));
        assert.equal(opening(html, "star-chart-mark")[0].name, "path");
      }
    }
  });

  it("survives records that aren't what it expects", () => {
    for (const bad of [undefined, null, {}, { stars: "x" }, { stars: [null, { slug: "a" }, { slug: "b", position: ["1", 2] }], families: [null, { name: "F" }], figures: [null, ["a"], 7], centre: 5 }]) {
      const html = renderStarChart(bad);
      assert.equal(opening(html, "star-chart-star").length, 0, JSON.stringify(bad));
      tags(html);
    }
  });
});

describe("isSafeUrl", () => {
  it("lets through relative links and http, https and mailto, and data:image only for images", () => {
    for (const ok of ["#orbit", "/projects/#orbit", "orbit/", "?a=1", "//cdn.example.com/x.png", "https://starscape.biz/", "HTTP://x.y", "mailto:team@starscape.app", "", "   /x  "]) assert.equal(isSafeUrl(ok), true, ok);
    for (const no of ["javascript:alert(1)", "JAVASCRIPT:x", " javascript:x", "java\tscript:x", "java\r\nscript:x", "\u0000javascript:x", "vbscript:x", "data:text/html,x", "data:image/png;base64,x", "file:///etc/passwd", null, 7]) assert.equal(isSafeUrl(no), false, JSON.stringify(no));
    assert.equal(isSafeUrl("data:image/png;base64,x", { image: true }), true);
    assert.equal(isSafeUrl("data:text/html,x", { image: true }), false);
    assert.equal(isSafeUrl("mailto:x@y.z", { image: true }), false);
  });
});

describe("renderMagnitudeLegend", () => {
  it("lists the five magnitudes, brightest first, as biz's legend does", () => {
    const html = renderMagnitudeLegend();
    assert.match(html, /^<div class="star-chart-legend" role="group" aria-label="Magnitude scale"><span>Magnitude<\/span>/);
    assert.deepEqual(opening(html, "star-chart-legend-dot").map((t) => attr(t, "data-magnitude")), ["1", "2", "3", "4", "5"]);
    assert.deepEqual([...html.matchAll(/<\/span>(\d [^<]+)<\/span>/g)].map((m) => m[1]), ["1 Shipped", "2 Live, early", "3 In development", "4 Prototype", "5 Idea"]);
    assert.match(renderMagnitudeLegend({ words: { legend: "Échelle", legendTitle: "Magnitude", stages: { 5: "<Idée>" } } }), /aria-label="Échelle"[\s\S]*5 &lt;Idée&gt;/);
  });
});

describe("the build-time fixture pages", () => {
  it("are what the renderer draws now (node test/browser/fixtures/star-chart/build.mjs)", () => {
    for (const [name, html] of Object.entries(pages())) {
      assert.equal(readFileSync(new URL(name, fixtures), "utf8"), html, `${name} is stale: run node test/browser/fixtures/star-chart/build.mjs`);
    }
  });

  it("hold starscape.biz's records: every star on each chart", () => {
    const count = (html) => (html.match(/<a class="star-chart-star"/g) ?? []).length;
    const p = pages();
    assert.deepEqual([count(p["star-chart-home.html"]), count(p["star-chart-projects.html"]), count(p["star-chart-alone.html"])], [14, 14, 28]);
  });
});

describe("records that skipped validation", () => {
  it("can't put anything but a number in a radius, whatever the magnitude says", () => {
    // Secu's review of 3.4.0: CORE[m] looked up the prototype chain, so a
    // magnitude of "constructor" drew r="function Object() { [native code] }".
    const read = (name) => JSON.parse(readFileSync(new URL(`star-chart/${name}.json`, fixtures), "utf8"));
    const clean = prepareChartData({ stars: read("projects"), families: read("families"), figures: read("figures") }, { keys: { star: ["case_study"] } });
    // Validated, then changed: what a renderer sees from a site that skipped the checks.
    const odd = ["constructor", "__proto__", "toString"];
    let n = 0;
    const stars = clean.stars.map((s) => (!s.centre && n < odd.length ? { ...s, magnitude: odd[n++] } : s));
    assert.equal(n, odd.length);
    const html = renderStarChart({ ...clean, stars }, { mode: "full" });
    const radii = [...html.matchAll(/\sr="([^"]*)"/g)].map((m) => m[1]);
    assert.ok(radii.length > 20);
    for (const r of radii) assert.match(r, /^\d+(\.\d+)?$/, `r="${r}"`);
  });
});
