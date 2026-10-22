// The copy fixture's module. ?noinit skips initCopy (theme-init alone has run),
// ?twice initialises the document twice, ?labels=fr translates the words.
// The tests reach the module through window.__copy.
import * as copy from '/packages/css/src/copy.js';

const params = new URLSearchParams(location.search);
const FR = {
  copied: 'Copié',
  done: (what) => (what ? `Copié : ${what}.` : 'Copié.'),
  selected: (what) => `Sélectionné : ${what || 'le texte'}. Appuyez sur Ctrl+C ou Cmd+C pour le copier.`,
  failed: (what) => `Impossible de copier ${what || 'le texte'}.`,
};
const w = window;
w.__copy = copy;
w.__undo = [];
if (!params.has('noinit')) {
  const options = params.get('labels') === 'fr' ? { labels: FR } : {};
  w.__undo.push(copy.initCopy(document, options));
  if (params.has('twice')) w.__undo.push(copy.initCopy(document, options));
}
w.__handWired = 0;
document.getElementById('hand-wired').addEventListener('click', () => w.__handWired++);
document.getElementById('open-dialog').addEventListener('click', () => document.getElementById('dialog').showModal());
document.getElementById('close-dialog').addEventListener('click', () => document.getElementById('dialog').close());
document.documentElement.setAttribute('data-ready', '');
