// The star chart's weight and its place in a site's browser bundle (README,
// "Star chart"). starscape.biz loads its text first, even on 3G, with the
// teaser on a home page that caps its JavaScript at 25 KB gzipped in total, so:
//   - the browser script (initStarCharts with its helpers) and the stylesheet
//     each have a budget, gzipped after esbuild's minify, set just above what
//     they weigh today;
//   - the renderer stays out of the browser bundle: star-chart.js never
//     imports it, nor the data contract;
//   - importing the browser script does nothing: no listener, observer or
//     timer until initStarCharts runs (a bundle of the bare import is empty,
//     and a fresh import in Node with every browser global trapped touches none).
// Measured on 2026-10-22: star-chart.js 2812 B gzipped with prefs.js
// (starscape.biz's chart.ts + tip-place.ts with the prefs.ts it imports,
// bundled and minified the same way: 2103 B; the difference is the teardown,
// the registry, the header lookup and setCurrent), and components/star-chart.css
// 2080 B (biz's chart.css: 1562 B, without the kit's fallbacks or a token
// layer). The renderer, which stays in the build: 2879 B.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import { build, transform } from "esbuild";

const src = (file) => fileURLToPath(new URL(`../src/${file}`, import.meta.url));
const SCRIPT_BUDGET = 2900;
const STYLE_BUDGET = 2150;

/** star-chart.js as an app's bundler ships it: bundled, minified, an ES module. */
const bundle = (entryPoints) => build({ entryPoints, bundle: true, minify: true, format: "esm", write: false, logLevel: "silent", metafile: true });

describe("star chart weight", () => {
  it(`ships its browser script in at most ${SCRIPT_BUDGET} bytes gzipped`, async (t) => {
    const out = await bundle([src("star-chart.js")]);
    const size = gzipSync(out.outputFiles[0].contents).length;
    t.diagnostic(`star-chart.js: ${size} bytes gzipped`);
    assert.ok(size <= SCRIPT_BUDGET, `${size} bytes`);
  });

  it(`ships its stylesheet in at most ${STYLE_BUDGET} bytes gzipped`, async (t) => {
    // It has no @import, so there is nothing to bundle.
    const { code } = await transform(readFileSync(src("components/star-chart.css"), "utf8"), { loader: "css", minify: true, logLevel: "silent" });
    const size = gzipSync(code).length;
    t.diagnostic(`components/star-chart.css: ${size} bytes gzipped`);
    assert.ok(size <= STYLE_BUDGET, `${size} bytes`);
  });

  it("keeps the renderer and the data contract out of the browser bundle", async () => {
    const out = await bundle([src("star-chart.js")]);
    assert.deepEqual(Object.keys(out.metafile.inputs).map((f) => f.replace(/^(.*\/)?src\//, "")).sort(), ["prefs.js", "star-chart.js"]);
    const js = out.outputFiles[0].text;
    // What only the renderer and the contract say: their markup and their words.
    for (const word of ["radialGradient", "star-chart-ko", "Live, early", "must be lowercase", "renderStarChart"]) assert.ok(!js.includes(word), word);
  });

  it("does nothing at import: a bundle of the bare import is empty", async () => {
    const out = await build({ stdin: { contents: "import './star-chart.js';", resolveDir: src(".") }, bundle: true, minify: true, format: "esm", write: false, logLevel: "silent" });
    assert.equal(out.outputFiles[0].text.trim(), "");
  });

  it("does nothing at import: a fresh import touches no browser global", () => {
    // In a process of its own, so star-chart.js and prefs.js are evaluated here for the first time.
    const probe = `
      const touched = [];
      const trap = (name) => new Proxy(function () {}, {
        get: (_, key) => (touched.push(name + "." + String(key)), trap(name + "." + String(key))),
        apply: () => (touched.push(name + "()"), undefined),
        construct: () => (touched.push("new " + name), {}),
      });
      for (const g of ["document", "window", "addEventListener", "removeEventListener", "IntersectionObserver", "MutationObserver", "ResizeObserver", "matchMedia", "setTimeout", "setInterval", "requestAnimationFrame", "localStorage", "location", "history", "navigator", "innerHeight"]) {
        Object.defineProperty(globalThis, g, { value: trap(g), configurable: true, writable: true });
      }
      const mod = await import(${JSON.stringify(pathToFileURL(src("star-chart.js")).href)});
      console.log(JSON.stringify({ touched, exports: Object.keys(mod).sort() }));
    `;
    const { touched, exports } = JSON.parse(execFileSync(process.execPath, ["--input-type=module", "-e", probe], { encoding: "utf8" }));
    assert.deepEqual(touched, []);
    assert.deepEqual(exports, ["HEADER_SELECTOR", "SELECT_EVENT", "initStarCharts", "modified", "placeTip", "setCurrent"]);
  });

  it("keeps its kit layer free of the package: only its own properties, each with a fallback", () => {
    const css = readFileSync(src("components/star-chart.css"), "utf8");
    const at = css.indexOf(" * Starscape layer\n");
    assert.ok(at > 0, "the Starscape layer's banner");
    const kit = css.slice(0, at).replace(/\/\*[\s\S]*?\*\//g, "");
    const vars = [...kit.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]);
    assert.ok(vars.length > 30, "the kit reads its properties");
    assert.deepEqual(vars.filter((v) => !/^--star-chart-/.test(v)), []);
    assert.deepEqual([...kit.matchAll(/var\((--star-chart-[\w-]+)\)/g)].map((m) => m[1]), []);
  });

  it("imports nothing from outside the package, and the browser script nothing but prefs", () => {
    const from = (file) => [...readFileSync(src(file), "utf8").matchAll(/^\s*import\s[^'"]*['"]([^'"]+)['"]/gm)].map((m) => m[1]);
    assert.deepEqual(from("star-chart.js"), ["./prefs.js"]);
    assert.deepEqual(from("star-chart-render.js"), ["./star-chart-data.js", "./url.js"]);
    assert.deepEqual(from("star-chart-data.js"), []);
  });

  it("writes no style attribute, no markup string and no code string in the browser", () => {
    const js = readFileSync(src("star-chart.js"), "utf8");
    assert.doesNotMatch(js, /setAttribute\(['"]style|innerHTML|outerHTML|insertAdjacentHTML|eval\(|new Function/);
  });
});
