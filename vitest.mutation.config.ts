import { defineConfig } from 'vitest/config'

import base from './vitest.config.js'

// Stryker's initial run executes every included test, so only the suites that exercise the mutated files.
export default defineConfig({
  ...base,
  test: {
    ...base.test,
    include: [
      'packages/core/src/**/*.test.ts',
      'apps/demo-server/src/**/*.test.ts',
      'packages/renderer/src/heading-level.test.ts',
    ],
    reporters: ['default'],
  },
})
