# Upkeep schedule

Run only the entries that are due. Most of a pass's cost on this repo went on re-checking scopes nobody changed and restating decisions nobody settled (#506).

| When | Entries |
|---|---|
| Before each release, or after a large spec or doc change | optimize-docs |
| After about 25 commits to a package | optimize-comments (cuts reviewed by hand); pattern-census and find-reinvention at repo scope |
| After an API or theme change | find-contract-drift; theme-parity on playground and designer |
| On demand | find-component-reinvention on designer; test-purge; css-override-census before an MUI upgrade; type-rhythm after a scale change; vocabulary-drift once #523 is decided |
| Every pass (it's cheap) | test-garden |
| Parked | triage-todos, find-dependency-overlap, asset-garden, debt-ledger (the guardrails directive rule covers it); find-dead-code and find-dead-css (no clear answer possible here) |

Copied code and dead code are not on this list: CI runs jscpd (`pnpm lint:copies`) and knip (`pnpm lint:dead`, `pnpm lint:cycles`) on every change.
