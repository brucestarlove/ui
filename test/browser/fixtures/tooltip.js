// The tooltip fixture. It mounts the placement engine as an app would;
// ?init=0 doesn't (the CSS alone, or the tests call it), ?header=none looks
// for no header and ?header=<selector> for those, ?inset=120 and
// ?insetfn=120 give the clearance as px or as a function. window.tooltips
// reaches the module and the undo.
import { setupTooltipPlacement } from '/packages/css/src/tooltip-placement.js';

const q = new URLSearchParams(location.search);
const options = {};
if (q.has('header')) options.header = q.get('header') === 'none' ? null : q.get('header');
if (q.has('inset')) options.insetTop = Number(q.get('inset'));
if (q.has('insetfn')) options.insetTop = () => Number(q.get('insetfn'));
window.tooltips = { setupTooltipPlacement, undo: q.get('init') === '0' ? null : setupTooltipPlacement(options) };
document.getElementById('open-dialog').addEventListener('click', () => document.getElementById('dialog').showModal());
document.documentElement.setAttribute('data-ready', '');
