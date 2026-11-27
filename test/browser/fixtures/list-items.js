// The list-items fixture's script: what an app's code does around the markup.
// - The toaster follows the page's theme, as <Toaster theme={resolved}> does (ui-react).
// - A toast's close button removes its toast, as sonner's onClick does (the test proves the click
//   reaches the button: a button that takes no pointer events never gets here).
const root = document.documentElement;
const toaster = document.querySelector('[data-sonner-toaster]');
const syncTheme = () => {
  const t = root.getAttribute('data-theme');
  const dark = t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  toaster?.setAttribute('data-sonner-theme', dark ? 'dark' : 'light');
};
syncTheme();
new MutationObserver(syncTheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

document.addEventListener('click', (e) => {
  const close = e.target instanceof Element ? e.target.closest('[data-close-button]') : null;
  if (!close) return;
  close.closest('[data-sonner-toast]')?.remove();
});
