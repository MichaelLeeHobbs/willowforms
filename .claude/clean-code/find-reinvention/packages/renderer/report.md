**This run failed its check: Executed.** The one counted group, G0005, has no pair that can run: its only member besides the anchor, `write`, is an inner closure of `contextWith`, which RUN.md marks BLOCKED, so `finish` reports that none of the top groups ran although the anchor is runnable. The anchor was run alone on 8 inputs in both zones (below). Whether a group whose only runnable member is its own anchor should count as runnable is a decision for the owner, and is reported to the tool's maintainers as a proposed rule change.

R12: the whole-repo run's decision list (at ad265c3) has no `settled.jsonl` line for its renderer items, so both are still open or settled without a record, for the owner to say which: item 1, G0039 (`childrenOf` against core `childNodesOf`, tracked as #383), and item 6, G0014 (`contextWith` and its closure `write`, G0005 here).

```
Reinvention audit: packages/renderer  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/find-reinvention/packages/renderer/   Work folder: a scratchpad folder outside the repo, not kept
Since last run: first run (0 unchanged, 0 changed, 2 new)
Coverage: 1.0000 over 2 files (0 adjusted)   PASS
Rows: 34 (21 utility, 6 component, 2 framework-bound, 2 method, 2 override, 1 handler; 22 private)   Excluded: 106 (75 test, 29 callback, 2 object-property)
Files described: 2 done, 0 blocked
Groups: 4 judged on sonnet, 0 residual; unjudged: none
Spend: 204,566 of 498,384 model-weighted tokens (estimate 134,040)
Canaries: 4 of 4 behaved as planted   PASS
Executed: 0 of 1 top groups   Network off: yes
Jobs implemented 2+ times: 1 (first run)
```

Approval: the owner's standing instruction in chat to keep running upkeep entries with no spend limit; caps were set per stage at three times each plan's estimate, and the header's 498,384 is the sum of every cap set (describe 77,868, then 24,066 and 72,198 on its reruns; map 66,153; judge 258,099). Spend by stage: describe 77,211 (three calls; it stopped at its cap twice with one row left and was rerun with a raised cap), map 7,068, judge 120,287 (including calibration on sonnet), group and runs 0. The judge tier, sonnet, is the repository's recorded tier.

This is the first run at package scope. The whole-repo run's G0014 is the same `contextWith` and `write` pair, with the same content hashes and the same VARIANT verdict; its G0039 crosses packages, so a renderer-only run cannot see it. Hand-written record checks in `index.tsx` are expressions, not functions, so the tool does not list them; issues #357 and #366 track the shared-helper gaps.

## Decision list

1. Path write into the form context (G0005). `packages/renderer/src/index.tsx:636` `contextWith` (private, 0 importers) checks every path segment with `keyProblem` and then calls its inner `write(current, 0)`; `write` (inner, 0 importers) is that recursion step and checks nothing. Run on the anchor: `''`, `'a..b'` and `'__proto__.x'` give undefined, and a null path throws TypeError (reading 'split'); `write` was not run (closure).
   Default: accept as one job, bucket `accepted`, reason "write is contextWith's own recursion step"; the draft line is in the appendix.

## Top 10 groups

The one group the `runs` stage planned. Runs used the bare Node runtime with copied members, network off by the permission model, locale en-US, in America/New_York and UTC; the zone probe formatted 2026-03-08T07:30:00Z as 3:30 AM and 7:30 AM, so the switch took effect. Every run cell was identical in both zones.

```
G0005  context value -> record   2 members: 1 VARIANT (2 real)
  members:  packages/renderer/src/index.tsx:636 contextWith  private  0 importers  [canonical: judge's anchor]
            packages/renderer/src/index.tsx:644 write        inner    0 importers  (closure inside contextWith; BLOCKED)
  input                                 contextWith                                  write
  undefined, 'a.b', 1                   {"a":{"b":1}}  run                           {a:{b:1}}  predicted
  {x:2}, 'a', 1                         {"x":2,"a":1}  run                           {x:2,a:1}  predicted
  {a:5}, 'a.b', 2 (primitive between)   {"a":{"b":2}}  run                           not run
  {a:[1]}, 'a.b', 2 (array between)     {"a":{"b":2}}  run                           not run
  path ''                               undefined  run                               1  predicted
  path 'a..b'                           undefined  run                               {a:1}  predicted
  path '__proto__.x'                    undefined  run                               not run
  path null                             throws TypeError (reading 'split')  run      not run
  if merged: no run cells for write, so no "if merged" line; write is contextWith's own recursion step.
```

## Groups 11 to 30

None: the run counted one job.

## Prevention

No guard rule for item 1: its canonical already holds the other copy as its closure, and a rule on the name `write` would refuse every unrelated `write`. If the owner accepts the group, the `accepted.jsonl` line is the record, and `settled.jsonl` gets the reason "no rule: the copy is the canonical function's own closure".

Draft catalog lines for CLAUDE.md "Shared helpers": none. The package's listed helpers (`str`, `num`, `bool`, `changed`, `requiredProps`) were each described, and none was grouped with another real function in the renderer.

The cause: none found. CLAUDE.md says "Search for an existing helper by what it does before writing one."

The appendix (every judged group and its predicted table, the draft accepted.jsonl line, per-key hits, the domain mapping) is [appendix.md](appendix.md).
