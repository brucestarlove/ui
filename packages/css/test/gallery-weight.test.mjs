// The gallery's weight budget (README, "Gallery"): its script at most 4 KB
// gzipped, bundled and minified with the workspace's esbuild (anything it
// imports counts), and its stylesheet at most 3 KB gzipped, minified by
// esbuild too. Both layers count: the kit and the Starscape mapping ship in one
// file. Ported from starscape.biz's tests/unit/gallery-weight.test.ts, which
// measured the same budget with rolldown and lightningcss.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build, transform } from "esbuild";

const src = (file) => fileURLToPath(new URL(`../src/${file}`, import.meta.url));

describe("gallery weight", () => {
  it("ships its script in at most 4 KB gzipped", async (t) => {
    // As an app's bundler ships it: bundled, minified, an ES module.
    const out = await build({ entryPoints: [src("gallery.js")], bundle: true, minify: true, format: "esm", write: false, logLevel: "silent" });
    const size = gzipSync(out.outputFiles[0].contents).length;
    t.diagnostic(`gallery.js: ${size} bytes gzipped`);
    assert.ok(size <= 4096, `${size} bytes`);
  });

  it("ships its stylesheet in at most 3 KB gzipped", async (t) => {
    // It has no @import, so there is nothing to bundle.
    const { code } = await transform(readFileSync(src("components/gallery.css"), "utf8"), { loader: "css", minify: true, logLevel: "silent" });
    const size = gzipSync(code).length;
    t.diagnostic(`components/gallery.css: ${size} bytes gzipped`);
    assert.ok(size <= 3072, `${size} bytes`);
  });

  it("keeps its kit layer free of the package: only its own properties, each with a fallback", () => {
    const css = readFileSync(src("components/gallery.css"), "utf8");
    // The kit is everything above the Starscape layer, which maps it onto the tokens.
    const at = css.indexOf(" * Starscape layer\n");
    assert.ok(at > 0, "the Starscape layer's banner");
    const kit = css.slice(0, at).replace(/\/\*[\s\S]*?\*\//g, "");
    const vars = [...kit.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]);
    assert.ok(vars.length > 20, "the kit reads its properties");
    assert.deepEqual(vars.filter((v) => !/^--(gallery|lightbox)-|^--_/.test(v)), []);
    // Every kit property has a fallback, except the private ones the kit sets itself.
    assert.deepEqual([...kit.matchAll(/var\((--(?:gallery|lightbox)-[\w-]+)\)/g)].map((m) => m[1]), []);
  });

  it("imports nothing from outside the package", () => {
    const js = readFileSync(src("gallery.js"), "utf8");
    const from = [...js.matchAll(/^\s*import\s[^'"]*['"]([^'"]+)['"]/gm)].map((m) => m[1]);
    assert.deepEqual(from.filter((f) => !f.startsWith("./")), []);
  });
});
