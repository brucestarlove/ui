// tooltip-placement.js outside a browser: what runs in node:test. Its
// behaviour is tested in Chromium and WebKit (test/browser/tooltip.spec.ts).
import assert from "node:assert/strict";
import { test } from "node:test";
import { HEADER_SELECTOR, setupTooltipPlacement } from "../src/tooltip-placement.js";

test("tooltip-placement is SSR-safe: without a DOM it does nothing and returns an undo", () => {
  assert.equal(typeof document, "undefined");
  for (const options of [undefined, {}, { insetTop: 64 }, { insetTop: () => 64, header: null }]) {
    const undo = setupTooltipPlacement(options);
    assert.equal(typeof undo, "function");
    assert.doesNotThrow(undo);
    assert.doesNotThrow(undo);
  }
  assert.equal(HEADER_SELECTOR, "header, .topbar");
});
