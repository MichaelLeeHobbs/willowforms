# Pattern census appendix: apps/playground

Commit `56c96fcc6831eda08b7a3f9764a464f2d1e2a434`, definitions `30e726b1d5e70c490b7164c356fac656f989a3126df3a9223183e2d41f6ec348`. Every count below is copied from `close`, `census`, `audit` or `owners` output. Owners are from version-control history (no CODEOWNERS file); every site resolves to the sole committer.

## Families

| Job | Family | Sites | Off-pattern | Owners (history) |
|---|---|---|---|---|
| docload | `handler:loadDocument>loadDocument` | 1 | no | history: the sole committer, 1 of 1 |
| docload | `render:loadDocument>loadDocument` | 1 | no | history: the sole committer, 1 of 1 |
| themebridge | `effect:setMode>setMode` | 1 | no | history: the sole committer, 1 of 1 |

The sites: `apps/playground/src/App.tsx:110` (`render:loadDocument>loadDocument`, the first draft, read in `useState`), `:139` (`handler:loadDocument>loadDocument`, `chooseExample`) and `:103` (`effect:setMode>setMode`, `ThemeModeSync`).

## Jobs

| Job | Grade | Sites | Blocked | Files | Escapes | Bound | State |
|---|---|---|---|---|---|---|---|
| docload | partial | 2 | 0 | 1 | 0 | 12 | ok |
| evalcode | partial | 0 | 0 | 0 | 0 | 6 | ok |
| log | closed | 0 | 0 | 0 | 0 | 6 | ok |
| themebridge | partial | 1 | 0 | 1 | 1 | 8 | ok |
| translation | partial | 0 | 0 | 0 | 2 | 10 | ok |

`close` counts per job (sites, same_as, inside conduits, blocked):

- docload: 2, 0, 1, 0
- evalcode: 0, 0, 0, 0
- log: 0, 0, 0, 0
- themebridge: 1, 0, 0, 0
- translation: 0, 0, 0, 0
- summary: 596 calls, 2 references, 0 unresolved, 0 opaque, 4 hits, 3 sites, 0 blocked, 0 problems

## Conventions

| Rule | Status | In scope | Conforming | Low | High | Withheld |
|---|---|---|---|---|---|---|
| docload-1 | stated | 2 | 2 | 0.1428 | 1.0000 | range |
| docload-2 | vague | 2 | 0 | 0.0000 | 0.8571 | vague |
| docload-3 | stated | 2 | 2 | 0.1428 | 1.0000 | range |
| docload-4 | stated | 2 | 2 | 0.1428 | 1.0000 | range |
| docload-5 | vague | 2 | 0 | 0.0000 | 0.8571 | vague |
| evalcode-1 | stated | 0 | 0 | 0.0000 | 1.0000 | not_applicable |
| evalcode-2 | stated | 0 | 0 | 0.0000 | 1.0000 | not_applicable |
| evalcode-3 | stated | 0 | 0 | 0.0000 | 1.0000 | not_applicable |
| evalcode-4 | stated | 0 | 0 | 0.0000 | 1.0000 | not_applicable |
| evalcode-5 | stated | 0 | 0 | 0.0000 | 1.0000 | not_applicable |
| log-1 | stated | 0 | 0 | 0.0000 | 1.0000 | not_applicable |
| themebridge-1 | vague | 1 | 0 | 0.0000 | 0.8888 | vague |
| themebridge-2 | vague | 1 | 0 | 0.0000 | 0.8888 | vague |
| themebridge-3 | vague | 1 | 0 | 0.0000 | 0.8888 | vague |
| themebridge-4 | vague | 1 | 0 | 0.0000 | 0.8888 | vague |
| translation-1 | stated | 0 | 0 | 0.0000 | 1.0000 | not_applicable |
| translation-2 | stated | 0 | 0 | 0.0000 | 1.0000 | not_applicable |

## Conduits

- `apps/playground/src/App.tsx#loadDraft`: docload, terminal loadDocument, declared, 2 uses. Declared by the owner at the scope `.` gate (that catalog's `conduits.jsonl`, Patterns confirmed) and reused here; its `loadDocument` call is the one hit inside a conduit.

## Escapes (round 1)

- themebridge, stratum nohit: `apps/playground/src/html-theme.tsx`
- translation, stratum nohit: `apps/playground/src/ExamplePreview.tsx`
- translation, stratum nohit: `apps/playground/src/examples/everyday.ts`

Two readers read all 15 files. Each miss they listed was checked against the file at the pinned commit and confirmed, and each file was searched for the same shape again (`translations[`, `data-fsh-theme`, `useColorScheme`, `setMode`); no further copy was found:

- `apps/playground/src/ExamplePreview.tsx:15` (translation): the gallery thumbnail reads a label's text with `document.translations[document.defaultLanguage]?.[label.key] ?? ''`, beside a hand-written `static` branch at `:12` (decision 1).
- `apps/playground/src/examples/everyday.ts:414` (translation): `localize()` tests `workshopEnrollment.translations['en-US']?.[key]`, the bundle the same file writes at `:367` (decision 1).
- `apps/playground/src/html-theme.tsx:10` (themebridge): `ThemedScreen` stamps Material UI's colour-scheme mode on the HTML kit's Screen as `data-fsh-theme`, through a replaced Screen renderer (decision 2).

One escape record per job and file, as MEASURE.md writes them. All three are partial jobs written by hand with no sink to add, and every file was already read, so there was no second round.

## Audit

`audit` on the real sites: 3 sampled, 3 labelled, 3 agree, 0 disagree, 0 upheld, 0 missing, pass true. No ruling was needed.

## Unresolved hits

None: `close` reported 0 unresolved records, so no hit is blocked.

