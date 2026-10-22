// copy.js without a DOM (server rendering): importing it and calling
// initCopy must be safe. Its DOM behaviour is in test/browser/copy.spec.ts.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { COPIED_MS, initCopy, LABELS, SPEAK_MS } from "../src/copy.js";

describe("copy without a DOM (server rendering)", () => {
  it("does nothing and hands back a teardown that does nothing", () => {
    assert.equal(typeof document, "undefined");
    const undo = initCopy();
    assert.equal(typeof undo, "function");
    undo();
  });
});

describe("copy's words", () => {
  it("name what was copied when the button says, and fall back to 'the text'", () => {
    assert.equal(LABELS.copied, "Copied");
    assert.equal(LABELS.done("the install command"), "Copied the install command.");
    assert.equal(LABELS.done(""), "Copied.");
    assert.equal(LABELS.selected("the install command"), "Selected the install command. Press Ctrl+C or Cmd+C to copy it.");
    assert.equal(LABELS.selected(""), "Selected the text. Press Ctrl+C or Cmd+C to copy it.");
    assert.equal(LABELS.failed(""), "Couldn't copy the text.");
    assert.equal(COPIED_MS, 2000);
    assert.equal(SPEAK_MS, 100);
  });
});
