// Browser tests for the DOM modules (gallery, prefs, menu, copy…), in Chromium
// and WebKit, against fixture pages served with a production CSP (serve.mjs).
// Pure logic stays in node:test (`pnpm test`).
//
//   pnpm test:browser                         both browsers
//   pnpm test:browser --project=chromium      one
//   SS_UI_TEST_PORT=4401 SS_UI_TEST_OUTPUT=/tmp/x pnpm test:browser
//
// Each parallel lane takes its own port and output folder, and the server is
// never reused: a reused server could belong to another checkout.
import { defineConfig, devices } from '@playwright/test';
import { join } from 'node:path';

const port = Number(process.env.SS_UI_TEST_PORT ?? 4400);

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.ts',
  outputDir: process.env.SS_UI_TEST_OUTPUT ?? join(__dirname, '../../test-results'),
  fullyParallel: true,
  workers: Number(process.env.SS_UI_TEST_WORKERS ?? 2),
  retries: 0,
  reporter: [['list']],
  expect: { timeout: 5_000 },
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    command: `node serve.mjs --port ${port}`,
    cwd: __dirname,
    url: `http://127.0.0.1:${port}/test/browser/fixtures/smoke.html`,
    reuseExistingServer: false,
    timeout: 20_000,
  },
});
