# Component reinvention audit: packages/kit-mui

**This run FAILED its own check: canary 3 was not grouped with its source.** Its describe worker classed the name-blind rewrite of `TextAreaNode` as `form-field`, while `TextAreaNode` is `text-field`, so the class-based `group` step put it with RepeaterNode (the only other `form-field` row) instead of its source; that group was judged and rendered for the canary check only and is in no count. The scope `.` run failed the same check the same way (proposal 1). Every other check passed: coverage, row checks, calibration (round 2, with the brief the group judges used), the visual half's controls, `diff` with no problems, and the after-step check. Read the families below as found within each class: a labelled input filed under the other of these two classes would be missing from its family.

**Decisions the last run left open (R12 check).** No catalog existed for this scope. The last run recorded at the pinned commit whose scope covers kit-mui (scope `.`, commit 8e92d4c) wrote no `settled.jsonl`, so every item of its decision list is still open or was settled without a record; the owner says which. Five of its items involve kit-mui: 2 (text answer fields in the two kits: G0016.p1, where kit-mui's NumberFieldNode was a VARIANT copy and its TextFieldNode and TextAreaNode were wrappers), 4 (boolean choices, where kit-mui's CheckboxNode and SwitchNode were the two wrappers), 12 (select kit pair), 13 (step navigation kit pair) and 14 (kit pairs with a kit-mui wrapper, the radio group among them). This run re-finds the kit-mui half of item 4 as decision 1 (G0001) and of item 2 as decision 2 (G0002), and agrees with both, NumberFieldNode included: VARIANT, counted as a copy. Its radio group residual (G0001.r1) has no SAME or VARIANT member, so it adds nothing to item 14. Items 12 and 13 and item 14's kit pairs set kit-mui against kit-html, which is outside this scope.

```
Component reinvention audit: packages/kit-mui  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/find-component-reinvention/packages/kit-mui/   Work folder: session scratchpad, outside the repo
Since last run: first run
Coverage: 1.0000 over 3 files (0 adjusted)   PASS   Cross-check: find-reinvention catalog absent for this scope (no rows.jsonl under its packages/kit-mui folder), skipped
Rows: 29 (17 eligible; choice 4, layout 4, other 4, provider 3, text-field 3, alert 1, breadcrumb 1, button 1)   Excluded: 0
Groups: 2 judged of 2; 0 classes split; residuals judged 1 of 1
Visual proof: rendered   Locale en-US, zone America/New_York (effective), fonts fallback (no hosted fonts; every member uses the theme's one font stack)
Rendered: 48 of 56 cells (8 unreachable, 0 blocked, 0 cut)
Evidence: 7 CONFIRMED, 2 REFUTED, 3 BLOCKED (measured before the quarter rule: 10 CONFIRMED, 2 REFUTED, 0 BLOCKED)
Spend: $25.74, no per-run cap was set (R8 asks for one) (estimated from tokens)
Canaries: 3 of 4 behaved as planted   FAIL   (1 colour variant, a CheckboxNode copy whose checked box is #a84a3c instead of the theme primary: grouped with CheckboxNode, VARIANT, 300 px noticeable in `on` and 0 px in the other four states, pass. 2 twin of TextFieldNode with its adapter byte for byte: SAME, 0 px against TextFieldNode in all four states, pass. 3 name-blind rewrite of TextAreaNode: classed form-field, so grouped with RepeaterNode and judged DIFFERENT there, never compared with its source, fail. 4 initials box in the checkbox's vocabulary: classed avatar, in no group, pass.)
Families implemented 2+ times: 2 (last run: first run)
```

Approval: the owner's standing instruction in chat to keep running upkeep entries, with no spend limit and no per-run cap. Spend is estimated at $25.74 from subagent tokens at list prices plus an allowance for the coordinator (describe $0.63, judging and calibration $9.65, adapters $2.46, coordinator $13.00). The same approval covered the step-1b build: the repo's toolchain ran on this machine from an exported copy, nothing was installed, and no screenshot left the machine.

**What 2 means here.** kit-mui draws one renderer per document node type, 27 of the 29 rows in `renderers.tsx`, every renderer private and reached only through `muiRendererKit`'s registry, so every importer count is 0 and no import site moves. JUDGE.md's reference rule adds the Material UI component that matches each group's class as a reference member (`Checkbox` for `choice`, `TextField` for `text-field`), its canonical rule makes that component the default to keep, and the reference's verdict counts like any other. Both families are pairs of node types the kit's definitions publish separately (`Checkbox` and `Switch`, `TextField` and `TextArea` in `definitions.ts`), the same two the kit-html run found; G0002 also holds NumberFieldNode, the one member that restyles what it wraps and so counts as a copy.

**Cells.** 56 cell records across three units: G0001 (25), G0002 (16) and the residual G0001.r1 (15). Every G0001.r1 cell (the reference `Checkbox`, RadioGroupNode and RadioItemNode) is the same capture as that member's G0001 cell, so there are 41 distinct real cells: 37 captured and 4 unreachable, all RadioItemNode in `off`, `on`, `invalid` and `long` (outside a radio group it always renders disabled and unchecked, renderers.tsx:696-704). G0001 lost 4 of 25 cells and G0002 none, so their evidence stands; G0001.r1 lost 4 of 15, more than a quarter, so its 3 evidence records read BLOCKED whatever `diff` measured.

**Sheets** are local only: they stay in the work folder (`sheets/`) and are never committed.

## Decision list

Ordered by import sites to move, which are 0 for both, then by group ID. "Keep" follows the canonical rule in JUDGE.md: the design-system component first.

1. Boolean choice (G0001). 0 copies (+2 wrappers, not counted: CheckboxNode and SwitchNode), 3 looks in every state among the reference and the two wrappers, nothing unreachable for them. Default: keep Material UI's `Checkbox` (design-system component); both members already render it or its `Switch` inside `FormControl` and `FormControlLabel`, so realistically keep both node types. SwitchNode (renderers.tsx:593) draws the same boolean with a track instead of a box: 1386 px in `off`, 1673 in `on`, 1704 in `invalid`, 1163 in `disabled`, 5125 in `long`, against CheckboxNode (renderers.tsx:320). Move 0 import sites. Proof: the reference and SwitchNode CONFIRMED in 5 of 5 states; CheckboxNode REFUTED in `disabled` only: its disabled box and RadioItemNode's disabled radio differ by 99 px whose largest region is 13 px, under the tool's 16 px threshold, where the judge predicted two looks (proposal 2). Sheet: work folder `sheets/G0001.png`.
2. Text answer (G0002). 1 copy (NumberFieldNode) (+2 wrappers, not counted: TextFieldNode and TextAreaNode), 3 looks in every state, nothing unreachable. Default: keep Material UI's `TextField` (design-system component); all three already render it. TextAreaNode passes `multiline` with `rows` from its own `rows` prop, 4 by default (renderers.tsx:563-564), a prop `definitions.ts:514` publishes; TextFieldNode with `multiline` passes no `rows` (renderers.tsx:271-286), so Material UI sizes that box to its content from one row. Rendered with only the payload's props, TextAreaNode differs from TextFieldNode by 1360 px in `empty`, `value` and `disabled` and 1844 in `invalid`. Settle whether `TextField.multiline` and `TextArea` should both exist. NumberFieldNode renders identically to TextFieldNode (0 px in all four states); see the note under Top families. Move 0 import sites. Proof: CONFIRMED in 4 of 4 states. Sheet: work folder `sheets/G0002.png`.

Proposals for the owner (skill rules, not repo findings):
1. `text-field` and `form-field` both hold labelled inputs, and the class-based `group` step keeps the two classes apart, so a labelled input filed under the other class is never compared with its family. Judge both classes as one group, or merge them in the widget list.
2. The judge brief does not say that disabled controls of different shapes can fall under the 16 px region threshold; both REFUTED records come from that one pair.
3. Give the widget list a class for static content (heading, text, divider, image), or a per-scope `other` limit: kit-html and kit-mui both exceed the 10% `other` limit for that reason (departures).

## Top families

```
G0001  choice: yes or no answer, on or off answer   5 members: CheckboxNode (anchor), 2 VARIANT (SwitchNode, reference Checkbox), 2 DIFFERENT (RadioGroupNode, RadioItemNode)   canonical Material UI Checkbox
  members:  @mui/material/Checkbox          library (reference)  [canonical]
            renderers.tsx:320 CheckboxNode  wrapper  0 importers  tokens  (anchor)
            renderers.tsx:593 SwitchNode    wrapper  0 importers  tokens
  state     Checkbox   CheckboxNode                         SwitchNode                           (all rendered)
  off       look 1     look 2   852 px  box 17,28-176,45    look 3   986 px  box 15,28-192,45
  on        look 1     look 2  1053 px  box 17,28-176,45    look 3  1115 px  box 17,25-192,45
  invalid   look 1     look 2  1089 px  box 17,28-176,75    look 3  1223 px  box 15,28-192,71
  disabled  look 1     look 2   766 px  box 17,28-176,45    look 3   890 px  box 15,28-192,45
  long      look 1     look 2  3394 px  box 17,21-562,56    look 3  3500 px  box 15,21-578,56
  if merged onto Checkbox: CheckboxNode loses its label beside the box in every state and its message in `invalid` (box 17,28-176,75); SwitchNode's track, label and message become a bare box (box 15,28-192,71 in `invalid`).
  wrappers: both configure Material UI's FormControl, FormControlLabel and FormHelperText around Checkbox or Switch; they count as consumers.
G0002  text-field: typed text answer, numeric answer, multiline text answer   4 members: TextFieldNode (anchor), 3 VARIANT (NumberFieldNode, TextAreaNode, reference TextField)   canonical Material UI TextField
  members:  @mui/material/TextField           library (reference)  [canonical]
            renderers.tsx:257 TextFieldNode   wrapper   0 importers  tokens  (anchor)
            renderers.tsx:290 NumberFieldNode restyled  0 importers  mixed   (copy)
            renderers.tsx:547 TextAreaNode    wrapper   0 importers  tokens
  state     TextField  TextFieldNode    NumberFieldNode  TextAreaNode      (all rendered)
  empty     look 1     look 2  888 px   look 2  888 px   look 3  1470 px
  value     look 1     look 2  888 px   look 2  888 px   look 3  1470 px
  invalid   look 1     look 2  898 px   look 2  898 px   look 3  1958 px
  disabled  look 1     look 2  888 px   look 2  888 px   look 3  1470 px
  if merged onto TextField: TextFieldNode and NumberFieldNode lose their full-width outline (box 236,16-623,71 in `empty`); TextAreaNode's box, 4 rows by default, becomes a one-line input of default width (box 16,16-623,140 in `empty`).
  wrappers: TextFieldNode and TextAreaNode configure Material UI's TextField; they count as consumers.
```

Pixel counts compare each member with the canonical. Look numbers count every rendered member of the unit, so in G0001 RadioGroupNode holds look 4 in every state. NumberFieldNode renders identically to TextFieldNode in all four states (0 px), but only because the frozen `value` payload, "1234" (`states.jsonl`), is numeric: a `type="number"` input (renderers.tsx:306) shows it as typed. Its `TextField` (renderers.tsx:302-316) also leaves out the `placeholder`, `multiline` and `onFocus` that TextFieldNode passes (renderers.tsx:276-277, 284), none of which the payloads set, and adds `fieldLayout`'s inline-label layout (renderers.tsx:311), which the payloads leave off.

## Families 11 to 30

None. The residual G0001.r1 has no SAME or VARIANT member, so it is not a family:

```
G0001.r1  choice: single option choice   3 members: RadioGroupNode (anchor), 2 DIFFERENT (reference Checkbox, RadioItemNode)   canonical Material UI Checkbox
  members:  @mui/material/Checkbox            library (reference)  [canonical]
            renderers.tsx:631 RadioGroupNode  wrapper   0 importers  tokens  (anchor)
            renderers.tsx:688 RadioItemNode   restyled  0 importers  inherited
  state     Checkbox   RadioGroupNode                        RadioItemNode                        (rendered; evidence BLOCKED by the quarter rule)
  off       look 1     look 2  1272 px  box 16,21-145,111    unreachable
  on        look 1     look 2  1524 px  box 16,21-145,111    unreachable
  invalid   look 1     look 2  1522 px  box 16,21-145,140    unreachable
  disabled  look 1     look 2  1115 px  box 16,21-145,111    look 3  783 px  box 16,27-176,46
  long      look 1     look 2  3770 px  box 16,21-610,134    unreachable
```

Components classed `other` (4): Heading (section title h1 to h6), TextNode (body paragraph), DividerNode (separator line), ImageNode (authored picture). Candidates for the widget list: `heading`, `text`, `divider`, `image`. Classed `provider` (3): DensityTheme, FormDirection, WithDefaults.

## Prevention drafts

Drafts only; nothing was applied. Each settled item becomes a guard rule, a lint entry or a written reason (R12), recorded in `settled.jsonl` beside this report.

- **Imports.** The design-system components are already the only components these renderers draw, and `eslint.config.js` keeps component libraries out of `core` and `designer`; no new import rule is needed inside kit-mui.
- **Names.** Every member is private to `renderers.tsx` and registered by node type, so no import rule reaches a copy, and a guard rule on a name would refuse nothing. If the owner retires one node type, the reason line is "no rule can express it: the copy is a published node type, removed from `definitions.ts` and the registry together".
- **Literal styling.** No difference above comes from a literal: NumberFieldNode is `mixed` only through its inline-label layout, which the payloads leave off. No colour-literal rule is drafted.
- **Migration map** (from the frozen adapters). TextFieldNode, NumberFieldNode and TextAreaNode onto `TextField`: `props.label` to `label`, `value` to `value`, `error` to `error` plus `helperText`, `props.disabled` to `disabled`; the renderers add `fullWidth` and a reserved helper line, NumberFieldNode adds `type="number"`, and TextAreaNode's `rows` becomes `multiline` with `rows`. CheckboxNode and SwitchNode onto `Checkbox`: `value` to `checked`, `props.disabled` to `disabled`; the label and message have no `Checkbox` prop (the reference's adapters carry the label only as the input's `aria-label`, and `invalid` as `aria-invalid`) and stay in `FormControlLabel` and `FormHelperText`.
- **Catalog lines** for CLAUDE.md: none until the decision list is settled; both canonical choices are Material UI components the kit already uses.

## Departures

- **Reuse.** No catalog existed for this scope, so CATALOG.md "Re-running" did not apply, and no slots, verdicts or adapters were reused. The bookkeeping tool was the kit-html run's build (branch `claude/upkeep-component-reinvention-kit-html`), reused after it passed all 35 fixtures again; its inventory, judge, harness, capture, diff and sheet scripts were adapted. That is reuse of method, not a previous run of this scope.
- **Review corrections.** Independent reviews of earlier versions of this run found defects, fixed here. NumberFieldNode and SelectNode were reclassed from `wrapper` to `restyled` (wraps `TextField`): `fieldLayout` overrides TextField's styling (renderers.tsx:71-77, 83, 90). Reference members were made always rendered, and reference verdicts now count. The judge brief went through three versions: v1 (calibrated, round 1), v2 (one added reference sentence, never calibrated; its judgements are superseded) and v3 (the reference sentence rewritten so a reference is never `-`; calibrated, round 2). Every verdict and look above comes from v3 judges.
- **Residual reference.** JUDGE.md picks a reference member by the group's class, so the residual G0001.r1, class `choice` like G0001, takes the same reference, `Checkbox`. An earlier version gave it `RadioGroup`; that was replaced, G0001.r1 was judged again with the frozen v3 brief, and its `Checkbox` cells are the existing G0001 captures (same member, state and adapter), so nothing was rendered for the change. The judge found `Checkbox` DIFFERENT from RadioGroupNode, which is why G0001.r1 is not a family and the value is 2. The local sheet `sheets/G0001.r1.png` still shows the earlier `RadioGroup` column and has not been rebuilt.
- **Calibration** took two rounds of two fresh judges. Round 1 used v1; round 2 used v3, whose shared text is the group judges' brief word for word. Both judges in each round matched the key written before round 1 and agreed with each other, and v3 was frozen. The calibration set holds real components only (JUDGE.md), none of them a reference member, so round 2 may not have exercised v3's changed reference sentence. v1 is the kit-html run's frozen brief with the mounting described for Material UI.
- **Cross-check.** ROWS.md names find-reinvention's package-scope folder, which has no `rows.jsonl`, so the cross-check was skipped. For information only, its whole-repo `rows.jsonl` (commit ad265c3) filtered to kit-mui gave 27 component rows as `old` against these 29: 0 removed; FormDirection and WithDefaults are rows only here.
- **`other` limit.** 4 of 29 real rows are `other` (0.1379, over the 0.1000 default). The limit was raised to 2000 basis points because the kit draws static content node types with no class in the closed widget list (proposal 3); every real row passed its other checks. WithDefaults was sent back once (its `wraps` named a local, not an imported component) and passed on the retry.
- **Reference members.** Material UI is the only component library kit-mui uses, so it was taken as the design system: `Checkbox` joined G0001 and G0001.r1 and `TextField` joined G0002 as reference members, re-exported from a work-folder file, with adapters of their own documented props. A reference's `hash` in the catalog is its package version.
- **Grouping.** Group IDs come from grouping the real rows.
- **Payloads.** One shared payload per state, the kit-html run's tables for `choice` and `text-field` (`states.jsonl`), so the two kits' runs compare.
- **Frame.** Each member is mounted alone in a 640 x 400 element with 16 px padding on white, inside `ThemeProvider` with `createTheme({ colorSchemes: { dark: true } })` and `CssBaseline`, as `apps/playground/src/App.tsx` mounts the kit, in light mode.
- **Build.** Vite from the repo's installed packages under Node's permission model (no network, writes only to the work folder; addons and workers had to be allowed and are not covered by it), with Material UI and Emotion aliased to kit-mui's installed copies, from a fresh export of the commit for each capture run. The module list held no module from the live tree. Containment passed (fetch, socket and service worker all failed), calibration returned all 2400 pixels exactly, and the zone took effect. The after-step check after the last capture run found no new file in the live tree and no status change.
- **Roles.** Every step ran in a fresh subagent context: describers on a cheaper model; calibration judges, group judges and adapter writers on the most capable one. Importer counts leave out test files.

## Appendix

In this folder: `components.jsonl` (29 rows with slots), `verdicts.jsonl` (every judged unit with verdicts, looks, measured evidence and pairs, references included, canaries left out), `adapters.jsonl` (37 frozen adapters), `states.jsonl` (9 frozen states for choice and text-field), `history.jsonl`. Removed since last run: none (first run at this scope). Cut: none.
