import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const pkgRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const workspaceRoot = dirname(dirname(pkgRoot));
const pkg = JSON.parse(readFileSync(join(pkgRoot, "package.json"), "utf8"));
const rootPkg = JSON.parse(readFileSync(join(workspaceRoot, "package.json"), "utf8"));
const reactPkg = JSON.parse(readFileSync(join(workspaceRoot, "packages/react/package.json"), "utf8"));
const SEMVER_RE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

test("workspace root cannot publish over the CSS package", () => {
  assert.equal(rootPkg.name, "starscape-ui-system-v3");
  assert.equal(rootPkg.private, true);
  assert.notEqual(rootPkg.name, pkg.name);
  assert.match(rootPkg.scripts.release, /--filter \.\/packages\/css publish/);
});

test("workspace packages are versioned together", () => {
  assert.match(pkg.version, SEMVER_RE);
  assert.equal(rootPkg.version, pkg.version);
  assert.equal(reactPkg.version, pkg.version);
});

test("every exports subpath resolves to a file that exists", () => {
  for (const [subpath, target] of Object.entries(pkg.exports)) {
    if (subpath.endsWith("*")) continue; // wildcard glob, nothing to stat
    const file = typeof target === "string" ? target : target?.default ?? target?.import;
    if (!file) continue;
    assert.equal(existsSync(join(pkgRoot, file)), true, `${subpath} -> ${file} should exist`);
  }
});

test("topbar notes strip is exported and stays visually naked", () => {
  const css = readFileSync(join(pkgRoot, "src/components/topbar-notes.css"), "utf8");
  const indexCss = readFileSync(join(pkgRoot, "src/index.css"), "utf8");

  assert.equal(pkg.exports["./components/topbar-notes"], "./src/components/topbar-notes.css");
  assert.match(indexCss, /@import "\.\/components\/topbar-notes\.css";/);
  assert.match(css, /\.topbar-notes\s*\{[\s\S]*max-width:\s*var\(--topbar-notes-max-width,\s*600px\);/);
  assert.match(css, /\.topbar-notes\s*\{[\s\S]*color:\s*var\(--topbar-notes-color,\s*var\(--ink\)\);/);
  assert.match(css, /\.topbar-notes\s*\{[\s\S]*overflow:\s*hidden;[\s\S]*text-overflow:\s*ellipsis;[\s\S]*white-space:\s*nowrap;/);
  assert.match(css, /\.topbar-notes\s*\{[\s\S]*border:\s*0;/);
  assert.match(css, /\.topbar-notes\s*\{[\s\S]*background:\s*transparent;/);
  assert.match(css, /\.topbar-notes:is\(:hover,\s*:focus-visible,\s*\[aria-expanded="true"\],\s*\[data-state="open"\]\)\s*\{[\s\S]*border-color:\s*transparent;/);
  assert.match(css, /\.topbar-notes:is\(:hover,\s*:focus-visible,\s*\[aria-expanded="true"\],\s*\[data-state="open"\]\)\s*\{[\s\S]*background:\s*transparent;/);
  assert.match(css, /\.topbar-notes:is\(:hover,\s*:focus-visible,\s*\[aria-expanded="true"\],\s*\[data-state="open"\]\)\s*\{[\s\S]*box-shadow:\s*none;/);
  assert.doesNotMatch(css, /@keyframes|animation\s*:/);
});

test("ghost button styling is available to button-like role controls", () => {
  const css = readFileSync(join(pkgRoot, "src/components/button.css"), "utf8");

  assert.match(css, /\[role="button"\]\[data-variant="ghost"\]\s*\{/);
  assert.match(css, /\[role="button"\]\[data-variant="ghost"\]:hover,/);
  assert.match(css, /\[data-theme="dark"\]\s+\[role="button"\]\[data-variant="ghost"\]\s*\{/);
  assert.match(css, /:root:not\(\[data-theme="light"\]\)\s+\[role="button"\]\[data-variant="ghost"\]\s*\{/);
});

test("flyout action head and section use the shared compact control grammar", () => {
  const css = readFileSync(join(pkgRoot, "src/components/menu-flyout.css"), "utf8");
  assert.match(css, /\.menu-flyout-head--actions\s*\{[\s\S]*justify-content:\s*space-between;/);
  assert.match(css, /\.menu-flyout-actions button\[data-variant="ghost"\]\s*\{[\s\S]*min-height:\s*1\.75rem;/);
  assert.match(css, /\.menu-flyout-section\s*\{[\s\S]*gap:\s*var\(--add-control-stack-gap\);/);
  assert.match(css, /\.menu-flyout-heading\s*\{[\s\S]*text-transform:\s*none;/);
  assert.match(css, /\.menu-flyout-actions-row button\s*\{\s*width:\s*100%;/);
});

test("search-result typeahead presents keyboard and empty states in both dark modes", () => {
  const css = readFileSync(join(pkgRoot, "src/components/search-results.css"), "utf8");
  assert.match(css, /\.typeahead-results\s*\{\s*position:\s*fixed;/);
  assert.match(css, /\.typeahead-results \.search-hit\.is-active\s*\{\s*background:\s*var\(--accent-hover\);/);
  assert.match(css, /\.typeahead-results \.search-hit\.typeahead-empty:hover\s*\{\s*background:\s*transparent;/);
  assert.match(css, /\[data-theme="dark"\] \.typeahead-results\s*\{/);
  assert.match(css, /:root:not\(\[data-theme="light"\]\) \.typeahead-results\s*\{/);
});

test("default CSS does not force package-relative cursor asset requests", () => {
  for (const file of cssFiles(join(pkgRoot, "src"))) {
    if (file.includes("/src/cursors/")) continue;

    const css = readFileSync(file, "utf8");
    assert.doesNotMatch(css, /url\(['"]?\.\.\/cursors\//, file);
  }

  const resetCss = readFileSync(join(pkgRoot, "src/base/reset.css"), "utf8");
  assert.match(resetCss, /cursor: var\(--sl-cursor-arrow, default\);/);
  assert.match(resetCss, /cursor: var\(--sl-cursor-link, pointer\);/);
  assert.match(resetCss, /cursor: var\(--sl-cursor-select, text\);/);
});

function cssFiles(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    const stat = statSync(path);

    if (stat.isDirectory()) return cssFiles(path);
    if (entry.endsWith(".css")) return [path];

    return [];
  });
}
