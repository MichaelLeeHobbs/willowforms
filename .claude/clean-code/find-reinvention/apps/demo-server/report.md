Decisions settled by the last run (R12): there is no `settled.jsonl` in `.claude/clean-code/find-reinvention/`, so the six items on the whole-repo report's decision list (commit ad265c3) are still open or settled without a record, for the owner to say which. None of them names a function in `apps/demo-server`.

```
Reinvention audit: apps/demo-server  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/find-reinvention/apps/demo-server/   Work folder: a scratchpad folder outside the repo
Since last run: first run (0 files unchanged, 0 changed, 1 new)
Coverage: 1.0000 over 1 files (0 adjusted)   PASS
Rows: 12 (12 utility; 11 private)   Excluded: 41 (24 test, 17 callback)
Files described: 1 done, 0 blocked
Groups: 0 judged on sonnet, 0 residual; unjudged: none
Spend: 112,415 of 246,969 model-weighted tokens (estimate 82,323)
Canaries: 4 of 4 behaved as planted   PASS
Executed: 0 of 0 top groups   Network off: yes
Jobs implemented 2+ times: 0 (last run: first run at this scope)
```

Approval: the owner's standing instruction in chat to keep running upkeep entries with no spend limit; caps were set per stage at three times each plan's estimate. The run cap above is the sum of those stage caps (describe 42,498, map 63,126, judge 141,345); spend was describe 28,405, map 4,989, judge 79,021, and group and runs spent nothing.

The judge tier is the repo's recorded one (`.claude/clean-code/find-reinvention/judge-tier.jsonl`, sonnet). The package is one source file of 12 functions, too few for JUDGE.md's calibration recipe in full: no group holds two real functions, so no calibration pair could come from the largest groups. The set is the superset pair, `index.ts:217` `deeperThan` against a written copy that fixes its limit at 64 (the copy is in `calibration.jsonl` only and never entered the inventory), and two pairs that share vocabulary but not the job: `readStore` and `writeStoreNow`, `storedDocument` and `storageFaults`. Sonnet passed it twice with no differences.

What the count covers: a package-scope run groups functions inside `apps/demo-server` only. A copy here of a helper from another package shows only in a whole-repo run. The whole-repo run at ad265c3 counted one such job for this package, G0055 (`fault`, SAME as core `malformed` in `packages/core/src/tree.ts`); `fault` is gone at this commit.

## Decision list

None. No job is implemented twice in `apps/demo-server`.

## Top 10 groups

None. Eleven functions hold eleven different job keys (mapped input domain plus output kind), one each, and `contextFor` maps to the no-input domain, which gets no job key. `group` formed no group holding two real functions.

## Groups 11 to 30

None.

## Prevention

No guard rule or lint entry to add: no decision item names a canonical function.

Catalog lines for CLAUDE.md: none. No function here is a candidate for "Shared helpers"; all but `stopper` are private to `src/index.ts`.

The cause: none found. CLAUDE.md tells contributors the opposite of keeping helpers local: "Search for an existing helper by what it does before writing one."

The appendix (domain mapping, per-key hits) is [appendix.md](appendix.md).
