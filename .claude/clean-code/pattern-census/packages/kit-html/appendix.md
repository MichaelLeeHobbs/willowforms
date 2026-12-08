# Pattern census appendix: packages/kit-html

Commit `56c96fcc6831eda08b7a3f9764a464f2d1e2a434`, definitions `68d841ad8bec72651822f980635e23a528a0f5f5fc066e9c1fbbdbf2cbe9e6e4`. Site, family, conduit, escape, audit and owner counts come from the bookkeeping tool's `close`, `census`, `audit` and `owners` output. The escape line lists come from the escape reader's answer, each line confirmed by the coordinator; the recordguard line matches the fixed lint probe (`lint-probe/probe.mjs` in the work folder).

## Families

| Job | Family | Sites | Owners | Off-pattern |
|---|---|---|---|---|
| kitprops | `render:str>str` | 42 | history: the sole committer, 100% | |
| kitprops | `render:num>num` | 19 | history: the sole committer, 100% | |
| kitprops | `render:bool>bool` | 15 | history: the sole committer, 100% | |
| kitprops | `handler:changed>changed` | 10 | history: the sole committer, 100% | |
| kitprops | `render:requiredProps>requiredProps` | 8 | history: the sole committer, 100% | |
| kitprops | `render:fillText>str` | 3 | history: the sole committer, 100% | |
| kitprops | `render:oneOf>oneOf` | 3 | history: the sole committer, 100% | yes |
| kitprops | `handler:onChange>onChange` | 2 | history: the sole committer, 100% | yes |
| kitprops | `other:str>str` | 1 | history: the sole committer, 100% | |
| safeurl | `render:backgroundImageStyle>backgroundImageStyle` | 7 | history: the sole committer, 100% | |
| safeurl | `render:safeHref>safeHref` | 2 | history: the sole committer, 100% | |
| safeurl | `render:safeImageSource>safeImageSource` | 2 | history: the sole committer, 100% | |
| evalcode, log, recordguard | none | 0 | | |

Every site is in `packages/kit-html/src/renderers.tsx`. `render:fillText>str` is `fillText(str(...))` at `:99`, `:117` and `:153`; the inner `str` calls are its 3 `same_as` hits. `other:str>str` is the `str` inside `boxBackground` at `:476`. Off-pattern is counted by `offpattern.mjs` in the work folder, which runs `census` on each family alone against its job's stated rules with scope cleared.

The repo has no CODEOWNERS file, so every owner comes from the last 12 months of history (`owners`: 114 sites, 114 by history, 0 unowned).

## Conduits

| Symbol | Job | Terminal | Source | Uses |
|---|---|---|---|---|
| `packages/kit-html/src/renderers.tsx#RadioContext.onSelect` | kitprops | changed | declared | 1 |
| `packages/kit-html/src/renderers.tsx#RadioGroupNode.onSelect` | kitprops | changed | declared | 0 |
| `packages/kit-html/src/renderers.tsx#boxBackground` | safeurl | backgroundImageStyle | declared | 1 |

All three come from the scope `.` run. `RadioGroupNode.onSelect` holds the `changed` call at `:704` and is called only through `RadioContext.onSelect` (`:761`), which is the site. `boxBackground` holds both `safeStyleValue` (`:476`) and `backgroundImageStyle` (`:477`); the conduit carries the second. `close` found no wrapper of its own.

## Escapes (round 1, confirmed)

| Stratum | File | Job | Lines |
|---|---|---|---|
| hit | `packages/kit-html/src/renderers.tsx` | kitprops | 46, 183, 504, 528, 537, 550, 606, 827, 829, 852 |
| hit | `packages/kit-html/src/renderers.tsx` | recordguard | 885 |

Each kitprops line reads an enumerated or number prop by hand instead of through a reader; each job is partial, so the file is reported and does not fail the run. Population: hit 1 file, read; nohit 2 files (`definitions.ts`, `index.ts`), read, no miss.

The reader also listed these, which were rejected:
- `renderers.tsx:27` (kitprops): the body of `oneOf`, which is itself a sink; its calls are the sites.
- `renderers.tsx:174` (kitprops): the body of `isLevel`; its one use, `:183`, is listed.

## Audit

Round 1 sampled 104 real sites (every family in full, `render:str>str` at its quota of 30): 104 labelled, 102 agree, 2 disagreements, 2 upheld.

| Site | Scanner | Reader | Ruling |
|---|---|---|---|
| `packages/kit-html/src/renderers.tsx:182:1:kitprops` | `other:str>str` | `render:str>str` | worker: `Heading` returns the element `createElement` builds, so it is a component |
| `packages/kit-html/src/renderers.tsx:186:2:kitprops` | `other:str>str` | `render:str>str` | worker: same function |

Fix: the scanner treats a returned `createElement` or `cloneElement` call as markup. The scanner cases passed again, and the rescan changed only those two sites' families. Round 2, with a new seed, sampled 102 real sites: 102 labelled, 102 agree, 0 upheld.

## Unresolved hits

None. `close` printed no `unresolved` record, and no disposition was written.
