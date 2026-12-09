# Hill-climb report: the form editor

Branch `claude/hill-climb-form-editor-d217d8`, cut from `main` at `363239d` and later rebased onto `1836adc`, which renamed its commits; the last code commit is `f7f819d`. The climb ran unattended and opened no pull request; one was opened after the human reviewed the result in the running app.

> **Landed as (2026-12-09).** The sections below describe the climb as it ran and are not updated. Before merging, the class the compact style targets was renamed `fs-binding__kind` after the glossary's name for a binding mode, and its selector now spares every row whose control takes the whole width. The merge also added two sentences to `docs/spec/04-shell.md` and `docs/spec/06-inspector.md` and two Playwright tests in `e2e/viewport.spec.ts` for the viewport switch at a phone and a desktop width. CI then showed that round 3's own row cost a wide fallback font (Linux CI's) a whole extra toolbar row, leaving Preview on a phone under its 400px canvas floor, so the switch now fills the rest of whichever row it wraps onto instead of always taking its own.

> **Caveat.** The `hill-climb` skill is a pilot. On the one task where it was compared against a reference, its output beat the reference about as often as it lost. The judges share the writer's model family, so the gain below is a model-judged improvement, not proof that the editor is better for a person.

## Score

|                                         | Mean | Judges           | Spread     |
| --------------------------------------- | ---- | ---------------- | ---------- |
| Baseline (`363239d`)                    | 5.03 | 3 × Opus 5.5     | 5.0 to 5.1 |
| Final (`c8f010b` look)                  | 5.80 | 3 fresh Opus 5.5 | 5.7 to 6.0 |
| Deliberately damaged copy (calibration) | 3.5  | 1 × Opus 5.5     |            |

Noise floor: 0.1, the spread of the three baseline scores. The final mean beats the baseline by 0.77. The final rescore spread was 0.3, so 0.1 understated the noise. Round 1's +0.12 sits inside that wider noise, but the overall gain is well clear of it.

Rubric-blind comparison of baseline against final (judges never saw the rubric, each order run separately): **4 of 4 preferred the final version.** Opus 5.5 with the baseline first: final, medium confidence. Opus 5.5 with the final first: final, high. Fable 5.2 with the baseline first: final, medium. Fable 5.2 with the final first: final, medium. The cost they named was about 14 px less canvas height on a phone, and smaller source-picker selects (about 24 px) to tap there.

Score line by round: 5.03 → 5.15 → 5.70 → 6.00, then 5.80, 6.00 and 5.70 (all three rejected; the plateau rule stopped the climb).

## Kept rounds

| Round | Commit    | Change                                                                                                                   | Judged                                                   |
| ----- | --------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| 1     | `be10fc0` | The per-property source picker ("Value") is drawn compact and muted above the value                                      | 5.15                                                     |
| 2     | `895b9d4` | Settings tabs pad 8px instead of 10px, so Properties, Style, Actions and Rules fit on one line at the default 288px pane | 5.70                                                     |
| 3     | `c8f010b` | Below 560px of toolbar width, the viewport switch takes its own row of four 40px-tall buttons                            | 6.00                                                     |
| fix   | `fb984ef` | Round 1's compact picker no longer applies to a bound row, where the spec has the picker take the whole row              | not re-judged: the scored screenshots are byte-identical |
| fix   | `f7f819d` | The compact picker keeps a 24px minimum height, the target size the stylesheet keeps elsewhere                           | not re-judged                                            |

## Rejected rounds

| Round | Change                                                                                                  | Judged | Why                      |
| ----- | ------------------------------------------------------------------------------------------------------- | ------ | ------------------------ |
| 4     | A label with a source picker aligns with the picker's line instead of floating between picker and value | 5.80   | below the best (6.00)    |
| 5     | Undo, Redo and JSON drawn as bordered buttons like the rest of the designer's buttons                   | 6.00   | not past the noise floor |
| 6     | The narrow-layout drawer takes the whole width below 480px                                              | 5.70   | below the best           |

## Screenshots

The populated sample form, with the email field selected and its settings open.

|                         | Before                                                                  | After                                                                 |
| ----------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Desktop, 1440×900       | ![before desktop](form-editor-hill-climb/before-desktop.png)                 | ![after desktop](form-editor-hill-climb/after-desktop.png)                 |
| 390×844, canvas         | ![before mobile](form-editor-hill-climb/before-mobile.png)                   | ![after mobile](form-editor-hill-climb/after-mobile.png)                   |
| 390×844, settings sheet | ![before mobile settings](form-editor-hill-climb/before-mobile-settings.png) | ![after mobile settings](form-editor-hill-climb/after-mobile-settings.png) |

## Gates on the last code commit

- Typecheck (`tsc --build --force` and `tsc -p tsconfig.eslint.json`), lint (`eslint . --max-warnings 0`) and unit tests (`vitest run`, 89 files, 3594 tests): pass.
- Save and load: pass. A label was edited in the settings panel, the page reloaded, and the label came back from browser storage. This ran every round.
- Prettier `--check` on every changed file: pass.
- Playwright `e2e/viewport.spec.ts` and `e2e/inspector-rows.spec.ts`, `--workers=1`: 19 passed. The first run on `c8f010b` failed 6 tests (`a picker in a rule…` and `a bound property, and Show when, each take the whole row`, at three window sizes) because round 1 had also shrunk the picker in bound rows. The fix commit corrects that, and the rerun passed.
- Not run: the full browser suite (the repo rule keeps it to CI), `pnpm build`, `check-dist`, and repo-wide `format:check`. CI has not run on this branch because there is no pull request.

## Decided on your behalf

- **Target and scope.** The designer's own chrome: the title bar and toolbar, the left pane, the canvas frame and selection, and the settings panel. The playground's top band and the kit-drawn form fields were excluded from scoring and left untouched. Every change is in `packages/designer` (CSS, plus one class name in `Binding.tsx`).
- **Rubric.** Five criteria, each scored 0 to 10: settings panel legibility, desktop layout, the 390px layout, visual hierarchy, and clarity of controls. Each round was the mean of two fresh Opus 5.5 judges. A round was kept if it beat the best by more than 0.1 and no criterion fell by more than 0.5. There is no reference design, so calibration used a deliberately damaged copy (3.5) instead of a reference.
- **The spec over the judges.** In every round the judges' top request was to put the source picker beside the label, with Reset on the same line. `docs/spec/06-inspector.md` explicitly rejects that ("the picker sits above the control, not beside it", and "Reset sits under the label"), giving its reason. Invariant 7 says the spec is not bent to fit, so I kept within it. This is the climb's ceiling. If you want more score on settings legibility, the next step is to revisit that section of the spec, not to make another CSS round.
- **Stopped early.** I stopped at the plateau rule (three rejections in a row) about 20 minutes in, not at the 2½-hour limit. The remaining lever needs the spec decision above, and stopping saved your allowance.
- **Gates without pnpm.** `pnpm typecheck` hung on pnpm's packageManager auto-switch, so I ran the same commands through `node_modules/.bin`.
- **Two related browser specs.** No spec file was changed. I still ran the two specs that cover the toolbar and the property rows, with one worker, and they caught a real regression.
- **New dependencies:** none.

## Skipped or not checked

- Dark theme, tablet width, right-to-left, forced colours, the Plain HTML kit, and the Style, Actions and Rules tabs were never captured or judged.
- The capture leaves the pointer over the last tab it clicked, so that tab shows its hover fill in every screenshot. It was kept constant for every round so that rounds stayed comparable.
- Fable 5.2 judged only the final comparison. No judge was a person.
- Not judged as their own rounds: the smaller source-picker select on a phone (about 24 px tall, at WCAG 2.5.8's 24 px minimum). The bound-row fix was also not judged, but it doesn't change the scored screenshots.

## Spend

7 rounds: 6 scored, the 7th the confirmation phase. 21 Opus 5.5 judge runs and 2 Fable 5.2 judge runs, each about 90k tokens, mostly image cache. Wall time from 09:30 to about 09:55 EST on 2026-12-09.

## What the next round would try

Within the spec: the narrow toolbar still takes about 260 px before the canvas starts. Folding Undo and Redo into icon buttons on one row with the title would save a band. Beyond the spec: an inline source picker beside the label, which needs a decision on `docs/spec/06-inspector.md` first.
