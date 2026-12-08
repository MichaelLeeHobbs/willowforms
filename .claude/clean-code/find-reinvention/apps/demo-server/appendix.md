# Find-reinvention appendix: apps/demo-server

Run at commit 56c96fc. Canary rows are left out of every list below.

## Judged groups

None. `judge` ran on three groups, and each holds one real function once canary rows are left out (`refusalOf`, `deeperThan`, `storageFaults`), so none is a copy group.

## Union lines for .gitattributes

None needed: `init` reported `union: present`.

## Closed groups

None: the package has no `accepted.jsonl`.

## Unmatched accepted.jsonl lines

None.

## Draft accepted.jsonl lines

None: there is no open group.

## Per-key unique hits

| Grouping key | Confirmed groups only it found |
|---|---|
| job (domain plus output kind) | 0 |
| name stem | 0 |

First run at this scope; neither key has a second run to compare yet.

## Domain mapping

Version 7 (`domains.jsonl` has 7 lines; the list is append-only). `nojob`: D0007.

| ID | Domain | Strings mapped to it |
|---|---|---|
| D0001 | HTTP request body | "HTTP request body" |
| D0002 | refusal reason | "body refusal reason" |
| D0003 | form document | "form document", "nested JSON value", "stored form value" |
| D0004 | form identifier | "form id" |
| D0005 | form store | "form store", "form store file" |
| D0006 | callback | "server and exit callback", "store change callback" |
| D0007 | no input | "no input" |

Rows per job (described verb, domain, output kind), each a single function:

| Function (`apps/demo-server/src/index.ts`) | Verb | Input | Output | Effects |
|---|---|---|---|---|
| 43 `readStore` | parse | form store file (D0005) | record | io |
| 74 `writeStoreNow` | convert | form store (D0005) | none | io |
| 89 `withStore` | wrap | store change callback (D0006) | record | io |
| 108 `storageFaults` | validate | form document (D0003) | collection | pure |
| 113 `storedDocument` | parse | stored form value (D0003) | record | pure |
| 120 `held` | find | form id (D0004) | record | pure |
| 146 `bodyOf` | parse | HTTP request body (D0001) | record | io |
| 164 `refusalOf` | map | body refusal reason (D0002) | record | pure |
| 178 `textOf` | extract | HTTP request body (D0001) | text | io |
| 217 `deeperThan` | check | nested JSON value (D0003) | boolean | pure |
| 301 `contextFor` | build | no input (D0007) | record | pure |
| 381 `stopper` | build | server and exit callback (D0006) | none | io |
