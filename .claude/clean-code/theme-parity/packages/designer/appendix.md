# Theme parity appendix: packages/designer

Run at commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434 on 2026-12-08. Every record below is the tool's own output.

## Tool summaries

```
{"t":"summary","planned":208,"collected":208,"blocked":0,"skipped":0,"missing":0,"problems":0,"coverage":"1.0000","result":"PASS"}
{"t":"summary","nodes":14916,"PASS":4146,"FAIL":0,"UNDECIDED":466,"SKIPPED":9872,"EXEMPT":432,"undecided_by_reason":{"overlap":466},"undecided_share":"0.1010","colour_share":"0.0000","result":"FAIL"}
{"t":"summary","themes":2,"keys":7458,"joined":2073,"missing":0,"undecided":5385,"fixed_fg":0,"fixed_bg":0,"fixed_both":0,"fixed_failing":0}
{"t":"summary","pairs":14916,"fail":0,"clusters":0,"top3":0,"top3_share":""}
```

## Clusters

None: the run has no FAIL row.

## Fixed colours

None, passing or failing: each of the 2073 keys joined across the two themes changes both its text and its background colour. Keys with a skipped, exempt or undecided row in either theme are not joined (5385) and not judged here.

## Undecided groups

```
{"t":"undecided","theme":"dark","reason":"overlap","bg":"--fs-bg-panel@.fs-shell:where([data-fs-theme='dark'])","pairs":223,"screens":7}
{"t":"undecided","theme":"light","reason":"overlap","bg":"--fs-bg-panel@.fs-shell","pairs":223,"screens":7}
{"t":"undecided","theme":"dark","reason":"overlap","bg":"--fs-bg-field@.fs-shell:where([data-fs-theme='dark'])","pairs":5,"screens":5}
{"t":"undecided","theme":"dark","reason":"overlap","bg":"--fs-primary@.fs-shell:where([data-fs-theme='dark'])","pairs":5,"screens":5}
{"t":"undecided","theme":"light","reason":"overlap","bg":"--fs-bg-field@.fs-shell","pairs":5,"screens":5}
{"t":"undecided","theme":"light","reason":"overlap","bg":"--fs-primary@.fs-shell","pairs":5,"screens":5}
```

## Lowest measured pair for each text and background source

One line per source pair and theme, the lowest ratio the tool printed for it, lowest first.

```
dark   6.08  need 4.5  #b0bfb0 on #2b3c32  --fs-text-muted@.fs-shell:where([data-fs-theme='dark']) on --fs-bg-hover@.fs-shell:where([data-fs-theme='dark'])  (shell/presets)
dark   6.17  need 4.5  #9bc7a2 on #2b3c32  --fs-primary@.fs-shell:where([data-fs-theme='dark']) on --fs-bg-hover@.fs-shell:where([data-fs-theme='dark'])  (shell/inspector-actions)
dark   6.88  need 4.5  #c8e3ce on #354b3e  --fs-text-selected@.fs-shell:where([data-fs-theme='dark']) on --fs-bg-selected@.fs-shell:where([data-fs-theme='dark'])  (shell/inspector-actions)
dark   7.37  need 4.5  #b0bfb0 on #202e27  --fs-text-muted@.fs-shell:where([data-fs-theme='dark']) on --fs-bg-panel@.fs-shell:where([data-fs-theme='dark'])  (edit/contact-request/html)
dark   7.41  need 4.5  #b5beb3 on #202e27  --fs-text@.fs-shell:where([data-fs-theme='dark']) on --fs-bg-panel@.fs-shell:where([data-fs-theme='dark'])  (shell/inspector-actions)
dark   7.48  need 4.5  #9bc7a2 on #202e27  --fs-primary@.fs-shell:where([data-fs-theme='dark']) on --fs-bg-panel@.fs-shell:where([data-fs-theme='dark'])  (edit/contact-request/html)
dark   8.18  need 4.5  #ff9685 on #131d18  --fs-danger@.fs-shell:where([data-fs-theme='dark']) on --fs-bg-well@.fs-shell:where([data-fs-theme='dark'])  (shell/json-dialog-errors)
dark   8.41  need 4.5  #b0bfb0 on #18231f  --fs-text-muted@.fs-shell:where([data-fs-theme='dark']) on --fs-bg-field@.fs-shell:where([data-fs-theme='dark'])  (edit/contact-request/html)
dark   8.41  need 4.5  #b0bfb0 on #18231f  --fs-text-muted@.fs-shell:where([data-fs-theme='dark']) on --fs-bg-app@.fs-shell:where([data-fs-theme='dark'])  (edit/dnd-character-sheet/html)
dark   8.53  need 4.5  #18231f on #9bc7a2  --fs-primary-text@.fs-shell:where([data-fs-theme='dark']) on --fs-primary@.fs-shell:where([data-fs-theme='dark'])  (edit/contact-request/html)
dark   8.97  need 4.5  #b0bfb0 on #131d18  --fs-text-muted@.fs-shell:where([data-fs-theme='dark']) on --fs-bg-well@.fs-shell:where([data-fs-theme='dark'])  (shell/inspector-rules)
dark   9.85  need 4.5  #e6eee2 on #2b3c32  --fs-text@.fs-shell:where([data-fs-theme='dark']) on --fs-bg-hover@.fs-shell:where([data-fs-theme='dark'])  (preview/contact-request/html)
dark   13.61  need 4.5  #e6eee2 on #18231f  --fs-text@.fs-shell:where([data-fs-theme='dark']) on --fs-bg-app@.fs-shell:where([data-fs-theme='dark'])  (shell/diagnostics)
dark   14.54  need 4.5  #e6eee2 on #131d18  --fs-text@.fs-shell:where([data-fs-theme='dark']) on --fs-bg-well@.fs-shell:where([data-fs-theme='dark'])  (shell/diagnostics)
light  4.72  need 4.5  #58635c on #dce1dd  --fs-text-muted@.fs-shell on --fs-bg-hover@.fs-shell  (shell/presets)
light  4.93  need 4.5  #58635c on #e2e5e3  --fs-text-muted@.fs-shell on --fs-bg-well@.fs-shell  (shell/inspector-rules)
light  4.99  need 4.5  #58635c on #e4e6e5  --fs-text-muted@.fs-shell on --fs-bg-app@.fs-shell  (edit/dnd-character-sheet/html)
light  5.15  need 4.5  #b3261e on #e2e5e3  --fs-danger@.fs-shell on --fs-bg-well@.fs-shell  (shell/json-dialog-errors)
light  5.21  need 4.5  #34634d on #dce1dd  --fs-primary@.fs-shell on --fs-bg-hover@.fs-shell  (shell/inspector-actions)
light  5.37  need 4.5  #58635c on #eceeed  --fs-text-muted@.fs-shell on --fs-bg-panel@.fs-shell  (edit/contact-request/html)
light  5.53  need 4.5  #59605d on #eceeed  --fs-text@.fs-shell on --fs-bg-panel@.fs-shell  (shell/inspector-actions)
light  5.77  need 4.5  #58635c on #f5f6f5  --fs-text-muted@.fs-shell on --fs-bg-field@.fs-shell  (edit/contact-request/html)
light  5.93  need 4.5  #34634d on #eceeed  --fs-primary@.fs-shell on --fs-bg-panel@.fs-shell  (edit/contact-request/html)
light  6.91  need 4.5  #ffffff on #34634d  --fs-primary-text@.fs-shell on --fs-primary@.fs-shell  (edit/contact-request/html)
light  7.34  need 4.5  #244c39 on #d4e4dc  --fs-text-selected@.fs-shell on --fs-bg-selected@.fs-shell  (shell/inspector-actions)
light  10.11  need 4.5  #28312d on #dce1dd  --fs-text@.fs-shell on --fs-bg-hover@.fs-shell  (preview/contact-request/html)
light  10.55  need 4.5  #28312d on #e2e5e3  --fs-text@.fs-shell on --fs-bg-well@.fs-shell  (shell/diagnostics)
light  10.68  need 4.5  #28312d on #e4e6e5  --fs-text@.fs-shell on --fs-bg-app@.fs-shell  (shell/diagnostics)
```

## Text drawn in --fs-primary

From `candidates` with the current value as the only candidate, over every row of the theme (the evidence for the test draft in the report).

```
light --fs-primary@.fs-shell (text drawn in --fs-primary)
{"t":"before","affected":70,"fail":0,"worst":"5.21"}
{"t":"candidate","name":"current #34634d","color":"#34634d","fixed":0,"regressed":0,"still_failing":0,"worst":"5.21"}
dark --fs-primary@.fs-shell:where([data-fs-theme='dark']) (text drawn in --fs-primary)
{"t":"before","affected":70,"fail":0,"worst":"6.17"}
{"t":"candidate","name":"current #9bc7a2","color":"#9bc7a2","fixed":0,"regressed":0,"still_failing":0,"worst":"6.17"}
```

## Ground truth

```
seed 20261208
preview/dnd-character-sheet/html/step-4|dark|67 bg_src=--fs-bg-panel@.fs-shell:where([data-fs-theme='dark']) alpha=false computed=#202e27 pixel=rgb(32, 46, 39)
shell/presets|dark|24 bg_src=--fs-bg-app@.fs-shell:where([data-fs-theme='dark']) alpha=false computed=#18231f pixel=rgb(24, 35, 31)
validated/equipment-inspection/html|dark|58 bg_src=--fs-bg-hover@.fs-shell:where([data-fs-theme='dark']) alpha=false computed=#2b3c32 pixel=rgb(43, 60, 50)
shell/inspector-select-properties|dark|32 bg_src=--fs-bg-panel@.fs-shell:where([data-fs-theme='dark']) alpha=true computed=#202e27 pixel=rgb(32, 46, 39)
shell/inspector-properties|dark|34 bg_src=--fs-bg-panel@.fs-shell:where([data-fs-theme='dark']) alpha=true computed=#202e27 pixel=rgb(32, 46, 39)
edit/dnd-character-sheet/html|dark|57 bg_src=--fs-bg-app@.fs-shell:where([data-fs-theme='dark']) alpha=false computed=#18231f pixel=rgb(24, 35, 31)
shell/inspector-style|dark|17 bg_src=--fs-bg-panel@.fs-shell:where([data-fs-theme='dark']) alpha=false computed=#202e27 pixel=rgb(32, 46, 39)
shell/language|dark|64 bg_src=--fs-bg-panel@.fs-shell:where([data-fs-theme='dark']) alpha=false computed=#202e27 pixel=rgb(32, 46, 39)
validated/contact-request/mui|dark|56 bg_src=--fs-bg-panel@.fs-shell:where([data-fs-theme='dark']) alpha=false computed=#202e27 pixel=rgb(32, 46, 39)
edit/draft/mui|dark|36 bg_src=--fs-bg-panel@.fs-shell:where([data-fs-theme='dark']) alpha=false computed=#202e27 pixel=rgb(32, 46, 39)
shell/inspector-rules|light|51 bg_src=--fs-bg-panel@.fs-shell alpha=false computed=#eceeed pixel=rgb(236, 238, 237)
validated/dnd-character-sheet/mui|light|57 bg_src=--fs-bg-app@.fs-shell alpha=false computed=#e4e6e5 pixel=rgb(228, 230, 229)
shell/inspector-style|light|40 bg_src=--fs-bg-hover@.fs-shell alpha=false computed=#dce1dd pixel=rgb(220, 225, 221)
shell/inspector-button-actions|light|30 bg_src=--fs-bg-panel@.fs-shell alpha=true computed=#eceeed pixel=rgb(236, 238, 237)
shell/inspector-button-actions|light|20 bg_src=--fs-bg-panel@.fs-shell alpha=true computed=#eceeed pixel=rgb(236, 238, 237)
shell/inspector-properties|light|20 bg_src=--fs-bg-panel@.fs-shell alpha=true computed=#eceeed pixel=rgb(236, 238, 237)
edit/dnd-character-sheet/html|light|14 bg_src=--fs-bg-panel@.fs-shell alpha=false computed=#eceeed pixel=rgb(236, 238, 237)
edit/draft/mui|light|13 bg_src=--fs-bg-panel@.fs-shell alpha=false computed=#eceeed pixel=rgb(236, 238, 237)
validated/job-application/html|light|65 bg_src=--fs-bg-app@.fs-shell alpha=false computed=#e4e6e5 pixel=rgb(228, 230, 229)
preview/workshop-enrollment/mui|light|0 bg_src=--fs-bg-panel@.fs-shell alpha=false computed=#eceeed pixel=rgb(236, 238, 237)
{"t":"summary","samples":20,"off":0,"result":"PASS"}
```

## Blocked screens and routes not rendered

None: all 104 screens were rendered and collected in both themes.
