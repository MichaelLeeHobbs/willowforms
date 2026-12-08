# Pattern census appendix: packages/kit-mui

Commit `56c96fcc6831eda08b7a3f9764a464f2d1e2a434`, definitions `f5f622ab760c4aa5299d65b91ff21849072569ca4537c271ca7b459cef081a50`. Every count below is copied from `close`, `census`, `audit` or `owners` output. Owners are from version-control history (no CODEOWNERS file); every site resolves to the sole committer.

## Families

| Job | Family | Sites | Off-pattern | Owners (history) |
|---|---|---|---|---|
| kitprops | `render:str>str` | 43 | no | history: 43 sites |
| kitprops | `render:num>num` | 18 | no | history: 18 sites |
| kitprops | `render:bool>bool` | 14 | no | history: 14 sites |
| kitprops | `handler:changed>changed` | 8 | no | history: 8 sites |
| kitprops | `render:requiredProps>requiredProps` | 7 | no | history: 7 sites |
| kitprops | `render:fillText>str` | 3 | no | history: 3 sites |
| kitprops | `handler:onChange>onChange` | 2 | yes | history: 2 sites |
| kitprops | `other:str>str` | 2 | no | history: 2 sites |
| kitprops | `other:bool>bool` | 1 | no | history: 1 sites |
| kitprops | `other:num>num` | 1 | no | history: 1 sites |
| kitprops | `other:requiredProps>requiredProps` | 1 | no | history: 1 sites |
| safeurl | `render:backgroundImageStyle>backgroundImageStyle` | 7 | no | history: 7 sites |
| safeurl | `render:safeHref>safeHref` | 2 | no | history: 2 sites |
| safeurl | `render:safeImageSource>safeImageSource` | 2 | no | history: 2 sites |
| safeurl | `render:safeStyleValue>safeStyleValue` | 1 | no | history: 1 sites |

## Jobs

| Job | Grade | Sites | Blocked | Files | Escapes | Bound | State |
|---|---|---|---|---|---|---|---|
| evalcode | partial | 0 | 0 | 0 | 0 | 6 | ok |
| kitprops | partial | 100 | 0 | 1 | 1 | 775 | ok |
| log | closed | 0 | 0 | 0 | 0 | 6 | ok |
| recordguard | partial | 0 | 0 | 0 | 1 | 8 | ok |
| safeurl | partial | 12 | 0 | 1 | 0 | 72 | ok |

`close` counts per job (sites, same_as, inside conduits, blocked):

- evalcode: 0, 0, 0, 0
- kitprops: 100, 3, 0, 0
- log: 0, 0, 0, 0
- recordguard: 0, 0, 0, 0
- safeurl: 12, 0, 0, 0
- summary: 314 calls, 28 references, 0 unresolved, 0 opaque, 115 hits, 112 sites, 0 blocked, 0 problems

## Conventions

| Rule | Status | In scope | Conforming | Low | High | Withheld |
|---|---|---|---|---|---|---|
| evalcode-1 | stated | 0 | 0 | 0.0000 | 1.0000 | not_applicable |
| evalcode-2 | stated | 0 | 0 | 0.0000 | 1.0000 | not_applicable |
| evalcode-3 | stated | 0 | 0 | 0.0000 | 1.0000 | not_applicable |
| evalcode-4 | stated | 0 | 0 | 0.0000 | 1.0000 | not_applicable |
| evalcode-5 | stated | 0 | 0 | 0.0000 | 1.0000 | not_applicable |
| evalcode-6 | stated | 0 | 0 | 0.0000 | 1.0000 | not_applicable |
| kitprops-1 | stated | 100 | 95 | 0.1085 | 0.9942 | range |
| kitprops-2 | stated | 100 | 98 | 0.1120 | 0.9977 | range |
| kitprops-3 | stated | 100 | 98 | 0.1120 | 0.9977 | range |
| kitprops-4 | stated | 100 | 3 | 0.0034 | 0.8891 | range |
| log-1 | stated | 0 | 0 | 0.0000 | 1.0000 | not_applicable |
| recordguard-1 | stated | 0 | 0 | 0.0000 | 1.0000 | not_applicable |
| recordguard-2 | stated | 0 | 0 | 0.0000 | 1.0000 | not_applicable |
| recordguard-3 | stated | 0 | 0 | 0.0000 | 1.0000 | not_applicable |
| safeurl-1 | stated | 12 | 2 | 0.0238 | 0.8809 | range |
| safeurl-2 | stated | 12 | 9 | 0.1071 | 0.9642 | range |
| safeurl-3 | stated | 12 | 0 | 0.0000 | 0.8571 | stale |
| safeurl-4 | stated | 12 | 1 | 0.0119 | 0.8690 | range |
| safeurl-5 | stated | 12 | 0 | 0.0000 | 0.8571 | stale |
| safeurl-6 | vague | 12 | 0 | 0.0000 | 0.8571 | vague |
| safeurl-7 | vague | 12 | 0 | 0.0000 | 0.8571 | vague |
| safeurl-8 | vague | 12 | 0 | 0.0000 | 0.8571 | vague |

## Conduits

`close` found no conduit in the package, and none was declared.

## Escapes (round 1)

- kitprops, stratum hit: `packages/kit-mui/src/renderers.tsx`
- recordguard, stratum hit: `packages/kit-mui/src/renderers.tsx`

The reader listed these misses in `packages/kit-mui/src/renderers.tsx` and none in the other files. Confirmed: `:770` (kitprops, `ProgressNode` tests `props['value']` with `num`'s own check), `:827` (kitprops, the crumb label read with its own string check) and `:826` (recordguard, the crumb record check). Rejected: `:311` and `:372`, calls of `fieldLayout`, which returns an object rather than a reader's value; its own reader calls are already sites.

Review found these kitprops misses the reader did not list: enumerated props read by hand with their own comparison and fallback (decision 4). Each was checked against `renderers.tsx` at the pinned commit and holds:

- `:127` `StackNode` direction: `props['direction'] === 'row' ? 'row' : 'column'`
- `:249` `Heading` level: `str` read, then checked against `LEVELS` with `'h2'` as the fallback
- `:410` `ButtonNode` variant: `str` read, then both kits' names mapped to Material UI's
- `:479` `CardNode` variant: `props['variant'] === 'elevated'`
- `:502` `TextNode` variant: `small` and `caption` mapped, `body1` otherwise
- `:506` `TextNode` align: `center` or `end`, `start` otherwise
- `:515` `DividerNode` orientation: `props['orientation'] === 'vertical'`
- `:528` `ImageNode` fit: `contain` or `fill`, `cover` otherwise
- `:580` `ButtonGroupNode` orientation: `props['orientation'] === 'vertical'`
- `:645` `RadioGroupNode` direction: `props['direction'] === 'row'`
- `:754` `AlertNode` severity: `success`, `warning` or `error`, `info` otherwise
- `:767` `ProgressNode` variant: `props['variant'] === 'circular'`
- `:789` `LinkNode` target: `props['target'] === 'blank'`
- `:894` `WithDefaults` density: `compact` or `comfortable`, no density theme otherwise

All kitprops misses in the file are one escape record, as MEASURE.md writes one per job and file, so the census counts are unchanged.

## Audit

`audit` on the real sites: 99 sampled, 99 labelled, 99 agree, 0 disagree, 0 upheld, 0 missing, pass true. No ruling was needed.

## Unresolved hits

None: `close` reported 0 unresolved records, so no hit is blocked.

