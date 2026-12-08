# Token drift audit: packages/kit-html

**Decisions the last run left open (R12).** This is the first run at this scope. The last run that measured kit-html was the whole-repo run (commit 96c2895, 2026-11-25), which has no `settled.jsonl`, so every item of its decision list is still open or was settled without a record; the owner says which. What the code at 56c96fc shows for the items that touch kit-html:

- 2, kit-html text in `rem` beside a px base: no `rem` is left in kit-html.css; every font size goes through the `--fsh-font-size-*` steps (spec 11-theming.md:124 to :132). Issue 229 was closed as completed on 2026-12-08.
- 3, a spacing scale (it proposed `--fsh-space-*`): `docs/spec/11-theming.md:140` now declares spacing steps, deliberately not tokens, and `test/style-scale.test.ts:192` enforces them.
- 4, a font-size scale ("kit-html their own"): the kit now declares 8 type steps as tokens; this run finds 0 font-size literals.
- 1 and 5 to 9 are outside this scope. The `packages/designer` run of 2026-12-08 (PR 360, open, not part of the pinned commit) wrote no `settled.jsonl` either; its rule questions 1 (a declared scale that is not tokens) and 6 (`transparent`) apply here too and are cited below, not raised again.

```
Token drift audit: packages/kit-html  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/find-token-drift/packages/kit-html/   Work folder: session scratchpad, outside the repo
Since last run: first run at this scope
Syntaxes: css, inline-style; lexed: none   Root: 16px (assumed)
Surfaces: --fsh-surface
Coverage: 0.9921 of 127 literals (0.0078 ignored)   PASS   Tripwire: PASS
Canaries: 18 of 18   PASS
Drifted values: 2
Judged: 6 clusters, 0.9354 (29 of 31) of drifted uses; rejected plan rows: 0
```

Three shares in this report are script arithmetic over the tool's `cluster` records, not tool output: the Judged share (29 of 31), and the spacing (24 of 40) and radius (0 of 5) leader shares in the Headline. One fixed script in the work folder computes all three, `run/catalog-kit.mjs`, with the contract's basis-point rule (`floor(n * 10000 / d)`); the counts come from `run/cluster.mjs` (uses of the top 15 clusters per category, leaving out one-use `lone` values and the non-drift classes).

Result: the kit's colours, type, radii and shadows go through `--fsh-*` tokens, and every literal off a declared scale is one the guard test lists. The 2 drifted values are spacing, 8px (a declared step) and 9px (a listed exception one border short of 10px); they count as drift only because the spec keeps its spacing steps out of tokens and this entry knows only tokens (decision 1). No SNAP was planned, so no swap is proven safe.

How this run relates to the earlier ones. The whole-repo run measured every literal against every package's tokens; this one measures `packages/kit-html` against its own `--fsh-*` tokens, so its `Drifted values` (2) is not comparable with the whole-repo run's (10) or the designer run's (7). Comparable: the whole-repo run's `packages/kit-html` scope row measured against the kit's own tokens (the bracketed figures in its table), 43 drifted of 62 literal uses (colour 5 of 5, spacing 26 of 40, radius 0 of 5, font size 12 of 12). Now 31 of 50 (colour 5 of 5, spacing 26 of 40, radius 0 of 5, font size 0 of 0). The font-size move is the type-scale token work (issue 229 and the spec's HTML kit column), not an extractor change: the sweep and coverage checks pass on both. The tool built for the whole-repo run and reused by the designer run was reused again after passing all 58 current fixtures, and the designer run's extractors were reused with only the scope changed (TypeScript 6.0.3, PostCSS 8.5.34, parse5 8.1.1). Config against the designer run: scope, scopes and surfaces narrowed to kit-html, `--fsh-*` the only token source, syntaxes css and inline-style (the kit has no SVG).

How to read the counts: zero, hairline, relative and full values are in use but are not drift (spacing 14 uses, radius 5). The tool classes 2px as a hairline although it is a declared step. `Drifted values` counts `snap`, `near` and `cluster` only (11 uses). The Judged line and Per scope also count `lone` values as drifted uses.

What the repo declares, read before deriving anything: `docs/spec/11-theming.md` "HTML kit tokens" (:97 to :112) and "Type and spacing scales" (:114 to :145), the custom properties on `.fsh-screen` in `kit-html.css`, and `test/style-scale.test.ts`, which holds the stylesheet to the type scale, the radius rule and the spacing steps, and lists the kit's two spacing exceptions (:97 to :101).

Process: the extractors were the reused scripts (no model); the judge ran in a separate fresh context; the coordinator wrote the canary file, the item 5 plan row and ran the tool. The judge saw the palette canary among the real clusters, unlabelled.

## Headline

Greys: 1 value in use (5 uses, 0.1515 literal share); the theme defines 9 neutral token values; 0 are exact or within an imperceptible distance of a token. All 5 uses are the keyword `transparent`. After the CONFIRMED snaps: 1 (no snap was made; the measure summary has no neutral row).

Colours: 1 value in use (5 uses, 0.0980 literal share against 46 token uses); the theme defines 17 token values; none matches. After the CONFIRMED snaps: 1. A further 10 uses are unparsed: the forced-colours block's system colours and the Box's author-set background.

Spacing: 10 values in use and no theme scale; the largest 5 clusters cover 0.6000 of uses (24 of 40). Those leaders, 8px, 12px, 16px, 6px and 10px, are declared steps (spec :140), so no scale is proposed. With the declared steps given to the tool as tokens (a supplementary pass, not the headline), 7 values (27 uses) equal a step, 9px is near the 8px step (distance 100), and 14px is lone; both are the guard's listed exceptions (test :98 to :100).

Radius: 2 values in use (5 uses, 0.4545 literal share against 6 token uses) and no theme scale (one token value, `--fsh-radius`); the largest 0 clusters cover 0.0000 of uses, because both values, 50% and 999px, are shapes the spec's radius rule allows (:93).

Font size: 0 values in use; the theme defines 8; 12 token uses and 5 unparsed uses, the heading and card-title `max(var(--fsh-font-size-*), var(--fsh-font-size))` rule the spec requires (:134). After the CONFIRMED snaps: 0.

Shadow: 0 values in use and no theme scale (2 token values, the light and dark `--fsh-shadow`); the largest 0 clusters cover 0.0000 of uses. 1 token use and 1 inset shadow that embeds a `var()` (unparsed). z-index: 0 values in use and no token.

## Per scope

Drifted uses of literal uses, from the tool's `scope` records. Every parsed literal is in the stylesheet: renderers.tsx holds 9 unparsed values and 9 dynamic patterns.

| Scope | Colour | Spacing | Radius | Font size | Shadow | z-index | Total |
|---|---|---|---|---|---|---|---|
| packages/kit-html | 5 of 5 | 26 of 40 | 0 of 5 | 0 of 0 | 0 of 0 | 0 of 0 | 31 of 50 |
| packages/kit-html/src/kit-html.css | 5 of 5 | 26 of 40 | 0 of 5 | 0 of 0 | 0 of 0 | 0 of 0 | 31 of 50 |
| packages/kit-html/src/renderers.tsx | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 |

## Decision list

1. The declared non-token spacing steps, the designer run's rule question 1, unchanged here. 8px, 12px, 16px, 10px and 6px (23 uses) are steps (spec :140) that this entry reports as `cluster` or `lone` drift. This run's judge wrote KEEP `local-layer` for them as the closest row, where the designer run's judge wrote KEEP `brand`: two judges, two forced intents, which shows the vocabulary has no row for them. Default: none. Do not copy these KEEP rows into `decisions.jsonl`.
2. 9px button block padding (1 use, K:279): listed exception "One border short of 10px" (test :98 to :99, spec :140), and every button variant draws a 1px border (K:287, :293, :299). The tool puts it in the 8px cluster at distance 100; measure: KEEP, NONE. Default: KEEP `hairline`; whether it folds onto a step is the spec's open question (:144).
3. 14px alert inline padding (1 use, K:505, lone, not judged: one use): a listed exception (test :100) with no reason, and the spec's one reason does not fit: the alert's borders are 1px and a 4px inline-start bar (K:506, :507), so neither side adds up to a step. Default: none; fold to 12px or 16px, or give the guard entry its reason.
4. `transparent` (5 uses), the designer run's rule question 6: no-fill backgrounds (K:92 scrollbar track, K:292 outline button, K:298 plain button), a 2px transparent scrollbar-thumb border that insets the thumb with `background-clip` (K:98, :100), and the plain button's 1px border reserved to match the other variants (K:299). The judge wrote KEEP `hairline` (K:299) as the closest row; it fits only K:299. K:44 (`scrollbar-color`) is category `other` under the contract's property table, so it is not in these counts. Default: none.
5. The stylesheet's header comment says "Values are tokens on `.fsh-screen` for a host to override" (K:2), but the spec keeps spacing steps out of tokens on purpose (:140), so the 40 spacing literals are not overridable. Default: reword the comment to name what is tokenised (colours, type, radius, shadow).

Not judged (lone, one use, no row): spacing 4px (K:165, a declared step) and 14px (K:505, decision 3).

KEEP decisions, for copying into `decisions.jsonl`:

- spacing `9px` KEEP `hairline`, packages/kit-html/src/kit-html.css:279 (the button padding; the guard's reason at test/style-scale.test.ts:98), scope `packages/kit-html/`.

## Top clusters

Sites are up to five per value; all are in the work folder's per-line change list (29 lines, judged values only). K is packages/kit-html/src/kit-html.css. Verdict is NONE for every row: KEEP is not measured.

| Cluster | Members (uses, status, distance) | First sites | Plan |
|---|---|---|---|
| spacing 8px | 8px (10, cluster), 9px (1, cluster, 1px) | K:115, K:173, K:189, K:219, K:402; 9px: K:279 | KEEP local-layer (forced), KEEP hairline |
| spacing 12px | 12px (5, lone) | K:117, K:131, K:264, K:335, K:505 | KEEP local-layer (forced) |
| spacing 16px | 16px (4, lone) | K:38, K:279, K:336, K:425 | KEEP local-layer (forced) |
| spacing 10px | 10px (2, lone) | K:189, K:240 | KEEP local-layer (forced) |
| spacing 6px | 6px (2, lone) | K:240, K:264 | KEEP local-layer (forced) |
| colour transparent | `#00000000` (5, lone) | K:92, K:98, K:292, K:298, K:299 | KEEP hairline |

## Appendix

- Unresolved refs: none. Bad tokens: none.
- Unparsed: colour `Canvas` (3: K:621, :635, :640), `CanvasText` (3: K:622, :631, :641) and `Highlight` (2: K:627, :646), the forced-colours block's system colours; colour `background` (2: renderers.tsx:479, :482, the Box's author-set background). Spacing `auto` (K:37), `num(props['gap'], 16)` (4: renderers.tsx:37, :54, :86, :138), `gap` (renderers.tsx:460) and `num(props['padding'], 16)` (renderers.tsx:491); radius `num(props['radius'], 0)` (renderers.tsx:492): document props an author sets, with fallbacks on the 16px step and 0. Font size: the four heading `max()` rules and the card title (K:147, :151, :155, :159, :358). Shadow `inset 0 0 0 1px var(--fsh-border)` (K:541).
- z-index ladder: no token values and no literals.
- Mirrored variables: the dark attribute block and the system dark block both define 12 tokens with the same values; no SCSS or JS mirror exists. Every declared token has a use.
- Dynamic patterns, emitting nothing: 9 in renderers.tsx (the screen's max width :36, the inline-label grid tracks :223, the grid's max width :462, the image size :559 and :560, the progress fill :844, and three non-length values: flex direction, text align, object fit).
- Ignored literals: 1 of 127 (non-style: the inline-label width hint, "Minimum 40px", in definitions.ts).
- Exclusions: test files (`*.test.ts`, `*.test.tsx`), and the package's files outside `src/`. 4 files in scope, 198 occurrences, 46 token records.
- Approval: the owner's standing instruction in chat to keep running upkeep entries with no spend limit; no per-run cap was set (R8 asks for one). Spend estimated at about 0.3 million tokens across the coordinator and the judge, labelled estimated.
