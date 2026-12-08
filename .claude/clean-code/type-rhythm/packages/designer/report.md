# Type rhythm audit: packages/designer

**The run FAILED its canary check: 19 of 20 entries passed.** `logged-out` was accepted: the designer runs inside the playground, which has no sign-in, so a signed-out capture is a normal valid capture, and no login marker was invented. The entry's rules make this failure unavoidable on an app without sign-in; the gap is reported to the tool's maintainers. Every element canary passed at both widths, and `bad-route` passed.

**Decisions earlier runs left open (R12).** This is the first run at `packages/designer`. `.claude/clean-code/type-rhythm/` has no `settled.jsonl`, so all six items of the scope `.` report's decision list (commit 8e92d4c) are still open or were settled without a record; the owner says which. The `apps/playground` run (unmerged, branch `claude/upkeep-type-rhythm`) left nine more, also with no `settled.jsonl`. Two of them concern this package and reappear below: its decision 4 (the 12px palette headings, decision 1 here) and its decision 9 (the one-sided auto margin, decision 2 here).

```
Type rhythm audit: WillowForms designer (packages/designer)  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08   Mode: browser
Environment: 127.0.0.1:5302 (test: a production build of the playground from an export of the pinned commit, example data only)   Tier: full
Catalog: .claude/clean-code/type-rhythm/packages/designer/   Work folder: session scratchpad, outside the repo
Since last run: first run at this scope (apps/playground on 2026-12-08: sizes in use 12, off-scale 3; scope . on 2026-11-25: 13, 0 ungraded; neither comparable)
Coverage: 44 of 44 captures, routes 11 of 11   PASS
Not measured: dark theme | dialogs, menus, toasts | panel tabs other than Components and Properties, selection, drag, Preview, the 390px drawers | playground chrome and the kit's canvas form: 3,510 text elements excluded | excluded routes: 0
Scale: declared at docs/spec/11-theming.md:114 (designer column, weights, spacing; enforced by test/style-scale.test.ts)   Role fit: graded
Fluid type: none found in packages/designer/src
Canaries: 19 of 20   FAIL
Sizes: 3 in use, the scale has 4, 0 off-scale
Weights: 2 in use, scale 2, 0 off-scale
Spacing: 13 values in use, scale 9, 1 off-scale
Unassigned text: 0.0000   PASS
Independence: every step ran in one context; no step or calibration pass was independent (R4); the screen list was reused from the apps/playground run's plan, not built in this context
```

**What was measured.** The designer has no app of its own; the playground hosts it. Each capture walks the whole page, but two collector `exclude` selectors skip what this package does not style: the playground's own chrome (`.pg-app > :not(.pg-designer)`) and the form the kit renders on the canvas (`.fs-canvas__frame > :not(.fs-canvas__page-guide)`). The `tally` summary counts 3,510 text elements skipped as excluded and 246 as hidden. The host wrappers around the designer (`div#root`, `.pg-app`, `.pg-designer`) set no margin, padding or gap, so no box outside the designer is graded. Same 11 screens, 2 widths and 2 kits as the playground run; the two selectors are recorded on the `variant` records of `plan.jsonl` (hash `8587d7b71205`), so this plan does not compare with the playground's. The kit changes only the canvas and the palette's items here.

**The scale.** The spec's designer column only (`:122` to `:128`), because the designer and the HTML kit each have their own type scale (`:118`): 11px serves label and caption, 12px label, caption and code, 14px (the base) every role, 16px heading. Weights 400 and 600 (`:138`), spacing 2 to 24px in nine steps (`:140`). No line-height scale is declared, so line heights are not graded. `sources.md` gives each step's line.

**Exceptions applied** (`exceptions.jsonl`, 73 site keys): only the values `test/style-scale.test.ts` lists for the designer that render here: `h1.fs-toolbar__title` 17px (`:62`), `div.fs-canvas__surface` 40px padding (`:81`) and `button.fs-tabs__tab` 9px padding (`:82`, 71 keys because each tab key holds a React id). An exception covers every property of its site, so those sites' other values are excepted too. The listed 7px button and input paddings need no exception: the tool grades them `compensated` (648 elements). `.fs-visually-hidden` (`:71`) renders at load (`packages/designer/src/Designer.tsx:357`) but the collector skips it as hidden, so it yields no record to grade. The other listed designer values do not render in a state a URL reaches.

## Per role

Counts are elements over all 44 captures; WRONG-ROLE and OFF are `tally` statuses. No element used the caption or code role, and none was unassigned, so the role map is empty.

**Heading**: 176 elements on 11 screens, 0.00% on scale (tag 176)

```
size    12px WRONG-ROLE 132 -> fold to 14px | 17px excepted 44
weight  600 132 | 600 excepted 44
line    18px 132 | 25.5px excepted 44   (not graded)
example sites: h3.fs-palette__group-title, h1.fs-toolbar__title
```

**Body**: 22 elements on 11 screens, 100% on scale (tag 22)

```
size    14px 22
weight  400 22
line    21px 22   (not graded)
example sites: p.fs-empty
```

**Label**: 1,172 elements on 11 screens, 100% on scale (tag 600, context 572)

```
size    12px 60 | 14px 958 | 14px excepted 154
weight  400 952 (110 excepted) | 600 66 (44 excepted)
line    normal 192 | 18px 12 | 21px 814 (154 excepted)   (not graded)
example sites: button.fs-tabs__tab, the palette's item span (context button), label.fs-canvas__step
```

## Decisions


Defaults follow REPORT.md (add a step at 3 or more owners, else fold to the `nearest` step the `tally` gives). No off-scale value has 3 owners, so there is no "add a step" row.

1. Heading 12px, wrong role (132 elements, 1 owner, `h3.fs-palette__group-title` at `--fs-font-size-sm`, whose spec row is caption, note, code, dense control). Fold to 14px, or give the 12px row a heading role in the spec. Default: fold to 14px. The spec lists this exact question as undecided (`docs/spec/11-theming.md:145`). The playground run's decision 4 said 16px for the same owner, but its own `tally` gave `nearest` 1400 for this value too: 14px is the base step and serves every role, so it is closer than the 16px heading step. 14px is the rule's answer in both runs; 16px was that report's departure from it.
2. Margin 113.5px on the palette disclosure's count span (22 elements, 11 screens): a one-sided `margin-inline-start: auto` (`packages/designer/src/designer.css:361`), graded off because the collector marks auto only when both sides match. It is layout, not a spacing choice. Default: exception, on the owner's yes.

**Excepted values, not decision rows.** Three values render off a step but are graded `excepted` (`nearest` -1), because `test/style-scale.test.ts` lists them: `h1.fs-toolbar__title` 17px (44 elements, `:62`), the tab padding 9px (308, `:82`) and the canvas surface padding 40px (44, `:81`, with its reason at `packages/designer/src/designer.css:543`). Issue #356's closing comment settled the 17px title ("Nothing to fix"). Whether any listed exception folds onto a step stays the spec's open question (`docs/spec/11-theming.md:144`); this run proposes no fold for them.

## Findings by owner

From the `owner` records. A trace is a lead to check, not proof.

| # | Owner | Rendered | Trace |
| --- | --- | --- | --- |
| O1 | `h3.fs-palette__group-title` | 12px heading on 132 elements, 11 screens (wrong role) | located: `packages/designer/src/designer.css:318` (`--fs-font-size-sm`), markup `packages/designer/src/panels/Palette.tsx:133` |

Spacing: the only off-scale value is decision 2's margin, located at `designer.css:361`. By elements, the designer's spacing is padding 6px (4,400), gap 8px (1,364), padding 12px (748) and padding 7px compensated (648).

## Prevention

- `test/style-scale.test.ts` already enforces the designer's scale on `packages/designer/src/designer.css`: a settled fold lands as a change there and in the spec. That is R12's rule step for decision 1; its `settled.jsonl` line names that test as its `lint`.
- Decision 2 needs no rule: the test already allows `auto`, and the value is a rendering artefact of a one-sided auto margin, not a declared length.
- Drafted for the designer's agent context once the decisions settle: `Designer text: 14px base, 11px or 12px for small labels, captions and code, 16px for panel headings; weights 400 and 600 (tokens: --fs-font-size-xs, -sm, base, -lg)`.

## Departures

- COLLECTOR.md:18 defines `exclude` for third-party and user-content regions. The canvas form is the kit's rendering of an authored document, close to user content, but the playground chrome is first-party. This run excluded it anyway, because the scope is `packages/designer` and the playground is only its host; no rule covers a package that renders only inside a host app. Proposed to the owner as a rule change.
- The selectors are recorded as an `exclude` field on each `variant` record of `plan.jsonl`, a field the tool ignores, so the plan hash and `comparable` change with the scoping.

## About this run

- All 30 tool fixtures and both collector fixtures passed; the collector holds no banned name.
- The screen list was reused from the apps/playground run's plan; the user did not confirm it in this run. No route matched the side-effect list.
- Source was read from an export of the pinned commit. The checkout had untracked catalog files from other runs and no tracked change, so the commit is recorded without `+dirty`.
- Catalog files beside this one: `plan.jsonl` (hash `8587d7b71205`), `scale.jsonl` (hash `fee22e1d6c3c`), `rolemap.jsonl` (empty), `exceptions.jsonl` (73), `tally.jsonl`, `history.jsonl`, `sources.md`. No stale exceptions.
- Approval: the owner's standing instruction in chat to keep running upkeep entries, with no spend limit and no per-run cap. No estimate was written down before the capture, as R8 asks. The one the pilot supported and the run worked from: 48 captures at about 0.9 s each, under a minute of capture, plus one model reading the pilot, one tally and one trace. R8's default cap would be 1.25 times that; the owner set none. Spend, estimated from tokens: about 1.5M input (mostly re-read context) and 40k output on one model, plus about 2 minutes of build and capture time.
