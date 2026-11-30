// Brand marks: the data, the lookup, the renderer, the generated CSS, the exports.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import * as data from "../src/brands-data.js";
import { BRANDS, brandForHost, brandForUrl, brandSvg } from "../src/brands.js";
import { brandIconCss, OUTPUT } from "../../../scripts/build-brand-icon-css.mjs";

const pkgRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const pkg = JSON.parse(readFileSync(join(pkgRoot, "package.json"), "utf8"));
const all = Object.values(data);

// SVG path data: commands and numbers only, starting with a moveto.
function parsesAsPath(d) {
  if (!/^[Mm]/.test(d)) return false;
  if (/[^MmLlHhVvCcSsQqTtAaZz0-9eE.,+\-\s]/.test(d)) return false;
  const args = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
  // Each command letter is followed by a whole number of argument groups.
  for (const [, cmd, rest] of d.matchAll(/([MmLlHhVvCcSsQqTtAaZz])([^MmLlHhVvCcSsQqTtAaZz]*)/g)) {
    const n = args[cmd.toUpperCase()];
    // Arc flags may be glued to the next number (`a1 1 0 00.5.5`): count them as numbers in the tokenizer below.
    const nums = cmd.toUpperCase() === "A" ? arcNumbers(rest) : rest.match(/[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/g) ?? [];
    if (n === 0 ? nums.length !== 0 : nums.length === 0 || nums.length % n !== 0) return false;
  }
  return true;
}
function arcNumbers(rest) {
  const out = [];
  let i = 0;
  const num = /^\s*,?\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/;
  while (i < rest.length) {
    const flag = out.length % 7 === 3 || out.length % 7 === 4;
    const m = flag ? /^\s*,?\s*([01])/.exec(rest.slice(i)) : num.exec(rest.slice(i));
    if (!m) break;
    out.push(m[1]);
    i += m[0].length;
  }
  return rest.slice(i).trim() === "" ? out : [];
}

describe("brand data", () => {
  it("carries the set, in named exports keyed by slug", () => {
    assert.equal(all.length, 42);
    for (const slug of ["github", "gitlab", "x", "bluesky", "mastodon", "youtube", "discord", "telegram", "steam", "googledrive", "googledocs", "stackoverflow", "wikipedia", "cardano"]) {
      assert.ok(data[slug], slug);
    }
    for (const [name, brand] of Object.entries(data)) assert.equal(brand.slug, name);
  });

  it("gives every brand a slug, a title, a path that parses and at least one host", () => {
    for (const b of all) {
      assert.match(b.slug, /^[a-z][a-z0-9]*$/, b.slug);
      assert.ok(typeof b.title === "string" && b.title.trim() !== "", `${b.slug} title`);
      assert.ok(b.path.length > 0 && parsesAsPath(b.path), `${b.slug} path`);
      assert.ok(Array.isArray(b.hosts) && b.hosts.length >= 1, `${b.slug} hosts`);
      for (const h of b.hosts) assert.match(h, /^[a-z0-9-]+(\.[a-z0-9-]+)+$/, `${b.slug} host ${h}`);
    }
  });

  it("the path check rejects what is not path data", () => {
    assert.equal(parsesAsPath("M1 2L3 4z"), true);
    assert.equal(parsesAsPath("M1 2L3z"), false); // an odd argument count
    assert.equal(parsesAsPath("L1 2"), false);
    assert.equal(parsesAsPath("M1 2<script>"), false);
    assert.equal(parsesAsPath(""), false);
  });

  it("lists no host twice, across brands or within one", () => {
    const hosts = all.flatMap((b) => b.hosts);
    assert.deepEqual(hosts.filter((h, i) => hosts.indexOf(h) !== i), []);
  });

  it("lists the hosts the brief names", () => {
    assert.deepEqual(data.x.hosts.sort(), ["twitter.com", "x.com"]);
    assert.deepEqual(data.telegram.hosts.sort(), ["t.me", "telegram.org"]);
    assert.deepEqual(data.discord.hosts.sort(), ["discord.com", "discord.gg"]);
    assert.deepEqual(data.steam.hosts.sort(), ["steamcommunity.com", "steampowered.com"]);
    assert.deepEqual(data.bluesky.hosts, ["bsky.app"]);
    assert.deepEqual(data.mastodon.hosts, ["mastodon.social"]);
    assert.deepEqual(data.googledrive.hosts, ["drive.google.com"]);
    assert.deepEqual(data.googledocs.hosts, ["docs.google.com"]);
    assert.deepEqual(data.npm.hosts, ["npmjs.com"]);
  });

  it("names its source and its owners in the header and in NOTICE", () => {
    const js = readFileSync(join(pkgRoot, "src/brands-data.js"), "utf8");
    const notice = readFileSync(join(pkgRoot, "src/NOTICE"), "utf8");
    for (const text of [js, notice]) {
      assert.match(text, /Simple Icons/);
      assert.match(text, /16\.39\.0/);
      assert.match(text, /CC0-1\.0/);
      assert.match(text, /belong to their owners|property of their owners/);
    }
  });

  it("ships NOTICE: src is in the package's files", () => {
    assert.ok(pkg.files.includes("src"));
  });
});

describe("brandForHost and brandForUrl", () => {
  it("BRANDS maps slugs to the data, and nothing inherited", () => {
    assert.equal(BRANDS.github, data.github);
    assert.equal(Object.keys(BRANDS).length, all.length);
    assert.equal(BRANDS.toString, undefined);
    assert.equal(BRANDS.__proto__, undefined);
  });

  it("answers every listed host with its brand, and its www and subdomain forms", () => {
    for (const b of all) {
      for (const h of b.hosts) {
        assert.equal(brandForHost(h), b.slug, h);
        assert.equal(brandForHost(`www.${h}`), b.slug, `www.${h}`);
        assert.equal(brandForHost(`deep.sub.${h}`), b.slug, `sub.${h}`);
        assert.equal(brandForUrl(`https://${h}/path?q=1#x`), b.slug, h);
      }
    }
  });

  it("lower-cases, and ignores a port and a trailing dot", () => {
    assert.equal(brandForHost("GitHub.COM"), "github");
    assert.equal(brandForHost("  github.com  "), "github");
    assert.equal(brandForHost("github.com:443"), "github");
    assert.equal(brandForHost("github.com."), "github");
    assert.equal(brandForUrl("HTTPS://WWW.GitHub.com/x"), "github");
    assert.equal(brandForUrl("http://gist.github.com/x/1"), "github");
    assert.equal(brandForUrl("https://old.reddit.com/r/x"), "reddit");
    assert.equal(brandForUrl("https://en.wikipedia.org/wiki/Star"), "wikipedia");
    assert.equal(brandForUrl("https://x.com/starscape"), "x");
    assert.equal(brandForUrl("https://twitter.com/starscape"), "x");
  });

  it("doesn't match a lookalike", () => {
    for (const host of [
      "github.com.evil.example", "notgithub.com", "githubx.com", "github.co", "evilgithub.com", "github-com.example",
      "x.com.example", "box.com", "t.me.example", "me", "com", "github", "google.com", "docs.google.org",
      "mastodon.example", "gıthub.com", "githuḃ.com", "github.com@evil.example", "evil.example/github.com", "evil.example#github.com",
      "git hub.com", "[::1]", "..", "github..com", ".github.com", "-", "",
    ]) {
      assert.equal(brandForHost(host), null, JSON.stringify(host));
    }
    for (const url of [
      "https://github.com.evil.example/", "https://notgithub.com/", "https://evil.example/github.com",
      "https://evil.example/?next=https://github.com", "https://github.com@evil.example/", "https://github.com:pw@evil.example/",
      "https://evil.example#github.com", "https://xn--gthub-sua.com/", "https://github.com%2eevil.example/",
    ]) {
      assert.equal(brandForUrl(url), null, url);
    }
    // The userinfo form that does end at the brand's host.
    assert.equal(brandForUrl("https://user:pw@github.com/x"), "github");
  });

  it("reads only http and https addresses", () => {
    for (const url of [
      "javascript:alert('github.com')", "data:text/html,github.com", "ftp://github.com/x", "mailto:a@github.com", "file:///github.com",
      "ws://github.com", "//github.com/x", "/github.com", "github.com/x", "github.com", "blob:https://github.com/uuid", "view-source:https://github.com",
    ]) {
      assert.equal(brandForUrl(url), null, url);
    }
  });

  it("answers null for anything that isn't a string, and never throws", () => {
    for (const v of [undefined, null, 0, 1n, true, {}, [], ["github.com"], () => "github.com", Symbol("x"), NaN, { toString: () => "github.com" }, { href: "https://github.com" }]) {
      assert.equal(brandForHost(v), null);
      assert.equal(brandForUrl(v), null);
    }
    for (const v of ["", " ", "http://", "https://[", "https://%", "http://exa mple.com", "\u0000", "https://\u0000github.com", "a".repeat(100000), "https://" + "a.".repeat(5000) + "com"]) {
      assert.equal(brandForHost(v), null);
      assert.equal(brandForUrl(v), null);
    }
    assert.equal(brandForUrl(new URL("https://github.com/x")), "github");
  });

  it("tabs and newlines inside the address are read the way a browser reads them", () => {
    assert.equal(brandForUrl("https://git\thub.com/"), "github");
    assert.equal(brandForUrl("https://github.com\n.evil.example/"), null);
  });

  it("makes no request and builds nothing until it is asked", () => {
    const src = readFileSync(join(pkgRoot, "src/brands.js"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    assert.doesNotMatch(src, /\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|document|window|navigator)\b/);
    assert.match(src, /let byHost;/);
  });
});

describe("brandSvg", () => {
  it("draws a 24 by 24 mark in the text's colour, hidden from screen readers", () => {
    const svg = brandSvg("github");
    assert.match(svg, /^<svg [^>]*viewBox="0 0 24 24"/);
    assert.match(svg, /fill="currentColor"/);
    assert.match(svg, /aria-hidden="true"/);
    assert.doesNotMatch(svg, /role=|<title>/);
    assert.ok(svg.includes(`<path d="${data.github.path}"/>`));
  });

  it("with a title it is an image with that name", () => {
    const svg = brandSvg("github", { title: "GitHub" });
    assert.match(svg, /role="img"/);
    assert.match(svg, /<title>GitHub<\/title>/);
    assert.doesNotMatch(svg, /aria-hidden/);
    assert.equal(brandSvg("github", { title: "" }), brandSvg("github"));
    assert.equal(brandSvg("github", { title: 5 }), brandSvg("github"));
  });

  it("escapes a hostile title", () => {
    const hostile = `</title><script>alert(1)</script><img src=x onerror="alert(2)"> & 'x'`;
    const svg = brandSvg("github", { title: hostile });
    // Five tags and no more: svg, title, its end, path, svg's end.
    assert.equal(svg.match(/</g).length, 5);
    assert.doesNotMatch(svg, /<script|<img|onerror="/);
    assert.equal(svg.match(/<title>/g).length, 1);
    assert.equal(svg.match(/<\/title>/g).length, 1);
    assert.match(svg, /<title>&lt;\/title&gt;&lt;script&gt;/);
    assert.match(svg, /&quot;alert\(2\)&quot;&gt; &amp; &#39;x&#39;<\/title>/);
  });

  it("answers an empty string for an unknown slug, and never throws", () => {
    for (const slug of ["nope", "", "__proto__", "constructor", "toString", "GitHub", "github ", undefined, null, 3, {}, ["github"]]) {
      assert.equal(brandSvg(slug), "", String(slug));
    }
    assert.equal(brandSvg("nope", { title: "x" }), "");
    assert.equal(brandSvg("github", null), brandSvg("github"));
  });

  it("every brand renders", () => {
    for (const b of all) assert.ok(brandSvg(b.slug).includes(b.path), b.slug);
  });
});

describe("brand-icon.css", () => {
  const css = readFileSync(OUTPUT, "utf8");

  it("equals what the generator produces now", () => {
    assert.equal(css, brandIconCss());
  });

  it("has a rule for every brand, with its path in the data URI", () => {
    for (const b of all) {
      const rule = new RegExp(`:where\\(\\.brand-icon\\[data-brand="${b.slug}"\\]\\) \\{\\n  --brand-icon-mask: url\\("data:image/svg\\+xml,([^"]+)"\\);`).exec(css);
      assert.ok(rule, b.slug);
      assert.ok(rule[1].includes(`d='${b.path}'`), `${b.slug} path`);
    }
  });

  it("is zero specificity, token-driven with fallbacks, and visible in forced colours", () => {
    const rest = css.replace(/\/\*[\s\S]*?\*\//g, "");
    // Every selector sits inside :where().
    for (const [, sel] of rest.matchAll(/^([^\n{}@][^{}]*)\{/gm)) assert.match(sel.trim(), /^:where\(.*\)$/s, sel);
    assert.match(rest, /inline-size: var\(--brand-icon-size, 1em\)/);
    assert.match(rest, /block-size: var\(--brand-icon-size, 1em\)/);
    assert.match(rest, /background-color: currentColor/);
    const forced = /@media \(forced-colors: active\) \{([\s\S]*)\}\s*$/.exec(rest)?.[1] ?? "";
    for (const colour of ["CanvasText", "LinkText", "ButtonText"]) assert.match(forced, new RegExp(`background-color: ${colour}`));
    assert.doesNotMatch(rest, /var\(--[\w-]+\)/, "every var() has a fallback");
    assert.doesNotMatch(rest, /animation|transition|transform|filter/);
  });

  it("is a component import of its own, outside the root", () => {
    assert.equal(pkg.exports["./components/brand-icon"], "./src/components/brand-icon.css");
    const index = readFileSync(join(pkgRoot, "src/index.css"), "utf8");
    assert.doesNotMatch(index.replace(/\/\*[\s\S]*?\*\//g, ""), /brand-icon/, "imported by the root");
    assert.match(index, /Not here: components\/brand-icon/, "says why it is left out");
  });
});

describe("brand exports", () => {
  it("resolve to files, with types", () => {
    for (const sub of ["./brands", "./brands-data"]) {
      const e = pkg.exports[sub];
      assert.ok(e?.types && e?.default, sub);
      for (const f of [e.types, e.default]) readFileSync(join(pkgRoot, f));
    }
  });

  it("declare every brand in the types", () => {
    const dts = readFileSync(join(pkgRoot, "src/brands-data.d.ts"), "utf8");
    for (const slug of Object.keys(data)) {
      assert.match(dts, new RegExp(`export const ${slug}: Brand`), slug);
      assert.match(dts, new RegExp(`\\| '${slug}'`), slug);
    }
    assert.equal([...dts.matchAll(/^export const /gm)].length, all.length);
  });
});
