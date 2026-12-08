**R12: one earlier decision has no record.** Item 6 of the whole-repo report (`.claude/clean-code/find-reinvention/report.md`, run at ad265c3), "A function and its own wrapper counted as a job", includes G0079: `packages/kit-html/src/renderers.tsx` `boxBackground` and the core `backgroundImageStyle` it calls. There is no `settled.jsonl`, so the item is either still open or was settled without a record. The owner should say which. Core is outside this package's scope, so this run neither sees G0079 nor counts it.

```
Reinvention audit: packages/kit-html  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/find-reinvention/packages/kit-html/   Work folder: a scratchpad folder outside the repo, not kept
Since last run: first run
Coverage: 1.0000 over 3 files (0 adjusted)   PASS
Rows: 30 (26 component, 4 utility; 30 private)   Excluded: 31 (26 callback, 4 object-property, 1 test)
Files described: 1 done, 0 blocked
Groups: 0 judged on sonnet, 0 residual; unjudged: none
Spend: 128,853 of 308,490 model-weighted tokens (estimate 102,830)
Canaries: 4 of 4 behaved as planted   PASS
Executed: 0 of 0 top groups   Network off: yes
Jobs implemented 2+ times: 0 (first run)
```

Approval: the owner's standing instruction in chat to keep running upkeep entries with no spend limit; caps were set per stage at three times each plan's estimate (describe 38,157, map 61,854, judge 208,479; the run cap above is their sum). Spend by stage: describe 27,357, map 5,337, judge 96,159 (calibration twice on sonnet plus one judging call), runs and finish 0. The judge tier is the repo's recorded `sonnet` (`.claude/clean-code/find-reinvention/judge-tier.jsonl`).

Side-by-side runs used bare Node 26 with the permission model (`--permission --allow-fs-read=*`, which refuses sockets), members copied into the work folder and renamed, never imported from the repo. The zone probe formatted 2026-03-08T07:30:00Z as 3:30:00 AM in America/New_York and 7:30:00 AM in UTC, so the switch took effect; locale en-US. Only canary pairs ran, since no real group exists.

## Result

The package has four describable functions, all private utilities in `packages/kit-html/src/renderers.tsx`, and no two do the same job:

- `:26 oneOf` normalises a candidate option value against an allowed list, with a fallback (domain D0002, option value -> text).
- `:173 isLevel` checks a heading tag name (D0003 -> boolean).
- `:177 Heading` renders a heading (D0003 -> markup; inventoried as a utility because it calls `createElement` rather than returning JSX).
- `:475 boxBackground` builds a box's background style (D0001 -> record).

The other 26 rows are components, which this entry never groups (find-component-reinvention covers them). `definitions.ts` holds its callables as object-literal properties, excluded by rule.

## Decision list

None: no job is implemented twice inside this package.

## Scope notes

A package-scope run compares only functions inside the package. Two cross-package findings touch this package and are already tracked; this run does not re-raise them:

- `oneOf` is a private prop reader beside the renderer's shared readers (`str`, `num`, `bool`): the pattern-census record for kit-html, PR #371.
- `renderers.tsx:885` writes the record check (`item !== null && typeof item === 'object' && !Array.isArray(item)`) inline, an expression this inventory has no row for: the isRecord work, #366.
## Prevention

Nothing to settle, so no guard rule or catalog line is drafted. The union lines for `judgments.jsonl` and `files.jsonl` are already in `.gitattributes` (`init` reported `union: present`).

The appendix ([appendix.md](appendix.md)) holds the canary-free domain mapping and the empty judged, closed and draft lists.
