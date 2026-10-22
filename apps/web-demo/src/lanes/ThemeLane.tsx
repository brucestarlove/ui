import { ThemeSwitch, ThemeToggle, useTheme } from '@starlove/ui-react';

/**
 * The two theme controls, one for each kind of product (Bruce, 2026-10-21):
 * the sun/moon button for the playful apps, the Night/Day switch for the
 * professional surfaces. Both drive the same preference (@starlove/ui/prefs),
 * so pressing either moves the other, the topbar's toggle and the page.
 */
export function ThemeLane() {
  const theme = useTheme();
  return (
    <section className="lane lane-span-2">
      <header className="lane-head">
        <h3 className="lane-title">Theme · two controls</h3>
        <span className="lane-subtitle">one preference · saved · no flash</span>
      </header>
      <div className="lane-body theme-lane">
        <div className="theme-lane-item">
          <ThemeToggle />
          <div>
            <strong>Sun/moon button</strong>
            <p>For the playful apps: Orbit, Nebula. It shows the theme in effect.</p>
          </div>
        </div>
        <div className="theme-lane-item">
          <ThemeSwitch />
          <div>
            <strong>Night/Day switch</strong>
            <p>For the professional surfaces: starscape.biz, sign-in and identity pages.</p>
          </div>
        </div>
        <p className="lane-subtitle">
          Now: {theme.mode === 'system' ? `system (${theme.resolved})` : theme.resolved}. theme-init.js applies the saved choice before
          first paint; <code>?theme=light</code>, <code>?motion=reduce</code> and <code>?shot</code> preview without saving.
        </p>
      </div>
    </section>
  );
}
