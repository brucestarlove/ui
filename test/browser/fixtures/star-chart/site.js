// The star chart fixtures' site (star-chart-home.html, star-chart-projects.html):
// what starscape.biz's own pages do with the chart, from its
// src/scripts/projects.ts, reduced to what concerns the chart. Every page runs
// initStarCharts. On the projects page a star selects its project into the
// detail card beside the chart, a polite status line names it, and the URL
// fragment names the selection, so every project deep-links (#slug). The
// card is the site's: the chart only says which star was chosen
// (SELECT_EVENT) and marks it (setCurrent).
//
// ?init=0 leaves the charts as the build drew them (the tests call
// window.__chart.initStarCharts themselves).
import { initStarCharts, SELECT_EVENT, setCurrent } from '/packages/css/src/star-chart.js';

const q = new URLSearchParams(location.search);
const undo = q.get('init') === '0' ? null : initStarCharts();
const selections = [];
window.__chart = { initStarCharts, setCurrent, SELECT_EVENT, undo, selections };

const chart = document.querySelector('[data-star-chart="full"]');
const cards = [...document.querySelectorAll('.detail-card')];
const status = document.querySelector('[data-chart-status]');
if (chart && cards.length) {
  const known = new Set(cards.map((c) => c.dataset.detail));
  const select = (slug, { hash = true } = {}) => {
    if (!known.has(slug)) return false;
    for (const card of cards) card.hidden = card.dataset.detail !== slug;
    setCurrent(chart, slug);
    if (hash && location.hash !== `#${slug}`) history.replaceState(null, '', `#${slug}`);
    return true;
  };
  document.addEventListener(SELECT_EVENT, (e) => {
    // Another part of the page refused this choice (the chart keeps its selection too).
    if (e.defaultPrevented) return;
    selections.push(e.detail);
    if (!select(e.detail.slug)) return;
    // Tells screen readers what a choice made: the card it changes may sit elsewhere on the page.
    const name = cards.find((c) => c.dataset.detail === e.detail.slug)?.querySelector('.detail-title')?.textContent;
    if (status && name) status.textContent = `Showing ${name}`;
  });
  /** The slug in the URL fragment; a malformed escape (#%E0%A4%A) reads as none. */
  const fromHash = () => {
    try {
      return decodeURIComponent(location.hash.slice(1));
    } catch {
      return '';
    }
  };
  // The card's step links select in place, and focus moves to the same link on the card shown.
  document.addEventListener('click', (e) => {
    const step = e.target instanceof Element ? e.target.closest('.detail-card a[data-step]') : null;
    if (!step || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    if (select(step.dataset.step)) cards.find((c) => !c.hidden)?.querySelector(`a[data-dir="${step.dataset.dir}"]`)?.focus();
  });
  select(fromHash(), { hash: false });
  addEventListener('hashchange', () => select(fromHash(), { hash: false }));
}
document.documentElement.setAttribute('data-ready', '');
