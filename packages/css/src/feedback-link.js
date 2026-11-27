/**
 * Starscape v3 — feedback link: the address behind every app's "send feedback"
 * button (components/feedback-link).
 *
 * Framework-free and dependency-free; nothing happens at import time.
 *
 *   import { feedbackUrl } from '@starlove/ui/feedback-link';
 *   feedbackUrl({ app: 'orbit', version: '2.0.0' });
 *   // "https://starscape.app/?app=orbit&v=2.0.0#feedback"
 *
 * The address carries the app's id and its version, and nothing else: never
 * the page's address, a board or document name, an account, or anything the
 * person typed. The id must be one of FEEDBACK_APPS, and the version a plain
 * release name (letters, digits, dots, dashes, plus and underscore, at most 32
 * characters, starting with a letter or digit). An unknown id throws, so the
 * mistake shows in the first run; a version that isn't a plain release name is
 * left out of the link, never thrown, so the link can't break an app. The
 * version is optional: leave it out in development. starscape.app checks the same list
 * and the same shape when it reads the address.
 */

/** The apps the form knows by name. Anything else is refused. */
export const FEEDBACK_APPS = Object.freeze(['orbit', 'nebula', 'account', 'suite', 'pulse', 'starscape-app']);

/** The form's address, without a query. */
export const FEEDBACK_PAGE = 'https://starscape.app/';

/** What a version may look like. */
const VERSION = /^[0-9A-Za-z][0-9A-Za-z.+_-]{0,31}$/;

/**
 * The feedback form's address for one app.
 *
 * @param {{ app: string, version?: string }} options
 * @returns {string}
 * @throws {TypeError} when `app` isn't in FEEDBACK_APPS, or `version` isn't a plain release name.
 */
export function feedbackUrl({ app, version } = /** @type {any} */ ({})) {
  if (typeof app !== 'string' || !FEEDBACK_APPS.includes(app)) {
    throw new TypeError(`feedbackUrl: unknown app ${JSON.stringify(app)}; one of ${FEEDBACK_APPS.join(', ')}`);
  }
  let query = `?app=${encodeURIComponent(app)}`;
  // A version that isn't a plain release name is left out, never thrown: the feedback link must
  // never be what breaks an app (a throw inside a React render takes its whole tree down).
  if (typeof version === 'string' && VERSION.test(version)) query += `&v=${encodeURIComponent(version)}`;
  return `${FEEDBACK_PAGE}${query}#feedback`;
}
