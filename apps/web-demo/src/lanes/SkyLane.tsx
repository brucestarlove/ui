// The long-exposure sky (@starlove/ui/sky): starscape.biz's hero, its name
// cut out of the scrim as windows onto the trails (in Hubot Sans Expanded, the
// Starscape layer's wordmark face, from the kitchen-sink import), and its full turn, one
// sidereal day completing as it arrives, always night. Each sits in a box
// here; on a page the hero fills the first screen and the full turn closes it.
import { useRef, useState } from 'react';
import { useFullTurn, useSkyHero } from '@starlove/ui-react';
import './sky-lane.css';

function Hero({ start }: { start: number }) {
  const ref = useRef<HTMLElement>(null);
  useSkyHero(ref, { start });
  return (
    <section ref={ref} className="sky-hero sky-lane-hero" data-sky-hero aria-labelledby="sky-lane-hero-title">
      <div className="sky" aria-hidden="true" />
      <div className="sky-hero-inner">
        <div className="sky-hero-top">
          <img className="sky-pole" data-sky-pole src="/Starscape-Star.png" alt="" width={92} height={92} />
        </div>
        <h4 id="sky-lane-hero-title" className="sky-wordmark">
          <span className="sky-wordmark-text">
            Star<wbr />scape
          </span>
        </h4>
        <div className="sky-hero-foot">
          <p className="sky-lane-lede">
            The trails lengthen while the hero stays on screen and as you scroll past it. Without JavaScript the name is plain text over a
            still night.
          </p>
        </div>
      </div>
    </section>
  );
}

function FullTurn() {
  const ref = useRef<HTMLElement>(null);
  useFullTurn(ref);
  return (
    <section ref={ref} className="sky-turn sky-lane-turn" data-sky-turn aria-labelledby="sky-lane-turn-title">
      <div className="sky" aria-hidden="true" />
      <div className="sky-turn-inner">
        <div className="sky-turn-copy" data-theme="dark">
          <p className="eyebrow">The full turn</p>
          <h4 id="sky-lane-turn-title">One sidereal day, always night.</h4>
          <p className="lede">It starts as it comes near and completes as it arrives, centred on the star.</p>
          <div className="sky-turn-actions">
            <a href="https://www.npmjs.com/package/@starlove/ui">@starlove/ui on npm</a>
          </div>
        </div>
      </div>
      <div className="sky-turn-star" data-sky-pole aria-hidden="true">
        <img src="/Starscape-Star.png" alt="" width={76} height={76} />
      </div>
    </section>
  );
}

export function SkyLane() {
  // The shutter: biz's hero opens at 12°; starscape.app's opens at 0°, on point stars.
  const [start, setStart] = useState(12);
  const [turn, setTurn] = useState(0);
  return (
    <section className="lane lane-span-2" id="sky">
      <header className="lane-head">
        <h3 className="lane-title">Sky · long exposure</h3>
        <span className="lane-subtitle">the hero, its name in Hubot Sans Expanded · the full turn · canvas, CSS without JavaScript</span>
      </header>
      <div className="lane-body sky-lane">
        <div className="sky-lane-controls" role="group" aria-label="The hero opens at">
          <button type="button" data-variant="ghost" aria-pressed={start === 12} onClick={() => setStart(12)}>
            Opens at 12°
          </button>
          <button type="button" data-variant="ghost" aria-pressed={start === 0} onClick={() => setStart(0)}>
            Opens at 0° (the shutter)
          </button>
        </div>
        <Hero key={start} start={start} />
        <div className="sky-lane-controls">
          <button type="button" data-variant="ghost" onClick={() => setTurn((n) => n + 1)}>
            Turn again
          </button>
        </div>
        <FullTurn key={turn} />
        <p className="lane-subtitle">
          15° of trail is an hour; 360° is a sidereal day. Reduced motion shows a still exposure, and capture mode (?shot) the full turn at once.
        </p>
      </div>
    </section>
  );
}
