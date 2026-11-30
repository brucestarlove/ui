// <BrandIcon> as it renders. Renders the BUILT @starlove/ui-react (packages/react/dist): run
// `pnpm run build` first, as for react-links.test.mjs.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import * as data from "../packages/css/src/brands-data.js";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const reactDir = join(root, "packages/react");
const React = createRequire(join(reactDir, "package.json"))("react");
const { renderToStaticMarkup } = createRequire(join(root, "apps/web-demo/package.json"))("react-dom/server");
const { BrandIcon } = await import(join(reactDir, "dist/index.js"));

const html = (props) => renderToStaticMarkup(React.createElement(BrandIcon, props));

test("BrandIcon draws the brand's path inline, in the text's colour, hidden beside a name", () => {
  const out = html({ brand: "github" });
  assert.match(out, /^<svg /);
  assert.match(out, /viewBox="0 0 24 24"/);
  assert.match(out, /fill="currentColor"/);
  assert.match(out, /aria-hidden="true"/);
  assert.doesNotMatch(out, /role=|<title>/);
  assert.ok(out.includes(`<path d="${data.github.path}"></path>`));
});

test("BrandIcon with a title is a named image, and the title is escaped", () => {
  const out = html({ brand: "github", title: "<b>Git</b> & Hub" });
  assert.match(out, /role="img"/);
  assert.doesNotMatch(out, /aria-hidden/);
  assert.match(out, /<title>&lt;b&gt;Git&lt;\/b&gt; &amp; Hub<\/title>/);
});

test("BrandIcon is sized by attributes, not a style a strict CSP would refuse", () => {
  const out = html({ brand: "x" });
  assert.match(out, /width="1em"/);
  assert.match(out, /height="1em"/);
  assert.doesNotMatch(out, /style=/);
});

test("BrandIcon passes className, data and a size of the app's own, and keeps its own fill", () => {
  const out = html({ brand: "x", className: "mark", "data-x": "1", width: 32, height: 32, fill: "red", viewBox: "0 0 1 1", role: "button" });
  assert.match(out, /class="mark"/);
  assert.match(out, /data-x="1"/);
  assert.match(out, /width="32"/);
  assert.match(out, /fill="currentColor"/);
  assert.match(out, /viewBox="0 0 24 24"/);
  assert.doesNotMatch(out, /role=/);
});

test("BrandIcon renders every brand, and nothing for an unknown one", () => {
  for (const slug of Object.keys(data)) assert.ok(html({ brand: slug }).includes(data[slug].path), slug);
  for (const brand of ["nope", "", "__proto__", "constructor", "toString", "GitHub", undefined, null, 5, {}]) {
    assert.equal(html({ brand }), "", String(brand));
  }
});
