# Pattern census: packages/core

**The run is unconfirmed: the `Patterns` line reads UNCONFIRMED.** It ran unattended, so nobody confirmed the sinks, conventions and conduits at the gate. No check failed; the run record says `partial`, as CATALOG.md requires for an UNCONFIRMED line.

**Decisions earlier runs settled (R12).** This is the first run at scope `packages/core`. Two pattern-census runs came before it, and neither has a `settled.jsonl`, so every item on their decision lists is still open or settled without a record, for the owner to say which. The scope `.` run at `8e92d4c` left 7 items. At this commit, items 1, 2 and 6 look done in code with no record: `docs/spec/12-api.md:35` gives `validateDocument` to a document the host already holds, `apps/demo-server/src/index.ts:114` calls `loadDocument`, and `eslint.config.js:292` says scripts report on "stdout and stderr". Items 3, 4, 5 and 7 are unchanged. The `packages/designer` run (same commit, branch `claude/upkeep-pattern-census`, PR #358, still open) left 4 items. Its item 2, the shared-helper lint guard missing `jsonToString`, `childNodesOf` and `copyText`, is willowforms#357, still open; two of those three helpers live in core.

```
Pattern census: packages/core (scope packages/core)  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08  definitions 2b525d4ba707a355df4afdc274c96dbb4e80ccf8cf3fe7898cc88014e88935f1
Catalog: .claude/clean-code/pattern-census/packages/core/   Work folder: session scratch folder, outside the repo
Jobs: 5 (evalcode, log, pattern, recordguard, safeurl; 2 closed, 3 partial)   Patterns: UNCONFIRMED
Scanner cases: 11 of 11 (verify: 12 expected, 12 got, 0 problems)   PASS
Sites: 33 (0 same_as, 2 inside conduits)   Blocked: 0   Opaque: 117 (calls and references in 5 files)
Off-pattern families: 0
Audit: 33 sampled, 0 scanner errors upheld   PASS
Escape sample: 16 files read over 1 round, 6 escapes   PASS
Canaries: 5 of 5 behaved as planted   PASS
Known sites: none given
Spend: $1.74 estimated from tokens; no cap set by the coordinator (R8 asks for one)
Since last run: first run at this scope
```

Read these with it:
- **How it relates to the earlier runs.** The scope `.` run (`8e92d4c`) counted core as part of the whole repo, with jobs docload, evalcode, kitprops, log and safeurl. The designer run counted only `packages/designer`. This run counts only the 21 TypeScript files under `packages/core/src`, tests skipped. It reuses the earlier rules for evalcode, safeurl and log, re-quoted at this commit, and the two core conduits the owner confirmed for the `.` run: `visibility.ts#runs` (evalcode) and `validation.ts#isUrl` (safeurl). It adds pattern (RE2) and recordguard (`isRecord`), which core's own rules name. It drops docload and kitprops: docload because `validateDocument` lives in `tree.ts`, and making that file opaque would hide most of core's `isRecord` calls; kitprops because no core code reads kit props. Different scope and definitions, so no trend.
- **Approval:** the owner's standing instruction in chat to keep running upkeep entries with no spend limit; no per-run cap was set (R8 asks for one). Spend counts subagent tokens at list input price (Sonnet $2, Haiku $1 per million). It leaves out the coordinating session and caching discounts.
- **No percentage is shown, and more reading would not change that.** All 16 files in the escape population were read. The bound still charges each stratum about three times the sites per file, so every stated rule's range is over 20 points wide. Use the counts.
- **One escape round.** All 6 escapes are hand-written record checks in recordguard, a partial job. No sink can count an inline `typeof`/`Array.isArray` expression, so there was no scanner cause to fix. Every file was already read, so a second round would have reread the same files.
- **Opaque files.** `json.ts`, `image.ts`, `background.ts` and `css.ts` implement the safeurl gates, and `guards.ts` implements `isRecord`. They are opaque and outside the escape population.
- **Audit.** Counts are real sites only. The 5 canary sites were audited with them, unlabelled, and are counted only on the Canaries line. All 33 real labels agreed with the scanner. The first reader of the alias canary could not see the barrel it imports through and answered `not-a-site`. That label proved nothing, so it was dropped and a fresh reader relabelled the site blind with both canary files; the new label agrees.
- **Canaries.** There were 4 jobs with sites, so 4 sites were drawn for the 5 recipes, and the negative canary reuses the alias source. `verify --check scan` matched all 5 planted sites, the negative canary produced none, and the real sites were unchanged with the overlay present.

## running author-written code (evalcode, partial): 1 family, 5 sites, at most 12 missed (95%)

- evalcode-1 CLAUDE.md:33 (2026-09-04) "Core provides no default evaluator for author-controlled code.": 5 of 5 found sites; no percentage: range 71 points wide; every file was already read
- evalcode-2 docs/spec/09-actions.md:9 (2026-09-04) "The source must not be passed to `eval`, `Function`, or an equivalent main-realm executor.": 5 of 5 found sites; no percentage: range 71 points wide
- evalcode-3 docs/ARCHITECTURE.md:161 (2026-08-25) "The host injects one and owns the sandbox (worker or iframe with a restricted global).": 5 of 5 found sites; no percentage: range 71 points wide
- evalcode-4 docs/THREAT_MODEL.md:13 (2026-09-04) "Core does not provide an `eval`-based evaluator.": 5 of 5 found sites; no percentage: range 71 points wide
- evalcode-5 docs/ARCHITECTURE.md:162 (2026-08-25) "Nothing in this repo should ever add a convenience `eval`-backed default": 5 of 5 found sites; no percentage: range 71 points wide
- Off-pattern families: none

Every site calls a host-injected evaluator (`EvalOptions.evaluate`, the action evaluator in `runActions`, or `runs`). No call of `eval`, `Function` or `node:vm` was found, so invariant 6 holds in core.

## compiling an author pattern (pattern, closed): 1 family, 1 site, at most 6 missed (95%)

- pattern-1 docs/spec/08-validation.md:124 (2026-09-04) "Patterns use the RE2 language and a linear-time engine.": 1 of 1 sites; no percentage: range 86 points wide
- pattern-2 docs/THREAT_MODEL.md:20 (2026-09-04) "Pattern validation must use an engine with bounded execution.": no percentage: the convention is vague
- Off-pattern families: none

The one site is `RE2JS.compile` in `compilePattern` (`validation.ts:102`). No `RegExp` constructor was found in core.

## narrowing to a plain record (recordguard, partial): 1 family, 26 sites, at most 110 missed (95%)

- recordguard-1 CLAUDE.md:79 (2026-11-15) "`isRecord` (core `src/guards.ts`, internal): true for non-null, non-array objects.": 26 of 26 found sites; no percentage: range 81 points wide
- recordguard-2 eslint.config.js:70 (2026-12-08) "Import the shared helper instead of redeclaring it: isRecord from core src/guards.ts (core-internal)": 26 of 26 found sites; no percentage: range 81 points wide
- recordguard-3 docs/reinvention-ledger.md:14 (2026-12-08) "J0003 | core `record`, `isRecord`, `object`; demo-server `object` | merged | `core/src/guards.ts isRecord`, internal.": 26 of 26 found sites; no percentage: range 81 points wide
- Off-pattern families: none

The 6 escapes are 12 hand-written copies of the `isRecord` check, which no sink can count: `validation.ts:175`, `schema.ts:235`, `factory.ts:32`, `language.ts:19`, `rows.ts:81`, `:201`, `:249`, `:286` and `:409`, and `context.ts:57`, `:90` and `:186`. The lint guard refuses only a redeclared `isRecord`, and `CLAUDE.md:77` says it "cannot see a copy under another name"; an inline expression is such a copy. The lint probe below also reports three more in `json.ts`, which is opaque and outside the census.

## logging (log, closed): 0 families, 0 sites, at most 6 missed (95%)

- log-1 eslint.config.js:150 (2026-08-25) "'no-console': ['error', { allow: ['warn', 'error'] }],": no percentage: the scope holds no site of the job
- Off-pattern families: none

## document URLs and CSS (safeurl, partial): 1 family, 1 site, at most 6 missed (95%)

- safeurl-1 docs/spec/03-components.md:130 (2026-08-26) "`safeHref` allows http, https, mailto, tel and relative addresses, and strips nothing": 1 of 1 found sites; no percentage: range 86 points wide
- safeurl-2 docs/spec/06-inspector.md:275 (`safeImageSource`), safeurl-3 docs/spec/01-document-model.md:149 (`safeDeclarations`), safeurl-4 docs/spec/01-document-model.md:164 (`safeStyleValue`), safeurl-5 docs/spec/01-document-model.md:143 (`styleSheetFor`): no percentage: no site matches the rule (stale)
- safeurl-6 docs/THREAT_MODEL.md:15, safeurl-7 docs/THREAT_MODEL.md:16: no percentage: vague
- Off-pattern families: none

The one site is `isUrl` in the `url` rule (`validation.ts:317`), which reaches `safeHref`. The four stale rules govern gates that core implements in its opaque files and other packages call.

## Decision list

1. Core has 12 hand-written copies of the `isRecord` check in 6 files (listed under recordguard), plus 3 in `json.ts`, against `CLAUDE.md:79` and `docs/reinvention-ledger.md:14` (J0003, "merged"). Default: replace each with `isRecord` from `src/guards.ts`, and add the core-only lint entry drafted below in the same change.
2. safeurl-2 to -5 are stale in this scope. Default: none; core implements those gates and other packages call them.
3. The stated safeurl rules share no family, which CONVENTIONS.md calls a contradiction. Default: none needed; they cover different content (as in both earlier runs).
4. Proposal for the upkeep skill, not this repo: opacity applies to every job, so a census of the package that implements the conventions loses jobs. Here, counting `childNodesOf`, `validateDocument`, `expressionData` or `jsonToString` would make `tree.ts`, `rows.ts` or `json.ts` opaque and hide most recordguard sites. Default: make a file opaque only for the job whose named module it implements.

## Prevention drafts (nothing was edited)

No family is off-pattern, so no lint entry for one is drafted. For decision 1, add one entry to the core block's `no-restricted-syntax` list in `eslint.config.js` (lines 225 to 242, beside `SHARED_HELPERS`), never to the shared list, because `isRecord` is core-internal:

```js
const INLINE_RECORD_CHECK = {
  selector:
    ":not(LogicalExpression) > LogicalExpression:has(BinaryExpression[left.operator='typeof'][right.value='object']):has(CallExpression[callee.object.name='Array'][callee.property.name='isArray'])",
  message:
    'Narrow to a plain record with isRecord from src/guards.ts (core-internal) instead of writing the typeof, null and Array.isArray check by hand.',
}
```

This selector was run without type information over core's source at this commit (a lint probe in the work folder, not part of the census). It reports exactly the 12 escapes, the 3 `json.ts` copies and the definition at `packages/core/src/guards.ts:3`. All in one change, or `pnpm lint` fails: replace the 15 copies, and give `guards.ts:3` its own `// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.`. The existing disable at `guards.ts:1` covers only line 2, the declaration `SHARED_HELPERS` refuses.

willowforms#357 already tracks the shared-helper guard missing core's `jsonToString` and `childNodesOf`; it is not raised again here.

Convention line for pattern-2 (vague), for `docs/THREAT_MODEL.md`: "Core compiles an author's pattern only through `compiledPattern` in `src/validation.ts`, which uses `RE2JS.compile`; never `new RegExp` on document text."

## Scope

The scan covers the 21 TypeScript files under `packages/core/src`, tests skipped, with `tsconfig.json` from `packages/core`. Five files are opaque because they implement a module a convention names. The manifest's one dependency, `re2js`, was classified: `RE2JS.compile` is the pattern sink, and its other exports do no job. SRS rows the readers quoted state behaviour, not how code does it, and were not made into rules. Invariant 1 (no React or component library) is about imports, which a call census cannot count; the lint block at `eslint.config.js:207-244` enforces it. The appendix holds the families, conduits, escapes and audit notes.
