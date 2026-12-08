# Token drift audit: packages/kit-mui

**This run failed its Check.** The coverage check (step 4) failed: 1 of the 4 sweep hits is ignored, an ignored share of 0.2500 against the contract's default limit of 0.1000 (`verify --check coverage`, `gaps` 0). The one ignored hit is the inline-label width hint "Minimum 40px" (`packages/kit-mui/src/definitions.ts:79`), designer help text, not style. The sweep sees few literals here because the kit writes most sizes as unitless JS numbers, which `sweep` does not count. Nothing in the entry sets `--max-ignored-basis-points`, so the run kept the default; at 2500 the same input passes (decision 5). Every other check passed, and the counts below are the tool's, but no finding of this run goes on a card without saying the run failed.

**Decisions the last run left open (R12).** This is the first run at this scope. The last run that measured kit-mui was the whole-repo run (commit 96c2895, 2026-11-25), which has no `settled.jsonl`, so every item of its decision list is still open or was settled without a record; the owner says which. Its items that touch kit-mui: 3 (a spacing scale; it said kit-mui "should stay literal") and 4 (a font-size scale; one of the 14px literals that matched only another package's token was kit-mui's). At 56c96fc, `docs/spec/11-theming.md:118` settles both for this package in words: "a kit built on a component library keeps that library's sizes". Its appendix listed 4 unresolved `spacing` refs in kit-mui; this run resolves them against MUI's defaults (below). The `packages/designer` (PR 360) and `packages/kit-html` (PR 367) runs are open, not part of the pinned commit, and wrote no `settled.jsonl`.

```
Token drift audit: packages/kit-mui  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/find-token-drift/packages/kit-mui/   Work folder: session scratchpad, outside the repo
Since last run: first run at this scope
Syntaxes: mui-sx, mui-theme; lexed: none   Root: 16px (assumed)
Surfaces: background.default
Coverage: 0.7500 of 4 literals (0.2500 ignored)   FAIL   Tripwire: PASS
Canaries: 17 of 17   PASS
Drifted values: 0
Judged: 1 clusters, 0.4000 (2 of 5) of drifted uses; rejected plan rows: 0
```

**The kit's token set, and where it comes from.** kit-mui declares no tokens of its own: the spec says MUI's `ThemeProvider` owns them (`docs/spec/11-theming.md:21` to `:23`), and the kit holds no `createTheme`. Its tokens are the host's MUI theme, read in three ways: `sx` theme paths (`spacing` 4 times, `text.primary`, `background.default`, renderers.tsx:83, :116 to :118, :172, :219), component props that pick a theme value (`variant` for typography, `size`, Card `elevation`), and `DensityTheme`, which nests a theme over the host's. A host that sets nothing gets the `createTheme()` defaults of the installed `@mui/material` 9.6.0, so this run measures against those: spacing unit 8px, `shape.borderRadius` 4px, the 13 typography font sizes (9 distinct values), and `text.primary` and `background.default` in light and dark. The tool read them from `createTheme()` output, written into a synthetic source the tool verified spans against. The kit's own source adds one named style constant, `GAP = 16` (renderers.tsx:50), the fallback for an author's `gap`; it is included as a token, has no direct use (every use sits inside an unparsed `px(num(props['gap'], GAP))`), and the judge noted that the spec would call it a default rather than a token. Lengths an author sets on a node are CSS pixels by contract (KIT-OBL-16, `docs/spec/02-kit-contract.md` "What a length means"), not theme units, so those `px(...)` sites are document values, reported as unparsed.

How this run relates to the earlier ones. Its `Drifted values` (0) is not comparable with the whole-repo run's (10), the designer run's (7) or the kit-html run's (2): each measures its scope against different tokens. Comparable: the whole-repo run's `packages/kit-mui` row measured against the package's own tokens, the bracketed figures in its table, 12 of 14 drifted of literal uses (spacing 6 of 8, font size 6 of 6). This run repeats that measurement in a second pass with no tokens (kit-mui had none then): 12 of 14 (spacing 6 of 8, font size 6 of 6), unchanged. Against the token set above, 5 of 14. The tool built for the whole-repo run was reused after passing all 58 current fixtures, and the kit-html run's extractors were reused with only the scope changed (TypeScript 6.0.3, PostCSS 8.5.34, parse5 8.1.1).

Shares not printed by the tool: the Judged share (2 of 5) and the leader shares in the Headline (spacing 3 of 8, font size 2 of 6) are arithmetic over the tool's `cluster` records by one fixed work-folder script, `run/catalog-kit.mjs`, with the contract's basis-point rule (`floor(n * 10000 / d)`); the counts come from `run/cluster.mjs` (uses of the top 15 clusters per category, leaving out one-use `lone` values and the non-drift classes). Literal shares and coverage are the tool's.

How to read the counts: zero and hairline values are in use but are not drift (spacing: `0px` and `2px`, 2 uses; the tool classes 2px as a hairline). `Drifted values` counts `snap`, `near` and `cluster` only, and there are none: every literal either equals a token or is `lone`. The Judged line and Per scope also count `lone` values as drifted uses.

Process: the extractors were the reused scripts (no model); the judge ran in a separate fresh context on the same model; the coordinator ran the tool. The judge's first 13px row named `typography.body2`, which `measure` rejected as `unknown_token`; after the one resend it named `typography.body2.fontSize` and was accepted, so 0 rows stay rejected.

## Headline

Greys: 0 values in use (0 uses); the theme defines 3 neutral token values; 2 token uses (`text.primary`, `background.default`). After the CONFIRMED snaps: 0 (the measure summary has no neutral row).

Colours: 0 values in use (0 uses, 0.0000 literal share against 2 token uses); the theme defines 3 token values. After the CONFIRMED snaps: 0. A further 1 use is unparsed, the Box's author-set background (renderers.tsx:467).

Spacing: 7 values in use and no theme scale (2 token values, MUI's 8px unit and `GAP`); the largest 3 clusters cover 0.3750 of uses (3 of 8): -11px, -6px and 4px, the `FormControlLabel` and `FormHelperText` margins in `DensityTheme`. No scale is proposed, departing from the entry's rule to list these leaders as one, because the spec keeps this kit on MUI's sizes (`docs/spec/11-theming.md:118`). 8px (2 uses) equals the spacing unit and 16px (1 use) equals `GAP`; the 16px is `FormControlLabel`'s right margin, which equals `GAP` by coincidence. 4 token uses; 8 unparsed uses are document lengths and `auto`.

Radius: 0 values in use and no theme scale (1 token value, `shape.borderRadius`); the largest 0 clusters cover 0.0000 of uses. 1 unparsed use, the Box's author-set radius (renderers.tsx:468).

Font size: 4 values in use (6 uses, 1.0000 literal share); the theme defines 9; 3 are exact (12px `caption`, 14px `body2`, 16px `body1`, 4 uses). After the CONFIRMED snaps: 4. The one off-scale value, 13px (2 uses), is decision 1.

Shadow: 0 values in use and no token values read (the Card's `elevation` prop picks a theme shadow and is not extracted as a use). z-index: 0 values in use and no token.

## Per scope

Drifted uses of literal uses, from the tool's `scope` records (headline pass). FormDirection.tsx, definitions.ts and index.ts hold no style literal.

| Scope | Colour | Spacing | Radius | Font size | Shadow | z-index | Total |
|---|---|---|---|---|---|---|---|
| packages/kit-mui | 0 of 0 | 3 of 8 | 0 of 0 | 2 of 6 | 0 of 0 | 0 of 0 | 5 of 14 |
| packages/kit-mui/src/DensityTheme.tsx | 0 of 0 | 3 of 6 | 0 of 0 | 1 of 5 | 0 of 0 | 0 of 0 | 4 of 11 |
| packages/kit-mui/src/renderers.tsx | 0 of 0 | 0 of 2 | 0 of 0 | 1 of 1 | 0 of 0 | 0 of 0 | 1 of 3 |

## Decision list

1. 13px label text (2 uses: the compact `FormControlLabel` label, DensityTheme.tsx:56; the inline `InputLabel`, renderers.tsx:93). It is not a typography variant, so the tool finds no token for it, but it is one of the library's sizes: the installed `@mui/material` 9.6.0 sizes its small Button, Chip and ToggleButton with `theme.typography.pxToRem(13)`. So the clash with `docs/spec/11-theming.md:118` ("keeps that library's sizes") is only that the kit writes the number instead of deriving it. It also equals the HTML kit's `--fsh-font-size-xs` step, "compact or inline label" (`:125`). Neither line says why; the values came in with density (034f4ad, #124) and inline labels (78a1161, #130). The judge planned SNAP `typography.body2.fontSize`; `measure`: VISIBLE (distance 100, a 1px step). Default: none. Snap to `body2` and accept the visible change; keep 13px as MUI's small-control size (`pxToRem(13)`, which follows the host theme); or keep 13px for parity with the HTML kit and first say so in the spec (invariant 7).
2. `DensityTheme` writes MUI's default sizes as numbers instead of reading the theme: font sizes 14, 16 and 12 (DensityTheme.tsx:43, :56, :66; exact to `body2`, `body1`, `caption`) and the label margins -11 and 16 (:52), which equal MUI 9.6.0's own `FormControlLabel` margins. Inside a density boundary a host theme with other typography gets these numbers, while the spec says MUI's ThemeProvider owns the kit's tokens (`:21`) and density preserves the host's palette and variants (`:41`). The helper text's comfortable top margin is 4 (:66), where MUI's medium default is 3. Default: none; reading `theme.typography.*.fontSize` would keep a host's sizes, and changes nothing for a host on the defaults.
3. The 8px internal gap is written three ways: as theme spacing `gap: 1` (renderers.tsx:172, the repeater row; :219, the step navigation), as `px(8)` (:586, the button group) and as `'8px'` (:76, the inline-label column gap). The tool finds both literals exact to the 8px spacing unit. A host with another spacing unit moves the first two and not the last two. KIT-OBL-16 covers only lengths an author sets, not these. Default: none; pick theme spacing or fixed pixels for the kit's own gaps.
4. The remaining spacing literals (-11px, -6px, 4px, `lone`; 2px hairline; 0px) are the density margins in DensityTheme.tsx:52 and :66, MUI-relative by design (`:118`). That this entry counts sizes on a declared non-token scale as drift is the open rule question software-factory #68; not raised again here. Default: none.
5. The coverage check's ignored-share limit (the failure above). With 4 sweep hits, one legitimate non-style hint is 25%. The run kept the contract default because the entry sets none. Default: none; for the owner of the skill to decide whether a scope this small needs a minimum hit count or a stated limit. Proposed for a card on the skill's repository (software-factory), not on this one.

Not judged (`lone`, one use, no row): spacing -11px, -6px and 4px (decision 4).

KEEP decisions, for copying into `decisions.jsonl`: none.

## Top clusters

The per-line change list in the work folder holds 2 lines (judged values only).

| Cluster | Members (uses, status, distance) | First sites | Plan |
|---|---|---|---|
| font size 13px | 13px (2, lone) | DensityTheme.tsx:56, renderers.tsx:93 | SNAP `typography.body2.fontSize`, VISIBLE |

## Appendix

- Unresolved refs: none against the token set above. With no tokens (the comparison pass), all 6 refs are unresolved: `spacing` (4: renderers.tsx:83, :116, :172, :219), `text.primary` (:117), `background.default` (:118). Bad tokens: none.
- Unparsed: colour `safeStyleValue(str(props['background']))` (renderers.tsx:467); spacing `px(num(props['gap'], GAP))` (5: :121, :133, :162, :168, :213), `px(gap)` (:446), `px(num(props['padding'], 16))` (:466), `auto` (:115); radius `px(num(props['radius'], 0))` (:468). All but `auto` are document lengths with a kit fallback.
- Token uses: `spacing` 4, `text.primary` 1, `background.default` 1. No direct use found: `GAP`, `shape.borderRadius`, and the typography sizes, which the kit reaches through `variant` props that are not extracted as uses.
- z-index ladder: no token values and no literals. Mirrored variables: none.
- Dynamic patterns, emitting nothing: 7 in renderers.tsx (the inline-label grid tracks :74, the screen's max width :114, the grid's max width :452, text align :508, object fit :536, the image size :537 and :538). Component props that select a theme value (`variant`, `size`, `elevation={elevated ? 2 : 0}` at :485) and the compact-density gap fallback `props['gap'] = 12` (:890) are not style contexts the extractor reads.
- Ignored literals: 1 of 4 (non-style: the inline-label width hint, "Minimum 40px", definitions.ts:79).
- Exclusions: test files (`*.test.ts`, `*.test.tsx`), and the package's files outside `src/`. 5 files in scope, 36 occurrences; 20 token records (19 from MUI's defaults, `GAP`).
- Approval: the owner's standing instruction in chat to keep running upkeep entries with no spend limit; no per-run cap was set (R8 asks for one). Spend estimated at about 0.35 million tokens across the coordinator and the judge, labelled estimated.
