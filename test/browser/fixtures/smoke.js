// The smoke page: the whole library plus the background engine, under the CSP.
// theme-init.js (in <head>) reads ?theme and ?shot.
import { startStarscape } from '/packages/css/src/starscape.js';

startStarscape();
document.documentElement.setAttribute('data-ready', '');
