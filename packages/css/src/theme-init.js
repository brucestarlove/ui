/* Starscape v3 — theme-init: runs before first paint.
 *
 * Load it as a blocking classic script in <head>, after any
 * <meta name="theme-color">, as a file rather than inline, so a CSP of
 * script-src 'self' allows it:
 *
 *   <meta name="theme-color" content="#f5ecd6" data-light="#f5ecd6" data-dark="#1a1a2e">
 *   <script src="/theme-init.js"></script>
 *
 * It marks that JavaScript runs (<html data-js>), applies the saved theme and
 * motion (localStorage starscape-theme, starscape-motion) so a page never
 * flashes the wrong theme, and reads the preview parameters, which apply
 * without being saved:
 *
 *   ?theme=light|dark|system   ?motion=reduce|full|system   ?shot (capture mode)
 *
 * With nothing saved, the page keeps what its markup says
 * (<html data-theme="dark"> makes dark the app's default) or follows the OS.
 * prefs.js does the rest once modules run; its initialPrefs() is this same
 * rule, and a test holds the two together. Plain ES5 on purpose: it must run
 * everywhere, before anything else.
 */
(function () {
  var root = document.documentElement;
  root.setAttribute('data-js', '');
  var params = null;
  try {
    params = new URLSearchParams(location.search);
  } catch (e) {
    /* No URLSearchParams: no previews, nothing worse. */
  }
  function pick(name, key, valid) {
    var value = params && params.get(name);
    if (valid.indexOf(value) > -1) return value;
    try {
      value = localStorage.getItem(key);
    } catch (e) {
      value = null; /* Storage is blocked: keep the markup's choice. */
    }
    return valid.indexOf(value) > -1 ? value : null;
  }
  function apply(attr, value) {
    if (value === 'system') root.removeAttribute(attr);
    else if (value) root.setAttribute(attr, value);
  }
  apply('data-theme', pick('theme', 'starscape-theme', ['system', 'light', 'dark']));
  apply('data-motion', pick('motion', 'starscape-motion', ['system', 'reduce', 'full']));
  if (params && params.has('shot')) root.setAttribute('data-shot', '');

  var meta = document.querySelector('meta[name="theme-color"][data-light][data-dark]');
  if (meta) {
    var theme = root.getAttribute('data-theme');
    var dark = theme === 'dark';
    // No choice: the OS's. A missing, empty or throwing matchMedia reads as
    // light, since a throw here would leave the page without its theme.
    if (!theme) {
      try {
        var mq = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
        dark = !!(mq && mq.matches);
      } catch (e) {
        dark = false;
      }
    }
    meta.setAttribute('content', meta.getAttribute(dark ? 'data-dark' : 'data-light'));
  }
})();
