// Preferences' one-time move from an app's old keys (initPrefs({ legacy })),
// and initPrefs on a page whose matchMedia misbehaves. Secu's review of 3.4.0
// (2026-10-22): the move forgot the old key before reading its value, so a
// value its spec couldn't map was deleted, never moved; a choice lost for good.
// Each case loads a fresh copy of prefs.js against a fake page.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

let fresh = 0;

/** A fake page for prefs.js: storage, <html>'s attributes, and a matchMedia of your choosing. */
async function page({ store = {}, media = "normal", setItem } = {}) {
  const attrs = new Map();
  globalThis.document = {
    documentElement: {
      getAttribute: (k) => (attrs.has(k) ? attrs.get(k) : null),
      setAttribute: (k, v) => attrs.set(k, String(v)),
      removeAttribute: (k) => attrs.delete(k),
      hasAttribute: (k) => attrs.has(k),
    },
    querySelectorAll: () => [],
    querySelector: () => null,
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
  };
  globalThis.localStorage = {
    getItem: (k) => (Object.hasOwn(store, k) ? store[k] : null),
    setItem: setItem ?? ((k, v) => (store[k] = String(v))),
    removeItem: (k) => delete store[k],
  };
  globalThis.location = { search: "" };
  globalThis.matchMedia =
    media === "null" ? () => null
    : media === "throw" ? () => { throw new Error("matchMedia is broken"); }
    : () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  globalThis.addEventListener = () => {};
  globalThis.removeEventListener = () => {};
  const prefs = await import(`../src/prefs.js?case=${fresh++}`);
  return { prefs, store, attrs };
}

describe("initPrefs({ legacy }): an app's old saved choice moves once", () => {
  it("leaves a value its spec can't read where it is, for a corrected spec to move later", async () => {
    // Orbit stores reduced motion as "true"/"false": a key-only spec can't read it.
    const orbit = await page({ store: { mab_reduce_motion: "true" } });
    orbit.prefs.initPrefs({ legacy: { motion: "mab_reduce_motion" } })();
    assert.deepEqual(orbit.store, { mab_reduce_motion: "true" });
    assert.equal(orbit.attrs.get("data-motion"), undefined);
    // starscape.biz stores night/day: without its map, nothing moves and nothing is lost.
    const biz = await page({ store: { "ss-theme": "night" } });
    biz.prefs.initPrefs({ legacy: { theme: "ss-theme" } })();
    assert.deepEqual(biz.store, { "ss-theme": "night" });
  });

  it("moves a value its map can read, then forgets the old key", async () => {
    const orbit = await page({ store: { mab_reduce_motion: "true" } });
    orbit.prefs.initPrefs({ legacy: { motion: { key: "mab_reduce_motion", map: { true: "reduce", false: "full" } } } })();
    assert.deepEqual(orbit.store, { "starscape-motion": "reduce" });
    assert.equal(orbit.attrs.get("data-motion"), "reduce");
    const biz = await page({ store: { "ss-theme": "night" } });
    biz.prefs.initPrefs({ legacy: { theme: { key: "ss-theme", map: { night: "dark", day: "light" } } } })();
    assert.deepEqual(biz.store, { "starscape-theme": "dark" });
    assert.equal(biz.attrs.get("data-theme"), "dark");
  });

  it("lets a newer choice win, and forgets the old key", async () => {
    const { prefs, store } = await page({ store: { mab_theme: "light", "starscape-theme": "dark" } });
    prefs.initPrefs({ legacy: { theme: "mab_theme" } })();
    assert.deepEqual(store, { "starscape-theme": "dark" });
  });

  it("takes map: null as no map", async () => {
    const { prefs, store } = await page({ store: { mab_theme: "dark" } });
    assert.doesNotThrow(() => prefs.initPrefs({ legacy: { theme: { key: "mab_theme", map: null } } })());
    assert.deepEqual(store, { "starscape-theme": "dark" });
  });

  it("keeps the old key when the new one doesn't stick (storage full or blocked for writes)", async () => {
    const { prefs, store } = await page({
      store: { mab_theme: "dark" },
      setItem: () => { throw new Error("QuotaExceededError"); },
    });
    prefs.initPrefs({ legacy: { theme: "mab_theme" } })();
    assert.deepEqual(store, { mab_theme: "dark" });
  });
});

describe("initPrefs on a page whose matchMedia misbehaves", () => {
  for (const media of ["null", "throw"]) {
    it(`starts when matchMedia ${media === "null" ? "returns null" : "throws"}, reading the OS as light with full motion`, async () => {
      const { prefs } = await page({ media });
      let undo;
      assert.doesNotThrow(() => (undo = prefs.initPrefs()));
      assert.equal(prefs.resolvedTheme(), "light");
      assert.equal(prefs.reducedMotion(), false);
      assert.doesNotThrow(undo);
    });
  }
});
