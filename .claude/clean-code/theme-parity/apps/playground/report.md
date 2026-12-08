# Theme parity: apps/playground

**This run did not fail, but its Decided check is UNCONFIRMED, so the run records `partial`.** It passes at 0.0028 undecided only because of two readings this run made that the owner has not yet settled (decision 2): text behind an open modal dialog is skipped as `inert`, and a uniform scale transform is folded into the measured text size instead of flagging the row. Read by the letter of the skill, the same rows give 0.1006 undecided (overlap 1420, transform 848) and the check fails exactly as on 2026-11-25. Every other check passed.

**Last run's decisions with no `settled.jsonl` line.** The catalog holds no `settled.jsonl`, so all six items of the 2026-11-25 decision list are still open or settled without a record; the owner says which. Items 1 and 2 (the designer and gallery placeholder rules) were applied in c831447 (#235) with a test, so they look settled without a record. Item 3 (the D&D sheet's dark error colour) is still open and is this run's F1. Item 4 (whether text behind a dialog counts) is still open and is now decision 2. Item 5 (the event registration banner) is still open: decision 3. Item 6 (a `.fsh-input::placeholder` rule) is still open: `packages/kit-html/src/kit-html.css` has no placeholder rule; decision 4.

```
Theme parity: playground  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08  instance http://127.0.0.1:5180
Catalog: .claude/clean-code/theme-parity/apps/playground/   Work folder: session scratchpad, outside the repo
Browser: Chromium 159.0.8154.6 (headless)  viewport 1280 by 900  Windows 10   Rendered: yes
Threshold: WCAG 2.2 AA   Themes: desert-dark, desert-light, willow-dark, willow-light
Coverage: 416 of 416 renders, 0 blocked, 0 skipped  1.0000  PASS
Switch: 0 screens did not switch   PASS
Nodes: 21550 pass, 4 fail, 62 undecided, 82412 skipped, 888 exempt
Decided: undecided 0.0028 (gradient 50, overlap 12), unparsed colours 0.0000   UNCONFIRMED (letter reading 0.1006 FAIL)
Clusters: 4; top 3 hold n/a of failing nodes (n/a under 30)
Fixed colours: 0 failing, 0 in all; unmatched keys 0
Fixes: 1 PROVEN, 0 PARTIAL, 0 REFUTED, 0 BLOCKED
Canaries: 25 of 25 behaved; proof canary PROVEN   PASS
Ground truth: 0 of 40 off by more than 2   PASS
Spend: about 30 min of machine time against the coordinator's approval (no set cap); model spend not measured
```

The tool was built from the skill's algorithm and passed all 51 fixtures. Rendering, attribution, proof and the report ran in one context, so the steps were not independent. Every source file was identical to 56c96fc at the time of the run (the checkout's only later commit touches `.claude/clean-code/vocabulary-drift/` and one ledger file).

## Result

The placeholder failures that held 132 of the last run's 134 failing nodes are gone: c831447 (#235) gave the designer's panel fields and the gallery search a token, and last run's clusters C0001 to C0004, C0006, C0007, C0009 and C0010 have no failing rows now. No `fixed` colour remains: every text pair changes with the theme.

What still fails is Material UI's default dark error red, `#f44336`, on the D&D character sheet's own dark paper `#242321`, at 4.26 against 4.5. It is one label and one helper text on `validated/dnd-character-sheet/mui`, in each dark theme. The character theme (`apps/playground/src/character-theme.ts`) sets `primary`, `background` and `text` for dark but not `error`. Last run counted only the helper text; the label, a shrunk Material UI label, was undecided then and is measured now at its rendered 12px.

## Fix lines

```
F1 character-theme.ts dark palette error.main #f44336 -> #ef5350 (red[400]) fixes 4 pairs on 1 screen, worst 4.26 -> 4.50, regressed 0, checked 8 of 8 screens  PROVEN
   literal; Material UI's default dark error, which the character theme does not set; clusters C0001 C0002 C0003 C0004; add `error: { main: '#ef5350' }` to colorSchemes.dark.palette at apps/playground/src/character-theme.ts:13
```

The theme is a script object, so no stylesheet could be injected; instead the proof served `character-theme.ts` with the edit applied (a browser-side route on the dev server's response; the repo was not touched) and rendered every Material UI screen of the D&D sheet in both dark themes, before and after: 8 screens times 2 themes, 4 of 4 cluster rows PASS after, 0 regressions, 0 unmatched rows. The 8 are every screen where the character theme drives Material UI; the theme applies to no other document, and its light palette is unchanged. The `candidates` table chose `#ef5350` as the first passing step nearest the current value. `#e57373` (red[300], Material UI's `error.light`) was proven the same way: 4 of 4 PASS at 5.25, 0 regressions (decision 1).

## Decision list

1. F1's value. `#ef5350` is the rule's pick and passes at exactly 4.50, so any darker paper breaks it; `#e57373` passes at 5.25 and was also proven with 0 regressions. Default: `#e57373`, as last run suggested.
2. Settle the two readings this run's pass rests on. (a) While a modal `<dialog>` is open, the browser makes everything outside it inert and draws a backdrop over it; this run skipped those rows as `inert` (1408 rows on the 6 dialog screens) instead of leaving them undecided as `overlap`. The same text is measured on the screen behind each dialog. (b) A uniform scale transform (Material UI's 75% shrunk labels) changes only the text's size, so this run recorded the rendered size (font size times scale) instead of flagging `transform` (852 rows); a rotation, skew or uneven scale is still flagged. Default: accept both, record them in `settled.jsonl` with the reason that the skill has no rule for either, and propose both to the upkeep skill (another repository: ask before filing there).
3. Check the event registration banner by eye in each theme: white text over an image with a gradient overlay (2 rows on each of 6 screens per theme), and one Material UI alert in dark, whose paper carries Material UI's elevation gradient. Default: look once per theme.
4. The HTML kit's `.fsh-input` still has no placeholder rule and no example sets a placeholder, so it is not measured. Default: add `.fsh-input::placeholder { color: var(--fsh-muted); opacity: 1 }` with an example that uses it, as last run proposed.

## Undecided

The first 10 groups in the tool's order (all 22 are in appendix.md):

```
6 pairs on 3 screens  desert-dark   gradient  --fsh-surface@.fsh-screen:where([data-fsh-theme='dark'])
6 pairs on 3 screens  desert-dark   gradient  literal:emotion:.emotion
6 pairs on 3 screens  desert-light  gradient  --fsh-surface@.fsh-screen
6 pairs on 3 screens  desert-light  gradient  literal:emotion:.emotion
6 pairs on 3 screens  willow-dark   gradient  --fsh-surface@.fsh-screen:where([data-fsh-theme='dark'])
6 pairs on 3 screens  willow-dark   gradient  literal:emotion:.emotion
6 pairs on 3 screens  willow-light  gradient  --fsh-surface@.fsh-screen
6 pairs on 3 screens  willow-light  gradient  literal:emotion:.emotion
1 pairs on 1 screens  desert-dark   gradient  literal:emotion:.MuiPaper-root-MuiAlert-root
1 pairs on 1 screens  desert-dark   overlap   --fs-bg-panel@.fs-shell:where([data-fs-theme='dark'])
```

What would decide them: the `gradient` rows are the event registration banner in both kits (decision 3) and one dark Material UI alert. The 12 `overlap` rows are three texts, each in all four themes: a canvas label under the inspector panel on `edit/dnd-character-sheet/mui`, a preset button label under the components panel on `shell/presets`, and a heading on `validated/dnd-character-sheet/html` whose centre sits on the viewport's last pixel row. They are a few rows; looking at each once would decide them.

## How this run differs from the skill's letter

- **Screens.** No list was given and the app has no router, so the 104 screens of `screens.jsonl` were reused unchanged: 11 documents, 2 kits, editing, preview with each step, validated preview, and 20 shell states. The registries have gained no example since.
- **Theme recipe.** As last run: the palette is the `willowforms.playground.palette` local storage key; light or dark is the toolbar's Designer theme select, with the emulated system scheme set to the opposite so that only the choice decides. A fresh browser context per render.
- **Viewport.** 1280 by 900. The app fills the viewport and scrolls inside its panels, so the document has no taller height; a row clipped by a scrolling panel or the window was scrolled into view and judged there.
- **Sentinel.** The switch check hashes custom properties on `.pg-app`, `.fs-shell` and `.fsh-screen` as well as the root element, because this app sets none on the root.
- **Hit test.** The text's own element is made hittable for its own query (Material UI labels have `pointer-events: none`). Text whose colour is fully transparent, and text under an ancestor with opacity 0 (Material UI's outline spacer), is skipped as `hidden`.
- **Inert and scale.** Decision 2. The letter reading, from the same rows: `{"nodes":104916,"PASS":20704,"FAIL":2,"UNDECIDED":2318,"SKIPPED":81004,"EXEMPT":888,"undecided_by_reason":{"gradient":50,"overlap":1420,"transform":848},"undecided_share":"0.1006","result":"FAIL"}`.
- **Colour syntax.** The D&D sheet's panels use `color(srgb ... / 0.03)`; these were normalised through a 1 by 1 canvas as the collector rules say. A first pass that missed this left 856 rows unparsed; the 24 renders of those six screens were collected again. A second fix re-collected 60 renders whose text centre sat outside the viewport (a hit test there returns nothing, which is not an overlap). Both changes only touch those rows; every number above comes from the final rows.
- **Placeholders.** The `::placeholder` source is read from the input's user-agent placeholder element, where the browser reports `::placeholder` rules.
- **Proof.** F1 sits in a script object, so the proof edited the served module in the browser rather than injecting a style (see Fix lines).
- **Canary.** The proof canary's override needs `!important`, because the canary sets its token in a style attribute.

## Prevention drafts

- **Lint.** The repo lints TypeScript only and has no stylesheet linter; the failing value is a Material UI default that a theme object leaves unset, which no colour-literal rule can see. No lint rule is drafted.
- **Test**, for `test/contrast.test.ts`, which already measures token pairs: assert that each theme object the playground ships sets a dark `error.main` that passes AA on its own dark paper.

```ts
import { characterTheme } from '../apps/playground/src/character-theme.js'

it('the character theme sets a dark error colour that passes on its paper', () => {
  const dark = characterTheme.colorSchemes.dark!.palette
  expect(contrast(dark.error.main, dark.background.paper)).toBeGreaterThanOrEqual(AA_TEXT)
})
```

- **Agent context line**, for `CLAUDE.md`, unchanged from last run and not yet added: "Colour tokens live in `designer.css` (`--fs-`), `kit-html.css` (`--fsh-`), `playground.css` and `palettes.css` (`--pg-`). Never set a colour token in one theme scope without the others, and give a browser-coloured part such as `::placeholder` a token. A Material UI theme object that sets a dark palette sets every colour its form uses, `error` included."

Every cluster, candidate table, proof table, undecided group and ground-truth sample is in [appendix.md](appendix.md).
