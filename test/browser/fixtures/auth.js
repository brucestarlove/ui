// The sign-in fixture's module: prefs (the Night/Day switch) and the full
// turn, as an app wires them.
//   ?error=<message>  writes a message into the error region and marks the
//                     fields, as a server would after a failed try
//   ?turn=scroll      takes away data-sky-turn="arrived" before the sky starts:
//                     the control for the arrival test
//   ?noinit           the prefs only, no sky
//   ?dir=rtl          the page right to left, set before the sky starts
import { initPrefs } from '/packages/css/src/prefs.js';
import { initSkies } from '/packages/css/src/sky.js';

const params = new URLSearchParams(location.search);
const w = window;
if (params.get('dir') === 'rtl') document.documentElement.dir = 'rtl';
initPrefs();
if (params.has('error')) {
  document.getElementById('auth-error').textContent = params.get('error') || 'That username and password don’t match.';
  for (const input of document.querySelectorAll('.auth-form input')) input.setAttribute('aria-invalid', 'true');
}
if (params.get('turn') === 'scroll') document.querySelector('[data-sky-turn]').setAttribute('data-sky-turn', '');
if (!params.has('noinit')) w.__undo = initSkies();
document.documentElement.setAttribute('data-ready', '');
