#!/usr/bin/env node
// The browser tests' server: serves the repo read-only, with a production
// Content-Security-Policy like starscape.biz's (public/_headers there), so a
// module that writes an inline style or script fails its tests here first.
//
//   node test/browser/serve.mjs [--port 4400]
//
// Fixture pages live in test/browser/fixtures/ and load the package straight
// from packages/css/src: the CSS package is plain CSS and JS, so there's no
// build step between the source and the browser.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const arg = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const port = Number(arg('--port', process.env.SS_UI_TEST_PORT || 4400));

export const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; " +
  "connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'";

// Starscape's identity pages (id.starscape.app and its admin) allow no data: images at all. A fixture
// named *-strict.html is served under that policy, so a component that paints with a data: image fails
// its tests there (the helpers fail a test on any CSP violation).
export const STRICT_CSP = CSP.replace("img-src 'self' data:", "img-src 'self'");

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.cur': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

// Only what a fixture needs: the package sources and the fixtures themselves.
const ALLOWED = ['packages/css/src/', 'test/browser/fixtures/', 'apps/web-demo/public/'];

const server = createServer(async (req, res) => {
  const headers = {
    'Content-Security-Policy': CSP,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  };
  try {
    const { pathname } = new URL(req.url ?? '/', 'http://localhost');
    const rel = normalize(decodeURIComponent(pathname)).replace(/^[/\\]+/, '');
    const file = join(root, rel);
    const inside = file.startsWith(root + sep) && ALLOWED.some((a) => rel.split(sep).join('/').startsWith(a));
    if (!inside || !(await stat(file)).isFile()) throw new Error('not found');
    const type = TYPES[extname(file).toLowerCase()];
    if (!type) throw new Error('not found');
    if (rel.endsWith('-strict.html')) headers['Content-Security-Policy'] = STRICT_CSP;
    res.writeHead(200, { ...headers, 'Content-Type': type });
    res.end(req.method === 'HEAD' ? undefined : await readFile(file));
  } catch {
    res.writeHead(404, { ...headers, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`ss-ui test server on http://127.0.0.1:${port}`);
});
