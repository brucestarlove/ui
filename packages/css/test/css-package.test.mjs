import assert from "node:assert/strict";
import { createHash } from "node:crypto";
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
  // The keyboard-active row is the shared list item's (list-item.css); "no results" is no choice.
  assert.match(css, /@import "\.\/list-item\.css";/);
  assert.match(css, /\.typeahead-results \.search-hit\.typeahead-empty\s*\{[^}]*--item-hover-bg:\s*transparent;/);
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

test("gallery ships its CSS, script and size plan, and keeps the element-first button off its controls", () => {
  const css = readFileSync(join(pkgRoot, "src/components/gallery.css"), "utf8");
  const indexCss = readFileSync(join(pkgRoot, "src/index.css"), "utf8");

  assert.equal(pkg.exports["./components/gallery"], "./src/components/gallery.css");
  assert.deepEqual(pkg.exports["./gallery"], { types: "./src/gallery.d.ts", default: "./src/gallery.js" });
  assert.deepEqual(pkg.exports["./gallery-plan"], { types: "./src/gallery-plan.d.ts", default: "./src/gallery-plan.js" });
  assert.match(indexCss, /@import "\.\/components\/gallery\.css";/);

  // The Starscape mapping is zero-specificity, so an app's own --gallery-*/--lightbox-* win.
  assert.match(css, /:where\(\.gallery, \.gallery-dialog\)\s*\{[\s\S]*--lightbox-bg:\s*var\(--paper\);/);
  // Guards against button.css's lift, brightness, bevel and press-invert.
  assert.match(css, /\.gallery-btn,\s*\.gallery-btn:is\(:hover, :active, :focus-visible\)\s*\{[\s\S]*transform:\s*none;[\s\S]*filter:\s*none;[\s\S]*box-shadow:\s*none;/);
  // Reduced motion follows the data-motion contract, not only the OS.
  assert.match(css, /\[data-motion="reduce"\] :is\(\.gallery-dialog, \.gallery\)/);
  assert.match(css, /:root:not\(\[data-motion="full"\]\) :is\(\.gallery-dialog, \.gallery\)/);
  // No inline-style or eval paths: CSP-safe (style-src 'self').
  const js = readFileSync(join(pkgRoot, "src/gallery.js"), "utf8");
  assert.doesNotMatch(js, /setAttribute\(['"]style|innerHTML|eval\(|new Function/);
});

test("nav-dialog ships its CSS and script, hides what needs JavaScript, and keeps the element-first button and link off its pills", () => {
  const css = readFileSync(join(pkgRoot, "src/components/nav-dialog.css"), "utf8");
  const indexCss = readFileSync(join(pkgRoot, "src/index.css"), "utf8");

  assert.equal(pkg.exports["./components/nav-dialog"], "./src/components/nav-dialog.css");
  assert.deepEqual(pkg.exports["./nav-dialog"], { types: "./src/nav-dialog.d.ts", default: "./src/nav-dialog.js" });
  assert.match(indexCss, /@import "\.\/components\/nav-dialog\.css";/);

  // Without JavaScript the button is hidden and the link shows; <html data-js> swaps them.
  assert.match(css, /:root:not\(\[data-js\]\) \.nav-dialog-open,\s*\[data-js\] \.nav-dialog-fallback\s*\{\s*display:\s*none;/);
  // The page behind stays put while it's open.
  assert.match(css, /:root:has\(\.nav-dialog\[open\]\)\s*\{\s*overflow:\s*hidden;/);
  // Zero-specificity token mapping, so an app's own --nav-dialog-* win.
  assert.match(css, /:where\(\.nav-dialog, \.nav-dialog-open, \.nav-dialog-fallback\)\s*\{[\s\S]*--nav-dialog-bg:\s*var\(--paper\);[\s\S]*--nav-dialog-fg:\s*var\(--ink\);/);
  // Guards against button.css's lift, brightness, bevel, gradient and press-invert (0,1,1).
  assert.match(css, /\.nav-dialog-close:is\(:hover, :active, :focus-visible\)\s*\{[\s\S]*transform:\s*none;[\s\S]*filter:\s*none;[\s\S]*box-shadow:\s*none;[\s\S]*background:\s*transparent;/);
  // Reduced motion follows the data-motion contract, and capture mode drops motion too.
  assert.match(css, /:root:not\(\[data-motion="full"\]\) \.nav-dialog\[open\]\s*\{\s*animation:\s*none;/);
  assert.match(css, /:is\(\[data-motion="reduce"\], \[data-shot\]\) \.nav-dialog\[open\]\s*\{\s*animation:\s*none;/);
  // Logical properties where direction matters.
  assert.match(css, /margin-inline-start:\s*auto;/);
  assert.doesNotMatch(css, /margin-left|margin-right|text-align:\s*(left|right)/);
  // CSP-safe: no inline style or script paths.
  const js = readFileSync(join(pkgRoot, "src/nav-dialog.js"), "utf8");
  assert.doesNotMatch(js, /setAttribute\(['"]style|\.style\.|innerHTML|eval\(|new Function/);
});

test("scroll-aware ships its script and types, listens passively, and writes no inline style", () => {
  assert.deepEqual(pkg.exports["./scroll-aware"], { types: "./src/scroll-aware.d.ts", default: "./src/scroll-aware.js" });
  const js = readFileSync(join(pkgRoot, "src/scroll-aware.js"), "utf8");
  const dts = readFileSync(join(pkgRoot, "src/scroll-aware.d.ts"), "utf8");
  assert.match(js, /addEventListener\('scroll', update, \{ passive: true \}\)/);
  assert.match(dts, /export declare function setupScrollAware\(options\?: ScrollAwareOptions\): \(\) => void;/);
  // Today's contract, which components/topbar.css lights its glass from.
  assert.match(js, /options\.className \|\| 'is-scrolled'/);
  assert.match(readFileSync(join(pkgRoot, "src/components/topbar.css"), "utf8"), /body\.is-scrolled \.topbar/);
  assert.doesNotMatch(js, /setAttribute\(['"]style|\.style\.|innerHTML|eval\(|new Function/);
});

test("tooltip-placement clears sticky headers and dismisses on Escape, with the CSS fallback kept", () => {
  assert.deepEqual(pkg.exports["./tooltip-placement"], { types: "./src/tooltip-placement.d.ts", default: "./src/tooltip-placement.js" });
  const css = readFileSync(join(pkgRoot, "src/components/tooltip.css"), "utf8");
  const js = readFileSync(join(pkgRoot, "src/tooltip-placement.js"), "utf8");
  const dts = readFileSync(join(pkgRoot, "src/tooltip-placement.d.ts"), "utf8");
  // Dismissed beats the shown rules ([data-tooltip]:hover::after is (0,2,1)).
  assert.match(css, /\[data-tooltip\]\[data-tooltip-dismissed\]:hover::after,\s*\[data-tooltip\]\[data-tooltip-dismissed\]:focus-visible::after\s*\{\s*opacity:\s*0;/);
  // Without JavaScript the markup's side still applies.
  assert.match(css, /\[data-tooltip\]\[data-tooltip-placement="bottom"\]:not\(\[data-tooltip-resolved\]\)::after/);
  assert.match(css, /\[data-shot\] \[data-tooltip\]::after\s*\{\s*transition:\s*none;/);
  assert.match(dts, /insetTop\?: number \| \(\(trigger: Element\) => number\);/);
  assert.match(dts, /header\?: string \| null;/);
  assert.match(js, /export const HEADER_SELECTOR = 'header, \.topbar';/);
  assert.doesNotMatch(js, /setAttribute\(['"]style|\.style\.|innerHTML|eval\(|new Function/);
});

test("copy ships its script and CSS, hides its buttons until JavaScript runs, and code blocks use it", () => {
  const css = readFileSync(join(pkgRoot, "src/components/copy.css"), "utf8");
  const codeBlock = readFileSync(join(pkgRoot, "src/components/code-block.css"), "utf8");
  const indexCss = readFileSync(join(pkgRoot, "src/index.css"), "utf8");

  assert.equal(pkg.exports["./components/copy"], "./src/components/copy.css");
  assert.deepEqual(pkg.exports["./copy"], { types: "./src/copy.d.ts", default: "./src/copy.js" });
  assert.match(indexCss, /@import "\.\/components\/copy\.css";/);
  // Hidden until <html data-js>, so a button that can't work is never drawn.
  assert.match(css, /:root:not\(\[data-js\]\) :is\(button\[data-copy\], button\[data-copy-target\]\)\s*\{\s*display:\s*none;/);
  // A code block's Copy works through it too, and hides the same way; a hand-wired one stays.
  assert.match(codeBlock, /:root:not\(\[data-js\]\) \.code-block-copy:is\(\[data-copy\], \[data-copy-target\]\)\s*\{\s*display:\s*none;/);
  // No inline-style or eval paths: CSP-safe (style-src 'self').
  const js = readFileSync(join(pkgRoot, "src/copy.js"), "utf8");
  assert.doesNotMatch(js, /setAttribute\(['"]style|innerHTML|eval\(|new Function/);
});

test("panel ships its CSS, maps onto the tokens at zero specificity, and keeps ss-ui's element looks off its pills", () => {
  const css = readFileSync(join(pkgRoot, "src/components/panel.css"), "utf8");
  const indexCss = readFileSync(join(pkgRoot, "src/index.css"), "utf8");

  assert.equal(pkg.exports["./components/panel"], "./src/components/panel.css");
  assert.match(indexCss, /@import "\.\/components\/panel\.css";/);
  // The Starscape mapping is zero-specificity, so an app's own --panel-* / --pill-* win, in both dark selectors.
  assert.match(css, /:where\(\.panel\)\s*\{[\s\S]*--panel-bg:\s*var\(--paper-deep\);/);
  assert.match(css, /:where\(\.pill\)\s*\{[\s\S]*--pill-fg:\s*var\(--ink\);/);
  assert.match(css, /:where\(\[data-theme="dark"\] \.pill\)/);
  assert.match(css, /:where\(:root:not\(\[data-theme="light"\]\) \.pill\)/);
  // Guards against button.css's lift, brightness, bevel and press-invert, the arc ring, and the global link colours.
  assert.match(css, /\.pill:is\(:hover, :active, :focus-visible\),\s*\.pill\[data-variant\]:is\(:hover, :active, :focus-visible\)\s*\{[\s\S]*box-shadow:\s*none;[\s\S]*filter:\s*none;/);
  assert.match(css, /\.pill::after\s*\{\s*content:\s*none;/);
  assert.match(css, /:root a\.pill:is\(:link, :visited\)/);
  // Copy pills hide until JavaScript runs; motion follows the data-motion contract and capture mode.
  assert.match(css, /:root:not\(\[data-js\]\) \.pill:is\(\[data-copy\], \[data-copy-target\]\)\s*\{\s*display:\s*none;/);
  assert.match(css, /:root:not\(\[data-motion="full"\]\) \.pill::before/);
  assert.match(css, /:is\(\[data-motion="reduce"\], \[data-shot\]\) \.pill::before/);
});

test("action card ships its CSS: the panel across the card without JavaScript, a container, tokens at zero specificity", () => {
  const css = readFileSync(join(pkgRoot, "src/components/action-card.css"), "utf8");
  const indexCss = readFileSync(join(pkgRoot, "src/index.css"), "utf8");

  assert.equal(pkg.exports["./components/action-card"], "./src/components/action-card.css");
  assert.match(indexCss, /@import "\.\/components\/action-card\.css";/);
  // <details> and :has() open the panel; without :has() it stays open.
  assert.match(css, /\.action-card:has\(> \.action-card-more:not\(\[open\]\)\) > \.action-card-panel\s*\{\s*display:\s*none;/);
  // It answers to its own width, not the window's.
  assert.match(css, /container:\s*action-card \/ inline-size;/);
  assert.match(css, /@container action-card \(width < 46\.5rem\)/);
  // The warm corner: amber by day, ember by night, in both dark selectors.
  assert.match(css, /:where\(\.action-card\)\s*\{[\s\S]*--action-card-glow:\s*rgba\(var\(--amber-rgb\), 0\.12\);/);
  assert.match(css, /:where\(\[data-theme="dark"\] \.action-card\)\s*\{[\s\S]*--ember-rgb/);
  assert.match(css, /:where\(:root:not\(\[data-theme="light"\]\) \.action-card\)/);
  assert.match(css, /:is\(\[data-motion="reduce"\], \[data-shot\]\) \.action-card-more > summary\.pill > \.action-card-chevron/);
});

test("sky ships its CSS, engine and helpers, with tokens at zero specificity and its own motion and capture rules", () => {
  const css = readFileSync(join(pkgRoot, "src/components/sky.css"), "utf8");
  const indexCss = readFileSync(join(pkgRoot, "src/index.css"), "utf8");

  assert.equal(pkg.exports["./components/sky"], "./src/components/sky.css");
  assert.deepEqual(pkg.exports["./sky"], { types: "./src/sky.d.ts", default: "./src/sky.js" });
  assert.deepEqual(pkg.exports["./sky-math"], { types: "./src/sky-math.d.ts", default: "./src/sky-math.js" });
  assert.deepEqual(pkg.exports["./sky-speed"], { types: "./src/sky-speed.d.ts", default: "./src/sky-speed.js" });
  assert.match(indexCss, /@import "\.\/components\/sky\.css";/);
  // The Starscape mapping is zero-specificity, so an app's own --sky-* win: parchment by day, starlight ink by night.
  assert.match(css, /:where\(\.sky\)\s*\{[\s\S]*--sky-night-ink:\s*rgb\(var\(--starlight-rgb\)\);[\s\S]*--sky-day-scrim:\s*var\(--parchment-1\);/);
  // The still stars give way once the engine has drawn.
  assert.match(css, /\.sky\[data-drawn\]::after\s*\{\s*opacity:\s*0;/);
  // The wordmark's text turns transparent only once its letters are cut.
  assert.match(css, /\.sky-wordmark\[data-cut\] \.sky-wordmark-text\s*\{\s*color:\s*transparent;/);
  // Reduced motion follows the data-motion contract, and capture mode stills it from this file alone.
  assert.match(css, /:root:not\(\[data-motion="full"\]\) :is\(\.sky-pole, \.sky-turn-star img\)\s*\{\s*animation:\s*none;/);
  assert.match(css, /\[data-motion="reduce"\] :is\(\.sky-pole, \.sky-turn-star img\)\s*\{\s*animation:\s*none;/);
  assert.match(css, /\[data-shot\] :is\(\.sky-pole, \.sky-turn-star img\)\s*\{\s*animation:\s*none;/);
  // Logical properties where direction matters.
  assert.doesNotMatch(css, /margin-left|margin-right|padding-left|padding-right|text-align:\s*(left|right)/);
  // CSP-safe: no inline style or script paths; colours and theme come from the page and prefs.
  const js = readFileSync(join(pkgRoot, "src/sky.js"), "utf8");
  assert.doesNotMatch(js, /setAttribute\(['"]style|innerHTML|eval\(|new Function/);
  assert.match(js, /import \{ capture, onPrefs, reducedMotion, resolvedTheme \} from '\.\/prefs\.js';/);
});

test("templates/auth ships the sign-in page on the sky, with its card on tokens at zero specificity", () => {
  const css = readFileSync(join(pkgRoot, "src/templates/auth.css"), "utf8");
  const templates = readFileSync(join(pkgRoot, "src/templates/index.css"), "utf8");

  assert.equal(pkg.exports["./templates/auth"], "./src/templates/auth.css");
  assert.match(templates, /@import "\.\/auth\.css";/);
  // The card follows the theme through the tokens; secondary text uses the lede's ink, which passes AA by day.
  assert.match(css, /:where\(\.auth\)\s*\{[\s\S]*--auth-card-bg:\s*var\(--paper\);[\s\S]*--auth-card-muted:\s*var\(--lede-color\);[\s\S]*--auth-error:\s*var\(--danger\);/);
  // Without JavaScript, what needs it is hidden; the theme-init contract says when.
  assert.match(css, /:root:not\(\[data-js\]\) \.auth \[data-js-only\]/);
  // The contract the header promises: the autocomplete tokens and the error region.
  assert.match(css, /autocomplete="username"/);
  assert.match(css, /autocomplete="current-password"/);
  assert.match(css, /role="alert"/);
  assert.match(css, /data-sky-turn="arrived"/);
  // Logical properties where direction matters.
  assert.doesNotMatch(css, /margin-left|margin-right|padding-left|padding-right|text-align:\s*(left|right)|\bleft:|\bright:/);
});

test("star chart ships its CSS, its data contract, its build-time renderer and its browser script, with tokens at zero specificity", () => {
  const css = readFileSync(join(pkgRoot, "src/components/star-chart.css"), "utf8");
  const indexCss = readFileSync(join(pkgRoot, "src/index.css"), "utf8");

  assert.equal(pkg.exports["./components/star-chart"], "./src/components/star-chart.css");
  assert.deepEqual(pkg.exports["./star-chart"], { types: "./src/star-chart.d.ts", default: "./src/star-chart.js" });
  assert.deepEqual(pkg.exports["./star-chart-data"], { types: "./src/star-chart-data.d.ts", default: "./src/star-chart-data.js" });
  assert.deepEqual(pkg.exports["./star-chart-render"], { types: "./src/star-chart-render.d.ts", default: "./src/star-chart-render.js" });
  assert.match(indexCss, /@import "\.\/components\/star-chart\.css";/);
  // The Starscape mapping is zero-specificity, in both dark selectors, so an app's own --star-chart-* win.
  assert.match(css, /:where\(\.star-chart, \.star-chart-legend\)\s*\{[\s\S]*--star-chart-star:\s*var\(--ink\);/);
  assert.match(css, /:where\(\[data-theme="dark"\] :is\(\.star-chart, \.star-chart-legend\)\)/);
  assert.match(css, /:where\(:root:not\(\[data-theme="light"\]\) :is\(\.star-chart, \.star-chart-legend\)\)/);
  // Secondary words in the lede's ink (--muted on --paper is 3.0:1 by day).
  assert.match(css, /--star-chart-name:\s*var\(--lede-color\);/);
  assert.doesNotMatch(css, /var\(--muted\)/);
  // The element-first link underlines on hover (a:hover, 0,1,1): never a star.
  assert.match(css, /\.star-chart \.star-chart-star\s*\{\s*text-decoration:\s*none;/);
  // Reduced motion follows the data-motion contract, and capture mode holds still, from this file alone.
  assert.match(css, /:root:not\(\[data-motion="full"\]\) :is\(\.star-chart, \.star-chart \*\)\s*\{\s*transition:\s*none !important;/);
  assert.match(css, /\[data-motion="reduce"\] :is\(\.star-chart, \.star-chart \*\)/);
  assert.match(css, /\[data-shot\] :is\(\.star-chart, \.star-chart \*\)\s*\{\s*transition:\s*none !important;\s*animation:\s*none !important;/);
  // Its narrow layout answers to the chart's own width, not the window's.
  assert.match(css, /container:\s*star-chart \/ inline-size;/);
  assert.match(css, /@container star-chart \(max-width: 700px\)/);
  // Logical properties where direction matters; the tooltip's place is physical, as the chart's geometry is.
  assert.doesNotMatch(css, /margin-(left|right)|padding-(left|right)|[^-]right:|text-align:\s*(left|right)/);
  assert.match(css, /\.star-chart-svg \{[^}]*direction:\s*ltr;/);
});

test("theme-init survives tree-shaking, and the URL check is one shared module", () => {
  // Secu's review of 3.4.0: with sideEffects ["*.css"] alone, a bundler drops a
  // bare `import '@starlove/ui/theme-init'`, which is an IIFE.
  assert.ok(pkg.sideEffects.includes("*.css"));
  assert.ok(pkg.sideEffects.includes("./src/theme-init.js"));
  assert.deepEqual(pkg.exports["./url"], { types: "./src/url.d.ts", default: "./src/url.js" });
  const render = readFileSync(join(pkgRoot, "src/star-chart-render.js"), "utf8");
  const gallery = readFileSync(join(pkgRoot, "src/gallery.js"), "utf8");
  assert.match(render, /from '\.\/url\.js'/);
  assert.match(gallery, /import \{ isSafeUrl \} from '\.\/url\.js';/);
});

test("the wordmark's face, Hubot Sans Expanded, ships unmodified with its licence, its token and the kitchen-sink import; Slant doesn't ship", () => {
  const indexCss = readFileSync(join(pkgRoot, "src/index.css"), "utf8");
  const face = readFileSync(join(pkgRoot, "src/fonts/hubot-sans-expanded.css"), "utf8");
  const typography = readFileSync(join(pkgRoot, "src/base/typography.css"), "utf8");
  const readme = readFileSync(join(pkgRoot, "README.md"), "utf8");
  const licence = readFileSync(join(pkgRoot, "src/fonts/LICENSE-hubot-sans.txt"), "utf8");

  // Both exports resolve: the @font-face, and the file itself so an app can preload it by URL.
  assert.equal(pkg.exports["./fonts/hubot-sans-expanded"], "./src/fonts/hubot-sans-expanded.css");
  assert.equal(pkg.exports["./fonts/hubot-sans-expanded.woff2"], "./src/fonts/hubot-sans-expanded-extrabold.woff2");
  for (const sub of ["./fonts/hubot-sans-expanded", "./fonts/hubot-sans-expanded.woff2"]) assert.ok(existsSync(join(pkgRoot, pkg.exports[sub])), sub);
  // GitHub's release file, byte for byte (Hubot-Sans.zip v1.0.1, WOFF 2/HubotSansExpanded-ExtraBold.woff2).
  const sha = createHash("sha256").update(readFileSync(join(pkgRoot, "src/fonts/hubot-sans-expanded-extrabold.woff2"))).digest("hex");
  assert.equal(sha, "119d955fa832ca4c8ac39c1a053cabdd4ea7e6fd8ff498c834f48f8095ccb5fc");
  // One face, swapped in when it arrives, at the URL beside it.
  assert.equal(face.replace(/\/\*[\s\S]*?\*\//g, "").match(/@font-face/g).length, 1);
  assert.match(face, /font-family:\s*"Hubot Sans Expanded";\s*src:\s*url\("\.\/hubot-sans-expanded-extrabold\.woff2"\) format\("woff2"\);\s*font-weight:\s*800;\s*font-style:\s*normal;\s*font-display:\s*swap;/);
  // The kitchen sink declares it ahead of the components.
  const at = indexCss.indexOf('@import "./fonts/hubot-sans-expanded.css";');
  assert.ok(at > 0, "index.css imports fonts/hubot-sans-expanded.css");
  assert.ok(at < indexCss.indexOf('@import "./components/'), "ahead of the components");
  // The token, beside the text's stack.
  assert.match(typography, /--font-sky-wordmark:\s*"Hubot Sans Expanded", var\(--font-stack\);/);
  // The SIL Open Font License travels with it, and the README says so.
  assert.match(licence, /SIL Open Font License, Version 1\.1/);
  assert.match(licence, /Reserved Font Name "Hubot Sans"/);
  assert.match(readme, /SIL Open Font License 1\.1/);
  // Slant has no known licence, so it never ships (Bruce, 2026-10-29): no file, export or import names it.
  for (const name of readdirSync(join(pkgRoot, "src/fonts"))) assert.doesNotMatch(name, /slant/i, name);
  assert.ok(!Object.keys(pkg.exports).some((k) => /slant/i.test(k)), "no Slant export");
  assert.doesNotMatch(indexCss + typography, /slant/i);
});

test("the sky's Starscape layer cuts the wordmark in Hubot Sans Expanded, outlined in the star mark's cyan, inset on phones", () => {
  const css = readFileSync(join(pkgRoot, "src/components/sky.css"), "utf8");
  const js = readFileSync(join(pkgRoot, "src/sky.js"), "utf8");
  const layer = css.slice(css.indexOf(" * Starscape layer\n"));
  const block = (sel) => layer.match(new RegExp(`:where\\(${sel}\\)\\s*\\{([^}]*)\\}`))[1];
  const hero = block("\\.sky-hero");
  // The face, its measured proportions and its no-JS sizes (components/sky.css).
  assert.match(hero, /--sky-wordmark-font:\s*var\(--font-sky-wordmark\);/);
  // Secu S5: the token apps already use for their header brand stays theirs.
  assert.doesNotMatch(readFileSync(join(pkgRoot, "src/base/typography.css"), "utf8") + css, /--font-wordmark\b/);
  // Secu S3, T4: the full turn's star is centred on its point whatever the direction (the dir
  // attribute or CSS direction), by its inline start less half its size, never a translate that
  // :dir() would have to flip.
  const star = css.match(/\n\.sky-turn-star\s*\{([^}]*)\}/)[1];
  assert.match(star, /inset-inline-start:\s*calc\(var\(--sky-turn-star-x, 73%\) - var\(--sky-turn-star-size, clamp\(56px, 5vw, 76px\)\) \/ 2\);/);
  assert.match(star, /transform:\s*translateY\(-50%\);/);
  assert.doesNotMatch(css, /sky-turn-star:dir\(/);
  assert.match(hero, /--sky-wordmark-weight:\s*800;/);
  assert.match(hero, /--sky-wordmark-stretch:\s*100%;/);
  assert.match(hero, /--sky-wordmark-ratio:\s*9\.514;/);
  assert.match(hero, /--sky-wordmark-ratio-stacked:\s*2\.567;/);
  assert.match(hero, /--sky-wordmark-size:\s*12\.1cqi;/);
  assert.match(hero, /--sky-wordmark-size-stacked:\s*calc\(\(100cqi - 2 \* var\(--sky-wordmark-inset-stacked,[^;]*\* 0\.21\);/);
  // The day outline is the star mark's cyan at its own depth (#208cc0); the night's stays the lit cyan.
  const sky = block("\\.sky");
  assert.match(sky, /--sky-day-outline:\s*rgba\(32, 140, 192, 0\.95\);/);
  assert.match(sky, /--sky-night-outline:\s*rgba\(var\(--cyan-rgb\), 0\.9\);/);
  assert.match(js, /'--sky-day-outline': \[32, 140, 192, 0\.95\]/);
  // As two lines the slot keeps to the text column: the kit's own property, the foot's gutter by default.
  assert.match(css, /@container sky-hero \(width < 560px\)\s*\{[\s\S]*?--_wm-inset:\s*var\(--sky-wordmark-inset-stacked, var\(--sky-hero-foot-gutter, clamp\(0rem, 2vw, 2rem\)\)\);[\s\S]*?margin-inline:\s*var\(--_wm-inset\);/);
  // The kit stays generic: no face, no measured ratios above the layer.
  const kit = css.slice(0, css.indexOf(" * Starscape layer\n")).replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(kit, /Slant|Hubot|9\.514|2\.567|font-wordmark/);
  // The ink fit: one scratch canvas, made lazily and read often, only in layout.
  assert.match(js, /this\.probe \?\?= document\.createElement\('canvas'\)/);
  assert.match(js, /getContext\('2d', \{ willReadFrequently: true \}\)/);
  assert.equal(js.match(/this\.fitInk\(/g).length, 1, "called once, from layoutWordmark");
});

test("the skip link slides in and leaves at once, so it never covers the next focus ring", () => {
  // WCAG 2.4.11: on its way out, a sliding link hid the next Tab stop for 200ms
  // (starscape.app's brand link). The slide belongs to the focused state only.
  const css = readFileSync(join(pkgRoot, "src/utilities/skip-link.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const base = css.match(/(?:^|\})\s*\.skip-link\s*\{([^}]*)\}/)?.[1];
  assert.ok(base, "the .skip-link rule");
  assert.doesNotMatch(base, /transition/);
  assert.match(css, /\.skip-link:focus,\s*\.skip-link:focus-visible\s*\{[^}]*transition:\s*transform 200ms/);
  // Reduced motion still stills it.
  assert.match(css, /prefers-reduced-motion: reduce\)\s*\{\s*:root:not\(\[data-motion="full"\]\) \.skip-link\s*\{\s*transition: none;/);
});

test("the select is styled at the element: one chevron drawn with CSS on a token, no opt-in class, the open list on base-select", () => {
  const css = readFileSync(join(pkgRoot, "src/components/input.css"), "utf8");
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector.trim(), body }));
  const select = rules.filter((r) => /\bselect\b/.test(r.selector.replace(/\/\*[\s\S]*?\*\//g, "")));
  assert.ok(select.length > 0, "select rules found");
  for (const r of select) assert.doesNotMatch(r.body, /url\(/, `${r.selector} paints no image`);
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ""), /select-chevron-field/, "no opt-in class: the element carries the look");
  assert.match(css, /:where\(select\)\s*\{[^}]*--select-chevron-color:\s*var\(--lede-color/, "the colour is a token at zero specificity");
  const dropdown = 'select:where(:not([multiple], [size]:not([size="0"], [size="1"])))';
  assert.ok(css.includes(`${dropdown} {\n  appearance: none;`), "a dropdown (not a list box) drops the system arrow");
  assert.match(css, /select:where\(:not\(\[multiple\][^{]*\{[^}]*linear-gradient\(45deg[^}]*linear-gradient\(135deg/, "two strokes");
  assert.match(css, /:where\(:dir\(rtl\)\)\s*\{\s*background-position:\s*left/, "mirrored right to left");
  assert.match(css, /@supports \(appearance: base-select\)\s*\{[\s\S]*::picker\(select\)\s*\{\s*appearance: base-select;/, "the open list on base-select");
  assert.match(css, /::picker-icon\s*\{[^}]*content: "";[^}]*linear-gradient\(45deg/, "the picker icon is the same chevron");
  // The list surface first, then the fallbacks an app without the tokens gets (its paper, then Canvas).
  assert.match(css, /::picker\(select\)\s*\{[^}]*background: var\(--surface-list, var\(--paper, Canvas\)\)/, "the list on the list surface, opaque without the tokens too");
  assert.match(css, /@media \(forced-colors: active\)\s*\{\s*select:where[^{]*\{[^}]*appearance: auto/, "forced colours get the system arrow");
  assert.match(css, /@import "\.\/list-item\.css";/, "options are the shared list items");
  assert.doesNotMatch(css, /\[data-theme="dark"\] select\s*\{/, "no dark-only select fill: the select wears the input's chrome");
});
