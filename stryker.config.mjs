// The controls docs/THREAT_MODEL.md requires of core and the demo server, and the kits' Heading level
// allowlist, mutated against their own suites.
export default {
  // Named, because pnpm's layout hides the runner from Stryker's default `@stryker-mutator/*` scan.
  plugins: ['@stryker-mutator/vitest-runner'],
  testRunner: 'vitest',
  vitest: { configFile: 'vitest.mutation.config.ts' },
  coverageAnalysis: 'perTest',
  mutate: [
    'packages/core/src/json.ts',
    'packages/core/src/css.ts',
    'packages/core/src/image.ts',
    'packages/core/src/background.ts',
    'packages/core/src/prepare.ts',
    'apps/demo-server/src/index.ts',
    'packages/renderer/src/heading-level.ts',
  ],
  // The guard patterns are module-level constants, so their mutants are static ones. Each reruns
  // every test, which makes them most of the run time.
  ignoreStatic: false,
  /*
   * `break` sits just under the measured score, so one more surviving mutant fails CI. Raise it when a
   * test kills survivors; mark a mutant no test can kill with
   * `// Stryker disable next-line <mutator>: <reason>`, but only where every mutant of that mutator
   * on the line is equivalent: the directive cannot pick one replacement. Otherwise leave it surviving.
   * Code in a mutated file that guards nothing is left out with `disable all`, its reason, and
   * `restore all`.
   */
  thresholds: { high: 90, low: 80, break: 99.06 },
  reporters: ['clear-text', 'progress', 'json', 'html'],
  jsonReporter: { fileName: 'reports/mutation/mutation.json' },
  htmlReporter: { fileName: 'reports/mutation/mutation.html' },
}
