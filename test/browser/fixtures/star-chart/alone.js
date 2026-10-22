// star-chart-alone.html: the charts enhanced as an app would, with nothing of
// the package's on the page but components/star-chart.css and this module.
import { initStarCharts } from '/packages/css/src/star-chart.js';

window.__chart = { undo: initStarCharts() };
document.documentElement.setAttribute('data-ready', '');
