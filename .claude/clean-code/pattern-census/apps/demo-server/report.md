# Pattern census: apps/demo-server

**The run is unconfirmed: the `Patterns` line reads UNCONFIRMED.** It ran unattended, so nobody confirmed the sinks, conventions and conduits at the gate. No check failed; the run record says `partial`, as CATALOG.md requires for an UNCONFIRMED line.

**Decisions earlier runs settled (R12).** This is the first run at scope `apps/demo-server`. Seven pattern-census runs came before it and none has a `settled.jsonl`, so every item on their decision lists is still open or settled without a record, for the owner to say which: scope `.` at `8e92d4c` (7 items), `packages/designer` (4 items, PR #358, open), `packages/core` (4 items, PR #368, open), `packages/renderer` (3 items, PR #369, open), `packages/kit-html` (5 items, PR #371, open), `packages/kit-mui` (4 items, PR #372, open) and `apps/playground` (2 items, PR #376, open). Two reach this app, and both look settled without a record. The scope `.` run's item 2 (call `loadDocument` in the PUT route and on read, and keep `storageFaults` for the storage envelope): #296 did that, `apps/demo-server/src/index.ts:259` and `:114` now call `loadDocument`, `storageFaults` takes a loaded document (`:108`), and `docs/reinvention-ledger.md:12` records it; this run quotes that row as docload-7. The scope `.` run's item 1 (say that the boot-time check is for a document the host already holds) is now `docs/spec/12-api.md:35-36`, quoted here as docload-3. Issues #357, #362, #366 and #373 concern other scopes; nothing in this run re-raises them.

```
Pattern census: apps/demo-server (scope apps/demo-server)  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08  definitions 21cba64a40a15d03faa65382458885f6d965c74ee06c393bc3dae0824ce02021
Catalog: .claude/clean-code/pattern-census/apps/demo-server/   Work folder: session scratch folder, outside the repo
Jobs: 5 (context, docload, evalcode, log, subvalidate; 1 closed, 4 partial)   Patterns: UNCONFIRMED
Scanner cases: 10 of 10 (verify: cases 10, expected 12, got 12, problems 0; the negative case, lookalike, expects no site and verify reported no extra site); local server cases: verify cases 3, expected 3, got 3, problems 0   PASS
Sites: 10 (0 same_as, 0 inside conduits)   Blocked: 0   Opaque: 0
Off-pattern families: 0
Audit: 10 sampled, 0 scanner errors upheld   PASS
Escape sample: 1 file read over 1 round, 2 escapes   PASS
Canaries: 5 of 5 behaved as planted (verify: cases 4, expected 5, got 5, problems 0; the negative produced no site)   PASS
Known sites: none given
Spend: $2.04 estimated from tokens; no per-run cap was set (R8 asks for one)
Since last run: first run at this scope
```

Read these with it:
- **How it relates to the earlier runs.** The scope `.` run counted the demo server inside the whole repo, before #296 changed how it takes documents into use. This run counts its one source file, `apps/demo-server/src/index.ts`, with the test file skipped. Its jobs are those whose written rules reach a server: docload, evalcode and log from the earlier runs, and two new ones, subvalidate (validating and projecting a submission, `docs/spec/08-validation.md` "Server parity" and `docs/THREAT_MODEL.md:18`) and context (the host context validation receives, `08-validation.md:330` and `docs/spec/03-components.md:359`). Different scope and definitions, so no trend.
- **Approval:** the owner's standing instruction in chat to keep running upkeep entries with no spend limit; no per-run cap was set (R8 asks for one). Spend counts 820,709 subagent tokens at the list input prices the earlier runs used (Sonnet $2 and Opus $4 per million). It leaves out the coordinating session, the review of this run and caching discounts.
- **No percentage is shown, and more reading would not change that.** The escape population is one file and it was read whole; on counts this small the bound alone makes every range wider than 20 points. Use the counts.
- **One escape round.** Both escapes are partial jobs written by hand, with no sink or call shape to add, and the only file was already read.
- **Audit.** All 10 real sites were labelled blind by a fresh reader, and every label agreed with the scanner. The corrections below changed no site or family (the sites `close` prints are byte-identical before and after), the audit sample redrawn with the same seed is identical, and `audit` was rerun on those labels.
- **Scanner change, disclosed.** The scanner the earlier runs proved had no `server` trigger: under it, a call in an inline Hono route handler reads as `module` and one in a named handler passed by reference as `other`. This run adds the trigger: a function passed to a route registration (`Hono.get`, `put`, `post`, `delete`, `patch`, `all`, `on`, `use`, named in the scan's configuration), inline or by name, is a server entry. SCAN.md has no server case, and its cases never reach the new branch, so passing them proves nothing about it. Three local cases do (`scan/run-server-cases.mjs` in the work folder): an inline handler and a named handler passed by reference, both expected `server:fetch>fetch`, and a negative, a same-named `get` on a local object, expected `module:fetch>fetch`. They pass with this scanner; the earlier runs' scanner fails two of them (`module` and `other`). This trigger is what makes decision 1 visible: under the earlier scanner the submit route's `evaluatorKeys` and `missingContext` calls would read as `module` and match evalcode-7 and context-2. The tool is unchanged and passed all 39 fixtures.
- **Definitions differ from the earlier runs.** `validateForm` is a subvalidate sink here, not an evalcode one (one job per symbol), and `evaluatorKeys` is an evalcode sink. `storageFaults` stays a docload sink, because `docs/reinvention-ledger.md:12` names it. No conduit was declared, so none is reused from the scope `.` catalog: its two demo-server conduits (`held`, `isStoredDocument`) describe code #296 replaced. evalcode-1 forbids `eval`, `Function` and their equivalents without naming a way to run code, so, as CONVENTIONS.md writes "never call axios directly", it allows `*:*>*` and denies `eval`, `Function` and `vm`. evalcode-8 binds only a host that enables expressions; the one part a key can check, isolated execution, is written the same way.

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

- evalcode-1 docs/spec/09-actions.md:9 (2026-09-04) "The source must not be passed to `eval`, `Function`, or an equivalent main-realm executor.": 1 of 1 found site; no percentage: range 75 points wide
- evalcode-3 docs/ARCHITECTURE.md:162 (2026-08-25), evalcode-6 docs/spec/08-validation.md:348 (2026-09-01) "`evaluatorKeys` is the check for it.", evalcode-8 docs/THREAT_MODEL.md:13 (2026-09-04): each 1 of 1 found site; no percentage: range 75 points wide
- evalcode-7 docs/spec/12-api.md:212 (2026-09-01) "...which is why a host asks this once, at startup, and refuses to run without an evaluator if the answer is not empty.": no percentage: no site matches the rule (stale) (decision 1)
- evalcode-2 docs/ARCHITECTURE.md:161, evalcode-4 docs/spec/07-bindings.md:61, evalcode-5 docs/spec/02-kit-contract.md:274: no percentage: no site matches the rule (stale) (decision 3)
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

1. The spec disagrees with itself and with the server about when the evaluator and context checks run. `docs/spec/12-api.md:212-214` (evalcode-7) has a host ask `evaluatorKeys` "once, at startup" and refuse to run; `12-api.md:301-302` (context-2) calls context wiring "a boot-time question"; `08-validation.md:267` says "Once, at startup." and `:290-291` that the server "refuses to start". But `08-validation.md:348-350` says the demo server "refuses a document that needs one", which a server whose documents arrive by PUT after boot cannot do at startup. The server asks both on every submit (`index.ts:347` and `:338`), so evalcode-7 and context-2 match no site. Two ways to settle it. (a) Refuse at intake: the PUT route (`:259-271`) runs `evaluatorKeys` and `missingContext` over the document's step scopes after `loadDocument` and answers 422, and the read path (`storedDocument`, `:113-117`) refuses a hand-edited stored document the same way, so no route serves, lists or validates one; the spec's four places take one wording, "when the host takes a document into use: at startup for one it holds from boot, at intake for one that arrives later". (b) Keep the check per submit and say so in the spec, which moves the failure to the latest point, after someone has filled in the form. Default: (a). `contextFor()` is constant (`:301`), so both answers are known at PUT; it keeps the startup rule's point, refusing a document before anyone fills it in; it matches `08-validation.md:348-350` as written; and CLAUDE.md invariant 7 rules out weakening the spec to fit the code. No route then reaches the submit route's two 500s with such a document; they can stay as a guard or go.
2. The census counts 8 contradictions (a fixed script in the work folder, `scan/contradictions.mjs`, applying CONVENTIONS.md's test to the stated rules), with each rule's last-changed date: context-3 (`contextValues`, 2026-08-30) against context-1 (`missingContext` per scope, 2026-09-01) and context-2 (`missingContext` at boot, 2026-08-28); and evalcode-2 (2026-08-25), evalcode-4 (2026-09-07) and evalcode-5 (2026-08-26), which have the host supply an evaluator, each against evalcode-6 and evalcode-7 (both 2026-09-01), which check whether one is needed. CONVENTIONS.md:62-64 makes the newer rule the default. This list departs from that: each job here covers two steps of one flow (reading the steps, then checking for missing context; supplying an evaluator, then checking whether one is needed), the same recipe requires both, and the newer-rule default would call one of two required calls off-pattern. Default: keep both rules of each pair. Splitting each job in two would remove the contradictions but needs 7 jobs, over JOBS.md's 5 for sourced jobs.
3. Three host-evaluator rules are stale here (evalcode-2, -4, -5): they say a host that runs author code supplies an evaluator, and this server runs none, deliberately (`08-validation.md:348-350`). evalcode-1, -3 and -8 (no main-realm executor) hold with 1 of 1. Default: none needed; these rules govern a host that injects an evaluator.
4. The PUT route refuses a loaded document whose `id` is not the URL's (`:269`), a storage rule written by hand beside `storageFaults`. It also keeps out the empty id `storageFaults` refuses on read. Default: keep it; its comment at `:265-268` records the reason, and the reinvention ledger lists behaviour built more than once, which this is not.
5. The host context and the step scopes are built by hand (`contextFor` at `:301`, the `MAX_CONTEXT_VALUES` refusal at `:322`, the scopes at `:333-335`). That is the shape the spec's own recipe writes (`08-validation.md:293-313`), and core has no helper that builds scopes. Default: keep; no change.

## Prevention drafts (nothing was edited)

No family is off-pattern, so no lint entry for one is drafted.

Reasons for `settled.jsonl`, one per decision whose default needs no lint rule: decision 1, "No lint rule can see when a host takes a document into use; a demo-server test that a PUT of a document needing an evaluator or unsupplied context answers 422 enforces it."; decisions 2 and 3, "The rules cover different steps of one flow; nothing to enforce."; decision 4, "A storage rule local to one route; its comment records it."; decision 5, "The spec's recipe is the reference; no helper to require."

Spec wording for decision 1 at its default, one phrase in all four places:
- `docs/spec/12-api.md:212-214`: "Nothing at evaluation time can notice, which is why a host asks this when it takes a document into use (at startup for one it holds from boot, at intake for one that arrives later) and refuses that document if the answer is not empty."
- `docs/spec/12-api.md:301-302`: "But wiring is known when the host takes a document into use (at startup for one it holds from boot, at intake for one that arrives later), so it gets its answer there:"
- `docs/spec/08-validation.md:267`: "// Once, when the document is taken into use (at startup for one held from boot, at intake for one that arrives later)."
- `docs/spec/08-validation.md:290-291`: "...`missingContext` reports `step` and the server refuses the document."

## Scope

The scan covers `apps/demo-server/src/index.ts`, the app's one source file, with `src/index.test.ts` skipped, `tsconfig.json` from `apps/demo-server` and `@willowforms/core` resolved to its source. No file is opaque. The manifest was classified: `hono` and `@hono/node-server` do no job; from `@willowforms/core`, `loadDocument` is a docload sink, `evaluatorKeys` an evalcode sink, `validateAcross` and `submittedAcross` subvalidate sinks, `contextValues` and `missingContext` context sinks, and the `MAX_*` constants are not calls; Node's `fs/promises`, `url`, `stream/web` and `util` do no job, and neither does `JSON.parse`. The readers also found rules for reading a request body; the only one, "Hosts must still cap request body size." (`docs/THREAT_MODEL.md:22-23`), names no mechanism, so reqbody was not counted. Two readers extracted the rules independently; they differed on `eslint.config.js:150`, settled by reading `:299-302`, and on start lines, settled by reading each cited line. The definitions change in this correction made the saved disposition stale, so a fresh reader disposed the one unresolved hit again under the new key. The appendix holds the families, the escapes and the owners.
