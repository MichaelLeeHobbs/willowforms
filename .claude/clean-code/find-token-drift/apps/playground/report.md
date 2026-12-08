# Token drift audit: apps/playground

**Decisions the last run left open (R12).** This is the first run at this scope. The last run that measured the playground was the whole-repo run (commit 96c2895, 2026-11-25), whose catalog has no `settled.jsonl`, so every item of its decision list is still open or was settled without a record; the owner says which. Its items that touch the playground: 3 (a spacing scale, with `--pg-space-*` proposed), 4 (a font-size scale), 5 (7px control padding, including playground.css:81), 6 (off-scale one-offs 3, 5 and 9px; the playground's 5px at :145 and 3px at :374, carried by decision 2 below), 7 (the gallery gutter written two ways), 8 (playground radii) and 9 (font sizes split by role). All of them, 4 and 9 included, are still open or settled without a record. The playground sits outside the published scales because `docs/spec/11-theming.md:118` says the scales "cover the two published stylesheets only". The `packages/designer`, `packages/kit-html` and `packages/kit-mui` runs are on open branches, not part of the pinned commit.

```
Token drift audit: apps/playground  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/find-token-drift/apps/playground/   Work folder: session scratchpad, outside the repo
Since last run: first run at this scope
Syntaxes: css, embedded-css, mui-theme, svg; lexed: none   Root: 16px (assumed)
Surfaces: --pg-surface, --pg-soft, --pg-field, background.default, background.paper
Coverage: 1.0000 of 222 literals (0.0000 ignored)   PASS   Tripwire: PASS
Canaries: 21 of 21   PASS
Drifted values: 8
Judged: 22 clusters, 0.9173 of drifted uses (111 of 121); rejected plan rows: 0
```

**The playground's token set.** The playground declares colour tokens only. `src/playground.css` sets seven `--pg-*` colours on `.pg-app` (surface, text, muted, border, soft, accent, field) in light and in two dark blocks; `src/palettes.css` sets the Desert palette (`--pg-accent`, `--pg-accent-hover`, `--pg-selected`, `--pg-selected-text`, light and dark) and maps four designer tokens (`--fs-primary`, `--fs-primary-hover`, `--fs-bg-selected`, `--fs-text-selected`) to them on `.fs-shell`, the host override the spec describes (`docs/spec/11-theming.md:47`); `src/character-theme.ts` is an MUI `createTheme` with five palette colours in light and dark. The tool reads 30 distinct token colour values from these. One example document declares `--sheet-*` colours of its own (`examples/character-sheet.ts:314`), two of them `color-mix()` (bad tokens below). There is no spacing, radius, font-size, shadow or z-index token, and the spec gives the playground no scale: "The scales cover the two published stylesheets only ... an example document's authored styles are its author's" (`docs/spec/11-theming.md:118`), and `test/style-scale.test.ts` reads only `designer.css` and `kit-html.css`.

How this run relates to the earlier ones. Comparable: the whole-repo run's `apps/playground` row measured against the playground's own tokens, the bracketed figures in its table: 121 of 146 drifted of literal uses (colour 4 of 5, spacing 79 of 101, radius 14 of 16, font size 23 of 23, shadow 1 of 1). This run's token set is the same one, so no second pass was needed: 121 of 146, every category unchanged. The one playground change since that run's commit that touched these files, c831447 (placeholder colour token), moved no count. `Drifted values` (8) is not comparable with the whole-repo run's (10) or the package runs', which measure other scopes against other tokens. The tool built for the whole-repo run was reused after passing all 58 current fixtures, and the kit-mui run's extractors were reused with only the scope changed (TypeScript 6.0.3, PostCSS 8.5.34, parse5 8.1.1).

Shares not printed by the tool: the Judged share (111 of 121) and the cluster shares in the Headline are arithmetic over the tool's `cluster` records by two fixed work-folder scripts, `run/cluster.mjs` (uses of the top 15 clusters per category, leaving out one-use `lone` values and the non-drift classes) and `run/catalog-pg.mjs` (the largest clusters per category and the contract's basis-point rule, `floor(n * 10000 / d)`). Literal shares and coverage are the tool's.

How to read the counts: zero and hairline values are in use but are not drift (spacing 22 uses, radius 2). `Drifted values` counts `snap`, `near` and `cluster` only. The 8 are four pairs 1px apart, all `cluster`: spacing 8px and 7px (7px is the select's block padding, :81), 6px and 5px, 4px and 3px, and radius 4px and 5px. The tag pills (decision 2) hold the 5px and 3px paddings and both radii; their 6px and 4px partners are shared with other rules. The 28px and 32px gutter (decision 1) and the 12px radius (decision 3) are `lone`, not among the 8. The Judged line and Per scope also count `lone` values as drifted uses, which is why nearly every playground size is a drifted use: with no size tokens, every size that is not zero or a hairline is drift by this entry's definition, not a defect.

Process: the extractors were the reused scripts (no model); the judge ran in a separate fresh context on the same model, reading the source at the pinned commit and `docs/spec/11-theming.md`; the coordinator ran the tool.

## Headline

Greys: 2 values in use (2 uses, 0.0400 literal share); the theme defines 18 neutral token values; 1 is exact. After the CONFIRMED snaps: 2 (the measure summary has no neutral row; no snap was planned).

Colours: 5 values in use (5 uses, 0.0735 literal share against 63 token uses); the themes define 30 token values; 1 matches. After the CONFIRMED snaps: 5. The match is `#fff` in an example document (examples/everyday.ts:47), equal to the MUI theme's `background.default`; the document's style is its author's, so no swap is proposed. The other four are the gallery backdrop (playground.css:183) and three colours in the static banner image (`public/images/community-banner.svg`), one use each. 2 more uses are unparsed (`currentColor`).

Spacing: 18 values in use and no theme scale; the largest 8 clusters cover 0.6732 of uses (68 of 101); 22 uses are zero or hairline and 2 are unparsed (`auto`).

Radius: 6 values in use and no theme scale; the largest 4 clusters cover 0.8750 of uses (14 of 16); 2 uses are zero.

Font size: 11 values in use and no theme scale; the largest 6 clusters cover 0.7826 of uses (18 of 23). 2 more are unparsed (`clamp(24px, 3vw, 30px)`, playground.css:211, and a heading template, examples/builders.ts:22). ExamplePreview.tsx:27 and :35 (13 and 9) are SVG text in viewBox units, not CSS pixels.

Shadow: 1 value in use and no theme scale; the largest 1 cluster covers 1.0000 of uses (1 of 1), the gallery dialog (playground.css:178). z-index: 0 values in use and no token.

Proposed scales, largest clusters first (`leader:uses`), as the entry asks when a category has fewer than 3 token values. Counts include example-document sites (16 of the 121 drifted uses). The spec puts the playground outside the published scales (`docs/spec/11-theming.md:118`), so this is a listing for the owner, not a recommendation (decision 4).

| Category | Leaders |
|---|---|
| spacing | 8px:13, 16px:12, 12px:11, 20px:11, 10px:7, 24px:5, 6px:5, 32px:4 |
| radius | 8px:7, 4px:3, 12px:2, 6px:2 |
| font size | 11px:5, 12px:4, 13px:3, 14px:2, 17px:2, 20px:2 |
| shadow | `0 24px 80px rgb(0 0 0 / 0.3)`:1 |

## Per scope

Drifted uses of literal uses, from the tool's `scope` records. `src/App.tsx` holds only a token ref and an unparsed `currentColor`; `src/palettes.css` and `src/character-theme.ts` hold only tokens.

| Scope | Colour | Spacing | Radius | Font size | Shadow | z-index | Total |
|---|---|---|---|---|---|---|---|
| apps/playground | 4 of 5 | 79 of 101 | 14 of 16 | 23 of 23 | 1 of 1 | 0 of 0 | 121 of 146 |
| apps/playground/src/playground.css | 1 of 1 | 69 of 91 | 12 of 14 | 17 of 17 | 1 of 1 | 0 of 0 | 100 of 124 |
| apps/playground/src/examples | 0 of 1 | 10 of 10 | 2 of 2 | 4 of 4 | 0 of 0 | 0 of 0 | 16 of 17 |
| apps/playground/public | 3 of 3 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 | 3 of 3 |
| apps/playground/src/ExamplePreview.tsx | 0 of 0 | 0 of 0 | 0 of 0 | 2 of 2 | 0 of 0 | 0 of 0 | 2 of 2 |

## Decision list

No SNAP was planned (there are no size tokens to snap to), so none is CONFIRMED and no default is a swap.

1. Gallery inline gutter written two ways: 28px for the header and grid (playground.css:199, :305) and 32px for the filters, results and footer (:233, :267, :395); under 560px all five become 20px (:433, :438, :444, :448, :454). The tool finds 28px and 32px `lone` (no neighbour within clustering distance). The fourth 32px, :414, is the empty state's block padding. Carried from the whole-repo run's item 7, still open. Default: none; one `--pg-gallery-gutter` on `.pg-gallery` (the judge's name), which moves one side by 4px.
2. Three tag pills repeat one shape with drifted sizes: `.pg-beta` padding 2px 6px and radius 4px (:105, :108), the Examples button count 1px 5px and 4px (:145, :143), the feature tags 3px 6px and 5px (:374, :376). The tool: spacing 5px `cluster` with leader 6px and 3px with leader 4px, radius 5px with leader 4px, each distance 100 (1px). Default: none; one shared pill rule, or the judge's NEW `--pg-tag-padding` and `--pg-radius-sm`.
3. `border-radius: 12px` on `.pg-gallery` (:174) is repeated unchanged inside `@media (max-width: 560px)` (:429), where it has no effect. The reset dialog uses 8px (:278). Default: delete :429, which changes nothing rendered; whether the two dialogs share a radius is the owner's call.
4. A playground size scale. Spacing, radius and font size have no tokens, and the spec leaves the playground outside the published scales (`docs/spec/11-theming.md:118`); whether it should have a scale of its own is open. Two places where one size is written per rule rather than once: the 14px base text on `.pg-kit-switch` (:56) and `.pg-gallery` (:177), and the 8px radius (:126, :254, :278, :319, :333) beside the select's 6px (:86). Default: none. The judge's names if wanted: `--pg-font-size-xs` 11px, `-sm` 12px, `--pg-font-size` 14px, `--pg-radius` 8px, `--pg-radius-lg` 12px.
5. Example documents' authored styles (16 drifted uses in `src/examples/`): the judge SPLIT each value an example shares with the chrome (spacing 4, 8, 10, 12, 14, 16 and 24px; radius 6 and 8px; font size 17 and 20px), so that no `--pg-*` token lands in a document's CSS. Default: none; they are their author's (`:118`). The entry's KEEP intents have no row for an author's own style, so the judge wrote SPLIT; proposed for a card on the skill's repository (software-factory), not this one.

Not judged (`lone`, one use, no row): colour `#0f191399` (backdrop, :183) and the three banner-image colours; font size 9px, 18px (:352), 22px and 26px (example headings), 24px (:227); the shadow.

KEEP decisions, for copying into `decisions.jsonl` (check the scope first):

- spacing `7px` KEEP `hairline`, apps/playground/src/playground.css:85. The select's 7px block padding (:81) sits beside its 1px border (:85), the "one border short of a step" pattern the spec states for designer buttons (`:140`); the judge called `hairline` a loose fit, since no listed intent names that pattern. The whole-repo run's item 5 named the same site.

## Top clusters

Sites are up to five of each value's; all 107 are in the work folder's `real/res/change-list.jsonl`, judged values only. P is apps/playground/src/playground.css, ex/ is apps/playground/src/examples/. Verdict is NONE for every row: NEW, SPLIT and KEEP are not measured.

| Cluster | Members (uses, status, distance) | First sites | Plan |
|---|---|---|---|
| spacing 8px | 8px (12, cluster), 7px (1, cluster, 1px) | ex/character-layout.ts:44, ex/character-play.ts:66, ex/character-sheet.ts:318, P:68, P:92; 7px: P:81 | SPLIT; 7px KEEP |
| spacing 16px | 16px (12, lone) | ex/character-play.ts:28, P:116, P:232, P:316, P:331 | SPLIT |
| spacing 12px | 12px (11, lone) | ex/character-play.ts:101, P:52, P:127, P:139, P:252 | SPLIT |
| spacing 20px | 20px (11, lone) | P:55, P:198, P:199, P:289, P:304 | SPLIT |
| spacing 10px | 10px (7, lone) | ex/character-play.ts:66, P:81, P:116, P:267, P:439 | SPLIT |
| spacing 24px | 24px (5, lone) | ex/character-sheet.ts:314, P:93, P:199, P:276, P:305 | SPLIT |
| spacing 6px | 6px (4, cluster), 5px (1, cluster, 1px) | P:105, P:239, P:367, P:374; 5px: P:145 | SPLIT; 5px NEW |
| spacing 32px | 32px (4, lone) | P:233, P:267, P:395, P:414 | SPLIT |
| spacing 4px | 4px (3, cluster), 3px (1, cluster, 1px) | ex/character-play.ts:66, :101, P:305; 3px: P:374 | SPLIT; 3px NEW |
| spacing 14px, -16px, 28px | 14px (3), -16px (2), 28px (2, all lone) | ex/character-play.ts:160, P:55, P:267; P:331; P:199, P:305 | SPLIT, NEW, NEW |
| radius 8px | 8px (7, lone) | ex/character-play.ts:160, P:126, P:254, P:278, P:319 | SPLIT |
| radius 4px | 4px (2, cluster), 5px (1, cluster, 1px) | P:108, P:143; 5px: P:376 | NEW, NEW |
| radius 12px, 6px | 12px (2), 6px (2, both lone) | P:174, P:429; ex/character-play.ts:66, P:86 | NEW, SPLIT |
| font size 11px | 11px (5, lone) | P:109, P:147, P:205, P:347, P:377 | NEW |
| font size 12px | 12px (4, lone) | P:76, P:241, P:269, P:404 | NEW |
| font size 13px | 13px (3, lone) | ExamplePreview.tsx:27, P:118, P:361 | SPLIT |
| font size 14px, 17px, 20px | 14px (2), 17px (2), 20px (2, all lone) | P:56, P:177; ex/character-play.ts:52, P:94; ex/character-layout.ts:44, P:285 | NEW, SPLIT, SPLIT |

## Appendix

- Unresolved refs: none. Token uses: `--pg-muted` 15, `--pg-border` 9, `--pg-surface` 9, `--pg-soft` 7, `--pg-text` 7, `--pg-accent` 6, `--pg-field` 1; `--sheet-line` 4, `--sheet-accent` 3, `--sheet-panel` 2. Declared with no direct use found: `--pg-accent-hover`, `--pg-selected`, `--pg-selected-text` (read only through the `--fs-*` overrides in palettes.css) and the MUI palette colours, which MUI components read.
- Bad tokens (defined with a function the tool does not evaluate): `--sheet-line` and `--sheet-panel` (`color-mix()` on `currentColor`, examples/character-sheet.ts:314).
- Unparsed: colour `currentColor` (App.tsx:186, P:117); spacing `auto` (P:74, P:369); font size `clamp(24px, 3vw, 30px)` (P:211) and `${values['level'] === 'h1' ? '32' : '24'}px` (examples/builders.ts:22).
- z-index ladder: no token values and no literals.
- Mirrored variables: every `--pg-*` name set in both dark blocks agrees with itself, in playground.css and in palettes.css.
- Dynamic patterns, emitting nothing: 3, the CSS a `styled()` call appends to (examples/character-layout.ts:18, two operands) and the grid tracks of `columns()` (examples/character-play.ts:28).
- Ignored literals: 0 of 222.
- Exclusions: test files (`*.test.ts`, `*.test.tsx`), `vite.config.ts`, and files with no style syntax (`EXAMPLES.md`, `package.json`, `tsconfig.json`). 18 files in scope, 268 occurrences, 50 token records.
- Approval: the owner's standing instruction in chat to keep running upkeep entries with no spend limit; no per-run cap was set (R8 asks for one). Spend estimated at about 0.45 million tokens across the coordinator and the judge, labelled estimated.
