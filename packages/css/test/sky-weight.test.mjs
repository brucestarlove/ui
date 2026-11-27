// The sky's weight budget and its loading contract (README, "Sky"). Bruce,
// 2026-10-22: starscape.biz loads its text first, even on 3G, and the heavy
// sky after; its home page caps its JavaScript at 25 KB gzipped in all, and
// the sky must fit inside that. So: the browser script bundled with
// everything it imports (sky-math, sky-speed and the parts of prefs it uses),
// minified with the workspace's esbuild and gzipped, and the stylesheet
// minified and gzipped, each held just above what they weigh today; and
// importing the module must do nothing. Modelled on gallery-weight.test.mjs.
//
// For scale: biz's own sky (sky.ts, sky-math, sky-speed, hero, footer-sky and
// its prefs), bundled the same way at 28c1cbe, is 4,814 bytes gzipped, and
// 5,622 with its Slant round's ink fit, reviewed (slant-wordmark, d561a50).
//
// The script's budget was 7 KB (6,878 bytes at c0f7e54). The ink fit
// (fitInk and inkEdges, for the Slant wordmark, 2026-10-25) adds 465 bytes:
// text metrics alone left Slant's letters 3 to 6px off centre in WebKit, and
// sky.spec.ts's "the letters fill the wordmark slot" fails there without it.
// So 7.25 KB, just above the 7,343 it weighed with it. Then biz's Secu review
// of that fit (S1, S2, T1): it ran on every frame of the scrim's fade-in, read
// the whole scratch canvas, and trusted any pixels it read. Fitting once per
// layout, from four thin strips, refusing reads it can't trust (fingerprinting
// noise, a throw), adds 354 bytes: 7,697. So 7.75 KB.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build, transform } from "esbuild";

const src = (file) => fileURLToPath(new URL(`../src/${file}`, import.meta.url));
const SCRIPT_BUDGET = 7936; // 7.75 KB (7 KB until the ink fit, 7.25 KB until its review, above)
const STYLE_BUDGET = 2560; // 2.5 KB
const AUTH_STYLE_BUDGET = 1280; // 1.25 KB

describe("sky weight", () => {
  it("ships its script, recipes and helpers in at most 7.75 KB gzipped", async (t) => {
    // As an app's bundler ships it: bundled, minified, an ES module.
    const out = await build({ entryPoints: [src("sky.js")], bundle: true, minify: true, format: "esm", write: false, logLevel: "silent" });
    const size = gzipSync(out.outputFiles[0].contents).length;
    t.diagnostic(`sky.js with sky-math, sky-speed and prefs: ${size} bytes gzipped`);
    assert.ok(size <= SCRIPT_BUDGET, `${size} bytes`);
  });

  it("ships its stylesheet in at most 2.5 KB gzipped", async (t) => {
    // It has no @import, so there is nothing to bundle.
    const { code } = await transform(readFileSync(src("components/sky.css"), "utf8"), { loader: "css", minify: true, logLevel: "silent" });
    const size = gzipSync(code).length;
    t.diagnostic(`components/sky.css: ${size} bytes gzipped`);
    assert.ok(size <= STYLE_BUDGET, `${size} bytes`);
  });

  it("ships the sign-in page's stylesheet in at most 1.25 KB gzipped", async (t) => {
    // Every Starscape sign-in loads it beside components/sky; a sign-in is the
    // first page many people see, on whatever connection they have.
    const { code } = await transform(readFileSync(src("templates/auth.css"), "utf8"), { loader: "css", minify: true, logLevel: "silent" });
    const size = gzipSync(code).length;
    t.diagnostic(`templates/auth.css: ${size} bytes gzipped`);
    assert.ok(size <= AUTH_STYLE_BUDGET, `${size} bytes`);
  });

  it("keeps its kit layer free of the package: only its own properties, each with a fallback", () => {
    const css = readFileSync(src("components/sky.css"), "utf8");
    // The kit is everything above the Starscape layer, which maps it onto the tokens.
    const at = css.indexOf(" * Starscape layer\n");
    assert.ok(at > 0, "the Starscape layer's banner");
    const kit = css.slice(0, at).replace(/\/\*[\s\S]*?\*\//g, "");
    const vars = [...kit.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]);
    assert.ok(vars.length > 20, "the kit reads its properties");
    assert.deepEqual(vars.filter((v) => !/^--sky-|^--_/.test(v)), []);
    // Every kit property has a fallback, except the private ones the kit sets itself.
    assert.deepEqual([...kit.matchAll(/var\((--sky-[\w-]+)\)/g)].map((m) => m[1]), []);
  });

  it("imports nothing from outside the package", () => {
    for (const file of ["sky.js", "sky-math.js", "sky-speed.js"]) {
      const js = readFileSync(src(file), "utf8");
      const from = [...js.matchAll(/^\s*import\s[^'"]*['"]([^'"]+)['"]/gm)].map((m) => m[1]);
      assert.deepEqual(from.filter((f) => !f.startsWith("./")), [], file);
    }
  });
});

describe("sky loading", () => {
  it("does nothing at import: it loads where there is no DOM at all", async () => {
    // Any canvas, observer, listener or document read at the top level would throw here.
    const sky = await import("../src/sky.js");
    assert.equal(typeof sky.Sky, "function");
    assert.equal(typeof sky.initSkies, "function");
    // And its entry points do nothing without a DOM, rather than throw.
    assert.equal(typeof sky.initSkies(), "function");
    assert.equal(typeof sky.initSkyHero(null), "function");
    assert.equal(typeof sky.initFullTurn(null), "function");
  });

  it("has no top-level statements beyond declarations", () => {
    // Imports, exports, function and class declarations, and const tables:
    // nothing that calls into the page when the module is evaluated.
    for (const file of ["sky.js", "sky-math.js", "sky-speed.js"]) {
      const js = readFileSync(src(file), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
      const top = js.split("\n").filter((line) => /^\S/.test(line) && !/^[}\])]/.test(line));
      const bad = top.filter((line) => !/^(import |export (const|function|class|let) |const |let |function |class )/.test(line));
      assert.deepEqual(bad, [], file);
    }
  });
});
