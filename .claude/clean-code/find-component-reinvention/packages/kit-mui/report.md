# Component reinvention audit: packages/kit-mui

**This run FAILED its own check: canary 3 was not grouped with its source.** Its describe worker classed the name-blind rewrite of `TextAreaNode` as `form-field`, while `TextAreaNode` is `text-field`, so the class-based `group` step never put the two together. The scope `.` run failed the same check the same way (proposal 1). Every other check passed: coverage, row checks, calibration, the visual half's controls, `diff` with no problems, and the after-step check. Read the families below as found within each class: a labelled input filed under the other of these two classes would be missing from its family.

**Decisions the last run left open (R12 check).** No catalog existed for this scope. The last run recorded at the pinned commit whose scope covers kit-mui (scope `.`, commit 8e92d4c) wrote no `settled.jsonl`, so every item of its decision list is still open or was settled without a record; the owner says which. Five of its items involve kit-mui: 2 (text answer fields in the two kits, where kit-mui's TextFieldNode and TextAreaNode were wrappers), 4 (boolean choices, where kit-mui's CheckboxNode and SwitchNode were the two wrappers), 12 (select kit pair), 13 (step navigation kit pair) and 14 (kit pairs with a kit-mui wrapper). This run re-finds the kit-mui half of items 2 and 4 (decisions 2 and 1 below); items 12 to 14 pair kit-mui with kit-html, which is outside this scope.

```
Component reinvention audit: packages/kit-mui  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/find-component-reinvention/packages/kit-mui/   Work folder: session scratchpad, outside the repo
Since last run: first run
Coverage: 1.0000 over 3 files (0 adjusted)   PASS   Cross-check: find-reinvention catalog absent for this scope (no rows.jsonl under its packages/kit-mui folder), skipped
Rows: 29 (17 eligible; choice 4, layout 4, other 4, provider 3, text-field 3, alert 1, breadcrumb 1, button 1)   Excluded: 0
Groups: 2 judged of 2; 0 classes split; residuals judged 1 of 1
Visual proof: rendered   Locale en-US, zone America/New_York (effective), fonts fallback (no hosted fonts; every member uses the theme's one font stack)
Rendered: 38 of 51 cells (13 unreachable, 0 blocked, 0 cut)
Evidence: 4 CONFIRMED, 0 REFUTED, 7 BLOCKED (measured before the quarter rule: 8 CONFIRMED, 2 REFUTED, 1 BLOCKED)
Spend: $12.07, no per-run cap was set (R8 asks for one) (estimated from tokens)
Canaries: 3 of 4 behaved as planted   FAIL   (1 colour variant, a CheckboxNode copy whose checked box is #a84a3c instead of the theme primary: grouped with CheckboxNode, VARIANT, 300 px noticeable in `on` and 0 px in the other four states, pass. 2 twin of TextFieldNode with its adapter byte for byte: SAME, 0 px against TextFieldNode in all four states, pass. 3 name-blind rewrite of TextAreaNode: classed form-field, so grouped with RepeaterNode and judged DIFFERENT there, never compared with its source, fail. 4 initials box in the checkbox's vocabulary: classed avatar, in no group, pass.)
Families implemented 2+ times: 2 (last run: first run)
```

**Approval.** The owner's standing instruction in chat to keep running upkeep entries with no spend limit; no per-run cap was set (R8 asks for one), and no cost estimate was made up front. The same approval covered the step-1b build: the repo's toolchain ran on this machine from an exported copy, nothing was installed, and no screenshot left the machine.

**What 2 means here.** kit-mui draws one renderer per document node type, 27 of the 29 rows in `renderers.tsx`, every renderer private and reached only through `muiRendererKit`'s registry, so every importer count is 0 and no import site moves. Every family member is a `wrapper`: each configures Material UI components, so both families have 0 copies and are "configurations of one library component". JUDGE.md's reference rule adds the Material UI component of each class (`Checkbox`, `TextField`) as a reference member, and its canonical rule then makes that component the default to keep. Both families are pairs of node types the kit's definitions publish separately (`Checkbox` and `Switch`, `TextField` and `TextArea` in `definitions.ts`), so each is a product question about whether two node types should both exist, the same two that the kit-html run found.

**Cells.** 51 cell records across three units: G0001 (25), G0002 (16) and the residual G0001.r1 (10). G0001.r1 holds RadioGroupNode and RadioItemNode, whose 10 cells are the same captures as their G0001 cells, so there are 41 distinct real cells: 32 captured and 9 unreachable. The 9 are the reference `Checkbox` in all 5 states (it has no label or message prop, so no state's payload reaches it) and RadioItemNode in 4 (outside a radio group it always renders disabled and unchecked, renderers.tsx:696-704). G0001 lost 9 of 25 cells and G0001.r1 4 of 10, both more than a quarter, so their 7 evidence records read BLOCKED whatever `diff` measured. G0002 lost none.

## Decision list

Ordered by import sites to move, which are 0 for both. "Keep" follows the canonical rule in JUDGE.md: the design-system component first.

1. Boolean choice (G0001). 0 copies (+2 wrappers, not counted: CheckboxNode and SwitchNode), 2 looks in every state, the reference `Checkbox` unreachable in all 5 states. Default: keep Material UI's `Checkbox` (design-system component); both members already render it or its `Switch` inside `FormControl` and `FormControlLabel`, so realistically keep both node types. SwitchNode (renderers.tsx:593) draws the same boolean with a track instead of a box: 1386 px in `off`, 1673 in `on`, 1704 in `invalid`, 1163 in `disabled`, 5125 in `long`, against CheckboxNode (renderers.tsx:320). Move 0 import sites. Proof: measured in 5 of 5 states; evidence BLOCKED by the quarter rule. Before the rule, CheckboxNode measured REFUTED in `disabled`: its disabled box and RadioItemNode's disabled radio differ by 99 px whose largest region is 13 px, under the tool's 16 px threshold, where the judge predicted two looks. Sheet: work folder `sheets/G0001.png`.
2. Text answer (G0002). 0 copies (+3 wrappers, not counted: TextFieldNode, NumberFieldNode, TextAreaNode), 3 looks in every state, nothing unreachable. Default: keep Material UI's `TextField` (design-system component); all three already render it. TextFieldNode with `multiline` renders the same multi-line `TextField` that TextAreaNode renders with `rows` 4 (renderers.tsx:277 and 563-564); rendered with only the payload's props, TextAreaNode differs from TextFieldNode by 1360 px in `empty`, `value` and `disabled` and 1844 in `invalid`. NumberFieldNode renders identically to TextFieldNode (0 px in all four states). Settle whether `TextField.multiline` and `TextArea` should both exist. Move 0 import sites. Proof: CONFIRMED in 4 of 4 states. Sheet: work folder `sheets/G0002.png`.

Proposals for the owner (skill rules, not repo findings):
1. `text-field` and `form-field` split a labelled input from its family in two runs now (scope `.` and this one). Judge both classes as one group, or merge them in the widget list.
2. A reference member that cannot take the class's payload (`Checkbox` has no label) is unreachable in every state, and those cells count toward the quarter rule, which here blocked G0001's evidence. Leave a reference member's unreachable cells out of the quarter rule, or let the reference be the library's labelled form of the component.
3. Give the widget list a class for static content (heading, text, divider, image), or a per-scope `other` limit: kit-html and kit-mui both exceed the 10% `other` limit for that reason (departures).
4. The judge brief does not say that disabled controls of different shapes can fall under the 16 px region threshold; both of this run's REFUTED-before-the-rule records come from that one pair.

## Top families

```
G0001  choice: yes or no answer, on or off answer      5 members incl. the reference  1 VARIANT  2 DIFFERENT (RadioGroupNode, RadioItemNode)  canonical Material UI Checkbox
  members:  @mui/material/Checkbox          library (reference)  [canonical]
            renderers.tsx:320 CheckboxNode  wrapper  0 importers  tokens  (anchor)
            renderers.tsx:593 SwitchNode    wrapper  0 importers  tokens
  state     Checkbox      CheckboxNode  SwitchNode                     (rendered)
  off       unreachable   look 1        look 2  1386 px  box 15,28-192,45
  on        unreachable   look 1        look 2  1673 px  box 17,25-192,45
  invalid   unreachable   look 1        look 2  1704 px  box 15,28-192,75
  disabled  unreachable   look 1        look 2  1163 px  box 15,28-192,45
  long      unreachable   look 1        look 2  5125 px  box 15,21-578,56
  if merged: no line; the canonical Checkbox reaches no state, so no pair against it exists.
  wrappers: both configure Material UI's FormControl, FormControlLabel and FormHelperText; they count as consumers.
G0002  text-field: typed text answer, numeric answer, multiline text answer   4 members incl. the reference  2 VARIANT  canonical Material UI TextField
  members:  @mui/material/TextField           library (reference)  [canonical]
            renderers.tsx:257 TextFieldNode   wrapper  0 importers  tokens  (anchor)
            renderers.tsx:290 NumberFieldNode wrapper  0 importers  mixed
            renderers.tsx:547 TextAreaNode    wrapper  0 importers  tokens
  state     TextField  TextFieldNode    NumberFieldNode  TextAreaNode      (all rendered)
  empty     look 1     look 2  888 px   look 2  888 px   look 3  1470 px
  value     look 1     look 2  888 px   look 2  888 px   look 3  1470 px
  invalid   look 1     look 2  898 px   look 2  898 px   look 3  1958 px
  disabled  look 1     look 2  888 px   look 2  888 px   look 3  1470 px
  if merged onto TextField: TextFieldNode and NumberFieldNode lose their full-width outline (box 236,16-623,71 in `empty`); TextAreaNode's 4-row box becomes a one-line input of default width (box 16,16-623,140 in `empty`).
  wrappers: all three configure Material UI's TextField; they count as consumers.
```

Pixel counts compare each member with the first member on its row that rendered: CheckboxNode in G0001 (the canonical reaches no state), the canonical TextField in G0002. Look numbers count every rendered member of the unit, so RadioGroupNode holds look 3 in G0001. NumberFieldNode differs from TextFieldNode only in what it accepts and emits (renderers.tsx:306 and 313-315), so it is a VARIANT that renders identically.

## Families 11 to 30

None. The residual G0001.r1 (RadioGroupNode anchor, RadioItemNode DIFFERENT: one option of a group, not the question; 1660 px in `disabled`, its only reachable state) has no SAME or VARIANT member.

Components classed `other` (4): Heading (section title h1 to h6), TextNode (body paragraph), DividerNode (separator line), ImageNode (authored picture). Candidates for the widget list: `heading`, `text`, `divider`, `image`. Classed `provider` (3): DensityTheme, FormDirection, WithDefaults.

## Prevention drafts

Drafts only; nothing was applied. Each settled item becomes a guard rule, a lint entry or a written reason (R12), recorded in `settled.jsonl` beside this report.

- **Imports.** The design-system components are already the only components these renderers draw, and `eslint.config.js` keeps component libraries out of `core` and `designer`; no new import rule is needed inside kit-mui.
- **Names.** Every member is private to `renderers.tsx` and registered by node type, so no import rule reaches a copy, and a guard rule on a name would refuse nothing. If the owner retires one node type, the reason line is "no rule can express it: the copy is a published node type, removed from `definitions.ts` and the registry together".
- **Literal styling.** No difference above comes from a literal: NumberFieldNode is `mixed` only through its inline-label layout, which the payloads leave off. No colour-literal rule is drafted.
- **Migration map** (from the frozen adapters). TextFieldNode, NumberFieldNode, TextAreaNode onto `TextField`: `props.label` to `label`, `value` to `value`, `error` to `error` plus `helperText`, `props.disabled` to `disabled`; the renderers add `fullWidth` and a reserved helper line, and TextAreaNode's `rows` becomes `multiline` with `rows`. CheckboxNode and SwitchNode onto `Checkbox`: `value` to `checked`, `props.disabled` to `disabled`; the label and message have no `Checkbox` prop and stay in `FormControlLabel` and `FormHelperText`.
- **Catalog lines** for CLAUDE.md: none until the decision list is settled; both canonical choices are Material UI components the kit already uses.

## Departures

- **Reuse.** No catalog existed for this scope, so CATALOG.md "Re-running" did not apply, and no slots, verdicts or adapters were reused. The bookkeeping tool was the kit-html run's build (branch `claude/upkeep-component-reinvention-kit-html`), reused after it passed all 35 fixtures again; its inventory, judge, harness, capture, diff and sheet scripts were adapted. That is reuse of method, not a previous run of this scope.
- **Cross-check.** ROWS.md names find-reinvention's package-scope folder, which has no `rows.jsonl`, so the cross-check was skipped. For information only, its whole-repo `rows.jsonl` (commit ad265c3) filtered to kit-mui gave 27 component rows as `old` against these 29: 0 removed; FormDirection and WithDefaults are rows only here.
- **`other` limit.** 4 of 29 real rows are `other` (0.1379, over the 0.1000 default). The limit was raised to 2000 basis points because the kit draws static content node types with no class in the closed widget list (proposal 3); every real row passed its other checks. WithDefaults was sent back once (its `wraps` named a local, not an imported component) and passed on the retry.
- **Reference members.** Material UI is the only component library kit-mui uses, so it was taken as the design system: `Checkbox` joined G0001 and `TextField` joined G0002 as reference members, re-exported from a work-folder file, with adapters of their own documented props. The judge gave both a verdict (VARIANT); those verdicts are left out of the verdict counts because they are not rows, and their evidence records are counted. The residual G0001.r1 got no reference, because its class's reference is already in G0001. A reference's `hash` in the catalog is its package version.
- **Grouping.** Group IDs come from grouping the real rows. A group formed only because of a canary was judged and rendered for the canary check and is left out of every count.
- **Calibration** took one round (two fresh judges): both matched the key written before the round and agreed with each other, and that brief was frozen. It is the kit-html run's frozen brief with the mounting described for Material UI.
- **Payloads.** One shared payload per state, the kit-html run's tables for `choice` and `text-field` (`states.jsonl`), so the two kits' runs compare.
- **Frame.** Each member is mounted alone in a 640 x 400 element with 16 px padding on white, inside `ThemeProvider` with `createTheme({ colorSchemes: { dark: true } })` and `CssBaseline`, as `apps/playground/src/App.tsx` mounts the kit, in light mode.
- **Build.** Vite from the repo's installed packages under Node's permission model (no network, writes only to the work folder; addons and workers had to be allowed and are not covered by it), with Material UI and Emotion aliased to kit-mui's installed copies. It built on the first try; the module list held no module from the live tree. Containment passed (fetch, socket and service worker all failed), calibration returned all 2400 pixels exactly, and the zone took effect. The after-step check found no new file in the live tree and no status change.
- **Roles.** Every step ran in a fresh subagent context: describers on a cheaper model; calibration judges, group judges and the adapter writer on the most capable one. Importer counts leave out test files.
- **Spend** is estimated from subagent token counts at list prices plus an allowance for the coordinator: describe $0.63, judging and calibration $3.54, adapters $0.90, coordinator $7.00.

## Appendix

In this folder: `components.jsonl` (29 rows with slots), `verdicts.jsonl` (every judged unit with verdicts, looks, measured evidence and pairs, references included, canaries left out), `adapters.jsonl` (32 frozen adapters), `states.jsonl` (9 frozen states for choice and text-field), `history.jsonl`. Removed since last run: none (first run at this scope). Cut: none.
