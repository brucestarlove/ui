// The star chart's browser module (src/star-chart.js), the parts that need no
// browser: the tooltip's placement geometry, ported from starscape.biz's
// tests/unit/tip-place.test.ts (its 9 tests, 12 assertions, unchanged).
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { placeTip } from "../src/star-chart.js";

/** A 1000 × 640 frame, all on screen, a 300 × 120 tooltip and 20px hit areas. */
const layout = (over) => ({
  star: [500, 300],
  others: [],
  reach: 20,
  size: [300, 120],
  frame: [1000, 640],
  view: { top: -1000, bottom: 2000 },
  gap: 18,
  ...over,
});

describe('placeTip', () => {
  it('opens below and to the right of the star when nothing is in the way, as in the concept', () => {
    assert.deepEqual(placeTip(layout({})), [518, 318]);
  });

  it('moves to another side rather than cover a star', () => {
    // Below-right would sit over the star at 600,380.
    assert.deepEqual(placeTip(layout({ others: [[600, 380]] })), [182, 318]);
  });

  it('counts a star as covered when the tooltip reaches its hit area, not only its centre', () => {
    // 506,380 sits 12px left of below-right's box: outside it, but inside the 20px reach.
    assert.deepEqual(placeTip(layout({ others: [[506, 380]] })), [182, 318]);
  });

  it("doesn't count its own star against a side pushed against the frame's edge", () => {
    // Near the left edge, below-left is pushed to x 0, right under its own star:
    // that's harmless. Below-right covers the star at 380,200, so below-left wins.
    assert.deepEqual(placeTip(layout({ star: [100, 100], others: [[380, 200]] })), [0, 118]);
  });

  it("flips to the star's left near the frame's right edge, as the concept does", () => {
    assert.deepEqual(placeTip(layout({ star: [950, 200] })), [632, 218]);
  });

  it('pushes a tooltip in from the edge when every other side is worse', () => {
    // Near the left edge the left sides must be pushed in, and below right covers
    // the star at 200,360. Above right is free and unpushed, so it wins.
    assert.deepEqual(placeTip(layout({ star: [120, 300], others: [[200, 360]] })), [138, 162]);
    // In a frame too narrow for either side, it sits flush with the edge.
    assert.deepEqual(placeTip(layout({ star: [150, 300], frame: [320, 640], size: [256, 120] })), [64, 318]);
  });

  it('keeps the tooltip on screen and clear of the header before anything else', () => {
    // The view ends at 600, so both lower sides would hang off the screen.
    assert.deepEqual(placeTip(layout({ star: [500, 560], view: { top: 0, bottom: 600 } })), [518, 422]);
    // Even when the only sides on screen cover a star each.
    assert.deepEqual(placeTip(layout({ star: [500, 560], view: { top: 0, bottom: 600 }, others: [[600, 480], [400, 480]] })), [518, 422]);
    // Under a header that ends at 90, the upper sides are hidden: open below.
    assert.deepEqual(placeTip(layout({ star: [500, 150], view: { top: 90, bottom: 2000 }, others: [[600, 230]] })), [182, 168]);
  });

  it("doesn't let a fraction of a pixel under the header outweigh a covered star", () => {
    // The upper sides start at 162, a third of a pixel under a header ending at
    // 162.33; both lower sides cover a star. Above right still wins.
    assert.deepEqual(placeTip(layout({ view: { top: 162.33, bottom: 2000 }, others: [[600, 380], [400, 380]] })), [518, 162]);
  });

  it('prefers a side that stays inside the frame when coverage is equal', () => {
    // Below would run 38px past the frame's foot; above fits.
    assert.deepEqual(placeTip(layout({ star: [500, 540] })), [518, 402]);
  });
});
