import { HelpLink } from '@starlove/ui-react';
import './help-link-lane.css';

const DOCS = 'https://docs.starscape.app/orbit/agents/';

/**
 * The help link: a small circled "?" beside a label. Hover or focus shows what
 * it explains; a click or tap opens the docs page in a new tab. The first card
 * sets it at Orbit's Settings label size (0.9rem, bold), the way an app will
 * use it; the next shows each tooltip placement, then the glyph at other text
 * sizes. The links point at the docs host as the apps will; the demo never
 * loads it.
 */
export function HelpLinkLane() {
  return (
    <section className="lane lane-span-2">
      <header className="lane-head">
        <h3 className="lane-title">Help link</h3>
        <span className="lane-subtitle">a plain link · tooltip on hover and focus · opens the docs in a new tab</span>
      </header>
      <div className="lane-body help-link-demo">
        <div className="help-link-demo-card" data-demo="settings">
          <p className="help-link-demo-note">Beside a label, at Orbit's Settings size</p>
          <div className="help-link-demo-row">
            <span className="help-link-demo-label">
              Agents on another computer
              <HelpLink
                href={`${DOCS}#from-another-computer`}
                tip="Connect an agent that runs on another computer"
              />
            </span>
            <button data-variant="secondary" type="button">Set up</button>
          </div>
          <div className="help-link-demo-row">
            <span className="help-link-demo-label">
              Keep my data on this device
              <HelpLink
                href="https://docs.starscape.app/orbit/data/#local-first"
                tip="Where Orbit keeps your boards, and how to back them up"
              />
            </span>
            <button data-variant="secondary" type="button">Export</button>
          </div>
        </div>

        <div className="help-link-demo-card" data-demo="placements">
          <p className="help-link-demo-note">Each tooltip placement</p>
          <div className="help-link-demo-placements">
            <span className="help-link-demo-label">
              top
              <HelpLink href={DOCS} tip="Opens above the link, the default" />
            </span>
            <span className="help-link-demo-label">
              bottom
              <HelpLink href={DOCS} tip="Opens below the link" placement="bottom" />
            </span>
            <span className="help-link-demo-label" data-side="left">
              left
              <HelpLink href={DOCS} tip="Opens to the left of the link" placement="left" />
            </span>
            <span className="help-link-demo-label" data-side="right">
              right
              <HelpLink href={DOCS} tip="Opens to the right of the link" placement="right" />
            </span>
          </div>
        </div>

        <div className="help-link-demo-card" data-demo="sizes">
          <p className="help-link-demo-note">It follows the text's size</p>
          <p className="help-link-demo-size" style={{ fontSize: '0.74rem' }}>
            Small label
            <HelpLink href={DOCS} tip="At 0.74rem" placement="bottom" />
          </p>
          <p className="help-link-demo-size" style={{ fontSize: '0.9rem' }}>
            Settings label
            <HelpLink href={DOCS} tip="At 0.9rem" placement="bottom" />
          </p>
          <p className="help-link-demo-size" style={{ fontSize: '1.15rem' }}>
            Section heading
            <HelpLink href={DOCS} tip="At 1.15rem" placement="bottom" />
          </p>
          <p className="help-link-demo-size" style={{ fontSize: '1.6rem' }}>
            Page title
            <HelpLink href={DOCS} tip="At 1.6rem" placement="bottom" />
          </p>
        </div>
      </div>
    </section>
  );
}
