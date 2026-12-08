# Type rhythm audit: apps/playground

**The run FAILED its canary check: 17 of 20 entries passed.** Two causes, both reported as the skill's rules give them, not worked around:

- `logged-out` accepted (1 entry). The playground has no sign-in, so a signed-out capture is a normal valid capture; no login marker was invented. Same cause as the scope `.` run on 2026-11-25.
- `c4` graded `padding unscaled` at both widths (2 entries). The repo now declares a size scale but no space scale. CAPTURE.md takes the canary padding `s` from the space steps and says that without a pair of steps "the canaries cannot be built and the run fails"; the distribution-mode stand-in applies only when no scale is declared at all. The canaries were planted anyway for evidence, with `s` = 12px from the stand-in, and every other element canary passed at both widths.

**Decisions the last run left open (R12).** `.claude/clean-code/type-rhythm/` has no `settled.jsonl`, so all six items of the scope `.` report's decision list (commit 8e92d4c) are still open or were settled without a record; the owner says which:

1. Declare a scale. Since then two size scales were declared (`--fs-font-size-*` in `packages/designer/src/designer.css:27`, `--fsh-font-size-*` in `packages/kit-html/src/kit-html.css:26`), but no weight, line or space scale.
2. Heading 13.28px (kit-html `h5`). Issue #224 closed 2026-12-07; no 13.28px heading renders now.
3. Heading 16.8px (kit-html card title). Now renders 18px, on the kit-html scale.
4. Character sheet headings 17, 20, 22, 26px: exceptions or fold. No `exceptions.jsonl` entry exists, so 17, 22 and 26px grade off below.
5. Weight 700 on headings: add a step or fold. No weight scale exists.
6. Label 11px, label 12px, caption 11px, body 12px: fold or except. All four are on the declared size scales now.

```
Type rhythm audit: WillowForms playground (apps/playground)  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08   Mode: browser
Environment: 127.0.0.1:5180 (test: the playground's Vite dev server, example data only)   Tier: full
Catalog: .claude/clean-code/type-rhythm/apps/playground/   Work folder: session scratchpad, outside the repo
Since last run: first run at this scope (scope . on 2026-11-25: sizes in use 13 -> 12, off-scale 0 ungraded -> 3; not comparable)
Coverage: 44 of 44 captures, routes 11 of 11   PASS
Not measured: dark theme | dialogs (example gallery, reset confirmation), menus, toasts | Preview mode | excluded routes: 0
Scale: declared at packages/designer/src/designer.css:27 and packages/kit-html/src/kit-html.css:26, sizes only, graded as one union   Role fit: not graded
Fluid type: present in source (apps/playground/src/playground.css:211, the gallery dialog title), not measured: the dialog has no URL
Canaries: 17 of 20   FAIL
Sizes: 12 in use, the scale has 9, 3 off-scale
Weights: 4 in use, scale 0, 0 off-scale
Spacing: 30 values in use, scale 0, 0 off-scale
Unassigned text: 0.0004   PASS
```

**How this run relates to the last one.** The scope `.` run (commit 8e92d4c, `check: fail`) captured the same 11 screens x 2 widths x 2 kits with the same `plan.jsonl` (hash `cb9f6c877b9d`), because the playground is the only thing in the repo that renders. It ran in distribution mode, so its `sizes_off` of 0 meant "not graded". This run is scoped to `apps/playground` and grades sizes against the scales declared since, so its trend starts here: the two runs differ in scope and scale and are not comparable. Weights and spacing are still ungraded (no steps), so their 0 off-scale also means "not graded".

The scale is the union of the two declared size sets: designer 11, 12, 14, 16px and kit-html 12, 13, 14, 16, 18, 20, 24, 32px. One `scale` record cannot belong to one kit, so chrome text at 13px grades on although the designer scale lacks 13px (decision 4). Neither set names roles, so role fit is not graded. Material UI's typography is the library's default (`apps/playground/src/App.tsx:97` sets no `typography`), not a scale this repo declares.

## Per role

Counts are elements over all 44 captures. Statuses come from `tally`; weights, lines and spacing have no steps, so they print without a status.

**Heading**: 544 elements on 11 screens, 74.26% on scale (tag 500, map 44)

```
size    12px 132 | 16px 4 | 17px OFF 112 (4 owners) -> add a step | 18px 36 | 20px 168 | 22px OFF 24 (2 owners) -> fold to 20px | 24px 32 | 26px OFF 4 (2 owners) -> fold to 24px | 32px 32
weight  400 4 | 500 60 | 600 400 | 700 80
line    18px 132 | 20px 4 | 21.25px 24 | 25px 132 | 25.5px 88 | 27px 36 | 27.5px 24 | 30px 28 | 32px 36 | 32.02px 4 | 32.5px 4 | 40px 32
example sites: h3.fs-palette__group-title, h3.fsh-card__title, h1.fs-toolbar__title
```

**Body**: 238 elements on 11 screens, 100% on scale (tag 144, map 94)

```
size    12px 44 | 13px 38 | 14px 80 | 16px 76
weight  400 238
line    15.6px 22 | 16.8px 4 | 18.2px 36 | 19.5px 2 | 19.92px 18 | 20.02px 4 | 20.13px 52 | 21px 24 | 23px 40 | 24px 36
example sites: p.MuiTypography-root, p.fsh-text.fsh-text--body, p#_r_i_-message.MuiFormHelperText-root
```

**Label**: 3,458 elements on 11 screens, 100% on scale (tag 2,658, context 708, map 92)

```
size    11px 44 | 12px 60 | 13px 624 | 14px 2,020 | 16px 710
weight  400 2,366 | 500 70 | 600 1,022
line    normal 854 | 16.25px 220 | 16.5px 44 | 18px 12 | 19.5px 370 | 21px 1,366 | 22.75px 34 | 23px 440 | 24px 82 | 24.5px 36
example sites: label.fsh-field__label, label.MuiFormLabel-root.MuiInputLabel-root, button.fs-canvas__preview
```

**Caption**: 90 elements on 11 screens, 100% on scale (map 90)

```
size    11px 44 | 12px 46
weight  400 46 | 500 44
line    16.5px 44 | 18px 44 | 19.92px 2
example sites: span.pg-beta, span.pg-kit-switch__note, span.MuiTypography-caption
```

**Unassigned**: 2 elements on 1 screen, 16px, weight 400, line 24px (`div[data-testid=willowforms-designer].fs-shell span`, no context).

No element used the code role. Material UI helper text (`p.MuiFormHelperText-root`) counts as body here because the pilot maps only unassigned keys and a `p` is body by tag; the scope `.` run mapped it to caption, which is why body and caption counts moved. Owner counts are high wherever a key holds a React-generated id (`_r_1u_`).

## Decisions

1. Heading 17px (112 elements, 4 owners). Add a step 17px for headings, or fold to 16px. Default: add a step.
2. Heading 22px (24 elements, 2 owners). Fold to 20px, or record the character sheet's authored size as an exception. Default: fold to 20px.
3. Heading 26px (4 elements, 2 owners). Fold to 24px, or record it as an exception. Default: fold to 24px.
4. Grade chrome and kits apart. The union passes chrome sizes the designer scale lacks (13px chrome labels). Choices: keep the union; or audit the designer chrome and each kit as separate scopes, each against its own scale. Default: keep the union until weights and spacing have scales.
5. Declare a weight and a space scale. Without space steps no spacing is graded and canary c4 cannot be built, so every run of this entry fails. The scope `.` report proposed space 2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 32, 40px and weights 400, 500, 600. Default: declare both as custom properties beside the size tokens.

## Findings by owner

From the `owner` records, in their order. A trace is a lead to check, not proof.

| # | Owner | Rendered | Trace |
| --- | --- | --- | --- |
| O1 | `strong.pg-brand` | 17px on 44 elements, 11 screens | located: `apps/playground/src/playground.css:94` |
| O2 | `h1.fs-toolbar__title` | 17px on 44 elements, 11 screens | located: `packages/designer/src/designer.css:161`, a literal the token change in #309 left beside `--fs-font-size-lg` |
| O3 | `h2.MuiTypography-h2` (character sheet, Material UI) | 22px on 12 elements, 1 screen | located: `apps/playground/src/examples/character-layout.ts:78` (authored inline style) |
| O4 | `h2.fsh-heading` (character sheet, Plain HTML) | 22px on 12 elements, 1 screen | located: same declaration as O3 |
| O5 | `h4.MuiTypography-h4` (character sheet) | 17px on 12 elements, 1 screen | located: `apps/playground/src/examples/character-play.ts:52` |
| O6 | `h4.fsh-heading` (character sheet) | 17px on 12 elements, 1 screen | located: same declaration as O5 |
| O7 | `h1.MuiTypography-h1` (character sheet) | 26px on 2 elements, 1 screen | located: `apps/playground/src/examples/character-sheet.ts:318` |
| O8 | `h1.fsh-heading` (character sheet) | 26px on 2 elements, 1 screen | located: same declaration as O7 |

O3 to O8 are one document's headings drawn by both kits: three declarations, not six. The character sheet's design names 17 to 26px headings (`docs/reviews/design-direction.md:26`), which argues for exceptions over folding in decisions 2 and 3.

Spacing: no space steps, so `tally` graded every value `unscaled`, `auto` or `negative` and printed no spacing owners. The largest values by elements are padding 6px (5,304), padding 8px (2,216), gap 8px (2,050) and padding 10px (1,904).

## Prevention

- Decisions 1 to 3, once settled: the repo has no style linter, so no lint entry can pin font sizes to the scale; the reason for none is "no style linter". A stylelint `declaration-property-value-allowed-list` on `font-size` naming the `--fs-font-size-*` tokens is the entry once one exists (the guardrails entry adds it).
- Draft for CLAUDE.md, after the decisions: "Designer and playground chrome text: 11, 12, 14 or 16px from `--fs-font-size-*`; never a px literal. Kit-html text: `--fsh-font-size-*`."
- No Material UI theme override is drafted: the kit is a reference kit and its defaults are the host's to change.

## About this run

- Catalog files beside this one: `plan.jsonl` (hash `cb9f6c877b9d`, same as the scope `.` run), `scale.jsonl` (hash `afc83503502d`), `rolemap.jsonl` (83 entries), `exceptions.jsonl` (empty), `tally.jsonl`, `history.jsonl`, `sources.md`. No stale exceptions.
- Both `tally` gates passed; the role map left one key unassigned (2 elements).
- All 30 tool fixtures and both collector fixtures passed; the collector holds no banned name. The screen list was the coordinator's, not confirmed by the user in this run.
- Steps ran in one context without independent workers. Budget: no cap set by the coordinator (R8 asks for one); spend estimated from tokens, about 2.5M input (mostly re-read context) and 45k output tokens on one model, plus about 2 minutes of capture time.
- Skill gaps, for the owner: an app with no sign-in can never pass `logged-out`; and a repo that declares sizes but not spacing can never build canary c4. Until the skill handles both, every run here records `check: fail`.
