# CSS override census: packages/designer

**This run failed its coverage check.** `verify --check coverage` found one `extra` file: packages/designer/src/ResponsivePanel.tsx holds an inline style object (`style={width === undefined ? undefined : { width, flexBasis: width }}`, line 64) that the parser recorded and the walk did not count, because the walk's markers in the skill's INVENTORY.md include `style={{` and not a conditional `style={`. Every other check passed, and every count below comes from the census of record. See decision 1.

**Decisions the last run settled, with no record (R12).** The last run of this entry (scope `.`, commit 5d2d6dd, report .claude/clean-code/css-override-census/report.md) settled five decisions on 2026-11-25, and no `settled.jsonl` exists for any of them. All five are still settled without a record, for the owner to confirm (decision 3 drafts the lines):

- 1, isolate the designer's stacking: in force at this commit (`isolation: isolate`, packages/designer/src/designer.css:42) and exercised by e2e/canvas.spec.ts:236. No guard rule or lint entry.
- 2, keep a host's token overrides under explicit Dark: in force (`.fs-shell:where([data-fs-theme='dark'])`, packages/designer/src/designer.css:83), exercised by e2e/html-theme.spec.ts:60 and test/contrast.test.ts:74. No guard rule or lint entry.
- 3, z tokens: declined. 4, library cascade layer: declined. 5, hot-spot rewrites: declined. None has a written reason line.

```
CSS override census: packages/designer  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/css-override-census/packages/designer/   Work folder: session scratchpad, outside the repo
Coverage: 1.0000 over 6 files (0 unparsed), 1 extra file   FAIL
Rules: 237 (0 bad selectors)   Skipped: none   Unexpanded: 0 @extend, 0 @include
!important: 0 in 0 rules  by cause: a11y-print 0, inline-style 0, library 0, own-code 0, unknown 0, utility 0  (0 BLOCKED)
Library internals: 0 rules use 0 internal classes; 0 dead now
Deep chains: 0 rules with 4+ compounds   ID selectors: 0   Max specificity: 0,4,0
z-index: 3 distinct values in 4 uses; 3 layers needed; 0 named
Canaries: 6 of 6 behaved as planted   PASS
Since last run: first run at this scope; the whole-repo run (5d2d6dd, pass) is not comparable, but its repo-wide max of 0,3,1 shows the 0,4,0 rule at designer.css:1383 arrived since (#262)
Independence: one context ran every step, and the causes were classified by the agent that planted the canaries. Approval: the owner's standing instruction in chat to keep running upkeep entries with no spend limit; no per-run cap was set (R8 asks for one). Spend about 200k tokens, estimated
```

Result: the designer's stylesheet still fights nothing. It has no `!important`, no ID selector, no chain of four compounds and no library class, because the package depends on no UI library (packages/designer/package.json). Its 237 rules are 231 in designer.css and 6 inline `style` objects. The guards in packages/designer/src/designer.css.test.ts (invariant 3) declare two sanctioned rules that reach into kit markup; both are present and both are counted here as ordinary rules (hot-spot rank 6 is one of them).

## Decision list

1. Widen the coverage walk's inline-style marker in the upkeep skill. The walk lists `style={{`, so it misses a style object behind a condition (packages/designer/src/ResponsivePanel.tsx:64; packages/designer/src/panels/Canvas.tsx:580 has one too, but that file is counted by another marker). This run failed only on that. Default: yes, in the factory's upkeep skill (INVENTORY.md "Coverage count"), not in this repo: count `style={` as the whole-repo run already did and disclosed.
2. Lower the two `:has()` rows added in #262 (3a56ab5): designer.css:1383 `.fs-prop-row:not(.fs-prop-row--wide):has(> .fs-prop-row__clear) > .fs-prop-row__control` at 0,4,0, the package's highest, and designer.css:1378, the same context `> label` at 0,3,1. Default: no. Nothing loses to them today, and the last run's decision 5 (no hot-spot rewrites) stands. If taken, use the rewrites in rank 1 and 3 below.
3. Record the last run's five settled decisions in .claude/clean-code/css-override-census/settled.jsonl. Default: yes, with a `reason` on each: 1 and 2 "enforced by e2e tests (e2e/canvas.spec.ts:236, e2e/html-theme.spec.ts:60, test/contrast.test.ts:74); no guard or lint rule can express a stacking or cascade outcome"; 3, 4 and 5 "declined; nothing to enforce".

## Dead overrides

None. No selector uses a library's internal class, so there was no token to search for.

## Library internals by component

None. The package has no UI-library dependency (CLAUDE.md invariant 2). designer.css.test.ts allows two rules to reach into kit markup (`ALLOWED_CANVAS_REACH`) and pins each to the properties it may set. designer.css:1201 `.fs-canvas__surface:not(.is-preview) [data-fs-key]` sets only `pointer-events`, giving back the hit-testing a kit's disabled control (MUI's disabled ButtonBase) or the surface took away. designer.css:1187 `.fs-canvas__surface [data-fs-key]` sets only `scrollbar-color` and `scrollbar-width` to `auto`; it undoes what kit components would otherwise inherit from the designer's own surface, not anything a kit set. Neither names a library class.

## The z ladder

| Value | Uses | Files | What it stacks | Proposed layer |
|---|---|---|---|---|
| 1 | 1 | 1 | dashed page guide inside the canvas frame (designer.css:1016) | guide |
| 4000 | 1 | 1 | selection and hover frames with their toolbar (designer.css:1205) | selection |
| 5000 | 2 | 1 | drop indicator (designer.css:952), drag label (designer.css:970) | drag |

`verify --check layers`: 3 values, 3 layers, 0 problems. No two values stack in the wrong order. The ladder is the one the last run saw, so its decision 3 (no z tokens) stands and nothing is re-asked. The drafted tokens, in the existing `.fs-shell` custom properties, are unchanged: `--fs-z-guide: 1`, `--fs-z-selection: 4000`, `--fs-z-drag: 5000`. Spaced values (100, 200, 300) are still unsafe: `.fs-shell` is isolated now (designer.css:42), but the selection and drag layers share the rendered form's stacking context, as the comment above designer.css:952 says, and must clear a kit's own raised elements.

## Cascade layers

Nothing to layer: 0 `library`-cause `!important`, and the package injects no library CSS. The renderer and kits that do are outside this scope.

## Hot spots and files

| Rank | Rule | Spec | Rewrite, and what it stops needing to beat |
|---|---|---|---|
| 1 | designer.css:1383 `.fs-prop-row:not(.fs-prop-row--wide):has(> .fs-prop-row__clear) > .fs-prop-row__control` | 0,4,0 | `.fs-prop-row:where(:not(.fs-prop-row--wide):has(> .fs-prop-row__clear)) > .fs-prop-row__control` (0,2,0); it sets `grid-row` and `align-self`, which `.fs-prop-row__control` (:1315) does not, and `:not()` already excludes the `--wide` rule at :1627 |
| 2 | designer.css:1260 `.fs-selection__toolbar button.is-danger:hover` | 0,3,1 | `.fs-selection__danger:hover`, with the base and hover rules moved to a `.fs-selection__action` class; stops beating :1255. test/style-scale.test.ts lists `.fs-selection__toolbar button` as a spacing exception, so the list changes with it |
| 3 | designer.css:1378 `.fs-prop-row:not(.fs-prop-row--wide):has(> .fs-prop-row__clear) > label` | 0,3,1 | `.fs-prop-row:where(:not(.fs-prop-row--wide):has(> .fs-prop-row__clear)) > label` (0,1,1); only `align-self`, which `.fs-prop-row label` (:1333) and `.fs-prop-row.is-set label` (:1342) do not set. Keeping `.fs-prop-row` outside `:where()` keeps it above a host's bare `label` rule |
| 4 | designer.css:710 `.fs-dialog__actions button.is-primary:hover` | 0,3,1 | `.fs-dialog__primary:hover`, with the shared rules moved to a `.fs-dialog__action` class; stops beating :699. test/style-scale.test.ts lists `.fs-dialog__actions button, .fs-dialog__file`, so the list changes with it |
| 5 | designer.css:1140 `.fs-toolbar__toggle.is-active .fs-icon` | 0,3,0 | `:where(.fs-toolbar__toggle.is-active) .fs-icon` (0,1,0); wins over `.fs-icon` (:407) by order |
| 6 | designer.css:1201 `.fs-canvas__surface:not(.is-preview) [data-fs-key]` | 0,3,0 | keep: a sanctioned exception in designer.css.test.ts `ALLOWED_CANVAS_REACH`, which has to beat a kit's own disabled rule |
| 7 | designer.css:190 `.fs-body[data-fs-desktop-editing] > .fs-panel` | 0,3,0 | `:where(.fs-body[data-fs-desktop-editing]) > .fs-panel` (0,1,0); wins over `.fs-panel` (:179) by order |
| 8 | designer.css:195 `.fs-body[data-fs-desktop-editing] > .fs-canvas` | 0,3,0 | the same form, moved below `.fs-canvas` (:485), whose `min-width: 0` would otherwise win |
| 9 | designer.css:366 `.fs-palette__disclosure[aria-expanded='true'] .fs-icon` | 0,3,0 | `:where(.fs-palette__disclosure[aria-expanded='true']) .fs-icon`; `.fs-icon` (:407) comes later but sets no `transform` |
| 10 | designer.css:472 `.fs-tree__row.is-selected .fs-tree__type` | 0,3,0 | `:where(.fs-tree__row.is-selected) .fs-tree__type` (0,1,0); wins over `.fs-tree__type` (:466) by order, both setting `opacity` |

No file holds a flagged rule (`filestat` printed none), so the file table is empty.

## What this run did not see

- Out of scope: 29 unit test files (`*.test.ts`, `*.test.tsx`), which hold CSS only as test input.
- 2 style values come from a function call (`frameStyle`, packages/designer/src/panels/SelectionLayer.tsx:149 and :151) and are not expanded. The function (SelectionLayer.tsx:36) returns only `top`, `left`, `width` and `height`.
- Document CSS is data, not counted. The style panel keeps an `!important` the author wrote (packages/designer/src/panels/FriendlyStyle.tsx:38), as the whole-repo run recorded.
- Two marker hits are comments only (packages/designer/src/store.ts:163, packages/designer/src/panels/SelectionLayer.tsx:17); those files are recorded with no comment-derived rules, as INVENTORY.md asks.
