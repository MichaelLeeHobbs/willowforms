# Pattern census: packages/designer

**The run is unconfirmed: the `Patterns` line reads UNCONFIRMED.** It ran unattended, so nobody confirmed the sinks, conventions and conduits at the gate. No check failed; the run record says `partial`, as CATALOG.md requires for an UNCONFIRMED line.

**Decisions the last run settled (R12).** The last pattern-census run (scope `.`, commit `8e92d4c`) left 7 decisions and no `settled.jsonl`, so all 7 are still open or settled without a record, for the owner to say which: (1) docload-1 against docload-4; (2) the demo server not loading through `loadDocument`; (3) `useDesigner` warning about a host's document; (4) `oneOf` private to kit-html; (5) the Repeaters' direct `onChange`; (6) the `eslint.config.js` comment on script output; (7) the five safeurl rules. At this commit, `docs/spec/12-api.md:35` now gives `validateDocument` to a document the host already holds, `apps/demo-server/src/index.ts:114` calls `loadDocument`, and the scripts comment says "stdout and stderr", so 1, 2 and 6 look done in code with no record; the shared prop reader `oneOf` is still private to kit-html (`packages/kit-html/src/renderers.tsx:26`; the local `oneOf` at `packages/core/src/tree.ts:722` is a different check).

```
Pattern census: packages/designer (scope packages/designer)  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08  definitions 7f6a9afaed2f1823ca9e7793bc06adbb21c40fe99b6c1540cd574bdc94c98f5c
Catalog: .claude/clean-code/pattern-census/packages/designer/   Work folder: session scratch folder, outside the repo
Jobs: 5 (announce, clipboard, docload, log, safeurl; 2 closed, 3 partial)   Patterns: UNCONFIRMED
Scanner cases: 11 of 11 (all 12 expected sites)   PASS
Sites: 107 (0 same_as, 1 inside conduits)   Blocked: 0   Opaque: 1
Off-pattern families: 0
Audit: 98 sampled, 0 scanner errors upheld   PASS
Escape sample: 82 files read over 2 rounds, 4 escapes   PASS
Canaries: 5 of 5 behaved as planted (6 canary sites, 6 blind labels agree)   PASS
Known sites: none given
Spend: $6.52 of no cap set by the coordinator (R8 asks for one) (estimated from tokens)
Since last run: definitions changed, not comparable (scope changed from . to packages/designer)
```

Read these with it:
- **Not comparable with the last run.** The last run counted the whole repo with jobs docload, evalcode, kitprops, log and safeurl. This one counts only `packages/designer`, keeps the docload, log and safeurl sinks and conventions that reach it, drops evalcode and kitprops (no designer site and no rule for the designer), and adds clipboard and announce, which the designer's own rules name. Different scope and definitions, so no trend.
- **No percentage is shown, and more reading would not change that.** All 41 source files were read in both escape rounds. The bound still charges each stratum about three times the sites per file, so on these counts every stated rule's range is over 20 points wide. Use the counts.
- **Audit.** Counts are real sites only; the 6 canary sites were audited with them, unlabelled, and are counted only on the Canaries line. Round one (95 sampled) upheld 2 scanner errors: an `on*` prop passed through a JSX spread of shorthand properties (`Canvas.tsx:447`) was not treated as an event binding. The scanner was fixed, the package rescanned, and round two drew a new sample; labels for sites already labelled blind in round one were reused, and the 12 new sites went to a fresh reader. The other disagreements were readers writing a job name (`safeurl`, `log`) where a marker belongs; the most capable model ruled for the scanner on each.
- **Canaries.** The 5 recipes produced exactly the planted sites (`verify --check scan`). In the audit, the first blind reader of the alias canary could not open its file, so that label proved nothing; it was dropped and the site relabelled blind by a fresh reader given both canary files in full. All 6 canary labels now agree with the scanner.
- **Escapes.** Round one found 5 files; two causes were fixed: `StyleTab.tsx` `DeclarationField`'s `setRefused` became an `alert-state` sink, and `DocumentDialog.tsx`'s `refuse` became a declared conduit (it sets the alert list and re-keys it). The 4 escapes left are announce (partial) in `FriendlyStyle.tsx`, `ImageSource.tsx`, `StyleTab.tsx` and `Rules.tsx`: a `role="alert"` element whose text is computed during render, which no sink can count.
- **Declared without the gate.** The conduit above and the `alert-state` and injected-announcer sinks were set by this run, not by the owner. `TreeProps.announce` and `useKeyboardShortcuts`' `announce` carry the `useAnnouncement` marker because `Designer.tsx` is their only provider.
- **Spend** counts subagent tokens at list input price (Opus $4, Sonnet $2 per million; Haiku taken as $1 per million, not checked). It leaves out the coordinating session and caching discounts.

## live-region announcements (announce, partial): 7 families, 95 sites, at most 101 missed (95%)

- announce-1 docs/spec/04-shell.md:201 (2026-08-26) "A polite `role="status"` region announces what changed when focus did not move...": no percentage: the convention is vague
- announce-2 docs/accessibility.md:92 (2026-08-25) "Identical consecutive announcements get a zero-width space appended...": no percentage: the convention is vague
- Off-pattern families: not counted (no stated rule)

`useAnnouncement` setters make 52 sites (`handler` 36, `other` 14, `effect` 1, `render` 1) and plain `useState` alerts (`alert-state`) make 43 (`handler` 33, `render` 6, `other` 4). Owners: history: Michael Hobbs 100% for every family.

## clipboard (clipboard, closed): 1 family, 2 sites, at most 6 missed (95%)

- clipboard-1 CLAUDE.md:85 (2026-11-15) "`copyText` (designer `src/clipboard.ts`): designer-internal.": 2 of 2 sites; no percentage: range 75 points wide; every file was already read
- clipboard-2 docs/reinvention-ledger.md:65 (2026-11-15) "J0054 | designer PreviewData and DocumentDialog `copy` | merged | ...": 2 of 2 sites; no percentage: range 75 points wide
- clipboard-3 docs/spec/05-canvas.md:182 (2026-12-07) "Copy JSON and Select all support sharing the output...": no percentage: the convention is vague
- Off-pattern families: none

## taking a document into use (docload, partial): 2 families, 2 sites, at most 6 missed (95%)

- docload-1 docs/spec/01-document-model.md:50 (2026-09-04) "`loadDocument(unknown)` is the boundary for stored and imported values.": 1 of 2 found sites; no percentage: range 75 points wide
- docload-3 docs/spec/10-interchange.md:56 (2026-09-05) "Apply first parses JSON, then passes the result to `loadDocument`...": 1 of 1 found sites; no percentage: range 85 points wide
- docload-7 docs/spec/12-api.md:35 (2026-12-08) "`validateDocument` alone is for a document the host already holds at the current version...": 2 of 2 found sites; no percentage: range 75 points wide
- docload-8 docs/spec/12-api.md:31 (2026-12-08) "`replaceDocument` applies a document with no gate, so a host calling it owns the `loadDocument` call...": 1 of 2 found sites; no percentage: range 75 points wide
- docload-2 CLAUDE.md:35, docload-9 docs/decisions.md:21, docload-10 docs/decisions.md:24: no percentage: vague
- Off-pattern families: none

The two sites are the JSON dialog's Apply (`DocumentDialog.tsx:93`, `loadDocument`) and the host document's mount check (`store.ts:392`, `validateDocument`, which docload-7 allows for a document the host holds).

## logging (log, closed): 1 family, 1 site, at most 6 missed (95%)

- log-1 eslint.config.js:150 (2026-08-25) "'no-console': ['error', { allow: ['warn', 'error'] }],": 1 of 1 sites; no percentage: range 85 points wide
- Off-pattern families: none

## document URLs and CSS (safeurl, partial): 6 families, 7 sites, at most 18 missed (95%)

- safeurl-2 docs/spec/06-inspector.md:275 (2026-11-24) "Dedicated image properties permit image fetching through a shared image-source allowlist...": 3 of 7 found sites; no percentage: range 72 points wide
- safeurl-3 docs/spec/01-document-model.md:149 (2026-09-01) "The text is **declarations only**. `safeDeclarations` refuses a block holding": 4 of 7 found sites; no percentage: range 72 points wide
- safeurl-1 docs/spec/03-components.md:130 (`safeHref`), safeurl-4 docs/spec/01-document-model.md:164 (`safeStyleValue`), safeurl-5 docs/spec/01-document-model.md:143 (`styleSheetFor`): no percentage: no site matches the rule (stale)
- safeurl-6 docs/THREAT_MODEL.md:15, safeurl-7 docs/THREAT_MODEL.md:16: no percentage: vague
- Off-pattern families: none

Each rule governs one kind of content, so a rule's count is its share of the job, not how well it is followed. The three stale rules are repo-wide: the designer renders no links and emits no sheet.

## Decision list

1. Announcements have no stated rule, and two mechanisms: the `useAnnouncement` setter (52 sites) and plain `useState` shown in a `role="alert"` element (43 sites), plus alerts computed during render in 4 files. `docs/accessibility.md:96` makes field errors not repeat on purpose. Default: add the convention line drafted below, which keeps `useAnnouncement` for notes and announcements and allows plain state for a field's own error.
2. `CLAUDE.md:77` says `eslint.config.js` refuses a redeclaration of every listed shared helper, but `SHARED_HELPERS` (`eslint.config.js:59-68`) leaves out `copyText`, `jsonToString` and `childNodesOf`. Filed as willowforms#357. Default: add the three names to `SHARED_HELPERS`, its message and their homes' disable lines (drafted below).
3. safeurl-1, -4 and -5 are stale in this scope. Default: none; they govern code outside the designer.
4. The stated safeurl rules share no family, which CONVENTIONS.md calls a contradiction. Default: none needed; they cover different content (same as the last run's item 7).

## Prevention drafts (nothing was edited)

No family is off-pattern, so no lint entry for one is drafted.

For decision 2 (willowforms#357), all in one change, or `pnpm lint` fails on the helpers' own definitions:
- In `eslint.config.js` `SHARED_HELPERS`, add `'copyText'`, `'jsonToString'` and `'childNodesOf'` to the `declares([...])` list, and add their homes to the message: "jsonToString from @willowforms/core, childNodesOf from core src/tree.ts (core-internal), copyText from designer src/clipboard.ts".
- Each home carries the disable line the other helpers' definitions carry (`eslint.config.js:54`, `packages/core/src/guards.ts:1`): add `// eslint-disable-next-line no-restricted-syntax -- the one definition; the rule refuses copies.` above `packages/core/src/json.ts:3` (`jsonToString`), `packages/core/src/tree.ts:43` (`childNodesOf`) and `packages/designer/src/clipboard.ts:8` (`copyText`).

Convention line for announce (vague), in the style of `docs/accessibility.md`: "Notes and announcements set their live region through `useAnnouncement` (designer `src/announce.ts`), which repeats an identical message; a field's own validation error may be plain state in its `role="alert"` element, because leaving an invalid field repeats nothing."

Convention line for clipboard-3 (vague), for `docs/spec/05-canvas.md`: "Copy through `copyText` (designer `src/clipboard.ts`) and explain each outcome it returns."

## Scope

The scan covers the 41 TypeScript files under `packages/designer/src`, tests skipped, with `@willowforms/core` and `@willowforms/renderer` resolved to their sources. `src/clipboard.ts` is opaque: it implements `copyText`, which CLAUDE.md names. The designer's manifest dependencies were classified: core's document and URL/CSS gates are sinks by source symbol; renderer, react and react-dom do no job. SRS rows the readers quoted state behaviour rather than how code does it, and were not made into rules. The appendix holds every family, the conduit, the escapes and the audit disagreements.
