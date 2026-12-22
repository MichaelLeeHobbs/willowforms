// The same suite in the engines `playwright.config.ts` leaves out. Playwright's WebKit is not
// Safari: it is built from the same engine, without Safari's own interface or its platform's controls.

import { devices } from '@playwright/test'

import suite from './playwright.config.js'

export default {
  ...suite,
  // Both are slower than Chromium. Keep below the `engines` job's `timeout-minutes` in ci.yml.
  globalTimeout: process.env['CI'] ? 1_200_000 : 0,
  projects: [
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
}
