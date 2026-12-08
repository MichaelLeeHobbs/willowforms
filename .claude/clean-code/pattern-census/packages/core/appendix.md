# Pattern census appendix: packages/core

Commit `56c96fcc6831eda08b7a3f9764a464f2d1e2a434`, definitions `2b525d4ba707a355df4afdc274c96dbb4e80ccf8cf3fe7898cc88014e88935f1`. Every count comes from the bookkeeping tool's `close`, `census`, `audit` and `owners` output.

## Families

| Job | Family | Sites | Files | Owners |
|---|---|---|---|---|
| evalcode | `other:host-evaluator>host-evaluator` | 5 | 3 | history: the sole committer, 100% |
| pattern | `other:re2js>re2js` | 1 | 1 | history: the sole committer, 100% |
| recordguard | `other:isRecord>isRecord` | 26 | 4 | history: the sole committer, 100% |
| safeurl | `other:safeHref>safeHref` | 1 | 1 | history: the sole committer, 100% |
| log | none | 0 | 0 | |

The repo has no CODEOWNERS file, so every owner comes from the last 12 months of history (`owners`: 33 sites, 33 by history, 0 unowned).

## Conduits

| Symbol | Job | Terminal | Source | Uses |
|---|---|---|---|---|
| `packages/core/src/validation.ts#isUrl` | safeurl | safeHref | declared | 1 |
| `packages/core/src/visibility.ts#runs` | evalcode | host-evaluator | declared | 1 |

Both were declared by the scope `.` run and confirmed by the owner then. They are reused here, not confirmed again at this run's gate. `close` found no wrapper of its own in core.

## Escapes (round 1, all confirmed)

Each is a hand-written copy of the `isRecord` check, so recordguard (partial) reports them and does not fail on them.

| Stratum | File | Lines |
|---|---|---|
| hit | `packages/core/src/validation.ts` | 175 |
| hit | `packages/core/src/schema.ts` | 235 |
| nohit | `packages/core/src/factory.ts` | 32 |
| nohit | `packages/core/src/language.ts` | 19 |
| nohit | `packages/core/src/rows.ts` | 81, 201, 249, 286, 409 |
| nohit | `packages/core/src/context.ts` | 57, 90, 186 |

Population: hit 6 files, all read; nohit 10 files, all read. The five opaque files are outside it. The readers left out checks that do not exclude arrays (`!node || typeof node !== 'object'`), which are not the same check.

## Audit

Round 1 sampled every real site (33): 33 labelled, 33 agree, 0 disagreements. The 5 canary sites were labelled in the same packets and checked in a separate `audit` run: 5 agree after one relabel. The first label of the alias canary (`not-a-site`, the reader could not see the barrel the file imports through) was dropped and a fresh reader relabelled it blind with both canary files.

## Unresolved hits

None. `close` printed no `unresolved` record, and no disposition was written.
