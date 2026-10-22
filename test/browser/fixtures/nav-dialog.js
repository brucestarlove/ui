// The nav-dialog fixture. theme-init.js (in <head>) reads ?theme, ?motion and
// ?shot as an app's would; this module adds ?dir=rtl, and ?init=0 loads the
// page without enhancing it (the tests then call init themselves through
// window.navDialog).
import { initNavDialogs } from '/packages/css/src/nav-dialog.js';

const q = new URLSearchParams(location.search);
const html = document.documentElement;
if (q.get('dir') === 'rtl') html.setAttribute('dir', 'rtl');

window.navDialog = { initNavDialogs, undo: q.get('init') === '0' ? null : initNavDialogs() };
html.setAttribute('data-ready', '');
