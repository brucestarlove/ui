import { FeedbackLink, HelpLink, ThemeToggle } from '@starlove/ui-react';
import { feedbackUrl } from '@starlove/ui/feedback-link';
import './feedback-link-lane.css';

/**
 * The feedback link: one "send feedback" button for every Starscape app, a
 * speech bubble with an exclamation mark. It is the help link's sibling (same
 * 24 px target, same size, same tooltip, same new-tab rule), so the first card
 * sets the two side by side in a top bar with the theme toggle, the way an app
 * will carry them. The second shows it with its word, in a menu and in a
 * footer. The links go to the live form, as the apps' will.
 */
export function FeedbackLinkLane() {
  return (
    <section className="lane lane-span-2">
      <header className="lane-head">
        <h3 className="lane-title">Feedback link</h3>
        <span className="lane-subtitle">a plain link · tooltip on hover and focus · opens the form in a new tab</span>
      </header>
      <div className="lane-body feedback-link-demo">
        <div className="feedback-link-demo-card" data-demo="bar">
          <p className="feedback-link-demo-note">Icon only, in a top bar beside the help link and the theme toggle</p>
          <div className="feedback-link-demo-bar" data-demo="topbar">
            <span className="feedback-link-demo-brand">Orbit</span>
            <div className="feedback-link-demo-controls">
              <HelpLink
                href="https://docs.starscape.app/orbit/agents/"
                tip="How Orbit works with your agents"
                placement="bottom"
              />
              <FeedbackLink app="orbit" version="2.0.0" placement="bottom" />
              <ThemeToggle />
            </div>
          </div>
        </div>

        <div className="feedback-link-demo-card" data-demo="label">
          <p className="feedback-link-demo-note">Icon and word, in a menu and in a footer</p>
          <div className="feedback-link-demo-places">
            <div className="feedback-link-demo-menu" role="menu" aria-label="Account">
              <button type="button" role="menuitem" data-variant="ghost">Settings</button>
              <button type="button" role="menuitem" data-variant="ghost">Keyboard shortcuts</button>
              <FeedbackLink app="orbit" version="2.0.0" label placement="right" role="menuitem" />
            </div>
            <footer className="feedback-link-demo-footer">
              <span>Orbit 2.0.0</span>
              <FeedbackLink app="orbit" version="2.0.0" label />
            </footer>
          </div>
        </div>

        <div className="feedback-link-demo-card" data-demo="url">
          <p className="feedback-link-demo-note">
            The address carries the app's id and version, and nothing else
          </p>
          <p className="feedback-link-demo-url">
            <code>{feedbackUrl({ app: 'orbit', version: '2.0.0' })}</code>
          </p>
        </div>
      </div>
    </section>
  );
}
