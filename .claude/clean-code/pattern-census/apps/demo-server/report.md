# Pattern census: apps/demo-server

**The run is unconfirmed: the `Patterns` line reads UNCONFIRMED.** It ran unattended, so nobody confirmed the sinks, conventions and conduits at the gate. No check failed; the run record says `partial`, as CATALOG.md requires for an UNCONFIRMED line.

**Decisions earlier runs settled (R12).** This is the first run at scope `apps/demo-server`. Seven pattern-census runs came before it and none has a `settled.jsonl`, so every item on their decision lists is still open or settled without a record, for the owner to say which: scope `.` at `8e92d4c` (7 items), `packages/designer` (4 items, PR #358, open), `packages/core` (4 items, PR #368, open), `packages/renderer` (3 items, PR #369, open), `packages/kit-html` (5 items, PR #371, open), `packages/kit-mui` (4 items, PR #372, open) and `apps/playground` (2 items, PR #376, open). Two reach this app, and both look settled without a record. The scope `.` run's item 2 (call `loadDocument` in the PUT route and on read, and keep `storageFaults` for the storage envelope): #296 did that, `apps/demo-server/src/index.ts:259` and `:114` now call `loadDocument`, `storageFaults` takes a loaded document (`:108`), and `docs/reinvention-ledger.md:12` records it; this run quotes that row as docload-7. The scope `.` run's item 1 (say that the boot-time check is for a document the host already holds) is now `docs/spec/12-api.md:35-36`, quoted here as docload-3. Issues #357, #362, #366 and #373 concern other scopes; nothing in this run re-raises them.

```
Pattern census: apps/demo-server (scope apps/demo-server)  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08  definitions ee6d52fb9698781d076ac549c28ed5c23c6b946ab57504b92e93dcfe3c43ac16
Catalog: .claude/clean-code/pattern-census/apps/demo-server/   Work folder: session scratch folder, outside the repo
Jobs: 5 (context, docload, evalcode, log, subvalidate; 1 closed, 4 partial)   Patterns: UNCONFIRMED
Scanner cases: 10 of 10 (verify: cases 10, expected 12, got 12, problems 0; the negative case, lookalike, expects no site and verify reported no extra site)   PASS
Sites: 10 (0 same_as, 0 inside conduits)   Blocked: 0   Opaque: 0
Off-pattern families: 0
Audit: 10 sampled, 0 scanner errors upheld   PASS
Escape sample: 1 file read over 1 round, 2 escapes   PASS
Canaries: 5 of 5 behaved as planted (verify: cases 4, expected 5, got 5, problems 0; the negative produced no site)   PASS
Known sites: none given
Spend: $1.86 estimated from tokens; no per-run cap was set (R8 asks for one)
Since last run: first run at this scope
```

Read these with it:
- **How it relates to the earlier runs.** The scope `.` run counted the demo server inside the whole repo, before #296 changed how it takes documents into use. This run counts its one source file, `apps/demo-server/src/index.ts`, with the test file skipped. Its jobs are those whose written rules reach a server: docload, evalcode and log from the earlier runs, and two new ones, subvalidate (validating and projecting a submission, `docs/spec/08-validation.md` "Server parity" and `docs/THREAT_MODEL.md:18`) and context (the host context validation receives, `08-validation.md:330` and `docs/spec/03-components.md:359`). Different scope and definitions, so no trend.
- **Approval:** the owner's standing instruction in chat to keep running upkeep entries with no spend limit; no per-run cap was set (R8 asks for one). Spend counts 730,181 subagent tokens at the list input prices the earlier runs used (Sonnet $2 and Opus $4 per million). It leaves out the coordinating session and caching discounts.
- **No percentage is shown, and more reading would not change that.** The escape population is one file and it was read whole; on counts this small the bound alone makes every range wider than 20 points. Use the counts.
- **One escape round.** Both escapes are partial jobs written by hand, with no sink or call shape to add, and the only file was already read.
- **Audit.** All 10 real sites were labelled blind by a fresh reader, and every label agreed with the scanner.
- **Scanner change, disclosed.** The scanner the earlier runs proved had no `server` trigger, so a call inside a Hono route handler would have read as `module`. This run added one rule: a function passed as an argument to a route registration (`Hono.get`, `put`, `post`, `delete`, `patch`, `all`, `on`, `use`, named in the scan's configuration) is a server entry. The scanner cases were rerun after the change and passed as the header says. The tool is unchanged and passed all 39 fixtures.
- **Definitions differ from the earlier runs.** `validateForm` is a subvalidate sink here, not an evalcode one (one job per symbol), and `evaluatorKeys` is an evalcode sink. `storageFaults` stays a docload sink, because `docs/reinvention-ledger.md:12` names it. No conduit was declared, so none is reused from the scope `.` catalog: its two demo-server conduits (`held`, `isStoredDocument`) describe code #296 replaced.

## supplying host context (context, partial): 2 families, 2 sites, at most 10 missed (95%)

- context-1 docs/spec/08-validation.md:330 (2026-09-01) "**`missingContext` runs per scope, not against the bare session context.**": 1 of 2 found sites; no percentage: range 83 points wide
- context-3 docs/spec/03-components.md:359 (2026-08-30) "`contextValues` is how the flow is read **out of the document**.": 1 of 2 found sites; no percentage: range 83 points wide
- context-2 docs/spec/12-api.md:301 (2026-08-28) "But wiring is a boot-time question, so it gets a boot-time answer:": no percentage: no site matches the rule (stale) (decision 1)
- context-4 docs/spec/08-validation.md:318 (2026-09-01), context-5 docs/THREAT_MODEL.md:7 (2026-09-04), context-6 docs/spec/08-validation.md:356 (2026-08-28): no percentage: the convention is vague
- Off-pattern families: none

The two sites are the submit route's `contextValues` (`:319`) and `missingContext` (`:338`), and each follows the one rule that names it. `census` counts 1 escape: the context itself and the step scopes are built by hand (`:301`, `:322`, `:334`; decision 5).

## taking a form document into use (docload, partial): 3 families, 3 sites, at most 15 missed (95%)

- docload-7 docs/reinvention-ledger.md:12 (2026-12-08) "demo-server reads through `loadDocument`; `storageFaults` adds a non-empty id.": 3 of 3 found sites; no percentage: range 83 points wide
- docload-1 docs/spec/01-document-model.md:50 (2026-09-04), docload-3 docs/spec/12-api.md:35 (2026-12-08), docload-4 docs/COMPATIBILITY.md:19 (2026-09-04), docload-6 docs/spec/08-validation.md:255 (2026-12-08) "`document` below is a `loadDocument` result: a server takes stored and uploaded documents through the same boundary as any import.": each 2 of 3 found sites; no percentage: range 83 points wide
- docload-2 CLAUDE.md:35, docload-5 docs/decisions.md:24, docload-8 docs/THREAT_MODEL.md:18: no percentage: the convention is vague
- Off-pattern families: none

Every stored value goes through `storedDocument` (`loadDocument` at `:114`, then `storageFaults` at `:115`) and every PUT body through `loadDocument` at `:259`. The four `loadDocument` rules leave out `storageFaults`, which only docload-7 names, so they count 2 of 3. `census` counts 1 escape, the PUT route's id check at `:269` (decision 4).

## running author-written code (evalcode, partial): 1 family, 1 site, at most 3 missed (95%)

- evalcode-3 docs/ARCHITECTURE.md:162 (2026-08-25) "Nothing in this repo should ever add a convenience `eval`-backed default": 1 of 1 found site; no percentage: range 75 points wide
- evalcode-6 docs/spec/08-validation.md:348 (2026-09-01) "`evaluatorKeys` is the check for it.": 1 of 1 found site; no percentage: range 75 points wide
- evalcode-7 docs/spec/12-api.md:212 (2026-09-01) "...which is why a host asks this once, at startup, and refuses to run without an evaluator if the answer is not empty.": no percentage: no site matches the rule (stale) (decision 1)
- evalcode-1 docs/spec/09-actions.md:9, evalcode-2 docs/ARCHITECTURE.md:161, evalcode-4 docs/spec/07-bindings.md:61, evalcode-5 docs/spec/02-kit-contract.md:274, evalcode-8 docs/THREAT_MODEL.md:13: no percentage: no site matches the rule (stale) (decision 3)
- Off-pattern families: none

The one site is the submit route's `evaluatorKeys` check (`:347`). No call of `eval`, `Function` or `node:vm` was found, and the server injects no evaluator.

## logging (log, closed): 2 families, 2 sites, at most 6 missed (95%)

- log-1 eslint.config.js:298 (2026-08-25) "// The demo server is a CLI process; a startup line on stdout is the point.": 2 of 2 sites; no percentage: range 75 points wide
- Off-pattern families: none

The startup line (`:396`) and the shutdown line in `stopper` (`:384`) both use `console.log`. The repo-wide `no-console` rule (`eslint.config.js:150`) is turned off for `apps/demo-server/src/**/*.ts` by the block at `:299-302`, so it does not govern this scope.

## validating a submission on the server (subvalidate, partial): 2 families, 2 sites, at most 6 missed (95%)

- subvalidate-1 docs/THREAT_MODEL.md:18 (2026-09-04) "Server code validates the document, validates submitted value types and rules, checks required context, and stores only `submittedData` or `submittedAcross` output.": 2 of 2 found sites; no percentage: range 75 points wide
- subvalidate-2 docs/spec/08-validation.md:189 (2026-09-01) "// A form validated once per scope. See Server parity: a wizard needs these two, and calling `validateForm`/`submittedData` on one instead is a submit...": 2 of 2 found sites; no percentage: range 75 points wide
- subvalidate-3 docs/spec/08-validation.md:327 (2026-12-08) "**`submittedAcross`, not `submittedData`.**": 1 of 2 found sites; no percentage: range 75 points wide
- subvalidate-4 docs/THREAT_MODEL.md:6, subvalidate-5 README.md:154: no percentage: the convention is vague
- Off-pattern families: none

The submit route validates with `validateAcross` (`:368`) and returns `submittedAcross` (`:372`), once per step scope, as the wizard recipe says. subvalidate-3 names only the projection, so the validation site does not match it.

## Decision list

1. Two stated rules make the evaluator and context checks startup work, and the server does both on every submit. evalcode-7 (`docs/spec/12-api.md:212`, "a host asks this once, at startup") and context-2 (`12-api.md:301`, "a boot-time question") match no site, and the recipe at `docs/spec/08-validation.md:266` says "Once, at startup." The demo server calls `evaluatorKeys` (`:347`) and `missingContext` (`:338`) inside `POST /api/forms/:id/submit`, because its documents arrive by PUT after boot and the store is hand-editable. CLAUDE.md invariant 7 resolves ambiguity in the specification first. Default: amend the spec (line drafted below) to say a host that takes documents in at runtime asks per document, before it validates against one; keep the code.
2. The census counts 12 contradictions (a fixed script in the work folder, `scan/contradictions.mjs`, applying CONVENTIONS.md's test to the stated rules): context-3 (`contextValues`, 2026-08-30) against context-1 (2026-09-01) and context-2 (2026-08-28), both `missingContext`; and each of the five host-evaluator rules (evalcode-1, -2, -4, -5, -8) against evalcode-6 (2026-09-01) and evalcode-7 (2026-09-01), which name `evaluatorKeys`. Each pair names a different step of one flow: reading the steps against checking for missing context, and supplying an evaluator against checking whether one is needed. Default: none needed; keep both sides of each pair.
3. Five host-evaluator rules are stale here (evalcode-1, -2, -4, -5, -8): they say how a host that runs author code supplies an evaluator, and this server runs none, deliberately (`08-validation.md:348-350`). evalcode-3 (no `eval` default) holds with 1 of 1. Default: none needed; these rules govern a host that injects an evaluator.
4. The PUT route refuses a loaded document whose `id` is not the URL's (`:269`), a second storage rule written by hand beside `storageFaults`. Its comment (`:265-268`) gives the reason, and it also keeps out the empty id `storageFaults` refuses on read. `docs/reinvention-ledger.md:12` names only `storageFaults`. Default: keep the check, and name it in the J0001 row beside `storageFaults`.
5. The host context and the step scopes are built by hand (`contextFor` at `:301`, the `MAX_CONTEXT_VALUES` refusal at `:322`, the scopes at `:333-335`). That is the shape the spec's own recipe writes (`08-validation.md:293-313`), and core has no helper that builds scopes. Default: keep; no change.

## Prevention drafts (nothing was edited)

No family is off-pattern, so no lint entry for one is drafted.

Reasons for `settled.jsonl`, one per decision whose default needs no rule: decision 1, "No lint rule can tell when a host takes a document into use; the spec states it."; decision 2 and 3, "The rules cover different steps; nothing to enforce."; decision 4, "A storage rule local to one route; the ledger row records it."; decision 5, "The spec's recipe is the reference; no helper to require."

Spec line for decision 1, for `docs/spec/12-api.md` after line 214: "A host that takes documents in after it starts, as `apps/demo-server` does with each PUT, asks `evaluatorKeys` and `missingContext` for each document before it validates a submission against it, and refuses that document rather than the process." The same change rewords the comment at `docs/spec/08-validation.md:266` to "Once per document, before the first submit is validated."

Ledger text for decision 4, for the J0001 row of `docs/reinvention-ledger.md:12`: "demo-server reads through `loadDocument`; `storageFaults` adds a non-empty id, and the PUT route refuses an id that differs from the URL's."

## Scope

The scan covers `apps/demo-server/src/index.ts`, the app's one source file, with `src/index.test.ts` skipped, `tsconfig.json` from `apps/demo-server` and `@willowforms/core` resolved to its source. No file is opaque. The manifest was classified: `hono` and `@hono/node-server` do no job; from `@willowforms/core`, `loadDocument` is a docload sink, `evaluatorKeys` an evalcode sink, `validateAcross` and `submittedAcross` subvalidate sinks, `contextValues` and `missingContext` context sinks, and the `MAX_*` constants are not calls; Node's `fs/promises`, `url`, `stream/web` and `util` do no job, and neither does `JSON.parse`. The readers also found rules for reading a request body; the only one, "Hosts must still cap request body size." (`docs/THREAT_MODEL.md:22-23`), names no mechanism, so reqbody was not counted. Two readers extracted the rules independently; they differed on `eslint.config.js:150`, settled by reading `:299-302`, and on start lines, settled by reading each cited line. The appendix holds the families, the escapes and the owners.
