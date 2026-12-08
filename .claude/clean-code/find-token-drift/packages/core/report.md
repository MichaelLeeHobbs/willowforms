# Token drift audit: packages/core

**This run failed: the Canaries check.** Check item 9 (the palette canary judged KEEP `palette`) could not run blind, and by R9 a check that could not run has failed. The other checks passed. Cause and a proposed decision are under "Decision for the owner" below.

**Decisions the last run left open (R12).** This is the first run at this scope. The last run that measured `packages/core` was the whole-repo run (commit 96c2895, 2026-11-25), whose catalog has no `settled.jsonl`, so every item of its decision list (1 to 9) is still open or was settled without a record; the owner says which. None of those items touches `packages/core`: that run's Per scope table says `packages/core` has no drift uses, and this run agrees (0 of 0). Its items are carried by the package runs that own them. The `packages/designer`, `packages/kit-html`, `packages/kit-mui` and `apps/playground` runs are on open branches, not part of the pinned commit.

```
Token drift audit: packages/core  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/find-token-drift/packages/core/   Work folder: session scratchpad, outside the repo
Since last run: first run at this scope
Syntaxes: inline-style, media-string; lexed: none   Root: 16px (assumed)
Surfaces: assumed white and black
Coverage: 1.0000 of 6 literals (0.0000 ignored)   PASS   Tripwire: PASS
Canaries: 16 of 17   FAIL (verify --check canaries passed 17 of 17; item 9 is counted failed because it could not run blind: the real batch was empty, so the judge saw only the palette cluster, under canary-named files and tokens, and named it as the palette canary. The first canary file held a palette helper with a `?? '#1f9d55'` fallback outside any style context, which coverage reported as a gap; the helper was removed and the canary run repeated with the expect list unchanged.)
Drifted values: 0
Judged: 0 clusters, 0.0000 of drifted uses (0 of 0); rejected plan rows: 0
```

**What `packages/core` holds.** Core is the document model and has no stylesheet, no token and no theme. The sweep finds 6 literals in 21 source files, and every one is an occurrence with category `other`, outside the six categories this entry clusters:

- `background.ts:72` and `:74`: the readability overlays `rgb(255 255 255 / 70%)` (Light) and `rgb(0 0 0 / 60%)` (Dark), inside `backgroundImageStyle`, which returns a React inline style object. They are colours, but the property is `background-image` (a `linear-gradient` over the image), which the property table does not list as a colour property. The overlay set is declared by `CONF-STYLE-15` (`docs/srs/configuring.md:128`, Accepted) and `docs/spec/03-components.md:99`; neither states the two values. `packages/kit-html/src/renderers.tsx` spreads the function's output (:35, :52, :80, :136); no other package writes these values.
- `css.ts:25` to `:27`: the three breakpoints of `DEVICE_QUERY` (767px, 768px and 1023px, 1024px), media-query lengths (`@media`, category `other`). This is the one declaration of the breakpoints: `styleSheetFor` (`css.ts:137`) and the package index (`index.ts:55`) read it, and no other non-test source in `packages` or `apps` writes these widths.

So every category's `cluster` summary is zero, there is nothing to judge, and no decision follows. This matches the whole-repo run's row for `packages/core`.

How to read the counts: zero, hairline, relative, full and local values would be in use but not drift; there are none. `Drifted values` counts `snap`, `near` and `cluster` only.

Process: the tool built for the earlier runs of this entry was reused after passing all 58 current fixtures; the extractors were the `apps/playground` run's, with the scope narrowed to `^packages/core/` (TypeScript 6.0.3). The judge ran in a separate fresh context on the same model. The coordinator wrote the canary file and the item 5 plan row.

**Decision for the owner (cause of the failure).** Two things let the judge recognise the canary. First, this run named the canary files `canary.css`, `canary-series.ts`, `canary-background.ts` and `canary-query.ts`; SYNTAXES.md requires only the token names to start with `canary-`, and R7 asks for files that look native, so the file names were this run's error. Second, JUDGE.md has the palette canary judged with the real batch, and a scope with no value in the six categories has no real batch to hide it in. Proposed, for the skill's repository (software-factory), not this one: when the real batch is empty, the entry either judges the palette canary beside clusters borrowed from a scope that has them, or records item 9 as unable to run with the run's result stated for that case. Default: none; the owner picks.

## Headline

Greys: 0 values in use (0 uses, 0.0000 literal share); the package defines 0 neutral token values; 0 are exact or within an imperceptible distance of a token. After the CONFIRMED snaps: 0.

Colours: 0 values in use and no theme scale; the largest 0 clusters cover 0.0000 of uses. The two overlay colours are category `other` (above).

Spacing, radius, font size, shadow and z-index: 0 values in use and no theme scale in each; there are no leaders, so no scale is proposed.

## Per scope

From the tool's `scope` records.

| Scope | Colour | Spacing | Radius | Font size | Shadow | z-index | Total |
|---|---|---|---|---|---|---|---|
| packages/core | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 |

## Decision list

None. No value in the six categories is in use, so no cluster was judged, no plan row was written and no SNAP was measured.

KEEP decisions: none.

## Top clusters

None. The per-line change list in the work folder (`real/res/change-list.jsonl`) is empty.

## Appendix

- Unresolved refs: none. Token uses: none.
- Bad tokens: none.
- Unparsed: none in the six categories.
- z-index ladder: no token values and no literals.
- Mirrored variables: none (no token).
- Dynamic patterns, emitting nothing: 3, all in `backgroundImageStyle`: the gradient-and-URL template (`background.ts:78`, two parts) and the checked position (`:86`). The overlay colours they interpolate are counted at `:72` and `:74`.
- Occurrences with category `other`: 6 (2 `background-image` colours, 4 `@media` lengths), listed above.
- Ignored literals: 0 of 6.
- Exclusions: test files (`*.test.ts`), and files with no style syntax (`README.md`, `LICENSE`, `package.json`, `tsconfig.json`). 21 files in scope, 6 occurrences, 0 token records.
- Approval: the owner's standing instruction in chat to keep running upkeep entries, with no spend limit and no per-run cap. Spend estimated at about 0.25 million tokens across the coordinator and the judge, labelled estimated.
