# Token drift audit: packages/renderer

**This run failed its Check.** Check item 9 (the palette canary) could not run blind: the judge brief left root B unexplained, and the judge recognised the canary cluster in its notes ("rows only because this is the canary cluster"). By R9 a check that could not run has failed, so the Canaries line reads 16 of 17. Every other check passed and the counts below are the tool's, but no finding of this run goes on a card without saying the run failed.

**Decisions the last run left open (R12).** This is the first run at this scope. The last run that measured the renderer was the whole-repo run (commit 96c2895, 2026-11-25), whose catalog has no `settled.jsonl`, so every item of its decision list is still open or was settled without a record; the owner says which. Its one item that touches the renderer is 3 (a spacing scale), which said "the renderer's fallbacks (index.tsx:251, :322) ... should stay literal"; those two sites are now index.tsx:276 and :416, unchanged in value. At 56c96fc, `docs/spec/11-theming.md:140` declares the spacing steps and says they "are not tokens", and `:118` limits the scales to the two published stylesheets, which the renderer is not. The `packages/designer`, `packages/kit-html`, `packages/kit-mui` and `apps/playground` runs are on open branches, not part of the pinned commit, and wrote no `settled.jsonl`.

```
Token drift audit: packages/renderer  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/find-token-drift/packages/renderer/   Work folder: session scratchpad, outside the repo
Since last run: first run at this scope
Syntaxes: inline-style; lexed: none   Root: 16px (assumed)
Surfaces: assumed white and black
Coverage: 1.0000 of 2 literals (0.0000 ignored)   PASS   Tripwire: PASS
Canaries: 16 of 17   FAIL (item 9 could not run blind; canary tokens as CSS custom properties, uses as inline style)
Drifted values: 0
Judged: 1 clusters, 2 of 2 drifted uses (share by work-folder script, not the tool); rejected plan rows: 0
```

**What the renderer holds.** The renderer ships no stylesheet and declares no tokens: a kit draws every component, and the one `<style>` element it writes (index.tsx:895) carries the document's own stylesheet from core's `styleSheetFor`, which is document data, not renderer style. Its only style values are one inline object written twice, `{ padding: 8, border: '1px dashed currentColor', opacity: 0.7 }`, on the built-in box for a type the kit lacks (`MissingType`, index.tsx:276, the box `docs/spec/12-api.md:336` describes) and on the error boundary's box for a node that threw (index.tsx:416). That gives 6 occurrences: `8px` padding twice (spacing), `1px` border width twice (`other`), and `currentColor` border colour twice, which the tool reports as unparsed (it is a keyword that follows the text colour, not a colour value). `opacity` and `dashed` are not colour or length literals. `kit-props.ts` holds no style value.

How this run relates to the earlier ones. Its `Drifted values` (0) is comparable with the whole-repo run's `packages/renderer` row, 2 of 2 drifted of literal uses (spacing 2 of 2): this run measures the same 2 spacing uses against the same (empty) token set and gets 2 of 2 again. The whole-repo run's `Drifted values` of 10 counted the whole repo and is not comparable. The tool built for the earlier runs was reused after passing all 58 current fixtures, and the playground run's extractors were reused with only the scope changed (TypeScript 6.0.3, PostCSS 8.5.34, parse5 8.1.1).

How to read the counts: `Drifted values` counts `snap`, `near` and `cluster` only, and there are none: the one spacing value, 8px, has no token and no neighbour, so its status is `lone`. The Judged line and Per scope count `lone` values as drifted uses, as the earlier runs did. The tool prints no judged share: the Judged line's 2 of 2 is a count over the tool's `value` records by the work-folder script `run/cluster.mjs` (uses of the top 15 clusters per category, against all drifted and `lone` uses), not tool output. Coverage and literal shares are the tool's.

Supplementary pass, not the headline: with the spec's spacing steps (`docs/spec/11-theming.md:140`) read as token records, the tool finds 8px `exact` to the 8px step (2 uses). So the renderer's one spacing value already sits on the repo's declared scale, though the spec does not apply that scale to the renderer.

Process: the extractors were the reused scripts (no model); the judge ran in a separate fresh context on the same model; the coordinator ran the tool.

## Headline

Greys: 0 values in use (0 uses); no theme. After the CONFIRMED snaps: 0 (the measure summary has no neutral row).

Colours: 0 values in use (0 uses, 0.0000 literal share); no token values. 2 uses are unparsed, the `currentColor` border of the two notice boxes. After the CONFIRMED snaps: 0.

Spacing: 1 value in use and no theme scale; the largest 1 cluster covers all 2 uses: 8px (index.tsx:276, :416). It is not listed as a proposed scale: the spec already declares the spacing steps and keeps them out of tokens (`docs/spec/11-theming.md:140`), and 8px is one of them.

Radius, font size, shadow and z-index: 0 values in use, no token values.

## Per scope

Drifted uses of literal uses, from the tool's `scope` records.

| Scope | Colour | Spacing | Radius | Font size | Shadow | z-index | Total |
|---|---|---|---|---|---|---|---|
| packages/renderer | 0 of 0 | 2 of 2 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 | 2 of 2 |
| packages/renderer/src/index.tsx | 0 of 0 | 2 of 2 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 | 2 of 2 |
| packages/renderer/src/kit-props.ts | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 |

## Decision list

1. The notice boxes' 8px padding (2 uses, index.tsx:276 and :416, `lone`, no token). Both sites play one role, the padding of a box the renderer draws when no kit renderer applies. The judge planned KEEP and said no listed intent fits: it wrote `local-layer`, which the vocabulary defines for a z-index, as the nearest stretch; SNAP is impossible with no tokens, and NEW would contradict the spec's "not tokens" (`docs/spec/11-theming.md:140`). `measure`: NONE (KEEP is not measured). Default: none; keep the literal, which is what the whole-repo run's item 3 already said. That this entry has no row for a size on a declared non-token scale is the open rule question software-factory #68; not raised again here.

KEEP decisions, for copying into `decisions.jsonl`: none. The judge's KEEP row for 8px names an intent that does not fit; copying it would record the wrong reason.

Parked, not a token question: index.tsx:276 and :416 repeat the same inline style object. One shared constant would keep the two boxes alike. Left for the owner; it changes no value.

## Top clusters

The per-line change list in the work folder holds 2 lines (judged values only).

| Cluster | Members (uses, status, distance) | First sites | Plan |
|---|---|---|---|
| spacing 8px | 8px (2, lone) | index.tsx:276, index.tsx:416 | KEEP (intent does not fit; decision 1) |

## Appendix

- Unresolved refs: none. Bad tokens: none. Token uses: none.
- Unparsed: colour `currentColor` (2: index.tsx:276, :416).
- z-index ladder: no token values and no literals. Mirrored variables: none.
- Dynamic patterns, emitting nothing: none in style contexts. The `<style>` element at index.tsx:895 holds the document's generated stylesheet, which is document data.
- Ignored literals: 0 of 2.
- Exclusions: test files (`*.test.ts`, `*.test.tsx`: `density.test.tsx`, `kit-props.test.ts`, `renderer.test.tsx`), and the package's files outside `src/` (package.json, tsconfig.json, README.md, LICENSE). 2 files in scope, 6 occurrences, 0 token records.
- Small scope: the coverage check passed on 2 sweep hits. The ignored-share limit the kit-mui run raised for a scope this small (its decision 5) did not bite here, because nothing was ignored.
- Approval: the owner's standing instruction in chat to keep running upkeep entries, with no spend limit and no per-run cap. Spend estimated at about 0.35 million tokens across the coordinator and the judge, labelled estimated.
