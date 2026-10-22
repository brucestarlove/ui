// The sky's pure maths (src/sky-math.js): exposure time, the wordmark's lines,
// the trail canvas's reach, the scroll targets, the development and how much
// trail each frame draws. Ported from starscape.biz's tests/unit/sky-math.test.ts
// (19 tests, 47 expects; each expect is one assertion here, toBeCloseTo through
// closeTo, which keeps vitest's rule). Its Playwright specs are ported too:
// test/browser/sky.spec.ts and speed.spec.ts.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  clamp,
  degreesPerPixel,
  develop,
  ease,
  exposureMinutes,
  exposureText,
  footerTarget,
  heroTarget,
  mulberry32,
  nextExposure,
  reach,
  stepFrames,
  wordmarkLines,
} from "../src/sky-math.js";

/** vitest's toBeCloseTo: |expected − actual| < 10^−digits / 2. */
const closeTo = (actual, expected, digits = 2) =>
  assert.ok(Math.abs(expected - actual) < 10 ** -digits / 2, `${actual} should be close to ${expected} (${digits} digits)`);

describe('exposure time (15° of trail is one hour)', () => {
  it('counts four minutes a degree, which the sky reports on its section', () => {
    assert.equal(exposureMinutes(24), 96);
    assert.equal(exposureMinutes(60), 240);
    assert.equal(exposureMinutes(359.9), 1440);
  });

  it('writes hours and minutes for the speed panel', () => {
    assert.equal(exposureText(5), '0h 20m');
    assert.equal(exposureText(24), '1h 36m');
    assert.equal(exposureText(60), '4h 00m');
    assert.equal(exposureText(152), '10h 08m');
  });
});

describe('wordmarkLines', () => {
  it('sets STARSCAPE on one line, or STAR over SCAPE when the slot is narrower than 560px', () => {
    assert.deepEqual(wordmarkLines(1376), ['STARSCAPE']);
    assert.deepEqual(wordmarkLines(560), ['STARSCAPE']);
    assert.deepEqual(wordmarkLines(559), ['STAR', 'SCAPE']);
  });
});

describe('reach', () => {
  it('is the distance from the pole to the farthest corner, plus a margin', () => {
    assert.equal(reach(1440, 900, 720, 300), Math.ceil(Math.hypot(720, 600)) + 4);
    assert.equal(reach(390, 844, 195, 200), Math.ceil(Math.hypot(195, 644)) + 4);
  });
});

describe('scroll collects light', () => {
  it('opens the hero at 12° and reaches 152° as the hero leaves the screen', () => {
    assert.equal(heroTarget(0, 900), 12);
    assert.equal(heroTarget(900 * 0.95, 900), 152);
    assert.equal(heroTarget(5000, 900), 152);
    closeTo(heroTarget(900 * 0.475, 900), 82, 5);
  });

  it('completes the footer from 150° to one full turn as it arrives', () => {
    assert.equal(footerTarget(900, 1200, 900), 150);
    assert.equal(footerTarget(-500, 1200, 900), 360);
  });

  it('eases in and out, clamped to 0..1', () => {
    assert.equal(ease(0), 0);
    assert.equal(ease(0.5), 0.5);
    assert.equal(ease(1), 1);
    assert.equal(clamp(2, 0, 1), 1);
  });
});

describe('the exposure develops while you watch', () => {
  it('gains drift degrees a second, up to its limit', () => {
    closeTo(develop(12, 0.5, 1000, 160), 12.5, 9);
    closeTo(develop(12, 6, 1000 / 60, 300), 12.1, 9);
    assert.equal(develop(299, 6, 1000, 300), 300);
  });

  it('counts at most one second per frame, so a stalled frame or a returning tab cannot leap', () => {
    assert.equal(develop(12, 6, 5000, 300), 18);
  });

  it('never takes back light it has collected', () => {
    assert.equal(develop(200, 1, 16, 160), 200);
    assert.equal(develop(40, 0, 1000, 160), 40);
  });

  it('measures a pixel at the rim in degrees', () => {
    closeTo(degreesPerPixel(180 / Math.PI), 1, 9);
    closeTo(degreesPerPixel(941), 0.0609, 4);
  });
});

describe('nextExposure: how much new trail to draw this frame', () => {
  const base = { still: false, developing: false, minStep: 0.06, frames: 1 };

  it('draws nothing when the trails have caught up', () => {
    assert.equal(nextExposure(40, 40, base), null);
    assert.equal(nextExposure(40, 40.005, base), null);
  });

  it('draws all of it at once in a still sky (capture mode, reduced motion)', () => {
    assert.equal(nextExposure(0, 24, { ...base, still: true }), 24);
  });

  it('eases toward a far target a few degrees a frame, and takes bigger steps on slow devices', () => {
    assert.equal(nextExposure(0, 152, base), 5);
    assert.equal(nextExposure(0, 152, { ...base, frames: 15 }), 75);
    closeTo(nextExposure(10, 11, base), 10.4, 9);
  });

  it('while developing, waits for a sliver worth a pixel at the rim, then draws it whole', () => {
    const developing = { ...base, developing: true };
    assert.equal(nextExposure(40, 40.03, developing), null);
    closeTo(nextExposure(40, 40.07, developing), 40.07, 9);
  });

  it('finishes a small remainder once the development has stopped', () => {
    assert.equal(nextExposure(159.97, 160, base), 160);
  });
});

describe('stepFrames: how many 60 fps frames a step stands for', () => {
  it('counts the time since the last frame, from one frame up to fifteen', () => {
    closeTo(stepFrames(1000 / 60, false), 1, 9);
    closeTo(stepFrames(100, false), 6, 9);
    assert.equal(stepFrames(5, false), 1);
    assert.equal(stepFrames(1000, false), 15);
  });

  it('counts one frame after the loop slept between slivers, so a scroll that wakes it still eases', () => {
    assert.equal(stepFrames(122, true), 1);
  });
});

describe('mulberry32', () => {
  it('gives the same stars for the same seed, and different ones for another', () => {
    const a = mulberry32(0x5ca1ab1e);
    const b = mulberry32(0x5ca1ab1e);
    const c = mulberry32(0x0b5e7);
    const first = [a(), a(), a()];
    assert.deepEqual([b(), b(), b()], first);
    assert.notEqual(c(), first[0]);
    assert.equal(first.every((v) => v >= 0 && v < 1), true);
  });
});
