// The gallery's pure logic (src/gallery.js, src/gallery-plan.js): stepping,
// the srcset choice, the image's box in each mode, swipes, and the build-time
// size plan. Ported with the kit from starscape.biz (tests/unit/gallery.test.ts),
// whose Playwright suite covers the lightbox in Chromium and WebKit.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canFill, dimension, fitBox, parseSrcset, pickSource, position, step, supportsDialog, swipe } from "../src/gallery.js";
import { fullWidths, thumbPlan } from "../src/gallery-plan.js";

describe('step', () => {
  it('moves one image either way', () => {
    assert.equal(step(2, 1, 5), 3);
    assert.equal(step(2, -1, 5), 1);
  });

  it('wraps from the last image to the first and back', () => {
    assert.equal(step(4, 1, 5), 0);
    assert.equal(step(0, -1, 5), 4);
  });

  it('stays put in a gallery of one', () => {
    assert.equal(step(0, 1, 1), 0);
    assert.equal(step(0, -1, 1), 0);
  });
});

describe('position', () => {
  it('counts from one, for the screen reader', () => {
    assert.equal(position(2, 8), 'Image 3 of 8');
  });
});

describe('parseSrcset', () => {
  it('reads width descriptors, smallest first', () => {
    assert.deepEqual(parseSrcset('/b.webp 1600w, /a.webp 960w,/c.webp 2400w'), [
      { url: '/a.webp', w: 960 },
      { url: '/b.webp', w: 1600 },
      { url: '/c.webp', w: 2400 },
    ]);
  });

  it('tolerates extra whitespace and skips entries without a width', () => {
    assert.deepEqual(parseSrcset('  /a.webp   960w ,\n /x.webp 2x, /y.webp , '), [{ url: '/a.webp', w: 960 }]);
  });

  it('reads URLs the way the HTML standard does, commas and all (review, round 9)', () => {
    // A URL runs to whitespace, so commas inside it stay: CDNs put them in paths.
    assert.deepEqual(parseSrcset('https://res.cloudinary.com/x/image/upload/w_960,c_fill/a.jpg 960w, https://res.cloudinary.com/x/image/upload/w_1600,c_fill/a.jpg 1600w'), [
      { url: 'https://res.cloudinary.com/x/image/upload/w_960,c_fill/a.jpg', w: 960 },
      { url: 'https://res.cloudinary.com/x/image/upload/w_1600,c_fill/a.jpg', w: 1600 },
    ]);
    assert.deepEqual(parseSrcset('/a,b.webp 300w'), [{ url: '/a,b.webp', w: 300 }]);
    assert.deepEqual(parseSrcset('data:image/png;base64,iVBORw0KGgo= 10w'), [{ url: 'data:image/png;base64,iVBORw0KGgo=', w: 10 }]);
    // Commas between candidates, with or without spaces, and trailing ones on a URL.
    assert.deepEqual(parseSrcset('/a.webp 100w,/b.webp 200w'), [{ url: '/a.webp', w: 100 }, { url: '/b.webp', w: 200 }]);
    assert.deepEqual(parseSrcset('/a.webp,, /b.webp 200w'), [{ url: '/b.webp', w: 200 }]);
  });

  it('keeps a candidate only with exactly one width above zero', () => {
    assert.deepEqual(parseSrcset('/a.webp 0w, /b.webp 960w 2x, /c.webp 2x, /d.webp 1.5w, /e.webp 320w'), [{ url: '/e.webp', w: 320 }]);
  });

  it('is empty for nothing', () => {
    assert.deepEqual(parseSrcset(''), []);
    assert.deepEqual(parseSrcset(undefined), []);
  });
});

describe('pickSource', () => {
  const set = parseSrcset('/a 960w, /b 1600w, /c 2400w');

  it('takes the smallest candidate at least as wide as the image is drawn', () => {
    assert.equal(pickSource(set, 900)?.url, '/a');
    assert.equal(pickSource(set, 960)?.url, '/a');
    assert.equal(pickSource(set, 961)?.url, '/b');
    assert.equal(pickSource(set, 2000)?.url, '/c');
  });

  it('takes the largest when none is wide enough', () => {
    assert.equal(pickSource(set, 5120)?.url, '/c');
  });

  it('has nothing to pick from an empty set', () => {
    assert.equal(pickSource([], 800), null);
  });
});

describe('fitBox', () => {
  it('fits a wide image to the stage width', () => {
    assert.deepEqual(fitBox(2400, 1200, 1200, 800, false), { width: 1200, height: 600 });
  });

  it('fits a tall image to the stage height', () => {
    assert.deepEqual(fitBox(1440, 6000, 1200, 800, false), { width: 192, height: 800 });
  });

  it('never draws an image larger than it is', () => {
    assert.deepEqual(fitBox(390, 844, 1600, 1000, false), { width: 390, height: 844 });
  });

  it('fills the stage width in fill mode, up to the image width', () => {
    assert.deepEqual(fitBox(1440, 6000, 1200, 800, true), { width: 1200, height: 5000 });
    assert.deepEqual(fitBox(1440, 6000, 2400, 1300, true), { width: 1440, height: 6000 });
  });

  it('rounds to whole pixels', () => {
    assert.deepEqual(fitBox(1000, 333, 500, 900, false), { width: 500, height: 167 });
  });
});

describe('canFill', () => {
  it('offers fill width for a tall page that fit-to-screen shrinks a lot', () => {
    assert.equal(canFill(1440, 6000, 1200, 800), true);
  });

  it('offers nothing for a wide image, which already fills the width', () => {
    assert.equal(canFill(1832, 938, 1200, 800), false);
    assert.equal(canFill(3200, 900, 320, 500), false);
  });

  it('offers nothing when the gain is small, as for a phone shot on a desktop', () => {
    assert.equal(canFill(390, 844, 1400, 800), false);
  });

  it('offers fill width for a phone shot on a phone', () => {
    assert.equal(canFill(390, 844, 390, 560), true);
  });
});

describe('swipe', () => {
  it('a long swipe to the left goes to the next image, to the right the previous one', () => {
    assert.equal(swipe(-80, 6, 400), 1);
    assert.equal(swipe(80, -6, 400), -1);
  });

  it('a short quick flick counts', () => {
    assert.equal(swipe(-30, 2, 50), 1);
  });

  it('a short slow drag does not', () => {
    assert.equal(swipe(-30, 2, 400), 0);
  });

  it('a mostly vertical drag is a scroll, not a swipe', () => {
    assert.equal(swipe(-60, 90, 300), 0);
    assert.equal(swipe(-60, 40, 300), 0);
  });

  it('counts nothing it cannot measure as a swipe (review, round 9)', () => {
    assert.equal(swipe(NaN, 0, 100), 0);
    assert.equal(swipe(-200, NaN, 100), 0);
    assert.equal(swipe(Infinity, 0, 100), 0);
    assert.equal(swipe(-200, 0, NaN), 0);
  });

  it('a tap is nothing', () => {
    assert.equal(swipe(0, 0, 80), 0);
    assert.equal(swipe(5, 3, 20), 0);
  });
});

describe('fullWidths', () => {
  it('uses the ladder up to the source width, and the source width itself', () => {
    assert.deepEqual(fullWidths(2560), [960, 1600, 2400]);
    assert.deepEqual(fullWidths(1832), [960, 1600, 1832]);
    assert.deepEqual(fullWidths(1440), [960, 1440]);
    assert.deepEqual(fullWidths(1600), [960, 1600]);
  });

  it('never makes a size wider than the source', () => {
    assert.deepEqual(fullWidths(390), [390]);
    assert.deepEqual(fullWidths(960), [960]);
  });
});

describe('thumbPlan', () => {
  it('makes a 1x and a 2x thumbnail when the source is large enough', () => {
    assert.deepEqual(thumbPlan(1440, 6000, 240, 180), { width: 240, height: 180, sizes: [{ width: 240, height: 180, density: 1 }, { width: 480, height: 360, density: 2 }] });
  });

  it('caps the second density at what the source holds', () => {
    // A phone shot 390 wide: cover-cropping to 4:3 is limited by its width.
    assert.deepEqual(thumbPlan(390, 844, 240, 180), { width: 240, height: 180, sizes: [{ width: 240, height: 180, density: 1 }, { width: 390, height: 293, density: 1.625 }] });
    // A very wide, short one is limited by its height.
    assert.deepEqual(thumbPlan(3200, 270, 240, 180).sizes[1], { width: 360, height: 270, density: 1.5 });
  });

  it('drops the second density when it would add almost nothing', () => {
    assert.deepEqual(thumbPlan(260, 600, 240, 180).sizes, [{ width: 240, height: 180, density: 1 }]);
  });

  it('keeps the drawn size but never enlarges a source smaller than the thumbnail', () => {
    assert.deepEqual(thumbPlan(120, 400, 240, 180), { width: 240, height: 180, sizes: [{ width: 120, height: 90, density: 0.5 }] });
  });
});

describe('dimension (review, round 9)', () => {
  it('takes a size from data-width or data-height only when it is a finite number above zero', () => {
    assert.equal(dimension('1440', 900), 1440);
    for (const bad of ['-5', '0', 'Infinity', 'NaN', 'wide', '', undefined]) assert.equal(dimension(bad, 900), 900, String(bad));
    assert.equal(dimension(undefined, 0), 1);
  });
});

describe('supportsDialog (review, round 9)', () => {
  it('needs a dialog element with showModal, or the links stay plain links', () => {
    class Dialog { showModal() {} }
    assert.equal(supportsDialog({ HTMLDialogElement: Dialog }), true);
    assert.equal(supportsDialog({}), false);
    assert.equal(supportsDialog({ HTMLDialogElement: class {} }), false);
  });
});
