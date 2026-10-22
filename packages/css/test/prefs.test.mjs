// Preferences' pure rule (initialPrefs in src/prefs.js) and theme-init.js,
// which must apply exactly that rule before first paint: the second is ES5
// with no imports, so a test holds the two together across every combination
// of preview parameter, saved choice and markup default. The DOM behaviour is
// in test/browser/prefs.spec.ts.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import vm from "node:vm";
import { transformSync } from "esbuild";
import {
  capture,
  initialPrefs,
  initPrefs,
  motionMode,
  MOTION_KEY,
  reducedMotion,
  resolvedTheme,
  setMotion,
  setTheme,
  THEME_KEY,
  themeMode,
} from "../src/prefs.js";

const THEME_INIT = readFileSync(new URL("../src/theme-init.js", import.meta.url), "utf8");

/** Runs theme-init.js against a fake page: returns <html>'s attributes and the theme-color meta's content. */
function runThemeInit({ search = "", stored = {}, markup = {}, osDark = false, storage = true, media = "normal" } = {}) {
  const attrs = new Map(Object.entries(markup));
  const meta = new Map([["content", "#000"], ["data-light", "#light"], ["data-dark", "#dark"]]);
  const el = (map) => ({
    getAttribute: (k) => (map.has(k) ? map.get(k) : null),
    setAttribute: (k, v) => map.set(k, String(v)),
    removeAttribute: (k) => map.delete(k),
  });
  const page = {
    document: {
      documentElement: el(attrs),
      querySelector: (s) => (s === 'meta[name="theme-color"][data-light][data-dark]' ? el(meta) : null),
    },
    localStorage: {
      getItem: (k) => {
        if (!storage) throw new Error("SecurityError");
        return Object.hasOwn(stored, k) ? stored[k] : null;
      },
    },
    location: { search },
    URLSearchParams,
    matchMedia:
      media === "null" ? () => null
      : media === "throw" ? () => { throw new Error("matchMedia is broken"); }
      : (q) => ({ matches: osDark && q === "(prefers-color-scheme: dark)" }),
  };
  page.window = page;
  vm.runInNewContext(THEME_INIT, page);
  return { attrs: Object.fromEntries(attrs), meta: meta.get("content") };
}

describe("initialPrefs", () => {
  it("lets a preview parameter win, then the saved choice, then nothing", () => {
    assert.deepEqual(initialPrefs("?theme=dark", { [THEME_KEY]: "light" }), { theme: "dark", motion: null, shot: false });
    assert.deepEqual(initialPrefs("", { [THEME_KEY]: "light", [MOTION_KEY]: "reduce" }), { theme: "light", motion: "reduce", shot: false });
    assert.deepEqual(initialPrefs("", {}), { theme: null, motion: null, shot: false });
  });

  it("ignores words it doesn't know, in the URL and in storage", () => {
    assert.deepEqual(initialPrefs("?theme=night&motion=fast", { [THEME_KEY]: "day" }), { theme: null, motion: null, shot: false });
    assert.equal(initialPrefs("?theme=night", { [THEME_KEY]: "dark" }).theme, "dark");
  });

  it("knows system as a choice, and ?shot in any form", () => {
    assert.equal(initialPrefs("?theme=system", { [THEME_KEY]: "dark" }).theme, "system");
    assert.equal(initialPrefs("?shot", {}).shot, true);
    assert.equal(initialPrefs("?shot=1&x", {}).shot, true);
    assert.equal(initialPrefs("?shots", {}).shot, false);
  });
});

describe("theme-init.js", () => {
  it("applies what initialPrefs says, for every combination of preview, saved choice and markup", () => {
    const searches = ["", "?theme=dark", "?theme=light", "?theme=system", "?theme=night", "?motion=reduce", "?motion=full", "?motion=system", "?motion=fast", "?shot", "?theme=light&motion=reduce&shot", "?shot=1&theme=dark"];
    const themes = [undefined, "light", "dark", "system", "night"];
    const motions = [undefined, "reduce", "full", "system", "bogus"];
    const markups = [{}, { "data-theme": "dark" }, { "data-motion": "reduce" }, { "data-theme": "light", "data-motion": "full" }];
    let cases = 0;
    for (const search of searches) for (const t of themes) for (const m of motions) for (const markup of markups) {
      const stored = {};
      if (t) stored[THEME_KEY] = t;
      if (m) stored[MOTION_KEY] = m;
      const want = initialPrefs(search, stored);
      const expected = { ...markup, "data-js": "" };
      for (const [name, value] of [["data-theme", want.theme], ["data-motion", want.motion]]) {
        if (value === "system") delete expected[name];
        else if (value) expected[name] = value;
      }
      if (want.shot) expected["data-shot"] = "";
      assert.deepEqual(runThemeInit({ search, stored, markup }).attrs, expected, `${search} | ${t} | ${m} | ${JSON.stringify(markup)}`);
      cases++;
    }
    assert.equal(cases, 12 * 5 * 5 * 4);
  });

  it("keeps the markup's choice when storage is blocked, and still reads previews", () => {
    assert.deepEqual(runThemeInit({ storage: false, markup: { "data-theme": "dark" } }).attrs, { "data-theme": "dark", "data-js": "" });
    assert.equal(runThemeInit({ storage: false, search: "?theme=light" }).attrs["data-theme"], "light");
  });

  it("sets the theme-color meta to the theme in effect, the OS's when nothing is chosen", () => {
    assert.equal(runThemeInit({ osDark: true }).meta, "#dark");
    assert.equal(runThemeInit({ osDark: false }).meta, "#light");
    assert.equal(runThemeInit({ osDark: true, stored: { [THEME_KEY]: "light" } }).meta, "#light");
    assert.equal(runThemeInit({ osDark: false, markup: { "data-theme": "dark" } }).meta, "#dark");
  });

  it("stays ES5, so it runs anywhere before anything else", () => {
    assert.doesNotThrow(() => transformSync(THEME_INIT, { target: "es5", loader: "js" }));
    assert.doesNotMatch(THEME_INIT, /\b(import|export)\b/);
  });

  it("never throws when matchMedia returns null or throws: the choice still applies, and the meta reads light", () => {
    // Secu's review of 3.4.0: a throw here leaves the page without its theme.
    for (const media of ["null", "throw"]) {
      let out;
      assert.doesNotThrow(() => (out = runThemeInit({ media })), media);
      assert.equal(out.meta, "#light", media);
      out = runThemeInit({ media, stored: { [THEME_KEY]: "dark" } });
      assert.equal(out.attrs["data-theme"], "dark", media);
      assert.equal(out.meta, "#dark", media);
    }
  });
});

describe("prefs without a DOM (server rendering)", () => {
  it("reads the defaults and writes nothing", () => {
    assert.equal(typeof document, "undefined");
    assert.equal(themeMode(), "system");
    assert.equal(resolvedTheme(), "light");
    assert.equal(motionMode(), "system");
    assert.equal(reducedMotion(), false);
    assert.equal(capture(), false);
    assert.doesNotThrow(() => setTheme("dark"));
    assert.doesNotThrow(() => setMotion("reduce"));
    const undo = initPrefs();
    assert.equal(typeof undo, "function");
    assert.doesNotThrow(undo);
  });
});
