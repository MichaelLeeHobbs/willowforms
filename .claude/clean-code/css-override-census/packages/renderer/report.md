# CSS override census: packages/renderer

**Decisions the last run settled, with no record (R12).** The last run of this entry on main (scope `.`, commit 5d2d6dd, report .claude/clean-code/css-override-census/report.md) settled five decisions on 2026-11-25, and no `settled.jsonl` exists at the pinned commit. All five are still settled without a record, for the owner to say which. None of them touches this package: 1 (designer stacking), 3 (z tokens) and 5 (hot-spot rewrites) name only designer.css, kit-html.css and palettes.css; 2 (explicit dark theme) names the designer and kit-html stylesheets; 4 (library cascade layer) has no library-cause `!important` to act on here. The designer-scope run (PR 363, open) drafts the five `settled.jsonl` lines; this package-scope run writes none of them.

```
CSS override census: packages/renderer  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/css-override-census/packages/renderer/   Work folder: session scratchpad, outside the repo
Coverage: 1.0000 over 1 files (0 unparsed)   PASS
Rules: 2 (0 bad selectors)   Skipped: none   Unexpanded: 0 @extend, 0 @include
!important: 0 in 0 rules  by cause: a11y-print 0, inline-style 0, library 0, own-code 0, unknown 0, utility 0  (0 BLOCKED)
Library internals: 0 rules use 0 internal classes; 0 dead now
Deep chains: 0 rules with 4+ compounds   ID selectors: 0   Max specificity: 0,0,0
z-index: 0 distinct values in 0 uses; 0 layers needed; 0 named
Canaries: 6 of 6 behaved as planted   PASS
Since last run: first run at this scope; the whole-repo run (5d2d6dd, pass) is not comparable. Since it, no style source in the package changed: the diff's only changed lines that mention style are comments on the stylesheet's scope and nonce
Independence: one context ran every step, prefix judging and cause classification included. Approval: the owner's standing instruction in chat to keep running upkeep entries with no spend limit; no per-run cap was set (R8 asks for one). Spend about 150k tokens, estimated
```

**Extractor change, disclosed.** The inventory script reused from the earlier package runs decided a script file's scope partly from the walk's list. This run's copy records a file when its parser finds a style source (a `style` or `sx` attribute or property, a styled or `css` template, a style call), and adds a file the walk counted only for the case INVENTORY.md requires, a counted file with no CSS. The walk's marker list is unchanged.

Result: the renderer writes almost no CSS of its own, so there is nothing to remove. Its only style source is two inline `style` objects on the failure notices, `{ padding: 8, border: '1px dashed currentColor', opacity: 0.7 }` (packages/renderer/src/index.tsx:276, the missing-type notice, and :416, the failed-render notice). Neither has an `!important`, a `z-index` or a selector. The package depends on no UI library (packages/renderer/package.json: `@willowforms/core`, with React as a peer), so there is no library class to target.

## Decision list

1. Say whether the whole-repo run's five decisions above are settled or still open. Default: settled, as that report records each one decided on 2026-11-25; record them through PR 363, which drafts the lines. This run needs no other decision: the census found no `!important`, no z value and no library class in the package.

## Dead overrides

None. No selector uses a library's internal class, so there was no token to search for.

## Library internals by component

None. The census printed no `head` record: the two rules' only selector is the element itself (`*`), which carries no class.

## The z ladder

No z-index value in the package, so `verify --check layers` ran on an empty ladder: 0 values, 0 layers, 0 problems. No tokens are drafted.

## Cascade layers

Nothing to layer: 0 `library`-cause `!important`, and the package loads no library CSS.

## Hot spots and files

| Rank | Rule | Spec | Rewrite, and what it stops needing to beat |
|---|---|---|---|
| 1 | index.tsx:276 inline `style` on the missing-type notice | 0,0,0 | keep: an inline style has no selector to rewrite |
| 2 | index.tsx:416 inline `style` on the failed-render notice | 0,0,0 | keep: the same object as rank 1 |

The census printed 2 `hot` records, one per rule. No file holds a flagged rule (`filestat` printed none), so the file table is empty.

## What this run did not see

- Document CSS is data and is not counted. The renderer writes one `<style>` element (index.tsx:895) holding `styleSheetFor(document.root, { device, scope })` (index.tsx:880; packages/core/src/css.ts:108), one rule per node with `css`, selected by `[data-fs-scope="…"][data-fs-key="…"]` (css.ts:99). The declarations pass `safeDeclarations` (css.ts:49), whose refusals (css.ts:31, docs/spec/01-document-model.md:149) do not include `!`, so an author's `!important` or `z-index` reaches that sheet as the spec allows. A text search of index.tsx and kit-props.ts found no `important`, `z-index` or `zIndex` anywhere, comments included.
- Out of scope: 3 unit test files (density.test.tsx, kit-props.test.ts, renderer.test.tsx). The walk's `styled` hit in renderer.test.tsx is a fixture function named `styled` (renderer.test.tsx:195, :2398), not CSS-in-JS. kit-props.ts holds no marker and no style source.
- The coverage walk's marker list has `style={{` and not a conditional `style={...}` (software-factory #67). It did not bite here: index.tsx has no other `style=` attribute. The parser stage's file list is the union of the files whose style sources it found and the files the walk counted, because INVENTORY.md "Coverage count" requires a counted file with no CSS to be a `file` record. Coverage can therefore still fail on `extra`, but not on `missing`. Here 0 files came only from the walk (`recordedOnlyBecauseCounted` was empty): the parser found style sources in the one counted file.
