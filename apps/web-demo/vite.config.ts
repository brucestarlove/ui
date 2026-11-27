import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

// The version the page shows is the package's own, so it can't fall behind a
// release again (it read v3.2 until 2026-10-31, through 3.3 and 3.4).
const { version } = JSON.parse(
  readFileSync(new URL('../../packages/css/package.json', import.meta.url), 'utf8'),
) as { version: string };

export default defineConfig({
  plugins: [
    react(),
    { name: 'ui-version', transformIndexHtml: (html) => html.replaceAll('%UI_VERSION%', version) },
  ],
  define: { __UI_VERSION__: JSON.stringify(version) },
  resolve: {
    alias: {
      // Subpath must come first: the bare-specifier alias below is a prefix
      // match, so it would otherwise swallow `@starlove/ui-react/toaster`.
      '@starlove/ui-react/toaster': fileURLToPath(
        new URL('../../packages/react/src/Toaster.tsx', import.meta.url),
      ),
      '@starlove/ui-react': fileURLToPath(
        new URL('../../packages/react/src/index.ts', import.meta.url),
      ),
    },
    dedupe: ['react', 'react-dom'],
  },
  server: {
    port: 13730,
    open: false,
  },
});
