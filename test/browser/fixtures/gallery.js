// The gallery fixtures' module (gallery.html, gallery-alone.html): the lightbox
// on every gallery, under the production CSP. theme-init.js runs first, in
// <head>, and applies ?theme, ?motion and ?shot as an app's would.
import { initGalleries } from '/packages/css/src/gallery.js';

// The tests reach the module through this, to call it again and to clean up.
window.__gallery = { initGalleries };
initGalleries();
document.documentElement.setAttribute('data-ready', '');
