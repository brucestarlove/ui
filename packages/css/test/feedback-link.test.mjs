// The feedback link (components/feedback-link, feedback-link.js): the address
// it builds carries an app's id and version and nothing else, an unknown app is
// refused, and the pieces the docs rule asks for are all in place.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build, transform } from "esbuild";
import { FEEDBACK_APPS, FEEDBACK_PAGE, feedbackUrl } from "../src/feedback-link.js";

const pkgRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const workspaceRoot = dirname(dirname(pkgRoot));
const read = (...parts) => readFileSync(join(...parts), "utf8");
const pkg = JSON.parse(read(pkgRoot, "package.json"));
const css = read(pkgRoot, "src/components/feedback-link.css");

/** The apps the brief fixes, in one place so a change shows here. */
const APPS = ["orbit", "nebula", "account", "suite", "pulse", "starscape-app"];

describe("feedbackUrl", () => {
  it("builds https://starscape.app/?app=<id>&v=<version>#feedback", () => {
    assert.equal(feedbackUrl({ app: "orbit", version: "2.0.0" }), "https://starscape.app/?app=orbit&v=2.0.0#feedback");
    assert.equal(feedbackUrl({ app: "starscape-app", version: "3.4.1" }), "https://starscape.app/?app=starscape-app&v=3.4.1#feedback");
    assert.equal(FEEDBACK_PAGE, "https://starscape.app/");
  });

  it("leaves the version out when there is none, in development", () => {
    assert.equal(feedbackUrl({ app: "nebula" }), "https://starscape.app/?app=nebula#feedback");
    assert.equal(feedbackUrl({ app: "nebula", version: undefined }), "https://starscape.app/?app=nebula#feedback");
    assert.equal(feedbackUrl({ app: "nebula", version: "" }), "https://starscape.app/?app=nebula#feedback");
  });

  it("takes exactly the fixed list of apps", () => {
    assert.deepEqual([...FEEDBACK_APPS], APPS);
    assert.equal(Object.isFrozen(FEEDBACK_APPS), true);
    for (const app of APPS) assert.match(feedbackUrl({ app, version: "1.0.0" }), new RegExp(`\\?app=${app}&v=1\\.0\\.0#feedback$`));
  });

  it("refuses an app that is not on the list", () => {
    const refused = [
      "", " ", "Orbit", "ORBIT", "orbit ", " orbit", "orbit\n", "orbit&v=9", "orbit#x", "orbit/x", "orbit?x=1",
      "../orbit", "starscape-app-lists", "starscape.biz", "toString", "constructor", "__proto__", "hasOwnProperty",
      "0", "javascript:alert(1)", "<script>", "https://evil.example/",
    ];
    for (const app of refused) assert.throws(() => feedbackUrl({ app, version: "1.0.0" }), TypeError, JSON.stringify(app));
    for (const app of [undefined, null, 0, 1, true, [], ["orbit"], {}, { toString: () => "orbit" }, new String("orbit"), Symbol.iterator]) {
      assert.throws(() => feedbackUrl({ app }), TypeError, String(typeof app));
    }
    assert.throws(() => feedbackUrl({}), TypeError);
    assert.throws(() => feedbackUrl(), TypeError);
    assert.throws(() => feedbackUrl(null), TypeError);
  });

  it("leaves out a version that is not a plain release name, and never throws for it", () => {
    const refused = [
      "2.0.0 ", " 2.0.0", "2 0", "2.0.0\n", "a/b", "2.0.0#x", "2.0.0&app=suite", "2.0.0?x", "%41", "<b>", "é", "-1", ".1", "+1",
      "x".repeat(33), "https://evil.example/", "/boards/secret", "Board: Q4 plan", "me@example.com",
    ];
    const appOnly = "https://starscape.app/?app=orbit#feedback";
    for (const version of refused) assert.equal(feedbackUrl({ app: "orbit", version }), appOnly, JSON.stringify(version));
    for (const version of [1, 2.5, null, true, {}, [], ["2.0.0"], { toString: () => "2.0.0" }]) {
      assert.equal(feedbackUrl({ app: "orbit", version }), appOnly, String(typeof version));
    }
  });

  it("accepts the release names an app has: semver, pre-releases, build metadata, short hashes", () => {
    for (const version of ["2.0.0", "10.20.30", "3.4.1-rc.1", "1.0.0+20261115", "0.0.0-dev_1", "v2", "a1b2c3d", "x".repeat(32)]) {
      assert.equal(feedbackUrl({ app: "pulse", version }), `https://starscape.app/?app=pulse&v=${encodeURIComponent(version)}#feedback`);
    }
  });

  it("carries nothing else: extra fields, a page address, a board, an account and typed text never reach it", () => {
    const base = feedbackUrl({ app: "orbit", version: "2.0.0" });
    const extras = {
      href: "https://orbit.starscape.app/b/secret-board", url: "https://evil.example/", path: "/boards/q4-plan", origin: "https://evil.example",
      board: "Q4 plan", document: "Payroll.csv", account: "bruce@example.com", user: "bruce", email: "bruce@example.com",
      message: "my password is hunter2", text: "typed", q: "search", hash: "#other", search: "?x=1", query: { x: 1 }, kind: "problem",
    };
    assert.equal(feedbackUrl({ app: "orbit", version: "2.0.0", ...extras }), base);
    // The page's own address, set where a careless implementation would read it, changes nothing either.
    const w = globalThis.window, l = globalThis.location;
    globalThis.location = { href: "https://orbit.starscape.app/b/secret-board?q=typed#card-9", pathname: "/b/secret-board", search: "?q=typed", hash: "#card-9" };
    try {
      assert.equal(feedbackUrl({ app: "orbit", version: "2.0.0" }), base);
    } finally {
      if (l === undefined) delete globalThis.location; else globalThis.location = l;
      if (w === undefined) delete globalThis.window; else globalThis.window = w;
    }
  });

  it("always parses to starscape.app's root with the app, the version and the #feedback anchor, and no more", () => {
    // A fixed-seed run over awkward strings: each is left out, or comes back through the URL parser as exactly itself.
    let seed = 20261115;
    const next = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
    const alphabet = "abcXYZ019.-+_ /#?&=%:;@\\\"'<>\n\t\u0000é中😀";
    let accepted = 0;
    for (let i = 0; i < 3000; i++) {
      const version = Array.from({ length: Math.floor(next() * 12) }, () => alphabet[Math.floor(next() * alphabet.length)]).join("");
      let href;
      try {
        href = feedbackUrl({ app: APPS[i % APPS.length], version });
      } catch (e) {
        assert.ok(e instanceof TypeError);
        continue;
      }
      const u = new URL(href);
      assert.equal(u.origin, "https://starscape.app");
      assert.equal(u.pathname, "/");
      assert.equal(u.hash, "#feedback");
      const plain = /^[0-9A-Za-z][0-9A-Za-z.+_-]{0,31}$/.test(version);
      assert.deepEqual([...u.searchParams.keys()], plain ? ["app", "v"] : ["app"]);
      assert.equal(u.searchParams.get("app"), APPS[i % APPS.length]);
      if (plain) assert.equal(u.searchParams.get("v"), version);
      assert.equal(href, href.replace(/[^\x21-\x7e]/g, ""), "printable ASCII, no spaces");
      if (plain || version === "") accepted++;
    }
    assert.ok(accepted > 100, `the run accepted ${accepted} versions`);
  });

  it("does nothing at import time and imports nothing", () => {
    const js = read(pkgRoot, "src/feedback-link.js");
    assert.deepEqual([...js.matchAll(/^\s*import\s[^'"]*['"]([^'"]+)['"]/gm)].map((m) => m[1]), []);
    assert.doesNotMatch(js.replace(/\/\*[\s\S]*?\*\//g, ""), /\b(window|document|location|navigator|fetch|localStorage)\b/);
  });
});

describe("feedback link: everything the docs rule asks for is in place", () => {
  it("exports the stylesheet and the helper, and the kitchen sink imports the stylesheet", () => {
    assert.equal(pkg.exports["./components/feedback-link"], "./src/components/feedback-link.css");
    assert.deepEqual(pkg.exports["./feedback-link"], { types: "./src/feedback-link.d.ts", default: "./src/feedback-link.js" });
    assert.match(read(pkgRoot, "src/index.css"), /@import "\.\/components\/feedback-link\.css";/);
    for (const f of ["src/components/feedback-link.css", "src/feedback-link.js", "src/feedback-link.d.ts"]) assert.equal(existsSync(join(pkgRoot, f)), true, f);
  });

  it("declares the same apps in the .d.ts as the .js lists", () => {
    const dts = read(pkgRoot, "src/feedback-link.d.ts");
    const tuple = /FEEDBACK_APPS:\s*readonly\s*\[([^\]]+)\]/.exec(dts)?.[1];
    assert.ok(tuple, "the tuple");
    assert.deepEqual([...tuple.matchAll(/'([^']+)'/g)].map((m) => m[1]), [...FEEDBACK_APPS]);
    for (const name of ["feedbackUrl", "FEEDBACK_PAGE", "FeedbackApp", "FeedbackUrlOptions"]) assert.match(dts, new RegExp(`\\b${name}\\b`));
  });

  it("has a React wrapper that builds its href with feedbackUrl and opens a new tab without opener", () => {
    const index = read(workspaceRoot, "packages/react/src/index.ts");
    assert.match(index, /export \{ FeedbackLink \} from '\.\/components\/FeedbackLink';/);
    assert.match(index, /export type \{ FeedbackLinkProps \} from '\.\/components\/FeedbackLink';/);
    const tsx = read(workspaceRoot, "packages/react/src/components/FeedbackLink.tsx");
    assert.match(tsx, /from '@starlove\/ui\/feedback-link'/);
    assert.match(tsx, /href=\{feedbackUrl\(\{ app, version \}\)\}/);
    assert.match(tsx, /target="_blank"/);
    // Secu S1 (3.4.1 review): noreferrer, or a click sends the host page's address in the Referer.
    assert.match(tsx, /rel="noopener noreferrer"/);
    // Secu S2: the caller's props go first, so no spread object can replace href, target or rel.
    assert.ok(tsx.indexOf("{...rest}") > -1 && tsx.indexOf("{...rest}") < tsx.indexOf("href={feedbackUrl"), "rest is spread before href");
    const help = read(workspaceRoot, "packages/react/src/components/HelpLink.tsx");
    assert.match(help, /rel="noopener noreferrer"/);
    assert.ok(help.indexOf("{...rest}") > -1 && help.indexOf("{...rest}") < help.indexOf("href={"), "HelpLink spreads rest before href");
    // Secu S10: React 18 renders a javascript: href; the help link keeps only https.
    assert.match(help, /\^\(https:/);
    assert.match(tsx, /aria-label="Send feedback"/);
    assert.match(tsx, /Report a problem or share an idea/);
    assert.match(tsx, /components\/feedback-link/, "its doc comment names the CSS import");
    assert.doesNotMatch(tsx, /\bstyle=|dangerouslySetInnerHTML=\{(?!undefined\})|\bonClick\b/);
    assert.doesNotMatch(tsx.replace(/\/\*[\s\S]*?\*\//g, ""), /\b(issue|ticket)\b/i, "never on screen");
  });

  it("has a demo lane and a reference page", () => {
    assert.equal(existsSync(join(workspaceRoot, "apps/web-demo/src/lanes/FeedbackLinkLane.tsx")), true);
    assert.match(read(workspaceRoot, "apps/web-demo/src/App.tsx"), /<FeedbackLinkLane \/>/);
    assert.equal(existsSync(join(workspaceRoot, "docs/components/feedback-link.md")), true);
  });
});

describe("feedback-link.css", () => {
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, "");

  it("draws the bubble on ::before from one inline SVG, in currentColor, and leaves ::after to the tooltip", () => {
    assert.match(bare, /a\.feedback-link::before\s*\{[^}]*background-color:\s*currentColor;/);
    assert.match(bare, /a\.feedback-link::before\s*\{[^}]*\bmask:\s*var\(--_bubble\)/);
    assert.match(bare, /a\.feedback-link::before\s*\{[^}]*-webkit-mask:\s*var\(--_bubble\)/);
    const svgs = bare.match(/url\("data:image\/svg\+xml;utf8,<svg[^"]*"\)/g) ?? [];
    assert.equal(svgs.length, 1, "one glyph");
    assert.doesNotMatch(bare, /url\((?!"data:image\/svg\+xml)/, "no request for the glyph: nothing but a data: URI");
    // ::after appears only in the tooltip's own wrap rules.
    const afters = [...bare.matchAll(/([^{}]*::after)\s*\{/g)].map((m) => m[1].trim());
    assert.deepEqual([...new Set(afters)], [".feedback-link[data-tooltip]::after", ":root .feedback-link[data-tooltip]:hover:not(:focus-visible)::after"]);
  });

  it("works under a strict CSP: no inline style, no script, no import, no external address", () => {
    assert.equal(/@import|<script|javascript:|expression\(|\bhttps?:\/\/(?!www\.w3\.org\/2000\/svg)/.test(bare), false);
    assert.equal(/\bstyle\s*=/.test(bare), false);
  });

  it("takes every colour and size from its own properties, defined at zero specificity", () => {
    assert.match(bare, /:where\(\.feedback-link\)\s*\{[^}]*--feedback-link-ink:\s*var\(--lede-color\);/);
    assert.match(bare, /:where\(\.feedback-link\)\s*\{[^}]*--feedback-link-accent:\s*var\(--accent\);/);
    assert.match(bare, /:where\(\.feedback-link\)\s*\{[^}]*--feedback-link-target:\s*1\.5rem;/);
    assert.match(bare, /:where\(\.feedback-link\)\s*\{[^}]*--feedback-link-gap:\s*0\.25em;/);
    // The base `a` rules out-rank a bare class: the declarations sit on `:root a.feedback-link`.
    assert.match(bare, /:root a\.feedback-link\s*\{/);
    assert.match(bare, /:root a\.feedback-link:is\(:hover, :focus-visible\)\s*\{/);
  });

  it("sits where the help link sits: the same glyph box, target, margins and tooltip wrap", () => {
    const help = read(pkgRoot, "src/components/help-link.css").replace(/\/\*[\s\S]*?\*\//g, "");
    const strip = (s) => s.replace(/\s+/g, " ");
    assert.match(strip(bare), /--feedback-link-target: 1\.5rem/);
    assert.match(strip(help), /--help-link-target: 1\.5rem/);
    for (const rule of [
      /margin-block: calc\(\(1em - var\(--(?:help|feedback)-link-target\)\) \/ 2\);/,
      /vertical-align: -0\.15em;/,
      /touch-action: manipulation;/,
      /max-inline-size: min\(16rem, calc\(100vw - 2rem\)\);/,
    ]) {
      assert.match(strip(help), rule, "help link");
      assert.match(strip(bare), rule, "feedback link");
    }
    // The glyph box: the help ring is 1.4em at 0.72em; the bubble's box is that, 1.008em.
    assert.match(help, /inline-size: 1\.4em;[\s\S]*font-size: 0\.72em;/);
    assert.match(bare, /--_glyph:\s*1\.008em;/);
  });

  it("names forced colours, reduced motion, the motion preference and capture mode; no filter, transform or animation", () => {
    assert.match(bare, /@media \(forced-colors: active\)\s*\{[\s\S]*forced-color-adjust:\s*none;[\s\S]*background-color:\s*LinkText;/);
    assert.match(bare, /@media \(prefers-reduced-motion: reduce\)/);
    assert.match(bare, /\[data-motion="reduce"\] a\.feedback-link/);
    assert.match(bare, /\[data-shot\] a\.feedback-link/);
    assert.match(bare, /@media \(hover: none\)/);
    assert.doesNotMatch(bare, /\b(filter|transform|animation|@keyframes)\b/);
  });

  it("says nothing of issues or tickets, and ships its words only in the markup", () => {
    assert.doesNotMatch(css, /\b(issue|ticket)s?\b/i);
    assert.doesNotMatch(bare, /content:\s*["'][^"']/, "no words in CSS content");
  });
});

describe("feedback link weight", () => {
  it("ships its stylesheet in at most 1.5 KB gzipped, minified", async (t) => {
    const { code } = await transform(css, { loader: "css", minify: true, logLevel: "silent" });
    const size = gzipSync(code).length;
    t.diagnostic(`components/feedback-link.css: ${size} bytes gzipped`);
    assert.ok(size <= 1536, `${size} bytes`);
  });

  it("ships its helper in at most 0.6 KB gzipped, bundled and minified", async (t) => {
    const out = await build({ entryPoints: [join(pkgRoot, "src/feedback-link.js")], bundle: true, minify: true, format: "esm", write: false, logLevel: "silent" });
    const size = gzipSync(out.outputFiles[0].contents).length;
    t.diagnostic(`feedback-link.js: ${size} bytes gzipped`);
    assert.ok(size <= 600, `${size} bytes`);
  });
});
