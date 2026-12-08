# Theme parity: packages/designer

**This run failed one check: Decided.** 0.1010 of the measured designer text could not be decided, against a limit of 0.0500. Every other check passed. All 466 undecided rows are `overlap`, and all but one per theme are the designer's own text behind a modal dialog: its Form JSON and Form data dialogs, and the playground's example gallery and reset dialog. No decided designer text fails AA; the findings below come from decided text only.

**Decisions the last run settled.** This is the entry's first run on `packages/designer`: there is no earlier report, decision list or `settled.jsonl` for this scope, so nothing is open from a previous run.

```
Theme parity: designer (packages/designer)  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08  instance http://127.0.0.1:5301
Catalog: .claude/clean-code/theme-parity/packages/designer/   Work folder: session scratchpad, outside the repo
Browser: Chromium 159.0.8154.6 (headless)  viewport 1280 by 900  Windows 10   Rendered: yes
Threshold: WCAG 2.2 AA   Themes: dark, light
Coverage: 208 of 208 renders, 0 blocked, 0 skipped  1.0000  PASS
Switch: 0 screens did not switch   PASS
Nodes: 4146 pass, 0 fail, 466 undecided, 9872 skipped, 432 exempt
Decided: undecided 0.1010 (overlap 466), unparsed colours 0.0000   FAIL
Clusters: 0; top 3 hold n/a of failing nodes (n/a under 30)
Fixed colours: 0 failing, 0 in all; unmatched keys 0
Fixes: 0 PROVEN, 0 PARTIAL, 0 REFUTED, 0 BLOCKED
Canaries: 13 of 13 behaved; proof canary PROVEN   PASS
Ground truth: 0 of 20 off by more than 2   PASS
Spend: about 13 min of machine time, no per-run cap (the owner set none); about $5 of model spend (estimated from tokens)
```

Approval: the owner's standing instruction in chat to keep running upkeep entries, with no spend limit and no per-run cap. The owner set no per-run cap, so none was enforced. Model spend is my own estimate from tokens at list price (about 3 million input tokens, mostly cache reads, and 60 thousand output tokens); the run could not read its real spend.

The tool was reused from the playground run's work folder and passed all 51 fixtures again before use. Rendering, measurement and the report ran in one context, so the steps were not independent. The instance was served from an export of 56c96fc, not from the checkout.

## Result

No decided designer text fails AA in either theme. Every measured text and background in the designer's chrome comes from a `--fs-` token set on `.fs-shell` or its chosen dark block, and each of the 2073 keys joined across the two themes changes both its text and its background colour: there is no fixed colour. The lowest measured pair in light is `--fs-text-muted` on `--fs-bg-hover` at 4.72 (a preset button on `shell/presets`), and in dark the same pair at 6.08; both clear 4.5.

The run fails on Decided because six of the 104 screens hold an open modal, and COLLECT.md gives the designer text behind it no skip reason: the hit test finds the dialog's backdrop on top, so the text is `overlap`. The same text is measured, and passes, on the screens without a dialog.

## Fix lines

None: no cluster and no failing fixed colour.

## Decision list

1. Text behind an open modal dialog. While a modal `<dialog>` is open (the designer's Form JSON and Form data dialogs, and the playground's example gallery and reset dialog), the browser makes the rest of the page inert and draws a backdrop over it. COLLECT.md allows only `hidden` and `offscreen` as skip reasons, so this text is `overlap` and undecided, and it alone takes Decided past its limit. This is the same gap as the playground run's decision 2, already reported to the tool's maintainers as a proposal to skip such rows as `inert`. Default: adopt it if the maintainers accept it, and record the choice in `settled.jsonl`; until then this entry fails here on every run of this scope.
2. One label on `shell/presets` in each theme is undecided: its centre point hits the left pane itself, not the label. Default: look once by eye; its neighbours on the same surface pass at 4.72 and above.

## Undecided

All six groups in the tool's order:

```
223 pairs on 7 screens  dark   overlap  --fs-bg-panel@.fs-shell:where([data-fs-theme='dark'])
223 pairs on 7 screens  light  overlap  --fs-bg-panel@.fs-shell
5 pairs on 5 screens    dark   overlap  --fs-bg-field@.fs-shell:where([data-fs-theme='dark'])
5 pairs on 5 screens    dark   overlap  --fs-primary@.fs-shell:where([data-fs-theme='dark'])
5 pairs on 5 screens    light  overlap  --fs-bg-field@.fs-shell
5 pairs on 5 screens    light  overlap  --fs-primary@.fs-shell
```

What would decide them: all but the `shell/presets` label sit behind an open modal on `shell/json-dialog`, `shell/json-dialog-errors`, `shell/form-data-dialog`, `shell/gallery`, `shell/gallery-empty` and `shell/reset-dialog`. Decision 1 would skip them; decision 2 covers the label.

## Prevention drafts

- **Lint.** No colour literal reaches designer text or its background, and `test/contrast.test.ts` already refuses colour literals in `designer.css`. No lint rule is drafted.
- **Test**, for `test/contrast.test.ts`. The active inspector and left-pane tab draws its label in `--fs-primary` (`packages/designer/src/designer.css:599`), on `--fs-bg-panel` and, under the pointer, `--fs-bg-hover`: 70 rows per theme, worst 5.21 in light and 6.17 in dark (`candidates`, target `--fs-primary`). The test holds `--fs-primary` on the panel only at 3:1, as a focus ring, and not on the hover surface at all, so a primary colour that broke the tab label would pass CI. Add to the designer's state-token table:

```ts
    ['--fs-primary', '--fs-bg-panel', AA_TEXT],
    ['--fs-primary', '--fs-bg-hover', AA_TEXT],
```

- **Agent context line**, for `CLAUDE.md`: "Designer colour tokens live on `.fs-shell` in `packages/designer/src/designer.css`, in the light base and two dark blocks (system and chosen). Never set a colour token in one of them without the others, and when a token starts colouring text, add its pairs to `test/contrast.test.ts` at 4.5:1."

## How this run differs from the skill's letter

- **Instance.** The designer is a library with no app of its own, so the instance is the playground, its only host in the repo, served by Vite from an export of 56c96fc with modules read from the checkout's installed packages. Only text inside `.fs-shell` and outside `.fs-canvas__frame` (the form that the renderer and kit draw) was collected.
- **Screens.** No list was given and the designer has no router, so the playground catalog's 104 screens were used unchanged: each one shows the designer.
- **Themes.** The designer's own light and dark with its default tokens (the Willow palette, which overrides none). The recipe is the toolbar's Designer theme select, with the emulated system scheme set to the opposite so that only the choice decides. The system dark path (the `prefers-color-scheme` block) was not rendered as its own theme: it would have the same root colour and sentinel as chosen dark, which the switch check reads as a theme that did not switch. Read from source, it declares the same values as the chosen block.
- **Viewport.** 1280 by 900; the designer fills the viewport and scrolls inside its panes, so text clipped by a pane was scrolled into view and judged there.
- **Sentinel.** The switch check hashes custom properties on `.fs-shell`, `.pg-app` and `.fsh-screen` as well as the root element, because the designer sets none on the root.
- **Collector.** As in the playground run: the text's own element is made hittable for its own hit test; fully transparent text is skipped as `hidden`; the text of a `textarea` and the value of an `input` are not collected (placeholders are), so the Form JSON editor's text was not measured.

Every undecided group, the lowest measured pairs and the ground-truth samples are in [appendix.md](appendix.md).
