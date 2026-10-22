// The action card fixture's module: its Copy pills. ?noinit skips initCopy.
import { initCopy } from '/packages/css/src/copy.js';

const params = new URLSearchParams(location.search);
const w = window;
w.__written = [];
if (params.has('stub')) {
  // A clipboard that records what's written, for browsers that won't share theirs.
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text) => void w.__written.push(text) } });
}
if (!params.has('noinit')) w.__undo = initCopy();
document.documentElement.setAttribute('data-ready', '');
