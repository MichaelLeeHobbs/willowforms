# Pattern census appendix: apps/demo-server

Commit `56c96fcc6831eda08b7a3f9764a464f2d1e2a434`, definitions `21cba64a40a15d03faa65382458885f6d965c74ee06c393bc3dae0824ce02021`. Every count below is copied from `close`, `census`, `audit` or `owners` output. Owners are from version-control history (no CODEOWNERS file); every site resolves to the sole committer.

## Families

| Job | Family | Sites | Off-pattern | Owners (history) |
|---|---|---|---|---|
| context | `server:contextValues>contextValues` | 1 | no | history: the sole committer, 1 of 1 |
| context | `server:missingContext>missingContext` | 1 | no | history: the sole committer, 1 of 1 |
| docload | `other:loadDocument>loadDocument` | 1 | no | history: the sole committer, 1 of 1 |
| docload | `other:storageFaults>storageFaults` | 1 | no | history: the sole committer, 1 of 1 |
| docload | `server:loadDocument>loadDocument` | 1 | no | history: the sole committer, 1 of 1 |
| evalcode | `server:evaluatorKeys>evaluatorKeys` | 1 | no | history: the sole committer, 1 of 1 |
| log | `module:console.log>console.log` | 1 | no | history: the sole committer, 1 of 1 |
| log | `other:console.log>console.log` | 1 | no | history: the sole committer, 1 of 1 |
| subvalidate | `server:submittedAcross>submittedAcross` | 1 | no | history: the sole committer, 1 of 1 |
| subvalidate | `server:validateAcross>validateAcross` | 1 | no | history: the sole committer, 1 of 1 |

The sites, all in `apps/demo-server/src/index.ts`:

- `:114` (call 1 on the line): docload, `other:loadDocument>loadDocument`
- `:115` (call 1 on the line): docload, `other:storageFaults>storageFaults`
- `:259` (call 1 on the line): docload, `server:loadDocument>loadDocument`
- `:319` (call 1 on the line): context, `server:contextValues>contextValues`
- `:338` (call 3 on the line): context, `server:missingContext>missingContext`
- `:347` (call 1 on the line): evalcode, `server:evaluatorKeys>evaluatorKeys`
- `:368` (call 1 on the line): subvalidate, `server:validateAcross>validateAcross`
- `:372` (call 1 on the line): subvalidate, `server:submittedAcross>submittedAcross`
- `:384` (call 1 on the line): log, `other:console.log>console.log`
- `:396` (call 1 on the line): log, `module:console.log>console.log`

## Jobs

| Job | Grade | Sites | Blocked | Files | Escapes | Bound | State |
|---|---|---|---|---|---|---|---|
| context | partial | 2 | 0 | 1 | 1 | 10 | ok |
| docload | partial | 3 | 0 | 1 | 1 | 15 | ok |
| evalcode | partial | 1 | 0 | 1 | 0 | 3 | ok |
| log | closed | 2 | 0 | 1 | 0 | 6 | ok |
| subvalidate | partial | 2 | 0 | 1 | 0 | 6 | ok |

`close` counts per job (sites, same_as, inside conduits, blocked):

- context: 2, 0, 0, 0
- docload: 3, 0, 0, 0
- evalcode: 1, 0, 0, 0
- log: 2, 0, 0, 0
- subvalidate: 2, 0, 0, 0
- summary: 121 calls, 0 references, 1 unresolved, 0 opaque, 10 hits, 10 sites, 0 blocked, 1 not a site, 0 problems

## Conventions

| Rule | Status | In scope | Conforming | Low | High | Withheld |
|---|---|---|---|---|---|---|
| context-1 | stated | 2 | 1 | 0.0833 | 0.9166 | range |
| context-2 | stated | 2 | 0 | 0.0000 | 0.8333 | stale |
| context-3 | stated | 2 | 1 | 0.0833 | 0.9166 | range |
| context-4 | vague | 2 | 0 | 0.0000 | 0.8333 | vague |
| context-5 | vague | 2 | 0 | 0.0000 | 0.8333 | vague |
| context-6 | vague | 2 | 0 | 0.0000 | 0.8333 | vague |
| docload-1 | stated | 3 | 2 | 0.1111 | 0.9444 | range |
| docload-2 | vague | 3 | 0 | 0.0000 | 0.8333 | vague |
| docload-3 | stated | 3 | 2 | 0.1111 | 0.9444 | range |
| docload-4 | stated | 3 | 2 | 0.1111 | 0.9444 | range |
| docload-5 | vague | 3 | 0 | 0.0000 | 0.8333 | vague |
| docload-6 | stated | 3 | 2 | 0.1111 | 0.9444 | range |
| docload-7 | stated | 3 | 3 | 0.1666 | 1.0000 | range |
| docload-8 | vague | 3 | 0 | 0.0000 | 0.8333 | vague |
| evalcode-1 | stated | 1 | 1 | 0.2500 | 1.0000 | range |
| evalcode-2 | stated | 1 | 0 | 0.0000 | 0.7500 | stale |
| evalcode-3 | stated | 1 | 1 | 0.2500 | 1.0000 | range |
| evalcode-4 | stated | 1 | 0 | 0.0000 | 0.7500 | stale |
| evalcode-5 | stated | 1 | 0 | 0.0000 | 0.7500 | stale |
| evalcode-6 | stated | 1 | 1 | 0.2500 | 1.0000 | range |
| evalcode-7 | stated | 1 | 0 | 0.0000 | 0.7500 | stale |
| evalcode-8 | stated | 1 | 1 | 0.2500 | 1.0000 | range |
| log-1 | stated | 2 | 2 | 0.2500 | 1.0000 | range |
| subvalidate-1 | stated | 2 | 2 | 0.2500 | 1.0000 | range |
| subvalidate-2 | stated | 2 | 2 | 0.2500 | 1.0000 | range |
| subvalidate-3 | stated | 2 | 1 | 0.1250 | 0.8750 | range |
| subvalidate-4 | vague | 2 | 0 | 0.0000 | 0.7500 | vague |
| subvalidate-5 | vague | 2 | 0 | 0.0000 | 0.7500 | vague |

## Conduits

None. No conduit was declared, and `close` found no wrapper of the shape it adopts: `storedDocument` returns a field of `loadDocument`'s result rather than the result, so its two callers (`held` and the listing route) are not sites, and its own `loadDocument` and `storageFaults` calls are.

## Escapes (round 1)

- context, stratum hit: `apps/demo-server/src/index.ts`
- docload, stratum hit: `apps/demo-server/src/index.ts`

The escape population is the one source file, and it was read whole. A second fresh reader, on the strongest model, ruled each line the escape reader listed against the file at the pinned commit. Confirmed:

- `:269` (docload): the PUT route refuses a loaded document whose `id` differs from the URL's, a storage rule written by hand beside `storageFaults` (decision 4).
- `:301` (context): `contextFor` builds the host context every validation scope receives.
- `:322` (context): the steps `contextValues` returned are compared with `MAX_CONTEXT_VALUES` by hand, and the route answers 500.
- `:334` (context): each step's scope context is built by hand from the host context and the step.

Not confirmed: `:108` (the definition of `storageFaults`, whose call at `:115` is a site), `:335` (the other branch of the scope expression at `:333-335`, passing the base context unchanged) and `:363` (a request-body shape gate that judges no answer against the form).

One escape record per job and file, as MEASURE.md writes them. Both jobs are partial and the misses are hand-written code with no sink or call shape to add, and the only file was already read, so there was no second round.

## Audit

`audit` on the real sites: 10 sampled, 10 labelled, 10 agree, 0 disagree, 0 upheld, 0 missing, pass true. No ruling was needed.

## Unresolved hits

`close` reported 1 unresolved record and 0 blocked. `apps/demo-server/src/index.ts:26:1` (the `PORT` reader, matched by the log net's `error(`) was ruled not a site by a fresh reader; its disposition is in `dispositions.jsonl`.

