# Pattern census: apps/playground

**The run is unconfirmed: the `Patterns` line reads UNCONFIRMED.** It ran unattended, so nobody confirmed the sinks, conventions and conduits at the gate. No check failed; the run record says `partial`, as CATALOG.md requires for an UNCONFIRMED line.

**Decisions earlier runs settled (R12).** This is the first run at scope `apps/playground`. Six pattern-census runs came before it and none has a `settled.jsonl`, so every item on their decision lists is still open or settled without a record, for the owner to say which: scope `.` at `8e92d4c` (7 items), `packages/designer` (4 items, PR #358, open), `packages/core` (4 items, PR #368, open), `packages/renderer` (3 items, PR #369, open), `packages/kit-html` (5 items, PR #371, open) and `packages/kit-mui` (4 items, PR #372, open). Two reach this app. The scope `.` run's item 1 (say in `12-api.md` that the boot-time check is for a document the host already holds) looks settled without a record: `docs/spec/12-api.md:35-36` now says that `validateDocument` alone is for a document the host already holds and a stored or imported value goes through `loadDocument` first (last changed in #296), and this run quotes it as docload-3. The designer run's item 2 (willowforms#357: `SHARED_HELPERS` leaves out `copyText`, `jsonToString` and `childNodesOf`) is still open, and that guard covers this app through `eslint.config.js:283-286`.

```
Pattern census: apps/playground (scope apps/playground)  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08  definitions 30e726b1d5e70c490b7164c356fac656f989a3126df3a9223183e2d41f6ec348
Catalog: .claude/clean-code/pattern-census/apps/playground/   Work folder: session scratch folder, outside the repo
Jobs: 5 (docload, evalcode, log, themebridge, translation; 1 closed, 4 partial)   Patterns: UNCONFIRMED
Scanner cases: 10 of 10 (verify: cases 10, expected 12, got 12, problems 0; the negative case, lookalike, expects no site and verify reported no extra site)   PASS
Sites: 3 (0 same_as, 1 inside conduits)   Blocked: 0   Opaque: 0
Off-pattern families: 0
Audit: 3 sampled, 0 scanner errors upheld   PASS
Escape sample: 15 files read over 1 round, 3 escapes   PASS
Canaries: 5 of 5 behaved as planted (verify: cases 4, expected 5, got 5, problems 0; the negative produced no site)   PASS
Known sites: none given
Spend: $1.45 estimated from tokens; no per-run cap was set (R8 asks for one)
Since last run: first run at this scope
```

Read these with it:
- **How it relates to the earlier runs.** The scope `.` run counted the playground inside the whole repo; this run counts only the 15 TypeScript files under `apps/playground` (`src` and `vite.config.ts`), tests skipped. Its jobs are the ones whose written rules reach a host app: docload and log from the scope `.` run, evalcode from the kit runs, and two new ones, themebridge (`docs/spec/11-theming.md:25-27` and `docs/spec/12-api.md:67-68` name the playground) and translation (`CLAUDE.md:86`, and the shared-helper guard that `eslint.config.js:283-286` applies to `apps/*/src`). Different scope and definitions, so no trend.
- **Approval:** the owner's standing instruction in chat to keep running upkeep entries with no spend limit; no per-run cap was set (R8 asks for one). Spend counts 724,366 subagent tokens at the Sonnet list input price used by the earlier runs ($2 per million). It leaves out the coordinating session and caching discounts.
- **No percentage is shown, and more reading would not change that.** All 15 files in the escape population were read. docload's three stated rules each cover both found sites, but the bound still allows up to 12 missed docload sites, so the range is 86 points wide. Use the counts.
- **One escape round.** All 3 escapes are partial jobs written by hand, with no sink or call shape to fix, and every file was already read.
- **Audit.** All 3 real sites were labelled blind by a fresh reader, and every label agreed with the scanner.
- **One declared conduit.** `App.tsx#loadDraft` is reused from the scope `.` catalog, where the owner confirmed it at the gate. Its two callers are the docload sites, and its own `loadDocument` call is the one hit inside a conduit. The scanner and the tool are unchanged from the earlier runs; only the scan's file list, `tsconfig.json` and module paths changed for this scope.

## taking a form document into use (docload, partial): 2 families, 2 sites, at most 12 missed (95%)

- docload-1 docs/spec/01-document-model.md:50 (2026-09-04) "`loadDocument(unknown)` is the boundary for stored and imported values.": 2 of 2 found sites; no percentage: range 86 points wide
- docload-3 docs/spec/12-api.md:35 (2026-12-08) "`validateDocument` alone is for a document the host already holds at the current version. A stored or imported value goes through `loadDocument` first, ...": 2 of 2 found sites; no percentage: range 86 points wide
- docload-4 docs/COMPATIBILITY.md:19 (2026-09-04) "`loadDocument` owns migrations and remains the supported boundary for stored or network input.": 2 of 2 found sites; no percentage: range 86 points wide
- docload-2 CLAUDE.md:35 (2026-09-04) "8. Imported documents cross one validation and normalization boundary before normal runtime use.", docload-5 docs/decisions.md:24 (2026-09-04) "Invalid imported documents remain recoverable, but ordinary runtime code receives a canonical document.": no percentage: the convention is vague
- Off-pattern families: none

Both sites read a saved draft through `loadDraft`, which calls `loadDocument`: the first draft at `App.tsx:110` (`render`) and a chosen example's draft at `:139` (`handler`). The three stated rules name the same gate, so they do not contradict each other. Example documents are built in code at the current version and go to `Designer` without `loadDocument`, which docload-3 allows for a document the host already holds.

## running author-written code (evalcode, partial): 0 families, 0 sites, at most 6 missed (95%)

- evalcode-1 docs/spec/09-actions.md:9 (2026-09-04) "The source must not be passed to `eval`, `Function`, or an equivalent main-realm executor.": no percentage: the scope holds no site of the job
- evalcode-2 docs/ARCHITECTURE.md:161, evalcode-3 docs/ARCHITECTURE.md:162, evalcode-4 docs/spec/07-bindings.md:61, evalcode-5 docs/spec/02-kit-contract.md:274: no percentage: the scope holds no site of the job
- Off-pattern families: none

The playground injects no evaluator, and no example uses a computed value, a custom rule or a code action. No call of `eval`, `Function` or `node:vm` was found.

## logging (log, closed): 0 families, 0 sites, at most 6 missed (95%)

- log-1 eslint.config.js:150 (2026-08-25) "'no-console': ['error', { allow: ['warn', 'error'] }],": no percentage: the scope holds no site of the job
- Off-pattern families: none

The rule's block has no `files` key, and neither `no-console: 'off'` block (`eslint.config.js:295` for `scripts/`, `:301` for `apps/demo-server/src`) covers the playground.

## keeping a kit's theme with the designer's (themebridge, partial): 1 family, 1 site, at most 8 missed (95%)

- themebridge-1 docs/spec/11-theming.md:25 (2026-09-04) "`Designer` accepts a controlled `theme` and reports toolbar choices through `onThemeChange`; an embedding host uses that event to update its kit theme.": no percentage: the convention is vague
- themebridge-2 docs/spec/11-theming.md:27 ("The playground does this for MUI."), themebridge-3 docs/spec/12-api.md:67, themebridge-4 docs/spec/12-api.md:68: no percentage: the convention is vague
- Off-pattern families: none (no stated rule)

The rules name the designer's `onThemeChange` event, which is a prop rather than a call, so the census cannot write them as keys. The one site is `ThemeModeSync`'s `setMode` in an effect (`App.tsx:103`), with 1 of 1 site owned by the sole committer. `census` counts 1 escape, `html-theme.tsx:10` (decision 2).

## looking up a document's translated text (translation, partial): 0 families, 0 sites, at most 10 missed (95%)

- translation-1 CLAUDE.md:86 (2026-12-08) "`bundleFor`, `textFor` (designer `src/panels/translations.ts`): one language's bundle from a document's translations, and one key's text in it, both guarded against a malformed document.": no percentage: the scope holds no site of the job
- translation-2 eslint.config.js:70 (2026-12-08) "'Import the shared helper instead of redeclaring it: ... bundleFor and textFor from designer src/panels/translations.ts.',": no percentage: the scope holds no site of the job
- Off-pattern families: none

`bundleFor` and `textFor` are not exported from `@willowforms/designer`, so no playground code can call them. `census` counts 2 escapes, in `ExamplePreview.tsx` and `examples/everyday.ts` (decision 1).

## Decision list

1. The playground looks up translated text by hand in two places, where the only helpers the rules name are designer-internal. `ExamplePreview.tsx:12-16` resolves a label's `static` and `i18n` values itself and reads `document.translations[document.defaultLanguage]?.[label.key] ?? ''`. That differs from the renderer's `resolveProp`, which `@willowforms/renderer` exports (`packages/renderer/src/index.tsx:196`): a missing key gives an empty label where the renderer shows the key (`docs/spec/07-bindings.md:95`), and the lookup checks no own property. The gallery shows only the built-in examples, so no thumbnail is wrong today. `examples/everyday.ts:414` tests the French workshop's `en-US` bundle, which the same file writes at `:367`. The shared-helper guard (`eslint.config.js:283-286`) refuses a local `bundleFor` or `textFor` in `apps/*/src` but cannot see an inline lookup. Default: read the thumbnail label through `resolveProp`, with the bundle chosen by an own-property check, and keep `everyday.ts:414`. Name `resolveProp` in `CLAUDE.md`'s shared helpers as the reader host code uses, and add it to `SHARED_HELPERS` in the same change (both drafted below). No lint entry: a reason is drafted below.
2. The themebridge rules are all vague, and the HTML kit follows Material UI's mode by hand. `html-theme.tsx:10` replaces kit-html's Screen renderer to stamp `data-fsh-theme` with the mode from `useColorScheme`, which `docs/srs/embedding.md:94` records as the only way shown, because "the kit offers the host no direct input for it". Default: keep the bridge, and add the convention line drafted below so each kit's half of the bridge is written down.

## Prevention drafts (nothing was edited)

No family is off-pattern, so no lint entry for one is drafted.

For decision 1, no lint entry: a written reason for none. The lint probe is a fixed script in the work folder (`lint-probe/probe.mjs`) that runs the selector `MemberExpression[computed=true][object.type='MemberExpression'][object.property.name='translations']` alone, under the repo's own ESLint and typescript-eslint parser without type information, over all 17 TypeScript files under `apps/playground/src` at this commit, tests included. It is not part of the census. It printed 3 reports: `apps/playground/src/ExamplePreview.tsx:15`, `apps/playground/src/examples/everyday.ts:414` and `apps/playground/src/examples/examples.test.ts:37`. Two of the three are deliberate (an example's own literal, and a test that checks the bundles), so the reason line for `settled.jsonl` is: "No selector can tell a lookup in a document the app received from one in a literal the same file wrote."

Convention line for decision 1, for `CLAUDE.md`'s Shared helpers list after line 86: "- `resolveProp` (`@willowforms/renderer`): a prop value's display value, with a missing translation shown as its key; host code reads document text through it, since `bundleFor` and `textFor` are designer-internal." `CLAUDE.md:77` says `eslint.config.js` refuses a redeclaration of every name in that list, so the same change adds the guard, or the list and the guard disagree as willowforms#357 reports for three other names:
- `eslint.config.js:60-68`: add `'resolveProp'` to the names `declares` receives in `SHARED_HELPERS`.
- `eslint.config.js:70`: add ", resolveProp from @willowforms/renderer" to the end of the list in its message, before the final full stop.
- `packages/renderer/src/index.tsx`: insert `// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.` directly above `export function resolveProp(` (line 196), as `textFor`'s home does. The renderer's block (`eslint.config.js:283-286`) applies `SHARED_HELPERS` to its home, and `git grep` at this commit finds no other declaration named `resolveProp` under `packages` or `apps`.

Convention line for decision 2 (themebridge, vague), for `docs/spec/11-theming.md` after line 28: "The playground mirrors `onThemeChange` into Material UI with `useColorScheme().setMode`, and into the HTML kit by marking its Screen with `data-fsh-theme` from a replaced Screen renderer."

## Scope

The scan covers the 15 TypeScript files under `apps/playground` (14 in `src` and `vite.config.ts`), tests skipped, with `tsconfig.json` from `apps/playground` and every `@willowforms/*` package resolved to its source, as `aliases.ts` maps them. No file is opaque. The manifest was classified: from `@willowforms/core`, `loadDocument` and `validateDocument` are docload sinks and `createDocument`, `emptyRoot`, `instantiate`, `prop` and `flatten` do no job; `Designer`, `htmlKit`, `htmlRendererKit`, `muiKit` and `muiRendererKit` do no job; from Material UI, `useColorScheme`'s `setMode` is the themebridge sink, and `useColorScheme` itself, `createTheme`, `ThemeProvider` and `CssBaseline` do no job; `@emotion/react`, `@emotion/styled`, `react`, `react-dom`, `@vitejs/plugin-react` and `vite` do no job. Browser storage has no written rule, so it is not a job. SRS rows the readers quoted state library behaviour rather than how playground code does a job, and were not made into rules. The appendix holds the families, the conduit, the escapes and the owners.
