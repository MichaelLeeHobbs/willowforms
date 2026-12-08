# Component reinvention audit: packages/kit-html

**Decisions the last run left open (R12 check).** No catalog existed for this scope. The last run recorded at the pinned commit whose scope covers kit-html (scope `.`, commit 8e92d4c) wrote no `settled.jsonl`, so every item of its decision list is still open or was settled without a record; the owner says which. Five of its items involve kit-html: 2 (text answer fields in the two kits), 4 (boolean choices in kit-html), 12 (select kit pair), 13 (step navigation kit pair) and 14 (kit pairs with a kit-mui wrapper). This run re-finds item 4 (decision 1 below) and the kit-html half of item 2 (decision 2); items 12 to 14 pair kit-html with kit-mui, which is outside this scope.

```
Component reinvention audit: packages/kit-html  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/find-component-reinvention/packages/kit-html/   Work folder: session scratchpad, outside the repo
Since last run: first run
Coverage: 1.0000 over 1 files (0 adjusted)   PASS   Cross-check: find-reinvention catalog absent (no rows.jsonl for this scope), skipped
Rows: 28 (18 eligible; other 5, choice 4, layout 4, text-field 3, alert 1, breadcrumb 1, button 1, card 1)   Excluded: 0
Groups: 2 judged of 2; 0 classes split; residuals judged 1 of 1
Visual proof: rendered   Locale en-US, zone America/New_York (effective), fonts loaded (system fonts, no hosted fonts)
Rendered: 34 of 42 cells (8 unreachable, 0 blocked, 0 cut)
Evidence: 7 CONFIRMED, 0 REFUTED, 2 BLOCKED (measured before the quarter rule: 9 CONFIRMED, 0 REFUTED, 0 BLOCKED)
Spend: $15.77, no per-run cap was set (R8 asks for one) (estimated from tokens)
Canaries: 4 of 4 behaved as planted   PASS
Families implemented 2+ times: 2 (last run: first run)
```

**Approval.** The owner's standing instruction in chat to keep running upkeep entries with no spend limit; no per-run cap was set (R8 asks for one), and no cost estimate was made up front either. The same approval covered the step-1b build: the repo's toolchain ran on this machine from an exported copy, nothing was installed, and no screenshot left the machine.

**What 2 means here.** kit-html draws one renderer per document node type, all 28 in `renderers.tsx`, every one private and reached only through `htmlRendererKit`'s registry, so every importer count is 0 and no import site moves. Both families are pairs of node types that the kit's definitions publish separately (`Checkbox` and `Switch`, `TextField` and `TextArea` in `definitions.ts`), so neither is a stray copy: each is a product question about whether two node types should both exist.

**Cells.** 42 cell records across three units: G0001 (20), G0002 (12) and the residual G0001.r1 (10). G0001.r1 holds RadioGroupNode and RadioItemNode, whose 10 cells are the same captures as their G0001 cells (same member, state and adapter), so there are 32 distinct real cells, 28 of them captured (RadioItemNode's 4 unreachable cells are not). All 8 unreachable cells are RadioItemNode, which outside a radio group always renders disabled and never checked (renderers.tsx:757-758), so only `disabled` reaches it. G0001 lost 4 of 20 cells (not more than a quarter) and keeps its evidence; G0001.r1 lost 4 of 10, so its 2 members read BLOCKED by the quarter rule although `diff` measured both CONFIRMED.

## Decision list

Ordered by import sites to move, which are 0 for both. "Keep" follows the canonical rule in JUDGE.md: kit-html has no design-system component and no shared folder, importers tie at 0 and states tie, so the anchor is kept.

1. Boolean choice (G0001). 1 copy (SwitchNode), no wrappers, 2 looks in every state, nothing unreachable for either. Default: keep CheckboxNode (renderers.tsx:331; anchor, ties on importers and on states with SwitchNode); realistically keep both, since `Checkbox` and `Switch` are separate published node types. SwitchNode (renderers.tsx:620) draws the same boolean with a track instead of a box: 1125 px in `on`, 1280 in `off`, 1698 in `invalid`, 1288 in `disabled`, 4723 in `long`. Move 0 import sites. Proof: CONFIRMED in 5 of 5 states. Sheet: work folder `sheets/G0001.png`.
2. Text answer (G0002). 1 copy (TextAreaNode), no wrappers, 2 looks in every state, nothing unreachable. Default: keep TextFieldNode (renderers.tsx:243; anchor, ties on importers and states). TextFieldNode with `multiline` already renders the same 4-row `textarea` in the same Field (renderers.tsx:275-280) that TextAreaNode renders (renderers.tsx:587-600); TextAreaNode adds a `rows` prop. Rendered with only the payload's props, TextAreaNode differs by its 4-row box: 1325 px in `empty` and `value`, 1781 in `invalid`, 1320 in `disabled`. Settle whether `TextField.multiline` and `TextArea` should both exist. Move 0 import sites. Proof: CONFIRMED in 4 of 4 states. Sheet: work folder `sheets/G0002.png`.

Proposals for the owner (skill rules, not repo findings):
1. Give the widget list a class for static content (heading, text, divider, image), or a per-scope `other` limit: a kit that draws content node types cannot meet the 10% `other` limit (this run raised it, departures).
2. JUDGE.md has no rule for a group verdict that contradicts calibration on the same pair. NumberFieldNode against TextFieldNode was VARIANT in all eight calibration runs and DIFFERENT in the group run, then rendered identically (0 px in all four states). Re-judging such a member once, or keeping the calibration verdict, would stop a single run deciding it.
3. Canary 3 asks for "one word changed in its default text"; a source with no default text of its own (every field here) cannot take that change in any state.

## Top families

```
G0001  choice: yes or no answer, on or off setting      4 members  1 VARIANT  2 DIFFERENT (RadioGroupNode, RadioItemNode)  canonical CheckboxNode
  members:  renderers.tsx:331 CheckboxNode  hand-rolled  0 importers  tokens  [canonical]
            renderers.tsx:620 SwitchNode    hand-rolled  0 importers  tokens
  state     CheckboxNode  SwitchNode          (all rendered)
  off       look 1        look 2  1280 px  box 16,17-184,36
  on        look 1        look 2  1125 px  box 16,17-184,36
  invalid   look 1        look 2  1698 px  box 16,17-184,60
  disabled  look 1        look 2  1288 px  box 16,17-184,36
  long      look 1        look 2  4723 px  box 16,21-612,53
  if merged onto CheckboxNode: SwitchNode's track and thumb become an 18 px box in every state (box 16,17-184,36 in `on`).
G0002  text-field: single or multi-line text entry    3 members  1 VARIANT  1 DIFFERENT (NumberFieldNode)  canonical TextFieldNode
  members:  renderers.tsx:243 TextFieldNode  hand-rolled  0 importers  tokens  [canonical]
            renderers.tsx:568 TextAreaNode   hand-rolled  0 importers  tokens
  state     TextFieldNode  TextAreaNode        NumberFieldNode
  empty     look 1         look 2  1325 px     look 1  0 px
  value     look 1         look 2  1325 px     look 1  0 px
  invalid   look 1         look 2  1781 px     look 1  0 px
  disabled  look 1         look 2  1320 px     look 1  0 px
  if merged onto TextFieldNode: TextAreaNode's 4-row box becomes a one-line input in every state (box 16,73-639,140 in `empty`).
```

Pixel counts compare each member with the canonical copy; every state shown was rendered. NumberFieldNode was judged DIFFERENT (it collects a number, renderers.tsx:313-325) and renders identically to TextFieldNode with the shared payload; it is not counted in the family.

## Families 11 to 30

None. The residual G0001.r1 (RadioGroupNode anchor, RadioItemNode DIFFERENT: one option of a group, not the question) has no SAME or VARIANT member.

Components classed `other` (5): Heading (section heading h1 to h6), Text (body copy), Divider (horizontal or vertical rule), Image (picture with sanitised source), WithDefaults (merges a node type's default props and renders its renderer; no markup of its own). Candidates for the widget list: `heading`, `text`, `divider`, `image`.

## Prevention drafts

Drafts only; nothing was applied. Each settled item becomes a guard rule, a lint entry or a written reason (R12), recorded in `settled.jsonl` beside this report.

- **Names.** Every member is private to `renderers.tsx` and registered by node type, so no import rule reaches a copy, and a guard rule on a name would refuse nothing (each node type needs its own renderer). If the owner retires one node type, the reason line is "no rule can express it: the copy is a published node type, removed from `definitions.ts` and the registry together".
- **Literal styling.** Both families use tokens only; no colour-literal rule is drafted.
- **Migration map** (from the frozen adapters). CheckboxNode/SwitchNode: identical props in every state (`label`, `disabled`, boolean `value`, `error`); only the node type differs. TextFieldNode/TextAreaNode: identical props in every state (`label`, `disabled`, `value`, `error`); TextAreaNode's `rows` becomes TextFieldNode's `multiline` (fixed at 4 rows).
- **Catalog lines** for CLAUDE.md: none until the decision list is settled; both canonical choices are node types, not helpers.

## Departures

- **Reuse.** No catalog existed for this scope, so CATALOG.md "Re-running" did not apply, and no slots, verdicts or adapters were reused. The bookkeeping tool was the designer run's build (branch `claude/upkeep-component-reinvention`), reused after it passed all 35 fixtures again; its inventory, harness, capture and sheet scripts were adapted. That is reuse of method, not a previous run of this scope.
- **Inventory.** The first parser pass found 27 of 28 pattern matches (coverage 0.9642): it missed `WithDefaults`, a named function expression returned from a `map` callback. The parser was extended to named function expressions and the second pass matched 28 of 28.
- **`other` limit.** 5 of 28 real rows are `other` (0.1785, over the 0.1000 default). The limit was raised to 2000 basis points because the kit draws static content node types with no class in the closed widget list (proposal 1); every row passed its other checks.
- **Calibration** took four rounds (eight fresh judges). The coordinator's key for the RadioGroupNode and RadioItemNode pair was corrected once after round 1: it listed RadioItemNode unreachable only in `on` and `invalid`, but alone it renders disabled in every state, so only `disabled` reaches it. The brief was rewritten three times: what makes a state reachable, how a single-choice member reads a payload's `options`, and that props the payload does not name stay unset (round 3 had predicted TextFieldNode with `multiline`). Round 4 matched the key and agreed between runs, and that brief was frozen.
- **Canaries.** The package has no badge or empty state, so canary sources came from the two largest eligible classes, predicted from the scope `.` catalog's kit-html slots and confirmed by grouping: choice (4) and text-field (3). 1: a copy of CheckboxNode with its `invalid` message colour #a4121a changed to #1f5a1f (brightness within 5%, 10.9 times the tool's colour threshold), the colour variant. 2: TextFieldNode reformatted and renamed, its adapter copied byte for byte, the twin. 3: TextAreaNode rewritten with no shared name word, renamed props, `section`/`label`/`footer`/`small` markup and a default caption "Caption" where the kit's default label is "Label", the name-blind rewrite; TextAreaNode has no default text of its own, and no state reaches this caption (proposal 3). 4: a box showing a person's initials in the checkbox's classes and vocabulary, the negative. Canary cells were left out of a second `diff` run per canary group, and every count above comes from that run.
- **Payloads.** One shared payload per state (`states.jsonl`). The text-field `value` is "1234", which a number field can show too. The choice payloads carry `options` ["Yes", "No"] and `selected`; single-choice members read `selected` as their own box checked.
- **Frame.** Each member is mounted alone inside `.fsh-screen[data-fsh-theme=light]` fixed at 640 x 400: the kit's root node class, which carries the tokens, the 16 px padding and the white surface.
- **Build.** Vite from the repo's installed packages under Node's permission model (no network, writes only to the work folder; addons and workers had to be allowed and are not covered by it), with `--configLoader native` from the start. It built on the first try; the module list held no module from the live tree. Containment passed (fetch, socket and service worker all failed), calibration returned all 2400 pixels exactly, and the zone took effect.
- **Roles.** Every step ran in a fresh subagent context: describers on a cheaper model; calibration judges, group judges and the adapter writer on the most capable one. Importer counts leave out test files.
- **Spend** is estimated from subagent token counts at list prices plus an allowance for the coordinator: describe $0.91, judging and calibration $8.08, adapters $0.78, coordinator $6.00.

## Appendix

In this folder: `components.jsonl` (28 rows with slots), `verdicts.jsonl` (every judged unit with verdicts, looks, measured evidence and pairs; canaries left out), `adapters.jsonl` (28 frozen adapters), `states.jsonl` (9 frozen states for choice and text-field), `history.jsonl`. Removed since last run: none (first run at this scope). Cut: none.
