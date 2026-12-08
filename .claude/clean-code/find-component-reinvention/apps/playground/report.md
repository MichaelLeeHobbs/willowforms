# Component reinvention audit: apps/playground

**This run FAILED its own check, for two reasons.** First, no real group has two members rendered `ok` in one state: the playground has no group at all, because its two eligible components are each alone in their class (ExampleGallery is the only `modal`, ResetExample the only `confirm-dialog`). Second, canaries 1 and 3 did not behave as planted (Canaries line). Every other check passed: fixtures, coverage, the find-reinvention cross-check, row checks (with the `other` limit raised, Departures), calibration, the visual half's controls, `diff` with no problems, and the after-step check. Read the result as: nothing in this scope is implemented twice, and the method could not prove it by rendering (proposals 1 to 3).

**Decisions the last run left open (R12 check).** No catalog existed for this scope. The ledger at the pinned commit records a scope-`.` run at 8e92d4c, the last run whose scope covers the playground; it wrote no `settled.jsonl`, so each of its 14 decision items is still open or was settled without a record; the owner says which. None of the 14 involves `apps/playground`.

```
Component reinvention audit: apps/playground  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/find-component-reinvention/apps/playground/   Work folder: session scratchpad, outside the repo
Since last run: first run
Coverage: 1.0000 over 6 files (0 adjusted)   PASS   Cross-check: find-reinvention apps/playground rows.jsonl, 5 component rows as old against 5 as new, 0 removed (5 changed: its hashes use another definition)
Rows: 5 (2 eligible; page 2, confirm-dialog 1, modal 1, other 1)   Excluded: 1 (no-markup 1)
Groups: 0 judged of 0; 0 classes split; residuals judged 0 of 0
Visual proof: rendered (harness built and controls passed; the cut held no real cell)   Locale en-US, zone America/New_York (effective), fonts fallback (no hosted fonts; the playground's system font stack)
Rendered: 0 of 0 cells (0 unreachable, 0 blocked, 0 cut)
Evidence: 0 CONFIRMED, 0 REFUTED, 0 BLOCKED
Spend: $12.50, no per-run cap was set by the owner; R8's default would be 1.25 x the $16 estimate, $20 (estimated: subagent phases from tokens, coordinator a pre-run guess)
Canaries: 2 of 4 behaved as planted   FAIL   (With no group in the scope, the canaries copy ExamplePreview and ResetExample, the two hand-rolled members whose source could be copied natively. 1 colour variant, an ExamplePreview copy whose truncated title is #990000 instead of var(--pg-text): classed other like its source, so never grouped, fail. 2 twin of ResetExample with its adapter byte for byte: grouped with it, judged SAME, no pair rendered and so none with a differing pixel, pass on verdict only. 3 name-blind rewrite of ResetExample: grouped with it and judged VARIANT, but `default` is unreachable for both, so nothing was measured, fail; the unreachable dialog state (proposal 3) is the whole cause. 4 initials box in the preview's SVG vocabulary: classed avatar, in no group, pass. Canaries 2 and 3 with ResetExample formed the run's only group, judged and recorded for this check alone. The supplementary probe also mounted canaries 2 and 3 with only their callback prop: each showed one closed dialog and the text "Reset example".)
Families implemented 2+ times: 0 (last run: first run)
```

Approval: the owner's standing instruction in chat to keep running upkeep entries, with no spend limit and no per-run cap. Spend is estimated at $12.50 from subagent tokens at list prices plus an allowance for the coordinator (describe $0.60 and judging and calibration $1.90 from tokens; coordinator $10.00, a pre-run guess not derived from tokens; no adapter was written). The same approval covered the step-1b build: the repo's toolchain ran on this machine from an exported copy, nothing was installed, and no screenshot left the machine.

**What the scope holds.** Five components in six files: `App` (the page: toolbar above the Designer), `ThemedScreen` (html-theme.tsx:8, kit-html's `Screen` renderer with a colour-mode attribute added), `ExamplePreview` (an SVG thumbnail of a form, classed `other`), `ExampleGallery` (the example catalog in a native `<dialog>`) and `ResetExample` (the reset confirmation in a native `<dialog>`). `ThemeModeSync` (App.tsx:99) returns `null` and is the one no-markup exclusion. Only ExampleGallery and ResetExample are eligible, in different classes, so `group` made no group and nothing reached judging, the cut or the render. The scope-`.` run reached the same picture from the other side: it put ExampleGallery in a `modal` group with the designer's DocumentDialog and PreviewData and judged it DIFFERENT from both (its G0012 and G0012.r1).

**Why nothing in this scope can render a dialog state.** ResetExample's only prop is `onReset`; its dialog opens only from the trigger's click (`showModal`, ResetExample.tsx:14) and its title and body are fixed text (ResetExample.tsx:26-30). The `confirm-dialog` and `modal` state tables start from an open dialog with the payload's title and body, so no props reach any state, and both calibration judges and the group judge gave every dialog `-` in every state. A supplementary probe mounted ResetExample with only its callback prop: it showed one closed dialog and the text "Reset example". The probe is not a cell and is in no count.

**Sheets.** No sheet was built, because no cell was captured. Render sheets stay local-only in the work folder (#400); nothing here links to one.

## Decision list

None. No widget family in this scope has two members.

Proposals for the owner (skill rules, not repo findings):
1. A scope whose eligible rows are each alone in their class has nothing to compare, yet the Check fails it ("no real group has two members rendered `ok` in one state"). Record such a run as a pass with 0 families, or as not applicable, instead of a fail.
2. The canary fallback "copy from the two largest groups" has no answer when the scope has no group; name a rule for this case.
3. A native `<dialog>` that opens only on a click is unreachable in every `confirm-dialog` and `modal` state through a props-only adapter. Allow an adapter step that opens it through its own trigger, or add a `closed` state for the trigger, so a dialog's look can be measured.
4. One `other` row in a five-row scope is 20%, over the 10% limit. Scale the limit for small scopes, or add a class for static pictures (`image` or `thumbnail`), as the kit-mui and kit-html runs proposed for static content.
5. A package-scope run cannot see a copy in another package. The playground's two dialogs and the designer's DocumentDialog and PreviewData are all native `<dialog>` elements opened with `showModal`; only a scope-`.` run compares them, and it judged them DIFFERENT jobs.

## Top families

None.

## Families 11 to 30

None.

## Prevention drafts

None: no decision to settle. No import rule, guard rule or colour-literal rule is drafted, and no catalog line for CLAUDE.md.

## Departures

- **Reuse.** No catalog existed for this scope, so CATALOG.md "Re-running" did not apply. The bookkeeping tool was the kit-mui run's build, reused after it passed all 35 fixtures again; its inventory, harness, build and capture scripts were adapted.
- **Rows.** ThemedScreen was sent back once (`wraps_not_imported`: its row named `Screen`, a module constant, not an import) and passed on the retry with `wraps` htmlRendererKit; the retry also reclassed it from `layout` to `page`. Both classes are ineligible.
- **`other` limit.** 1 of 5 real rows is `other` (0.2000, over the 0.1000 default). The limit was raised to 2000 basis points because in a five-row scope any single `other` passes 10%, and ExamplePreview, a picture of a form, fits no class in the widget list (proposal 4).
- **Calibration.** The scope has no group, so the calibration set took three real dialog pairs, none doing the same job, two of them with a component outside this scope: ExampleGallery with the designer's PreviewData shares a widget class (`modal`); ResetExample (`confirm-dialog`) with ExampleGallery and with PreviewData crosses classes, judged against the `confirm-dialog` table. JUDGE.md step 1 asks for two pairs that share a class but not the job; only one does. The repo has no real SAME or VARIANT dialog pair to add. Both fresh judges matched the key written before they ran and agreed with each other in round 1, and the brief was frozen; the group judge's brief has the same shared text, byte for byte.
- **Reference members.** JUDGE.md adds a reference member to a group; with no group, none was added. The playground's own chrome uses no design-system component either: Material UI there only themes the kit.
- **Grouping.** A group that forms only because of canaries is judged and recorded for the canary check alone (Canaries line) and is left out of every count and the catalog.
- **Spend cap.** The owner set no per-run cap, which R8 asks for; R8's default would have been 1.25 x the $16 estimate, $20. Spend is estimated, and its coordinator share is a pre-run guess, not derived from tokens.
- **Payloads.** The default `confirm-dialog` and `modal` tables from STATES.md, with invented text (`states.jsonl`).
- **Build and frame.** Vite from the repo's installed packages under Node's permission model (no network, writes only to the work folder; addons and workers had to be allowed and are not covered by it), from an export of the commit, with Material UI and Emotion aliased to the playground's installed copies. Each member mounts alone at the top left of a 1280 x 800 frame with 16 px padding on white, inside `ThemeProvider` with `createTheme({ colorSchemes: { dark: true } })` and `CssBaseline`, as App.tsx mounts them, within `<div class="pg-app" data-pg-theme="light" data-pg-palette="willow">`, with the playground, designer and kit-html stylesheets. The module list held no module from the live tree. Containment passed (fetch, socket and service worker all failed), calibration returned all 2400 pixels exactly, and the zone took effect. The after-step check found no new file in the live tree and no status change.
- **Roles.** Every step ran in a fresh subagent context: the describer and its retry on a cheaper model, the calibration and group judges on the most capable one. Importer counts leave out test files.

## Appendix

In this folder: `components.jsonl` (5 rows with slots), `states.jsonl` (6 frozen states for confirm-dialog and modal), `history.jsonl`, and `adapters.jsonl` and `verdicts.jsonl`, both empty because no real group was judged or rendered. Removed since last run: none (first run at this scope). Cut: none. Classed `other` (1): ExamplePreview, an SVG thumbnail of a form's title and first fields, a candidate for an `image` or `thumbnail` class. Ineligible: App and ThemedScreen (`page`).
