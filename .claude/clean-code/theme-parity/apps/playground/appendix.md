# Theme parity appendix: apps/playground

Commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434. Every figure is tool output. Sources are written `token@scope`; `literal:emotion:<class>` is a Material UI style with its generated hash removed (`.emotion` when it has no label).

## Clusters

| id | theme | text | background | pairs | screens | worst | need | status |
|---|---|---|---|---|---|---|---|---|
| C0001 | desert-dark | `literal:emotion:.MuiFormHelperText-root.Mui-error` | `literal:emotion:.emotion` | 1 | 1 | 4.26 | 4.5 | PROVEN (F1) |
| C0002 | willow-dark | `literal:emotion:.MuiFormHelperText-root.Mui-error` | `literal:emotion:.emotion` | 1 | 1 | 4.26 | 4.5 | PROVEN (F1) |

Resolved since 2026-11-25: C0001 to C0004 and C0006, C0007, C0009, C0010 of that run (`literal:user-agent:::placeholder` on the designer fields and the gallery search) have no failing rows; c831447 (#235) added the placeholder rules. That run's C0005 and C0008 are this run's C0001 and C0002.

## Candidate tables

The `candidates` run over the rows of the 8 D&D Material UI screens in the theme.

```
desert-dark literal:emotion:.MuiFormHelperText-root.Mui-error (rows of the 8 D&D Material UI screens)
{"t":"before","affected":1,"fail":1,"worst":"4.26"}
{"t":"candidate","name":"red[400]","color":"#ef5350","fixed":1,"regressed":0,"still_failing":0,"worst":"4.50"}
{"t":"candidate","name":"red[300] (error.light)","color":"#e57373","fixed":1,"regressed":0,"still_failing":0,"worst":"5.25"}
{"t":"candidate","name":"red[200]","color":"#ef9a9a","fixed":1,"regressed":0,"still_failing":0,"worst":"7.29"}
desert-dark literal:emotion:.MuiFormLabel-root-MuiInputLabel-root.Mui-error (rows of the 8 D&D Material UI screens)
{"t":"before","affected":0,"fail":0,"worst":""}
{"t":"candidate","name":"red[400]","color":"#ef5350","fixed":0,"regressed":0,"still_failing":0,"worst":""}
{"t":"candidate","name":"red[300] (error.light)","color":"#e57373","fixed":0,"regressed":0,"still_failing":0,"worst":""}
{"t":"candidate","name":"red[200]","color":"#ef9a9a","fixed":0,"regressed":0,"still_failing":0,"worst":""}
willow-dark literal:emotion:.MuiFormHelperText-root.Mui-error (rows of the 8 D&D Material UI screens)
{"t":"before","affected":1,"fail":1,"worst":"4.26"}
{"t":"candidate","name":"red[400]","color":"#ef5350","fixed":1,"regressed":0,"still_failing":0,"worst":"4.50"}
{"t":"candidate","name":"red[300] (error.light)","color":"#e57373","fixed":1,"regressed":0,"still_failing":0,"worst":"5.25"}
{"t":"candidate","name":"red[200]","color":"#ef9a9a","fixed":1,"regressed":0,"still_failing":0,"worst":"7.29"}
willow-dark literal:emotion:.MuiFormLabel-root-MuiInputLabel-root.Mui-error (rows of the 8 D&D Material UI screens)
{"t":"before","affected":0,"fail":0,"worst":""}
{"t":"candidate","name":"red[400]","color":"#ef5350","fixed":0,"regressed":0,"still_failing":0,"worst":""}
{"t":"candidate","name":"red[300] (error.light)","color":"#e57373","fixed":0,"regressed":0,"still_failing":0,"worst":""}
{"t":"candidate","name":"red[200]","color":"#ef9a9a","fixed":0,"regressed":0,"still_failing":0,"worst":""}
```

## Proof runs

Each screen rendered twice per dark theme, once as served and once with `character-theme.ts` served with the edit; rows compared by key.

| value | screens rendered | cluster rows | now pass | worst before | worst after | regressed | unmatched | status |
|---|---|---|---|---|---|---|---|---|
| #ef5350 | 16 | 2 | 2 | 4.26 | 4.50 | 0 | 0 | PROVEN |
| #e57373 | 16 | 2 | 2 | 4.26 | 5.25 | 0 | 0 | PROVEN |

Rows whose colours changed, for `#ef5350`:

```
validated/dnd-character-sheet/mui|desert-dark|218-fix #f44336/#242321 4.26 -> #ef5350/#242321 4.50 PASS
validated/dnd-character-sheet/mui|willow-dark|218-fix #f44336/#242321 4.26 -> #ef5350/#242321 4.50 PASS
```

## Fixed colours

None: `parity` found no key whose text or background colour stays the same in all four themes.

## Undecided groups

| theme | reason | background | pairs | screens |
|---|---|---|---|---|
| desert-dark | overlap | `--fs-bg-panel@.fs-shell:where([data-fs-theme='dark'])` | 223 | 7 |
| desert-light | overlap | `--fs-bg-panel@.fs-shell` | 223 | 7 |
| willow-dark | overlap | `--fs-bg-panel@.fs-shell:where([data-fs-theme='dark'])` | 223 | 7 |
| willow-light | overlap | `--fs-bg-panel@.fs-shell` | 223 | 7 |
| desert-dark | transform | `literal:emotion:.emotion` | 167 | 11 |
| desert-light | transform | `literal:emotion:.emotion` | 167 | 11 |
| willow-dark | transform | `literal:emotion:.emotion` | 167 | 11 |
| willow-light | transform | `literal:emotion:.emotion` | 167 | 11 |
| desert-dark | overlap | `literal:emotion:.emotion` | 55 | 7 |
| desert-light | overlap | `literal:emotion:.emotion` | 55 | 7 |
| willow-dark | overlap | `literal:emotion:.emotion` | 55 | 7 |
| willow-light | overlap | `literal:emotion:.emotion` | 55 | 7 |
| desert-dark | overlap | `--pg-surface@.pg-app[data-pg-theme='dark']` | 36 | 6 |
| desert-dark | transform | `--sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"]` | 36 | 3 |
| desert-light | overlap | `--pg-surface@.pg-app` | 36 | 6 |
| desert-light | transform | `--sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"]` | 36 | 3 |
| willow-dark | overlap | `--pg-surface@.pg-app[data-pg-theme='dark']` | 36 | 6 |
| willow-dark | transform | `--sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"]` | 36 | 3 |
| willow-light | overlap | `--pg-surface@.pg-app` | 36 | 6 |
| willow-light | transform | `--sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"]` | 36 | 3 |
| desert-dark | overlap | `--pg-soft@.pg-app[data-pg-theme='dark']` | 12 | 6 |
| desert-light | overlap | `--pg-soft@.pg-app` | 12 | 6 |
| willow-dark | overlap | `--pg-soft@.pg-app[data-pg-theme='dark']` | 12 | 6 |
| willow-light | overlap | `--pg-soft@.pg-app` | 12 | 6 |
| desert-dark | transform | `literal:emotion:.MuiPaper-root-MuiCard-root` | 9 | 8 |
| desert-light | transform | `literal:emotion:.MuiPaper-root-MuiCard-root` | 9 | 8 |
| willow-dark | transform | `literal:emotion:.MuiPaper-root-MuiCard-root` | 9 | 8 |
| willow-light | transform | `literal:emotion:.MuiPaper-root-MuiCard-root` | 9 | 8 |
| desert-dark | gradient | `--fsh-surface@.fsh-screen:where([data-fsh-theme='dark'])` | 6 | 3 |
| desert-dark | gradient | `literal:emotion:.emotion` | 6 | 3 |
| desert-dark | overlap | `--variant-containedBg@.MuiButtonBase-root-MuiButton-root` | 6 | 6 |
| desert-light | gradient | `--fsh-surface@.fsh-screen` | 6 | 3 |
| desert-light | gradient | `literal:emotion:.emotion` | 6 | 3 |
| desert-light | overlap | `--variant-containedBg@.MuiButtonBase-root-MuiButton-root` | 6 | 6 |
| willow-dark | gradient | `--fsh-surface@.fsh-screen:where([data-fsh-theme='dark'])` | 6 | 3 |
| willow-dark | gradient | `literal:emotion:.emotion` | 6 | 3 |
| willow-dark | overlap | `--variant-containedBg@.MuiButtonBase-root-MuiButton-root` | 6 | 6 |
| willow-light | gradient | `--fsh-surface@.fsh-screen` | 6 | 3 |
| willow-light | gradient | `literal:emotion:.emotion` | 6 | 3 |
| willow-light | overlap | `--variant-containedBg@.MuiButtonBase-root-MuiButton-root` | 6 | 6 |
| desert-dark | overlap | `--fs-bg-field@.fs-shell:where([data-fs-theme='dark'])` | 5 | 5 |
| desert-dark | overlap | `--fs-primary@.pg-app[data-pg-palette='desert'] .fs-shell` | 5 | 5 |
| desert-light | overlap | `--fs-bg-field@.fs-shell` | 5 | 5 |
| desert-light | overlap | `--fs-primary@.pg-app[data-pg-palette='desert'] .fs-shell` | 5 | 5 |
| willow-dark | overlap | `--fs-bg-field@.fs-shell:where([data-fs-theme='dark'])` | 5 | 5 |
| willow-dark | overlap | `--fs-primary@.fs-shell:where([data-fs-theme='dark'])` | 5 | 5 |
| willow-light | overlap | `--fs-bg-field@.fs-shell` | 5 | 5 |
| willow-light | overlap | `--fs-primary@.fs-shell` | 5 | 5 |
| desert-dark | gradient | `literal:emotion:.MuiPaper-root-MuiAlert-root` | 1 | 1 |
| desert-dark | overlap | `--fsh-surface@.fsh-screen:where([data-fsh-theme='dark'])` | 1 | 1 |
| desert-light | overlap | `--fsh-surface@.fsh-screen` | 1 | 1 |
| willow-dark | gradient | `literal:emotion:.MuiPaper-root-MuiAlert-root` | 1 | 1 |
| willow-dark | overlap | `--fsh-surface@.fsh-screen:where([data-fsh-theme='dark'])` | 1 | 1 |
| willow-light | overlap | `--fsh-surface@.fsh-screen` | 1 | 1 |

## With the departures of decision 2

Not the run's result. The first sweep, collected with the inert skip and the uniform-scale measurement (software-factory #65), main `measure` summary, then its proof of F1 (cluster rows include the two error labels):

```
{"t":"summary","nodes":104916,"PASS":21550,"FAIL":4,"UNDECIDED":62,"SKIPPED":82412,"EXEMPT":888,"undecided_by_reason":{"gradient":50,"overlap":12},"undecided_share":"0.0028","colour_share":"0.0000","result":"PASS"}
#ef5350: 16 renders, 4 cluster rows, 4 pass after, worst 4.26 -> 4.50, regressed 0, unmatched 0
#e57373: 16 renders, 4 cluster rows, 4 pass after, worst 4.26 -> 5.25, regressed 0, unmatched 0
```

## Ground truth (seed 20261208)

```
preview/dnd-character-sheet/html/step-4|desert-dark|212 bg_src=--fs-bg-panel@.fs-shell:where([data-fs-theme='dark']) alpha=false computed=#202e27 pixel=rgb(32, 46, 39)
preview/dnd-character-sheet/html/step-4|desert-dark|215 bg_src=--fsh-surface@.fsh-screen:where([data-fsh-theme='dark']) alpha=false computed=#16181d pixel=rgb(22, 24, 29)
shell/viewport-fixed|desert-dark|218 bg_src=literal:emotion:.emotion alpha=false computed=#121212 pixel=rgb(18, 18, 18)
shell/inspector-select-properties|desert-dark|181 bg_src=--fs-bg-panel@.fs-shell:where([data-fs-theme='dark']) alpha=true computed=#202e27 pixel=rgb(32, 46, 39)
preview/dnd-character-sheet/mui|desert-dark|242 bg_src=--sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"] alpha=true computed=#2b2927 pixel=rgb(42, 40, 38)
edit/dnd-character-sheet/html|desert-dark|587 bg_src=--fsh-surface@.fsh-screen:where([data-fsh-theme='dark']) alpha=false computed=#16181d pixel=rgb(22, 24, 29)
shell/language|desert-dark|212 bg_src=--fsh-surface@.fsh-screen:where([data-fsh-theme='dark']) alpha=false computed=#16181d pixel=rgb(22, 24, 29)
shell/tree|desert-dark|2 bg_src=--pg-surface@.pg-app[data-pg-theme='dark'] alpha=false computed=#202e27 pixel=rgb(32, 46, 39)
validated/equipment-inspection/html|desert-dark|218 bg_src=--fsh-surface@.fsh-screen:where([data-fsh-theme='dark']) alpha=false computed=#16181d pixel=rgb(22, 24, 29)
edit/draft/html|desert-dark|175 bg_src=--fs-bg-panel@.fs-shell:where([data-fs-theme='dark']) alpha=false computed=#202e27 pixel=rgb(32, 46, 39)
shell/inspector-rules|desert-light|213 bg_src=--fs-bg-panel@.fs-shell alpha=false computed=#eceeed pixel=rgb(236, 238, 237)
preview/job-application/html|desert-light|227 bg_src=--fsh-surface@.fsh-screen alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
preview/expense-report/mui|desert-light|220 bg_src=literal:emotion:.emotion alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
preview/dnd-character-sheet/html|desert-light|222 bg_src=--sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"] alpha=true computed=#f8f8f8 pixel=rgb(248, 248, 248)
edit/dnd-character-sheet/mui|desert-light|251 bg_src=--sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"] alpha=true computed=#f8f8f8 pixel=rgb(248, 248, 248)
edit/dnd-character-sheet/mui|desert-light|677 bg_src=literal:emotion:.emotion alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
shell/inspector-actions|desert-light|218 bg_src=--fs-bg-panel@.fs-shell alpha=false computed=#eceeed pixel=rgb(236, 238, 237)
edit/dnd-character-sheet/html|desert-light|477 bg_src=--fsh-surface@.fsh-screen alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
validated/project-brief/mui|desert-light|2 bg_src=--pg-surface@.pg-app alpha=false computed=#eceeed pixel=rgb(236, 238, 237)
preview/volunteer-signup/mui|desert-light|219 bg_src=literal:emotion:.emotion alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
preview/dnd-character-sheet/html/step-6|willow-dark|201 bg_src=--fs-bg-panel@.fs-shell:where([data-fs-theme='dark']) alpha=false computed=#202e27 pixel=rgb(32, 46, 39)
edit/dnd-character-sheet/html|willow-dark|490 bg_src=--fsh-surface@.fsh-screen:where([data-fsh-theme='dark']) alpha=false computed=#16181d pixel=rgb(22, 24, 29)
edit/dnd-character-sheet/mui|willow-dark|490 bg_src=literal:emotion:.emotion alpha=false computed=#242321 pixel=rgb(36, 35, 33)
preview/dnd-character-sheet/mui|willow-dark|385 bg_src=--sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"] alpha=true computed=#2b2927 pixel=rgb(42, 40, 38)
shell/inspector-style|willow-dark|175 bg_src=--fs-bg-panel@.fs-shell:where([data-fs-theme='dark']) alpha=true computed=#202e27 pixel=rgb(32, 46, 39)
shell/gallery|willow-dark|85 bg_src=--pg-soft@.pg-app[data-pg-theme='dark'] alpha=false computed=#18231f pixel=rgb(24, 35, 31)
shell/inspector-actions|willow-dark|191 bg_src=literal:emotion:.emotion alpha=false computed=#121212 pixel=rgb(18, 18, 18)
validated/equipment-inspection/html|willow-dark|216 bg_src=--fsh-surface@.fsh-screen:where([data-fsh-theme='dark']) alpha=false computed=#16181d pixel=rgb(22, 24, 29)
validated/volunteer-signup/html|willow-dark|222 bg_src=--fsh-surface@.fsh-screen:where([data-fsh-theme='dark']) alpha=false computed=#16181d pixel=rgb(22, 24, 29)
edit/contact-request/mui|willow-dark|219 bg_src=--fs-bg-panel@.fs-shell:where([data-fs-theme='dark']) alpha=false computed=#202e27 pixel=rgb(32, 46, 39)
edit/customer-feedback/mui|willow-light|158 bg_src=--fs-bg-panel@.fs-shell alpha=false computed=#eceeed pixel=rgb(236, 238, 237)
edit/expense-report/html|willow-light|225 bg_src=--fsh-surface@.fsh-screen alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
edit/dnd-character-sheet/mui|willow-light|286 bg_src=literal:emotion:.emotion alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
edit/dnd-character-sheet/mui|willow-light|1 bg_src=--pg-soft@.pg-app alpha=false computed=#e2e5e3 pixel=rgb(226, 229, 227)
shell/inspector-rules|willow-light|165 bg_src=--fs-bg-panel@.fs-shell alpha=true computed=#eceeed pixel=rgb(236, 238, 237)
preview/dnd-character-sheet/mui|willow-light|266 bg_src=--sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"] alpha=true computed=#f8f8f8 pixel=rgb(248, 248, 248)
edit/project-brief/html|willow-light|237 bg_src=--fsh-surface@.fsh-screen alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
edit/event-registration/mui|willow-light|206 bg_src=literal:emotion:.MuiPaper-root-MuiCard-root alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
edit/event-registration/mui|willow-light|180 bg_src=--fs-bg-panel@.fs-shell alpha=false computed=#eceeed pixel=rgb(236, 238, 237)
edit/customer-feedback/html|willow-light|190 bg_src=--fs-bg-panel@.fs-shell alpha=false computed=#eceeed pixel=rgb(236, 238, 237)
{"t":"summary","samples":40,"off":0,"result":"PASS"}
```

## Blocked screens and routes not rendered

None blocked. Every planned screen was collected in every theme.
