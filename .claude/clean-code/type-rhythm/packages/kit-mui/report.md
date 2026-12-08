# Type rhythm audit: packages/kit-mui

**The run FAILED its canary check: 17 of 20 entries passed.** `logged-out` was accepted: the kit is measured inside the playground, which has no sign-in, so a signed-out capture is a normal valid capture, and no login marker was invented; the gap is reported to the tool's maintainers. `c4` failed at both widths (`padding unscaled`): the MUI theme declares no spacing steps, so this run writes none, and CAPTURE.md says that without a pair of space steps the canaries cannot be built and the run fails.

**Decisions earlier runs left open (R12).** This is the first run at `packages/kit-mui`. `.claude/clean-code/type-rhythm/` has no `settled.jsonl`, so all six items of the decision list of the run at 8e92d4c (its report landed in 76425cf) are still open or were settled without a record; the owner says which. Its decision 1 touches this package: it proposed leaving Material UI's defaults out of the scale, and `docs/spec/11-theming.md:118` now says so in words ("a kit built on a component library keeps that library's sizes"), with no `settled.jsonl` line. The unmerged runs on branches `origin/claude/upkeep-type-rhythm` (`apps/playground`, #359) and `origin/claude/upkeep-type-rhythm-designer` wrote no `settled.jsonl` either.

```
Type rhythm audit: WillowForms Material UI kit (packages/kit-mui)  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08   Mode: browser
Environment: 127.0.0.1:5305 (test: a production build of the playground from an export of the pinned commit, example data only)   Tier: full
Catalog: .claude/clean-code/type-rhythm/packages/kit-mui/   Work folder: session scratchpad, outside the repo
Since last run: first run at this scope (apps/playground on 2026-12-08: sizes in use 12, off-scale 3; packages/designer on 2026-12-08: 3, 0; scope . on 2026-11-25: 13, 0 ungraded; none comparable)
Coverage: 22 of 22 captures, routes 11 of 11   PASS
Not measured: dark theme | dialogs, menus, toasts | Preview mode, selection, field errors | text outside the kit's form: 1,070 elements excluded by collector selectors | spacing: no declared steps | excluded routes: 0
Scale: the host's MUI theme, apps/playground/src/App.tsx:97 (createTheme defaults of @mui/material 9.6.0; the spec's scales exclude this kit, docs/spec/11-theming.md:118)   Role fit: graded
Fluid type: none found in packages/kit-mui/src
Canaries: 17 of 20   FAIL
Sizes: 10 in use, the scale has 9, 4 off-scale
Weights: 3 in use, scale 4, 1 off-scale
Spacing: 25 values in use, scale 0, 0 off-scale
Unassigned text: 0.0000   PASS
Independence: every step ran in one context; no step or calibration pass was independent (R4)
```

**What was measured.** The kit has no page of its own; it renders the form on the playground designer's canvas. Each capture walks the whole page, but six collector `exclude` selectors keep only the form inside `.fs-canvas__frame` (listed in `sources.md` and recorded on the `variant` record of `plan.jsonl`, hash `272ca3624301`, so this plan differs from the playground's `cb9f6c877b9d`). The `tally` summary counts 1,070 text elements skipped as excluded and 548 as hidden. 11 screens at 390 and 1440px, Material UI kit only: 22 captures.

**The scale.** `docs/spec/11-theming.md:118` keeps this kit on its library's sizes, and `:21` says MUI's `ThemeProvider` owns its tokens; the kit sets no theme of its own. So the scale is the host's theme, `createTheme` defaults as the installed `@mui/material` 9.6.0 resolves them: sizes 12 (caption), 14 and 16 (any role), 20, 24, 34, 48, 60, 96px (heading); weights 300, 400, 500, 700. The theme declares spacing as a function of an 8px unit, not as steps, so spacing is not graded (decision 1 proposes steps). Line heights are theme ratios, not graded. `sources.md` gives each step's source.

**Exceptions applied** (`exceptions.jsonl`, 457 site keys). 456 are Material UI component sites (inputs, labels, helper text, buttons, checkboxes, radios, selects, alerts, cards), excepted under `:118` because the kit keeps the library's sizes; this covers the values the kit sets through those components too, `DensityTheme`'s sizes and margins and the inline label's 13px, which the token-drift run on this package (branch `origin/claude/upkeep-token-drift-kit-mui`) reads as MUI's own sizes and MUI-relative margins. One is the designer's canvas surface, an ancestor of the form that no exclude selector can drop. Graded: the kit's Box and Stack layout and its Typography text. `test/style-scale.test.ts` lists no kit-mui value.

## Per role

Counts are elements over all 22 captures; OFF and excepted are `tally` statuses. Line heights and spacing are not graded.

**Heading**: 162 elements on 11 screens, 66.66% on scale (tag 162)

```
size    17px OFF 12 (1 owner) -> fold to 16px | 20px 66 | 20px excepted 36 | 22px OFF 12 (1 owner) -> fold to 20px | 24px 18 | 26px OFF 2 (1 owner) -> fold to 24px | 32px OFF 16 (1 owner) -> fold to 34px
weight  400 4 | 500 12 | 500 excepted 36 | 600 OFF 110 (4 owners)
example sites: h1.MuiTypography-h1, h3.MuiTypography-h3, h3.MuiTypography-h6.MuiCardHeader-title (excepted)
```

**Body**: 114 elements on 11 screens, 100% on scale (map 94, tag 20)

```
size    14px 54 | 14px excepted 2 | 16px 58
weight  400 112 | 400 excepted 2
example sites: span.notranslate (select value), p.MuiTypography-root, div.MuiAlert-message (excepted)
```

**Label**: 704 elements on 11 screens, every one excepted, so no on-scale share (`-`) (map 550, context 84, tag 70)

```
size    13px excepted 202 | 14px excepted 36 | 16px excepted 466
weight  400 excepted 634 | 500 excepted 70
example sites: label.MuiFormLabel-root.MuiInputLabel-root, button.MuiButton-root, span.MuiFormControlLabel-label
```

**Caption**: 42 elements on 9 screens, 100% on scale (map 42)

```
size    12px 2 | 12px excepted 40
weight  400 2 | 400 excepted 40
example sites: span.MuiTypography-caption, p.MuiFormHelperText-root (excepted)
```

No element used the code role, and none was unassigned.

## Decisions

1. **Proposed: spacing steps for this kit.** MUI declares `theme.spacing(n)` with an 8px unit, not steps, so nothing was graded. Choose: (a) whole units, `spacing(1)` to `spacing(8)`: 8 to 64px; (b) half units, `spacing(0.5)` to `spacing(8)`: 4 to 64px in 4px steps; or another list, and where it stops. Default: (b), because MUI's own components use half units (`spacing(0.5)`, `spacing(1.5)`), and the largest spacing the kit's own layout renders (gap 16px, padding 16px) sits well below 64px. A settled list is written as `scale` records here, and the next run grades spacing and is not comparable with this one.

No other row: every off-scale value this run graded is authored by an example document, outside this scope (note below).

**Outside this scope, decided by the playground run (#359, branch `origin/claude/upkeep-type-rhythm`).** All four off-scale sizes and the off-scale weight come from `apps/playground/src/examples`: headings 17px (`character-play.ts:52`), 22px (`character-layout.ts:78`) and 26px (`character-sheet.ts:318`), which #359 decisions 1 to 3 default to exception as authored, as did decision 4 of the run at 8e92d4c; the 32px `h1` of every example (`builders.ts:22`), on the spec's 32px step in #359 but not on MUI's steps here; and weight 600 on headings (`builders.ts:22`, `character-layout.ts:44`, `character-play.ts:52`, `character-sheet.ts:318`), a spec step (`docs/spec/11-theming.md:138`) that #359 graded on. The authored gaps (12, 18, 20, 28px) are #359 decision 7; spacing is not graded here. The kit writing 13px and `DensityTheme`'s sizes and margins as numbers instead of reading the theme is decisions 1 and 2 of the token-drift kit-mui run, not repeated here.

## Findings by owner

From the `owner` records, in their order. A trace is a lead to check, not proof. All three are authored, outside this scope.

| # | Owner | Rendered | Trace |
| --- | --- | --- | --- |
| O1 | `h1.MuiTypography-h1` | 32px and 26px on 18 elements, 9 screens | candidates: authored `apps/playground/src/examples/builders.ts:22` (32px), `character-sheet.ts:318` (26px) |
| O2 | `h2.MuiTypography-h2` | 22px on 12 elements, 1 screen | located: authored `apps/playground/src/examples/character-layout.ts:78` |
| O3 | `h4.MuiTypography-h4` | 17px on 12 elements, 1 screen | located: authored `apps/playground/src/examples/character-play.ts:52` |

Spacing is not graded, so there are no spacing findings; `tally.jsonl` keeps the 42 `space` records (`unscaled`, `excepted`, `auto` or `negative`) for the run after decision 1.

## Prevention

- No rule exists for this package: `test/style-scale.test.ts` reads only the two published stylesheets, and the kit's sizes are JavaScript numbers in `sx` and theme overrides. The kit owns no tokens (`docs/spec/11-theming.md:21`), so a settled new step has nowhere to land in the kit: it lands in the host's theme (`apps/playground/src/App.tsx:97`), or as a `scale` record in this catalog when it only changes how this entry grades. The reason for no lint entry: no style linter reads `sx` objects in this repo.
- Decision 1 needs no rule; it changes only this catalog's `scale.jsonl`.
- Drafted for the kit's agent context: `MUI kit text: the host theme's variants (12px caption, 14px body2 and buttons, 16px body1 and fields, 20px and up headings); take sizes from theme.typography, not numbers`.

## Departures

- Collector `exclude` selectors scope the kit's form out of first-party chrome; COLLECTOR.md:18 defines `exclude` for third-party and user-content regions. The selectors are recorded in `plan.jsonl`, and 1,070 excluded text elements are on the `Not measured` line.
- One exception names designer markup (`div.fs-canvas__surface`), not a deliberate off-scale kit value: the collector cannot exclude an ancestor without its subtree.

## About this run

- All 30 tool fixtures and both collector fixtures passed; the collector holds no banned name. The tools are the `packages/designer` run's, reused after every fixture passed again. Nothing entered the repo.
- The screen list is the coordinator's plan, the same 11 screens as the playground and designer runs; the user did not confirm it in this run. No route matched the side-effect list.
- Source was read from an export of the pinned commit. The checkout had untracked catalog files from other runs and no tracked change, so the commit is recorded without `+dirty`.
- This report replaces a first version from the same captures, which graded spacing against an inferred list, graded Material UI's own values, and gave 12px a label role no source names. Nothing was rendered again.
- Catalog files beside this one: `plan.jsonl` (hash `272ca3624301`), `scale.jsonl` (hash `9ee7a50a1075`), `rolemap.jsonl` (270), `exceptions.jsonl` (457), `tally.jsonl`, `history.jsonl`, `sources.md`. No stale exceptions.
- Approval: the owner's standing instruction in chat to keep running upkeep entries, with no spend limit and no per-run cap. Pre-run estimate: about 1.5M input and 40k output tokens on one model (Claude Opus 5.5 at $4 and $20 per million: about $6.80), plus 26 captures at about 1 s each and a 1-minute build. R8's default cap would be 1.25 times that, about 1.9M input and 50k output tokens (about $8.50). Spend, estimated from tokens: about 3.5M input (mostly re-read context) and 60k output, about $15 at the uncached list price, which went past that default cap; the owner set no per-run cap.
