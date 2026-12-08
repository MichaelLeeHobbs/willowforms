# Pattern census: packages/kit-mui

**The run is unconfirmed: the `Patterns` line reads UNCONFIRMED.** It ran unattended, so nobody confirmed the sinks, conventions and conduits at the gate. No check failed; the run record says `partial`, as CATALOG.md requires for an UNCONFIRMED line.

**Decisions earlier runs settled (R12).** This is the first run at scope `packages/kit-mui`. Four pattern-census runs came before it and none has a `settled.jsonl`, so every item on their decision lists is still open or settled without a record, for the owner to say which: scope `.` at `8e92d4c` (7 items), `packages/designer` (4 items, PR #358, open), `packages/core` (4 items, PR #368, open) and `packages/renderer` (3 items, PR #369, open). Three of them reach this package, and all three are still open at this commit. The scope `.` run's item 5 (keep the Repeaters' direct `onChange` calls and say so next to the kit readers rule): `CLAUDE.md` says nothing about it, and the two calls are this run's only off-pattern family. Its item 4 (move kit-html's `oneOf` into the renderer's readers): `oneOf` is still declared at `packages/kit-html/src/renderers.tsx:26`, and kit-mui still writes enumerated checks inline (for example `ImageNode`'s `fit` at `renderers.tsx:528`; decision 4). The renderer run's item 1 (export `isRecord` from `@willowforms/core`): not done, and kit-mui writes the check by hand too (decision 2).

```
Pattern census: packages/kit-mui (scope packages/kit-mui)  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08  definitions f5f622ab760c4aa5299d65b91ff21849072569ca4537c271ca7b459cef081a50
Catalog: .claude/clean-code/pattern-census/packages/kit-mui/   Work folder: session scratch folder, outside the repo
Jobs: 5 (evalcode, kitprops, log, recordguard, safeurl; 1 closed, 4 partial)   Patterns: UNCONFIRMED
Scanner cases: 10 of 10 (verify: cases 10, expected 12, got 12, problems 0; the negative case, lookalike, expects no site and verify reported no extra site)   PASS
Sites: 112 (3 same_as, 0 inside conduits)   Blocked: 0   Opaque: 0
Off-pattern families: 1
Audit: 99 sampled, 0 scanner errors upheld   PASS
Escape sample: 5 files read over 1 round, 2 escapes   PASS
Canaries: 5 of 5 behaved as planted (verify: cases 4, expected 7, got 7, problems 0; the negative produced no site)   PASS
Known sites: none given
Spend: $2.12 estimated from tokens; no per-run cap was set (R8 asks for one)
Since last run: first run at this scope
```

Read these with it:
- **How it relates to the earlier runs.** The scope `.` run counted kit-mui inside the whole repo; this run counts only the 5 TypeScript files under `packages/kit-mui/src`, tests skipped. It reuses the renderer run's rules for evalcode, kitprops, log, recordguard and safeurl, re-quoted at this commit, adds two kit contract rules for evalcode, `CLAUDE.md:84` (`fillText`) for kitprops and the kit contract's image row for safeurl, and drops the renderer README rule. Different scope and definitions, so no trend.
- **Approval:** the owner's standing instruction in chat to keep running upkeep entries with no spend limit; no per-run cap was set (R8 asks for one). Spend counts 1,058,971 subagent tokens at the Sonnet list input price used by the earlier runs ($2 per million). It leaves out the coordinating session and caching discounts.
- **No percentage is shown, and more reading would not change that.** The escape population is 5 files and all 5 were read. The bound still allows up to 775 missed kitprops sites beside the 100 found, because it charges each stratum several times its sites per file even when every file was read, so every stated rule with sites has a range wider than 20 points. Use the counts.
- **One escape round.** Both escapes are partial jobs written by hand in `renderers.tsx`, with no scanner cause to fix, and every file was already read. kitprops: `ProgressNode` tests `props['value']` with `num`'s own check (`renderers.tsx:770`) because it needs to know the value is absent, which `num` cannot say, and `BreadcrumbsNode` reads a crumb's label with its own string check and the crumb's position as the fallback (`:827`), where `str` would show a number label as text; kit-html does the same at `renderers.tsx:886`. The kitprops escape also covers the enumerated props kit-mui reads with its own comparison and fallback, which the reader missed and review found (the appendix lists each; decision 4). recordguard: the crumb record check at `:826` (decision 2). The reader's `fieldLayout` items, at `:311` and `:372`, were rejected: `fieldLayout` returns an object, not a reader's value, and its own reader calls are already sites. One escape record per job and file, so none of this changes a count.
- **Audit.** All 99 real sites drawn were labelled blind by fresh readers, and every label agreed with the scanner.
- **Dependency sinks.** `isRequired` and `itemLimits` from `@willowforms/core` are classified as doing no job here, where the renderer run made them evalcode sinks. kit-mui calls them with a node only (`renderers.tsx:144`, `:259`), and with no data they read unconditional rules and run no evaluator (`packages/core/src/validation.ts:340-366`).

## running author-written code (evalcode, partial): 0 families, 0 sites, at most 6 missed (95%)

- evalcode-1 docs/spec/09-actions.md:9 (2026-09-04) "The source must not be passed to `eval`, `Function`, or an equivalent main-realm executor.": no percentage: the scope holds no site of the job
- evalcode-2 docs/ARCHITECTURE.md:161, evalcode-3 docs/ARCHITECTURE.md:162, evalcode-4 docs/spec/07-bindings.md:61: no percentage: the scope holds no site of the job
- evalcode-5 docs/spec/02-kit-contract.md:85 (2026-08-26) "A renderer never sees a `PropValue`, never resolves a translation, and never evaluates an expression — that happens once, in the renderer, for every kit.": no percentage: the scope holds no site of the job
- evalcode-6 docs/spec/02-kit-contract.md:274 (2026-08-26) "**Expression evaluation.** The host injects an evaluator and owns the sandbox.": no percentage: the scope holds no site of the job
- Off-pattern families: none

No call of `eval`, `Function`, `node:vm` or an injected evaluator was found, as evalcode-5 requires of a kit.

## kit prop reading and value reporting (kitprops, partial): 11 families, 100 sites, at most 775 missed (95%)

- kitprops-1 CLAUDE.md:83 (2026-11-15) "`str`, `num`, `bool`, `changed`, `requiredProps` (`@willowforms/renderer`): kit prop readers.": 95 of 100 found sites; no percentage: range 88 points wide
- kitprops-2 docs/spec/02-kit-contract.md:264 (2026-12-08) "`@willowforms/renderer` exports the prop readers both shipped kits use: `str` (display text with a fallback), ...": 98 of 100 found sites; no percentage: range 88 points wide
- kitprops-3 eslint.config.js:80 (2026-12-08) "'Kit prop helpers (str, num, bool, changed, requiredProps, fillText) are exported from @willowforms/renderer. ...": 98 of 100 found sites; no percentage: range 88 points wide
- kitprops-4 CLAUDE.md:84 (2026-12-08) "`fillText` (`@willowforms/renderer`): replaces `{name}` placeholders in a document's text; unknown ones stay as written.": 3 of 100 found sites; no percentage: range 88 points wide
- Off-pattern families:
  - `handler:onChange>onChange`  2 sites  history: the sole committer 100%

kitprops-2 and -3 name all six readers. kitprops-1 names five and leaves out `fillText`, so the 3 `render:fillText>str` sites follow kitprops-2 to -4 but not kitprops-1 (95 conforming against 98). kitprops-4 names `fillText` alone, so its count is that reader's share. kitprops-1 and kitprops-4 share no family (decision 3). The off-pattern family is the Repeater's Remove and Add buttons (`renderers.tsx:184`, `:196`), which call `onChange` with the whole list (decision 1).

## logging (log, closed): 0 families, 0 sites, at most 6 missed (95%)

- log-1 eslint.config.js:150 (2026-08-25) "'no-console': ['error', { allow: ['warn', 'error'] }],": no percentage: the scope holds no site of the job
- Off-pattern families: none

## narrowing to a plain record (recordguard, partial): 0 families, 0 sites, at most 8 missed (95%)

- recordguard-1 CLAUDE.md:79 (2026-11-15) "`isRecord` (core `src/guards.ts`, internal): true for non-null, non-array objects.": no percentage: the scope holds no site of the job
- recordguard-2 eslint.config.js:70 (2026-12-08), recordguard-3 docs/reinvention-ledger.md:14 (2026-12-08): no percentage: the scope holds no site of the job
- Off-pattern families: none

`census` counts 1 escape for recordguard, in `renderers.tsx` (decision 2).

## document URLs and CSS (safeurl, partial): 4 families, 12 sites, at most 72 missed (95%)

- safeurl-1 docs/spec/03-components.md:130 (2026-08-26) "`safeHref` allows http, https, mailto, tel and relative addresses, and strips nothing": 2 of 12 found sites; no percentage: range 85 points wide
- safeurl-2 docs/spec/06-inspector.md:275 (2026-11-24) "Dedicated image properties permit image fetching through a shared image-source allowlist; raw CSS continues to reject URL functions.": 9 of 12 found sites; no percentage: range 85 points wide
- safeurl-4 docs/spec/01-document-model.md:164 (2026-08-31) "A single style _value_ is judged more strictly than a declaration list, by `safeStyleValue` in core.": 1 of 12 found sites; no percentage: range 85 points wide
- safeurl-3 docs/spec/01-document-model.md:149 (`safeDeclarations`), safeurl-5 docs/spec/01-document-model.md:143 (`styleSheetFor`): no percentage: no site matches the rule (stale)
- safeurl-6 docs/THREAT_MODEL.md:15, safeurl-7 docs/THREAT_MODEL.md:16, safeurl-8 docs/spec/02-kit-contract.md:155 ("An `Image` src carries no arbitrary scheme"): no percentage: the convention is vague
- Off-pattern families: none

Each rule governs one kind of content, so a rule's count is its share of the job. Every family follows one rule: links through `safeHref`, images and backgrounds through `safeImageSource` and `backgroundImageStyle`, and the Box background colour through `safeStyleValue`.

## Decision list

1. `handler:onChange>onChange`, 2 sites: the Repeater's Remove and Add buttons call `onChange` directly instead of `changed` (`renderers.tsx:184`, `:196`), off-pattern for every kitprops rule. `docs/spec/03-components.md:314` says both kits report the list "through the repeater's ordinary `onChange` address", and the Repeater declares no events (`definitions.ts:341`), so `changed` would add nothing today. This is the scope `.` run's item 5, still open. Default: keep; add the exception to `CLAUDE.md:83` and the lint entry drafted below in one change, so a Repeater event added later is not silently skipped.
2. kit-mui narrows a crumb to a record by hand (`renderers.tsx:826`; kit-html does the same at `renderers.tsx:885`). `isRecord` is core-internal (`CLAUDE.md:79`), and the kit block (`eslint.config.js:287-290`) applies `SHARED_HELPERS`, which refuses a local `isRecord`, so a kit cannot share the one helper. This is the renderer run's item 1 (PR #369), still open; related: willowforms#366 (core's copies). Default: as the renderer run proposed, export `isRecord` from `@willowforms/core`, and in the same change replace both kits' copies and add the kit lint entry drafted below.
3. Two pairs of stated rules share no family, which CONVENTIONS.md calls a contradiction. kitprops-1 (`CLAUDE.md:83`, 2026-11-15, five readers) and kitprops-4 (`CLAUDE.md:84`, 2026-12-08, `fillText`) both cover the whole package. Default: none needed; each names a different helper. The stated safeurl rules share no family either, and safeurl-3 and safeurl-5 are stale in this scope. Default: none needed; a kit emits no declaration block or stylesheet, and the rules cover different content (as in every earlier run).
4. kit-mui reads enumerated props by hand, each with its own comparison and fallback (in `renderers.tsx`, each listed in the appendix; for example `ImageNode`'s `fit` at `:528`). kit-html reads them through its private `oneOf` (`packages/kit-html/src/renderers.tsx:26`). This is the scope `.` run's item 4, still open. Default: move `oneOf` to `packages/renderer/src/kit-props.ts`, use it in both kits, and add it to the readers list at `CLAUDE.md:83`. `:249` and `:410` already read the prop with `str` first, and `:410` and `:502` map the value to a Material UI name, which a plain `oneOf` cannot do; those keep their mapping after the `oneOf` read.

## Prevention drafts (nothing was edited)

Lint entry for the off-pattern family, for decision 1 at its default. Put it in the kit block at `eslint.config.js:287-290` as a third entry after `KIT_PROP_HELPERS`, not in a new block: a later block replaces an earlier block's options for the same rule.

```js
const KIT_DIRECT_ONCHANGE = {
  selector: "CallExpression[callee.type='Identifier'][callee.name='onChange']",
  message:
    "Report a value with changed from @willowforms/renderer: it calls onChange, then the node's onChange event.",
}
```

The lint probe is a fixed script in the work folder (`lint-probe/probe.mjs`) that runs this selector alone, under the repo's own ESLint and typescript-eslint parser without type information, over all 11 TypeScript files the kit block matches at this commit, tests included. It is not part of the census. It printed 4 reports: `packages/kit-mui/src/renderers.tsx` lines 184 and 196, and `packages/kit-html/src/renderers.tsx` lines 103 and 115. Each needs a reasoned `eslint-disable-next-line no-restricted-syntax` in the same change, or `pnpm lint` fails.

For decision 2 at its default, add the renderer run's `INLINE_RECORD_CHECK` const as a fourth entry in the same kit block. The same probe ran that selector over the same 11 files and printed 2 reports: `packages/kit-mui/src/renderers.tsx:826` and `packages/kit-html/src/renderers.tsx:885`. Replace both in the same change.

Convention line for decision 1, for `CLAUDE.md` after line 83: "A Repeater reports its whole list by calling `onChange` directly, as `docs/spec/03-components.md` says; it declares no events, so `changed` would add nothing."

Convention line for safeurl-8 (vague), for `docs/spec/02-kit-contract.md`: "A kit passes an `Image` src through `safeImageSource` and a link through `safeHref`, both from `@willowforms/core`."

## Scope

The scan covers the 5 TypeScript files under `packages/kit-mui/src`, tests skipped, with `tsconfig.json` from `packages/kit-mui` and `@willowforms/core` and `@willowforms/renderer` resolved to their source. No file is opaque: the readers' module, `packages/renderer/src/kit-props.ts`, is outside the scope. The manifest was classified: from `@willowforms/core`, `safeHref`, `safeImageSource`, `backgroundImageStyle` and `safeStyleValue` are safeurl sinks, and `isRequired`, `itemLimits`, `jsonToString`, `optionEntry`, `optionValue`, `backgroundImageProps` and `backgroundImageDefaults` do no job; from `@willowforms/renderer`, the six readers and `NodeRendererProps.onChange` are kitprops sinks. `@emotion/cache`, `@emotion/react`, `@mui/material`, `@mui/stylis-plugin-rtl`, `react`, `react-dom` and `stylis` do no job. No written rule names `optionEntry` and `optionValue`, the shared option readers both kits use, so they are not counted. SRS rows the readers quoted state behaviour rather than how code does it, and were not made into rules. The appendix holds the families, the escapes, the readers' rejected items and the owners.
