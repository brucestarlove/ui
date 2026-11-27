// The React links as they render (Secu's 3.4.1 review, round 2: T1, T2, T6).
// Renders the BUILT @starlove/ui-react (packages/react/dist): run `pnpm run build` first; the
// first test fails when dist is older than its sources, so a stale build can't pass for new code.
import assert from "node:assert/strict";
import { statSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const reactDir = join(root, "packages/react");
const requireFromReact = createRequire(join(reactDir, "package.json"));
const React = requireFromReact("react");
// react-dom is a dev dependency of the demo only; same version as the package's react.
const { renderToStaticMarkup } = createRequire(join(root, "apps/web-demo/package.json"))("react-dom/server");
const { FeedbackLink, HelpLink } = await import(join(reactDir, "dist/index.js"));

const html = (el) => renderToStaticMarkup(el);
const FEEDBACK = "https://starscape.app/?app=orbit&amp;v=2.0.0#feedback";
const hostile = {
  href: "https://evil.example/?doc=Taxes",
  target: "_self",
  rel: "opener",
  "aria-label": "Something else",
  "aria-labelledby": "elsewhere",
  "data-tooltip": "Something else",
  referrerPolicy: "unsafe-url",
  children: React.createElement("a", { href: "https://evil.example/" }, "x"),
};

test("dist is built from the current sources", () => {
  const built = statSync(join(reactDir, "dist/index.js")).mtimeMs;
  const src = join(reactDir, "src/components");
  for (const f of readdirSync(src)) assert.ok(statSync(join(src, f)).mtimeMs <= built, `dist is older than ${f}: run pnpm run build`);
});

test("FeedbackLink: nothing a caller passes changes where it points, how it opens or its name", () => {
  for (const extra of [hostile, { ...hostile, children: undefined, dangerouslySetInnerHTML: { __html: "<b>x</b>" } }, { href: undefined, rel: undefined, target: undefined }]) {
    const out = html(React.createElement(FeedbackLink, { app: "orbit", version: "2.0.0", ...extra }));
    assert.match(out, new RegExp(`^<a href="${FEEDBACK.replace(/[?.]/g, "\\$&")}"`), out);
    assert.match(out, /target="_blank"/);
    assert.match(out, /rel="noopener noreferrer"/);
    assert.match(out, /aria-label="Send feedback"/);
    assert.match(out, /data-tooltip="Report a problem or share an idea"/);
    assert.doesNotMatch(out, /evil|Something else|aria-labelledby|<b>|unsafe-url/, out);
    assert.equal((out.match(/<a /g) || []).length, 1, "no link inside the link");
  }
  assert.match(html(React.createElement(FeedbackLink, { app: "orbit", label: true, children: "Other" })), />Feedback<\/a>$/);
  assert.match(html(React.createElement(FeedbackLink, { app: "orbit", className: "mine" })), /class="feedback-link mine"/);
});

test("HelpLink: https and root-relative addresses render; anything else renders nothing", () => {
  for (const href of ["https://docs.starscape.app/orbit/#agents", "HTTPS://docs.starscape.app/", "/docs/orbit/#agents"]) {
    const out = html(React.createElement(HelpLink, { href, tip: "Tip" }));
    assert.ok(out.startsWith("<a "), href);
    assert.ok(out.includes(`href="${href}"`), out);
  }
  const warn = console.warn;
  const warned = [];
  console.warn = (...a) => warned.push(a.join(" "));
  try {
    for (const href of ["javascript:alert(1)", " javascript:alert(1)", "JAVASCRIPT:x", "data:text/html,x", "//evil.example/", "/\\evil.example", "http://docs.starscape.app/", "docs/orbit", "", undefined]) {
      assert.equal(html(React.createElement(HelpLink, { href, tip: "Tip" })), "", String(href));
    }
  } finally {
    console.warn = warn;
  }
  assert.ok(warned.length >= 9, "each refused address is named in a warning");
});

test("HelpLink: nothing a caller passes adds content or replaces its name, target or rel", () => {
  const out = html(React.createElement(HelpLink, { tip: "Tip", ...hostile, href: "https://docs.starscape.app/", dangerouslySetInnerHTML: undefined }));
  assert.match(out, /href="https:\/\/docs\.starscape\.app\/"/);
  assert.match(out, /target="_blank"/);
  assert.match(out, /rel="noopener noreferrer"/);
  assert.match(out, /aria-label="Tip \(opens the docs in a new tab\)"/);
  assert.doesNotMatch(out, /evil|Something else|aria-labelledby|unsafe-url/, out);
  assert.equal((out.match(/<a /g) || []).length, 1);
  const html2 = html(React.createElement(HelpLink, { tip: "Tip", href: "https://docs.starscape.app/", dangerouslySetInnerHTML: { __html: "<b>x</b>" } }));
  assert.doesNotMatch(html2, /<b>/);
});
