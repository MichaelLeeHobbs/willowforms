# Theme parity: packages/kit-mui

**This run failed one check: Decided.** 0.2136 of the measured text in the kit's markup could not be decided, against a limit of 0.0500. Every other check passed. The causes are the ones the playground run found: Material UI's shrunk labels drawn at 75% scale (`transform`, 424 rows, 398 of them on the D&D character sheet), the kit's form behind an open modal dialog on six shell screens (`overlap`, 120 of the 122 overlap rows), and the event registration banner and one dark alert (`gradient`, 13 rows). The transform rows alone are above the limit, so no choice of screens would pass this check. The findings below come from decided text only.

**Earlier decisions.** This is the first theme-parity run on `packages/kit-mui`: there is no earlier report, decision list or `settled.jsonl` for this scope to check.

```
Theme parity: kit-mui  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08  instance http://127.0.0.1:5307
Catalog: .claude/clean-code/theme-parity/packages/kit-mui/   Work folder: session scratchpad, outside the repo
Browser: Chromium 159.0.8154.6 (headless)  viewport 1280 by 900  Windows 10   Rendered: yes
Threshold: WCAG 2.2 AA   Themes: dark, light
Coverage: 118 of 118 renders, 0 blocked, 0 skipped  1.0000  PASS
Switch: 0 screens did not switch   PASS
Nodes: 2056 pass, 1 fail, 559 undecided, 1614 skipped, 18 exempt
Decided: undecided 0.2136 (transform 424, overlap 122, gradient 13), unparsed colours 0.0000   FAIL
Clusters: 1; top 3 hold n/a of failing nodes (n/a under 30)
Fixed colours: 0 failing, 0 in all; unmatched keys 0
Fixes: 1 PROVEN, 0 PARTIAL, 0 REFUTED, 0 BLOCKED
Canaries: 13 of 13 behaved; proof canary PROVEN   PASS
Ground truth: 1 of 20 off by more than 2   PASS
Spend: about 10 min of machine time of no cap (no estimate shown, owner set no per-run cap); about $12 of model spend (estimated from tokens)
```

Approval: the owner's standing instruction in chat to keep running upkeep entries, with no spend limit and no per-run cap. No cost estimate was shown before rendering, so R8's default cap, 1.25 times the estimate, was never set; the owner set no per-run cap, and none was enforced. Model spend is an estimate of about 5 million input tokens, mostly cache reads, and 60 thousand output tokens at list price; the run could not read its real spend.

The tool was built from the skill's algorithm and passed all 51 fixtures. Rendering, attribution, proof and the report ran in one context, so the steps were not independent. The playground was built and served from an export of 56c96fc outside the checkout, resolving packages from the checkout's installed `node_modules` read-only.

## How the run was scoped

`@willowforms/kit-mui` is a library: it has no colour tokens of its own, by design (`docs/spec/11-theming.md`, "The two systems": Material UI's `ThemeProvider` owns them), and it renders only inside the playground. Its two themes therefore come from the host: the playground's `createTheme({ colorSchemes: { dark: true } })` in `apps/playground/src/App.tsx:97` for ten documents, and `characterTheme` in `apps/playground/src/character-theme.ts` for the D&D character sheet. The toolbar's Designer theme select drives Material UI's `setMode`, so the themes are `light` and `dark`; the playground palette (Willow or Desert Willow) does not reach the kit (`11-theming.md`, "Designer tokens") and was held at Willow.

- **Screens.** Every screen of the playground catalog's `screens.jsonl` at 56c96fc whose kit is Material UI: 59 screens, the 11 documents in editing, preview with each step and validated preview, plus 17 shell states whose canvas still holds the kit's form (dialogs, gallery, inspector tabs, settings, a fixed viewport, an unreadable draft). Screens whose kit is HTML hold no Material UI markup and were not rendered.
- **Nodes.** Only text inside the kit's root, the element with `data-fs-type="Screen"` inside the designer's canvas frame, was collected. Designer and playground chrome around it is out of scope; its backgrounds still enter each row's layer walk as COLLECT.md says.
- **Switch check.** The sentinel hashes the custom properties on the root element, `.pg-app`, `.fs-shell` and `.fsh-screen`, plus the kit root's computed background and text colour, because Material UI sets its colours in generated class rules rather than in custom properties.
- **Viewport, a departure.** COLLECT.md asks for the document's full height; the run used 1280 by 900, as the playground run did, because the app fills the viewport and scrolls inside its panels. Text outside the viewport or a scrolling panel was scrolled into view and judged there.
- **Ground truth.** The one sample off by more than 2, `edit/dnd-character-sheet/mui|dark|416` (delta 11), read `rgb(32, 46, 39)`, which is the playground's dark `--pg-surface` (`#202e27`), not the row's computed `#242321`. The screenshot most likely caught the playground surface after scrolling the heading into view at the 900px viewport, the departure above, rather than a collector error.

## Result

One row fails: Material UI's default dark error red `#f44336` on the character sheet's dark paper `#242321`, at 4.26 against 4.5, the helper text of one field on `validated/dnd-character-sheet/mui`. The field's label has the same colour but is a shrunk label, so it is undecided (`transform`). The same red passes on the default dark theme's `#121212` at 5.08, and the light theme's `#d32f2f` passes at 4.97. `characterTheme` sets `primary`, `background` and `text` for dark but not `error`. This is the same finding as the playground run's F1; the kit renders it correctly from the theme it is given, so the fix belongs to the host theme, not this package.

No colour is fixed across themes. The lowest passing light pair is Material UI's default primary `#1976d2` with white, at 4.60 (buttons on several screens).

## Fix lines

```
F1 character-theme.ts dark palette error.main #f44336 -> #ef5350 (red[400]) fixes 1 pair on 1 screen, worst 4.26 -> 4.50, regressed 0, checked 8 of 8 screens  PROVEN
   no PROVE.md label fits: the row's source is a rule Material UI generates from `palette.error.main`, a theme-object default the character theme leaves unset, so it is no custom property (`declared`), the source is not empty (`value`), no file and line hold the colour and no existing token can replace it (`literal`), and the attribution is certain (`unattributed`); cluster C0001; add `error: { main: '#ef5350' }` to colorSchemes.dark.palette at apps/playground/src/character-theme.ts:13
```

The theme is a script object, so no stylesheet could be injected. The proof served `character-theme.ts` with the edit applied (a browser-side route on the dev server's response; neither the checkout nor the export was changed) and rendered every Material UI screen of the D&D sheet, the 8 screens where the character theme drives the kit, in dark before and after: 1 of 1 cluster row PASS after, 0 regressions, 0 unmatched rows. `#ef5350` is the first candidate with 0 still failing and 0 regressed; `#e57373` (red[300], Material UI's `error.light`) was proven the same way, PASS at 5.25 with 0 regressions.

## Decision list

1. F1's value, and where it is tracked. Issue #353 is open and covers the same D&D dark error red at 4.26 and proposes `#e57373`. `#ef5350` is PROVE.md §2's pick (the first candidate with 0 still failing and 0 regressed) and is what `clusters.jsonl` records; it passes at exactly 4.50. `#e57373` passes at 5.25 and was also proven with 0 regressions; see #353 for it. The edit is in `apps/playground`, outside this scope. Default: `#ef5350` per the rule, with a comment on #353 giving both proofs rather than a new card.
2. The Decided check. COLLECT.md flags a uniform 75% scale as `transform` and asks for `overlap` on text behind an open modal dialog, so a Material UI form with filled or compact labels always fails this check (the D&D sheet's compact labels are shrunk even when empty, `11-theming.md` "Form density"). Two departures were already reported to the tool's maintainers: measure a uniform scale at its rendered size, and skip text made inert by a modal. Default: adopt both if they are accepted and record the choice in `settled.jsonl`; until then this entry fails on every Material UI scope.
3. Check the event registration banner by eye in each theme: white text over an image with a gradient overlay (2 rows on each of 3 screens per theme), and one Material UI alert in dark, whose paper carries an elevation gradient (`edit/equipment-inspection/mui`). Default: look once per theme.
4. Whether `packages/kit-mui` stays a unit for this entry. Every colour it renders comes from a host theme, so this run measures the playground's themes again through a narrower window and repeats the playground run's findings. The survey table gates theme-parity on "a web app with more than one theme", which this package is not. Default: the Survey marks `packages/kit-mui` not applicable for theme-parity, once the owner confirms it in chat, and the kit is covered by the `apps/playground` run. Until then this `fail` keeps the unit due, at rank tier 2.

## Undecided

The first 10 groups in the tool's order (all 13 are in appendix.md):

```
167 pairs on 11 screens  dark   transform  literal:emotion:.emotion
167 pairs on 11 screens  light  transform  literal:emotion:.emotion
55 pairs on 7 screens    dark   overlap    literal:emotion:.emotion
55 pairs on 7 screens    light  overlap    literal:emotion:.emotion
36 pairs on 3 screens    dark   transform  --sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"]
36 pairs on 3 screens    light  transform  --sheet-panel@[data-fs-scope="_r_6_"][data-fs-key="root"]
9 pairs on 8 screens     dark   transform  literal:emotion:.MuiPaper-root-MuiCard-root
9 pairs on 8 screens     light  transform  literal:emotion:.MuiPaper-root-MuiCard-root
6 pairs on 3 screens     dark   gradient   literal:emotion:.emotion
6 pairs on 6 screens     dark   overlap    --variant-containedBg@.MuiButtonBase-root-MuiButton-root
```

What would decide them: the `transform` rows are Material UI's shrunk labels (420 rows from `MuiInputLabel`, 4 of them error labels), 398 of them on the D&D sheet; they need decision 2. The `overlap` rows are the kit's form behind the gallery (two screens), the reset dialog, the JSON dialog (two screens) and the form data dialog, 10 rows on each screen per theme; the same text is measured on `edit/contact-request/mui`. The other 2 overlap rows are one canvas label under the inspector panel on `edit/dnd-character-sheet/mui`, in each theme. The `gradient` rows need decision 3.

## Prevention drafts

- **Lint.** The repo lints TypeScript only and has no stylesheet linter; the failing value is a Material UI default that a theme object leaves unset, which no colour-literal rule can see. No lint rule is drafted, which is the reason to record for decision 1.
- **Test**, for `test/contrast.test.ts`, which already measures token pairs: assert that each theme object the playground ships sets a dark `error.main` that passes AA on its own dark paper.

```ts
import { characterTheme } from '../apps/playground/src/character-theme.js'

it('the character theme sets a dark error colour that passes on its paper', () => {
  const dark = characterTheme.colorSchemes.dark!.palette
  expect(contrast(dark.error.main, dark.background.paper)).toBeGreaterThanOrEqual(AA_TEXT)
})
```

- **Agent context line**, for `CLAUDE.md`: "A Material UI theme object that sets a dark palette sets every colour its form uses, `error` included: `@willowforms/kit-mui` has no colours of its own and renders whatever the host theme leaves at Material UI's defaults."

Every cluster, candidate table, proof table, undecided group and ground-truth sample is in [appendix.md](appendix.md).
