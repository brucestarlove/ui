// The brand marks' weight (docs/components/brand-icon.md): the lookup and the
// renderer stay tiny, and the data and the stylesheet are the weight a page
// takes only when it shows brand marks. Gzipped, minified with the workspace's
// esbuild, as an app's bundler would ship them; budgets sit a few percent above
// what 42 brands measure today, so adding a brand shows up here.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build, transform } from "esbuild";

const src = (file) => fileURLToPath(new URL(`../src/${file}`, import.meta.url));
const bundle = async (entry, options = {}) => {
  const out = await build({ entryPoints: [src(entry)], bundle: true, minify: true, format: "esm", write: false, logLevel: "silent", ...options });
  return out.outputFiles[0].contents;
};

describe("brands weight", () => {
  it("keeps the lookup and the renderer under 720 bytes gzipped, without the data", async (t) => {
    const size = gzipSync(await bundle("brands.js", { external: ["./brands-data.js"] })).length;
    t.diagnostic(`brands.js without the data: ${size} bytes gzipped`);
    assert.ok(size <= 720, `${size} bytes`);
  });

  it("holds the whole data to 17.2 KB gzipped", async (t) => {
    const size = gzipSync(await bundle("brands-data.js")).length;
    t.diagnostic(`brands-data.js, 42 brands: ${size} bytes gzipped`);
    assert.ok(size <= 17_200, `${size} bytes`);
  });

  it("holds the lookup with all the data to 18.2 KB gzipped", async (t) => {
    const size = gzipSync(await bundle("brands.js")).length;
    t.diagnostic(`brands.js with the data: ${size} bytes gzipped`);
    assert.ok(size <= 18_200, `${size} bytes`);
  });

  it("holds the stylesheet to 16.7 KB gzipped", async (t) => {
    const { code } = await transform(readFileSync(src("components/brand-icon.css"), "utf8"), { loader: "css", minify: true, logLevel: "silent" });
    const size = gzipSync(code).length;
    t.diagnostic(`components/brand-icon.css: ${size} bytes gzipped`);
    assert.ok(size <= 16_700, `${size} bytes`);
  });

  it("takes a bundle nothing when it is only imported", async () => {
    for (const file of ["brands.js", "brands-data.js"]) {
      const out = await build({
        stdin: { contents: `import ${JSON.stringify(src(file))};`, resolveDir: fileURLToPath(new URL("..", import.meta.url)) },
        bundle: true, minify: true, format: "esm", write: false, logLevel: "silent",
        // The package says its JS has no side effects, which drops a bare import
        // whatever it holds: ignore that, so a stray top-level statement stays.
        ignoreAnnotations: true,
      });
      assert.equal(out.outputFiles[0].text.trim(), "", `${file} leaves code behind`);
    }
  });

  // The count is printed as a string: a terminal's FORCE_COLOR (pnpm sets it) colours a logged number.
  it("touches no browser global when it is imported in a fresh process", () => {
    const trap = ["window", "document", "navigator", "localStorage", "fetch", "XMLHttpRequest", "WebSocket", "matchMedia", "requestAnimationFrame", "setTimeout", "setInterval", "queueMicrotask"]
      .map((n) => `Object.defineProperty(globalThis, ${JSON.stringify(n)}, { configurable: true, get() { throw new Error("touched ${n}"); } });`)
      .join("\n");
    const code = `${trap}\nconst m = await import(${JSON.stringify(src("brands.js"))});\nconsole.log(String(Object.keys(m.BRANDS).length));`;
    const out = execFileSync(process.execPath, ["--input-type=module", "-e", code], { encoding: "utf8" });
    assert.equal(out.trim(), "42");
  });
});
