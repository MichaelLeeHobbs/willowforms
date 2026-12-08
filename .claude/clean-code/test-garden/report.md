Decisions from the last run (2026-11-25) with no `settled.jsonl` line (there is no `settled.jsonl` in this catalog), still open or settled without a record, for the owner to say which:

- Do this first 1: test `test/eslint.config.test.ts > the invariants are enforced by the linter, not only by CLAUDE.md > reports what it is supposed to report, and nothing on what is allowed`
- Do this first 2: test `e2e/font-style.spec.ts > mui: font controls style the D&D heading, preserve decorations, and follow device overrides`
- Do this first 3: test `e2e/examples.spec.ts > previews every example through both kits`
- Do this first 4: test `test/readme.test.ts > the examples in every published README > compile against the packages they import`
- Do this first 5: test `e2e/character-layout.spec.ts > mui character folio uses desktop columns and keeps every page within the desktop canvas`

```
Test garden: MichaelLeeHobbs/willowforms  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/test-garden   Work folder: session scratchpad, folder tg2 (outside the repo)
Lanes: slow run  flaky run  weak not run (not chosen)  dupes not run (not chosen)
Inventory: 3434 tests in 125 files; never ran 0, shortfall 0, broken 0, excepted 0   PASS
Evidence: rung a, window 14 days, 90 runs from 3 jobs, partial: no, retry results visible: yes
Slow: 3434 tests and 82 file rows ranked, 0 unseen, 20 orphans (ids unstable: no)
Flaky: 0 ranked, 0 below 2 events, 0 red, 0 outage commits
Weak: not run
Dupes: not run
Canaries: 2 of 2 behaved as planted   PASS
Since last run: not comparable (rung a vs b; runner ci vs local-win32)
```

## How to read it

- Costs are machine time, not CI wall time, measured from CI's own reports. The ranked tests cost 9145.7 test-seconds a day in all.
- Executions per day come from the CI run list: a Vitest test runs in both `verify` and `oldest-peers` (about 39.36 runs a day), a Playwright test in `browser` (about 20.21).
- Sampled: 30 report-bearing qualifying runs per job (seed: the commit), 119 reports, 190118 samples, every one passing `verify --check reports`. Of the qualifying runs in the window, `verify` 245 of 288, `browser` 247 of 283, `oldest-peers` 253 of 263 had a report; `react-18` (9 runs, the job's name before it became `oldest-peers`) had none, since its runs predate the reporter.
- Flags: 39 rows are `low_n` and 14 are `thin`, tests added or renamed late in the window inside older files: `first` dates the file, so their runs a day read low. None is in the top 30.
- The last run used local timings (rung b), so its costs are not comparable with these.

## Do this first

1. 330.6 test-seconds a day: test `test/readme.test.ts > the examples in every published README > compile against the packages they import` (mean 8399 ms, 39.36 runs a day).
2. 289.7 test-seconds a day: test `test/eslint.config.test.ts > the invariants are enforced by the linter, not only by CLAUDE.md > reports what it is supposed to report, and nothing on what is allowed` (mean 7360 ms, 39.36 runs a day).
3. 202.7 test-seconds a day: test `e2e/examples.spec.ts > previews every example through both kits` (mean 10028 ms, 20.21 runs a day).
4. 201.0 test-seconds a day: test `e2e/font-style.spec.ts > mui: font controls style the D&D heading, preserve decorations, and follow device overrides` (mean 9941 ms, 20.21 runs a day).
5. 167.3 test-seconds a day: test `e2e/character-layout.spec.ts > mui character folio uses desktop columns and keeps every page within the desktop canvas` (mean 8275 ms, 20.21 runs a day).

All five were on the last run's list too. The two Vitest rows run about twice as often as a Playwright row, because both Vitest jobs run them.

## Slow table (top 30)

Cost is machine time, not CI wall time.

| # | Test or file | kind | test-s/day | runs/day | n | mean ms | median | p90 | basis | flags |
| - | - | - | - | - | - | - | - | - | - | - |
| 1 | test/readme.test.ts > the examples in every published README > compile against the packages they import | test | 330.6 | 39.36 | 60 | 8399 | 8006 | 10510 | ci |  |
| 2 | test/eslint.config.test.ts > the invariants are enforced by the linter, not only by CLAUDE.md > reports what it is supposed to report, and nothing on what is allowed | test | 289.7 | 39.36 | 60 | 7360 | 6937 | 9150 | ci |  |
| 3 | e2e/examples.spec.ts > previews every example through both kits | test | 202.7 | 20.21 | 30 | 10028 | 8752 | 14907 | ci |  |
| 4 | e2e/font-style.spec.ts > mui: font controls style the D&D heading, preserve decorations, and follow device overrides | test | 201.0 | 20.21 | 30 | 9941 | 8262 | 16180 | ci |  |
| 5 | e2e/character-layout.spec.ts > mui character folio uses desktop columns and keeps every page within the desktop canvas | test | 167.3 | 20.21 | 30 | 8275 | 6857 | 12287 | ci |  |
| 6 | e2e/friendly-style.spec.ts > mui: center and format the D&D heading without opening CSS | test | 146.9 | 20.21 | 30 | 7268 | 6283 | 11481 | ci |  |
| 7 | e2e/character-layout.spec.ts > html character folio uses desktop columns and keeps every page within the desktop canvas | test | 109.8 | 20.21 | 30 | 5430 | 4293 | 8490 | ci |  |
| 8 | e2e/examples.spec.ts > mui previews the D&D character sheet and retains answers between its pages | test | 106.5 | 20.21 | 30 | 5270 | 4438 | 8049 | ci |  |
| 9 | e2e/font-style.spec.ts > html: font controls style the D&D heading, preserve decorations, and follow device overrides | test | 90.6 | 20.21 | 30 | 4479 | 3658 | 6882 | ci |  |
| 10 | e2e/friendly-style.spec.ts > html: center and format the D&D heading without opening CSS | test | 83.6 | 20.21 | 30 | 4137 | 3480 | 6442 | ci |  |
| 11 | e2e/focused-preview.spec.ts > Preview preserves editing panels and keeps diagnostics optional | test | 75.0 | 20.21 | 30 | 3709 | 3104 | 5565 | ci |  |
| 12 | packages/renderer/src/renderer.test.tsx > a document shaped in ways the type forbids > draws no more rows than validation will check | test | 71.5 | 39.36 | 60 | 1817 | 1663 | 2483 | ci |  |
| 13 | e2e/examples.spec.ts > html previews the D&D character sheet and retains answers between its pages | test | 66.4 | 20.21 | 30 | 3286 | 2865 | 4789 | ci |  |
| 14 | e2e/examples.spec.ts > browses examples without losing the original draft or edited examples | test | 65.3 | 20.21 | 30 | 3231 | 2872 | 4553 | ci |  |
| 15 | e2e/preview-navigation.spec.ts > mui starts each preview page at the top and restores keyboard navigation | test | 63.2 | 20.21 | 30 | 3127 | 2743 | 4851 | ci |  |
| 16 | e2e/palettes.spec.ts > editing chrome distinguishes fields, selection, hover, and focus in both palettes | test | 58.3 | 20.21 | 30 | 2886 | 2533 | 4151 | ci |  |
| 17 | e2e/images.spec.ts > mui: images and backgrounds load, fit, embed, clear, and undo | test | 57.1 | 20.21 | 30 | 2825 | 2499 | 4099 | ci |  |
| 18 | e2e/images.spec.ts > html: images and backgrounds load, fit, embed, clear, and undo | test | 55.5 | 20.21 | 30 | 2744 | 2553 | 3921 | ci |  |
| 19 | e2e/panel-resize.spec.ts > keyboard resizing, canceled drags, and default reset keep selection and accessible separator values intact | test | 55.4 | 20.21 | 30 | 2742 | 2473 | 3989 | ci |  |
| 20 | e2e/palettes.spec.ts > new palettes keep header controls and the gallery accessible on a narrow screen | test | 51.6 | 20.21 | 30 | 2553 | 2273 | 3750 | ci |  |
| 21 | e2e/preview-navigation.spec.ts > html starts each preview page at the top and restores keyboard navigation | test | 49.7 | 20.21 | 30 | 2460 | 2108 | 3745 | ci |  |
| 22 | e2e/authoring-presets.spec.ts > mui presets are editable, exportable, and usable on a phone | test | 49.7 | 20.21 | 30 | 2456 | 2158 | 3305 | ci |  |
| 23 | e2e/palettes.spec.ts > mui: chrome palettes preserve form styling and answers in explicit and system modes | test | 49.1 | 20.21 | 30 | 2428 | 2190 | 3656 | ci |  |
| 24 | e2e/density.spec.ts > mui imports density, inherits it, and keeps section overrides and errors usable | test | 48.6 | 20.21 | 30 | 2405 | 2075 | 3351 | ci |  |
| 25 | e2e/inline-fields.spec.ts > mui inline fields keep labels, control widths, errors, and keyboard input usable | test | 48.2 | 20.21 | 30 | 2384 | 2195 | 3212 | ci |  |
| 26 | e2e/palettes.spec.ts > html: chrome palettes preserve form styling and answers in explicit and system modes | test | 42.0 | 20.21 | 30 | 2079 | 1835 | 3151 | ci |  |
| 27 | e2e/options-editor.spec.ts > mui: authors choice labels, typed values, and order without JSON | test | 41.7 | 20.21 | 30 | 2061 | 1847 | 2939 | ci |  |
| 28 | e2e/runtime-accessibility.spec.ts > mui dark runtime catalogue has accessible names, descriptions, and browser markup | test | 41.6 | 20.21 | 30 | 2057 | 1887 | 2847 | ci |  |
| 29 | e2e/panel-resize.spec.ts > both panel widths persist across reload, kits, preview, collapse, and smaller windows without changing the form | test | 40.6 | 20.21 | 30 | 2009 | 1761 | 2885 | ci |  |
| 30 | e2e/authoring-presets.spec.ts > html presets are editable, exportable, and usable on a phone | test | 40.5 | 20.21 | 30 | 2003 | 1821 | 2568 | ci |  |

File rows (per-file time the tests do not account for) are small here: the costliest, `packages/designer/src/panels/Binding.test.tsx`, is 9.3 test-seconds a day and ranks 237th. Vitest's per-file time leaves out module import and environment setup, so these rows understate setup cost. Playwright reports give no per-file time.

Ignored rows: none (`ignore.jsonl` does not exist). No entries proposed.

## Flaky

No test is ranked flaky: 6187 outcomes in 3181 test-commit pairs, 0 events, 0 single failures, 0 red, 0 outage commits. Every count is a lower bound.

- One commit in the window failed and then passed (rule step 1). Its first attempt failed before any job started a step (the CI provider refused to start the jobs), so it holds no test outcomes and is left out of the qualifying runs; its second attempt's reports are all passes. The slow sample holds no `flaky` status.
- The other failed runs in the window were never re-run on the same commit, so the rule does not count them: the `verify` failures stopped at the dependency audit; one `browser` failure predates the reporter; three failed both Playwright attempts (two dependency-update pull requests on `e2e/images.spec.ts`, and one branch on `e2e/panel-resize.spec.ts` that its next commit fixed). From reading them, these are real failures, not flakes.
- Retry results are visible for Playwright (one retry in CI, and `failOnFlakyTests` fails the job on a pass-on-retry); Vitest runs no retries, so a Vitest flake shows only as a failed job.
- No suspect, so no local confirmation runs.

Red (broken, not flaky): none. Outage commits: none.

## Checks and deviations

- Fixtures: 29 of 29 passed (common, coverage, reports, rank and flaky, plus verdict and group). `verify --check coverage` and `verify --check reports` pass.
- Inventory: `vitest list` parses statically and does not expand parametrised titles, so the Vitest ids come from a full run of the suite at the pinned commit in a detached copy; Playwright ids from `--list` on both configs.
- Two files report one full test title more than once (`test/kit-defaults.test.tsx`, `packages/core/src/depth.test.ts`: `it.each` titles that format to the same text, one cut short with "…"). The flattening numbers the repeats `#2`, `#3` in report order, in the inventory and the CI reports alike.
- Canaries ran in the detached copy, never in the repo: a 2-second test beside a `verify` file ranked first of 30 rows with mean 2009 ms, above every neighbour with a lower mean; a counter test failing every third run gave local runs pass, pass, fail, pass, pass, fail (CONFIRMED) and a `flaky` row with contradicted 1.
- Weak and dupes were not chosen for this run; their last results are in the previous report (2026-11-25).
