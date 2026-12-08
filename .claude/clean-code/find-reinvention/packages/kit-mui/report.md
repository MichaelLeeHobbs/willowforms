**This run failed its check: Coverage, at step 1 (`init`).** The parser counted 35 of the 36 callables the coverage pattern matched (0.9722, below the 0.9800 the check needs), so `init` stopped with exit 1 before the model preflight, and no later stage ran. The one short file is `packages/kit-mui/src/renderers.tsx` (parser 30, pattern 31). The line the parser does not count is `packages/kit-mui/src/renderers.tsx:883`, `function WithDefaults(input: NodeRendererProps)`, a named function expression returned inside the `muiKit.components.map(...)` callback: the inventory classes it as an anonymous callback and leaves it out of its count, while the line pattern matches `function`. In the whole-repo run the same shortfall was absorbed by the repo total (0.9982); a five-file package cannot absorb one line, and `init` accepts no `adjust` record for a known disagreement. Both are reported to the tool's maintainers. Fixing it would mean changing the tool or the package, which a run may not do, so the run stops here.

```
Reinvention audit: packages/kit-mui  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/find-reinvention/packages/kit-mui/   Work folder: a scratchpad folder outside the repo, not kept
Since last run: 0 files unchanged, 0 changed, 5 new (first run at package scope)
Coverage: 0.9722 over 5 files (0 adjusted)   FAIL
Rows: 35 (not tallied: finish did not run)   Excluded: 43 (29 callback, 13 test, 1 object-property)
Files described: not reached
Groups: not reached; unjudged: every group
Spend: 0 model-weighted tokens; no stage reached its model calls (estimate not made: init stopped before the describe plan)
Canaries: 0 of 0 planted   FAIL
Executed: not reached   Network off: not reached
Jobs implemented 2+ times: not measured (first run)
```

Approval: the owner's standing instruction in chat to keep running upkeep entries with no spend limit; caps were set per stage at three times each plan's estimate. No cap was needed: the run stopped before the first plan.

## Decision list

1. Coverage of a small package. One named function expression the parser does not count (`renderers.tsx:883` `WithDefaults`) fails a five-file package's coverage check, and `init` has no way to record it as a known disagreement.
   Default: wait for the tool fix (count named function expressions in the parser total, or let `init` take an `adjust` record), then run this entry on `packages/kit-mui` again. The package code needs no change.

The R12 check: no `settled.jsonl` exists in `.claude/clean-code/find-reinvention/`, and none of the whole-repo report's six decision items names a file in `packages/kit-mui`, so no settled decision applies to this scope.

Known findings in this package, already filed and not re-raised: #373 (the right-to-left cache layer in `FormDirection.tsx`), #382 (TextField multiline beside the TextArea node; both are `component` rows, which this entry never groups) and #366 (core's hand-written `isRecord` check; `renderers.tsx:826` writes it inline inside a callback, not as a row).

## Top 10 groups

None: grouping was not reached.

## Prevention

Nothing to draft: no decision about a copy was reached.
