# Theme parity appendix: packages/kit-mui

Run at commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434 on 2026-12-08. Every record below is the tool's own output, or a grouping of its rows.

## Tool summaries

```
{"t":"summary","planned":118,"collected":118,"blocked":0,"skipped":0,"missing":0,"problems":0,"coverage":"1.0000","result":"PASS"}
{"t":"summary","nodes":4248,"PASS":2056,"FAIL":1,"UNDECIDED":559,"SKIPPED":1614,"EXEMPT":18,"undecided_by_reason":{"gradient":13,"overlap":122,"transform":424},"undecided_share":"0.2136","colour_share":"0.0000","result":"FAIL"}
{"t":"summary","themes":2,"keys":2124,"joined":1028,"missing":0,"undecided":1096,"fixed_fg":0,"fixed_bg":0,"fixed_both":0,"fixed_failing":0}
{"t":"summary","pairs":4248,"fail":1,"clusters":1,"top3":1,"top3_share":""}
```

## Clusters

```
{"t":"cluster","id":"C0001","theme":"dark","fg":"literal:emotion:.MuiFormHelperText-root.Mui-error","bg":"literal:emotion:.emotion","pairs":1,"screens":1,"worst":"4.26","need":"4.5"}
```

The one failing row:

```
{"t":"pair","id":"validated/dnd-character-sheet/mui|dark|4","screen":"validated/dnd-character-sheet/mui","theme":"dark","key":"validated/dnd-character-sheet/mui|body>div:1>div:1>div:2>div:1>div:1>main:1>div:1>div:3>div:1>div:1>div:1>div:1>div:1>div:1>p:1|1a92b2","bucket":"FAIL","reason":"","ratio":"4.26","need":"4.5","large":false,"fg":"#f44336","bg":"#242321","fg_src":"literal:emotion:.MuiFormHelperText-root.Mui-error","bg_src":"literal:emotion:.emotion"}
```

## Fixed colours

None, passing or failing: `parity` found no key whose text or background colour stays the same across the two themes. Keys with a skipped, exempt or undecided row in either theme are not joined and not judged.

## F1: candidates and proof

Target `literal:emotion:.MuiFormHelperText-root.Mui-error`, side fg, theme dark, over every dark node row; candidates are Material UI's red steps nearest `#f44336`, lighter first.

```
{"t":"before","affected":45,"fail":1,"worst":"4.26"}
{"t":"candidate","name":"red[400]","color":"#ef5350","fixed":1,"regressed":0,"still_failing":0,"worst":"4.50"}
{"t":"candidate","name":"red[300] (error.light)","color":"#e57373","fixed":1,"regressed":0,"still_failing":0,"worst":"5.25"}
{"t":"candidate","name":"red[200]","color":"#ef9a9a","fixed":1,"regressed":0,"still_failing":0,"worst":"7.29"}
```

Proof: `apps/playground/src/character-theme.ts` served with `error: { main: <value> }` added to the dark palette (a browser-side route on the dev server's response), every Material UI screen of the D&D sheet rendered in dark before and after. Rows that changed:

```
#ef5350: 8 screen renders before and after, 8 patched module responses, cluster rows 1, now PASS 1, regressed 0, unmatched 0, worst 4.26 -> 4.50
  validated/dnd-character-sheet/mui|dark|4-fix #f44336/#242321 4.26 -> #ef5350/#242321 4.50 PASS
#e57373: 8 screen renders before and after, 8 patched module responses, cluster rows 1, now PASS 1, regressed 0, unmatched 0, worst 4.26 -> 5.25
  validated/dnd-character-sheet/mui|dark|4-fix #f44336/#242321 4.26 -> #e57373/#242321 5.25 PASS
```

## Undecided groups

```
{"t":"undecided","theme":"dark","reason":"transform","bg":"literal:emotion:.emotion","pairs":167,"screens":11}
{"t":"undecided","theme":"light","reason":"transform","bg":"literal:emotion:.emotion","pairs":167,"screens":11}
{"t":"undecided","theme":"dark","reason":"overlap","bg":"literal:emotion:.emotion","pairs":55,"screens":7}
{"t":"undecided","theme":"light","reason":"overlap","bg":"literal:emotion:.emotion","pairs":55,"screens":7}
{"t":"undecided","theme":"dark","reason":"transform","bg":"--sheet-panel@[data-fs-scope=\"_r_6_\"][data-fs-key=\"root\"]","pairs":36,"screens":3}
{"t":"undecided","theme":"light","reason":"transform","bg":"--sheet-panel@[data-fs-scope=\"_r_6_\"][data-fs-key=\"root\"]","pairs":36,"screens":3}
{"t":"undecided","theme":"dark","reason":"transform","bg":"literal:emotion:.MuiPaper-root-MuiCard-root","pairs":9,"screens":8}
{"t":"undecided","theme":"light","reason":"transform","bg":"literal:emotion:.MuiPaper-root-MuiCard-root","pairs":9,"screens":8}
{"t":"undecided","theme":"dark","reason":"gradient","bg":"literal:emotion:.emotion","pairs":6,"screens":3}
{"t":"undecided","theme":"dark","reason":"overlap","bg":"--variant-containedBg@.MuiButtonBase-root-MuiButton-root","pairs":6,"screens":6}
{"t":"undecided","theme":"light","reason":"gradient","bg":"literal:emotion:.emotion","pairs":6,"screens":3}
{"t":"undecided","theme":"light","reason":"overlap","bg":"--variant-containedBg@.MuiButtonBase-root-MuiButton-root","pairs":6,"screens":6}
{"t":"undecided","theme":"dark","reason":"gradient","bg":"literal:emotion:.MuiPaper-root-MuiAlert-root","pairs":1,"screens":1}
```

Undecided rows by reason and screen, both themes together:

```
252	transform  edit/dnd-character-sheet/mui
46	transform  preview/dnd-character-sheet/mui
46	transform  validated/dnd-character-sheet/mui
28	transform  preview/dnd-character-sheet/mui/step-5
20	overlap  shell/form-data-dialog
20	overlap  shell/gallery
20	overlap  shell/gallery-empty
20	overlap  shell/json-dialog
20	overlap  shell/json-dialog-errors
20	overlap  shell/reset-dialog
18	transform  preview/dnd-character-sheet/mui/step-3
6	transform  edit/job-application/mui
6	transform  preview/dnd-character-sheet/mui/step-2
4	gradient  edit/event-registration/mui
4	gradient  preview/event-registration/mui
4	gradient  validated/event-registration/mui
2	overlap  edit/dnd-character-sheet/mui
2	transform  edit/equipment-inspection/mui
2	transform  edit/expense-report/mui
2	transform  edit/project-brief/mui
2	transform  edit/workshop-enrollment/mui
2	transform  preview/dnd-character-sheet/mui/step-6
2	transform  preview/equipment-inspection/mui
2	transform  preview/job-application/mui/step-3
2	transform  preview/project-brief/mui/step-2
2	transform  preview/workshop-enrollment/mui
2	transform  validated/equipment-inspection/mui
2	transform  validated/workshop-enrollment/mui
1	gradient  edit/equipment-inspection/mui
UNDECIDED transform by fg_src:
420	literal:emotion:.MuiFormLabel-root-MuiInputLabel-root
4	literal:emotion:.MuiFormLabel-root-MuiInputLabel-root.Mui-error
UNDECIDED gradient rows:
edit/equipment-inspection/mui|dark|26	literal:emotion:.MuiPaper-root-MuiAlert-root	literal:emotion:.MuiPaper-root-MuiAlert-root
edit/event-registration/mui|dark|2	literal:style:[data-fs-scope="_r_6_"][data-fs-key="conferenceBanner"]	literal:emotion:.emotion
edit/event-registration/mui|dark|3	literal:style:[data-fs-scope="_r_6_"][data-fs-key="conferenceBanner"]	literal:emotion:.emotion
edit/event-registration/mui|light|2	literal:style:[data-fs-scope="_r_6_"][data-fs-key="conferenceBanner"]	literal:emotion:.emotion
edit/event-registration/mui|light|3	literal:style:[data-fs-scope="_r_6_"][data-fs-key="conferenceBanner"]	literal:emotion:.emotion
preview/event-registration/mui|dark|2	literal:style:[data-fs-scope="_r_6_"][data-fs-key="conferenceBanner"]	literal:emotion:.emotion
preview/event-registration/mui|dark|3	literal:style:[data-fs-scope="_r_6_"][data-fs-key="conferenceBanner"]	literal:emotion:.emotion
preview/event-registration/mui|light|2	literal:style:[data-fs-scope="_r_6_"][data-fs-key="conferenceBanner"]	literal:emotion:.emotion
preview/event-registration/mui|light|3	literal:style:[data-fs-scope="_r_6_"][data-fs-key="conferenceBanner"]	literal:emotion:.emotion
validated/event-registration/mui|dark|2	literal:style:[data-fs-scope="_r_6_"][data-fs-key="conferenceBanner"]	literal:emotion:.emotion
validated/event-registration/mui|dark|3	literal:style:[data-fs-scope="_r_6_"][data-fs-key="conferenceBanner"]	literal:emotion:.emotion
validated/event-registration/mui|light|2	literal:style:[data-fs-scope="_r_6_"][data-fs-key="conferenceBanner"]	literal:emotion:.emotion
validated/event-registration/mui|light|3	literal:style:[data-fs-scope="_r_6_"][data-fs-key="conferenceBanner"]	literal:emotion:.emotion
FAIL rows:
{"t":"pair","id":"validated/dnd-character-sheet/mui|dark|4","screen":"validated/dnd-character-sheet/mui","theme":"dark","key":"validated/dnd-character-sheet/mui|body>div:1>div:1>div:2>div:1>div:1>main:1>div:1>div:3>div:1>div:1>div:1>div:1>div:1>div:1>p:1|1a92b2","bucket":"FAIL","reason":"","ratio":"4.26","need":"4.5","large":false,"fg":"#f44336","bg":"#242321","fg_src":"literal:emotion:.MuiFormHelperText-root.Mui-error","bg_src":"literal:emotion:.emotion"}
EXEMPT by screen:
2	preview/dnd-character-sheet/mui
2	preview/dnd-character-sheet/mui/step-6
2	preview/job-application/mui
2	preview/job-application/mui/step-3
2	preview/project-brief/mui
2	preview/project-brief/mui/step-3
2	validated/dnd-character-sheet/mui
2	validated/job-application/mui
2	validated/project-brief/mui
Lowest 12 decided dark and light:
dark	4.26	need 4.5	#f44336 on #242321	literal:emotion:.MuiFormHelperText-root.Mui-error on literal:emotion:.emotion	(validated/dnd-character-sheet/mui)
dark	5.08	need 4.5	#f44336 on #121212	literal:emotion:.MuiFormLabel-root-MuiInputLabel-root.Mui-error on literal:emotion:.emotion	(shell/diagnostics)
dark	5.08	need 4.5	#f44336 on #121212	literal:emotion:.MuiFormLabel-root.Mui-error on literal:emotion:.MuiPaper-root-MuiCard-root	(validated/customer-feedback/mui)
dark	5.08	need 4.5	#f44336 on #121212	literal:emotion:.MuiFormHelperText-root.Mui-error on literal:emotion:.MuiPaper-root-MuiCard-root	(validated/customer-feedback/mui)
dark	5.08	need 4.5	#f44336 on #121212	literal:emotion:.MuiFormLabel-root-MuiInputLabel-root.Mui-error on literal:emotion:.MuiPaper-root-MuiCard-root	(validated/equipment-inspection/mui)
dark	8.19	need 4.5	#c8c2b9 on #2b2927	literal:emotion:.MuiFormLabel-root-MuiInputLabel-root on --sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"]	(edit/dnd-character-sheet/mui)
dark	8.58	need 4.5	#dfb990 on #242321	--variant-textColor@.MuiButtonBase-root-MuiButton-root on literal:emotion:.emotion	(edit/dnd-character-sheet/mui)
dark	8.58	need 4.5	#dfb990 on #242321	--variant-outlinedColor@.MuiButtonBase-root-MuiButton-root on literal:emotion:.emotion	(edit/dnd-character-sheet/mui)
dark	8.87	need 4.5	#c8c2b9 on #242321	literal:emotion:.MuiFormLabel-root-MuiInputLabel-root on literal:emotion:.emotion	(edit/dnd-character-sheet/mui)
dark	8.87	need 4.5	#c8c2b9 on #242321	literal:emotion:.MuiFormHelperText-root on literal:emotion:.emotion	(edit/dnd-character-sheet/mui)
dark	9.44	need 4.5	#b8b8b8 on #121212	literal:emotion:.MuiFormLabel-root on literal:emotion:.MuiPaper-root-MuiCard-root	(edit/customer-feedback/mui)
dark	9.44	need 4.5	#b8b8b8 on #121212	literal:emotion:.MuiFormLabel-root-MuiInputLabel-root on literal:emotion:.MuiPaper-root-MuiCard-root	(edit/customer-feedback/mui)
light	4.60	need 4.5	#ffffff on #1976d2	--variant-containedColor@.MuiButtonBase-root-MuiButton-root on --variant-containedBg@.MuiButtonBase-root-MuiButton-root	(edit/contact-request/mui)
light	4.60	need 4.5	#1976d2 on #ffffff	--variant-outlinedColor@.MuiButtonBase-root-MuiButton-root on literal:emotion:.emotion	(edit/customer-feedback/mui)
light	4.60	need 4.5	#1976d2 on #ffffff	--variant-textColor@.MuiButtonBase-root-MuiButton-root on literal:emotion:.MuiPaper-root-MuiCard-root	(edit/equipment-inspection/mui)
light	4.60	need 4.5	#1976d2 on #ffffff	--variant-textColor@.MuiButtonBase-root-MuiButton-root on literal:emotion:.emotion	(edit/expense-report/mui)
light	4.97	need 4.5	#d32f2f on #ffffff	literal:emotion:.MuiFormLabel-root-MuiInputLabel-root.Mui-error on literal:emotion:.emotion	(shell/diagnostics)
light	4.97	need 4.5	#d32f2f on #ffffff	literal:emotion:.MuiFormHelperText-root.Mui-error on literal:emotion:.emotion	(shell/diagnostics)
light	4.97	need 4.5	#d32f2f on #ffffff	literal:emotion:.MuiFormLabel-root.Mui-error on literal:emotion:.MuiPaper-root-MuiCard-root	(validated/customer-feedback/mui)
light	4.97	need 4.5	#d32f2f on #ffffff	literal:emotion:.MuiFormHelperText-root.Mui-error on literal:emotion:.MuiPaper-root-MuiCard-root	(validated/customer-feedback/mui)
light	4.97	need 4.5	#d32f2f on #ffffff	literal:emotion:.MuiFormLabel-root-MuiInputLabel-root.Mui-error on literal:emotion:.MuiPaper-root-MuiCard-root	(validated/equipment-inspection/mui)
light	5.74	need 4.5	#666666 on #ffffff	literal:emotion:.MuiFormLabel-root-MuiInputLabel-root on literal:emotion:.emotion	(edit/contact-request/mui)
light	5.74	need 4.5	#666666 on #ffffff	literal:emotion:.MuiFormHelperText-root on literal:emotion:.emotion	(edit/contact-request/mui)
```

## Lowest measured pair for each text and background source

One line per source pair and theme, the lowest ratio the tool printed for it, lowest first.

```
dark   4.26  need 4.5  #f44336 on #242321  literal:emotion:.MuiFormHelperText-root.Mui-error on literal:emotion:.emotion  (validated/dnd-character-sheet/mui)
dark   5.08  need 4.5  #f44336 on #121212  literal:emotion:.MuiFormLabel-root-MuiInputLabel-root.Mui-error on literal:emotion:.emotion  (shell/diagnostics)
dark   5.08  need 4.5  #f44336 on #121212  literal:emotion:.MuiFormLabel-root.Mui-error on literal:emotion:.MuiPaper-root-MuiCard-root  (validated/customer-feedback/mui)
dark   5.08  need 4.5  #f44336 on #121212  literal:emotion:.MuiFormHelperText-root.Mui-error on literal:emotion:.MuiPaper-root-MuiCard-root  (validated/customer-feedback/mui)
dark   5.08  need 4.5  #f44336 on #121212  literal:emotion:.MuiFormLabel-root-MuiInputLabel-root.Mui-error on literal:emotion:.MuiPaper-root-MuiCard-root  (validated/equipment-inspection/mui)
dark   8.19  need 4.5  #c8c2b9 on #2b2927  literal:emotion:.MuiFormLabel-root-MuiInputLabel-root on --sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"]  (edit/dnd-character-sheet/mui)
dark   8.58  need 4.5  #dfb990 on #242321  --variant-textColor@.MuiButtonBase-root-MuiButton-root on literal:emotion:.emotion  (edit/dnd-character-sheet/mui)
dark   8.58  need 4.5  #dfb990 on #242321  --variant-outlinedColor@.MuiButtonBase-root-MuiButton-root on literal:emotion:.emotion  (edit/dnd-character-sheet/mui)
dark   8.87  need 4.5  #c8c2b9 on #242321  literal:emotion:.MuiFormLabel-root-MuiInputLabel-root on literal:emotion:.emotion  (edit/dnd-character-sheet/mui)
dark   8.87  need 4.5  #c8c2b9 on #242321  literal:emotion:.MuiFormHelperText-root on literal:emotion:.emotion  (edit/dnd-character-sheet/mui)
dark   9.44  need 4.5  #b8b8b8 on #121212  literal:emotion:.MuiFormLabel-root on literal:emotion:.MuiPaper-root-MuiCard-root  (edit/customer-feedback/mui)
dark   9.44  need 4.5  #b8b8b8 on #121212  literal:emotion:.MuiFormLabel-root-MuiInputLabel-root on literal:emotion:.MuiPaper-root-MuiCard-root  (edit/customer-feedback/mui)
dark   9.44  need 4.5  #b8b8b8 on #121212  literal:emotion:.MuiFormHelperText-root on literal:emotion:.MuiPaper-root-MuiCard-root  (edit/equipment-inspection/mui)
dark   9.62  need 4.5  #1d1813 on #dfb990  --variant-containedColor@.MuiButtonBase-root-MuiButton-root on --variant-containedBg@.MuiButtonBase-root-MuiButton-root  (edit/dnd-character-sheet/mui)
dark   10.70  need 4.5  #90caf9 on #121212  --variant-textColor@.MuiButtonBase-root-MuiButton-root on literal:emotion:.MuiPaper-root-MuiCard-root  (edit/equipment-inspection/mui)
dark   12.52  need 4.5  #f1eee9 on #2b2927  literal:emotion:.emotion on --sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"]  (edit/dnd-character-sheet/mui)
dark   13.56  need 3.0  #f1eee9 on #242321  literal:emotion:.emotion on literal:emotion:.emotion  (edit/dnd-character-sheet/mui)
dark   18.73  need 4.5  #ffffff on #121212  literal:emotion:.MuiPaper-root-MuiCard-root on literal:emotion:.MuiPaper-root-MuiCard-root  (edit/customer-feedback/mui)
light  4.60  need 4.5  #ffffff on #1976d2  --variant-containedColor@.MuiButtonBase-root-MuiButton-root on --variant-containedBg@.MuiButtonBase-root-MuiButton-root  (edit/contact-request/mui)
light  4.60  need 4.5  #1976d2 on #ffffff  --variant-outlinedColor@.MuiButtonBase-root-MuiButton-root on literal:emotion:.emotion  (edit/customer-feedback/mui)
light  4.60  need 4.5  #1976d2 on #ffffff  --variant-textColor@.MuiButtonBase-root-MuiButton-root on literal:emotion:.MuiPaper-root-MuiCard-root  (edit/equipment-inspection/mui)
light  4.60  need 4.5  #1976d2 on #ffffff  --variant-textColor@.MuiButtonBase-root-MuiButton-root on literal:emotion:.emotion  (edit/expense-report/mui)
light  4.97  need 4.5  #d32f2f on #ffffff  literal:emotion:.MuiFormLabel-root-MuiInputLabel-root.Mui-error on literal:emotion:.emotion  (shell/diagnostics)
light  4.97  need 4.5  #d32f2f on #ffffff  literal:emotion:.MuiFormHelperText-root.Mui-error on literal:emotion:.emotion  (shell/diagnostics)
light  4.97  need 4.5  #d32f2f on #ffffff  literal:emotion:.MuiFormLabel-root.Mui-error on literal:emotion:.MuiPaper-root-MuiCard-root  (validated/customer-feedback/mui)
light  4.97  need 4.5  #d32f2f on #ffffff  literal:emotion:.MuiFormHelperText-root.Mui-error on literal:emotion:.MuiPaper-root-MuiCard-root  (validated/customer-feedback/mui)
light  4.97  need 4.5  #d32f2f on #ffffff  literal:emotion:.MuiFormLabel-root-MuiInputLabel-root.Mui-error on literal:emotion:.MuiPaper-root-MuiCard-root  (validated/equipment-inspection/mui)
light  5.74  need 4.5  #666666 on #ffffff  literal:emotion:.MuiFormLabel-root-MuiInputLabel-root on literal:emotion:.emotion  (edit/contact-request/mui)
light  5.74  need 4.5  #666666 on #ffffff  literal:emotion:.MuiFormHelperText-root on literal:emotion:.emotion  (edit/contact-request/mui)
light  5.74  need 4.5  #666666 on #ffffff  literal:emotion:.MuiFormLabel-root on literal:emotion:.MuiPaper-root-MuiCard-root  (edit/customer-feedback/mui)
light  5.74  need 4.5  #666666 on #ffffff  literal:emotion:.MuiFormLabel-root-MuiInputLabel-root on literal:emotion:.MuiPaper-root-MuiCard-root  (edit/customer-feedback/mui)
light  5.74  need 4.5  #666666 on #ffffff  literal:emotion:.MuiFormHelperText-root on literal:emotion:.MuiPaper-root-MuiCard-root  (edit/equipment-inspection/mui)
light  6.14  need 4.5  #625d55 on #f8f8f8  literal:emotion:.MuiFormLabel-root-MuiInputLabel-root on --sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"]  (edit/dnd-character-sheet/mui)
light  8.73  need 4.5  #663c00 on #fff4e5  literal:emotion:.MuiPaper-root-MuiAlert-root on literal:emotion:.MuiPaper-root-MuiAlert-root  (edit/equipment-inspection/mui)
light  14.03  need 4.5  #292723 on #f8f8f8  literal:emotion:.emotion on --sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"]  (edit/dnd-character-sheet/mui)
light  14.90  need 3.0  #292723 on #ffffff  literal:emotion:.emotion on literal:emotion:.emotion  (edit/dnd-character-sheet/mui)
light  16.10  need 4.5  #212121 on #ffffff  literal:emotion:.MuiPaper-root-MuiCard-root on literal:emotion:.MuiPaper-root-MuiCard-root  (edit/customer-feedback/mui)
```

## Ground truth

```
seed 20261208
preview/expense-report/mui|dark|1 bg_src=literal:emotion:.emotion alpha=false computed=#121212 pixel=rgb(18, 18, 18)
preview/job-application/mui|dark|15 bg_src=literal:emotion:.MuiPaper-root-MuiCard-root alpha=false computed=#121212 pixel=rgb(18, 18, 18)
validated/dnd-character-sheet/mui|dark|37 bg_src=--sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"] alpha=true computed=#2b2927 pixel=rgb(42, 40, 38)
validated/dnd-character-sheet/mui|dark|45 bg_src=--sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"] alpha=true computed=#2b2927 pixel=rgb(42, 40, 38)
preview/dnd-character-sheet/mui|dark|181 bg_src=--sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"] alpha=true computed=#2b2927 pixel=rgb(42, 40, 38)
preview/dnd-character-sheet/mui|dark|172 bg_src=--sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"] alpha=true computed=#2b2927 pixel=rgb(42, 40, 38)
edit/dnd-character-sheet/mui|dark|192 bg_src=literal:emotion:.emotion alpha=false computed=#242321 pixel=rgb(36, 35, 33)
edit/dnd-character-sheet/mui|dark|416 bg_src=literal:emotion:.emotion alpha=false computed=#242321 pixel=rgb(32, 46, 39)
validated/contact-request/mui|dark|9 bg_src=literal:emotion:.emotion alpha=false computed=#121212 pixel=rgb(18, 18, 18)
validated/event-registration/mui|dark|10 bg_src=literal:emotion:.MuiPaper-root-MuiCard-root alpha=false computed=#121212 pixel=rgb(18, 18, 18)
shell/presets|light|10 bg_src=literal:emotion:.emotion alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
validated/customer-feedback/mui|light|7 bg_src=literal:emotion:.MuiPaper-root-MuiCard-root alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
preview/dnd-character-sheet/mui|light|53 bg_src=--sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"] alpha=true computed=#f8f8f8 pixel=rgb(248, 248, 248)
edit/dnd-character-sheet/mui|light|60 bg_src=--sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"] alpha=true computed=#f8f8f8 pixel=rgb(248, 248, 248)
edit/dnd-character-sheet/mui|light|169 bg_src=literal:emotion:.emotion alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
edit/dnd-character-sheet/mui|light|404 bg_src=literal:emotion:.emotion alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
edit/equipment-inspection/mui|light|0 bg_src=literal:emotion:.emotion alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
shell/inspector-properties|light|16 bg_src=--variant-containedBg@.MuiButtonBase-root-MuiButton-root alpha=false computed=#1976d2 pixel=rgb(25, 118, 210)
validated/project-brief/mui|light|18 bg_src=literal:emotion:.emotion alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
preview/volunteer-signup/mui|light|16 bg_src=literal:emotion:.emotion alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
{"t":"problem","id":"edit/dnd-character-sheet/mui|dark|416","reason":"off","delta":11}
{"t":"summary","samples":20,"off":1,"result":"PASS"}
```

## Blocked screens and routes not rendered

No render was blocked. Not rendered because they draw no Material UI kit markup: the 45 screens of the playground catalog's `screens.jsonl` at 56c96fc whose kit is HTML (`kit:"html"`):

```
edit/contact-request/html
edit/customer-feedback/html
edit/dnd-character-sheet/html
edit/draft/html
edit/equipment-inspection/html
edit/event-registration/html
edit/expense-report/html
edit/job-application/html
edit/project-brief/html
edit/volunteer-signup/html
edit/workshop-enrollment/html
preview/contact-request/html
preview/customer-feedback/html
preview/dnd-character-sheet/html
preview/dnd-character-sheet/html/step-2
preview/dnd-character-sheet/html/step-3
preview/dnd-character-sheet/html/step-4
preview/dnd-character-sheet/html/step-5
preview/dnd-character-sheet/html/step-6
preview/draft/html
preview/equipment-inspection/html
preview/event-registration/html
preview/expense-report/html
preview/job-application/html
preview/job-application/html/step-2
preview/job-application/html/step-3
preview/project-brief/html
preview/project-brief/html/step-2
preview/project-brief/html/step-3
preview/volunteer-signup/html
preview/workshop-enrollment/html
shell/inspector-select-properties
shell/language
shell/viewport-mobile
validated/contact-request/html
validated/customer-feedback/html
validated/dnd-character-sheet/html
validated/draft/html
validated/equipment-inspection/html
validated/event-registration/html
validated/expense-report/html
validated/job-application/html
validated/project-brief/html
validated/volunteer-signup/html
validated/workshop-enrollment/html
```
