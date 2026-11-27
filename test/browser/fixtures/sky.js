// The sky fixture's module. By default it wires prefs and every sky on the
// page, as an app does. ?noinit imports sky.js and calls nothing; ?lazy loads
// it by dynamic import once the page has loaded (?lazy=ms waits that long
// more), as a site that puts its text first would. ?start=0 opens the hero on
// point stars (starscape.app's shutter). ?ratio=12 sets the wordmark slot's
// proportions (--sky-wordmark-ratio) far from the font's. ?face=hubot cuts the
// wordmark in the variable Hubot Sans at 800 and 125% (sky-page.css), a
// stretched face (WebKit's faux stretch), rather than the layer's static
// Hubot Sans Expanded. ?noprefs
// leaves prefs.js uncalled, as an app without theme controls would.
import { initPrefs } from '/packages/css/src/prefs.js';

const params = new URLSearchParams(location.search);
const w = window;
if (!params.has('noprefs')) initPrefs();
if (params.has('face')) document.documentElement.setAttribute('data-face', params.get('face'));
if (params.has('ratio')) document.querySelector('.sky-hero')?.style.setProperty('--sky-wordmark-ratio', params.get('ratio'));

const hero = {};
if (params.has('start')) hero.start = Number(params.get('start'));

async function start() {
  const sky = await import('/packages/css/src/sky.js');
  w.__sky = sky;
  if (!params.has('noinit')) w.__undo = sky.initSkies(document, { hero });
  document.documentElement.setAttribute('data-ready', '');
}

if (params.has('lazy')) {
  const wait = Number(params.get('lazy')) || 0;
  const later = () => setTimeout(start, wait);
  if (document.readyState === 'complete') later();
  else addEventListener('load', later, { once: true });
}
else start();
