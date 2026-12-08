# Pattern census appendix: packages/renderer

Commit `56c96fcc6831eda08b7a3f9764a464f2d1e2a434`, definitions `76cf3f2d866f723adbea94439b7db70a2457cc7e7602cecf1cd8c7c0f584311d`. Site, family, escape, audit and owner counts come from the bookkeeping tool's `close`, `census`, `audit` and `owners` output. The escape's line list comes from the escape reader's answer and matches the 8 reports of the fixed lint probe (`lint-probe/probe.mjs` in the work folder); the rejected items below are the reader's, each ruled by the coordinator.

## Families

| Job | Family | Sites | Files | Owners |
|---|---|---|---|---|
| evalcode | `render:host-evaluator>host-evaluator` | 4 | 1 | history: the sole committer, 100% |
| evalcode | `other:host-evaluator>host-evaluator` | 3 | 1 | history: the sole committer, 100% |
| safeurl | `render:styleSheetFor>styleSheetFor` | 1 | 1 | history: the sole committer, 100% |
| kitprops, log, recordguard | none | 0 | 0 | |

Sites by line, all in `packages/renderer/src/index.tsx`: `render:host-evaluator` at 505 (`isVisible`), 579 (`isRequired`), 580 (`itemLimits`) and 608 (`isVisible`); `other:host-evaluator` at 218 (`options.evaluate` in `resolveProp`), 677 (`isVisible` in `navigationFor`) and 825 (`runActions` in `dispatch`); `render:styleSheetFor` at 880.

The repo has no CODEOWNERS file, so every owner comes from the last 12 months of history (`owners`: 8 sites, 8 by history, 0 unowned).

## Conduits

None. No conduit was declared, and `close` found no wrapper of its own in the renderer.

## Escapes (round 1, confirmed)

| Stratum | File | Job | Lines |
|---|---|---|---|
| hit | `packages/renderer/src/index.tsx` | recordguard | 176, 202, 238, 258, 648, 775, 779, 816 |

Each line is a hand-written copy of the `isRecord` check, so recordguard (partial) reports the file and does not fail on it. Population: hit 1 file, read; nohit 0 files. `kit-props.ts` is opaque and outside it.

The reader also listed these places, which were rejected:
- `index.tsx:261` and `:511` (evalcode): calls of `resolveProp` and `resolveProps`. They resolve every kind of prop (static, translation, condition, computed); the evaluator call inside `resolveProp` is already a site at `:218`.
- `index.tsx:522` and `:529` (kitprops): `handleChange` and the event handlers are the renderer's own plumbing behind a kit's `onChange` and `events` props, not a kit reading a prop.

## Audit

Round 1 sampled every real site (8): 8 labelled, 7 agree, 1 disagreement, 0 upheld.

| Site | Scanner | Reader | Ruling |
|---|---|---|---|
| `packages/renderer/src/index.tsx:825:1:evalcode` | `other:host-evaluator>host-evaluator` | `render:host-evaluator>host-evaluator` | scanner: the call sits in the arrow `useCallback` binds to `dispatch`, which runs when a node event is dispatched, not while drawing |

## Unresolved hits

None. `close` printed no `unresolved` record, and no disposition was written.
