# Component reinvention audit: packages/renderer

**This run FAILED its own check, for two reasons.** First, no real group has two members rendered `ok` in one state: the scope's one group (G0001, class `alert`) holds MissingType and NodeBoundary, and NodeBoundary draws its notice only after a child throws, which no adapter can express, so only MissingType rendered. Second, more than half the planned real cells are not `ok` (4 of 6: 3 unreachable, 1 blocked `adapter_inexpressible`). Every other check passed: fixtures, coverage, the find-reinvention cross-check, row checks, calibration (round 3, with the brief the group judge used), the visual half's controls, `diff` with no problems, the canaries, and the after-step check. Read the result as: nothing in this scope is implemented twice by the judge's verdict, and the method could not measure the one pair it judged (proposals 1 and 2).

**Decisions the last run left open (R12 check).** No catalog existed for this scope. The last run recorded at the pinned commit whose scope covers the renderer (scope `.`, commit 8e92d4c) wrote no `settled.jsonl`, so each of its 14 decision items is still open or was settled without a record; the owner says which. One involves `packages/renderer`: item 5, "Broken-node placeholder (G0007)", whose anchor was NodeBoundary and which judged MissingType a VARIANT of it (its `verdicts.jsonl`, line 29, at 56c96fc). This run's group judge, with MissingType as anchor, disagrees: NodeBoundary is DIFFERENT (see "What the scope holds").

```
Component reinvention audit: packages/renderer  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/find-component-reinvention/packages/renderer/   Work folder: session scratchpad, outside the repo
Since last run: first run
Coverage: 1.0000 over 1 files (0 adjusted)   PASS   Cross-check: find-reinvention packages/renderer rows.jsonl, 6 component rows as old against 6 as new, 0 removed (6 changed: its hashes use another definition)
Rows: 6 (2 eligible; provider 3, alert 2, feature 1)   Excluded: 17 (no-markup 1, test 16)
Groups: 1 judged of 1; 0 classes split; residuals judged 0 of 0 (the one DIFFERENT member forms no group alone)
Visual proof: rendered   Locale en-US, zone America/New_York (effective), fonts fallback (no hosted fonts; every member uses the browser's default font)
Rendered: 2 of 6 cells (3 unreachable, 1 blocked: adapter_inexpressible 1, 0 cut)
Evidence: 0 CONFIRMED, 0 REFUTED, 2 BLOCKED
Spend: $16.75 ($4.75 estimated from tokens, $12.00 a pre-run guess for the coordinator); the owner set no per-run cap (R8's default would be 1.25 x the estimate, $20.94)
Canaries: 4 of 4 behaved as planted   PASS   (1 colour variant, a MissingType copy whose detail line is #0000c0 instead of the inherited text colour: grouped with MissingType, VARIANT, 2005 px noticeable in `with-detail` and 0 px in `default`, pass. 2 twin of MissingType with its adapter byte for byte: SAME, 0 px in both rendered states, pass. 3 name-blind rewrite of MissingType: grouped with it, VARIANT, 1191 px noticeable in `default`, pass. 4 initials box in the notices' look and vocabulary: classed avatar, in no group, pass. Canaries 1 to 3 sat in G0001 beside the real pair, so the group judge read five members, three of them copies of MissingType, where calibration pair K1 showed the two real notices alone.)
Families implemented 2+ times: 0 (last run: first run)
```

Approval: the owner's standing instruction in chat to keep running upkeep entries, with no spend limit and no per-run cap. Spend is $16.75: $4.75 estimated from subagent tokens at list prices (describe $0.40, judging and calibration $3.80, adapters $0.55), plus $12.00 for the coordinator, a pre-run guess copied from the R8 estimate and not measured; real spend is not visible to this run. The owner set no per-run cap; R8's default cap would have been 1.25 x the estimate. The same approval covered the step-1b build: the repo's toolchain ran on this machine from an exported copy, nothing was installed, and no screenshot left the machine.

**What the scope holds.** Six components, all in `src/index.tsx`: `FormRenderer` (feature: the rendered form, with its own "This form has no root component" notice inline), `RenderNode`, `RenderNodeBody` and `Row` (providers that resolve and scope nodes), and the two notices `MissingType` (index.tsx:270, drawn where no kit renders a node's type, FILL-RES-06) and `NodeBoundary` (index.tsx:367, the error boundary that replaces a node whose render threw, FILL-RES-02). `NodeLifecycle` returns its children and is the one no-markup exclusion. Both notices use the same inline box (`padding: 8`, `1px dashed currentColor`, `opacity: 0.7`, index.tsx:276 and :416) and `NOTICE_LANGUAGE`, with different fixed sentences; only MissingType draws the node's error as a detail line. The group judge, reading source with the frozen brief, judged NodeBoundary DIFFERENT from MissingType: it tells the user a node crashed, not that its type has no renderer. Both calibration judges of the final round judged the same pair VARIANT (calibration pair K1), and the scope-`.` run judged the pair VARIANT the other way round; the verdict that counts is the group judge's (proposal 3). A likely cause is this run's round-2 rewrite of the brief, which says components show the same thing only when what they tell the user is about the same subject; the group judge's note reads the two notices as two subjects. The group judge also read a larger group than the calibration pair.

**Why NodeBoundary cannot render.** Its notice appears only when `getDerivedStateFromError` sets `failed` (index.tsx:372-374, :400), which needs a child that throws. An adapter holds data and three markers only, so the cell is BLOCKED `adapter_inexpressible`; `with-detail` and `with-action` are unreachable for it by the judge's labels. MissingType rendered in `default` and `with-detail`; no member reaches `with-action` (neither notice has an action).

**Sheets** are local only: they stay in the work folder and are never committed or linked (#400).

## Decision list

None. No widget family in this scope has two members: the one group's only other member was judged DIFFERENT.

For the owner, carried from the last run rather than found here: item 5 of the scope-`.` run (the two notices' shared inline style) is still open. This run's verdict says the notices are two jobs, which supports keeping both components; a shared style constant in `index.tsx` would still remove the duplicated literals, if wanted.

Proposals for the owner (skill rules, not repo findings):
1. An error boundary's fallback needs a thrown child, which the adapter's closed marker list cannot express, so such a member is never measured. Add a marker for a child that throws on render, or let the harness mount a boundary around a throwing child, so a boundary's notice can be compared with its look-alikes.
2. The Check fails a scope when no real group has two members rendered `ok` in one state, even when the reason is proposal 1 and not the scope. A different outcome for that case would run against R9's "There is no skipped state", so this needs a rule change, not a reading: either keep the fail, or add a named outcome for a group the adapters cannot reach.
3. A calibration pair can be the same pair a group judge later judges, in a larger group, and the two can disagree with the brief unchanged (K1 VARIANT twice; G0001 DIFFERENT once). Judge a group twice, or hold the group judge to the calibrated answer for pairs in the calibration set.

## Top families

None.

## Families 11 to 30

None.

## Prevention drafts

None: no decision to settle. No import rule, guard rule or colour-literal rule is drafted, and no catalog line for CLAUDE.md. The package has no style linter, and its only literal styling is the notices' shared inline box.

## Departures

- **Reuse.** No catalog existed for this scope, so CATALOG.md "Re-running" did not apply. The bookkeeping tool was the kit-mui run's build, reused after it passed all 35 fixtures again; its inventory, harness, build, capture, diff and sheet scripts were adapted.
- **Class.** The describer classed both notices `alert`; the scope-`.` run classed them `error-state`. Both classes use the same STATES.md table (`default`, `with-detail`, `with-action`), frozen in `states.jsonl` with invented text.
- **Calibration.** The scope has one real pair, so the set took it (K1, MissingType with NodeBoundary) and two pairs that share the class but not the job, with kit-html's `AlertNode` from outside the scope (K2 with MissingType, K3 with NodeBoundary); its manifest row came from the kit-html run's catalog on the unmerged branch `origin/claude/upkeep-component-reinvention-kit-html` (12bdf96), not from the pinned commit, though its line range matches the source at 56c96fc. The key was written before any judge ran. Round 1: one judge gave the two notices one look in `default` although their fixed sentences differ; the brief was rewritten to say fixed text is drawn as written. Round 2: one judge called `AlertNode` a VARIANT of both notices; the brief was rewritten to say that sharing the class's form does not make two components show the same thing. Round 3: both fresh judges matched the key and each other, and the brief was frozen; the group judge's brief has the same text, byte for byte apart from its answers path and source folder. The work folder records two hashes: one of that shared instruction text, the same for the round-3 briefs and the group brief, and one of the script that generated them.
- **Anchor verdict line.** This run's brief added an instruction JUDGE.md does not have: give the anchor a SAME verdict on itself. JUDGE.md asks for a verdict for every other component. Because `tally` counts a group as reinvented when any verdict is SAME, the anchor's self-verdict was left out of the tally input. The added instruction comes from the brief this run reused; the only gap in the skill is that "one `verdict` line per member" can be read as including the anchor.
- **Reachability convention.** The brief states that a member's fixed sentence stands in for the payload's message, and that any prop, children included, counts when deciding whether a member reaches a state; whether that prop can be written as an adapter was decided after, at the adapter step.
- **Reference members.** None: the renderer has no design system (its only dependency is `@willowforms/core`, with React as a peer), so no component library exports an `alert` to add.
- **Build and frame.** Vite from the repo's installed packages under Node's permission model (no network, writes only to the work folder; addons and workers had to be allowed and are not covered by it), from an export of the commit, with `@willowforms/core` aliased to the export's copy. The renderer mounts no theme or provider, so each member mounts alone at the top left of a 640 x 400 frame with 16 px padding on white with the browser's default styles. The module list held no module from the live tree. Containment passed (fetch, socket and service worker all failed), calibration returned all 2400 pixels exactly, and the zone took effect. The after-step check found no new file in the live tree or the installed packages, and the checkout's status matched the one recorded at the start.
- **Roles.** Every step ran in a fresh subagent context: the describer on a cheaper model, the six calibration judges, the group judge and the adapter writer on the most capable one. Importer counts leave out test files.

## Appendix

In this folder: `components.jsonl` (6 rows with slots), `states.jsonl` (3 frozen `alert` states), `adapters.jsonl` (MissingType in `default` and `with-detail`; NodeBoundary's `default` was inexpressible), `verdicts.jsonl` (G0001: MissingType anchor and canonical, NodeBoundary DIFFERENT, both evidence BLOCKED) and `history.jsonl`. Removed since last run: none (first run at this scope). Cut: none. Classed `other`: none. Ineligible: FormRenderer (`feature`), RenderNode, RenderNodeBody and Row (`provider`).
