# Type rhythm audit: apps/playground

**The run FAILED its canary check: 19 of 20 entries passed.** `logged-out` was accepted: the playground has no sign-in, so a signed-out capture is a normal valid capture, and no login marker was invented. The skill's rules make this failure unavoidable here; the gap is filed upstream. Every element canary passed at both widths, and `bad-route` passed.

**Decisions the last run left open (R12).** `.claude/clean-code/type-rhythm/` has no `settled.jsonl`, so all six items of the scope `.` report's decision list (commit 8e92d4c) are still open or were settled without a record; the owner says which:

1. Declare a scale. Since then `docs/spec/11-theming.md:114` "Type and spacing scales" declares type, weight and spacing steps, and `test/style-scale.test.ts` enforces them.
2. Heading 13.28px (kit-html `h5`). Issue #224 closed 2026-12-07; no 13.28px heading renders now.
3. Heading 16.8px (kit-html card title). Now renders 18px, the spec's card-title step.
4. Character sheet headings 17, 20, 22, 26px: exceptions or fold. The spec now says an example document's authored styles are its author's (`:118`); no exception is recorded yet (decisions 1 to 3 below).
5. Weight 700 on headings. The spec names weights 400 and 600 and says undeclared weights keep the browser's bold (`:138`).
6. Label 11px, label 12px, caption 11px, body 12px: all four are spec steps now.

```
Type rhythm audit: WillowForms playground (apps/playground)  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08   Mode: browser
Environment: 127.0.0.1:5180 (test: the playground's Vite dev server, example data only)   Tier: full
Catalog: .claude/clean-code/type-rhythm/apps/playground/   Work folder: session scratchpad, outside the repo
Since last run: first run at this scope (scope . on 2026-11-25: sizes in use 13 -> 12, off-scale 0 ungraded -> 3; not comparable)
Coverage: 44 of 44 captures, routes 11 of 11   PASS
Not measured: dark theme | dialogs (example gallery, reset confirmation), menus, toasts | Preview mode | excluded routes: 0
Scale: declared at docs/spec/11-theming.md:114 (sizes with roles, weights, spacing; enforced by test/style-scale.test.ts)   Role fit: graded
Fluid type: present in source (apps/playground/src/playground.css:211, the gallery dialog title), not measured: the dialog has no URL
Canaries: 19 of 20   FAIL
Sizes: 12 in use, the scale has 9, 3 off-scale
Weights: 4 in use, scale 2, 2 off-scale
Spacing: 30 values in use, scale 9, 15 off-scale
Unassigned text: 0.0004   PASS
```

**How this run relates to the last one.** The scope `.` run (commit 8e92d4c, `check: fail`) captured the same 11 screens x 2 widths x 2 kits with the same `plan.jsonl` (hash `cb9f6c877b9d`) in distribution mode, so its 0 off-scale meant "not graded". This run is scoped to `apps/playground` and grades against the spec's scale, so its trend starts here; the two runs are not comparable.

**The scale and what it covers.** Sizes, weights (400, 600) and spacing (2, 4, 6, 8, 10, 12, 16, 20, 24px) come from the spec section; `sources.md` gives each step's line and roles. Designer and HTML-kit steps of the same value are one record, because the tool takes one record per value: 12, 14 and 16px each carry both sets' roles, and a base step serves every role. The spec says the scales cover the two published stylesheets only (`:118`): Material UI keeps its library sizes, and example documents' authored styles are their author's. `apps/playground/src/playground.css` is neither published stylesheet. Those three sources produce most off-scale values below, and the decisions propose them as exceptions.

**Exceptions applied** (`exceptions.jsonl`, 74 site keys): only the values `test/style-scale.test.ts` lists that render here, namely `.fs-toolbar__title` 17px (`:62`), `.fs-canvas__surface` 40px padding (`:81`), `.fs-tabs__tab` 9px padding (`:82`, 71 keys because each tab key holds a React id) and `.fsh-alert` 14px padding (`:100`). An exception covers every property of its site, so those sites' text is excepted too. The listed paddings that sit one border short of a step (designer buttons 7px, dialog buttons 5px, `.fsh-button` 9px) need no exception: the tool grades them `compensated`. The carve-out exceptions are not applied; they wait for the owner's yes.

## Per role

Counts are elements over all 44 captures; OFF and WRONG-ROLE are `tally` statuses. Line heights have no steps.

**Heading**: 544 elements on 11 screens, 54.40% on scale (tag 500, map 44)

```
size    12px WRONG-ROLE 132 -> fold to 16px | 16px 4 | 17px excepted 44 | 17px OFF 68 (3 owners) | 18px 36 | 20px 168 | 22px OFF 24 (2 owners) | 24px 32 | 26px OFF 4 (2 owners) | 32px 32
weight  400 4 | 500 OFF 60 (3 owners) | 600 400 (44 excepted) | 700 OFF 80 (2 owners)
example sites: h3.fs-palette__group-title, h3.fsh-card__title, h1.fs-toolbar__title
```

**Body**: 156 elements on 11 screens, 100% on scale (map 94, tag 62)

```
size    14px 80 | 16px 76
weight  400 156
example sites: p.MuiTypography-root, p.fsh-text.fsh-text--body
```

**Label**: 3,458 elements on 11 screens, 100% on scale (tag 2,658, context 708, map 92)

```
size    11px 44 | 12px 60 | 13px 624 | 14px 2,020 (154 excepted) | 16px 710
weight  400 2,366 (110 excepted) | 500 OFF 70 (3 owners) | 600 1,022 (44 excepted)
example sites: label.fsh-field__label, label.MuiFormLabel-root.MuiInputLabel-root, button.fs-canvas__preview
```

**Caption**: 172 elements on 11 screens, 100% on scale (map 172)

```
size    11px 44 | 12px 90 | 13px 38
weight  400 128 | 500 OFF 44
example sites: span.pg-beta, p.MuiFormHelperText-root, p.fsh-field__message
```

**Unassigned**: 2 elements on 1 screen, 16px, weight 400 (`div[data-testid=willowforms-designer].fs-shell span`, no context). No element used the code role.

## Decisions

Defaults follow REPORT.md (add a step at 3 or more owners, else fold), except where the spec's carve-out covers the owner: then the default is an exception, which needs the owner's yes.

1. Heading 17px (68 elements, 3 owners: `strong.pg-brand` and the character sheet's `h4` in both kits). Exception, or add a step 17px. Default: exception (playground stylesheet and example document are outside the scale); the 3-owner rule alone would say add a step.
2. Heading 22px (24 elements, 2 owners, character sheet `h2`). Exception or fold to 20px. Default: exception (authored by the example document).
3. Heading 26px (4 elements, 2 owners, character sheet `h1`). Exception or fold to 24px. Default: exception (authored).
4. Heading 12px, wrong role (132 elements, 1 owner, `h3.fs-palette__group-title` at `--fs-font-size-sm`, whose spec row is caption, note, code, dense control). Fold to 16px, or give the 12px row a heading role. Default: fold. The spec lists this question as undecided (`:145`).
5. Weight 500 (heading 60, label 70, caption 44): Material UI buttons and card titles, the character sheet's `h2`, and `span.pg-beta`. Default: exception for all three sources (library, authored, playground stylesheet).
6. Weight 700 (heading 80, 2 owners): `h3.fsh-card__title` and `strong.pg-brand`. Default: exception; the spec states the card title's bold is the browser's (`:138`).
7. Spacing off-scale, 15 values. Material UI defaults (padding 8.5, 9, 14, 16.5 and 32px, margin 3px on helper text): exception, library. Playground stylesheet (`.pg-kit-switch` padding 14px, the examples count's 1px and 5px padding): exception. Character sheet gaps 18 and 28px: exception, authored. Default for all: exception.
8. Spacing the published kit renders without declaring it: the browser's 3px margin on `input.fsh-checkbox` and plain inputs (`packages/kit-html/src/kit-html.css:269` sets no margin). Fold to 4px, or set margin 0. Default: fold to 4px.
9. One-sided auto margins graded off (113.5px on the palette disclosure's `span`, `packages/designer/src/designer.css:361`; 202.78, 322.02 and 451.88px on `.pg-kit-switch__note`). They are layout, not spacing choices; the collector marks auto only when both sides match. Default: exception.

## Findings by owner

From the `owner` records, in their order. A trace is a lead to check, not proof.

| # | Owner | Rendered | Trace |
| --- | --- | --- | --- |
| O1 | `h3.fs-palette__group-title` | 12px heading on 132 elements, 11 screens (wrong role) | located: `packages/designer/src/designer.css:318` (`--fs-font-size-sm`) |
| O2 | `strong.pg-brand` | 17px on 44 elements, 11 screens | located: `apps/playground/src/playground.css:94`, outside the published stylesheets |
| O3, O4 | character sheet `h2` (Material UI, Plain HTML) | 22px on 12 + 12 elements, 1 screen | located: `apps/playground/src/examples/character-layout.ts:78` (authored) |
| O5, O6 | character sheet `h4` | 17px on 12 + 12 elements, 1 screen | located: `apps/playground/src/examples/character-play.ts:52` (authored) |
| O7, O8 | character sheet `h1` | 26px on 2 + 2 elements, 1 screen | located: `apps/playground/src/examples/character-sheet.ts:318` (authored) |

`h1.fs-toolbar__title` renders 17px and is a deliberate exception listed at `test/style-scale.test.ts:62`, so it is graded `excepted` and is not an owner here.

Top spacing by elements: padding 14px (1,048; Material UI outlined inputs and `.pg-kit-switch`), padding 8.5px (728; Material UI small input), margin 3px (460; Material UI helper text and the kit's checkbox), padding 16.5px (368; Material UI input), padding 9px (336; Material UI checkbox and radio).

## Prevention

- `test/style-scale.test.ts` already enforces the scale on both published stylesheets: a settled fold or step lands as a change there and in the spec, and a settled exception in the stylesheets lands in its exception lists. That is R12's rule step for decisions 4 and 8; each `settled.jsonl` line names that test as its `lint`.
- Decisions 1 to 3, 5 to 7 and 9 concern Material UI, example documents and the playground's own stylesheet, which the test does not read; the reason for no rule is the spec's carve-out (`docs/spec/11-theming.md:118`). If the owner wants the playground stylesheet held to the scale, the test's sheet list is where it goes.

## About this run

- This report replaces the first version written from the same captures, which read only the CSS custom properties: it graded sizes against their union with no roles, and had no weight or space steps, so canary c4 could not be built. The spec section was the declared scale all along.
- Catalog files beside this one: `plan.jsonl` (hash `cb9f6c877b9d`), `scale.jsonl` (hash `0f56a020f958`), `rolemap.jsonl` (118 entries), `exceptions.jsonl` (74), `tally.jsonl`, `history.jsonl`, `sources.md`. No stale exceptions.
- The role map now also maps help text to caption on every key, from Material UI's helper-text class, kit-html's `.fsh-field__message` (sized from the spec's help-text step) and `.fsh-text--caption`; without it `p` help text graded as body in the wrong role.
- All 30 tool fixtures and both collector fixtures passed; the collector holds no banned name. The screen list was the coordinator's, not confirmed by the user in this run. Steps ran in one context without independent workers.
- Budget: no cap set by the coordinator (R8 asks for one); spend estimated from tokens, about 4M input (mostly re-read context) and 70k output on one model, plus about 3 minutes of capture time.
