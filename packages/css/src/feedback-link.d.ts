/**
 * Starscape feedback link — TypeScript declarations. See feedback-link.js.
 */

/** The apps the form knows by name. */
export declare const FEEDBACK_APPS: readonly ['orbit', 'nebula', 'account', 'suite', 'pulse', 'starscape-app'];

/** One of FEEDBACK_APPS. */
export type FeedbackApp = (typeof FEEDBACK_APPS)[number];

/** The form's address, without a query: `https://starscape.app/`. */
export declare const FEEDBACK_PAGE: string;

export interface FeedbackUrlOptions {
  /** Which app the person is in. */
  app: FeedbackApp;
  /**
   * The app's version, a plain release name such as `2.0.0` (letters, digits,
   * dots, dashes, plus and underscore; at most 32 characters). Leave it out in
   * development.
   */
  version?: string;
}

/**
 * The feedback form's address for one app, `https://starscape.app/?app=orbit&v=2.0.0#feedback`:
 * the app's id and version, and nothing else.
 *
 * @throws {TypeError} when `app` isn't in FEEDBACK_APPS. A `version` that isn't a plain release name is left out, never thrown.
 */
export declare function feedbackUrl(options: FeedbackUrlOptions): string;
