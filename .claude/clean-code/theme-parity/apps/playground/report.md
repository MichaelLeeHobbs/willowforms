# Theme parity: apps/playground

**This run failed one check: Decided.** 0.0987 of the measured text could not be decided, against a limit of 0.0500. Every other check passed. Two causes hold nearly all of it, as on 2026-11-25: the page behind an open modal dialog on six screens (`overlap`, 1360 of the 1372 overlap rows), and Material UI's shrunk labels drawn at 75% scale (`transform`, 848 rows). If the owner adopts the departures from COLLECT.md in decision 2, the same screens collected with them give 0.0028 undecided (gradient 50, overlap 12), which would pass; that figure is not this run's result. The findings below come from decided text only.

**Last run's decisions with no `settled.jsonl` line.** The catalog holds no `settled.jsonl`, so all six items of the 2026-11-25 decision list are still open or settled without a record; the owner says which. Items 1 and 2 (the designer and gallery placeholder rules) were applied in c831447 (#235) with a test, so they look settled without a record. Item 3 (the D&D sheet's dark error colour) is still open and is this run's F1. Item 4 (whether text behind a dialog counts) is still open and is now decision 2. Item 5 (the event registration banner) is still open: decision 3. Item 6 (a `.fsh-input::placeholder` rule) is still open: `packages/kit-html/src/kit-html.css` has no placeholder rule; decision 4.

```
Theme parity: playground  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08  instance http://127.0.0.1:5180
Catalog: .claude/clean-code/theme-parity/apps/playground/   Work folder: session scratchpad, outside the repo
Browser: Chromium 159.0.8154.6 (headless)  viewport 1280 by 900  Windows 10   Rendered: yes
Threshold: WCAG 2.2 AA   Themes: desert-dark, desert-light, willow-dark, willow-light
Coverage: 416 of 416 renders, 0 blocked, 0 skipped  1.0000  PASS
Switch: 0 screens did not switch   PASS
Nodes: 20704 pass, 2 fail, 2270 undecided, 81004 skipped, 936 exempt
Decided: undecided 0.0987 (overlap 1372, transform 848, gradient 50), unparsed colours 0.0000   FAIL
Clusters: 2; top 3 hold n/a of failing nodes (n/a under 30)
Fixed colours: 0 failing, 0 in all; unmatched keys 0
Fixes: 1 PROVEN, 0 PARTIAL, 0 REFUTED, 0 BLOCKED
Canaries: 25 of 25 behaved; proof canary PROVEN   PASS
Ground truth: 0 of 40 off by more than 2   PASS
Spend: about 55 min of machine time, no cap set (R8 asks for one); about $25 of model spend (estimated from tokens)
```

The tool was built from the skill's algorithm and passed all 51 fixtures. Rendering, attribution, proof and the report ran in one context, so the steps were not independent. Every source file was identical to 56c96fc at the time of the run (the checkout's later commits touch only `.claude/clean-code/`). Model spend is my own estimate of about 12 million input tokens, mostly cache reads, and 100 thousand output tokens at list price; the run could not read its real spend.

## Result

The placeholder failures that held 132 of the last run's 134 failing nodes are gone: c831447 (#235) gave the designer's panel fields and the gallery search a token, and last run's clusters C0001 to C0004, C0006, C0007, C0009 and C0010 have no failing rows now. No `fixed` colour remains: every text pair changes with the theme.

What still fails is Material UI's default dark error red, `#f44336`, on the D&D character sheet's own dark paper `#242321`, at 4.26 against 4.5: the helper text of one field on `validated/dnd-character-sheet/mui`, in each dark theme. The field's label has the same colour but is a shrunk label, so it is undecided (`transform`); measured at its rendered 12px it fails at 4.26 too. The character theme (`apps/playground/src/character-theme.ts`) sets `primary`, `background` and `text` for dark but not `error`.

## Fix lines

```
F1 character-theme.ts dark palette error.main #f44336 -> #ef5350 (red[400]) fixes 2 pairs on 1 screen, worst 4.26 -> 4.50, regressed 0, checked 8 of 8 screens  PROVEN
   literal; Material UI's default dark error, which the character theme does not set; clusters C0001 C0002; add `error: { main: '#ef5350' }` to colorSchemes.dark.palette at apps/playground/src/character-theme.ts:13
```

The theme is a script object, so no stylesheet could be injected; instead the proof served `character-theme.ts` with the edit applied (a browser-side route on the dev server's response; the repo was not touched) and rendered every Material UI screen of the D&D sheet in both dark themes, before and after: 8 screens times 2 themes, 2 of 2 cluster rows PASS after, 0 regressions, 0 unmatched rows. The 8 are every screen where the character theme drives Material UI; the theme applies to no other document, and its light palette is unchanged. The `candidates` table chose `#ef5350` as the first passing step nearest the current value. `#e57373` (red[300], Material UI's `error.light`) was proven the same way: 2 of 2 PASS at 5.25, 0 regressions (decision 1). With the departures of decision 2, an earlier collection also measured the two labels: 4 of 4 rows PASS after, for both values.

## Decision list

1. F1's value. `#ef5350` is the rule's pick and passes at exactly 4.50, so any darker paper breaks it; `#e57373` passes at 5.25 and was also proven with 0 regressions. Default: `#e57373`, as last run suggested.
2. Adopt two departures from COLLECT.md, proposed upstream as software-factory #65. (a) While a modal `<dialog>` is open, the browser makes everything outside it inert and draws a backdrop over it; COLLECT.md allows only `hidden` and `offscreen` as skip reasons and asks for `overlap`, so these rows are undecided (1360 of the 1372 overlap rows sit on the 6 dialog screens; the same text is measured on the screen behind each dialog). The departure would skip them as `inert`. (b) COLLECT.md flags `transform` for a scale that changes the rendered size; Material UI's 75% labels are a uniform scale, and the departure would measure them at the rendered size (font size times scale) and flag only a rotation, skew or uneven scale. Collected with both departures, the run gives 0.0028 undecided and 4 failing rows (the 2 labels join). Default: adopt both if #65 is accepted, and record the choice in `settled.jsonl`; until then this entry fails here on every run.
3. Check the event registration banner by eye in each theme: white text over an image with a gradient overlay (2 rows on each of 6 screens per theme), and one Material UI alert in dark, whose paper carries Material UI's elevation gradient. Default: look once per theme.
4. The HTML kit's `.fsh-input` still has no placeholder rule and no example sets a placeholder, so it is not measured. Default: add `.fsh-input::placeholder { color: var(--fsh-muted); opacity: 1 }` with an example that uses it, as last run proposed.

## Undecided

The first 10 groups in the tool's order (all 54 are in appendix.md):

```
223 pairs on 7 screens   desert-dark   overlap    --fs-bg-panel@.fs-shell:where([data-fs-theme='dark'])
223 pairs on 7 screens   desert-light  overlap    --fs-bg-panel@.fs-shell
223 pairs on 7 screens   willow-dark   overlap    --fs-bg-panel@.fs-shell:where([data-fs-theme='dark'])
223 pairs on 7 screens   willow-light  overlap    --fs-bg-panel@.fs-shell
167 pairs on 11 screens  desert-dark   transform  literal:emotion:.emotion
167 pairs on 11 screens  desert-light  transform  literal:emotion:.emotion
167 pairs on 11 screens  willow-dark   transform  literal:emotion:.emotion
167 pairs on 11 screens  willow-light  transform  literal:emotion:.emotion
55 pairs on 7 screens    desert-dark   overlap    literal:emotion:.emotion
55 pairs on 7 screens    desert-light  overlap    literal:emotion:.emotion
```

What would decide them: the `overlap` rows are the page behind the gallery (two screens), the reset dialog, the JSON dialog (two screens) and the form data dialog, plus three single texts in all four themes: a canvas label under the inspector panel on `edit/dnd-character-sheet/mui`, a preset button label under the components panel on `shell/presets`, and a heading on `validated/dnd-character-sheet/html` whose centre sits on the viewport's last pixel row. The `transform` rows are Material UI's shrunk labels, mostly on the compact D&D sheet (199 of 212 per theme). Both need decision 2. The `gradient` rows need decision 3.

## How this run differs from the skill's letter

- **Screens.** No list was given and the app has no router, so the 104 screens of `screens.jsonl` were reused unchanged: 11 documents, 2 kits, editing, preview with each step, validated preview, and 20 shell states. The registries have gained no example since.
- **Theme recipe.** As last run: the palette is the `willowforms.playground.palette` local storage key; light or dark is the toolbar's Designer theme select, with the emulated system scheme set to the opposite so that only the choice decides. A fresh browser context per render.
- **Viewport.** 1280 by 900. The app fills the viewport and scrolls inside its panels, so the document has no taller height; a row clipped by a scrolling panel or the window, or whose centre fell outside the viewport, was scrolled into view and judged there.
- **Sentinel.** The switch check hashes custom properties on `.pg-app`, `.fs-shell` and `.fsh-screen` as well as the root element, because this app sets none on the root.
- **Hit test.** The text's own element is made hittable for its own query (Material UI labels have `pointer-events: none`). Text whose colour is fully transparent, and text under an ancestor with opacity 0 (Material UI's outline spacer), is skipped as `hidden`.
- **Colour syntax.** The D&D sheet's panels use `color(srgb ... / 0.03)`, normalised through a 1 by 1 canvas as COLLECT.md says.
- **Placeholders.** The `::placeholder` source is read from the input's user-agent placeholder element, where the browser reports `::placeholder` rules.
- **Proof.** F1 sits in a script object, so the proof edited the served module in the browser rather than injecting a style (see Fix lines).
- **Canary.** The proof canary's override needs `!important`, because the canary sets its token in a style attribute.
- **Collection history.** A first sweep used the two departures of decision 2 and two collector bugs since fixed (unnormalised `color()` strings, and a text centre outside the viewport scored as `overlap`). This report's numbers come from a full second sweep that follows COLLECT.md; the departures' summary in the appendix comes from the first sweep with both bugs fixed.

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
