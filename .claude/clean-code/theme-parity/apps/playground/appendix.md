# Theme parity appendix: apps/playground

Commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434. Every figure is tool output. Sources are written `token@scope`; `literal:emotion:<class>` is a Material UI style with its generated hash removed (`.emotion` when it has no label).

## Clusters

| id | theme | text | background | pairs | screens | worst | need | status |
|---|---|---|---|---|---|---|---|---|
| C0001 | desert-dark | `literal:emotion:.MuiFormHelperText-root.Mui-error` | `literal:emotion:.emotion` | 1 | 1 | 4.26 | 4.5 | PROVEN (F1) |
| C0002 | desert-dark | `literal:emotion:.MuiFormLabel-root-MuiInputLabel-root.Mui-error` | `literal:emotion:.emotion` | 1 | 1 | 4.26 | 4.5 | PROVEN (F1) |
| C0003 | willow-dark | `literal:emotion:.MuiFormHelperText-root.Mui-error` | `literal:emotion:.emotion` | 1 | 1 | 4.26 | 4.5 | PROVEN (F1) |
| C0004 | willow-dark | `literal:emotion:.MuiFormLabel-root-MuiInputLabel-root.Mui-error` | `literal:emotion:.emotion` | 1 | 1 | 4.26 | 4.5 | PROVEN (F1) |

Resolved since 2026-11-25: C0001 to C0004 and C0006, C0007, C0009, C0010 of that run (`literal:user-agent:::placeholder` on the designer fields and the gallery search) have no failing rows; c831447 (#235) added the placeholder rules. That run's C0005 and C0008 are this run's C0001 and C0003.

## Candidate tables

The `candidates` run over the rows of the 8 D&D Material UI screens in the theme.

```
desert-dark literal:emotion:.MuiFormHelperText-root.Mui-error (rows of the 9 D&D Material UI screens)
{"t":"before","affected":1,"fail":1,"worst":"4.26"}
{"t":"candidate","name":"red[400]","color":"#ef5350","fixed":1,"regressed":0,"still_failing":0,"worst":"4.50"}
{"t":"candidate","name":"red[300] (error.light)","color":"#e57373","fixed":1,"regressed":0,"still_failing":0,"worst":"5.25"}
{"t":"candidate","name":"red[200]","color":"#ef9a9a","fixed":1,"regressed":0,"still_failing":0,"worst":"7.29"}
desert-dark literal:emotion:.MuiFormLabel-root-MuiInputLabel-root.Mui-error (rows of the 9 D&D Material UI screens)
{"t":"before","affected":1,"fail":1,"worst":"4.26"}
{"t":"candidate","name":"red[400]","color":"#ef5350","fixed":1,"regressed":0,"still_failing":0,"worst":"4.50"}
{"t":"candidate","name":"red[300] (error.light)","color":"#e57373","fixed":1,"regressed":0,"still_failing":0,"worst":"5.25"}
{"t":"candidate","name":"red[200]","color":"#ef9a9a","fixed":1,"regressed":0,"still_failing":0,"worst":"7.29"}
willow-dark literal:emotion:.MuiFormHelperText-root.Mui-error (rows of the 9 D&D Material UI screens)
{"t":"before","affected":1,"fail":1,"worst":"4.26"}
{"t":"candidate","name":"red[400]","color":"#ef5350","fixed":1,"regressed":0,"still_failing":0,"worst":"4.50"}
{"t":"candidate","name":"red[300] (error.light)","color":"#e57373","fixed":1,"regressed":0,"still_failing":0,"worst":"5.25"}
{"t":"candidate","name":"red[200]","color":"#ef9a9a","fixed":1,"regressed":0,"still_failing":0,"worst":"7.29"}
willow-dark literal:emotion:.MuiFormLabel-root-MuiInputLabel-root.Mui-error (rows of the 9 D&D Material UI screens)
{"t":"before","affected":1,"fail":1,"worst":"4.26"}
{"t":"candidate","name":"red[400]","color":"#ef5350","fixed":1,"regressed":0,"still_failing":0,"worst":"4.50"}
{"t":"candidate","name":"red[300] (error.light)","color":"#e57373","fixed":1,"regressed":0,"still_failing":0,"worst":"5.25"}
{"t":"candidate","name":"red[200]","color":"#ef9a9a","fixed":1,"regressed":0,"still_failing":0,"worst":"7.29"}
```

## Proof runs

Each screen rendered twice per dark theme, once as served and once with `character-theme.ts` served with the edit; rows compared by key.

| value | screens rendered | cluster rows | now pass | worst before | worst after | regressed | unmatched | status |
|---|---|---|---|---|---|---|---|---|
| #ef5350 | 16 | 4 | 4 | 4.26 | 4.50 | 0 | 0 | PROVEN |
| #e57373 | 16 | 4 | 4 | 4.26 | 5.25 | 0 | 0 | PROVEN |

Rows whose colours changed, for `#ef5350`:

```
validated/dnd-character-sheet/mui|desert-dark|216-fix #f44336/#242321 4.26 -> #ef5350/#242321 4.50 PASS
validated/dnd-character-sheet/mui|desert-dark|218-fix #f44336/#242321 4.26 -> #ef5350/#242321 4.50 PASS
validated/dnd-character-sheet/mui|willow-dark|216-fix #f44336/#242321 4.26 -> #ef5350/#242321 4.50 PASS
validated/dnd-character-sheet/mui|willow-dark|218-fix #f44336/#242321 4.26 -> #ef5350/#242321 4.50 PASS
```

## Proof canary

```
desert-dark
{"t":"before","affected":1,"fail":1,"worst":"3.10"}
{"t":"candidate","name":"#9ca3af","color":"#9ca3af","fixed":1,"regressed":0,"still_failing":0,"worst":"5.92"}
{"t":"pair","id":"canary-token-desert-dark-proof","screen":"edit/contact-request/html","theme":"desert-dark","key":"canary|token","bucket":"PASS","reason":"","ratio":"5.92","need":"4.5","large":false,"fg":"#9ca3af","bg":"#1e2735","fg_src":"--tp-canary-text@#tp-canaries","bg_src":"--tp-canary-card@#tp-canaries"}
willow-dark
{"t":"before","affected":1,"fail":1,"worst":"3.10"}
{"t":"candidate","name":"#9ca3af","color":"#9ca3af","fixed":1,"regressed":0,"still_failing":0,"worst":"5.92"}
{"t":"pair","id":"canary-token-willow-dark-proof","screen":"edit/contact-request/html","theme":"willow-dark","key":"canary|token","bucket":"PASS","reason":"","ratio":"5.92","need":"4.5","large":false,"fg":"#9ca3af","bg":"#1e2735","fg_src":"--tp-canary-text@#tp-canaries","bg_src":"--tp-canary-card@#tp-canaries"}
```

## Fixed colours

None: `parity` found no key whose text or background colour stays the same in all four themes.

## Undecided groups

| theme | reason | background | pairs | screens |
|---|---|---|---|---|
| desert-dark | gradient | `--fsh-surface@.fsh-screen:where([data-fsh-theme='dark'])` | 6 | 3 |
| desert-dark | gradient | `literal:emotion:.emotion` | 6 | 3 |
| desert-light | gradient | `--fsh-surface@.fsh-screen` | 6 | 3 |
| desert-light | gradient | `literal:emotion:.emotion` | 6 | 3 |
| willow-dark | gradient | `--fsh-surface@.fsh-screen:where([data-fsh-theme='dark'])` | 6 | 3 |
| willow-dark | gradient | `literal:emotion:.emotion` | 6 | 3 |
| willow-light | gradient | `--fsh-surface@.fsh-screen` | 6 | 3 |
| willow-light | gradient | `literal:emotion:.emotion` | 6 | 3 |
| desert-dark | gradient | `literal:emotion:.MuiPaper-root-MuiAlert-root` | 1 | 1 |
| desert-dark | overlap | `--fs-bg-panel@.fs-shell:where([data-fs-theme='dark'])` | 1 | 1 |
| desert-dark | overlap | `--fsh-surface@.fsh-screen:where([data-fsh-theme='dark'])` | 1 | 1 |
| desert-dark | overlap | `literal:emotion:.emotion` | 1 | 1 |
| desert-light | overlap | `--fs-bg-panel@.fs-shell` | 1 | 1 |
| desert-light | overlap | `--fsh-surface@.fsh-screen` | 1 | 1 |
| desert-light | overlap | `literal:emotion:.emotion` | 1 | 1 |
| willow-dark | gradient | `literal:emotion:.MuiPaper-root-MuiAlert-root` | 1 | 1 |
| willow-dark | overlap | `--fs-bg-panel@.fs-shell:where([data-fs-theme='dark'])` | 1 | 1 |
| willow-dark | overlap | `--fsh-surface@.fsh-screen:where([data-fsh-theme='dark'])` | 1 | 1 |
| willow-dark | overlap | `literal:emotion:.emotion` | 1 | 1 |
| willow-light | overlap | `--fs-bg-panel@.fs-shell` | 1 | 1 |
| willow-light | overlap | `--fsh-surface@.fsh-screen` | 1 | 1 |
| willow-light | overlap | `literal:emotion:.emotion` | 1 | 1 |

## Supplementary `measure` summaries

None of these is the run's result.

```
inert rows 1408, scaled rows 852
letter {"t":"summary","nodes":104916,"PASS":20704,"FAIL":2,"UNDECIDED":2318,"SKIPPED":81004,"EXEMPT":888,"undecided_by_reason":{"gradient":50,"overlap":1420,"transform":848},"undecided_share":"0.1006","colour_share":"0.0000","result":"FAIL"}
inert rows as collected {"t":"summary","nodes":1408,"PASS":0,"FAIL":0,"UNDECIDED":0,"SKIPPED":1408,"EXEMPT":0,"undecided_by_reason":{},"undecided_share":"0.0000","colour_share":"0.0000","result":"FAIL"}
```

## Ground truth (seed 20261208)

```
preview/dnd-character-sheet/html/step-4|desert-dark|212 bg_src=--fs-bg-panel@.fs-shell:where([data-fs-theme='dark']) alpha=false computed=#202e27 pixel=rgb(32, 46, 39)
preview/dnd-character-sheet/html/step-4|desert-dark|215 bg_src=--fsh-surface@.fsh-screen:where([data-fsh-theme='dark']) alpha=false computed=#16181d pixel=rgb(22, 24, 29)
shell/save-error|desert-dark|205 bg_src=literal:emotion:.emotion alpha=false computed=#121212 pixel=rgb(18, 18, 18)
shell/inspector-select-properties|desert-dark|181 bg_src=--fs-bg-panel@.fs-shell:where([data-fs-theme='dark']) alpha=true computed=#202e27 pixel=rgb(32, 46, 39)
preview/dnd-character-sheet/mui|desert-dark|241 bg_src=--sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"] alpha=true computed=#2b2927 pixel=rgb(42, 40, 38)
edit/dnd-character-sheet/html|desert-dark|610 bg_src=--fsh-surface@.fsh-screen:where([data-fsh-theme='dark']) alpha=false computed=#16181d pixel=rgb(22, 24, 29)
shell/json-dialog-errors|desert-dark|229 bg_src=--fs-bg-well@.fs-shell:where([data-fs-theme='dark']) alpha=false computed=#131d18 pixel=rgb(19, 29, 24)
shell/settings|desert-dark|181 bg_src=--fs-primary@.pg-app[data-pg-palette='desert'] .fs-shell alpha=false computed=#d8a2bd pixel=rgb(216, 162, 189)
validated/equipment-inspection/html|desert-dark|202 bg_src=--fs-bg-panel@.fs-shell:where([data-fs-theme='dark']) alpha=false computed=#202e27 pixel=rgb(32, 46, 39)
edit/dnd-character-sheet/mui|desert-dark|597 bg_src=literal:emotion:.emotion alpha=false computed=#242321 pixel=rgb(36, 35, 33)
shell/inspector-rules|desert-light|213 bg_src=--fs-bg-panel@.fs-shell alpha=false computed=#eceeed pixel=rgb(236, 238, 237)
preview/job-application/html|desert-light|227 bg_src=--fsh-surface@.fsh-screen alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
preview/dnd-character-sheet/mui/step-4|desert-light|218 bg_src=literal:emotion:.emotion alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
edit/dnd-character-sheet/mui|desert-light|388 bg_src=--sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"] alpha=true computed=#f8f8f8 pixel=rgb(248, 248, 248)
edit/dnd-character-sheet/mui|desert-light|249 bg_src=--sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"] alpha=true computed=#f8f8f8 pixel=rgb(248, 248, 248)
edit/dnd-character-sheet/mui|desert-light|534 bg_src=literal:emotion:.emotion alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
shell/inspector-actions|desert-light|158 bg_src=--fs-bg-panel@.fs-shell alpha=false computed=#eceeed pixel=rgb(236, 238, 237)
edit/dnd-character-sheet/html|desert-light|501 bg_src=--fsh-surface@.fsh-screen alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
validated/project-brief/html|desert-light|222 bg_src=--fsh-surface@.fsh-screen alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
preview/project-brief/mui/step-3|desert-light|222 bg_src=literal:emotion:.emotion alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
preview/dnd-character-sheet/html/step-6|willow-dark|201 bg_src=--fs-bg-panel@.fs-shell:where([data-fs-theme='dark']) alpha=false computed=#202e27 pixel=rgb(32, 46, 39)
edit/dnd-character-sheet/html|willow-dark|490 bg_src=--fsh-surface@.fsh-screen:where([data-fsh-theme='dark']) alpha=false computed=#16181d pixel=rgb(22, 24, 29)
edit/dnd-character-sheet/mui|willow-dark|471 bg_src=literal:emotion:.emotion alpha=false computed=#242321 pixel=rgb(36, 35, 33)
preview/dnd-character-sheet/mui|willow-dark|261 bg_src=--sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"] alpha=true computed=#2b2927 pixel=rgb(42, 40, 38)
shell/inspector-style|willow-dark|177 bg_src=--fs-bg-panel@.fs-shell:where([data-fs-theme='dark']) alpha=true computed=#202e27 pixel=rgb(32, 46, 39)
shell/gallery|willow-dark|38 bg_src=--pg-surface@.pg-app[data-pg-theme='dark'] alpha=false computed=#202e27 pixel=rgb(32, 46, 39)
shell/gallery-empty|willow-dark|19 bg_src=--pg-soft@.pg-app[data-pg-theme='dark'] alpha=false computed=#18231f pixel=rgb(24, 35, 31)
validated/equipment-inspection/html|willow-dark|148 bg_src=--fs-bg-panel@.fs-shell:where([data-fs-theme='dark']) alpha=false computed=#202e27 pixel=rgb(32, 46, 39)
validated/volunteer-signup/html|willow-dark|213 bg_src=--fsh-surface@.fsh-screen:where([data-fsh-theme='dark']) alpha=false computed=#16181d pixel=rgb(22, 24, 29)
edit/customer-feedback/html|willow-dark|0 bg_src=--pg-surface@.pg-app[data-pg-theme='dark'] alpha=false computed=#202e27 pixel=rgb(32, 46, 39)
edit/customer-feedback/mui|willow-light|158 bg_src=--fs-bg-panel@.fs-shell alpha=false computed=#eceeed pixel=rgb(236, 238, 237)
edit/expense-report/html|willow-light|225 bg_src=--fsh-surface@.fsh-screen alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
edit/dnd-character-sheet/mui|willow-light|291 bg_src=literal:emotion:.emotion alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
edit/dnd-character-sheet/mui|willow-light|181 bg_src=--fs-bg-panel@.fs-shell alpha=false computed=#eceeed pixel=rgb(236, 238, 237)
shell/inspector-rules|willow-light|161 bg_src=--fs-bg-panel@.fs-shell alpha=true computed=#eceeed pixel=rgb(236, 238, 237)
preview/dnd-character-sheet/mui|willow-light|257 bg_src=--sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"] alpha=true computed=#f8f8f8 pixel=rgb(248, 248, 248)
edit/project-brief/html|willow-light|3 bg_src=--pg-soft@.pg-app alpha=false computed=#e2e5e3 pixel=rgb(226, 229, 227)
edit/event-registration/html|willow-light|198 bg_src=--fs-bg-panel@.fs-shell alpha=false computed=#eceeed pixel=rgb(236, 238, 237)
edit/event-registration/html|willow-light|173 bg_src=--fs-bg-panel@.fs-shell alpha=false computed=#eceeed pixel=rgb(236, 238, 237)
edit/customer-feedback/html|willow-light|196 bg_src=--fs-bg-panel@.fs-shell alpha=false computed=#eceeed pixel=rgb(236, 238, 237)
{"t":"summary","samples":40,"off":0,"result":"PASS"}
```

## Blocked screens and routes not rendered

None blocked. Every planned screen was collected in every theme.
