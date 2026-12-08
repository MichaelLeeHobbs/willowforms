# Token drift audit: packages/designer

**Decisions the last run left open (R12).** The last run (whole repo, commit 96c2895, 2026-11-25) has no `settled.jsonl`, so every item of its decision list is still open or was settled without a record; the owner says which. What the code at 56c96fc shows for each, so the owner can choose:

- 1, designer radius literals that ignored `--fs-radius`: issue 229 closed as completed on 2026-12-08; this run finds no radius drift in the designer (0 of 4 literal uses), and `test/style-scale.test.ts:165` refuses any radius off the token.
- 2, kit-html `rem` text: outside this scope; in issue 229 (closed).
- 3, a spacing scale: `docs/spec/11-theming.md:140` now declares spacing steps, deliberately not tokens, and the guard enforces them.
- 4, a font-size scale: the designer now has `--fs-font-size-xs`, `-sm` and `-lg` (spec :89 to :90, :120 to :132); 31 of the 37 font-size uses go through them.
- 5, 7px control padding; 6, the 3px, 5px and 9px one-offs: listed exceptions in the guard (test :74 to :85); which fold onto a step is the spec's open question (:144).
- 7, playground gutter; 8, playground radii: outside this scope.
- 9, font sizes by role: the designer's 17px and 18px are listed exceptions (test :62, :65). Issue 356, filed on 17px, was closed as filed in error.
- The KEEP list (transparent borders, z-index 4000 and 5000) was never copied into `decisions.jsonl`, which is still empty.

```
Token drift audit: packages/designer  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/find-token-drift/packages/designer/   Work folder: session scratchpad, outside the repo
Since last run: first run at this scope
Syntaxes: css, inline-style, svg; lexed: none   Root: 16px (assumed)
Surfaces: --fs-bg-app, --fs-bg-panel, --fs-bg-well
Coverage: 0.9508 of 366 literals (0.0491 ignored)   PASS   Tripwire: PASS
Canaries: 19 of 19   PASS
Drifted values: 7
Judged: 13 clusters, 0.9629 of drifted uses; rejected plan rows: 0
```

Result: the designer's colours, radii and shadows go through tokens, and every literal that sits off a declared scale is one the guard test lists on purpose. The 7 drifted values are all spacing: 4px, 6px and 8px, which are declared steps, and 3px, 5px, 7px and 9px, which are listed exceptions. They count as drift only because the spec keeps its spacing steps out of tokens, and this entry knows only tokens (decision 1). No SNAP was CONFIRMED, so no swap is proven safe.

How this run relates to the last one. The last run measured the whole repo against every package's tokens; this one measures `packages/designer` against its own `--fs-*` tokens, so its `Drifted values` (7) is not comparable with the last run's (10). Comparable: the last run's `packages/designer` scope row, 195 drifted of 259 literal uses (font size 35 of 35, radius 2 of 7, spacing 142 of 199). Now 162 of 225 (font size 6 of 6, radius 0 of 4, spacing 140 of 197). The font-size and radius moves are the token work of #236 and #309, not an extractor change. The tool built for the last run was reused after passing all 58 current fixtures, and its extractors were reused with the scope narrowed and the parsers updated (TypeScript 6.0.3, PostCSS 8.5.34, parse5 8.1.1). Config changes from the last run's `config.jsonl`: scopes and surfaces narrowed to the designer, `--fs-*` the only token source, three modes, syntaxes reduced to the three the package uses.

How to read the counts: zero, hairline, relative, full and local values are in use but are not drift (spacing 57 uses, radius 4, z-index 1). `Drifted values` counts `snap`, `near` and `cluster` only (93 uses). The Judged line and Per scope also count `lone` values and off-ladder z-indexes as drifted uses.

What the repo declares, read before deriving anything: `docs/spec/11-theming.md` "Designer tokens" (:61 to :91) and "Type and spacing scales" (:114 to :145), the custom properties on `.fs-shell` in `designer.css`, and `test/style-scale.test.ts`, which holds the stylesheet to the type scale, the radius rule and the spacing steps, and lists each deliberate exception.

Process: the extractors (the reused scripts), the judge (a separate fresh context) and the coordinator (the tool, the canary file, the item 5 plan row) were separate. The judge saw the palette canary among the real clusters, unlabelled.

## Headline

Greys: 2 values in use (14 uses, 0.1093 literal share); the theme defines 21 neutral token values; 1 is exact or within an imperceptible distance of a token. 13 of the 14 uses are the keyword `transparent`. After the CONFIRMED snaps: 2 (no snap was made; the measure summary has no neutral row).

Colours: 2 values in use (14 uses, 0.0858 literal share against 149 token uses); the theme defines 32 token values; 1 matches, the fallback inside `var(--fs-backdrop, ...)` at designer.css:632. After the CONFIRMED snaps: 2.

Spacing: 20 values in use and no theme scale; the largest 8 clusters cover 0.6903 of uses (136 of 197). Those leaders, 8px, 6px, 4px, 12px, 10px, 16px, 20px and 24px, are the spec's declared steps (:140), so no scale is proposed. With the declared steps given to the tool as tokens (a supplementary pass, not the headline), 9 values (138 uses) equal a step, and 8 values (11 uses) are off one: 3px, 5px, 7px, 9px within 1px of a step, and -12px, 14px, 18px, 40px. All are listed in the guard except -12px, a negative margin, which the spec allows (:140).

Radius: 3 values in use (4 uses, 0.1212 literal share against 29 token uses) and no theme scale (one measurable token value, `--fs-radius`; `--fs-radius-sm` is `calc()`); the largest 0 clusters cover 0.0000 of uses, because all 3 are 0, 50% and 999px, which the spec's radius rule (:93) allows.

Font size: 4 values in use (6 uses, 0.1621 literal share against 31 token uses); the theme defines 4; none matches. After the CONFIRMED snaps: 4. All four, 10px, 13px, 17px and 18px, are listed exceptions (test :62 to :68).

Shadow: no hard-coded value; 7 token values, 4 token uses, 2 inset shadows that embed a `var()` (unparsed). z-index: 3 values in use (4 uses), no token; 4000 and 5000 are off the ladder, 1 is local.

## Per scope

Drifted uses of literal uses, from the tool's `scope` records. Every parsed literal is in the stylesheet: the TypeScript files hold 2 unparsed values and 18 dynamic patterns, and the panels scope has 0 of 0.

| Scope | Colour | Spacing | Radius | Font size | Shadow | z-index | Total |
|---|---|---|---|---|---|---|---|
| packages/designer | 13 of 14 | 140 of 197 | 0 of 4 | 6 of 6 | 0 of 0 | 3 of 4 | 162 of 225 |
| packages/designer/src/designer.css | 13 of 14 | 140 of 197 | 0 of 4 | 6 of 6 | 0 of 0 | 3 of 4 | 162 of 225 |
| packages/designer/src/panels | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 |

## Decision list

1. Rule question for the owner: a declared scale that is not tokens. The spec keeps its spacing steps out of tokens on purpose (:140), so this entry reports 4px, 6px and 8px as `cluster` drift and 12px to 24px as `lone`, and its judge could only write KEEP with a forced `brand` intent for them. Default: none. Proposal for the skill: let `config.jsonl` name a declared non-token scale that `cluster` takes as token values, and let the judge write no row for a value on it. Until then, do not copy those KEEP rows into `decisions.jsonl`.
2. 7px padding (2 uses, D:270 button, D:300 inputs) and 5px (1, D:691 dialog buttons): listed exceptions, one 1px border short of 8px and 6px (spec :140, test :73 to :78). Measure: KEEP, NONE. Default: none; whether they fold is the spec's open question (:144). The inputs' entry (test :75) has no reason comment of its own.
3. 3px (3 uses: D:381, D:975, D:1248) and 9px (1, D:574): listed exceptions (test :79, :82, :84, :85) with no stated reason, and the spec's one reason does not fit them: none of the three 3px rules has a border, and the tab has a 2px bottom border. Default: none; fold onto 4px and 8px, or give each its reason in the guard's list.
4. 10px font size (2 uses: D:776 the binding's default tag, D:843 the rule count badge): the judge planned SNAP `--fs-font-size-xs`, the spec's step for small labels and tags (:89, :122); measure gives VISIBLE, distance 100 (1px). Default: none (a VISIBLE snap is never a default). Listed in the guard (test :66, :67) without a reason.
5. 13px font size (2 uses): SPLIT. D:515 is a canvas note, a role the spec gives `--fs-font-size-sm` (:123); D:1337 is the inspector's property label, which bears on the open question about dense controls (:145). Default: none; the next run judges each part.
6. `transparent` (13 uses): reserved borders that hover or selection colours (D:642 with :649, D:882 with :889, the tab underline D:578 with :602), "no fill", and the scrollbar track the spec declares transparent (:81). The judge wrote KEEP `state` (D:642) as the closest row. Rule question: should this entry treat the keyword as never drift? Default: none.
7. z-index 5000 (D:955 the drop bar, D:972 the drag label) and 4000 (D:1210 the selection): KEEP `local-layer`, the owner's 2026-11-25 decision against z-index tokens; `.fs-shell` isolates its stacking (D:41). D:972 reuses 5000 with no comment of its own. Default: KEEP.

Not judged (lone, one use, no row): spacing -12px (D:478, negative of a step), 14px (D:256), 18px (D:904), 40px (D:544); font size 17px (D:161) and 18px (D:637). Each is a listed exception in the guard.

KEEP decisions, for copying into `decisions.jsonl`:

- z-index `5000` KEEP `local-layer`, packages/designer/src/designer.css:950 (the comment above `.fs-drop`), scope `packages/designer/`.
- z-index `4000` KEEP `local-layer`, packages/designer/src/designer.css:1209 (the comment above `.fs-selection`), scope `packages/designer/`.

## Top clusters

Sites are up to five per value; all are in the work folder's per-line change list (155 lines, judged values only). D is packages/designer/src/designer.css. Verdict is NONE for every row except the 10px font-size SNAP (VISIBLE): KEEP and SPLIT are not measured.

| Cluster | Members (uses, status, distance) | First sites | Plan |
|---|---|---|---|
| spacing 8px | 8px (40, cluster), 7px (2, cluster, 1px), 9px (1, cluster, 1px) | D:169, D:226, D:227, D:317, D:352; 7px: D:270, D:300; 9px: D:574 | KEEP (brand, forced), KEEP hairline, KEEP optical |
| spacing 6px | 6px (27, cluster), 5px (1, cluster, 1px) | D:330, D:342, D:393, D:400, D:417; 5px: D:691 | KEEP (brand, forced), KEEP hairline |
| spacing 4px | 4px (19, cluster), 3px (3, cluster, 1px) | D:355, D:440, D:557, D:814, D:927; 3px: D:381, D:975, D:1248 | KEEP (brand, forced), KEEP optical |
| spacing 12px | 12px (16, lone) | D:148, D:149, D:185, D:227, D:270 | KEEP (brand, forced) |
| spacing 10px | 10px (13, lone) | D:300, D:373, D:506, D:512, D:574 | KEEP (brand, forced) |
| spacing 16px | 16px (6, lone) | D:182, D:506, D:512, D:609, D:620 | KEEP (brand, forced) |
| spacing 20px | 20px (4, lone) | D:149, D:317, D:1103, D:1104 | KEEP (brand, forced) |
| spacing 24px | 24px (4, lone) | D:544, D:671, D:1103 | KEEP (brand, forced) |
| font size 10px | 10px (2, lone) | D:776, D:843 | SNAP `--fs-font-size-xs`, VISIBLE |
| font size 13px | 13px (2, lone) | D:515, D:1337 | SPLIT |
| colour transparent | `#00000000` (13, lone) | D:278, D:279, D:354, D:375, D:392 | KEEP state |
| z-index 5000 | 5000 (2, off ladder) | D:955, D:972 | KEEP local-layer |
| z-index 4000 | 4000 (1, off ladder) | D:1210 | KEEP local-layer |

## Appendix

- Unresolved refs: none.
- Bad tokens: `--fs-radius-sm` (`calc(var(--fs-radius) / 2)`), which the tool does not evaluate.
- Unparsed: colour `currentColor` (1, Icon.tsx:215); spacing `auto` (3: D:361, D:479, D:1009) and `8 + depth * 12` (1, panels/Tree.tsx:358, the tree indent); radius `calc(var(--fs-radius) * 2)` (1, D:1054); shadow `inset 3px 0 var(--fs-primary)` (D:455) and `inset 0 0 0 1px var(--fs-primary)` (D:1136).
- z-index ladder: no token values; local 1 (D:1021); off ladder 4000 and 5000.
- Mirrored variables: the dark attribute block and the system dark block both define 21 tokens; no SCSS or JS mirror exists.
- Dynamic patterns, emitting nothing: 18 (drag and drop positions, selection boxes, frame sizes, a pane width, and the style tab's concatenated CSS in panels/FriendlyStyle.tsx).
- Ignored literals: 18 of 366 (5 in comments; 13 not style: 11 input placeholders and 2 `<input type="color">` fallbacks).
- Exclusions: test files (`*.test.ts`, `*.test.tsx`), and the package's files outside `src/`. 42 files in scope, 567 occurrences, 73 token records.
- Spend: no cap set by the coordinator (R8 asks for one); estimated about 0.35 million tokens across the coordinator and the judge, labelled estimated.
