// initReveal's teardown, with a fake page and a stand-in IntersectionObserver.
// Secu's review of 3.4.0: an undo that wasn't the last returned before it
// unobserved its own elements, so in a single-page app the observer kept
// detached nodes alive until the last caller left. The DOM behaviour is in
// test/browser (smoke and capture mode).
import assert from "node:assert/strict";
import { describe, it } from "node:test";

const observed = new Set();
let disconnected = 0;
globalThis.IntersectionObserver = class {
  observe(el) { observed.add(el); }
  unobserve(el) { observed.delete(el); }
  disconnect() { observed.clear(); disconnected++; }
};
const el = () => {
  const attrs = new Map();
  return {
    setAttribute: (k, v) => attrs.set(k, String(v)),
    hasAttribute: (k) => attrs.has(k),
    removeAttribute: (k) => attrs.delete(k),
    getAttribute: (k) => (attrs.has(k) ? attrs.get(k) : null),
  };
};
const html = el();
const all = [];
globalThis.document = {
  documentElement: html,
  querySelectorAll: () => all,
  addEventListener() {},
  removeEventListener() {},
};
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
globalThis.location = { search: "" };
globalThis.addEventListener = () => {};
globalThis.removeEventListener = () => {};

const { initReveal } = await import("../src/reveal.js");

describe("initReveal's undo", () => {
  it("lets go of its own elements even when another caller still watches, and reveals them", () => {
    const a = [el(), el()];
    const b = [el()];
    all.push(...a, ...b);
    const undoA = initReveal({ root: { querySelectorAll: () => a } });
    const undoB = initReveal({ root: { querySelectorAll: () => b } });
    assert.equal(observed.size, 3);
    undoA();
    assert.deepEqual([...observed], b, "only the other caller's elements are still observed");
    for (const x of a) assert.ok(x.hasAttribute("data-revealed"), "an undone element shows");
    assert.equal(disconnected, 0);
    undoA(); // twice is harmless
    assert.deepEqual([...observed], b);
    undoB();
    assert.equal(observed.size, 0);
    assert.equal(disconnected, 1);
    assert.equal(html.hasAttribute("data-reveal-on"), false);
  });
});
