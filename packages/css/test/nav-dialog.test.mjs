// nav-dialog.js outside a browser: what runs in node:test. Its behaviour is
// tested in Chromium and WebKit (test/browser/nav-dialog.spec.ts).
import assert from "node:assert/strict";
import { test } from "node:test";
import { initNavDialogs, supportsDialog } from "../src/nav-dialog.js";

test("nav-dialog is SSR-safe: without a DOM it does nothing and returns a teardown", () => {
  assert.equal(typeof document, "undefined");
  const undo = initNavDialogs();
  assert.equal(typeof undo, "function");
  assert.doesNotThrow(undo);
  assert.doesNotThrow(() => initNavDialogs(null, { closeMedia: "(min-width: 901px)" })());
});

test("nav-dialog needs a dialog element with showModal, or the page keeps its link to the site map", () => {
  assert.equal(supportsDialog({}), false);
  assert.equal(supportsDialog({ HTMLDialogElement: {} }), false);
  assert.equal(supportsDialog({ HTMLDialogElement: function D() {} }), false);
  function Dialog() {}
  Dialog.prototype.showModal = () => {};
  assert.equal(supportsDialog({ HTMLDialogElement: Dialog }), true);
});
