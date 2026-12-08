# Type rhythm audit: packages/kit-html

**The run FAILED its canary check: 19 of 20 entries passed.** `logged-out` was not rejected (got `empty`): the playground has no sign-in, so the auth marker matched in the fresh context; and with no saved kit choice there the Material UI kit rendered, so the kit-scope selector excluded every text element. No login marker was invented. The entry's rules make this failure unavoidable on an app without sign-in; the gap is reported to the tool's maintainers. Every element canary passed at both widths, and `bad-route` passed. Departure: the element canaries were appended inside the kit's root, which sits in the main landmark (`main.fs-canvas`), not to the landmark itself, because anywhere else in `main` the scope's selector excludes them.

**Decisions earlier runs left open (R12).** This is the first run at `packages/kit-html`. `.claude/clean-code/type-rhythm/` has no `settled.jsonl`, so the six items of the scope `.` report's decision list (commit 8e92d4c) are still open or were settled without a record; the owner says which. The unmerged `apps/playground` (PR #359) and `packages/designer` (PR #422) runs left nine and two more, also with no `settled.jsonl`. Rows shared with the playground run, so the owner settles each question once: this run's 1, 2, 3, 4, 5, 8 and 9 are its 1, 2, 3, 5, 6, 7 and 7, and this run's 6 is its 8. That run defaulted its decision 8 to fold to 4px, which departed from the rule: the tool's `nearest` takes the smaller step on a tie (ALGORITHM.md:87), so the rule's answer is 2px, as here. Issue #356, closed by the owner, settled the character sheet's 17, 22 and 26px headings as the example document's authored styles: a settled decision with no `settled.jsonl` line.

```
Type rhythm audit: WillowForms HTML kit (packages/kit-html)  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08   Mode: browser
Environment: 127.0.0.1:5304 (test: a production build of the playground from an export of the pinned commit, Plain HTML kit, example data only)   Tier: full
Catalog: .claude/clean-code/type-rhythm/packages/kit-html/   Work folder: session scratchpad, outside the repo
Since last run: first run at this scope (scope . on 2026-11-25: sizes in use 13, 0 ungraded; apps/playground on 2026-12-08: 12, off-scale 3; packages/designer on 2026-12-08: 3, 0; none comparable)
Coverage: 22 of 22 captures, routes 11 of 11   PASS
Not measured: dark theme | dialogs, menus, toasts | Preview mode, selection and other states no URL reaches | 1,070 text elements outside the kit (playground and designer chrome) excluded by selector | excluded routes: 0
Scale: declared at docs/spec/11-theming.md:114 (HTML kit column :124 to :132, weights :138, spacing :140; enforced by test/style-scale.test.ts)   Role fit: graded
Fluid type: none found in packages/kit-html/src
Canaries: 19 of 20   FAIL
Sizes: 11 in use, the scale has 8, 3 off-scale
Weights: 4 in use, scale 2, 2 off-scale
Spacing: 18 values in use, scale 9, 4 off-scale
Unassigned text: 0.0014   PASS
Independence: every step ran in one context; no step or calibration pass was independent (R4)
```

**What was measured.** The kit renders only inside a host, so this run captured the playground with the Plain HTML kit chosen, 11 screens at 2 widths. One collector `exclude` selector skips every element that neither holds the kit's root (`.fsh-screen`) nor sits inside it; the `tally` summary counts 1,070 text elements skipped as excluded, 0 hidden. The root's ancestors cannot be excluded without excluding the kit. Of them only the designer's `div.fs-canvas__surface` sets spacing (padding 24px and 40px, 22 captures), and it is excepted as the designer exception `test/style-scale.test.ts:81` lists; the 40px still counts among the 18 spacing values in use.

**The scale.** The spec's HTML kit column only (`:118`: each has its own type scale): 12px caption, 13px label and caption, 14px body and label, 16px (the base) every role, 18 to 32px heading. Weights 400 and 600 (`:138`), spacing 2 to 24px in nine steps (`:140`). No line-height scale is declared, so line heights are not graded. `sources.md` gives each step's line and role.

**Exceptions applied** (`exceptions.jsonl`, 2 site keys): `div.fsh-alert` padding 14px (`test/style-scale.test.ts:100`; open issue #365 disputes that entry) and the canvas surface above. An exception covers every property of its site. `.fsh-button` 9px (`:99`) needs none: the tool grades it `compensated` (96 elements). The tool also grades the character sheet's `div.fsh-stack` padding 14px `compensated` (8 elements: 14px plus a 2px border reaches the 16px step; authored at `apps/playground/src/examples/character-play.ts:160`). Nothing lists it, but `compensated` is not `off`, so it is not among the 4 off-scale spacing values; the spec allows the one-border allowance only for a listed exception (`:140`), so whether it should count is a question for the owner (decision 10).

## Departures

- `exclude` scopes first-party markup: COLLECTOR.md:18 defines it for third-party and user-content regions, and the playground and designer chrome are first-party. The selector is recorded in `plan.jsonl` on the `variant` record as `collector_exclude`, a field the tool ignores, so this plan's hash differs from the playground run's.
- The element canaries were planted somewhere other than CAPTURE.md says; the failure line gives where and why.
- No per-run cap was set (R8 asks for one); the owner's standing instruction sets no spend limit.
- The user never confirmed the screen list (CAPTURE.md "Screen list" step 6); it is the coordinator's plan, the same 11 screens as the playground and designer runs.
- The estimate came from the designer run's capture timings, not from this run's pilot (CAPTURE.md "Estimate").
- 17 of the 18 role-map keys contain React ids (for example `p#_r_3a_-message.fsh-field__message`), so a re-run whose field order changes may miss them and must re-run the pilot.

## Per role

Counts are elements over all 22 captures; OFF is a `tally` status.

**Heading**: 162 elements on 11 screens, 83.95% on scale (tag 162)

```
size    16px 4 | 17px OFF 12 (1 owner) -> 16px | 18px 36 | 20px 66 | 22px OFF 12 (1 owner) -> 20px | 24px 14 | 26px OFF 2 (1 owner) -> 24px | 32px 16
weight  500 OFF 12 | 600 114 | 700 OFF 36
example sites: h3.fsh-card__title, h3.fsh-heading, h2.fsh-heading
```

**Body**: 20 elements on 9 screens, 100% on scale (tag 20)

```
size    14px 2 | 16px 18
weight  400 20
example sites: p.fsh-text.fsh-text--body, p.fsh-text.fsh-text--small
```

**Label**: 1,190 elements on 11 screens, 100% on scale (tag 1,182, context 8)

```
size    13px 422 | 14px 524 | 16px 244
weight  400 494 | 600 696
example sites: label.fsh-field__label, select.fsh-input option, button.fsh-button.fsh-button--solid
```

486 of the label elements are the options of closed selects, which the collector records because they are not `display: none`.

**Caption**: 42 elements on 9 screens, 100% on scale (map 42)

```
size    12px 4 | 13px 38
weight  400 42
example sites: p.fsh-field__message, p.fsh-text.fsh-text--caption
```

**Unassigned**: 2 elements on 1 screen, 16px, weight 400: the alert's message `span` (`packages/kit-html/src/renderers.tsx:821`), whose key it shares with label spans. No element used the code role.

## Decisions

Defaults follow REPORT.md (add a step at 3 or more owners, else fold to the tool's `nearest`). No value has 3 owners. Where the repo has already answered, the row says so and proposes that answer instead of the rule's default.

1. Heading 17px (12 elements, 1 owner, the character sheet's `h4`). Fold to 16px, or record an exception. Default: fold. Proposed: exception, since #356 settled these as authored styles (`docs/spec/11-theming.md:118`).
2. Heading 22px (12 elements, 1 owner, the character sheet's `h2`). Fold to 20px, or exception. Default: fold. Proposed: exception (#356).
3. Heading 26px (2 elements, 1 owner, the character sheet's `h1`). Fold to 24px, or exception. Default: fold. Proposed: exception (#356).
4. Heading weight 500 (12 elements, 1 owner, the same `h2`, `apps/playground/src/examples/character-layout.ts:78`). Fold to 400, or exception. Default: fold. Proposed: exception (authored, `:118`).
5. Heading weight 700 (36 elements on 8 screens, 1 owner, `h3.fsh-card__title`). The spec states it: a card title declares no weight and keeps the browser's bold (`:138`). Record an exception, or set 600 at `packages/kit-html/src/kit-html.css:356`. Default: fold to 600. Proposed: exception, the spec's stated behaviour.
6. Margin 3px (244 elements on 10 screens): the browser's default margin on `input.fsh-checkbox` and on the radio `input`, which the kit renders and never sets (`.fsh-checkbox` at `packages/kit-html/src/kit-html.css:269`; the radio inputs at `packages/kit-html/src/renderers.tsx:717` and `:751` have no rule of their own). Fold to 2px (the tool's nearest: a tie takes the smaller step, ALGORITHM.md:87). Default: fold. Proposed: `margin: 0`, as the switch's input already has (`packages/kit-html/src/kit-html.css:447`), since the value is the browser's default, not a choice. `test/style-scale.test.ts` cannot see it, because the sheet declares nothing.
7. Margin 5px (8 elements, 1 screen): the radio `input`'s default start margin, same cause as 6. Fold to 4px. Default: fold. Proposed: `margin: 0`, with decision 6.
8. Gap 18px (28 elements, 1 screen, `div.fsh-stack` in the character sheet). Fold to 16px, or exception. Default: fold. Proposed: exception (authored, `:118`).
9. Gap 28px (16 elements, 1 screen, `div.fsh-grid.fsh-grid--fill` in the character sheet). Fold to 24px, or exception. Default: fold. Proposed: exception (authored, `:118`).
10. Padding 14px plus a 2px border (8 elements, 1 screen, the character sheet's `div.fsh-stack`), graded `compensated`, not off. Count an unlisted compensated padding as off, or leave it. Default: leave it (the tool's grading). Proposed: exception (authored, `:118`).

## Findings by owner

From the `owner` records. A trace is a lead to check, not proof. All three owners are the kit's `.fsh-heading` sized by the example document's style property.

| # | Owner | Rendered | Trace |
| --- | --- | --- | --- |
| O1 | `h2.fsh-heading` | 22px on 12 elements, 1 screen | located: `apps/playground/src/examples/character-layout.ts:78` (authored) |
| O2 | `h4.fsh-heading` | 17px on 12 elements, 1 screen | located: `apps/playground/src/examples/character-play.ts:52` (authored) |
| O3 | `h1.fsh-heading` | 26px on 2 elements, 1 screen | located: `apps/playground/src/examples/character-sheet.ts:318` (authored) |

Spacing, from the `space` and `spacesite` records:

- Margin 3px, 244 elements: `input.fsh-checkbox` (one key per React id) and the radio `input`. Trace: library default, here the browser's; `packages/kit-html/src/renderers.tsx:345`, `:717`, `:751` render the inputs and no rule sets their margin.
- Margin 5px, 8 elements: the radio `input`, the same trace.
- Gap 18px, 28 elements: candidates `apps/playground/src/examples/character-layout.ts:75` and `apps/playground/src/examples/character-play.ts:116` (authored).
- Gap 28px, 16 elements: located `apps/playground/src/examples/character-layout.ts:89` (authored).
- Not off-scale, noted: margins of -346px and -778px on the character sheet's `div.fsh-screen` (graded `negative`) are the over-constrained right margin of a root with `min-width: 1120px` (`apps/playground/src/examples/character-sheet.ts:314`), not a spacing choice.

By elements, the kit's spacing is padding 10px (1,108), gap 2px (916), padding 6px (772) and gap 12px (524).

## Prevention

- `test/style-scale.test.ts` already enforces the kit's scale on `packages/kit-html/src/kit-html.css`. A settled fold for decisions 5 to 7 lands as a declaration there, which the test then holds; each `settled.jsonl` line names that test as its `lint`.
- Decisions 1 to 4 and 8 to 10 concern an example document's authored styles, which no stylesheet test reads; the reason for no rule is the spec's carve-out (`docs/spec/11-theming.md:118`).
- Drafted for the kit's agent context once the decisions settle: `HTML kit text: 16px base, 14px labels and small text, 13px help text and inline labels, 12px compact help text, headings 18/20/24/32px; weights 400 and 600 (tokens: --fsh-font-size-2xs to -3xl)`.

## About this run

- All 30 tool fixtures and both collector fixtures passed; the collector holds no banned name. Nothing planted entered the repo.
- The screen list is the coordinator's plan, the same 11 screens as the playground and designer runs; the user did not confirm it in this run. No route matched the side-effect list.
- Source was read from an export of the pinned commit. The checkout had untracked catalog files from other runs and no tracked change, so the commit is recorded without `+dirty`.
- Catalog files beside this one: `plan.jsonl`, `scale.jsonl`, `rolemap.jsonl` (18 entries), `exceptions.jsonl` (2; the alert entry is disputed in open #365), `tally.jsonl`, `history.jsonl`, `sources.md`; hashes are in the run record. No stale exceptions.
- Approval: the owner's standing instruction in chat to keep running upkeep entries, with no spend limit and no per-run cap. Estimate before capture: about 1.5M input and 40k output tokens on one model, plus about 2 minutes of build and capture; R8's default cap would be 1.25 times that, about 1.9M input and 50k output tokens. The owner set no per-run cap (R8 asks for one). Spend, estimated from tokens: about 1.3M input (mostly re-read context) and 40k output, plus about 2 minutes of build and capture.
