# Pattern census: packages/kit-html

**The run is unconfirmed: the `Patterns` line reads UNCONFIRMED.** It ran unattended, so nobody confirmed the sinks, conventions and conduits at the gate. No check failed; the run record says `partial`, as CATALOG.md requires for an UNCONFIRMED line.

**Decisions earlier runs settled (R12).** This is the first run at scope `packages/kit-html`. Four pattern-census runs came before it, and none has a `settled.jsonl`, so every item on their decision lists is still open or settled without a record, for the owner to say which: scope `.` at `8e92d4c` (7 items), `packages/designer` (4 items, PR #358, open), `packages/core` (4 items, PR #368, open) and `packages/renderer` (3 items, PR #369, open). Three of them name kit-html, and all three are still open at this commit: the scope `.` run's item 4 (move `oneOf` into the renderer's kit prop readers; `oneOf` is still declared at `packages/kit-html/src/renderers.tsx:26`), its item 5 (say next to kitprops-1 why the Repeaters call `onChange` directly; `CLAUDE.md:83` says nothing about it) and the renderer run's item 1 (export `isRecord` from `@willowforms/core`; it is still core-internal). The core run's item 1 is willowforms#366 and the designer run's item 2 is willowforms#357, both open.

```
Pattern census: packages/kit-html (scope packages/kit-html)  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08  definitions 68d841ad8bec72651822f980635e23a528a0f5f5fc066e9c1fbbdbf2cbe9e6e4
Catalog: .claude/clean-code/pattern-census/packages/kit-html/   Work folder: session scratch folder, outside the repo
Jobs: 5 (evalcode, kitprops, log, recordguard, safeurl; 1 closed, 4 partial)   Patterns: UNCONFIRMED
Scanner cases: 10 of 10 (verify: 10 cases, 12 expected, 12 got, 0 problems; same result before and after the audit fix; lookalike, the negative case, expects no site, produced none, and is outside verify's count)   PASS
Sites: 114 (3 same_as, 3 inside conduits)   Blocked: 0   Opaque: 0
Off-pattern families: 2
Audit: 102 sampled, 0 scanner errors upheld (round 2; round 1 upheld 2 of 104, fixed in the scanner)   PASS
Escape sample: 3 files read over 1 round, 2 escapes   PASS
Canaries: 5 of 5 behaved as planted (verify: 4 cases, 5 expected, 5 got, 0 problems; the negative produced no site; all 5 canary sites labelled in agreement in both audit rounds; the first canary scan was given the overlay folder as a relative path, so no canary site mapped to a repo path and verify refused the empty result (exit 2); rescanned with the absolute path, unchanged expectations passed, and passed again after the scanner fix)   PASS
Known sites: none given
Spend: $2.83 estimated from tokens; no per-run cap was set (R8 asks for one)
Since last run: first run at this scope
```

Read these with it:
- **How it relates to the earlier runs.** The scope `.` run counted kit-html inside the whole repo. This run counts only the 3 TypeScript files under `packages/kit-html/src`, tests skipped. It reuses the renderer run's jobs and most of its rules, re-quoted at this commit, and adds the rules written for kits: `docs/spec/02-kit-contract.md:85` and `:274`, `docs/spec/03-components.md:320`, `CLAUDE.md:84` (`fillText`) and the kit `Image` row at `02-kit-contract.md:155`. Different scope and definitions, so no trend.
- **Approval:** the owner's standing instruction in chat to keep running upkeep entries with no spend limit; no per-run cap was set (R8 asks for one). Spend counts subagent tokens at Sonnet's list input price, $2 per million. It leaves out the coordinating session and caching discounts.
- **No percentage is shown, and more reading would not change that.** All 3 files in the escape population were read. The bound charges each stratum by sites per file, and the one file with sites holds them all, so every stated rule with sites has a range wider than 20 points. Use the counts.
- **One escape round.** Both escapes are in partial jobs: hand-written enumerated prop reads (kitprops) and one hand-written record check (recordguard). No sink or call shape could have caught them, and every file was already read.
- **Audit.** Round 1 labelled 104 real sites blind; the strongest model upheld both disagreements: `Heading` (`renderers.tsx:177`) returns the element `createElement` builds, so its body is `render`, but the scanner counted a function as a component only when it returned JSX. The scanner now counts a returned `createElement` or `cloneElement` call as markup; the scanner cases passed again, the rescan moved those two sites (`:182`, `:186`) from `other:str>str` to `render:str>str` and changed nothing else, and round 2 (new seed) agreed on all 102.
- **Dependency sinks differ from the renderer run on purpose.** `isRequired` and `itemLimits` from `@willowforms/core` are classified as doing no job here. A kit gets no form data or evaluator (`NodeRendererProps`), and called without data both functions skip every guarded rule (`packages/core/src/validation.ts:349` and `:363`), so kit-html's fallback calls evaluate nothing. That matches `02-kit-contract.md:92` ("without it, kits can only establish unconditional required rules from the node"). The renderer run classified them `host-evaluator`, which is right there, because the renderer passes both.

## running author-written code (evalcode, partial): 0 families, 0 sites, at most 6 missed (95%)

- evalcode-1 docs/spec/09-actions.md:9 (2026-09-04) "The source must not be passed to `eval`, `Function`, or an equivalent main-realm executor.": no percentage: the scope holds no site of the job
- evalcode-2 docs/ARCHITECTURE.md:161 (2026-08-25), evalcode-3 docs/ARCHITECTURE.md:162 (2026-08-25), evalcode-4 docs/spec/07-bindings.md:61 (2026-09-07), evalcode-7 docs/spec/02-kit-contract.md:274 (2026-08-26): no percentage: the scope holds no site of the job
- evalcode-5 docs/spec/02-kit-contract.md:85 (2026-08-26) "A renderer never sees a `PropValue`, never resolves a translation, and never evaluates an expression — that happens once, in the renderer, for every kit.": no percentage: the scope holds no site of the job
- evalcode-6 docs/spec/03-components.md:320 (2026-09-05) "`FormRenderer` supplies these resolved counts through `NodeRendererProps.itemLimits`; kits do not evaluate guards themselves.": no percentage: the scope holds no site of the job
- Off-pattern families: none

No call of `eval`, `Function`, `node:vm` or a host evaluator was found. The discovery scan (`scan/discover.mjs` in the work folder) lists 8 calls of `isRequired` and 1 of `itemLimits`, each a default for a prop the renderer did not pass.

## kit prop reading and value reporting (kitprops, partial): 9 families, 103 sites, at most 799 missed (95%)

- kitprops-1 CLAUDE.md:83 (2026-11-15) "`str`, `num`, `bool`, `changed`, `requiredProps` (`@willowforms/renderer`): kit prop readers.": 95 of 103 found sites; no percentage: range 10.53% to 99.11%; all 3 files were read
- kitprops-2 CLAUDE.md:84 (2026-12-08) "`fillText` (`@willowforms/renderer`): replaces `{name}` placeholders in a document's text; unknown ones stay as written.": 3 of 103 found sites; no percentage: range 0.33% to 88.91%
- kitprops-3 docs/spec/02-kit-contract.md:264 (2026-12-08) "`@willowforms/renderer` exports the prop readers both shipped kits use: `str` ..., `changed` ... and `fillText` ...": 98 of 103 found sites; no percentage: range 10.86% to 99.44%
- kitprops-4 eslint.config.js:80 (2026-12-08) "'Kit prop helpers (str, num, bool, changed, requiredProps, fillText) are exported from @willowforms/renderer. Import them instead of redeclaring.',": 98 of 103 found sites; no percentage: range 10.86% to 99.44%
- Off-pattern families:
  - `render:oneOf>oneOf`  3 sites  1 file  history: the sole committer 100%
  - `handler:onChange>onChange`  2 sites  1 file  history: the sole committer 100%

kitprops-1 and kitprops-2 share no family (one names five readers, the other `fillText`), which CONVENTIONS.md calls a contradiction; kitprops-3 and -4 state both. `render:oneOf` is kit-html's private enumerated-value reader (`renderers.tsx:26`) at `:525`, `:710` and `:806`. `handler:onChange` is the Repeater's remove and add buttons (`:103`, `:115`). `census` also counts 1 escape: hand-written enumerated reads in `renderers.tsx` (lines in the appendix).

## logging (log, closed): 0 families, 0 sites, at most 6 missed (95%)

- log-1 eslint.config.js:150 (2026-08-25) "'no-console': ['error', { allow: ['warn', 'error'] }],": no percentage: the scope holds no site of the job
- Off-pattern families: none

## narrowing to a plain record (recordguard, partial): 0 families, 0 sites, at most 8 missed (95%)

- recordguard-1 CLAUDE.md:79 (2026-11-15) "`isRecord` (core `src/guards.ts`, internal): true for non-null, non-array objects.": no percentage: the scope holds no site of the job
- recordguard-2 eslint.config.js:70 (2026-12-08), recordguard-3 docs/reinvention-ledger.md:14 (2026-12-08): no percentage: the scope holds no site of the job
- Off-pattern families: none

`census` counts 1 escape for recordguard: `BreadcrumbsNode` writes the check by hand at `renderers.tsx:885`. kit-html cannot import `isRecord` (core-internal), and the kit lint block (`eslint.config.js:287-290`) refuses a local declaration of it.

## document URLs and CSS (safeurl, partial): 3 families, 11 sites, at most 66 missed (95%)

- safeurl-1 docs/spec/03-components.md:130 (2026-08-26) "`safeHref` allows http, https, mailto, tel and relative addresses, and strips nothing": 2 of 11 found sites; no percentage: range 2.59% to 88.31%
- safeurl-2 docs/spec/06-inspector.md:275 (2026-11-24) "Dedicated image properties permit image fetching through a shared image-source allowlist; raw CSS continues to reject URL functions.": 9 of 11 found sites; no percentage: range 11.68% to 97.40%
- safeurl-3 docs/spec/01-document-model.md:149 (`safeDeclarations`), safeurl-4 docs/spec/01-document-model.md:164 (`safeStyleValue`), safeurl-5 docs/spec/01-document-model.md:143 (`styleSheetFor`): no percentage: no site matches the rule (stale)
- safeurl-6 docs/THREAT_MODEL.md:15, safeurl-7 docs/THREAT_MODEL.md:16, safeurl-8 docs/spec/02-kit-contract.md:155: no percentage: vague
- Off-pattern families: none

`render:backgroundImageStyle` has 7 sites, `render:safeHref` 2 (`Link` at `:851`, `Breadcrumbs` at `:887`) and `render:safeImageSource` 2 (`Image` at `:555` and `:562`). safeurl-4 is stale only in the count: `boxBackground` calls `safeStyleValue` at `:476`, but the declared conduit carries `backgroundImageStyle`, its other call, so that call is inside the conduit.

## Decision list

1. Enumerated props are read three ways: through kit-html's private `oneOf` (3 sites, off-pattern), by hand (the kitprops escape: ternary narrowings at `renderers.tsx:46`, `:183`, `:504`, `:528`, `:550`, and single-value tests at `:537`, `:606`, `:827`, `:852`), and through the five shared readers for everything else. This is the scope `.` run's open item 4. Default: move `oneOf` into `packages/renderer/src/kit-props.ts`, export it, use it at the 3 sites and the 5 ternary narrowings, add it to `CLAUDE.md:83`, and add the lint entry below in the same change. Leave the single-value tests and the number check at `:829`.
2. `handler:onChange`, 2 sites: the Repeater's buttons report the whole row list through `onChange` without `changed`. This is the scope `.` run's open item 5. Default (as there): keep, and say why next to kitprops-1, so a later `onChange` event on Repeater does not leave these silent.
3. `BreadcrumbsNode` writes the `isRecord` check by hand (`renderers.tsx:885`, 1 escape), because kit-html cannot import `isRecord`. Default: the renderer run's item 1 (export `isRecord` from `@willowforms/core`), then replace this copy and add the kit lint entry below in the same change. Related: willowforms#366, #357.
4. `isRequired` and `itemLimits` are `none` in this scope's sink table and `host-evaluator` in the renderer's. Default: keep both; the difference is whether the caller can pass form data.
5. safeurl-3, -4 and -5 are stale in this scope, and the stated safeurl rules share no family, as do kitprops-1 and -2 (CONVENTIONS.md calls both a contradiction). Default: none needed; each rule names a different helper.

## Prevention drafts (nothing was edited)

The lint probe is a fixed script in the work folder (`lint-probe/probe.mjs`, and `probe-any.mjs`, the same script with the folder as an argument). It runs each selector below alone, under the repo's own ESLint and typescript-eslint parser without type information, over the source files at this commit. It is not part of the census. Every entry goes in the kit block at `eslint.config.js:287-290`, which also covers kit-mui, so both kits were probed. The two new consts below are each appended to that block's existing list (`eslint.config.js:289`), never put in a list of their own: a later flat-config block replaces an earlier one's options for the same rule. With both, the list reads `['error', SHARED_HELPERS, KIT_PROP_HELPERS, KIT_DIRECT_ONCHANGE, INLINE_RECORD_CHECK]`.

- **Largest off-pattern family, `render:oneOf` (decision 1):** add `oneOf` to `KIT_PROP_NAME` (`eslint.config.js:74`) and to the message at `:80`, so `KIT_PROP_HELPERS` refuses a module-scope copy. The probe prints 1 report in kit-html, at `renderers.tsx:26` (the declaration the move deletes), and 0 in kit-mui. It must land with the move, or `pnpm lint` fails.
- **`handler:onChange` (decision 2):** the scope `.` run's `KIT_DIRECT_ONCHANGE`, appended to the kit block's list (`CallExpression[callee.type='Identifier'][callee.name='onChange']`, message "Report a value with `changed` from @willowforms/renderer: it calls onChange, then the node's onChange event."). The probe prints 2 reports in kit-html (`:103`, `:115`) and 2 in kit-mui (`renderers.tsx:184`, `:196`); at decision 2's default each of the 4 lines carries a reasoned `eslint-disable-next-line`.
- **recordguard (decision 3):** the renderer run's `INLINE_RECORD_CHECK` selector, appended to the kit block's list. The probe prints 1 report in kit-html (`:885`) and 1 in kit-mui (`renderers.tsx:826`); replace both in the same change, or `pnpm lint` fails.

Convention line for safeurl-8 (vague), for `docs/spec/02-kit-contract.md`: "A kit's `Image` passes `src` through `safeImageSource` (`@willowforms/core`), and a decorative background through `backgroundImageStyle`."

## Scope

The scan covers the 3 TypeScript files under `packages/kit-html/src`, tests skipped, with `tsconfig.json` from `packages/kit-html` and `@willowforms/core` and `@willowforms/renderer` resolved to their source. No file is opaque. The manifest's dependencies were classified: from `@willowforms/core`, the six URL and CSS gates are safeurl sinks and `jsonToString`, `optionEntry`, `optionValue`, `isRequired` and `itemLimits` do no job; from `@willowforms/renderer`, the six kit prop readers and the `onChange` prop are kitprops sinks; the peer dependencies `react` and `react-dom` do no job. `oneOf` and the three conduits (`boxBackground`, `RadioContext.onSelect`, `RadioGroupNode.onSelect`) come unchanged from the scope `.` run, whose user confirmed them. SRS rows the readers quoted state behaviour rather than how code does it, and were not made into rules. The appendix holds the families, conduits, escapes, the readers' rejected items and the audit rulings.
