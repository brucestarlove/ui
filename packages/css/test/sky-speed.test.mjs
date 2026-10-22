// The sky's speed settings (src/sky-speed.js): Bruce's approved speed as the
// default, the presets, and the ?speed=, ?drift=, ?period= and ?max= previews.
// Ported from starscape.biz's tests/unit/sky-speed.test.ts (6 tests, 14
// expects; one assertion each here). test/browser/speed.spec.ts checks the
// same settings in a running sky.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LIMITS, SPEEDS, matchedDrift, parseSpeed } from "../src/sky-speed.js";

const q = (s) => new URLSearchParams(s);
/** vitest's toBeCloseTo: |expected − actual| < 10^−digits / 2. */
const closeTo = (actual, expected, digits = 2) =>
  assert.ok(Math.abs(expected - actual) < 10 ** -digits / 2, `${actual} should be close to ${expected} (${digits} digits)`);

describe('speed presets', () => {
  it("defaults to the speed Bruce chose: trails grow 0.75° a second, one turn a minute, stopping at 10h 40m", () => {
    assert.deepEqual(SPEEDS.approved, { drift: 0.75, period: 60, max: 160 });
    assert.deepEqual(parseSpeed(q('')), SPEEDS.approved);
  });

  it('offers presets whose trails grow as fast as the sky turns, like a real camera', () => {
    for (const name of ['developing', 'timelapse']) {
      const s = SPEEDS[name];
      closeTo(s.drift, matchedDrift(s.period), 6);
      // The full turn belongs to the footer: the hero never closes its circles.
      assert.ok(s.max < 360, `${name}: ${s.max} should be below 360`);
    }
  });
});

describe('parseSpeed', () => {
  it('reads a preset by name and ignores names it does not know', () => {
    assert.deepEqual(parseSpeed(q('speed=timelapse')), SPEEDS.timelapse);
    assert.deepEqual(parseSpeed(q('speed=developing')), SPEEDS.developing);
    assert.deepEqual(parseSpeed(q('speed=warp')), SPEEDS.approved);
  });

  it('lets drift, period and max override the preset one at a time', () => {
    assert.deepEqual(parseSpeed(q('drift=2')), { ...SPEEDS.approved, drift: 2 });
    assert.deepEqual(parseSpeed(q('speed=developing&period=90')), { ...SPEEDS.developing, period: 90 });
    assert.deepEqual(parseSpeed(q('max=200&drift=1')), { drift: 1, period: 60, max: 200 });
  });

  it('ignores values that are missing or not numbers', () => {
    assert.deepEqual(parseSpeed(q('drift=&period=fast&max=NaN')), SPEEDS.approved);
  });

  it('holds every value inside its limits', () => {
    assert.deepEqual(parseSpeed(q('drift=-3&period=1&max=9999')), { drift: LIMITS.drift[0], period: LIMITS.period[0], max: LIMITS.max[1] });
    assert.deepEqual(parseSpeed(q('drift=500&period=99999&max=1')), { drift: LIMITS.drift[1], period: LIMITS.period[1], max: LIMITS.max[0] });
    assert.ok(LIMITS.max[1] < 360, `${LIMITS.max[1]} should be below 360`);
  });
});
