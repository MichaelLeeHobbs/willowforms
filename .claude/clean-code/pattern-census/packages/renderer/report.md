# Pattern census: packages/renderer

**The run is unconfirmed: the `Patterns` line reads UNCONFIRMED.** It ran unattended, so nobody confirmed the sinks, conventions and conduits at the gate. No check failed; the run record says `partial`, as CATALOG.md requires for an UNCONFIRMED line.

**Decisions earlier runs settled (R12).** This is the first run at scope `packages/renderer`. Three pattern-census runs came before it, and none has a `settled.jsonl`, so every item on their decision lists is still open or settled without a record, for the owner to say which: scope `.` at `8e92d4c` (7 items), `packages/designer` (4 items, branch `claude/upkeep-pattern-census`, PR #358, open) and `packages/core` (4 items, branch `claude/upkeep-pattern-census-core`, PR #368, open). The one item that names the renderer, the scope `.` run's item 4 (move kit-html's `oneOf` into `packages/renderer/src/kit-props.ts`), is still open at this commit: `oneOf` is declared at `packages/kit-html/src/renderers.tsx:26` and the renderer has none. The core run's item 1 is willowforms#366, still open.

```
Pattern census: packages/renderer (scope packages/renderer)  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08  definitions 76cf3f2d866f723adbea94439b7db70a2457cc7e7602cecf1cd8c7c0f584311d
Catalog: .claude/clean-code/pattern-census/packages/renderer/   Work folder: session scratch folder, outside the repo
Jobs: 5 (evalcode, kitprops, log, recordguard, safeurl; 1 closed, 4 partial)   Patterns: UNCONFIRMED
Scanner cases: 11 of 11 (verify: 10 cases, 12 expected, 12 got, 0 problems; lookalike expects no site and produced none)   PASS
Sites: 8 (0 same_as, 0 inside conduits)   Blocked: 0   Opaque: 6 (calls and references in 1 file)
Off-pattern families: 0
Audit: 8 sampled, 0 scanner errors upheld   PASS
Escape sample: 1 file read over 1 round, 1 escape   PASS
Canaries: 5 of 5 behaved as planted (verify: 4 cases, 5 expected, 5 got, 0 problems; the negative produced no site; the first verify reported the two wrapper sites as call 2 on their lines where the planted expectation said 1, and SCAN.md's ID rule gives 2 because `useMemo(` starts first, so those two IDs were corrected, families unchanged, and verify rerun)   PASS
Known sites: none given
Spend: $1.08 estimated from tokens; no per-run cap was set (R8 asks for one)
Since last run: first run at this scope
```

Read these with it:
- **How it relates to the earlier runs.** The scope `.` run counted the renderer as part of the whole repo with jobs docload, evalcode, kitprops, log and safeurl. This run counts only the 2 TypeScript files under `packages/renderer/src`, tests skipped. It reuses the earlier rules for evalcode, kitprops, log and safeurl, re-quoted at this commit, adds the renderer README's evaluator rule and recordguard (`isRecord`, which the renderer's lint block refuses to redeclare), and drops docload: the renderer takes a document the host already loaded and calls no loader. Different scope and definitions, so no trend.
- **Approval:** the owner's standing instruction in chat to keep running upkeep entries with no spend limit; no per-run cap was set (R8 asks for one). Spend counts subagent tokens at list input price (Sonnet $2, Haiku $1 per million). It leaves out the coordinating session and caching discounts.
- **No percentage is shown, and more reading would not change that.** The escape population is one file (`index.tsx`; `kit-props.ts` is opaque) and it was read. The bound still charges it about three times its sites, so every stated rule with sites has a range 75 points wide. Use the counts.
- **One escape round.** The one escape is recordguard, a partial job: hand-written record checks in `index.tsx`, which no sink can count. There was no scanner cause to fix, and the only file was already read.
- **Audit.** All 8 real sites were labelled blind. One disagreement: the reader put `runActions` at `index.tsx:825` in `render`; the call sits in the arrow `useCallback` binds to `dispatch` and runs when a node event is dispatched, not while drawing, so the ruling went to the scanner (`other`).
- **Dependency sinks.** `isVisible`, `isRequired`, `itemLimits` and `runActions` from `@willowforms/core` carry the `host-evaluator` marker: each runs only the evaluator the host injected, so a call is the renderer running author code. 6 of the 7 evalcode sites are such calls; the seventh is the direct `options.evaluate` call in `resolveProp` (`index.tsx:218`).

## running author-written code (evalcode, partial): 2 families, 7 sites, at most 21 missed (95%)

- evalcode-1 docs/spec/09-actions.md:9 (2026-09-04) "The source must not be passed to `eval`, `Function`, or an equivalent main-realm executor.": 7 of 7 found sites; no percentage: range 75 points wide; the one file was already read
- evalcode-2 docs/ARCHITECTURE.md:161 (2026-08-25) "The host injects one and owns the sandbox (worker or iframe with a restricted global).": 7 of 7 found sites; no percentage: range 75 points wide
- evalcode-3 docs/ARCHITECTURE.md:162 (2026-08-25) "Nothing in this repo should ever add a convenience `eval`-backed default": 7 of 7 found sites; no percentage: range 75 points wide
- evalcode-4 docs/spec/07-bindings.md:61 (2026-09-07) "WillowForms does not evaluate it: the host injects an evaluator and owns the sandbox.": 7 of 7 found sites; no percentage: range 75 points wide
- evalcode-5 packages/renderer/README.md:64 (2026-08-25) "`computed` props need a JS evaluator, which is not bundled. Pass one via `evaluate` and own the sandbox.": 7 of 7 found sites; no percentage: range 75 points wide
- Off-pattern families: none

`render:host-evaluator>host-evaluator` has 4 sites and `other:host-evaluator>host-evaluator` 3. Owners: history: the sole committer, 100% for both. No call of `eval`, `Function` or `node:vm` was found.

## kit prop reading and value reporting (kitprops, partial): 0 families, 0 sites, at most 3 missed (95%)

- kitprops-1 CLAUDE.md:83 (2026-11-15) "`str`, `num`, `bool`, `changed`, `requiredProps` (`@willowforms/renderer`): kit prop readers.": no percentage: the scope holds no site of the job
- kitprops-2 docs/spec/02-kit-contract.md:264 (2026-12-08), kitprops-3 eslint.config.js:80 (2026-12-08): no percentage: the scope holds no site of the job (both are scoped to the kits)
- Off-pattern families: none

The renderer implements the readers in `kit-props.ts`, which is opaque, and calls none of them elsewhere.

## logging (log, closed): 0 families, 0 sites, at most 3 missed (95%)

- log-1 eslint.config.js:150 (2026-08-25) "'no-console': ['error', { allow: ['warn', 'error'] }],": no percentage: the scope holds no site of the job
- Off-pattern families: none

## narrowing to a plain record (recordguard, partial): 0 families, 0 sites, at most 5 missed (95%)

- recordguard-1 CLAUDE.md:79 (2026-11-15) "`isRecord` (core `src/guards.ts`, internal): true for non-null, non-array objects.": no percentage: the scope holds no site of the job
- recordguard-2 eslint.config.js:70 (2026-12-08), recordguard-3 docs/reinvention-ledger.md:14 (2026-12-08): no percentage: the scope holds no site of the job
- Off-pattern families: none

`census` counts 1 escape for recordguard, in `index.tsx`. `isRecord` is not exported from `@willowforms/core`, so the renderer cannot call it, and `eslint.config.js:283-286` applies `SHARED_HELPERS` to the renderer, which refuses a declared `isRecord`. The renderer writes the check inline instead. The copies are counted by the lint probe (Prevention drafts), not by the census.

## document URLs and CSS (safeurl, partial): 1 family, 1 site, at most 3 missed (95%)

- safeurl-5 docs/spec/01-document-model.md:143 (2026-08-31) "The Style tab writes it, `styleSheetFor` in core turns the tree's entries into one stylesheet, and the renderer emits that alongside the form.": 1 of 1 found sites; no percentage: range 75 points wide
- safeurl-1 docs/spec/03-components.md:130 (`safeHref`), safeurl-2 docs/spec/06-inspector.md:275 (`safeImageSource`), safeurl-3 docs/spec/01-document-model.md:149 (`safeDeclarations`), safeurl-4 docs/spec/01-document-model.md:164 (`safeStyleValue`): no percentage: no site matches the rule (stale)
- safeurl-6 docs/THREAT_MODEL.md:15, safeurl-7 docs/THREAT_MODEL.md:16: no percentage: vague
- Off-pattern families: none

The one site is `styleSheetFor` in `FormRenderer` (`index.tsx:880`), whose text goes into the form's one `<style>` element, as safeurl-5 says.

## Decision list

1. The renderer cannot use the shared `isRecord`, so it writes the check by hand: 1 escape in `census`, which the lint probe resolves to 8 copies in `index.tsx`. `isRecord` is core-internal (`CLAUDE.md:79`), and the renderer's lint block refuses a local declaration of it (`eslint.config.js:283-286`), so the renderer cannot share the one helper. Default: export `isRecord` from `@willowforms/core`, replace the 8 copies, say "exported" in `CLAUDE.md:79` and the `SHARED_HELPERS` message, and add the renderer lint entry drafted below in the same change. The other choice: record the renderer's inline checks as deliberate in `docs/reinvention-ledger.md`. Related: willowforms#366 (core's own copies).
2. safeurl-1 to -4 are stale in this scope. Default: none; the renderer emits only the stylesheet, and links, images and declarations are checked in core and the kits.
3. The stated safeurl rules share no family, which CONVENTIONS.md calls a contradiction. Default: none needed; they cover different content (as in every earlier run).

## Prevention drafts (nothing was edited)

No family is off-pattern, so no lint entry for one is drafted. For decision 1, at its default, all in one change:

- `packages/core/src/index.ts`: export `isRecord` from `./guards.js`.
- `eslint.config.js`: a module-level entry beside `SHARED_HELPERS`, and a renderer-only block after the block at lines 283-286, which repeats `SHARED_HELPERS` because a later block replaces an earlier block's options for the same rule:

```js
const INLINE_RECORD_CHECK = {
  selector:
    ":not(LogicalExpression) > LogicalExpression:has(BinaryExpression[left.operator='typeof'][right.value='object']):has(CallExpression[callee.object.name='Array'][callee.property.name='isArray'])",
  message:
    'Narrow to a plain record with isRecord from @willowforms/core instead of writing the typeof, null and Array.isArray check by hand.',
}

{
  files: ['packages/renderer/src/**/*.{ts,tsx}'],
  rules: { 'no-restricted-syntax': ['error', SHARED_HELPERS, INLINE_RECORD_CHECK] },
},
```

The lint probe is a fixed script in the work folder (`lint-probe/probe.mjs`) that runs this selector alone, under the repo's own ESLint and typescript-eslint parser without type information, over the renderer's 2 source files at this commit. It is not part of the census. It printed 8 reports, all in `packages/renderer/src/index.tsx`: lines 176, 202, 238, 258, 648, 775, 779 and 816. Replace all 8 in the same change, or `pnpm lint` fails. The rule does not reach `packages/core/src/guards.ts`, so the helper's definition needs no new disable line for it. willowforms#366 drafts the same selector for core; if both land, share the one const.

Convention line for safeurl-6 (vague), for `docs/THREAT_MODEL.md`: "The renderer emits document CSS only as the text `styleSheetFor` (core) returns, in its one `<style>` element; it never writes a document's CSS into a `style` attribute."

## Scope

The scan covers the 2 TypeScript files under `packages/renderer/src`, tests skipped, with `tsconfig.json` from `packages/renderer` and `@willowforms/core` resolved to its source. `src/kit-props.ts` is opaque: it implements the kit prop readers CLAUDE.md names. The manifest's dependency `@willowforms/core` was classified: `isVisible`, `isRequired`, `itemLimits`, `validateField`, `validateForm` and `runActions` run the host's evaluator (evalcode), its six URL and CSS gates are safeurl sinks, and the other exports the renderer imports do no job; the peer dependency `react` does no job. Rules written for core alone (`CLAUDE.md:33`, `docs/THREAT_MODEL.md:13`) were not made into rules here. SRS rows the readers quoted state behaviour rather than how code does it, and were not made into rules. The appendix holds the families, the escape, the readers' rejected items and the audit ruling.
