# Theme parity appendix: packages/kit-html

Every number below is a record or summary printed by the parity tool, or a count of the tool's `pair` records. Scope: the text inside the HTML kit's `.fsh-screen` on the 45 playground screens that render the kit, in its light and dark themes.

## Clusters

`cluster` printed no cluster: no measured row failed.

## Fixed colours

`parity` printed no `fixed` record: every one of the 1158 joined keys changes its text or background colour with the theme (fixed_fg 0, fixed_bg 0, fixed_both 0). Missing keys 0; 562 keys hold a record that is not PASS or FAIL in some theme (1092 collapsed `<option>` rows, 18 disabled buttons and the 14 undecided rows).

## Fixes

None: no cluster and no failing fixed colour, so nothing was attributed, chosen or re-rendered.

## Blocked and unrendered screens

None. `verify --check coverage`: 90 of 90 renders collected, 0 blocked, 0 skipped, 0 missing, 0 problems.

## Measured text and background sources

One line per theme, text source and background source over the PASS and FAIL rows: rows, then the lowest ratio among them.

```
  39  8.25 (need 4.5)  dark  --fsh-accent-text@.fsh-screen:where([data-fsh-theme='dark'])  on  --fsh-accent@.fsh-screen:where([data-fsh-theme='dark'])
  82  7.67 (need 4.5)  dark  --fsh-accent@.fsh-screen:where([data-fsh-theme='dark'])  on  --fsh-surface@.fsh-screen:where([data-fsh-theme='dark'])
  40  8.69 (need 4.5)  dark  --fsh-danger@.fsh-screen:where([data-fsh-theme='dark'])  on  --fsh-surface@.fsh-screen:where([data-fsh-theme='dark'])
  47  8.21 (need 4.5)  dark  --fsh-muted@.fsh-screen:where([data-fsh-theme='dark'])  on  --fsh-surface@.fsh-screen:where([data-fsh-theme='dark'])
 842  15.56 (need 4.5)  dark  --fsh-text@.fsh-screen:where([data-fsh-theme='dark'])  on  --fsh-surface@.fsh-screen:where([data-fsh-theme='dark'])
 108  14.48 (need 4.5)  dark  --fsh-text@.fsh-screen:where([data-fsh-theme='dark'])  on  --sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"]
  39  7.16 (need 4.5)  light  --fsh-accent-text@.fsh-screen  on  --fsh-accent@.fsh-screen
  82  7.16 (need 4.5)  light  --fsh-accent@.fsh-screen  on  --fsh-surface@.fsh-screen
  40  7.83 (need 4.5)  light  --fsh-danger@.fsh-screen  on  --fsh-surface@.fsh-screen
  47  6.54 (need 4.5)  light  --fsh-muted@.fsh-screen  on  --fsh-surface@.fsh-screen
 842  17.75 (need 4.5)  light  --fsh-text@.fsh-screen  on  --fsh-surface@.fsh-screen
 108  16.72 (need 4.5)  light  --fsh-text@.fsh-screen  on  --sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"]
```

`--sheet-panel` is the D&D character sheet's own document style (`[data-fs-scope][data-fs-key="root"]`), not a kit token; the kit text on it is `--fsh-text`.

## Undecided

Every `undecided` record from `cluster`, in its order:

```
6 pairs on 3 screens  dark  gradient  --fsh-surface@.fsh-screen:where([data-fsh-theme='dark'])
6 pairs on 3 screens  light  gradient  --fsh-surface@.fsh-screen
1 pairs on 1 screens  dark  overlap  --fsh-surface@.fsh-screen:where([data-fsh-theme='dark'])
1 pairs on 1 screens  light  overlap  --fsh-surface@.fsh-screen
```

The 12 `gradient` rows are the heading and the invitation text inside the event registration banner (a Box with a background image and the dark overlay, which core draws as a gradient) on `edit/`, `preview/` and `validated/event-registration/html`, in each theme. The 2 `overlap` rows are one heading on `validated/dnd-character-sheet/html`, whose text centre falls on the 900px viewport's last pixel row (y 899.8), where the hit test finds no element.

### Pixel check of the banner rows

Outside the run's counts. On `preview/event-registration/html`, each banner text was made transparent, its box screenshotted, and the darkest, median and lightest pixels (by luminance) fed to the tool's `measure` as the background of a copy of the row with its flag removed. The invitation renders `--fsh-text` in both themes, not the author's `#fff`: unreadable in light, passing in dark only by that token (issue #426).

```
preview/event-registration/html|dark|2 fg=rgb(255, 255, 255) fg_src=literal:style:[data-fs-scope="_r_6_"][data-fs-key="conferenceBanner"] pixels=10688 darkest=9,31,40 median=9,31,40 lightest=9,32,40
preview/event-registration/html|dark|3 fg=rgb(238, 240, 244) fg_src=--fsh-text@.fsh-screen:where([data-fsh-theme='dark']) pixels=6258 darkest=9,31,40 median=9,31,40 lightest=9,32,40
preview/event-registration/html|light|2 fg=rgb(255, 255, 255) fg_src=literal:style:[data-fs-scope="_r_6_"][data-fs-key="conferenceBanner"] pixels=10688 darkest=9,31,40 median=9,31,40 lightest=9,32,40
preview/event-registration/html|light|3 fg=rgb(22, 24, 29) fg_src=--fsh-text@.fsh-screen pixels=6258 darkest=9,31,40 median=9,31,40 lightest=9,32,40
preview/event-registration/html|dark|2|darkest  PASS 16.95 need 3.0  #ffffff on #091f28
preview/event-registration/html|dark|2|median  PASS 16.95 need 3.0  #ffffff on #091f28
preview/event-registration/html|dark|2|lightest  PASS 16.81 need 3.0  #ffffff on #092028
preview/event-registration/html|dark|3|darkest  PASS 14.86 need 4.5  #eef0f4 on #091f28
preview/event-registration/html|dark|3|median  PASS 14.86 need 4.5  #eef0f4 on #091f28
preview/event-registration/html|dark|3|lightest  PASS 14.73 need 4.5  #eef0f4 on #092028
preview/event-registration/html|light|2|darkest  PASS 16.95 need 3.0  #ffffff on #091f28
preview/event-registration/html|light|2|median  PASS 16.95 need 3.0  #ffffff on #091f28
preview/event-registration/html|light|2|lightest  PASS 16.81 need 3.0  #ffffff on #092028
preview/event-registration/html|light|3|darkest  FAIL 1.04 need 4.5  #16181d on #091f28
preview/event-registration/html|light|3|median  FAIL 1.04 need 4.5  #16181d on #091f28
preview/event-registration/html|light|3|lightest  FAIL 1.05 need 4.5  #16181d on #092028
```

## Ground truth

Seed 20261208, 10 rows per theme from PASS and FAIL text rows, covering the three commonest background sources and at least two rows with an alpha layer. `computed` is the row's `bg` from `measure`, `pixel` the median of the screenshot with the text made transparent.

```
seed 20261208
preview/dnd-character-sheet/html/step-3|dark|3 bg_src=--fsh-surface@.fsh-screen:where([data-fsh-theme='dark']) alpha=false computed=#16181d pixel=rgb(22, 24, 29)
preview/dnd-character-sheet/html|dark|32 bg_src=--sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"] alpha=true computed=#1c1f24 pixel=rgb(28, 31, 36)
validated/contact-request/html|dark|17 bg_src=--fsh-accent@.fsh-screen:where([data-fsh-theme='dark']) alpha=false computed=#5fb3e6 pixel=rgb(95, 179, 230)
validated/dnd-character-sheet/html|dark|10 bg_src=--sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"] alpha=true computed=#1c1f24 pixel=rgb(28, 31, 36)
validated/dnd-character-sheet/html|dark|12 bg_src=--sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"] alpha=true computed=#1c1f24 pixel=rgb(28, 31, 36)
preview/contact-request/html|dark|13 bg_src=--fsh-accent@.fsh-screen:where([data-fsh-theme='dark']) alpha=false computed=#5fb3e6 pixel=rgb(95, 179, 230)
edit/dnd-character-sheet/html|dark|185 bg_src=--fsh-surface@.fsh-screen:where([data-fsh-theme='dark']) alpha=false computed=#16181d pixel=rgb(22, 24, 29)
edit/dnd-character-sheet/html|dark|287 bg_src=--fsh-surface@.fsh-screen:where([data-fsh-theme='dark']) alpha=false computed=#16181d pixel=rgb(22, 24, 29)
shell/viewport-mobile|dark|12 bg_src=--fsh-surface@.fsh-screen:where([data-fsh-theme='dark']) alpha=false computed=#16181d pixel=rgb(22, 24, 29)
validated/equipment-inspection/html|dark|35 bg_src=--fsh-surface@.fsh-screen:where([data-fsh-theme='dark']) alpha=false computed=#16181d pixel=rgb(22, 24, 29)
preview/workshop-enrollment/html|light|6 bg_src=--fsh-surface@.fsh-screen alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
preview/dnd-character-sheet/html|light|182 bg_src=--sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"] alpha=true computed=#f8f8f8 pixel=rgb(248, 248, 248)
preview/event-registration/html|light|19 bg_src=--fsh-accent@.fsh-screen alpha=false computed=#0f5c8c pixel=rgb(15, 92, 140)
edit/dnd-character-sheet/html|light|34 bg_src=--sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"] alpha=true computed=#f8f8f8 pixel=rgb(248, 248, 248)
edit/dnd-character-sheet/html|light|323 bg_src=--fsh-surface@.fsh-screen alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
edit/dnd-character-sheet/html|light|166 bg_src=--fsh-surface@.fsh-screen alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
edit/dnd-character-sheet/html|light|274 bg_src=--fsh-surface@.fsh-screen alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
preview/project-brief/html|light|0 bg_src=--fsh-surface@.fsh-screen alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
validated/project-brief/html|light|10 bg_src=--fsh-surface@.fsh-screen alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
preview/equipment-inspection/html|light|8 bg_src=--fsh-surface@.fsh-screen alpha=false computed=#ffffff pixel=rgb(255, 255, 255)
{"t":"summary","samples":20,"off":0,"result":"PASS"}
```

## Kit markup the screens did not render

Of the 54 `.fsh-` classes in `packages/kit-html/src/kit-html.css`, 32 appear on at least one screen and 22 on none (issue #427):

`fsh-alert--error`, `fsh-alert--info`, `fsh-alert--success`, `fsh-alert__title`, `fsh-breadcrumbs`, `fsh-button-group`, `fsh-button-group--vertical`, `fsh-card--elevated`, `fsh-card__subtitle`, `fsh-divider`, `fsh-divider--vertical`, `fsh-image`, `fsh-link`, `fsh-progress`, `fsh-progress--circular`, `fsh-progress__fill`, `fsh-progress__fill--sweeping`, `fsh-radios--column`, `fsh-repeater__remove`, `fsh-switch`, `fsh-switch__input`, `fsh-switch__track`.

No rendered input holds a value and no field sets a placeholder; the 110 `<select>` elements show their chosen option through the browser, which COLLECT.md does not collect. So `--fsh-text` on `--fsh-field` is never measured here.

Static predictions for the text pairs those parts declare (STATIC.md rows: fg and one background layer from the stylesheet's token values, canvas white or black, 16px or 14px at weight 400 or 600). They are UNPROVEN: no screen draws them.

```
light  PASS 4.83 need 4.5  --fsh-border on --fsh-surface  (breadcrumb separator)
light  PASS 6.54 need 4.5  --fsh-muted on --fsh-surface  (breadcrumb item)
light  PASS 6.54 need 4.5  --fsh-muted on --fsh-surface  (card subtitle)
light  PASS 7.16 need 4.5  --fsh-accent on --fsh-surface  (link)
light  PASS 6.54 need 4.5  --fsh-muted on --fsh-surface  (inert link)
light  PASS 17.75 need 4.5  --fsh-text on --fsh-surface  (switch label)
light  PASS 17.75 need 4.5  --fsh-text on --fsh-surface  (alert title)
light  PASS 17.75 need 4.5  --fsh-text on --fsh-field  (field value (select, typed input))
dark   PASS 4.56 need 4.5  --fsh-border on --fsh-surface  (breadcrumb separator)
dark   PASS 8.21 need 4.5  --fsh-muted on --fsh-surface  (breadcrumb item)
dark   PASS 8.21 need 4.5  --fsh-muted on --fsh-surface  (card subtitle)
dark   PASS 7.67 need 4.5  --fsh-accent on --fsh-surface  (link)
dark   PASS 8.21 need 4.5  --fsh-muted on --fsh-surface  (inert link)
dark   PASS 15.56 need 4.5  --fsh-text on --fsh-surface  (switch label)
dark   PASS 15.56 need 4.5  --fsh-text on --fsh-surface  (alert title)
dark   PASS 14.13 need 4.5  --fsh-text on --fsh-field  (field value (select, typed input))
```

## Skipped and exempt

SKIPPED 1092, all `hidden`: the `<option>` elements of closed `<select>` controls, which have no box. EXEMPT 18, all `disabled`: buttons under `:disabled`.
