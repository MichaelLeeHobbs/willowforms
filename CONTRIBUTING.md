# Contributing

## Reporting a problem

Report a bug, or ask a question, in [an issue](https://github.com/MichaelLeeHobbs/willowforms/issues/new/choose). The bug form asks for the versions you use and the smallest form document that shows the problem. Search the open issues first. Report a security problem privately, as [SECURITY.md](SECURITY.md) describes, never in an issue.

Everyone taking part keeps to the [code of conduct](CODE_OF_CONDUCT.md).

## Making a change

The requirements in `docs/srs` and the specification in `docs/spec` are the product contract. An Accepted requirement wins where they disagree. Read the relevant contract before changing
behaviour. Improve an ambiguous contract before implementing it; do not weaken it to fit existing code.

Keep changes focused on one outcome. Update implementation, tests, status text, and public examples
together. Tests should assert observable behaviour and fail when that behaviour is removed.

## Invariants

A change keeps all of these. The first three are checked by lint or CSS tests.

1. `@willowforms/core` imports no React or component library.
2. `@willowforms/designer` imports no component library.
3. Designer CSS styles only the designer's own markup, never a kit's components.
4. Tree operations are immutable and share the parts of the tree they do not change.
5. Only the `required` rule fails on an empty value.
6. Core ships no evaluator for author-written code.
7. A contract is not weakened to fit the code. Where it is unclear, the contract is settled first.
8. An imported document crosses one validation boundary, `loadDocument`, before anything uses it.

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/decisions.md](docs/decisions.md) give the reasons.

## Before a pull request

Run the commands below. The browser suites need `pnpm exec playwright install chromium` once. CI also runs `pnpm e2e` in Firefox and WebKit after a merge: `pnpm exec playwright install firefox webkit`, then `pnpm e2e:engines --project=firefox` or `--project=webkit`, runs that here.

```bash
pnpm format:check
pnpm audit --audit-level high
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm e2e
pnpm e2e:dist
node scripts/check-dist.mjs
```

Public API changes require an explicit compatibility decision and, once document version 2 exists, a
migration. Security-sensitive reasoning belongs in `docs/THREAT_MODEL.md`; source comments should state
only the current invariant needed to maintain the code.
