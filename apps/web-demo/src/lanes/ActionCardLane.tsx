import {
  ActionCard,
  ActionCardCopy,
  ActionCardLabel,
  ActionCardLink,
  ActionCardPanel,
  ActionCardText,
  ActionCardTitle,
  ActionCardToggle,
  PanelLink,
  PanelLinks,
  PanelRow,
  PanelRows,
  PanelSection,
} from '@starlove/ui-react';

/**
 * The action card (starscape.biz's support card, made general): its main pill
 * opens a panel across the card, with pill links and a second disclosure of
 * rows to copy. Everything it says here is true of these packages.
 */
export function ActionCardLane() {
  return (
    <section className="lane lane-span-2">
      <header className="lane-head">
        <h3 className="lane-title">Action card · panel · copy</h3>
        <span className="lane-subtitle">a pill opens a panel across the card · works without JavaScript</span>
      </header>
      <div className="lane-body">
        <ActionCard>
          <ActionCardCopy>
            <ActionCardLabel>Starscape UI</ActionCardLabel>
            <ActionCardTitle as="h4">Use it in your app.</ActionCardTitle>
            <ActionCardText>
              Two packages: <a href="https://www.npmjs.com/package/@starlove/ui">@starlove/ui</a> is the CSS, with small
              plain-JavaScript helpers, and <a href="https://www.npmjs.com/package/@starlove/ui-react">@starlove/ui-react</a>{' '}
              wraps it for React.
            </ActionCardText>
          </ActionCardCopy>
          <ActionCardToggle>Get started</ActionCardToggle>
          <ActionCardPanel>
            <p>Both packages are on npm, under the MIT licence.</p>
            <PanelLinks>
              <PanelLink href="https://www.npmjs.com/package/@starlove/ui" value="pnpm add @starlove/ui">
                @starlove/ui
              </PanelLink>
              <PanelLink href="https://www.npmjs.com/package/@starlove/ui-react" value="pnpm add @starlove/ui-react">
                @starlove/ui-react
              </PanelLink>
            </PanelLinks>
            <p>
              Questions? Write to us at <a href="mailto:team@starscape.app">team@starscape.app</a>.
            </p>
            <PanelSection label="Import paths">
              <PanelRows>
                <PanelRow name="Everything" value="import '@starlove/ui';" copyName="the import for everything" />
                <PanelRow
                  name="The action card"
                  value="import '@starlove/ui/components/action-card';"
                  copyName="the import for the action card"
                />
                <PanelRow
                  name="Its panel and pills"
                  value="import '@starlove/ui/components/panel';"
                  copyName="the import for the panel and pills"
                />
                <PanelRow
                  name="Copy buttons"
                  value="import { initCopy } from '@starlove/ui/copy';"
                  copyName="the import for copy buttons"
                />
              </PanelRows>
            </PanelSection>
          </ActionCardPanel>
          <ActionCardLink href="#">Read the docs</ActionCardLink>
        </ActionCard>
      </div>
    </section>
  );
}
