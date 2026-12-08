# Component reinvention audit: packages/designer

**This run FAILED its after-step check.** RENDER.md "After the step" fails the run on any change outside the catalog folder, and the version-control status after the render step listed two untracked paths that were not there at the start: `.claude/clean-code/css-override-census/packages/` and `.claude/clean-code/ledger/20261208T084617Z-css-override-census-packages-designer.jsonl`. They came from a concurrent upkeep run (css-override-census) that the coordinator started in the same checkout, not from the build: neither is newer than the marker written before the render step, and the search for files newer than the marker found none. The rule makes no exception for them, so the run records `fail`. Every other check passed.

**Decisions the last run left open (R12 check).** The last run (scope `.`, commit 8e92d4c) wrote no `settled.jsonl`, so all 14 items of its decision list are still open or were settled without a record; the owner says which. Items 1 (draft text inputs), 3 (typed value editor), 6 (colour field), 7 (condition mode row), 8 (CSS declaration value), 9 (bindable text row), 10 (JSON draft box) and 11 (source textarea) lie in this scope and are re-measured below; items 2, 4, 5, 12, 13 and 14 (kit pairs and the renderer placeholder) lie outside it.

```
Component reinvention audit: packages/designer  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/find-component-reinvention/packages/designer/   Work folder: session scratchpad, outside the repo
Since last run: first run
Coverage: 1.0000 over 28 files (0 adjusted)   PASS
Rows: 62 (44 eligible; form-field 15, feature 14, text-field 12, button 3, list 3, other 3, tabs 3, modal 2)   Excluded: 21 (test 21)
Groups: 7 judged of 7; 1 class split; residuals judged 8 of 8
Visual proof: rendered   Locale en-US, zone America/New_York (effective), fonts loaded (system fonts, no hosted fonts)
Rendered: 109 of 218 cells (105 unreachable, 4 blocked adapter_inexpressible, 6 units cut)
Evidence: 0 CONFIRMED, 0 REFUTED, 51 BLOCKED (measured before the quarter rule: 46 CONFIRMED, 0 REFUTED, 5 BLOCKED)
Spend: $14.23, no cap (estimated from tokens)
Canaries: 4 of 4 behaved as planted   PASS
Families implemented 2+ times: 4 (last run: first run)
```

**Approval.** The owner's standing instruction in chat to keep running upkeep entries with no spend limit; no per-run cap was set (R8 asks for one). The same approval covered the step-1b build: the repo's toolchain ran on this machine from an exported copy, nothing was installed, and no screenshot left the machine.

**How this run relates to the last.** The last run audited the whole repo and failed one check: its name-blind canary was classed `text-field` while its source `RawCss` was classed `form-field`, so the class-keyed `group` step kept them apart. This run is scoped to the designer, as the survey asked, and chose canary sources whose class does not sit on that boundary (a colour field copied from `Color`, a twin of `JsonEditor`, a rewrite of the `CodeEditor` textarea, and an initials box); all four were grouped and judged as planted. The boundary is still unstable on real code: this run's describers classed `RawCss` and `DeclarationField` as `text-field` where the last run's classed them `form-field`. Of the last run's eight designer items, four are re-found below (1, 3 with 9, 6, 7); `DeclarationField` (item 8) now sits with the draft text inputs; `DraftValue` and `JsonEditor` (item 10) were split by class, and `ComputedEditor` against `CodeEditor` (item 11) was judged DIFFERENT. This is the first run with this scope, so the header says "first run"; the last run's 22 families covered the whole repo, and 13 of them were kit pairs outside this scope.

**Why every evidence result reads BLOCKED.** RENDER.md reports a group's members BLOCKED when more than a quarter of its cells are not `ok`, and `unreachable` counts as not `ok`. Every rendered unit lost more than a quarter, nearly all to states no props reach (inspector fields show an error only after a failed commit, and none has a disabled prop). Before that rule, `diff` measured 46 CONFIRMED, 0 REFUTED and 5 BLOCKED: no rendered result contradicted a prediction. The rule is followed as written; proposal 1 below asks the owner to change it.

**Other departures.** No catalog existed for this scope, so CATALOG.md "Re-running" did not apply; this run still reused, from the `packages/designer` rows of the scope `.` catalog, 32 rows' slots (by `reuse` against that catalog: 32 reused, 26 changed, 4 added, 0 removed; only the 30 changed and added rows were described) and 20 adapters whose member hash and state payload were unchanged. The `text-field` and `form-field` `value` states carry one payload line that varies by member type (text "Quarterly report", number 1234, JSON {"a":1}, colour #336699, length 12px, CSS "padding: 8px;"), inherited from the last run's frozen tables; STATES.md asks for one shared payload per state, so `value` pixel counts in G0007.p1 and G0002.p3 include payload differences where members hold different value types (NumberField, DraftValue, ValueField, OptionValue, Length). The `text-field` class was judged as 3 parts and a cross-part group because the canaries took it to 15 members, over the cap; its 12 real rows alone would not have been split (appendix). The build ran Vite from the repo's installed packages under Node's permission model (no network, writes only to the work folder; addons and workers had to be allowed and are not covered by it), with one repair (`--configLoader native`, because Vite writes a bundled config next to the config file). Playwright's `serviceWorkers: 'block'` still let a registration resolve on the first containment run, so the harness refuses `register` with an init script; containment then passed (fetch, socket and service worker all failed), and calibration returned all 2400 pixels exactly. A (member, state) pair that appears in two units was captured once and its two takes reused in both units' `diff` input. Canary cells were left out of a second `diff` run per canary group; the counts above come from that run. The frame mounts each member in `.fs-shell[data-fs-theme=light] > .fs-panel.fs-panel--right > .fs-inspector`, the panel stretched to the frame width. Importer counts leave out test files. Every step ran in a fresh subagent context: describers on a cheaper model, judges, calibration judges and adapter writers on the most capable one.

## Decision list

Ordered by import sites to move, which are 0 for every family (every copy is private to its module), then by copies. "Keep" follows the canonical rule; the designer has no design-system component (invariant 2), so it falls to importers (all 0) and then to the member that shows the most states.

1. Draft text input (G0007.p1). 6 copies, no wrappers, 6 looks in `value` and 5 in `empty`; `invalid` and `disabled` unreachable in all, `empty` unreachable in NumberField; DeclarationField blocked (its `onCommit` result is read). Default: keep DataKeyField (Properties.tsx:103; anchor, ties on importers and states; DraftValue is a superset with more input kinds). The copies share the draft, commit on blur or Enter and revert on Escape logic: KeyField, DraftValue, TranslationKeyField, LiteralField, NumberField, DeclarationField. Move 0 import sites. Proof: measured, CONFIRMED for every rendered member before the quarter rule; reported BLOCKED (11 of 28 cells `ok`). The `value` payload varies by member type (departures), so NumberField's and DraftValue's `value` pixels include it. Sheet: work folder `sheets/G0007.p1.png`.
2. Single value editor row (G0002.p3). 4 copies, no wrappers, 5 looks in `empty` and `value`; `invalid` unreachable in ValueField, OptionValue and RuleMessage, `long` in OptionValue and RuleMessage, `disabled` in all. Default: keep PropRow (Properties.tsx:432): it ties with Length at 4 `ok` states and the tie is broken by the anchor; each copy is a subset of it: Length, ValueField, OptionValue, RuleMessage. A merge needs a design decision, not a deletion. Move 0 import sites. Proof: measured, reported BLOCKED (15 of 25 cells `ok`). The `value` payload varies by member type (departures), so the `value` pixels include it. Sheet: work folder `sheets/G0002.p3.png`.
3. Colour field (G0002.p1). 1 copy, 2 looks in `empty` (4261 px) and `value` (3721 px); ColorEditor cannot show `invalid` or `long`. Default: keep Color (FriendlyStyle.tsx:339: label, validation and error); ColorEditor (Properties.tsx:705) has no label and no validation and writes on every keystroke. Move 0 import sites. Proof: measured, reported BLOCKED (6 of 10 cells `ok`). Sheet: work folder `sheets/G0002.p1.png`.
4. Show-when guard row (G0002.p2: 4 members, 1 VARIANT, 2 DIFFERENT; ConditionEditor and OperandField do another job). 1 copy, 2 looks in `empty` (1734 px) and `value` (11914 px). Default: keep VisibilityRow (Properties.tsx:254). RuleGuard (Rules.tsx:628) labels it "Apply when", has no set-state styling and no "nothing to test against" hint, and draws its expression mode as a bare textarea instead of ComputedEditor. Move 0 import sites. Proof: measured, reported BLOCKED (8 of 20 cells `ok`). Sheet: work folder `sheets/G0002.p2.png`.

Proposals for the owner (skill rules, not repo findings):
1. Leave `unreachable` cells out of the quarter rule and out of the Check's "more than half the planned real cells are not `ok`", or the evidence of any package whose fields reach few states reads BLOCKED however well it rendered. This run passes that Check line with exactly half (109 `ok` of 218).
2. Group `text-field` and `form-field` members together before judging, or give the describe brief a rule that separates them: the same components moved between the two classes from one run to the next.

## Top families

```
G0007.p1  text-field: submitted answer name, component identifier, message lookup key   7 members  6 VARIANT
  members:  panels/Properties.tsx:103 DataKeyField   hand-rolled  0 importers  [canonical]
            panels/Properties.tsx:181 KeyField, panels/ActionFields.tsx:351 DraftValue, panels/Binding.tsx:170 TranslationKeyField,
            panels/ConditionEditor.tsx:265 LiteralField, panels/Rules.tsx:335 NumberField, panels/StyleTab.tsx:154 DeclarationField
  state   DataKeyField  KeyField          DraftValue        TranslationKeyField  LiteralField      NumberField       DeclarationField
  empty   look 1        own, 1746 px      own, 3864 px      own, 3038 px         own, 2032 px      unreachable       blocked
  value   look 1        own, 1284 px      own, 4202 px      own, 3252 px         own, 2262 px      own, 2026 px      blocked
  if merged onto DataKeyField: each copy changes inside its box (all within 17,16-623,74) in `empty` and `value`.
G0002.p3  form-field: single property value                                  5 members  4 VARIANT
  state   PropRow   Length          ValueField      OptionValue     RuleMessage
  empty   look 1    own, 4094 px    own, 5398 px    own, 5459 px    own, 2739 px
  value   look 1    own, 4532 px    own, 7912 px    own, 6505 px    own, 6447 px
  invalid look 1    own, 13675 px   unreachable     unreachable     unreachable
  long    look 1    own, 7541 px    own, 9891 px    unreachable     unreachable
G0002.p1  form-field: colour value     2 members  1 VARIANT  canonical Color
  empty   look 1    ColorEditor own, 4261 px (box 17,16-623,73)
  value   look 1    ColorEditor own, 3721 px (box 17,16-623,73)
  if merged onto Color: ColorEditor shows a label, the "Default" placeholder and validation where it showed none.
G0002.p2  form-field: show-when guard  4 members  1 VARIANT  2 DIFFERENT (ConditionEditor, OperandField)  canonical VisibilityRow
  empty   look 1    RuleGuard own, 1734 px (box 17,29-623,52)
  value   look 1    RuleGuard own, 11914 px (box 17,16-623,282)
```

Pixel counts compare each copy with the canonical copy; every state shown was rendered. "Own" means a look of its own. In G0007.p1 and G0002.p3 the `value` payload varies by member type (departures), so those `value` counts include the payload difference.

## Families 11 to 30

None: the other judged units held only DIFFERENT members (buttons, lists, modals, selects, tabs, the JSON and source text areas, and the settings blocks).

Components classed `other` (3): PanelResize (a draggable panel separator), EvaluatorNote (a hint line), SelectionLayer (selection frames over the canvas). Candidates for the widget list: `separator`, `hint`.

## Prevention drafts

Drafts only; nothing was applied. Each settled item becomes a guard rule, a lint entry or a written reason (R12), recorded in `settled.jsonl` beside this report.

- **Names.** The copies are private, so no import rule reaches them. Once items 1 to 4 are settled, add the retired names (for example `ColorEditor`, `RuleGuard`, `KeyField`) to the `SHARED_HELPERS` declaration rule in `eslint.config.js`, which already refuses a known name declared outside its home. It cannot see a copy under a new name.
- **Literal styling.** No family's differences come from `hardcoded` styling, so no colour-literal rule is drafted.
- **Migration map** (from the frozen adapters). Color/ColorEditor: `value` and `onChange` carry over, `label` is new, `id` is dropped (Color makes its own). VisibilityRow/RuleGuard: RuleGuard's `rule.when` becomes `value`; `dataKeys` and `onChange` carry over; `id` and `label` are dropped. DataKeyField/KeyField: `value` and the commit callback carry over (`onRename` becomes `onCommit`), `nodeKey` and `overridden` are new.
- **Catalog lines** for CLAUDE.md's Shared helpers, valid only once the decision list is settled: `Color` (designer `src/panels/FriendlyStyle.tsx`, internal): a labelled, validated CSS colour field with a swatch; `DataKeyField` or a shared draft hook for every blur-or-Enter committed text box.

## Appendix

In this folder: `components.jsonl` (62 rows with slots), `verdicts.jsonl` (every judged unit with verdicts, looks, measured evidence and pairs; canaries left out), `adapters.jsonl` (84 frozen adapters), `states.jsonl` (27 frozen states for button, form-field, list, modal, select, tabs and text-field), `history.jsonl`. Removed since last run: none. Cut (not rendered, all members DIFFERENT): G0001.r1, G0003.r1, G0002.p4.r1, G0002.p4.r1.r1, G0007.x, G0007.p3.r1.r1.

Units as judged: `form-field` (16 rows with one canary, 15 real) was split into G0002.p1 to G0002.p4 and cross-part group G0002.x. `text-field` (15 rows with three canaries, 12 real) was split into G0007.p1 to G0007.p3 and cross-part group G0007.x only because the canaries took it over the 12-member cap; that is 14 units in all, and `verify --check groups` passed. With real rows only, `group` gives 7 groups, 1 oversize and 4 singles.

Canaries (all four PASS). The package has no badge or empty state, so they copy from the two largest classes that the reused slots predicted before the first tool pass. 1: a colour variant of `Color` with its error text in #9e0000 instead of the inherited text colour. Grouped with `Color` and judged VARIANT; noticeable only in `invalid` (584 px, region 35) and 0 px in `empty`, `long` and `value`. 2: a twin of `JsonEditor`, with its adapter copied byte for byte. Judged SAME; 0 px in both rendered states. 3: a name-blind rewrite of `CodeEditor` ("rows" for "lines", section and footer for div and p). Grouped with `CodeEditor` and judged VARIANT; noticeable in `empty` (108 px, region 27). 4: an initials box styled as a colour text input. Grouped with the draft text inputs and judged DIFFERENT. Canary cells were left out of a second `diff` run per canary group, and every count above comes from that run.
