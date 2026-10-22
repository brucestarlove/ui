// scroll-aware.js outside a browser: what runs in node:test. Its behaviour is
// tested in Chromium and WebKit (test/browser/scroll-aware.spec.ts).
import assert from "node:assert/strict";
import { test } from "node:test";
import { setupScrollAware } from "../src/scroll-aware.js";

test("scroll-aware is SSR-safe: without a DOM it does nothing and returns an undo", () => {
  assert.equal(typeof window, "undefined");
  for (const options of [undefined, {}, { threshold: 24, attribute: "data-elevated" }, { threshold: Infinity }]) {
    const undo = setupScrollAware(options);
    assert.equal(typeof undo, "function");
    assert.doesNotThrow(undo);
    assert.doesNotThrow(undo);
  }
});
